/**
 * Ateş ve Su canavar davranışı ve efekt fiziği sınaması: `npx tsx src/services/masa/motor/atesSuCanavar.sinama.ts`
 */
import assert from 'node:assert/strict';
import { arit, CANAVAR_SIRASI, CANAVARLAR, canavarAdim, degiyorMu, vur, yeniCanavar, type CanavarCevre, type CanavarDurum } from './atesSuCanavar';
import { efektAdim, YAYICI, EFEKT_SINIR } from './atesSuEfekt';
import { BOLUMLER, type AtesSuBolum } from './atesSuBolumler';
import { adim, hazirla, yeniDunya, canavarKutu, etkinler, KAR_Y } from './atesSuFizik';

let say = 0;
const dene = (ad: string, f: () => void) => { f(); say++; console.log('✓', ad); };
const rng = (t = 1) => () => { t = (t * 16807) % 2147483647; return t / 2147483647; };
const DT = 1 / 60;

// 20 × 10 oda: zemin y=8, duvarlar x=0 ve x=19; x 12–14 arası zeminde çukur
const oda = (cukur = false): CanavarCevre['kati'] => (i, j) => i <= 0 || i >= 19 || j >= 9 || j < 0 || (j === 8 && !(cukur && i >= 12 && i <= 14));
const kos = (c: CanavarDurum, cv: CanavarCevre, sn: number, r = rng()) => { for (let i = 0; i < sn * 60; i++) c = canavarAdim(c, cv, DT, r); return c; };

dene('katalog: her canavarın geçerli boyu, canı ve bölgesi var; 3 patron', () => {
  for (const id of CANAVAR_SIRASI) { const t = CANAVARLAR[id]; assert.ok(t.boy[0] > 0 && t.boy[1] > 0 && t.can > 0 && t.bolge, id); }
  assert.equal(CANAVAR_SIRASI.filter((id) => CANAVARLAR[id].patron).length, 3);
});

dene('yerçekimi: düşen canavar zemine oturur', () => {
  const c = kos(yeniCanavar('kivilcimBocegi', 5, 2), { kati: oda() }, 1.5);
  assert.ok(c.yerde); assert.ok(Math.abs(c.y + CANAVARLAR.kivilcimBocegi.boy[1] - 8) < 0.01, `y=${c.y}`);
});

dene('yürüyen duvara çarpınca döner, uçuruma düşmez', () => {
  let c = kos(yeniCanavar('kivilcimBocegi', 15, 7.6, 1), { kati: oda() }, 4);
  assert.equal(c.yon, -1, 'duvardan dönmeli');
  c = kos(yeniCanavar('kivilcimBocegi', 9, 7.6, 1), { kati: oda(true) }, 6);
  assert.ok(c.y < 8, 'çukura düşmemeli'); assert.ok(c.x < 12, `x=${c.x}`);
});

dene('zıplayan: düzenli olarak havalanır', () => {
  const cv = { kati: oda() }, r = rng(7);
  let c = yeniCanavar('tozFaresi', 6, 7.5), enYuksek = 9;
  for (let i = 0; i < 240; i++) { c = canavarAdim(c, cv, DT, r); enYuksek = Math.min(enYuksek, c.y); }
  assert.ok(enYuksek < 6.5, `zıplamalı: ${enYuksek}`);
});

dene('yarasa: ses yokken uyur, ses gelince ona doğru uçar', () => {
  const cv: CanavarCevre = { kati: oda() };
  let c = kos(yeniCanavar('camYarasa', 4, 1), cv, 1);
  assert.equal(c.uyanik, false); assert.equal(c.x, 4);
  c = kos(c, { ...cv, ses: { x: 9, y: 6 } }, 2);
  assert.ok(c.uyanik && c.x > 6, `x=${c.x}`);
});

dene('kovalayan patron hedefe yaklaşır', () => {
  const c = kos(yeniCanavar('donukKugu', 2, 6), { kati: oda(), hedef: { x: 15, y: 7.5, vx: 0 } }, 3);
  assert.ok(c.x > 8, `x=${c.x}`);
});

