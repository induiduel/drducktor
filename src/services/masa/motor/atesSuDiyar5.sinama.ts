// Diyar V düzenekleri (eklenti): her biri oyunu gerçekten değiştiriyor mu, belirlenimci mi; bölümler kayıtlı çözümle biter
import assert from 'node:assert/strict';
import './eklentiler';
import { bolumBul, type AtesSuBolum } from './atesSuBolumler';
import { adim, AT, hazirla, SAG, yeniDunya, type Dunya } from './atesSuFizik';
import { oynat } from './atesSuOyna';
import { eklentiHedefleri } from './atesSuEklenti';
import { BOLGELER, SON_DURAK, durakSayfasi, sayfaBolgeleri } from './atesSuHarita';
import { SICAK_AD, type SicakDurum } from './eklentiler/sicakHava';
import { OBSIDYEN_AD, type ObsidyenDurum } from './eklentiler/obsidyen';
import { kukurtEvre } from './eklentiler/kukurt';
import { korukUfler } from './eklentiler/koruk';
import { BULUT_AD, BULUT_KARE, type BulutDurum } from './eklentiler/golgeBulutu';
import { kayaY } from './eklentiler/dusenKaya';
import { BUHAR_AD, type BuharDurum } from './eklentiler/buhar';
import { KEMIK_AD, type KemikDurum } from './eklentiler/kemikKopru';
import { KALP_AD, type KalpDurum } from './eklentiler/sogutma';

let say = 0;
const dene = (ad: string, f: () => void) => { f(); say++; console.log('✓', ad); };
const B = (id: string) => bolumBul(id)!;
const yuru = (b: AtesSuBolum, giris: { ates: number; su: number }, n: number): Dunya => {
  const h = hazirla(b), d = yeniDunya(h);
  for (let i = 0; i < n && !d.olum; i++) adim(h, d, giris);
  return d;
};
/** düzenek alanı boşaltılınca kayıtlı çözüm artık bitmiyor: düzenek çözümde gerçekten iş görüyor */
const duzeneksizBitmez = (id: string, alan: string) => {
  const b = B(id);
  assert.ok(oynat(b, b.cozum!).bitti, `${id}: kayıtlı çözüm biter`);
  assert.ok(!oynat({ ...b, [alan]: [] } as AtesSuBolum, b.cozum!).bitti, `${id}: ${alan} olmadan aynı çözüm bitmemeli`);
};

dene('sıcak hava: sütundaki Kor yükselir, Damla yerde kalır', () => {
  const b = B('duman-patikasi');
  const h = hazirla(b), d = yeniDunya(h);
  const y0 = d.ates.y, s0 = d.su.y;
  for (let i = 0; i < 70; i++) adim(h, d, { ates: SAG, su: 0 });
  assert.ok((d.ek![SICAK_AD] as SicakDurum).icinde >= 0, 'Kor sütunda');
  for (let i = 0; i < 60; i++) adim(h, d, { ates: 0, su: 0 });
  assert.ok(d.ates.y < y0 - 3, `Kor yükseldi (${y0} → ${d.ates.y})`);
  const d2 = yuru(b, { ates: 0, su: SAG }, 90);
  assert.ok(Math.abs(d2.su.y - s0) < 0.01, 'Damla yerde');
  duzeneksizBitmez('duman-patikasi', 'sicakHava');
});

dene('soğuyan lav: su topu lavı süreli taşa çevirir; topsuz Damla buharlaşır', () => {
  const b = B('obsidyen-ocagi'), h = hazirla(b), d = yeniDunya(h);
  for (let i = 0; i < 20; i++) adim(h, d, { ates: 0, su: SAG });
  adim(h, d, { ates: 0, su: AT });
  for (let i = 0; i < 30; i++) adim(h, d, { ates: 0, su: 0 });
  const kalan = (d.ek![OBSIDYEN_AD] as ObsidyenDurum).kalan[0];
  assert.ok(kalan > 0 && kalan <= 4 * 60, `taş süresi işliyor (${kalan})`);
  for (let i = 0; i < 4 * 60; i++) adim(h, d, { ates: 0, su: 0 });
  assert.equal((d.ek![OBSIDYEN_AD] as ObsidyenDurum).kalan[0], 0, 'taş erir');
  duzeneksizBitmez('obsidyen-ocagi', 'obsidyen');
  duzeneksizBitmez('iki-tas', 'obsidyen');
});

