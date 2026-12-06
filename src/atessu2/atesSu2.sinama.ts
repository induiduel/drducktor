/** Ateş ve Su 2 benzetim sınamaları: npx tsx src/atessu2/atesSu2.sinama.ts */
import assert from 'node:assert/strict';
import { EventBus, Olay } from './core/EventBus';
import { FIXED_DT } from './core/GameLoop';
import { ObjectPool } from './entities/ObjectPool';
import { TILE, Tur } from './entities/Varliklar';
import { World } from './entities/World';
import { BOLUMLER, type BolumTanim } from './levels';
import { COZUMLER } from './cozumler';
import { oynat } from './senaryo';

let sayi = 0;
const sina = (ad: string, fn: () => void) => { try { fn(); sayi++; } catch (e) { console.error('✗', ad); throw e; } };
const adim = (w: World, n: number) => { for (let i = 0; i < n; i++) w.guncelle(FIXED_DT); };

sina('her bölüm yüklenir ve iki kapısı, iki başlangıcı vardır', () => {
  const ids = new Set<string>();
  for (const b of BOLUMLER) {
    assert(!ids.has(b.id)); ids.add(b.id);
    const w = new World(); w.yukle(b);
    assert.equal(w.kapilar.filter((k) => k.tur === Tur.Kor).length, 1, b.id);
    assert.equal(w.kapilar.filter((k) => k.tur === Tur.Damla).length, 1, b.id);
    assert(b.harita.join('').includes('K') && b.harita.join('').includes('D'), b.id);
  }
  assert(BOLUMLER.some((b) => b.karanlik), 'en az bir karanlık bölüm');
});

sina('her bölüm betikli çözümüyle bitirilir (çözülebilirlik)', () => {
  for (const b of BOLUMLER) {
    const bus = new EventBus();
    let bitti = 0, olum = 0;
    bus.on(Olay.Bitti, () => bitti++);
    bus.on(Olay.Olum, () => olum++);
    const w = new World(bus); w.yukle(b);
    const betik = COZUMLER[b.id];
    assert(betik, `${b.id}: çözüm betiği yok`);
    oynat(w, betik);
    assert.equal(olum, 0, `${b.id}: çözümde ölüm`);
    assert.equal(w.durum, 2, `${b.id}: bitmedi`);
    assert.equal(bitti, 1);
    assert(w.korElmas + w.damlaElmas > 0, `${b.id}: hiç elmas toplanmadı`);
  }
});

const kucuk = (harita: string[], ek: Partial<BolumTanim> = {}): World => {
  const w = new World(); w.yukle({ id: 's', ad: 's', hikaye: '', harita, ...ek }); return w;
};

sina('Kor suda, Damla lavda, ikisi de zehirde söner; kendi sıvısında yaşar', () => {
  const w1 = kucuk(['########', '#K....D#', '##S##L##', '########']);
  w1.kor.x = 2 * TILE + 5; w1.damla.x = 5 * TILE + 5;
  adim(w1, 30);
  assert.equal(w1.kor.canli, false, 'Kor suda söner');
  const w2 = kucuk(['########', '#K....D#', '##L##S##', '########']);
  w2.kor.x = 2 * TILE + 5; w2.damla.x = 5 * TILE + 5;
  adim(w2, 30);
  assert(w2.kor.canli && w2.damla.canli, 'kendi sıvısında yaşar');
  const w3 = kucuk(['########', '#K....D#', '##Z#####', '########']);
  w3.kor.x = 2 * TILE + 5;
  adim(w3, 30);
  assert.equal(w3.kor.canli, false, 'zehir Kor\'u da söndürür');
});

sina('ölümden sonra bölüm kendiliğinden baştan başlar', () => {
  const w = kucuk(['########', '#K....D#', '##S#####', '########']);
  w.kor.x = 2 * TILE + 5;
  adim(w, 20);
  assert.equal(w.durum, 1);
  adim(w, 90);
  assert.equal(w.durum, 0);
  assert.equal(w.kor.canli, true);
  assert.equal(w.kor.x, w.kor.ix);
});

sina('düğme grubunu etkinleştirir, platform hedefe gider; kol açık tutar', () => {
  const w = kucuk(['##########', '#........#', '#K1..5..D#', '##########'], { platformlar: [{ x: 7, y: 1, w: 1, h: 0.5, bx: 7, by: 0.5, grup: 1 }] });
  adim(w, 5);
  assert.equal(w.grupEtkin[1], 0);
  w.kor.x = 2 * TILE + 5; w.kor.px = w.kor.x;
  adim(w, 30);
  assert.equal(w.grupEtkin[1], 1, 'düğmede durunca grup etkin');
  assert.equal(w.platformlar[0].y, 0.5 * TILE);
  // kolu sağa it (grup 1 kol '5')
  w.kor.x = 4 * TILE; w.girdiler[0].eksen = 1;
  adim(w, 30);
  w.girdiler[0].eksen = 0;
  assert.equal(w.kollar[0].acik, true, 'kol sağa itilince açılır');
  w.kor.x = 3 * TILE + 5; adim(w, 30);
  assert.equal(w.grupEtkin[1], 1, 'kol açıkken grup etkin kalır');
});

sina('kutu itilir ve döşemeye dayanınca durur', () => {
  const w = kucuk(['########', '#KB...D#', '########']);
  const x0 = w.kutular[0].x;
  w.girdiler[0].eksen = 1;
  adim(w, 120);
  assert(w.kutular[0].x > x0 + 40, 'kutu itildi');
  assert(w.kutular[0].x + w.kutular[0].w <= 7 * TILE + 0.01, 'duvara dayandı');
});

sina('sabit adım: aynı girdi aynı sonucu verir (belirlenimci)', () => {
  const a = new World(), b = new World();
  a.yukle(BOLUMLER[0]); b.yukle(BOLUMLER[0]);
  oynat(a, COZUMLER[BOLUMLER[0].id]); oynat(b, COZUMLER[BOLUMLER[0].id]);
  assert.equal(a.sure, b.sure); assert.equal(a.kor.x, b.kor.x);
});

sina('ObjectPool: al/bırak serbest listeyi doğru yönetir', () => {
  const p = new ObjectPool(3, (i) => ({ i }));
  const a = p.al(), b = p.al(), c = p.al();
  assert.deepEqual([a, b, c].sort(), [0, 1, 2]);
  assert.equal(p.al(), -1);
  p.birak(b); p.birak(b);
  assert.equal(p.bos, 1);
  assert.equal(p.al(), b);
});

console.log(`${sayi} sınama geçti`);