dene('ayna ikizi hedefin hızını tersine çevirir', () => {
  const c = kos(yeniCanavar('aynaIkizi', 10, 7), { kati: oda(), hedef: { x: 3, y: 7, vx: 3 } }, 0.5);
  assert.ok(c.vx < 0 && c.x < 10);
});

dene('nöbetçi lale yaklaşınca saldırır ve menzili uzar', () => {
  let c = kos(yeniCanavar('etoburLale', 8, 6.5), { kati: oda() }, 1);
  const k = { x: 9.6, y: 7.1, w: 0.7, h: 0.9 };
  assert.equal(degiyorMu(c, k), false);
  c = canavarAdim(c, { kati: oda(), hedef: { x: 9.9, y: 7.5, vx: 0 } }, DT, rng());
  assert.ok(c.uyanik); assert.ok(degiyorMu(c, k));
});

dene('vuruş: zayıflık, dokunulmazlık, bölünme', () => {
  const r = rng(3);
  const b = { ...yeniCanavar('kivilcimBocegi', 5, 7), vurus: 9 };
  assert.equal(vur(b, 'ates', r)[0].can, 1, 'ateş böceğe işlemez');
  assert.deepEqual(vur(b, 'su', r), [], 'su böceği söndürür');
  const k = { ...yeniCanavar('donukKugu', 5, 5), vurus: 9 };
  const k2 = vur(k, 'ates', r)[0];
  assert.equal(k2.can, 5); assert.equal(vur(k2, 'ates', r)[0].can, 5, 'dokunulmaz');
  const m = vur({ ...yeniCanavar('murekkepBalcigi', 5, 7), vurus: 9 }, 'su', r);
  assert.equal(m.length, 2); assert.ok(m[0].olcek < 1 && m[0].yon !== m[1].yon);
});

dene('arınma: dost canavar zarar vermez, patron canı bitmeden arınmaz', () => {
  const d = arit(yeniCanavar('kulAkrebi', 5, 7));
  assert.ok(d.dost); assert.equal(degiyorMu(d, { x: 5, y: 7, w: 1, h: 1 }), false);
  assert.equal(arit(yeniCanavar('magmaOrdegi', 5, 5)).dost, false);
  assert.equal(arit({ ...yeniCanavar('magmaOrdegi', 5, 5), can: 0 }).dost, true);
});

dene('girdi değiştirilmez, aynı tohum aynı sonuç', () => {
  const c = yeniCanavar('tozFaresi', 6, 7.5), kopya = JSON.stringify(c);
  const a = kos(c, { kati: oda() }, 2, rng(5)), b = kos(c, { kati: oda() }, 2, rng(5));
  assert.equal(JSON.stringify(c), kopya); assert.deepEqual(a, b);
});

dene('efekt: buhar yükselir, damlacık düşer ve zeminden seker, ömrü biten düşer', () => {
  const r = rng(11);
  let e = [...YAYICI.buhar(5, 5, r, 8)];
  const bas = e.filter((p) => p.tur === 'buhar').reduce((t, p) => t + p.y, 0);
  const zemin = (_x: number, y: number) => y >= 6;
  for (let i = 0; i < 30; i++) e = efektAdim(e, DT, zemin);
  assert.ok(e.filter((p) => p.tur === 'buhar').reduce((t, p) => t + p.y, 0) < bas, 'buhar yükselmeli');
  assert.ok(e.filter((p) => p.tur === 'damlacik').every((p) => p.y <= 6.01), 'damlacık zeminden geçmemeli');
  for (let i = 0; i < 200; i++) e = efektAdim(e, DT, zemin);
  assert.equal(e.length, 0);
});

dene('efekt: üst sınır korunur, girdi değişmez', () => {
  const r = rng(2);
  let e = YAYICI.kivilcim(0, 0, r, EFEKT_SINIR + 50);
  const ilk = JSON.stringify(e[0]);
  const y = efektAdim(e, DT);
  assert.equal(y.length, EFEKT_SINIR); assert.equal(JSON.stringify(e[0]), ilk);
  e = y;
});

// Dünya içi: küçük bir oda, Kor solda, canavar sağda
const odaBolum = (canavarlar: AtesSuBolum['canavarlar']): AtesSuBolum => ({
  ...BOLUMLER[0], canavarlar, bocekler: [], yonca: undefined, gecitler: [], kollar: [], platformlar: [], dugmeler: [] as never,
  harita: ['############', '#          #', '#          #', '#          #', '#          #', '#a       sAS#', '############'],
} as AtesSuBolum);
const bos = { ates: 0, su: 0 };

