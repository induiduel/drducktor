/**
 * Ateş ve Su teçhizat sınaması: `npx tsx src/services/masa/motor/atesSuTechizat.sinama.ts`
 * Dükkân (`satinAl` hamlesi: fiyat, bölge, para denetimi motorda) ve teçhizatın fizik ayarına (`hazirla` seçenekleri) etkileri.
 */
import assert from 'node:assert/strict';
import type { Motor } from '../tipler';
import { atesSuMotor, type AtesSuDurum } from './atesSu';
import type { AtesSuBolum } from './atesSuBolumler';
import { dukkandaMi, TECHIZAT } from './atesSuHarita';
import { adim, dunyaKopya, hazirla, KORUMA_KARE, KUM_SAATI_KARE, yeniDunya, YUKARI, type Dunya, type Hazir } from './atesSuFizik';

let say = 0;
const dene = (ad: string, f: () => void) => { f(); say++; console.log('✓', ad); };
const motor = atesSuMotor as Motor;
const ok = (r: ReturnType<Motor['uygula']>) => { if ('hata' in r) throw new Error(r.hata); return r.durum as AtesSuDurum; };
const bolum = (harita: string[], ek: Partial<AtesSuBolum> = {}): AtesSuBolum =>
  ({ id: 'sinama', ad: 'Sınama', ipucu: '', harita, dugmeler: [], kollar: [], gecitler: [], platformlar: [], ...ek });
const kos = (h: Hazir, d: Dunya, n: number, g = (_i: number) => ({ ates: 0, su: 0 })) => { for (let i = 0; i < n && !d.olum; i++) adim(h, d, g(i)); return d; };

dene('dükkân: fiyat düşülür, sahip olunan/olmayan/uzak bölge/para yetmezliği reddedilir', () => {
  const d0 = motor.elBaslat({ oyuncular: [{ id: 'k' }, { id: 'd' }], elNo: 1, baslayan: 0, rng: Math.random }) as AtesSuDurum;
  const zengin: AtesSuDurum = { ...d0, ilerleme: { ...d0.ilerleme!, para: 100 } };
  const r = (d: AtesSuDurum, techizat: unknown) => motor.uygula(d, 'k', { t: 'satinAl', techizat }, Math.random);
  const y = ok(r(zengin, 'ayakkabi'));
  assert.equal(y.ilerleme!.para, 100 - TECHIZAT.ayakkabi.fiyat);
  assert.deepEqual(y.ilerleme!.techizat, ['ayakkabi']);
  assert.ok('hata' in r(y, 'ayakkabi'), 'ikinci kez alınmaz');
  assert.ok('hata' in r(zengin, 'uydurma'), 'katalogda yok');
  assert.ok('hata' in r(zengin, '__proto__'), 'nesne anahtarı değil');
  assert.ok('hata' in r(zengin, 'miknatis'), 'mağara dükkânı ormanda kapalı');
  assert.ok('hata' in r(d0, 'pusula'), 'para yok');
  assert.ok('hata' in motor.uygula(zengin, 'yabanci', { t: 'satinAl', techizat: 'pusula' }, Math.random), 'masada değil');
  assert.equal(zengin.ilerleme!.para, 100, 'girdi değişmez');
  // mağaraya varınca mıknatıs satılır
  assert.ok(dukkandaMi('miknatis', { durak: 'm1', bitti: [] }));
  for (const t of Object.values(TECHIZAT)) assert.ok(t.fiyat > 0 && t.bolge, t.id);
});

dene('teçhizat görünümden fizik ayarına: ayarsız hazirla etkisizdir (betikler/çözücü bozulmaz); eldiven ve fener dünyaya geçer', () => {
  const b = bolum(['#####', '#a s#', '#A S#', '#####']);
  assert.ok(Object.values(hazirla(b).tec).every((v) => !v));
  const d = yeniDunya(hazirla(b, { techizat: ['eldiven', 'fener', 'pusula'] }));
  assert.equal(d.eldiven, true); assert.equal(d.fener, true);
  assert.equal(yeniDunya(hazirla(b)).eldiven, undefined);
});

