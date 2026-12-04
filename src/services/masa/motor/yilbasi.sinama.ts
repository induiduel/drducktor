/**
 * Ağaç Süsleme ve Hediye Avı sınaması: `npx tsx src/services/masa/motor/yilbasi.sinama.ts` (hata → çıkış ≠ 0)
 */
import assert from 'node:assert/strict';
import type { AgacGorunum, HediyeGorunum, Motor, Rng } from '../tipler';
import { agacMotor, asisPuani, dalSayisi, komsular, konum, type AgacDurum } from './agacSusleme';
import { gidilebilir, hediyeMotor, HEDIYE_SAYI, type HediyeDurum } from './hediyeAvi';

const tohumlu = (t: number): Rng => () => {
  t = (t + 0x6d2b79f5) | 0;
  let x = Math.imul(t ^ (t >>> 15), 1 | t);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};
let say = 0;
const dene = (ad: string, f: () => void) => { f(); say++; console.log('✓', ad); };
const ok = (r: ReturnType<Motor['uygula']>) => { if ('hata' in r) throw new Error(r.hata); return r.durum; };
const hata = (r: ReturnType<Motor['uygula']>) => assert.ok('hata' in r, 'hata bekleniyordu');

function botOyun(m: Motor, n: number, ayar: object, tohum: number, sinir = 2000) {
  const rng = tohumlu(tohum), oy = Array.from({ length: n }, (_, i) => ({ id: 'o' + i }));
  let d = m.elBaslat({ oyuncular: oy, elNo: 1, baslayan: tohum % n, rng, ayar });
  for (let k = 0; k < sinir && !m.sonuc(d); k++) {
    const kim = oy.find((o) => m.botHamle(d, o.id, rng));
    assert(kim, 'kimse oynayamıyor');
    d = ok(m.uygula(d, kim.id, m.botHamle(d, kim.id, rng), rng));
  }
  assert(m.sonuc(d), 'el bitmedi');
  return d;
}

/* ---------------- ağaç süsleme ---------------- */
dene('ağaç: dal geometrisi', () => {
  assert.equal(dalSayisi(5), 15);
  assert.deepEqual(konum(0), [0, 0]);
  assert.deepEqual(konum(4), [2, 1]);
  assert.deepEqual(komsular(0, 5).sort(), [1, 2]);
  assert.deepEqual(komsular(4, 5).sort((a, b) => a - b), [1, 2, 3, 5, 7, 8]);
  assert.deepEqual(komsular(14, 5).sort((a, b) => a - b), [9, 13]);
});

dene('ağaç: komşu, sıra ve yıldız puanı', () => {
  const t: ('' | 'k' | 'a' | 'm' | 'g')[] = Array(15).fill('');
  t[1] = 'k';
  assert.equal(asisPuani(t, 5, 2, 'k'), 1 + 2); // komşu + 2'li sıra tek renk
  assert.equal(asisPuani(t, 5, 2, 'm'), 0);
  assert.equal(asisPuani(t, 5, 1, 'k'), -1); // dolu
  const dolu = t.map((x, i) => (i === 14 ? '' : x || 'a')) as typeof t;
  assert.equal(asisPuani(dolu, 5, 14, 'g'), 3); // yalnız yıldız
});

dene('ağaç: sıra, el ve torba', () => {
  const rng = tohumlu(3);
  let d = agacMotor.elBaslat({ oyuncular: [{ id: 'a' }, { id: 'b' }], elNo: 1, baslayan: 0, rng }) as AgacDurum;
  assert.equal(d.eller.a.length, 3);
  const torba = d.torba.length;
  hata(agacMotor.uygula(d, 'b', { t: 'as', el: 0, dal: 0 }, rng));
  hata(agacMotor.uygula(d, 'a', { t: 'as', el: 5, dal: 0 }, rng));
  d = ok(agacMotor.uygula(d, 'a', { t: 'as', el: 0, dal: 0 }, rng)) as AgacDurum;
  assert.equal(d.eller.a.length, 3);
  assert.equal(d.torba.length, torba - 1);
  hata(agacMotor.uygula(d, 'b', { t: 'as', el: 0, dal: 0 }, rng));
  const g = agacMotor.gorunum(d, 'b') as AgacGorunum;
  assert.equal(g.sira, 'b');
  assert.equal(g.el.length, 3);
  assert.equal((agacMotor.gorunum(d, null) as AgacGorunum).el.length, 0); // izleyici eli görmez
});

