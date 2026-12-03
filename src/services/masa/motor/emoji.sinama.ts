/** Emoji Bilmece sınamaları: npx tsx src/services/masa/motor/emoji.sinama.ts */
import assert from 'node:assert/strict';
import { emojiMotor, eslestir, sadelestir, uzaklik, type EmojiDurum, type EmojiGorunum } from './emoji';
import { EMOJI_BILMECELER } from './emojiBilmece';

let n = 0;
const t = (ad: string, f: () => void) => { f(); n++; console.log('  ✓', ad); };
let tohum = 7;
const rng = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
const O = ['a', 'b', 'c'];
const yeni = (ayar = {}, bot = false) => emojiMotor.elBaslat({ oyuncular: O.map((id) => ({ id, bot: bot && id !== 'a' })), elNo: 1, baslayan: 0, rng, ayar }) as EmojiDurum;
const uy = (d: EmojiDurum, o: string, h: object, z: number) => { const r = emojiMotor.uygula(d, o, { ...h, z }, rng); if ('hata' in r) throw new Error(r.hata); return { d: r.durum as EmojiDurum, olaylar: r.olaylar }; };
const gor = (d: EmojiDurum, b: string | null) => emojiMotor.gorunum(d, b) as EmojiGorunum;

t('bilmece bankası: en az 150, emoji dizileri tekrar etmez, cevaplar dolu', () => {
  assert.ok(EMOJI_BILMECELER.length >= 150, String(EMOJI_BILMECELER.length));
  assert.equal(new Set(EMOJI_BILMECELER.map((b) => b.e)).size, EMOJI_BILMECELER.length);
  for (const b of EMOJI_BILMECELER) assert.ok(sadelestir(b.c).length >= 2, b.c);
});
t('esnek eşleşme: harf, noktalama, Türkçe harf ve tek harf hatası', () => {
  assert.equal(sadelestir('Şımarık!'), 'simarik');
  assert.equal(uzaklik('kitap', 'kitab'), 1);
  assert.equal(eslestir('aslan kral', ['Aslan Kral']), 'tam');
  assert.equal(eslestir('ASLAN-KRAL.', ['Aslan Kral']), 'tam');
  assert.equal(eslestir('aslan kal', ['Aslan Kral']), 'tam');
  assert.equal(eslestir('damlaya damlaya gol olur', ['Damlaya damlaya göl olur']), 'tam');
  assert.equal(eslestir('aslnkal', ['Aslan Kral']), 'yakin');
  assert.equal(eslestir('kaplan', ['Aslan Kral']), 'yok');
  assert.equal(eslestir('ett', ['E.T.']), 'yok'); // kısa cevapta hata payı yok
});
t('cevap görünümde gizli; ipucu kalıbı harf sayısını gösterir', () => {
  const d = yeni();
  const g = gor(d, 'a');
  const b = EMOJI_BILMECELER[d.bilmece];
  assert.equal(g.cevap, null);
  assert.equal([...g.ipucu].length, [...b.c].length);
  assert.ok(![...g.ipucu].some((h) => /\p{L}/u.test(h)));
});
t('ipucu kademeleri sürede açılır, erken sureBitti reddedilir', () => {
  let d = yeni();
  const ilkSonu = emojiMotor.sureSonu!(d)!;
  assert.ok(ilkSonu < d.bitis);
  assert.throws(() => uy(d, 'a', { t: 'sureBitti' }, d.basZ + 1000));
  ({ d } = uy(d, 'a', { t: 'sureBitti' }, ilkSonu + 60));
  assert.equal(d.kademe, 1);
  assert.equal(d.asama, 'soru');
  const g = gor(d, 'a');
  const acikHarf = [...g.ipucu].filter((h) => /\p{L}/u.test(h)).length;
  assert.equal(acikHarf, Math.floor(d.acilis.length / 5));
});
t('doğru tahmin puan verir, ilk bilene +30, bilen bir daha yazamaz; herkes bilince açılır', () => {
  let d = yeni();
  const c = EMOJI_BILMECELER[d.bilmece].c;
  ({ d } = uy(d, 'a', { t: 'tahmin', metin: c }, d.basZ));
  assert.equal(d.puan.a, 60 + 120 + 30);
  assert.throws(() => uy(d, 'a', { t: 'tahmin', metin: c }, d.basZ + 10));
  ({ d } = uy(d, 'b', { t: 'tahmin', metin: 'zzzz qqqq' }, d.basZ + 100));
  assert.equal(gor(d, 'c').tahminler.length, 1);
  ({ d } = uy(d, 'b', { t: 'tahmin', metin: c }, d.basZ + d.sure / 2));
  assert.ok(d.puan.b < d.puan.a && d.puan.b > 0);
  const r = uy(d, 'c', { t: 'tahmin', metin: c.toLocaleUpperCase('tr-TR') }, d.basZ + d.sure / 2);
  assert.equal(r.d.asama, 'acik');
  assert.equal(gor(r.d, 'a').cevap, c);
});
t('süre biter, sonraki bilmece; son bilmecede oyun biter ve kazanan belirlenir', () => {
  let d = yeni();
  d.toplam = 2;
  const c = EMOJI_BILMECELER[d.bilmece].c;
  ({ d } = uy(d, 'b', { t: 'tahmin', metin: c }, d.basZ));
  ({ d } = uy(d, 'a', { t: 'sureBitti' }, d.bitis));
  assert.equal(d.asama, 'acik');
  const once = d.bilmece;
  ({ d } = uy(d, 'a', { t: 'sureBitti' }, d.bitis));
  assert.equal(d.asama, 'soru'); assert.notEqual(d.bilmece, once);
  ({ d } = uy(d, 'a', { t: 'sureBitti' }, d.bitis));
  ({ d } = uy(d, 'a', { t: 'sureBitti' }, d.bitis));
  assert.equal(d.asama, 'bitti');
  assert.deepEqual(emojiMotor.sonuc(d)!.kazananlar, ['b']);
});
t('botlar plan zamanı gelince doğru cevabı yazar; insan için bot hamlesi yok', () => {
  const d = yeni({ botZorluk: 'zor' }, true);
  d.basZ = Date.now() - d.sure; d.bitis = Date.now() + 1000;
  const h = ['b', 'c'].map((b) => emojiMotor.botHamle(d, b, rng)).filter(Boolean) as { metin: string }[];
  for (const x of h) assert.equal(x.metin, EMOJI_BILMECELER[d.bilmece].c);
  const r = uy(d, 'b', h[0] || { t: 'tahmin', metin: EMOJI_BILMECELER[d.bilmece].c }, Date.now());
  assert.ok(r.d.bilenler.some((b) => b.o === 'b'));
});
console.log(`${n} sınama geçti.`);