dene('dünya: yerleştirilen canavarlar zemine oturur ve hikâye bölümlerinde yaşar', () => {
  for (const b of BOLUMLER.filter((x) => x.canavarlar?.length && !x.canavarlar.some((c) => CANAVARLAR[c.id]?.patron))) {
    const h = hazirla(b), d = yeniDunya(h);
    for (let i = 0; i < 180; i++) adim(h, d, bos, []);
    assert.equal(d.canavar.length, b.canavarlar!.length, `${b.ad}: canavar düşüp kaybolmamalı`);
  }
});

dene('dünya: yandan değen canavar karakteri yakalar', () => {
  const h = hazirla(odaBolum([{ id: 'kivilcimBocegi', x: 3, y: 5, yon: -1 }])), d = yeniDunya(h);
  for (let i = 0; i < 120 && !d.olum; i++) adim(h, d, bos);
  assert.deepEqual(d.olum, { kim: 'ates', neden: 'canavar' });
});

dene('dünya: üstüne zıplayan ezer ve seker; dost canavar zarar vermez', () => {
  const h = hazirla(odaBolum([{ id: 'kivilcimBocegi', x: 4, y: 5 }])), d = yeniDunya(h);
  for (let i = 0; i < 30; i++) adim(h, d, bos);
  const c = canavarKutu(d.canavar[0]);
  d.su.x = c.x; d.su.y = c.y - KAR_Y - 0.05; d.su.vy = 4;
  for (let i = 0; i < 10 && d.canavar.length; i++) adim(h, d, bos);
  assert.equal(d.canavar.length, 0, 'su böceği ezince söndürmeli'); assert.equal(d.olum, null);
  const h2 = hazirla(odaBolum([{ id: 'kivilcimBocegi', x: 3, y: 5, yon: -1 }])), d2 = yeniDunya(h2);
  d2.canavar[0] = { ...d2.canavar[0], dost: true };
  for (let i = 0; i < 120; i++) adim(h2, d2, bos);
  assert.equal(d2.olum, null);
});

const arena = (ad: string) => { const b = BOLUMLER.find((x) => x.ad === ad)!; const h = hazirla(b); return { b, h, d: yeniDunya(h) }; };
const gecitNo = (b: AtesSuBolum, id: string) => b.gecitler.findIndex((g) => g.id === id);

dene('patron: sıvıya düşen patron yenilir, patron geçidi ancak o zaman açılır', () => {
  for (const ad of ['Donuk Kuğu', 'Magma Ördeği']) {
    const { b, h, d } = arena(ad), gi = gecitNo(b, 'patron');
    assert.ok(!etkinler(h, d).has('patron')); assert.equal(d.gecit[gi], 0, `${ad}: başta kapalı`);
    for (let i = 0; i < 300 && d.canavar.length; i++) adim(h, d, bos);
    assert.equal(d.canavar.length, 0, `${ad}: patron sıvıda yok olmalı`);
    for (let i = 0; i < 60; i++) adim(h, d, bos);
    assert.ok(etkinler(h, d).has('patron')); assert.equal(d.gecit[gi], 1, `${ad}: geçit açılmalı`); assert.equal(d.olum, null);
  }
});

dene('patron: kapalı kapak golemi taşır ve golem yakalar; açık kapaktan zehre düşer', () => {
  let { h, d } = arena('Kondüktör Golem');
  for (let i = 0; i < 600 && !d.olum; i++) adim(h, d, bos);
  assert.equal(d.canavar.length, 1, 'kapak kapalıyken golem çukura düşmez');
  assert.deepEqual(d.olum?.neden, 'canavar');
  ({ h, d } = arena('Kondüktör Golem'));
  d.su.x = 4.15; // Damla düğmede: kapak açılır
  for (let i = 0; i < 300 && d.canavar.length; i++) adim(h, d, bos);
  assert.equal(d.canavar.length, 0); assert.equal(d.olum, null);
});

console.log(`${say} sınama geçti`);
