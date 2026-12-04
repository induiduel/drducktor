/** Hikâye Zinciri sınamaları: npx tsx src/services/masa/motor/hikaye.sinama.ts */
import assert from 'node:assert/strict';
import { HIKAYE_KELIMELER, cumleSayisiBul, hikayeMotor, kelimeGecti, type HikayeDurum, type HikayeGorunum } from './hikaye';

let n = 0;
const t = (ad: string, f: () => void) => { f(); n++; console.log('  ✓', ad); };
let tohum = 5;
const rng = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
const O = ['a', 'b', 'c'];
const yeni = (ids = O) => hikayeMotor.elBaslat({ oyuncular: ids.map((id) => ({ id })), elNo: 1, baslayan: 0, rng }) as HikayeDurum;
const uy = (d: HikayeDurum, o: string, h: object, z = Date.now()) => { const r = hikayeMotor.uygula(d, o, { ...h, z }, rng); if ('hata' in r) throw new Error(r.hata); return r.durum as HikayeDurum; };
const gor = (d: HikayeDurum, b: string | null) => hikayeMotor.gorunum(d, b) as HikayeGorunum;

t('Türkçe ekli eşleşme (yumuşama dahil), yanlış eşleşme yok', () => {
  assert.ok(kelimeGecti('Kitabımı masada unuttum.', 'kitap'));
  assert.ok(kelimeGecti('Ağacın altında oturduk.', 'ağaç'));
  assert.ok(kelimeGecti('Rengi solmuştu.', 'renk'));
  assert.ok(kelimeGecti('KEDİLER kaçtı', 'kedi'));
  assert.ok(kelimeGecti('Rüzgarla geldi', 'rüzgâr'));
  assert.ok(!kelimeGecti('Bir kapak buldum', 'kapı'));
  assert.ok(!kelimeGecti('Kediotu çayı içtim, sonra uyudum ve rüyamda kediotunu gördüm', 'mektup'));
  assert.ok(HIKAYE_KELIMELER.every((k) => k.replace(/â/g, 'a').length >= 4), 'kısa kelime yok');
  assert.equal(new Set(HIKAYE_KELIMELER).size, HIKAYE_KELIMELER.length);
});
t('gizli kelimeler yalnız sahibine; sıra ve cümle sayısı', () => {
  const d = yeni();
  assert.equal(gor(d, 'a').benim!.length, 2);
  assert.equal(gor(d, 'b').kelimeler, null);
  assert.ok(!JSON.stringify(gor(d, 'b')).includes(`"${d.kelimeler.a[0]}"`));
  assert.equal(d.toplamCumle, 9); assert.equal(cumleSayisiBul(2), 8); assert.equal(cumleSayisiBul(6), 12);
  assert.throws(() => uy(d, gor(d, null).sira === 'a' ? 'b' : 'a', { t: 'yaz', metin: 'bir iki üç dört' }));
  assert.throws(() => uy(d, gor(d, null).sira!, { t: 'yaz', metin: 'çok kısa' }));
});
t('kelimeyi yerleştirme, oylama (kendi cümlesine oy yok), hepsi yerleşince kazanılır', () => {
  let d = yeni();
  while (d.asama === 'yaz') {
    const s = gor(d, null).sira!;
    const kalan = d.kelimeler[s].filter((k) => !d.tamam[s].includes(k));
    d = uy(d, s, { t: 'yaz', metin: kalan.length ? `Sonra herkes ${kalan[0]} gördü.` : 'Ve gün böylece bitti.' });
  }
  assert.equal(d.asama, 'oy');
  assert.ok(Object.values(d.tamam).every((l) => l.length === 2));
  const kendi = d.cumleler.findIndex((c) => c.o === 'a');
  assert.throws(() => uy(d, 'a', { t: 'oy', cumle: kendi }));
  const ilkB = d.cumleler.findIndex((c) => c.o === 'b');
  d = uy(d, 'a', { t: 'oy', cumle: ilkB }); d = uy(d, 'b', { t: 'oy', cumle: d.cumleler.findIndex((c) => c.o === 'c') }); d = uy(d, 'c', { t: 'oy', cumle: ilkB });
  assert.equal(d.asama, 'bitti'); assert.equal(d.kazandi, true);
  const s = hikayeMotor.sonuc(d)!;
  assert.equal(s.satirlar.find((x) => x.id === 'b')!.puan, 6 + 2);
  assert.deepEqual(gor(d, 'a').enIyi, [ilkB]);
});
t('süre dolarsa boş cümle; kelime eksik kalırsa kaybedilir', () => {
  let d = yeni(['a', 'b']);
  while (d.asama === 'yaz') d = uy(d, 'a', { t: 'sureBitti' }, d.bitis + 1);
  assert.equal(d.cumleler[0].metin, '');
  d = uy(d, 'a', { t: 'sureBitti' }, d.bitis + 1);
  assert.equal(d.kazandi, false);
});
t('bot: kendi kelimesini şablonla yerleştirir ve oy verir', () => {
  let d = yeni(['a', 'b']);
  d.basZ -= 60_000;
  while (d.asama === 'yaz') { const s = gor(d, null).sira!; d = uy(d, s, hikayeMotor.botHamle(d, s, rng) as object); d.basZ -= 60_000; }
  assert.ok(Object.values(d.tamam).every((l) => l.length === 2), JSON.stringify(d.cumleler));
  const h = hikayeMotor.botHamle(d, 'a', rng) as { t: string; cumle: number };
  assert.equal(h.t, 'oy'); assert.notEqual(d.cumleler[h.cumle].o, 'a');
});
console.log(`${n} sınama geçti.`);
