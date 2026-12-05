/**
 * Ateş ve Su kalıcı ilerlemenin masa çekirdeğindeki yazımı: `npx tsx src/services/masa/motor/atesSuKalici.sinama.ts`
 * (iki hesap → her biri yalnız kendi farkını alır; kaydı yüklenemeyen elde hiç yazılmaz)
 */
import assert from 'node:assert/strict';
import { MasaCekirdek, type Oda } from '../cekirdek';
import { kayitTemizle } from './atesSuIlerleme';
import { DURAKLAR, TECHIZAT } from './atesSuHarita';
import { MOTORLAR } from '../motorlar';
import type { AtesSuDurum } from './atesSu';

let say = 0;
const dene = (ad: string, f: () => void) => { f(); say++; console.log('✓', ad); };
const kayit = (para: number) => kayitTemizle({ ilerleme: { durak: DURAKLAR[0].id, bitti: [], para, can: 3, techizat: [], parca: 0 }, sonuclar: {} });
const ucuz = Object.values(TECHIZAT).sort((a, b) => a.fiyat - b.fiyat)[0];
// Motordan bağımsız sınama hamlesi: masada para harcayıp teçhizat alır (`{ t: 'harca' }`); öbür hamleler motora gider
const motor = MOTORLAR.atessu, asil = motor.uygula.bind(motor);
motor.uygula = (durum, oyuncu, h, r) => {
  if ((h as { t?: string })?.t !== 'harca') return asil(durum, oyuncu, h, r);
  const d = durum as AtesSuDurum, il = d.ilerleme!;
  return { durum: { ...d, ilerleme: { ...il, para: il.para - ucuz.fiyat, techizat: [...il.techizat, ucuz.id] } }, olaylar: [] };
};

class Sinama extends MasaCekirdek {
  kayitlar: Record<string, unknown> = {};
  yazilan: string[] = [];
  okumaHata = false;
  constructor() {
    super();
    const depo = {
      ilerlemeOku: (_t: string, uidler: string[]) => {
        if (this.okumaHata) throw new Error('yüklenmedi');
        return Object.fromEntries(uidler.filter((u) => u in this.kayitlar).map((u) => [u, this.kayitlar[u]]));
      },
      ilerlemeGuncelle: (_t: string, uid: string, f: (e: unknown) => unknown) => { this.yazilan.push(uid); this.kayitlar[uid] = f(this.kayitlar[uid] ?? null); },
      odaYaz() {}, hamleYaz() {},
    };
    this.d = { depo, kisiKimlik: (u: string) => u, kisiAd: (u: string) => u } as never;
  }
  protected override zamanla() { return null; }
  protected override yayin() {}
  oda(): Oda {
    const oda = { kod: 'T', tur: 'atessu', ayar: { elSayisi: 0 }, asama: 'oyun', durdu: false, kurucu: 'a', elNo: 0, baslayan: 0, durum: null, skor: {}, eller: [], surum: 0, olusturma: 0, guncel: 0,
      oyuncular: [{ id: 'a', uid: 'uA', ad: 'A', bot: false }, { id: 'b', uid: 'uB', ad: 'B', bot: false }] } as unknown as Oda;
    this.odalar.set(oda.kod, oda);
    return oda;
  }
  basla(oda: Oda) { this.elBaslat(oda); }
  oyna(oda: Oda, h: unknown) { return this.hamle(oda, 'a', h); }
}

dene('çekirdek: iki hesap, farklı paralar, biri harcıyor → her hesap yalnız kendi farkını alır', () => {
  const s = new Sinama();
  s.kayitlar = { uA: kayit(200), uB: kayit(5) };
  const oda = s.oda();
  s.basla(oda);
  assert.ok(oda.kalici, 'yüklendi bayrağı');
  assert.notEqual(s.oyna(oda, { t: 'harca' }), false);
  const a = kayitTemizle(s.kayitlar.uA)!, b = kayitTemizle(s.kayitlar.uB)!;
  assert.equal(a.ilerleme.para, 200 - ucuz.fiyat);
  assert.equal(b.ilerleme.para, 0, 'B, A\'nın parasını almaz');
  assert.ok(b.ilerleme.techizat.includes(ucuz.id));
});

dene('çekirdek: kayıtlar yüklenemeyen elde kalıcı yazım yok', () => {
  const s = new Sinama();
  s.kayitlar = { uA: kayit(200), uB: kayit(5) };
  s.okumaHata = true;
  const oda = s.oda();
  const uyari = console.warn; console.warn = () => {};
  try { s.basla(oda); } finally { console.warn = uyari; }
  assert.equal(oda.kalici, undefined);
  s.oyna(oda, { t: 'harca' });
  s.oyna(oda, { t: 'canKipi', acik: true });
  assert.deepEqual(s.yazilan, []);
  assert.equal(kayitTemizle(s.kayitlar.uA)!.ilerleme.para, 200);
});

dene('çekirdek: el başında yüklenmemiş (sonradan oturan) hesaba yazılmaz', () => {
  const s = new Sinama();
  s.kayitlar = { uA: kayit(200) };
  const oda = s.oda();
  s.basla(oda);
  oda.oyuncular.push({ id: 'c', uid: 'uC', ad: 'C', bot: false });
  s.oyna(oda, { t: 'harca' });
  assert.ok(!s.yazilan.includes('uC'));
});

console.log(`${say} sınama geçti`);
