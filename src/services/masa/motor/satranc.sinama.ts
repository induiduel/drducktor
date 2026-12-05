/** Satranç motoru sınaması: `npx tsx src/services/masa/motor/satranc.sinama.ts` */
import assert from 'node:assert/strict';
import type { Rng } from '../tipler';
import { fenden, gosterim, konumUygula, satrancBaslangic, satrancBotSec, satrancMotor, BERABERLIK_ARALIK, yasalHamleler, yetersizTas, type Konum, type SatrancDurum } from './satranc';

const tohumlu = (t: number): Rng => () => { t = (t + 0x6d2b79f5) | 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
let adet = 0;
const sina = (ad: string, f: () => void) => { f(); adet++; console.log(`  ✓ ${ad}`); };
const kare = (s: string) => (8 - Number(s[1])) * 8 + (s.charCodeAt(0) - 97);
const perft = (k: Konum, d: number): number => (d === 0 ? 1 : yasalHamleler(k).reduce((s, m) => s + perft(konumUygula(k, m), d - 1), 0));

sina('perft: başlangıç (20, 400, 8902)', () => {
  const k = satrancBaslangic();
  assert.equal(perft(k, 1), 20); assert.equal(perft(k, 2), 400); assert.equal(perft(k, 3), 8902);
});
sina('perft: Kiwipete (48, 2039) — rok, geçerken alma, terfi', () => {
  const k = fenden('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -');
  assert.equal(perft(k, 1), 48); assert.equal(perft(k, 2), 2039);
});
sina('perft: konum 3 (14, 191, 2812)', () => {
  const k = fenden('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -');
  assert.equal(perft(k, 1), 14); assert.equal(perft(k, 2), 191); assert.equal(perft(k, 3), 2812);
});
sina('perft: konum 4 (6, 264, 9467)', () => {
  const k = fenden('r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq -');
  assert.equal(perft(k, 1), 6); assert.equal(perft(k, 2), 264); assert.equal(perft(k, 3), 9467);
});
sina('perft: konum 5 (44, 1486)', () => {
  const k = fenden('rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ -');
  assert.equal(perft(k, 1), 44); assert.equal(perft(k, 2), 1486);
});

const yeni = (ayar = {}) => satrancMotor.elBaslat({ oyuncular: [{ id: 'a' }, { id: 'b' }], elNo: 1, baslayan: 0, rng: tohumlu(1), ayar }) as SatrancDurum;
const oyna = (d: SatrancDurum, ...hamleler: string[]) => {
  for (const s of hamleler) {
    const [k, h] = [kare(s.slice(0, 2)), kare(s.slice(2, 4))];
    const kim = d.oyuncular[d.sira === 'w' ? 0 : 1];
    const r = satrancMotor.uygula(d, kim, { t: 'oyna', k, h, ...(s[4] ? { terfi: s[4] } : {}) }, tohumlu(1));
    assert(!('hata' in r), `${s}: ${JSON.stringify(r)}`);
    d = r.durum as SatrancDurum;
  }
  return d;
};

sina('çoban matı: mat kazanır, gösterim Vxf7#; girdi değişmez', () => {
  const kop = yeni(); const j = JSON.stringify(kop);
  const d = oyna(kop, 'e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7');
  assert.equal(JSON.stringify(kop), j);
  assert.equal(d.sonuc?.kazananlar[0], 'a');
  assert.equal(d.kayit[d.kayit.length - 1], 'Vxf7#');
  assert.equal(d.kayit[0], 'e4');
});
sina('sıra ve kural dışı hamle reddedilir', () => {
  const d = yeni();
  assert('hata' in satrancMotor.uygula(d, 'b', { t: 'oyna', k: kare('e7'), h: kare('e5') }, tohumlu(1)));
  assert('hata' in satrancMotor.uygula(d, 'a', { t: 'oyna', k: kare('e2'), h: kare('e5') }, tohumlu(1)));
});
sina('pat berabere', () => {
  const d0 = yeni();
  const d: SatrancDurum = { ...d0, ...fenden('7k/8/6Q1/8/8/8/8/K7 w - -'), gecmis: [] };
  const r = oyna(d, 'g6f7');
  assert.equal(r.sonuc?.neden, 'berabere');
});
sina('üç kez tekrar berabere', () => {
  const d = oyna(yeni(), 'g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8');
  assert.equal(d.sonuc?.neden, 'berabere');
});
sina('terfi seçimi: at', () => {
  const d0 = yeni();
  const d: SatrancDurum = { ...d0, ...fenden('7k/P7/8/8/8/8/8/K7 w - -'), gecmis: [] };
  const r = oyna(d, 'a7a8N');
  assert.equal(r.tahta[kare('a8')], 'N');
  assert.equal(r.kayit[0], 'a8=A');
});
sina('rok ve geçerken alma oyunda', () => {
  let d = oyna(yeni(), 'e2e4', 'a7a6', 'e4e5', 'd7d5', 'e5d6');
  assert.equal(d.tahta[kare('d5')], '');
  d = oyna(yeni(), 'g1f3', 'a7a6', 'g2g3', 'a6a5', 'f1g2', 'a5a4', 'e1g1');
  assert.equal(d.tahta[kare('g1')], 'K'); assert.equal(d.tahta[kare('f1')], 'R');
  assert.equal(d.kayit[d.kayit.length - 1], 'O-O');
});
sina('yetersiz taş', () => {
  assert(yetersizTas(fenden('8/8/8/4k3/8/8/2B5/4K3 w - -').tahta));
  assert(!yetersizTas(fenden('8/8/8/4k3/8/8/2R5/4K3 w - -').tahta));
});
sina('süre: biten kaybeder', () => {
  const d = yeni({ satrancSure: 3 });
  assert(d.saat);
  assert('hata' in satrancMotor.uygula(d, 'b', { t: 'sureBitti', z: d.saat!.sonZ + 1000 }, tohumlu(1)));
  const r = satrancMotor.uygula(d, 'b', { t: 'sureBitti', z: d.saat!.sonZ + 180001 }, tohumlu(1)) as { durum: SatrancDurum };
  assert.equal(r.durum.sonuc?.kazananlar[0], 'b');
});
sina('bot birde mat bulur, bedava taşı alır', () => {
  const k = fenden('6k1/5ppp/8/8/8/8/8/R5K1 w - -');
  const m = satrancBotSec(k, 'orta', tohumlu(2))!;
  assert.equal(gosterim(k, m), 'Ka8#');
  const k2 = fenden('4k3/8/8/3q4/8/8/3R4/4K3 w - -');
  const m2 = satrancBotSec(k2, 'zor', tohumlu(2))!;
  assert.equal(m2.h, kare('d5'));
});
sina('bot oyunları: kurala uygun hamleler', () => {
  let bitti = 0;
  for (let o = 0; o < 6; o++) {
    const rng = tohumlu(o + 5);
    let d = satrancMotor.elBaslat({ oyuncular: [{ id: 'a' }, { id: 'b' }], elNo: 1, baslayan: o % 2, rng, ayar: { botZorluk: o % 2 ? 'kolay' : 'orta' } }) as SatrancDurum;
    for (let i = 0; i < 240 && !d.sonuc; i++) {
      const kim = d.oyuncular[d.sira === 'w' ? 0 : 1];
      const h = satrancMotor.botHamle(d, kim, rng);
      assert(h);
      const r = satrancMotor.uygula(d, kim, h, rng);
      assert(!('hata' in r), JSON.stringify(r));
      d = r.durum as SatrancDurum;
    }
    if (d.sonuc) bitti++;
  }
  console.log(`    ${bitti}/6 oyun sonuçlandı`);
});

sina('beraberlik teklifi: yalnız kendi sırasında, rakip kabul eder → berabere', () => {
  const d = yeni();
  const u = (dd: SatrancDurum, o: string, t: string) => satrancMotor.uygula(dd, o, { t }, tohumlu(1));
  assert('hata' in u(d, 'b', 'beraberlikTeklif'), 'sıra dışı teklif');
  assert('hata' in u(d, 'b', 'beraberlikKabul'), 'teklif yokken kabul');
  const r = u(d, 'a', 'beraberlikTeklif') as { durum: SatrancDurum };
  assert.equal(r.durum.teklif, 'w');
  assert.equal((satrancMotor.gorunum(r.durum, 'b') as { teklif: string }).teklif, 'w');
  assert('hata' in u(r.durum, 'a', 'beraberlikKabul'), 'kendi teklifini kabul edemez');
  assert('hata' in u(r.durum, 'a', 'beraberlikTeklif'), 'bekleyen teklif varken yenisi yok');
  const k = u(r.durum, 'b', 'beraberlikKabul') as { durum: SatrancDurum };
  assert.equal(k.durum.sonuc?.neden, 'berabere');
  assert.equal(k.durum.sonuc?.kazananlar.length, 0);
});
sina('beraberlik teklifi: red, hamleyle düşme ve sıklık sınırı', () => {
  let d = yeni();
  const u = (dd: SatrancDurum, o: string, t: string) => satrancMotor.uygula(dd, o, { t }, tohumlu(1));
  d = (u(d, 'a', 'beraberlikTeklif') as { durum: SatrancDurum }).durum;
  d = oyna(d, 'e2e4'); // teklif eden oynayınca teklif durur
  assert.equal(d.teklif, 'w');
  d = oyna(d, 'e7e5'); // rakip yanıt vermeden oynarsa teklif düşer
  assert.equal(d.teklif, null);
  assert.equal(d.sonuc, null);
  assert('hata' in u(d, 'a', 'beraberlikTeklif'), 'hemen yeniden teklif edilemez');
  assert.equal((satrancMotor.gorunum(d, 'a') as { teklifEdebilir: boolean }).teklifEdebilir, false);
  const tur = ['g1f3', 'g8f6', 'b1c3', 'b8c6', 'f1c4', 'f8c5', 'd2d3', 'd7d6', 'a2a3', 'a7a6', 'h2h3', 'h7h6'];
  d = oyna(d, ...tur.slice(0, 2 * BERABERLIK_ARALIK - 4)); // teklif e4'ten önceydi: e4 e5 + bunlar = 2·ARALIK − 2 yarım hamle
  assert('hata' in u(d, 'a', 'beraberlikTeklif'));
  d = oyna(d, ...tur.slice(2 * BERABERLIK_ARALIK - 4, 2 * BERABERLIK_ARALIK - 2));
  assert.equal((satrancMotor.gorunum(d, 'a') as { teklifEdebilir: boolean }).teklifEdebilir, true);
  d = (u(d, 'a', 'beraberlikTeklif') as { durum: SatrancDurum }).durum;
  const red = u(d, 'b', 'beraberlikRed') as { durum: SatrancDurum };
  assert.equal(red.durum.teklif, null);
  assert.equal(red.durum.sonuc, null);
});
sina('bot beraberlik: açılışta reddeder, az ve eşit taşta kabul eder', () => {
  let d = yeni();
  d = (satrancMotor.uygula(d, 'a', { t: 'beraberlikTeklif' }, tohumlu(1)) as { durum: SatrancDurum }).durum;
  assert.deepEqual(satrancMotor.botHamle(d, 'b', tohumlu(1)), { t: 'beraberlikRed' });
  assert.equal((satrancMotor.botHamle(d, 'a', tohumlu(1)) as { t: string }).t, 'oyna'); // teklif eden kendi teklifini yanıtlamaz
  const az: SatrancDurum = { ...d, ...fenden('4k3/4r3/8/8/8/8/4R3/4K3 w - -'), teklif: 'w' };
  assert.deepEqual(satrancMotor.botHamle(az, 'b', tohumlu(1)), { t: 'beraberlikKabul' });
});

console.log(`\nTAMAM: ${adet} sınama`);
