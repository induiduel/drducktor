import assert from 'node:assert/strict';
import { cozunurlukAyarla, cozunurlukSifirla } from '../../../components/masa/atessu/atesSuCozunurluk';

const yeni = () => ({ k: 1, ort: 16.7, sayac: 0, onceki: 0, bekle: 0 });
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

// Sekme dönüşü: sıfırlanır
b.k = 0.55; b.ort = 90; cozunurlukSifirla(b);
assert.equal(b.k, 1); assert.equal(b.ort, 16.7);
console.log('uyarlanır çözünürlük: 5 sınama geçti');