dene('ağaç: botlar 2–4 kişide ağacı bitirir, yıldız son dalı dolduranda', () => {
  for (const n of [2, 3, 4]) for (const z of ['kolay', 'orta', 'zor']) for (const boy of [4, 5]) {
    const d = botOyun(agacMotor, n, { botZorluk: z, agacBoy: boy }, n * 7 + boy) as AgacDurum;
    assert.ok(d.dallar.every((x) => x));
    assert.equal(d.yildiz, d.son!.o);
    const s = agacMotor.sonuc(d)!;
    assert.ok(s.kazananlar.length >= 1);
  }
});

dene('ağaç: orta bot rastgeleden çok puan alır (ortalama)', () => {
  let orta = 0, kolay = 0;
  for (let t = 1; t <= 30; t++) {
    const rng = tohumlu(t);
    let d = agacMotor.elBaslat({ oyuncular: [{ id: 'o' }, { id: 'k' }], elNo: 1, baslayan: t % 2, rng, ayar: { botZorluk: 'orta' } }) as AgacDurum;
    while (!d.sonuc) {
      const kim = d.oyuncular[d.siraNo % 2];
      const hamle = kim === 'o' ? agacMotor.botHamle(d, kim, rng) : agacMotor.botHamle({ ...d, zorluk: 'kolay' }, kim, () => 0.1);
      d = ok(agacMotor.uygula(d, kim, hamle, rng)) as AgacDurum;
    }
    orta += d.puan.o; kolay += d.puan.k;
  }
  assert.ok(orta > kolay, `orta ${orta} kolay ${kolay}`);
});

/* ---------------- hediye avı ---------------- */
dene('hediye: kurulum köşeler, hediyeler, bağlantılı bahçe', () => {
  const d = hediyeMotor.elBaslat({ oyuncular: [{ id: 'a' }, { id: 'b' }], elNo: 1, baslayan: 0, rng: tohumlu(5) }) as HediyeDurum;
  assert.equal(d.konum.a, 0);
  assert.equal(d.konum.b, 48);
  assert.equal(Object.keys(d.hediyeler).length, HEDIYE_SAYI);
  assert.equal(d.engel.filter(Boolean).length, 8);
  for (const i of Object.keys(d.hediyeler)) assert.ok(!d.engel[Number(i)]);
});

dene('hediye: en çok 2 adım, engelden ve oyuncudan geçilmez, hediye alınır', () => {
  const rng = tohumlu(9);
  let d = hediyeMotor.elBaslat({ oyuncular: [{ id: 'a' }, { id: 'b' }], elNo: 1, baslayan: 0, rng }) as HediyeDurum;
  d = { ...d, engel: Array(49).fill(false), hediyeler: { 2: 3, 30: 1 }, konum: { a: 0, b: 1 } };
  assert.ok(!gidilebilir(d, 'a').includes(1)); // b'nin karesi
  assert.ok(!gidilebilir(d, 'a').includes(2)); // b'nin üstünden geçemez (0→1→2)
  hata(hediyeMotor.uygula(d, 'a', { t: 'yuru', hedef: 21 }, rng)); // 3 adım
  d = ok(hediyeMotor.uygula(d, 'a', { t: 'yuru', hedef: 14 }, rng)) as HediyeDurum;
  assert.equal(d.konum.a, 14);
  d = ok(hediyeMotor.uygula(d, 'b', { t: 'yuru', hedef: 2 }, rng)) as HediyeDurum;
  assert.equal(d.puan.b, 3);
  assert.equal(d.hediyeler[2], undefined);
  d = ok(hediyeMotor.uygula(d, 'a', { t: 'kal' }, rng)) as HediyeDurum;
  assert.equal(d.konum.a, 14);
  const g = hediyeMotor.gorunum(d, 'a') as HediyeGorunum;
  assert.equal(g.sira, 'b');
});

dene('hediye: botlar 2–4 kişide bitirir; puanlar hediye toplamını aşmaz', () => {
  for (const n of [2, 3, 4]) for (const z of ['kolay', 'orta', 'zor']) {
    const d = botOyun(hediyeMotor, n, { botZorluk: z }, n * 11 + z.length) as HediyeDurum;
    const top = Object.values(d.puan).reduce((a, b) => a + b, 0);
    assert.ok(top <= 3 * 2 + 2 * 3 + 1 * 4);
    assert.ok(hediyeMotor.sonuc(d)!.kazananlar.length >= 1);
  }
});

console.log(`yılbaşı: ${say} sınama tamam`);
