/**
 * Ateş ve Su katı cisim sınaması: `npx tsx src/services/masa/motor/atesSuKati.sinama.ts`
 * Düğme ve kol katı gövdedir (üstüne basılır, içinden geçilmez); taşıyıcılar (platform, tabla), düşen tahta, halat ve
 * kutular karakteri duvara/katıya gömmez; gömülen karakter en yakın boş yere çıkar.
 */
import assert from 'node:assert/strict';
import type { AtesSuBolum } from './atesSuBolumler';
import { adim, hazirla, KAR_G, KAR_Y, KUTU, SAG, SOL, yeniDunya, type Dunya, type Hazir, type Kim } from './atesSuFizik';

let say = 0, hata = 0;
const dene = (ad: string, f: () => void) => {
  try { f(); say++; console.log('✓', ad); } catch (e) { hata++; console.error('✗', ad, '—', (e as Error).message); }
};

/** küçük bölüm: harita satırları + nesneler */
const bolum = (harita: string[], ek: Partial<AtesSuBolum> = {}): AtesSuBolum => {
  // Damla verilmediyse sağ üst köşede başlar (sınamaya karışmaz)
  if (!harita.some((s) => s.includes('s'))) harita = harita.map((s, j) => (j === 1 ? s.slice(0, 10) + 's' + s.slice(11) : s));
  return { id: 'sinama', ad: 'sınama', ipucu: '', harita, dugmeler: [], kollar: [], gecitler: [], platformlar: [], ...ek };
};

type R = { x: number; y: number; w: number; h: number };
const kesisir = (a: R, b: R) => a.x < b.x + b.w - 1e-6 && a.x + a.w > b.x + 1e-6 && a.y < b.y + b.h - 1e-6 && a.y + a.h > b.y + 1e-6;
const kar = (d: Dunya, kim: Kim): R => ({ x: d[kim].x, y: d[kim].y, w: KAR_G, h: KAR_Y });
/** karakter bir duvar karesine gömülü mü */
const duvarda = (h: Hazir, d: Dunya, kim: Kim) => {
  const r = kar(d, kim);
  for (let j = Math.floor(r.y); j <= Math.floor(r.y + r.h - 1e-6); j++) for (let i = Math.floor(r.x); i <= Math.floor(r.x + r.w - 1e-6); i++)
    if (h.hucre[j]?.[i] === '#' && kesisir(r, { x: i, y: j, w: 1, h: 1 })) return true;
  return false;
};
const yuru = (h: Hazir, d: Dunya, kim: Kim, hedefX: number, sinir = 400, her?: () => void) => {
  for (let i = 0; i < sinir && Math.abs(d[kim].x + KAR_G / 2 - hedefX) > 0.06; i++) {
    const bit = hedefX > d[kim].x + KAR_G / 2 ? SAG : SOL;
    adim(h, d, kim === 'ates' ? { ates: bit, su: 0 } : { ates: 0, su: bit });
    her?.();
  }
};
const bekle = (h: Hazir, d: Dunya, n: number, her?: () => void) => { for (let i = 0; i < n; i++) { adim(h, d, { ates: 0, su: 0 }); her?.(); } };

const DUZ = [
  '############',
  '#          #',
  '#          #',
  '#          #',
  '#a      A S#',
  '############',
];

