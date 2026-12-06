/** Ateş ve Su 2 benzetim sınamaları: npx tsx src/atessu2/atesSu2.sinama.ts */
import assert from 'node:assert/strict';
import { EventBus, Olay } from './core/EventBus';
import { FIXED_DT } from './core/GameLoop';
import { ObjectPool } from './entities/ObjectPool';
import { Hucre, TILE, Tur } from './entities/Varliklar';
import { World } from './entities/World';
import { BOLUMLER, type BolumTanim } from './levels';
import { COZUMLER } from './cozumler';
import { oynat } from './senaryo';
import { erisilebilir, eriselir } from './erisim';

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

sina('yerleşim: elmas ve sandık havada durmaz, sıvının içinde/kıyısında değildir; sandık kaide üstündedir', () => {
  for (const b of BOLUMLER) {
    const w = new World(); w.yukle(b);
    const h = (x: number, y: number) => (x < 0 || y < 0 || x >= w.gen || y >= w.yuk ? Hucre.Kaya : w.izgara[y * w.gen + x]);
    const sivi = (v: number) => v === Hucre.Lav || v === Hucre.Su || v === Hucre.Zehir;
    const kiyi = (x: number, y: number) => [-1, 0, 1].some((d) => sivi(h(x + d, y + 1)) || sivi(h(x + d, y)));
    for (const e of w.elmaslar) {
      if (e.sandikta) continue;
      const x = Math.floor(e.ix / TILE), y = Math.floor(e.iy / TILE);
      assert.equal(h(x, y + 1), Hucre.Kaya, `${b.id}: elmas (${x},${y}) havada`);
      assert(!kiyi(x, y), `${b.id}: elmas (${x},${y}) sıvıda ya da kıyıda`);
    }
    for (const s of w.sandiklar) {
      const x = Math.floor(s.x / TILE), y = Math.floor(s.y / TILE);
      assert.equal(h(x, y + 1), Hucre.Kaya, `${b.id}: sandık (${x},${y}) havada`);
      for (let d = -2; d <= 2; d++) assert(!sivi(h(x + d, y + 1)) && !sivi(h(x + d, y + 2)), `${b.id}: sandık (${x},${y}) sıvıya yakın`);
      assert([-2, -1, 1, 2].some((d) => h(x + d, y + 1) !== Hucre.Kaya), `${b.id}: sandık (${x},${y}) kaide üstünde değil, kolayca alınır`);
    }
  }
});

sina('erişim: her elmasa, sandığa, kapıya ve her açık zemine bir karakter ulaşabilir', () => {
  for (const b of BOLUMLER) {
    const w = new World(); w.yukle(b);
    const k = erisilebilir(w, Tur.Kor), d = erisilebilir(w, Tur.Damla);
    const hucre = (x: number, y: number) => [Math.floor(x / TILE), Math.floor(y / TILE)] as const;
    for (const e of w.elmaslar) { const [x, y] = hucre(e.ix, e.iy); assert(eriselir(e.tur === Tur.Kor ? k : d, w.gen, x, y), `${b.id}: elmas (${x},${y}) erişilemez`); }
    for (const s of w.sandiklar) { const [x, y] = hucre(s.x, s.y); assert(eriselir(k, w.gen, x, y) || eriselir(d, w.gen, x, y), `${b.id}: sandık (${x},${y}) erişilemez`); }
    for (const p of w.kapilar) { const [x, y] = hucre(p.x, p.y); assert(eriselir(p.tur === Tur.Kor ? k : d, w.gen, x, y), `${b.id}: kapı (${x},${y}) erişilemez`); }
    for (let y = 1; y < w.yuk - 1; y++) for (let x = 1; x < w.gen - 1; x++) {
      const i = y * w.gen + x;
      if (w.izgara[i] === Hucre.Bos && w.izgara[i + w.gen] === Hucre.Kaya) assert(k[i] || d[i], `${b.id}: (${x},${y}) zeminine hiçbir karakter ulaşamaz`);
    }
  }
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
  const w = new World(); w.yukle({ id: 's', ad: 's', hikaye: '', tema: 'magara', harita, ...ek }); return w;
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
  const x0 = w.cisimler[0].x;
  w.girdiler[0].eksen = 1;
  adim(w, 120);
  assert(w.cisimler[0].x > x0 + 40, 'kutu itildi');
  assert(w.cisimler[0].x + w.cisimler[0].w <= 7 * TILE + 0.01, 'duvara dayandı');
});

sina('sıvı fiziği: tahta kutu suda yüzer, taş blok batar; Damla suda yüzer, Kor lavda yüzer', () => {
  const w = kucuk(['##########', '#K.B..T.D#', '#..SSSSS.#', '#..SSSSS.#', '##########']);
  const kutu = w.cisimler[0], tas = w.cisimler[1];
  kutu.x = kutu.px = 4 * TILE; tas.x = tas.px = 6 * TILE;
  adim(w, 240);
  const yuzey = 2 * TILE + 7;
  assert(kutu.batma > 0.05 && kutu.batma < 0.9, `kutu kısmen batık yüzer (batma ${kutu.batma.toFixed(2)})`);
  assert(Math.abs(kutu.y + kutu.h * (1 - kutu.batma) - yuzey) < 14, 'kutu yüzeyde');
  assert(tas.y + tas.h > 4 * TILE - 2, 'taş dibe batar');
  const w2 = kucuk(['########', '#K....D#', '#.LL.SS#', '#.LL.SS#', '########']);
  w2.kor.x = w2.kor.px = 2 * TILE + 5; w2.damla.x = w2.damla.px = 5 * TILE + 5;
  adim(w2, 180);
  assert(w2.kor.canli && w2.kor.batma > 0.3, 'Kor lavda yüzer');
  assert(w2.damla.canli && w2.damla.batma > 0.3, 'Damla suda yüzer');
  // kulaç: zıplayınca yüzeye doğru çıkar
  const y0 = w2.damla.y;
  w2.girdiler[1].zipla = true; w2.girdiler[1].ziplaBasildi = true; adim(w2, 6);
  assert(w2.damla.y < y0 - 3, 'kulaç yukarı iter');
});

