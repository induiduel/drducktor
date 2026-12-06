// Tüm oyun motoru sınamalarını sırayla çalıştırır: node scripts/sinamalar.mjs
import { readdirSync } from 'fs';
import { execFileSync } from 'child_process';
const dizinler = ['src/services/masa/motor', 'src/bulmaca/motor', 'src/services/hesap', 'src/atessu2'];
let hata = 0;
for (const dir of dizinler) for (const f of readdirSync(dir).filter((x) => x.endsWith('.sinama.ts'))) {
  try { const o = execFileSync('npx', ['tsx', `${dir}/${f}`], { encoding: 'utf8' }); console.log(`✓ ${f} — ${o.trim().split('\n').pop()}`); }
  catch (e) { hata++; console.error(`✗ ${f}\n${e.stdout || ''}${e.stderr || ''}`); }
}
process.exit(hata ? 1 : 0);