dene('kükürt kabarcığı: periyot başında patlar, üstündekini fırlatır', () => {
  const k = { x: 0, y: 0, periyot: 3 };
  assert.equal(kukurtEvre(k, 0), 0);
  assert.ok(Math.abs(kukurtEvre(k, 90) - 0.5) < 1e-9);
  duzeneksizBitmez('kukurt-golu', 'kukurt');
  duzeneksizBitmez('kabarcik-merdiveni', 'kukurt');
});

dene('körük: periyodun ilk yarısı üfler; rüzgârsız lav atlanmaz', () => {
  const k = { x: 0, y: 0, w: 1, h: 1, dx: 1, periyot: 2 };
  assert.equal(korukUfler(k, 0), true);
  assert.equal(korukUfler(k, 61), false);
  duzeneksizBitmez('demirci-korugu', 'koruk');
});

dene('gölge bulutu: buluta değen Damla bir süre lavda buharlaşmaz, süre bitince buharlaşır', () => {
  const b = B('golge-bulutu');
  assert.equal(yuru({ ...b, bulutlar: [] } as AtesSuBolum, { ates: 0, su: SAG }, 200).olum?.neden, 'lav');
  const h = hazirla(b), d = yeniDunya(h);
  let aldi = false;
  for (let i = 0; i < 60 && !d.olum; i++) { adim(h, d, { ates: 0, su: SAG }); aldi ||= (d.ek![BULUT_AD] as BulutDurum).golge > 0; }
  assert.ok(aldi, 'bulut alındı');
  assert.equal(d.olum, null, 'bulutla lavda');
  for (let i = 0; i < BULUT_KARE && !d.olum; i++) adim(h, d, { ates: 0, su: 0 });
  assert.equal(d.olum?.neden, 'lav', 'bulut bitince buharlaşır');
  duzeneksizBitmez('buluttan-buluta', 'bulutlar');
});

dene('düşen kaya: yalnız düşerken var, ezer; çözüm zamanlamaya dayanır', () => {
  const k = { x: 3, ust: 2, alt: 10, periyot: 2 };
  assert.equal(kayaY(k, 0), null);
  assert.equal(kayaY(k, 60), 2);
  assert.ok((kayaY(k, 80) ?? 0) > 2);
  assert.equal(kayaY(k, 90), null);
  // kayanın altında bekleyen ezilir
  const b = { ...B('dusen-kaya'), kayalar: [{ x: 1, ust: 2, alt: 10, periyot: 2 }] } as AtesSuBolum;
  assert.equal(yuru(b, { ates: 0, su: 0 }, 120).olum?.neden, 'diken');
});

dene('lav sörfü: şeritte Damla lavda buharlaşmaz ve sürüklenir; şeritsiz buharlaşır', () => {
  duzeneksizBitmez('lav-sorfu', 'sorf');
  const b = B('ters-akinti-lav'), d = yuru(b, { ates: 0, su: 0 }, 1);
  assert.equal(d.olum, null);
  // sola akan şeritte duran Damla başa sürüklenir (kendi yürümediği hâlde x azalır)
  const h = hazirla(b), e = yeniDunya(h);
  e.su.x = 10.5; // şeridin ortasına koy (yolda sandık var)
  for (let i = 0; i < 10; i++) adim(h, e, { ates: 0, su: 0 });
  const x0 = e.su.x;
  for (let i = 0; i < 30; i++) adim(h, e, { ates: 0, su: 0 });
  assert.ok(e.su.x < x0 - 0.5 && !e.olum, `sürüklendi (${x0} → ${e.su.x})`);
});

dene('buhar sütunu: yalnız ikisi de ağızdayken çalışır', () => {
  const b = B('buhar-sutunu');
  // ikisi kendi ağzına yürür (Kor x4, Damla x6), sütun açılır
  const h = hazirla(b), d = yeniDunya(h);
  for (let i = 0; i < 60; i++) adim(h, d, { ates: d.ates.x + 0.35 < 4.5 ? SAG : 0, su: d.su.x + 0.35 < 6.5 ? SAG : 0 });
  assert.ok((d.ek![BUHAR_AD] as BuharDurum).kalan[0] > 0, 'iki ağız: buhar');
  const e = yuru(b, { ates: 0, su: 0 }, 60);
  assert.equal((e.ek![BUHAR_AD] as BuharDurum).kalan[0], 0, 'ağızlar boş: buhar yok');
  duzeneksizBitmez('buhar-sutunu', 'buhar');
});

