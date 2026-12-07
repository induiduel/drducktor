// Diyar IV düzenekleri (eklenti): gelgit ve hava kabarcığı gerçekten oyunu değiştiriyor mu, belirlenimci mi
import assert from 'node:assert/strict';
import './eklentiler';
import { bolumBul, type AtesSuBolum } from './atesSuBolumler';
import { adim, hazirla, SAG, yeniDunya, type Dunya } from './atesSuFizik';
import { GELGIT_AD, gelgitYuzey, type GelgitDurum } from './eklentiler/gelgit';
import { HAVA_AD, HAVA_KARE, type HavaDurum } from './eklentiler/havaKabarcigi';
import { oynat } from './atesSuOyna';
import { GUVERTE_AD, GUVERTE_KAYMA } from './eklentiler/egikGuverte';
import { YOSUN_AD, type YosunDurum } from './eklentiler/yosun';
import { balikX, FENER_AD, type FenerDurum } from './eklentiler/fenerBalik';
import { AKINTI_AD } from './eklentiler/akinti';
import { salonAcik, SALON_AD } from './eklentiler/donenSalon';
import { BUZ_AD, type BuzDurum } from './eklentiler/donanAkinti';
import { BOLGELER, SON_DURAK } from './atesSuHarita';
import { ADIM, AT, etkinler } from './atesSuFizik';

let say = 0;
const dene = (ad: string, f: () => void) => { f(); say++; console.log('✓', ad); };
const B = (id: string) => bolumBul(id)!;
/** Kor `n` adım sağa yürür (Damla durur) */
function korYuru(b: AtesSuBolum, n: number, bekle = 0): Dunya {
  const h = hazirla(b), d = yeniDunya(h);
  for (let i = 0; i < bekle && !d.olum; i++) adim(h, d, { ates: 0, su: 0 });
  for (let i = 0; i < n && !d.olum; i++) adim(h, d, { ates: SAG, su: 0 });
  return d;
}

dene('gelgit: yüzey alt ile üst arasında gidip gelir; faz 0 en düşük, yarı periyot en yüksek', () => {
  const g = { x: 0, w: 1, ust: 10, alt: 12, periyot: 2 };
  assert.equal(gelgitYuzey(g, 0), 12);
  assert.ok(Math.abs(gelgitYuzey(g, 60) - 10) < 1e-9);
  assert.ok(Math.abs(gelgitYuzey(g, 120) - 12) < 1e-9);
});

dene('gelgit: su yüksekken havzaya giren Kor söner, Damla sönmez; çekilince Kor geçer', () => {
  const b = B('gelgit-magarasi');
  const d = korYuru(b, 200);
  assert.deepEqual(d.olum, { kim: 'ates', neden: 'su' }, 'yüksek suda Kor söner');
  const h = hazirla(b), d2 = yeniDunya(h);
  for (let i = 0; i < 300 && !d2.olum; i++) adim(h, d2, { ates: 0, su: SAG });
  assert.equal(d2.olum, null, 'Damla suda yürür');
  assert.ok((d2.ek![GELGIT_AD] as GelgitDurum).yuzey.length === 1);
});

dene('hava kabarcığı: kabarcıksız Kor suda söner; kabarcıkla geçer, süre bitince yine söner', () => {
  const b = B('hava-kabarcigi');
  const kabarciksiz = { ...b, kabarciklar: [] } as AtesSuBolum;
  assert.equal(korYuru(kabarciksiz, 200).olum?.neden, 'su');
  const h = hazirla(b), d = yeniDunya(h);
  let aldi = false;
  for (let i = 0; i < 90 && !d.olum; i++) { adim(h, d, { ates: SAG, su: 0 }); aldi ||= (d.ek![HAVA_AD] as HavaDurum).hava > 0; }
  assert.ok(aldi, 'kabarcık alındı');
  assert.equal(d.olum, null, 'kabarcıkla suda yürüyor');
  for (let i = 0; i < HAVA_KARE && !d.olum; i++) adim(h, d, { ates: 0, su: 0 });
  assert.equal(d.olum?.neden, 'su', 'hava bitince söner');
});

dene('Diyar IV bölümleri: kayıtlı çözüm biter ve iki kez oynatınca aynı sonuç (belirlenimci)', () => {
  for (const id of ['gelgit-magarasi', 'ada-tasi', 'nobetci-kaya', 'kiyi-kapisi', 'hava-kabarcigi', 'kabarciktan-kabarciga', 'ates-mercani', 'mercan-kapisi']) {
    const b = B(id);
    assert.ok(b.cozum, `${id}: çözüm yok`);
    const r1 = oynat(b, b.cozum!), r2 = oynat(b, b.cozum!);
    assert.ok(r1.bitti, `${id}: çözüm bitmiyor`);
    assert.equal(JSON.stringify(r1.d), JSON.stringify(r2.d), id);
  }
});