dene('düğme katı basamaktır: üstüne çıkılır (içine gömülmez), basılınca çöker ama içinden geçilmez; düğme basılır', () => {
  const h = hazirla(bolum(DUZ, { dugmeler: [{ x: 4, y: 4, hedef: 'g' }], gecitler: [{ id: 'g', x: 6, y: 1, w: 1, h: 1 }] }));
  const d = yeniDunya(h);
  bekle(h, d, 10);
  let enAlt = 0;
  yuru(h, d, 'ates', 4.5, 400, () => { if (d.ates.x + KAR_G > 4.15 && d.ates.x < 4.85) enAlt = Math.max(enAlt, d.ates.y + KAR_Y); });
  bekle(h, d, 30);
  assert.ok(d.ates.y + KAR_Y < 5 - 0.03, `düğmenin üstünde durmalı (ayak ${d.ates.y + KAR_Y})`);
  assert.ok(enAlt < 5 - 0.03, `düğmenin içinden geçmemeli (en alt ayak ${enAlt})`);
  assert.ok(d.gecit[0] > 0.5, 'düğme basılı: geçit açılıyor');
  // düğmenin öbür yanına yürüyüp iner: takılmaz
  yuru(h, d, 'ates', 6.5);
  assert.ok(Math.abs(d.ates.x + KAR_G / 2 - 6.5) < 0.1, `düğmeyi aşıp geçer (x ${d.ates.x})`);
  bekle(h, d, 20);
  assert.ok(Math.abs(d.ates.y + KAR_Y - 5) < 1e-6, 'yere iner');
});

dene('kol gövdesi katıdır: karakter tabanına çarpar, üstünden aşar ve yürüme yönüyle kolu çevirir (eski etkileşim)', () => {
  const h = hazirla(bolum(DUZ, { kollar: [{ x: 4, y: 4, hedef: 'g' }], gecitler: [{ id: 'g', x: 6, y: 1, w: 1, h: 1 }] }));
  const d = yeniDunya(h);
  bekle(h, d, 10);
  let enAlt = 0;
  yuru(h, d, 'ates', 7.5, 400, () => { if (d.ates.x + KAR_G > 4.3 && d.ates.x < 4.7) enAlt = Math.max(enAlt, d.ates.y + KAR_Y); });
  assert.ok(enAlt < 5 - 0.05, `kolun tabanının içinden geçmemeli (en alt ayak ${enAlt})`);
  assert.equal(d.kollar[0], true, 'sağa yürüyünce kol sağa yatar');
  yuru(h, d, 'ates', 2.5);
  assert.equal(d.kollar[0], false, 'sola yürüyünce sola');
  assert.ok(Math.abs(d.ates.x + KAR_G / 2 - 2.5) < 0.1, 'takılmadan geri döner');
});

dene('tünelde (tavan hemen üstte) düğme ve kol geçişi kapatmaz', () => {
  const T = [
    '############',
    '############',
    '#a       ###',
    '###########S',
    '#  A  s    #',
    '############',
  ];
  const h = hazirla(bolum(T, { dugmeler: [{ x: 3, y: 2, hedef: 'g' }], kollar: [{ x: 5, y: 2, hedef: 'p' }] }));
  const d = yeniDunya(h);
  bekle(h, d, 10);
  yuru(h, d, 'ates', 7.5);
  assert.ok(Math.abs(d.ates.x + KAR_G / 2 - 7.5) < 0.1, `tünelin sonuna varır (x ${d.ates.x})`);
  assert.equal(d.kollar[0], true);
  assert.ok(!duvarda(h, d, 'ates'));
});

dene('tavanı yalnız yanında olan düğme de alçaktır: alçak tavan altından gelen karakter takılmaz', () => {
  const T = [
    '############',
    '#          #',
    '#####  #####',
    '#a        S#',
    '#######  ###',
    '# A s      #',
    '############',
  ];
  const h = hazirla(bolum(T, { dugmeler: [{ x: 5, y: 3, hedef: 'g' }] }));
  const d = yeniDunya(h);
  bekle(h, d, 10);
  yuru(h, d, 'ates', 8.5);
  assert.ok(Math.abs(d.ates.x + KAR_G / 2 - 8.5) < 0.1, `düğmeyi aşar (x ${d.ates.x})`);
  yuru(h, d, 'ates', 1.5);
  assert.ok(Math.abs(d.ates.x + KAR_G / 2 - 1.5) < 0.1, `geri döner (x ${d.ates.x})`);
});