dene('kemik köprü: ikisi birden basınca kırılır, tek tek geçilir', () => {
  const b = B('kemik-kopru');
  assert.ok(oynat(b, b.cozum!).bitti);
  const r = oynat(b, [['su', 'git', 8], ['ates', 'git', 9], ['bekle', 30]]);
  assert.equal((r.d.ek![KEMIK_AD] as KemikDurum).kirik[0], true, 'ikisi birden: kırıldı');
  assert.ok(r.d.olum, 'kırılan köprüden düştüler');
});

dene('soğutma: üç su topu kalbi kurtarır, ateş topu serinliği götürür', () => {
  const b = B('ejder-kalbi');
  assert.ok(oynat(b, b.cozum!).bitti);
  const r = oynat(b, [['su', 'git', 8.5], ['su', 'at'], ['su', 'at'], ['ates', 'git', 8.0], ['ates', 'at']]);
  assert.equal((r.d.ek![KALP_AD] as KalpDurum).serin[0], 1, 'iki su, bir ateş: 1');
  assert.ok(!oynat({ ...b, kalpler: [] } as AtesSuBolum, b.cozum!).bitti, 'kalpsiz kapı açılmaz');
});

dene('Diyar V: on bölge × 4 bölüm, kayıtlı çözümler biter ve belirlenimci; kendi harita sayfasında; oyun sonu Közbaba', () => {
  const v = sayfaBolgeleri(1);
  assert.equal(v.length, 10);
  for (const bolge of v) {
    assert.equal(bolge.duraklar.length, 4, bolge.id);
    assert.equal(bolge.duraklar[0].tur, 'egitim', `${bolge.id}: ilk bölüm eğitim`);
    for (const dk of bolge.duraklar) {
      const b = B(dk.bolum);
      assert.ok(b, `${dk.bolum}: bölüm yok`);
      assert.ok(b.cozum, `${dk.bolum}: çözüm yok`);
      const r1 = oynat(b, b.cozum!), r2 = oynat(b, b.cozum!);
      assert.ok(r1.bitti, `${dk.bolum}: çözüm bitmiyor`);
      assert.equal(JSON.stringify(r1.d), JSON.stringify(r2.d), dk.bolum);
    }
  }
  assert.equal(v[0].duraklar[0].onceki?.[0], 'tp', 'Diyar V, Diyar IV\'ün sonuna bağlı');
  assert.equal(durakSayfasi('dm1'), 1);
  assert.equal(durakSayfasi('tp'), 0);
  assert.equal(SON_DURAK, BOLGELER.find((x) => x.id === 'kozbaba')!.duraklar.at(-1)!.id);
});

dene('doruklar: bölgenin düzeneği son bölümün gerçek aşaması', () => {
  duzeneksizBitmez('dokum-demir', 'koruk');
  duzeneksizBitmez('kukurt', 'kukurt');
  duzeneksizBitmez('kizil-kum', 'kayalar');
  duzeneksizBitmez('magma-incisi', 'sorf');
  duzeneksizBitmez('kor-cicegi', 'bulutlar');
  duzeneksizBitmez('ejder-pulu', 'kemikler');
});

dene('çeşitlenen orta bölümler: her biri bölgesinin düzeneği olmadan bitmez', () => {
  for (const [id, alan] of [
    ['kukurt-kurbagasi', 'kukurt'], ['ors-ezici', 'koruk'], ['kaya-yagmuru', 'kayalar'], ['ters-akinti-lav', 'sorf'], ['tek-tek', 'kemikler'],
    ['kul-yagmuru', 'obsidyen'], ['demirci-golem', 'koruk'], ['ates-kelebegi', 'bulutlar'], ['kaya-kartali', 'kayalar'],
    ['magma-baligi', 'sorf'], ['kemik-ejdercik', 'kemikler'],
  ]) duzeneksizBitmez(id, alan);
});

dene('düşen kaya: hedef yalnız çarpma sarsıntısında etkin', () => {
  const b = B('kizil-kum');
  const h = hazirla(b), d = yeniDunya(h);
  const acik: number[] = [];
  for (let t = 0; t < 480; t++) { d.t = t; const s = new Set<string>(); eklentiHedefleri(h, d, s); if (s.has('h')) acik.push(t); }
  assert.ok(acik.length > 0 && acik.length < 480 * 0.4, `kapak kısa süre açık (${acik.length})`);
});

console.log(`diyar5: ${say} sınama tamam`);