sina('eğik atış: ateş topu parabol çizer, yere düşer; güç dolumla artar', () => {
  const menzil = (kare: number): number => {
    const bos = '#' + '.'.repeat(38) + '#';
    const w = kucuk(['#'.repeat(40), bos, bos, bos, bos, bos, bos, bos, '#K' + '.'.repeat(36) + 'D#', '#'.repeat(40)]);
    w.girdiler[0].at = true; adim(w, kare); w.girdiler[0].at = false; adim(w, 1);
    const m = w.mermiler.find((q) => q.aktif)!;
    assert(m, 'mermi atıldı');
    const y0 = m.y;
    let enUst = m.y, sonX = m.x, n = 0;
    while (m.aktif && n++ < 600) { sonX = m.x; enUst = Math.min(enUst, m.y); adim(w, 1); }
    assert(enUst < y0 - 20, 'yukarı doğru yay çizer');
    assert(sonX > w.kor.x + 40, 'ileri gider');
    return sonX;
  };
  const kisa = menzil(2), uzun = menzil(50);
  assert(uzun > kisa + 60, `dolu atış daha uzağa gider (${kisa.toFixed(0)} < ${uzun.toFixed(0)})`);
});

sina('ateş topu kutuyu tutuşturur, yanan kutu kül olur; su balonu ateş perdesini söndürür', () => {
  const w = kucuk(['############', '#..........#', '#K....B...D#', '############']);
  w.girdiler[0].at = true; adim(w, 8); w.girdiler[0].at = false;
  adim(w, 60);
  assert(w.cisimler[0].yanma > 0 || !w.cisimler[0].aktif, 'kutu tutuştu');
  adim(w, 260);
  assert(!w.cisimler[0].aktif, 'kutu yanıp kül oldu');
  const w2 = kucuk(['##########', '#........#', '#D...F..K#', '##########']);
  w2.damla.yon = 1;
  w2.girdiler[1].at = true; adim(w2, 4); w2.girdiler[1].at = false;
  adim(w2, 90);
  assert.equal(w2.hucre(5, 2), 0, 'ateş perdesi söndü');
});

sina('buhar bacası yukarı taşır; makarada ağır kefe iner', () => {
  const w = kucuk(['########', '#......#', '#......#', '#......#', '#......#', '#......#', '#K.V..D#', '########']);
  w.kor.x = w.kor.px = 3 * TILE + 5;
  adim(w, 90);
  assert(w.kor.y < 4 * TILE, `buhar Kor'u kaldırdı (y ${(w.kor.y / TILE).toFixed(1)})`);
  const w2 = kucuk(['##########', '#........#', '#........#', '#........#', '#.K....D.#', '##########'], { makaralar: [{ ax: 2, ay: 3, bx: 6, by: 3, w: 2, menzil: 1, ustY: 1 }] });
  w2.kor.x = w2.kor.px = 2 * TILE + 5; w2.kor.y = w2.kor.py = 2 * TILE;
  adim(w2, 120);
  assert(w2.makaralar[0].s > 10, 'Kor\'un bastığı kefe indi');
  assert(w2.platformlar[w2.makaralar[0].b].y < 3 * TILE - 10, 'öbür kefe kalktı');
});

sina('sınama bölümleri: her bölümde bütün düzenekler gerçekten çalışır', () => {
  for (const b of BOLUMLER.filter((x) => x.id.startsWith('sinama'))) {
    const bus = new EventBus(); const say = new Map<number, number>();
    for (const o of [Olay.Aritildi, Olay.Kul, Olay.Sandik, Olay.Kol, Olay.Dugme, Olay.Buhar, Olay.Atis]) bus.on(o, () => say.set(o, (say.get(o) ?? 0) + 1));
    const w = new World(bus); w.yukle(b);
    let cark = 0, makara = 0, kopru = false;
    oynat(w, COZUMLER[b.id], () => { cark = Math.max(cark, w.carklar[0].p); makara = Math.max(makara, Math.abs(w.makaralar[0].s)); if (w.kopruler[0].kalkik < 0.1) kopru = true; });
    assert.equal(w.durum, 2, b.id);
    for (const [o, ad] of [[Olay.Aritildi, 'canavar arınması'], [Olay.Kul, 'halat yanması'], [Olay.Sandik, 'sandık'], [Olay.Kol, 'kol'], [Olay.Dugme, 'düğme/plaka'], [Olay.Buhar, 'buhar'], [Olay.Atis, 'atış']] as const) assert((say.get(o) ?? 0) > 0, `${b.id}: ${ad} yok`);
    assert(cark > 0.5 && makara > 32 && kopru && w.halatlar[0].kopuk, `${b.id}: çark/makara/köprü/halat`);
    assert(!w.izgara.includes(5), `${b.id}: ateş perdesi sönmedi`);
  }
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
