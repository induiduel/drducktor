// Sunucu kodunu tek dosyaya derler (sunucu-derli/index.mjs): üretimde tsx/esbuild çalışma anı yükü olmadan başlar.
// Sürüm ve commit /api/saglik'te görünür (yayının gerçekten yenilendiğini doğrulamak için).
import { build } from 'esbuild';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const surum = JSON.parse(readFileSync('package.json', 'utf8')).version;
let commit = process.env.GITHUB_SHA || '';
if (!commit) try { commit = execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { commit = 'bilinmiyor'; }
await build({
  entryPoints: ['sunucu/index.ts'], outfile: 'sunucu-derli/index.mjs',
  bundle: true, platform: 'node', format: 'esm', target: 'node24', packages: 'external', sourcemap: 'linked', logLevel: 'warning',
  define: { 'process.env.SUNUCU_SURUM': JSON.stringify(surum), 'process.env.SUNUCU_COMMIT': JSON.stringify(commit.slice(0, 7)) },
});
console.log(`✓ sunucu-derli/index.mjs (${surum} · ${commit.slice(0, 7)})`);