dene('su havuzu üstündeki düğme (havuzda basılan) katı değil: Damla havuzda yürüyüp basar', () => {
  const H = [
    '############',
    '#          #',
    '#          #',
    '#s     A Sa#',
    '##WW########',
    '############',
  ];
  const h = hazirla(bolum(H, { dugmeler: [{ x: 2, y: 3, hedef: 'g' }], gecitler: [{ id: 'g', x: 5, y: 1, w: 1, h: 1 }] }));
  const d = yeniDunya(h);
  bekle(h, d, 10);
  yuru(h, d, 'su', 2.5);
  bekle(h, d, 30);
  assert.ok(!d.olum);
  assert.ok(d.gecit[0] > 0.3, 'havuzdaki Damla düğmeye basar');
});

dene('yükselen platform karakteri tavana gömmez (sıkışmaz: platform durur), karakter sonra yürüyebilir', () => {
  const P = [
    '############',
    '#          #',
    '#   ####   #',
    '#          #',
    '#          #',
    '#          #',
    '#   a   A S#',
    '#          #',
    '############',
  ];
  const h = hazirla(bolum(P, { platformlar: [{ x: 3, y: 7, w: 3, h: 0.5, dx: 0, dy: -5, hedef: 'p' }], kollar: [{ x: 9, y: 7, hedef: 'p', acik: true }] }));
  const d = yeniDunya(h);
  let gomuldu = 0;
  bekle(h, d, 200, () => { if (duvarda(h, d, 'ates')) gomuldu++; });
  assert.equal(gomuldu, 0, 'karakter tavana gömülmemeli');
  assert.ok(d.ates.y >= 3 - 1e-6, `başı tavanın altında (y ${d.ates.y})`);
  // platformun üstünden yürüyüp iner
  yuru(h, d, 'ates', 7.5, 400, () => { if (duvarda(h, d, 'ates')) gomuldu++; });
  assert.equal(gomuldu, 0);
  assert.ok(Math.abs(d.ates.x + KAR_G / 2 - 7.5) < 0.1, `takılmadan yürür (x ${d.ates.x})`);
});

dene('yana kayan platform yanındaki karakteri duvara gömmez', () => {
  const P = [
    '############',
    '#          #',
    '#          #',
    '#      #   #',
    '#     a#A S#',
    '############',
  ];
  const h = hazirla(bolum(P, { platformlar: [{ x: 1, y: 4, w: 2, h: 1, dx: 4, dy: 0, hedef: 'p' }], kollar: [{ x: 9, y: 4, hedef: 'p', acik: true }] }));
  const d = yeniDunya(h);
  let gomuldu = 0;
  bekle(h, d, 200, () => { if (duvarda(h, d, 'ates')) gomuldu++; });
  assert.equal(gomuldu, 0, 'karakter duvara gömülmemeli');
  const r = kar(d, 'ates'), p = d.platformlar[0];
  assert.ok(!kesisir(r, { x: p.x, y: p.y, w: 2, h: 1 }), 'platformun içinde de kalmaz');
});

dene('makara tablası yükselirken karakteri tavana gömmez', () => {
  const P = [
    '############',
    '#          #',
    '#          #',
    '#          #',
    '#  ###     #',
    '#  a    A S#',
    '#          #',
    '#          #',
    '############',
  ];
  const h = hazirla(bolum(P, { teraziler: [{ tip: 'makara', a: { x: 7, y: 6.5 }, b: { x: 2, y: 6.5 }, w: 3, genlik: 3 }] }));
  const d = yeniDunya(h);
  // A tablasına ağır taş konur, B tablası (Kor'un altı) kalkar
  d.kutular.push({ x: 7.5, y: 5.5, vy: 0, agir: true });
  let gomuldu = 0;
  bekle(h, d, 300, () => { if (duvarda(h, d, 'ates')) gomuldu++; });
  assert.equal(gomuldu, 0, 'karakter tavana gömülmemeli');
  assert.ok(d.ates.y >= 5 - 1e-6, `tavanın içinden üste geçmemeli (y ${d.ates.y})`);
});

