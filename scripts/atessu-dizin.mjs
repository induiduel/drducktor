// Ateş ve Su bölüm dizinini ve bölge parçalarını üretir (sayfalı yükleme): node scripts/atessu-dizin.mjs
//   veri/atessu-sira.json      → hikâye bölümlerinin KALICI sırası (eski v1 kayıtları indisle tutuyordu; yeni bölüm yalnız sona)
//   veri/atessu/<bolge>/*.json → bölüm gövdeleri; yan/ altındakiler temalarına göre bölgeye düşer
// Yazılanlar (src/services/masa/motor/atesSuVeri/, elle düzenlenmez):
//   dizin.ts    hafif dizin (kimlik → ad, parça, elmas, tema, zorluk…): motor ve arayüz eşzamanlı okur
//   p/<parca>.ts bölge başına bölüm gövdeleri (istemcide `import()` ile ayrı parça)
//   parcalar.ts  istemci yükleyicileri (`import()`)
//   tum.ts       bütün parçalar (sunucu, edge, sınamalar; Vite bunu bos.ts ile değiştirir)
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'fs';

const KOK = 'veri/atessu', HEDEF = 'src/services/masa/motor/atesSuVeri';
/** yan bölüm teması → bölge (atesSu.ts YAN_BOLGE ile aynı) */
const YAN_BOLGE = { orman: 'orman', kuru: 'vadi', magara: 'magara' };
const sirala = (a, b) => a.localeCompare(b, 'tr', { numeric: true });
const sira = JSON.parse(readFileSync('veri/atessu-sira.json', 'utf8'));

const bolumler = []; // { id, parca, dosya, b }
for (const klasor of readdirSync(KOK, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort(sirala)) {
  for (const f of readdirSync(`${KOK}/${klasor}`).filter((x) => x.endsWith('.json')).sort(sirala)) {
    const b = JSON.parse(readFileSync(`${KOK}/${klasor}/${f}`, 'utf8'));
    if (b.id !== f.replace(/\.json$/, '')) throw new Error(`${klasor}/${f}: kimlik dosya adıyla aynı olmalı (${b.id})`);
    const yan = klasor === 'yan';
    const bolge = yan ? YAN_BOLGE[b.tema || 'orman'] : klasor;
    if (!bolge) throw new Error(`${klasor}/${f}: bilinmeyen tema ${b.tema}`);
    bolumler.push({ id: b.id, yan, parca: yan ? `yan-${bolge}` : bolge, dosya: `${klasor}/${f}`, b });
  }
}
const kimlik = new Map(bolumler.map((x) => [x.id, x]));
if (kimlik.size !== bolumler.length) throw new Error('yinelenen bölüm kimliği');
for (const id of sira) if (!kimlik.get(id) || kimlik.get(id).yan) throw new Error(`sira.json: ${id} hikâye bölümü değil`);
const eksik = bolumler.filter((x) => !x.yan && !sira.includes(x.id));
if (eksik.length) throw new Error(`sira.json'a eklenmemiş hikâye bölümü: ${eksik.map((x) => x.id).join(', ')} (yalnız sona ekleyin)`);

const yanlar = bolumler.filter((x) => x.yan).map((x) => x.id);
const bilgi = (x) => {
  const b = x.b, o = { ad: b.ad, parca: x.parca, elmas: b.harita.join('').replace(/[^rb]/g, '').length };
  if (b.tema) o.tema = b.tema;
  if (b.zorluk != null) o.zorluk = b.zorluk;
  if (b.yonca) o.yonca = true;
  if (b.canavarlar?.length) o.canavarlar = [...new Set(b.canavarlar.map((c) => c.id))];
  return o;
};
const UST = '// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme\n';

rmSync(HEDEF + '/p', { recursive: true, force: true });
mkdirSync(HEDEF + '/p', { recursive: true });
const parcalar = [...new Set(bolumler.map((x) => x.parca))].sort(sirala);
const ad = (id) => 'b_' + id.replace(/[^a-zA-Z0-9]/g, '_');
for (const p of parcalar) {
  const ici = bolumler.filter((x) => x.parca === p);
  writeFileSync(`${HEDEF}/p/${p}.ts`, UST + `import type { AtesSuBolum } from '../../atesSuBolumler';\n` +
    ici.map((x) => `import ${ad(x.id)} from '../../../../../../veri/atessu/${x.dosya}';`).join('\n') +
    `\n\nexport default ([\n${ici.map((x) => `  ${ad(x.id)},`).join('\n')}\n] as unknown[]) as AtesSuBolum[];\n`);
}
const pAd = (p) => 'p_' + p.replace(/-/g, '_');
writeFileSync(`${HEDEF}/tum.ts`, UST + `// Bütün bölümler eşzamanlı (sunucu, edge, sınamalar, betikler). İstemci paketinde Vite bunu ./bos.ts ile değiştirir (vite.config.ts).\n` +
  `import type { AtesSuBolum } from '../atesSuBolumler';\n` + parcalar.map((p) => `import ${pAd(p)} from './p/${p}';`).join('\n') +
  `\n\nexport const TUM: readonly AtesSuBolum[] = [${parcalar.map((p) => `...${pAd(p)}`).join(', ')}];\n`);
writeFileSync(`${HEDEF}/parcalar.ts`, UST + `// İstemci: bölge parçası yükleyicileri (her biri ayrı paket parçası)\nimport type { AtesSuBolum } from '../atesSuBolumler';\n\n` +
  `export const PARCALAR: Record<string, () => Promise<{ default: AtesSuBolum[] }>> = {\n` +
  parcalar.map((p) => `  '${p}': () => import('./p/${p}'),`).join('\n') + `\n};\n`);
writeFileSync(`${HEDEF}/dizin.ts`, UST +
  `/** Dizindeki bir bölümün hafif bilgisi (gövde ayrı parçada) */\n` +
  `export interface BolumBilgi {\n  ad: string;\n  /** gövdenin bulunduğu parça (atesSuVeri/p/<parca>.ts) */\n  parca: string;\n  /** haritadaki elmas sayısı */\n  elmas: number;\n` +
  `  tema?: 'orman' | 'kuru' | 'magara';\n  zorluk?: number;\n  yonca?: boolean;\n  /** bölümdeki canavar kimlikleri */\n  canavarlar?: string[];\n}\n\n` +
  `/** hikâye bölümleri, KALICI sırayla (veri/atessu-sira.json) */\nexport const ANA_IDLER: readonly string[] = ${JSON.stringify(sira)};\n` +
  `/** yan bölümler (dosya adı sırası) */\nexport const YAN_IDLER: readonly string[] = ${JSON.stringify(yanlar)};\n` +
  `export const DIZIN: Readonly<Record<string, BolumBilgi>> = {\n` +
  [...sira.map((id) => kimlik.get(id)), ...bolumler.filter((x) => x.yan)].map((x) => `  '${x.id}': ${JSON.stringify(bilgi(x))},`).join('\n') + `\n};\n`);
console.log(`${sira.length} hikâye + ${yanlar.length} yan bölüm, ${parcalar.length} parça: ${parcalar.join(', ')}`);
