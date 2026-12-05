// Sayfalı yükleme: hafif dizin (atesSuVeri/dizin.ts) bölüm gövdeleriyle ve veri/atessu dosyalarıyla tutarlı mı
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { ANA_IDLER, BOLUMLER, YAN_BOLUMLER, YAN_IDLER, bolumBilgi, bolumBul, eskiBolumId } from './atesSuBolumler';
import { BOLGELER, DURAKLAR } from './atesSuHarita';
import { PARCALAR } from './atesSuVeri/parcalar';
import { TUM } from './atesSuVeri/tum';

let n = 0;
const KOK = 'veri/atessu';
const dosyalar = readdirSync(KOK, { withFileTypes: true }).filter((d) => d.isDirectory())
  .flatMap((d) => readdirSync(`${KOK}/${d.name}`).filter((f) => f.endsWith('.json')).map((f) => ({ klasor: d.name, id: f.slice(0, -5) })));

// 1. her dosya dizinde; dizin üretimi güncel (node scripts/atessu-dizin.mjs)
assert.equal(TUM.length, dosyalar.length, 'dizin eski: node scripts/atessu-dizin.mjs');
for (const f of dosyalar) assert.ok(bolumBilgi(f.id) && bolumBul(f.id), `${f.klasor}/${f.id} dizinde yok: node scripts/atessu-dizin.mjs`);
assert.equal(ANA_IDLER.length + YAN_IDLER.length, dosyalar.length);
n++;

// 2. dizin bilgisi gövdeyle aynı
for (const b of TUM) {
  const k = bolumBilgi(b.id)!;
  assert.equal(k.ad, b.ad, b.id);
  assert.equal(k.elmas, b.harita.join('').replace(/[^rb]/g, '').length, b.id);
  assert.equal(k.tema, b.tema, b.id);
  assert.equal(k.zorluk, b.zorluk, b.id);
  assert.equal(!!k.yonca, !!b.yonca, b.id);
  assert.deepEqual(k.canavarlar || [], [...new Set((b.canavarlar || []).map((c) => c.id))], b.id);
  assert.ok(PARCALAR[k.parca], `${b.id}: parça ${k.parca}`);
}
n++;

// 3. kalıcı sıra (eski v1 indisleri) ve bölge parçaları
assert.equal(BOLUMLER.length, ANA_IDLER.length);
assert.equal(YAN_BOLUMLER.length, YAN_IDLER.length);
assert.equal(eskiBolumId(0), 'kivilcim-ile-damla');
assert.equal(eskiBolumId(12), 'direk-ve-halat');
assert.equal(eskiBolumId(30), 'capraz-kollar');
for (const d of DURAKLAR) {
  const bolge = BOLGELER.find((b) => b.duraklar.includes(d))!;
  assert.equal(bolumBilgi(d.bolum)?.parca, bolge.id, `${d.id}: bölümü kendi bölgesinin parçasında olmalı`);
}
// her bölgenin hikâye parçası olmalı; yan parça isteğe bağlı (Diyar IV bölgelerinin yan bölümleri henüz üretilmedi)
for (const b of BOLGELER) assert.ok(PARCALAR[b.id], b.id);
n++;

// 4. dizin sira.json ile aynı (yeni hikâye bölümü yalnız sona eklenir)
const sira = JSON.parse(readFileSync('veri/atessu-sira.json', 'utf8')) as string[];
assert.deepEqual(sira, [...ANA_IDLER]);
n++;
console.log(`dizin: ${n} sınama tamam (${ANA_IDLER.length} hikâye, ${YAN_IDLER.length} yan, ${Object.keys(PARCALAR).length} parça)`);