dene('düşen tahta yerine dönerken altında duran karakterin içine doğmaz, karakteri üstüne ışınlamaz', () => {
  const P = [
    '############',
    '#          #',
    '#          #',
    '#  a       #',
    '#          #',
    '#       A S#',
    '############',
  ];
  const h = hazirla(bolum(P, { platformlar: [{ x: 2, y: 5.4, w: 2, h: 0.3, dx: 0, dy: 0, dus: true }] }));
  const d = yeniDunya(h);
  let ic = 0, sicra = 0, y = d.ates.y;
  bekle(h, d, 400, () => {
    const p = d.platformlar[0];
    if (p.vy === undefined && kesisir(kar(d, 'ates'), { x: p.x, y: p.y, w: 2, h: 0.3 })) ic++;
    sicra = Math.max(sicra, y - d.ates.y); y = d.ates.y;
  });
  assert.equal(ic, 0, 'tahta karakterin içinde olmamalı');
  assert.ok(sicra < 0.2, `karakter tahtanın üstüne ışınlanmamalı (bir adımda ${sicra} kare yukarı)`);
});

dene('halat gerilince vidanın dibinde duran karakter halata gömülüp geri ışınlanmaz', () => {
  const P = [
    '############',
    '#          #',
    '#          #',
    '#          #',
    '#  a    A S#',
    '######  ####',
    '############',
  ];
  const h = hazirla(bolum(P, { halatlar: [{ a: { x: 3, y: 4 }, b: { x: 8, y: 4 } }] }));
  const d = yeniDunya(h);
  bekle(h, d, 10);
  assert.ok(d.halat[0], 'başlangıçta vidaya değiyor: halat gerildi');
  const x0 = d.ates.x;
  for (let i = 0; i < 30; i++) adim(h, d, { ates: SAG, su: 0 });
  assert.ok(d.ates.x > x0 + 0.5, `sağa yürür, geri ışınlanmaz (x ${x0} → ${d.ates.x})`);
});

dene('üstüne kutu düşen karakter kutunun içinde kalmaz, kutunun üstüne ışınlanmaz', () => {
  const P = [
    '############',
    '#   k      #',
    '#          #',
    '#          #',
    '#   a   A S#',
    '############',
  ];
  const h = hazirla(bolum(P));
  const d = yeniDunya(h);
  let ic = 0, sicra = 0, y = d.ates.y;
  bekle(h, d, 120, () => {
    if (kesisir(kar(d, 'ates'), { x: d.kutular[0].x, y: d.kutular[0].y, w: KUTU, h: KUTU })) ic++;
    sicra = Math.max(sicra, y - d.ates.y); y = d.ates.y;
  });
  assert.equal(ic, 0, 'kutu karakterin içinde olmamalı');
  assert.ok(sicra < 0.2, `karakter kutunun üstüne ışınlanmamalı (bir adımda ${sicra} kare yukarı)`);
  assert.ok(d.kutular[0].y + KUTU <= d.ates.y + 1e-6, 'kutu karakterin başında durur');
  const x0 = d.ates.x;
  for (let i = 0; i < 40; i++) adim(h, d, { ates: SAG, su: 0 });
  assert.ok(d.ates.x > x0 + 1, 'karakter sonra yürüyebilir');
});

dene('gömülen karakter en yakın boş yere çıkar (ayrıştırma)', () => {
  const h = hazirla(bolum(DUZ));
  const d = yeniDunya(h);
  bekle(h, d, 5);
  d.ates.y += 0.4; // tabana gömül
  adim(h, d, { ates: 0, su: 0 });
  assert.ok(!duvarda(h, d, 'ates'));
  assert.ok(Math.abs(d.ates.y + KAR_Y - 5) < 0.02, `yukarı çıkar (ayak ${d.ates.y + KAR_Y})`);
  d.ates.x = 0.8; // sol duvara gömül
  adim(h, d, { ates: 0, su: 0 });
  assert.ok(!duvarda(h, d, 'ates') && d.ates.x >= 1 - 1e-6, `sağa çıkar (x ${d.ates.x})`);
});

if (hata) { console.error(`${hata} sınama düştü`); process.exit(1); }
console.log(`${say} sınama geçti`);
