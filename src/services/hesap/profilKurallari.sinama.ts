import assert from 'node:assert/strict';
import {
  cocukMu, elPuani, epostaGecerli, gizlilikTemiz, haftaBasi, haftaNo, istekIzni, kadiHata, kadiTemiz, siralamaKur, surePuanlari,
  SURE_HAFTA_TAVAN, MAC_SURE_TAVAN_MS,
} from './profilKurallari';

// kullanıcı adı
assert.equal(kadiTemiz(' @Ayşe Yılmaz '), 'ayse_yilmaz');
assert.equal(kadiTemiz('Çağrı.Öz!'), 'cagrioz');
assert.equal(kadiHata('ab'), 'Kullanıcı adı en az 3 karakter olmalı.');
assert.equal(kadiHata('ayse_yilmaz'), null);
assert.ok(kadiHata('1234'));
assert.ok(kadiHata('_ali'));
assert.ok(kadiHata('a__b'));
assert.ok(kadiHata('admin'));

// e-posta, yaş
assert.ok(epostaGecerli(''));
assert.ok(epostaGecerli('a@b.co'));
assert.ok(!epostaGecerli('a@b'));
assert.ok(cocukMu(2015, 2026));
assert.ok(!cocukMu(2010, 2026));
assert.ok(!cocukMu(null, 2026));

// gizlilik
assert.deepEqual(gizlilikTemiz({ gecmis: true, x: 1 }), { cevrimici: true, adSoyad: true, gecmis: true, siralama: true });
assert.deepEqual(gizlilikTemiz('bozuk'), { cevrimici: true, adSoyad: true, gecmis: false, siralama: true });

// istek izni
assert.equal(istekIzni({ engelli: false, istekKim: 'herkes', ortakMasa: false, cocukOnaysiz: false }), null);
assert.ok(istekIzni({ engelli: true, istekKim: 'herkes', ortakMasa: true, cocukOnaysiz: false }));
assert.ok(istekIzni({ engelli: false, istekKim: 'masa', ortakMasa: false, cocukOnaysiz: false }));
assert.equal(istekIzni({ engelli: false, istekKim: 'masa', ortakMasa: true, cocukOnaysiz: false }), null);
assert.ok(istekIzni({ engelli: false, istekKim: 'kimse', ortakMasa: true, cocukOnaysiz: false }));

// puan
assert.equal(elPuani(true), 10);
assert.equal(elPuani(false), 2);

// süre: hafta tavanı ve maç tavanı
const s = surePuanlari([
  { uid: 'a', hafta: 1, ms: 20 * 60_000 },             // 10 puan
  { uid: 'a', hafta: 2, ms: 2 * MAC_SURE_TAVAN_MS },   // 3 saat sayılır → 90 puan
  { uid: 'b', hafta: 1, ms: 3 * 3_600_000 },           // 90
  { uid: 'b', hafta: 1, ms: 3 * 3_600_000 },
  { uid: 'b', hafta: 1, ms: 3 * 3_600_000 },
  { uid: 'b', hafta: 1, ms: 3 * 3_600_000 },           // 4×90 = 360 → tavan 300
]);
assert.equal(s.get('a')!.puan, 100);
assert.equal(s.get('b')!.puan, SURE_HAFTA_TAVAN);

// sıralama: eşit toplamda aynı sıra
const l = siralamaKur(new Map([['a', 200], ['b', 0], ['c', 300], ['d', 0]]), s);
assert.equal(l.length, 3);
assert.equal(l[0].uid, 'c'); // eşitlikte oyun puanı yüksek olan önde
assert.ok(l.every((x) => x.sira === 1));
assert.ok(!l.some((x) => x.uid === 'd'));

// hafta başı: 2026-12-02 Çarşamba 12:00 TR → 2026-11-30 Pazartesi 00:00 TR
const car = Date.UTC(2026, 11, 2, 9, 0);
assert.equal(haftaBasi(car), Date.UTC(2026, 10, 29, 21, 0));
assert.equal(haftaNo(car), haftaNo(Date.UTC(2026, 10, 29, 21, 0)));
assert.equal(haftaNo(car) + 1, haftaNo(Date.UTC(2026, 11, 6, 21, 0)));

console.log('profil kuralları: tamam');