/** bölümden bir alanı çıkarınca (düzenek yok) kayıtlı çözüm artık bitmiyor mu: düzenek çözümde gerçekten iş görüyor */
const duzeneksizBitmez = (id: string, alan: string) => {
  const b = B(id);
  assert.ok(oynat(b, b.cozum!).bitti, `${id}: kayıtlı çözüm biter`);
  assert.ok(!oynat({ ...b, [alan]: [] } as AtesSuBolum, b.cozum!).bitti, `${id}: ${alan} olmadan aynı çözüm bitmemeli`);
};

dene('eğik güverte: yerde duran Kor yattığı yöne kayar; çözüm güverteye dayanır', () => {
  const b = B('egik-guverte'), h = hazirla(b), d = yeniDunya(h);
  for (let i = 0; i < 30; i++) adim(h, d, { ates: SAG, su: 0 }); // güverteye gir (x 5'ten başlar)
  for (let i = 0; i < 40; i++) adim(h, d, { ates: SAG, su: 0 });
  const x0 = d.ates.x;
  for (let i = 0; i < 30; i++) adim(h, d, { ates: 0, su: 0 });
  assert.ok(d.ates.x < x0 - GUVERTE_KAYMA * 30 * ADIM * 0.8, `durunca sola kaydı (${x0} → ${d.ates.x})`);
  assert.equal(GUVERTE_AD in d.ek!, true);
  duzeneksizBitmez('egik-guverte', 'guverte');
});

dene('yosun: içinde yatay hız yarıya iner, zıplama kısalır; Kor\'un ateş topu yakar ve yosun yeniden büyür', () => {
  const b = B('yosun-tarlasi'), yol = (yosunlu: boolean) => {
    const h = hazirla(yosunlu ? b : ({ ...b, yosunlar: [] } as AtesSuBolum)), d = yeniDunya(h);
    for (let i = 0; i < 70; i++) adim(h, d, { ates: SAG, su: 0 });
    return d.ates.x;
  };
  assert.ok(yol(true) < yol(false) - 0.5, 'yosun yavaşlatır');
  const h = hazirla(b), d = yeniDunya(h);
  for (let i = 0; i < 50; i++) adim(h, d, { ates: SAG, su: 0 });
  adim(h, d, { ates: AT, su: 0 });
  for (let i = 0; i < 40; i++) adim(h, d, { ates: 0, su: 0 });
  assert.ok((d.ek![YOSUN_AD] as YosunDurum).yanik[0] > 0, 'ateş topu yaktı');
  const yy = B('yanan-yosun');
  assert.ok(oynat(yy, yy.cozum!).bitti);
  assert.ok(!oynat(yy, yy.cozum!.filter((a) => a[1] !== 'at')).bitti, 'yakmadan yosunlu basamağa çıkılmaz');
});

dene('akıntı: geniş zehri yalnız akıntı aşırır', () => {
  const b = B('akinti-oklari'), h = hazirla(b), d = yeniDunya(h);
  for (let i = 0; i < 80; i++) adim(h, d, { ates: 0, su: 0 });
  assert.ok(AKINTI_AD in d.ek!);
  // çözüm akıntısız bölümde ölümle biter
  assert.ok(!oynat({ ...b, akintilar: [] } as AtesSuBolum, b.cozum!).bitti);
});

dene('dönen salon: hedef periyodun ilk yarısında etkin, geçit sırayla açılır; ters geçit tersine', () => {
  const b = B('inci-kapilar'), h = hazirla(b), d = yeniDunya(h);
  const sl = (b as unknown as { salonlar: { hedef: string; periyot: number }[] }).salonlar[0];
  assert.equal(salonAcik(sl, 0), true);
  assert.equal(salonAcik(sl, sl.periyot * 30 + 1), false);
  for (let i = 0; i < 10; i++) adim(h, d, { ates: 0, su: 0 });
  assert.ok(etkinler(h, d).has(sl.hedef));
  for (let i = 0; i < sl.periyot * 30; i++) adim(h, d, { ates: 0, su: 0 });
  assert.ok(!etkinler(h, d).has(sl.hedef));
  assert.ok(SALON_AD in d.ek!);
  duzeneksizBitmez('donen-salon', 'salonlar');
});

