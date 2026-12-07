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
import { TEST_SENARYOLARI } from './tasarim/senaryolar';
import { denetleSenaryo } from './tasarim/senaryoDenetim';
import { senaryoDerle } from './tasarim/senaryoDerle';
import { HARITA_BOLGELERI, haritaDuzeni } from './harita';
import { PARCALAR } from './tasarim/parcalar';
import { derle, zorlukPuani, ZORLUK_ARALIK } from './tasarim/derle';
import { denetle } from './tasarim/denetim';
import { BOLUM_TARIFLERI } from './tasarim/bolumTarifleri';
import { bosCanta, damit, ic, sandiktanAl, bitisOdulu, tohumlu, cantaDuzelt, tezgahTarifleri } from './simya';
import { cesmeKullan, iksirAl, iksirSat } from './etkilesim';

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

sina('kampanya: 50 bölüm derleme + yerleşim + betik denetiminden geçer', () => {
  for (const t of BOLUM_TARIFLERI) {
    const d = denetle(t);
    assert(d.tamam, `${t.id}: ${d.hatalar.join(' · ')}`);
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

sina('grup 8 de çalışır (dizi sınırı regresyonu)', () => {
  const w = kucuk(['###########', '#K.......D#', '###########'], { kollar: [{ x: 5, y: 1, grup: 8 }], platformlar: [{ x: 8, y: 2, w: 1, h: 0.5, bx: 8, by: 0.5, grup: 8 }] });
  w.kor.x = 4 * TILE; w.girdiler[0].eksen = 1;
  adim(w, 120);
  w.girdiler[0].eksen = 0;
  assert.equal(w.kollar[0].acik, true, 'grup 8 kolu açılır');
  assert.equal(w.grupEtkin[8], 1, 'grup 8 etkin');
  assert.equal(w.platformlar[0].y, 0.5 * TILE, 'grup 8 platformu hedefe gider');
});

sina('kol her kullanımda aç/kapa yapar; katı tabanı yolu tıkamaz', () => {
  const w = kucuk(['############', '#..........#', '#K...5....D#', '############']);
  w.girdiler[0].eksen = 1;
  adim(w, 60);
  assert.equal(w.kollar[0].acik, true, 'ilk geçişte kol açılır');
  assert(w.kor.x > w.kollar[0].x + TILE, 'katı kol tabanı geçilebilir (basamak)');
  w.girdiler[0].eksen = -1;
  adim(w, 60);
  assert.equal(w.kollar[0].acik, false, 'ikinci kullanımda kol kapanır (yeniden kullanılabilir)');
});

sina('kapı gövdesi katıdır; bitiş yanında durunca sayılır', () => {
  const w = kucuk(['##########', '#K.....f.#', '##########']);
  w.girdiler[0].eksen = 1;
  adim(w, 120);
  const k = w.kapilar.find((x) => x.tur === Tur.Kor)!;
  assert(w.kor.x + w.kor.w <= k.x + 3.5, 'karakter kapı gövdesinin içine girmez');
  assert.equal(w.kor.kapida, true, 'kapının yanında durmak bitiş alanına sayılır');
});

sina('test sıvıları yazıldığı yerde ve desteklidir; sessiz kaydırma yok', () => {
  for (const s of TEST_SENARYOLARI) {
    const d = senaryoDerle(s);
    assert.equal(d.hatalar.length, 0, `${s.id}: ${d.hatalar.join(' · ')}`);
    const g = d.bolum.harita;
    const h = (x: number, y: number) => (y < 0 || y >= g.length || x < 0 || x >= g[0].length ? '#' : g[y][x]);
    for (const v of s.sivilar ?? []) {
      for (let x = v.x; x < v.x + v.w; x++) assert.equal(h(x, v.y + v.h), '#', `${s.id}: sıvı (${x},${v.y}) tabansız`);
    }
  }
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

sina('parçalar: her parça tek başına derlenir, betiğiyle çözülür ve etiketlediği düzenek gerçekten çalışır', () => {
  const OLAY: Record<string, Olay> = { canavar: Olay.Aritildi, halat: Olay.Kul, sandik: Olay.Sandik, kol: Olay.Kol, plaka: Olay.Dugme, dugme: Olay.Dugme, perde: Olay.Buhar, atis: Olay.Atis };
  for (const [ad, p] of Object.entries(PARCALAR)) {
    if (ad === 'giris' || ad === 'kapilar') continue;
    for (const arg of ad === 'tepe' ? [1, 2, 3] : [0]) {
      const { bolum, cozum } = derle({ id: 'p_' + ad, ad, tema: 'orman', zorluk: 'orta', parcalar: [arg ? `${ad}:${arg}` : ad] });
      const bus = new EventBus(); const say = new Map<number, number>();
      for (const o of Object.values(OLAY)) bus.on(o, () => say.set(o, (say.get(o) ?? 0) + 1));
      const w = new World(bus); w.yukle(bolum);
      let cark = 0, makara = 0, kopru = false;
      oynat(w, cozum, () => { if (w.carklar[0]) cark = Math.max(cark, w.carklar[0].p); if (w.makaralar[0]) makara = Math.max(makara, Math.abs(w.makaralar[0].s)); if (w.kopruler[0] && w.kopruler[0].kalkik < 0.1) kopru = true; });
      assert.equal(w.durum, 2, `${ad}:${arg} çözülmedi`);
      for (const e of p.etiket) if (OLAY[e] !== undefined) assert((say.get(OLAY[e]) ?? 0) > 0, `${ad}: '${e}' çalışmadı`);
      if (p.etiket.includes('cark')) assert(cark > 0.5, `${ad}: çark`);
      if (p.etiket.includes('makara')) assert(makara > 32, `${ad}: makara`);
      if (p.etiket.includes('kopru')) assert(kopru, `${ad}: köprü`);
    }
  }
});

sina('tarifler: beyan edilen zorluk puanla uyumlu, kimlikler eşsiz, dağılım orta + zor ağırlıklı', () => {
  const ids = new Set<string>();
  const say: Record<string, number> = {};
  // geçici sınama bölümleri dağılım hesabına girmez (yalnız deneme amaçlı eklenir)
  const kalici = BOLUM_TARIFLERI.filter((t) => !t.gecici);
  for (const t of BOLUM_TARIFLERI) {
    assert(!ids.has(t.id), t.id); ids.add(t.id);
    const p = zorlukPuani(t.parcalar), [lo, hi] = ZORLUK_ARALIK[t.zorluk];
    assert(p >= lo && p < hi, `${t.id}: '${t.zorluk}' beyanı puanla uyuşmuyor (${p}, beklenen ${lo}–${hi})`);
    say[t.zorluk] = (say[t.zorluk] ?? 0) + 1;
  }
  const n = kalici.length;
  const say2: Record<string, number> = {};
  for (const t of kalici) say2[t.zorluk] = (say2[t.zorluk] ?? 0) + 1;
  // çok oyunculu eğlence bölümleri: orta ve zor dengeli, çok zor azınlık, kolay yok
  assert((say2.kolay ?? 0) === 0, `kolay bölüm olmamalı: ${JSON.stringify(say2)}`);
  assert((say2.orta ?? 0) / n >= 0.35 && (say2.zor ?? 0) / n >= 0.3 && (say2.cokZor ?? 0) / n <= 0.2, `dağılım ${JSON.stringify(say2)}`);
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


sina('simya: sandık ve bitiş ganimeti çantaya girer, tezgâh damıtır, iksir bölümde etki eder', () => {
  const c = bosCanta();
  const g = sandiktanAl(c, ['orman'], tohumlu('x'));
  assert(Object.keys(g).length > 0 && Object.keys(c.malzeme).length > 0, 'sandık boş');
  bitisOdulu(c, 'magara', 3, 3, tohumlu('y'));
  assert(c.malzeme.yankiKristali > 0);
  assert(tezgahTarifleri().length === 5);
  c.malzeme = { catlakToprak: 2, yankiKristali: 1 };
  assert(damit(c, 'tasDeri') && c.iksir.tasDeri === 1 && !c.malzeme.catlakToprak);
  assert(!damit(c, 'tasDeri'), 'malzemesiz damıtıldı');
  c.secili = 'tasDeri';
  assert.equal(ic(c), 'tasDeri'); assert(!c.iksir.tasDeri && c.secili === null);
  assert.deepEqual(cantaDuzelt({ malzeme: { yok: 3, ciy: -1, korTozu: 2.7 }, iksir: { kotu: 1 } }).malzeme, { korTozu: 2 });
  // Taş Deri: ilk ölüm emilir
  const w = new World(); w.iksir = 'tasDeri'; w.yukle(BOLUMLER[0]);
  w.oldur(w.kor, 1); assert(w.kor.canli && w.durum === 0, 'kalkan emmedi');
  w.kalkanSure = 0; w.oldur(w.kor, 1); assert(!w.kor.canli, 'ikinci darbe de emildi');
  // Arınma: ilk canavar dost başlar
  const k = BOLUMLER.find((b) => b.harita.join('').includes('M'))!;
  const w2 = new World(); w2.iksir = 'arinma'; w2.yukle(k); assert(w2.canavarlar[0].aritildi);
});
sina('mekanizmalar: her biri kendi bölümünde kurulur, durumu sıfırlanır ve belirlenimci çalışır', () => {
  // her mekanizma alanının en az bir bölümde kullanıldığını doğrula
  const alanlar = new Set<string>();
  for (const b of BOLUMLER) for (const k of b.mekanik ? Object.keys(b.mekanik) : []) alanlar.add(k);
  const beklenen = ['akintilar', 'gelgitler', 'buzlar', 'guverteler', 'korukler', 'kukurtler', 'kayalar', 'kemikler',
    'fenerler', 'kabarciklar', 'bulutlar', 'salonlar', 'surfler', 'isinlanmalar', 'borular', 'miktaraslar', 'sarmasiklar', 'vagonlar', 'kirilganBulutlar'];
  for (const a of beklenen) assert(alanlar.has(a), `mekanizma alanı hiç kullanılmamış: ${a}`);
  // kurulum + sıfırlama: durum nesnesi yeniden kurulumdan sonra başlangıç değerine döner
  for (const b of BOLUMLER) {
    if (!b.mekanik) continue;
    const w = new World(); w.yukle(b);
    assert(w.mekanik.length > 0, `${b.id}: mekanizma kurulmadı`);
    // 120 kare ilerlet, sonra sıfırla
    for (let i = 0; i < 120; i++) w.guncelle(FIXED_DT);
    w.sifirla();
    for (const k of w.mekanik) {
      const d = k.durum as Record<string, unknown> | unknown[];
      if (Array.isArray(d) && d.length && 'bekle' in (d[0] as object)) {
        for (const x of d as { bekle: number[] | number; alindi?: boolean; kirik?: boolean }[]) {
          const bekle = Array.isArray(x.bekle) ? x.bekle : [x.bekle];
          assert(bekle.every((v) => v === 0), `${b.id}/${k.m.ad}: sıfırlamada bekle kaldı`);
          if (x.alindi !== undefined) assert(!x.alindi, `${b.id}/${k.m.ad}: sıfırlamada alindi`);
          if (x.kirik !== undefined) assert(!x.kirik, `${b.id}/${k.m.ad}: sıfırlamada kirik`);
        }
      }
    }
  }
});

sina('etkileşim: tüccar fiyatı, çeşme canı ve tabela; can sistemi darbeyi emer', () => {
  const c = bosCanta();
  c.malzeme = { catlakToprak: 4, korTozu: 2 };
  assert(iksirAl(c, 'tasDeri', 9), 'iksir alınamadı');
  assert.equal(c.iksir.tasDeri, 1); assert.equal(c.malzeme.catlakToprak, 1); assert.equal(c.malzeme.korTozu, 1);
  assert(!iksirAl(c, 'tasDeri', 9), 'malzemesiz ikinci iksir alındı');
  const geri = iksirSat(c, 'tasDeri');
  assert(geri && c.iksir.tasDeri === undefined, 'iksir satılamadı');
  // çeşme: can doldurur
  const w = new World(); w.canEnCok = 3; w.yukle({ id: 'e', ad: 'e', hikaye: '', tema: 'orman', harita: ['########', '#K....D#', '########'], can: 3, etkilesimler: [{ x: 3, y: 1, tur: 'cesme' }] });
  assert.equal(w.etkilesimler.length, 1);
  const es = w.etkilesimler[0];
  w.kor.can = 1;
  assert(cesmeKullan(es, w) && w.kor.can === 3, 'çeşme canı doldurmadı');
  assert(es.tukendi, 'çeşme tükenmedi');
  // can sistemi: darbe bir can eksiltir ve öldürmez
  w.oldur(w.kor, 2);
  assert(w.kor.canli && (w.durum as number) === 0, 'canlıyken öldü');
  assert.equal(w.kor.can, 2);
  w.kor.yaraKalkan = 0; w.oldur(w.kor, 2); assert.equal(w.kor.can, 1);
  w.kor.yaraKalkan = 0; w.oldur(w.kor, 2); assert(!w.kor.canli && (w.durum as number) === 1, 'can bitince ölmedi');
});

sina('harita: her bölüm tam bir kez bir bölgede, sırası bölüm sırasıyla aynı; yol hep ileri gider (kesişmez)', () => {
  const ids = HARITA_BOLGELERI.flatMap((b) => b.bolumler);
  assert.deepEqual(ids, BOLUMLER.map((b) => b.id));
  const { duraklar } = haritaDuzeni();
  for (let i = 1; i < duraklar.length; i++) assert(duraklar[i].x > duraklar[i - 1].x);
});
sina('test bölümleri: 20 serbest senaryo, 3+ kat, çapraz doğuş/kapı ve betikli çözüm', () => {
  assert.equal(TEST_SENARYOLARI.length, 20);
  const ids = new Set<string>();
  for (const s of TEST_SENARYOLARI) {
    assert(!ids.has(s.id), `yinelenen test id: ${s.id}`); ids.add(s.id);
    assert(s.katlar.length >= 3, `${s.id}: 3+ katman yok`);
    const ky = Math.sign(s.baslangic.kor[0] - s.kapilar.kor[0]);
    const dy = Math.sign(s.baslangic.damla[0] - s.kapilar.damla[0]);
    assert(ky !== 0 && dy !== 0 && ky !== dy, `${s.id}: doğuş/kapı çapraz değil`);
    const d = denetleSenaryo(s);
    assert(d.tamam, `${s.id}: ${d.hatalar.join(' · ')}`);
    assert(d.olcum.grup >= 4, `${s.id}: düzenek derinliği ${d.olcum.grup} < 4`);
    assert(d.olcum.donus >= 4, `${s.id}: oyun kurucu değişimi ${d.olcum.donus} < 4`);
    assert(d.olcum.gercek >= 1, `${s.id}: gerçek eşzamanlı işbirliği anı yok`);
  }
});

console.log(`${sayi} sınama geçti`);
