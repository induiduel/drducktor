import assert from 'node:assert/strict';
import { cozunurlukAyarla, cozunurlukSifirla } from '../../../components/masa/atessu/atesSuCozunurluk';

const yeni = () => ({ k: 1, ort: 16.7, sayac: 0, onceki: 0, bekle: 0, taban: 0, tavan: 1, iyi: 0 });
const kare = (c: ReturnType<typeof yeni>, ms: number, n: number) => { for (let i = 0; i < n; i++) cozunurlukAyarla(ms, c); };

// Çizim darboğazı: düşürünce kare kısalır → düşük çözünürlükte kalır, toparlanınca geri çıkar
const a = yeni();
for (let i = 0; i < 45 * 6; i++) cozunurlukAyarla(40 * a.k * a.k, a); // kare süresi piksel sayısıyla orantılı
assert.ok(a.k < 1, 'yavaş karede çözünürlük düşer');
kare(a, 14, 45 * 40);
assert.equal(a.k, 1, 'kare hızı düzelince tam çözünürlüğe döner');

// İşlemci darboğazı: düşürmek kareyi kısaltmıyor → hemen geri gelir ve bir süre düşmez (#18)
const b = yeni();
let enDusuk = 1;
for (let i = 0; i < 45 * 30; i++) { cozunurlukAyarla(33, b); enDusuk = Math.min(enDusuk, b.k); }
assert.ok(enDusuk < 1, 'önce denenir');
assert.equal(b.k, 1, 'kazanç yoksa tam çözünürlükte kalır');

// 30 fps kısıtlı cihaz (H2): uzun süre boyunca yalnız bir kez denenir, sonra hiç düşmez (salınım yok)
const s30 = yeni();
let dusus = 0, onceK = 1;
for (let i = 0; i < 45 * 400; i++) { cozunurlukAyarla(33, s30); if (s30.k < onceK) dusus++; onceK = s30.k; }
assert.equal(dusus, 1, '30 fps cihazda çözünürlük tekrar tekrar düşürülmez');
// ama sonradan gerçekten ağırlaşırsa (taban × 1,3 üstü) yine denenir
let dustu = false;
for (let i = 0; i < 45 * 80; i++) { cozunurlukAyarla(60, s30); if (s30.k < 1) dustu = true; }
assert.ok(dustu, 'yük belirgin artınca yeniden denenir');

// Ekran kartı darboğazı (kare süresi piksel sayısıyla orantılı, sınırda): bir oturduktan sonra salınmaz (tuval yeniden boyutlanmaz)
const g = yeni();
kare(g, 0, 0); for (let i = 0; i < 45 * 20; i++) cozunurlukAyarla(40 * g.k * g.k, g);
let degisim = 0, sonK = g.k;
for (let i = 0; i < 45 * 200; i++) { cozunurlukAyarla(40 * g.k * g.k, g); if (g.k !== sonK) degisim++; sonK = g.k; }
assert.ok(degisim <= 2, `sınırdaki cihazda çözünürlük salınmaz (${degisim} değişim)`);
assert.ok(40 * g.k * g.k < 24, 'oturduğu düzey akıcı');

// Tek tük takılmalar (her 30 karede bir 120 ms) çözünürlüğü düşürmez
const t = yeni();
for (let i = 0; i < 45 * 60; i++) cozunurlukAyarla(i % 30 === 0 ? 120 : 15, t);
assert.equal(t.k, 1, 'ara sıra takılma çözünürlüğü düşürmez');

// Sekme dönüşü: sıfırlanır
b.k = 0.55; b.ort = 90; cozunurlukSifirla(b);
assert.equal(b.k, 1); assert.equal(b.ort, 16.7);
console.log('uyarlanır çözünürlük: 10 sınama geçti');