dene('donan akıntı: buz tutunca Kor suyun üstünden geçer, çözülünce söner', () => {
  const b = B('donan-su');
  assert.ok(!oynat({ ...b, buzlar: [] } as AtesSuBolum, b.cozum!).bitti, 'buzsuz Kor söner');
  assert.ok(oynat(b, b.cozum!).bitti);
  // erimiş suya giren Kor söner: yarı periyot bekleyip yürü
  const h = hazirla(b), d = yeniDunya(h);
  for (let i = 0; i < 180 && !d.olum; i++) adim(h, d, { ates: 0, su: 0 });
  assert.equal((d.ek![BUZ_AD] as BuzDurum).donuk[0], false);
  for (let i = 0; i < 100 && !d.olum; i++) adim(h, d, { ates: SAG, su: 0 });
  assert.equal(d.olum?.neden, 'su');
});

dene('fener balığı: belirlenimci yüzer, değen karakter fosforlanır', () => {
  const b = B('fener-baligi'), h = hazirla(b), d = yeniDunya(h);
  const fb = (b as unknown as { fenerBaliklari: Parameters<typeof balikX>[0][] }).fenerBaliklari[0];
  for (let i = 0; i < 90; i++) adim(h, d, { ates: 0, su: 0 });
  assert.ok(Math.abs((d.ek![FENER_AD] as FenerDurum).x[0] - balikX(fb, d.t)) < 1e-9);
  assert.ok(balikX(fb, 0) >= fb.min && balikX(fb, 180) <= fb.max + 1);
});

dene('Diyar IV 33–40: her bölgede 4 hikâye bölümü, çözümler biter ve belirlenimci; Dalga\'nın Tahtı diyarın sonu', () => {
  const yeni = ['gemi', 'yosun', 'derinlik', 'akinti', 'saray', 'buzkuyu', 'bahce', 'taht'];
  for (const id of yeni) {
    const bolge = BOLGELER.find((x) => x.id === id)!;
    assert.equal(bolge.duraklar.length, 4, id);
    for (const dk of bolge.duraklar) {
      const b = B(dk.bolum);
      assert.ok(b.cozum, `${dk.bolum}: çözüm yok`);
      const r1 = oynat(b, b.cozum!), r2 = oynat(b, b.cozum!);
      assert.ok(r1.bitti, `${dk.bolum}: çözüm bitmiyor`);
      assert.equal(JSON.stringify(r1.d), JSON.stringify(r2.d), dk.bolum);
    }
  }
  // Diyar IV'ün son durağı oyunun sonu değil (Diyar V sürer); sonraki diyarın ilk durağı ona bağlı
  assert.notEqual(SON_DURAK, 'tp');
  assert.equal(BOLGELER.filter((x) => !x.sayfa).at(-1)!.id, 'taht');
  assert.ok(BOLGELER.some((x) => x.duraklar.some((d) => d.onceki?.includes('tp'))));
});

dene('doruklar: gelgit ve eğik güverte son bölümün gerçek aşaması', () => {
  duzeneksizBitmez('kiyi-kapisi', 'gelgit');
  duzeneksizBitmez('hayalet-ahtapot', 'guverte');
});

dene('özgün doruklar: her biri bölgesinin düzeneği olmadan bitmez', () => {
  duzeneksizBitmez('mercan-kapisi', 'kabarciklar');
  duzeneksizBitmez('inci-salonu', 'salonlar');
  duzeneksizBitmez('akinti-kabugu', 'akintilar');
  duzeneksizBitmez('kutup-suyu', 'buzlar');
  duzeneksizBitmez('derin-gecit', 'kabarciklar');
});

dene('çeşitlenen orta bölümler: her biri bölgesinin düzeneği olmadan bitmez', () => {
  for (const [id, alan] of [
    ['ada-tasi', 'gelgit'], ['kabarciktan-kabarciga', 'kabarciklar'], ['ambar-kapagi', 'guverte'], ['ters-akinti', 'akintilar'],
    ['inci-kapilar', 'salonlar'], ['buz-kopru', 'buzlar'], ['donan-su', 'buzlar'], ['akinti-oklari', 'akintilar'],
    ['nobetci-kaya', 'gelgit'], ['ates-mercani', 'kabarciklar'], ['pasli-pusula', 'guverte'], ['yosun-yilani', 'yosunlar'],
    ['girdap-vatozu', 'akintilar'], ['murekkep-baligi', 'buzlar'],
  ]) duzeneksizBitmez(id, alan);
});

console.log(`diyar4: ${say} sınama tamam`);