dene('Buz Kalkanı / Yağmurluk: yasak sıvıya ilk değişte kısa koruma, sonra yine biter', () => {
  const b = bolum(['#########', '#       #', '#  a s  #', '#A W L S#', '#########']);
  const hic = hazirla(b);
  assert.equal(kos(hic, yeniDunya(hic), 60).olum?.kim, 'ates', 'kalkansız Kor söner');
  const ikisi = hazirla(b, { techizat: ['buzKalkani', 'yagmurluk'] });
  const d = kos(ikisi, yeniDunya(ikisi), 60);
  assert.equal(d.olum, null, 'iki teçhizatla ikisi de korunur');
  assert.ok(d.korumaKare!.ates! > 0 && d.korumaKare!.su! > 0);
  kos(ikisi, d, KORUMA_KARE);
  assert.ok(d.olum, 'koruma bir kez; sıvıda kalan sonunda biter');
  const tek = hazirla(b, { techizat: ['buzKalkani'] });
  assert.deepEqual(kos(tek, yeniDunya(tek), 60).olum, { kim: 'su', neden: 'lav' }, 'Buz Kalkanı Damla’yı korumaz');
});

dene('Yaylı Ayakkabı: havada yeni basışla bölüm başına tek ikinci zıplama', () => {
  const b = bolum(['##########', '#        #', '#        #', '#        #', '#        #', '#        #', '#        #', '#a      s#', '#A      S#', '##########']);
  const tepe = (techizat: string[]) => {
    const h = hazirla(b, { techizat }), d = yeniDunya(h);
    kos(h, d, 40); // yere otursun
    const y0 = d.ates.y; let en = y0;
    // bas (0–11), bırak (12–15), yeniden bas (16–), bir daha bırak-bas (40–43 / 44–)
    kos(h, d, 90, (i) => { en = Math.min(en, d.ates.y); return { ates: (i < 12 || (i >= 16 && i < 40) || i >= 44) ? YUKARI : 0, su: 0 }; });
    return { yuk: y0 - en, d };
  };
  const yok = tepe([]), var_ = tepe(['ayakkabi']);
  assert.ok(var_.yuk > yok.yuk + 1, `ayakkabılı ${var_.yuk} / yok ${yok.yuk}`);
  assert.equal(var_.d.ciftZipla?.ates, true);
  assert.equal(var_.d.ciftZipla?.su, undefined);
  assert.ok(var_.yuk < yok.yuk * 2.2, 'yalnız bir ek zıplama');
  // kopya bağımsız
  const k = dunyaKopya(var_.d); k.ciftZipla!.ates = false; assert.equal(var_.d.ciftZipla!.ates, true);
});

dene('Mıknatıslı Kemer: iki kare yakındaki elması çeker', () => {
  const b = bolum(['#######', '#  r  #', '# a  s#', '#A   S#', '#######']);
  const hic = hazirla(b), mik = hazirla(b, { techizat: ['miknatis'] });
  assert.equal(kos(hic, yeniDunya(hic), 30).elmas[0], false);
  assert.equal(kos(mik, yeniDunya(mik), 30).elmas[0], true);
});

dene('Kum Saati: düşen tahta bir saniye geç düşer', () => {
  const b = bolum(['########', '#      #', '# a  s #', '#      #', '#      #', '#A    S#', '########'], { platformlar: [{ x: 1, y: 3, w: 3, h: 0.4, dx: 0, dy: 0, dus: true }] });
  const dusus = (techizat: string[]) => {
    const h = hazirla(b, { techizat }), d = yeniDunya(h);
    for (let i = 0; i < 300; i++) { adim(h, d, { ates: 0, su: 0 }); if (d.platformlar[0].vy !== undefined) return i; }
    return -1;
  };
  const once = dusus([]), sonra = dusus(['kumSaati']);
  assert.ok(once > 0);
  assert.equal(sonra - once, KUM_SAATI_KARE);
});

console.log(`${say} sınama geçti`);
