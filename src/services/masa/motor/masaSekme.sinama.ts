/**
 * Masa çekirdeği: aynı kişi masayı ikinci sekmede açınca eski sekme sessizce lobiye düşmesin.
 * `npx tsx src/services/masa/motor/masaSekme.sinama.ts`
 */
import assert from 'node:assert/strict';
import { MasaCekirdek, type Bag, type Oda } from '../cekirdek';

class Deneme extends MasaCekirdek {
  oturt(b: Bag, oda: Oda) { this.odalar.set(oda.kod, oda); this.otur(b, oda); }
  isleAc(b: Bag, m: unknown) { this.isle(b, m as Parameters<MasaCekirdek['isle']>[1]); }
}
const soket = () => { const giden: { t: string; neden?: string }[] = []; return { giden, ws: { readyState: 1, send: (s: string) => giden.push(JSON.parse(s)) } }; };
const bag = (ws: unknown): Bag => ({ ws, uid: 'u1', id: 'k1', ad: 'A', kod: null, son: 0, sayac: 0, pencere: 0 });
const oda = { kod: 'ABCDE', tur: 'xox', durum: null } as unknown as Oda;

const c = new Deneme();
const s1 = soket(), s2 = soket();
const b1 = bag(s1.ws), b2 = bag(s2.ws);
c.oturt(b1, oda);
c.oturt(b2, oda);
const cikti = s1.giden.find((m) => m.t === 'cikti');
assert.ok(cikti, 'eski sekmeye çıktı gider');
assert.equal(cikti!.neden, 'baskaSekme', 'çıkışın nedeni söylenir (istemci açıklama gösterir, masa kaydını silmez)');
assert.equal(b1.kod, null);
console.log('✓ ikinci sekme masayı devralınca eski sekmeye neden bildirilir');

{ // geliştirici hamlesi yalnız sınama kimliğiyle
  const c2 = new Deneme(); (c2 as unknown as { d: object }).d = {};
  const o = { kod: 'FGHIJ', tur: 'atessu', asama: 'oyun', durdu: false, durum: null, oyuncular: [{ id: 'k1', uid: 'u1', ad: 'A', bot: false }] } as unknown as Oda;
  const s = soket(), b = bag(s.ws); c2.oturt(b, o);
  o.durum = {}; s.giden.length = 0;
  c2.isleAc(b, { t: 'hamle', h: { t: 'hepsiniAc', gelistirici: true } });
  assert.deepEqual(s.giden.map((m) => m.t), ['hata'], 'gerçek kimlik geliştirici hamlesi yapamaz');
  console.log('✓ geliştirici hamlesi gerçek kimlikle reddedilir');
}
