// Soru bankası birleştirici: veri/sorular/{kolay,orta,zor}.json → src/services/masa/motor/soruBankasi.json (+ soruOzet.json)
//  - Şıklar sabit tohumla karılır (doğru şık konumu tahmin edilemez), doğru indeks yeniden hesaplanır.
//  - sorular.ts'teki eski sorularla ve dosyalar arasında aynı metinli sorular atılır.
//  - Biçim denetimi: 4 farklı şık, geçerli kategori, sayısal değer sonlu.
// Kullanım: node scripts/soru-birlestir.mjs
import { readFileSync, writeFileSync } from 'fs';
const KAT = ['genel', 'tarih', 'cografya', 'bilim', 'spor', 'sanat', 'turkiye'];
const eski = readFileSync('src/services/masa/motor/sorular.ts', 'utf8');
const eskiMetin = new Set([...eski.matchAll(/^\s+[CN]\('([^']+)'/gm)].map((m) => m[1].trim()));
const eskiC = (eski.match(/^\s+C\(/gm) || []).length, eskiN = (eski.match(/^\s+N\(/gm) || []).length;
let tohum = 20261201;
const rng = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
const gorulen = new Set(eskiMetin);
const coktan = [], sayisal = [], atilan = [];
for (const [ad, z] of [['kolay', 1], ['orta', 2], ['zor', 3]]) {
  const d = JSON.parse(readFileSync(`veri/sorular/${ad}.json`, 'utf8'));
  for (const q of d.coktan) {
    const s = String(q.s).trim();
    if (gorulen.has(s)) { atilan.push(`${ad}: ${s}`); continue; }
    if (!Array.isArray(q.c) || q.c.length !== 4 || new Set(q.c).size !== 4 || ![0, 1, 2, 3].includes(q.d) || !KAT.includes(q.k)) throw new Error(`biçim: ${ad} ${s}`);
    const dogru = q.c[q.d];
    const c = [...q.c];
    for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; }
    gorulen.add(s); coktan.push({ s, c, d: c.indexOf(dogru), k: q.k, z });
  }
  for (const q of d.sayisal) {
    const s = String(q.s).trim();
    if (gorulen.has(s)) { atilan.push(`${ad}: ${s}`); continue; }
    if (!Number.isFinite(q.n) || !KAT.includes(q.k)) throw new Error(`biçim: ${ad} ${s}`);
    gorulen.add(s); sayisal.push({ s, n: q.n, b: String(q.b ?? ''), k: q.k, z });
  }
}
writeFileSync('src/services/masa/motor/soruBankasi.json', JSON.stringify({ coktan, sayisal }));
const ozet = { coktan: eskiC + coktan.length, sayisal: eskiN + sayisal.length, zorluk: [1, 2, 3].map((z) => coktan.filter((q) => q.z === z).length) };
writeFileSync('src/services/masa/motor/soruOzet.json', JSON.stringify(ozet));
const dDag = [0, 1, 2, 3].map((i) => coktan.filter((q) => q.d === i).length);
console.log(`yeni: ${coktan.length} çoktan seçmeli, ${sayisal.length} sayısal · toplam ${ozet.coktan} + ${ozet.sayisal} · zorluk ${ozet.zorluk.join('/')} · doğru şık dağılımı ${dDag.join('/')}${atilan.length ? ` · atılan tekrar ${atilan.length}` : ''}`);
