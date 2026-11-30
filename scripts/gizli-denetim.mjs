// Ön-commit gizli değer denetimi: sahnelenmiş (staged) dosyalarda anahtar/parola/belirteç kalıbı ya da gizli bölge yolu varsa commit'i durdurur.
// Elle: node scripts/gizli-denetim.mjs [--hepsi]  (--hepsi: izlenen bütün dosyalar)
import { execSync } from 'child_process';
import { readFileSync } from 'fs';
const hepsi = process.argv.includes('--hepsi');
const dosyalar = execSync(hepsi ? 'git ls-files' : 'git diff --cached --name-only --diff-filter=ACMR', { encoding: 'utf8' }).split('\n').filter(Boolean);
const YASAK_YOL = [/^gizli\//, /(^|\/)\.env($|\.(?!example$))/, /\.(key|pem|p12)$/, /^data\//, /^supabase\/\.(temp|env)/];
const KALIP = [
  [/eyJhbGciOi[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/, 'JWT (ör. Supabase service_role / anon anahtarı)'],
  [/sb_secret_[A-Za-z0-9_-]{10,}/, 'Supabase gizli anahtarı'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'özel anahtar'],
  [/\b(ghp|gho|ghs|github_pat)_[A-Za-z0-9_]{20,}/, 'GitHub belirteci'],
  [/\bsk-[A-Za-z0-9]{20,}/, 'API anahtarı (sk-)'],
  [/postgres(ql)?:\/\/[^:\s]+:[^@\s]{6,}@/, 'parolalı veritabanı adresi'],
  [/(SERVICE_ROLE|SECRET|PASSWORD|PAROLA|GIZLI)[A-Z_]*\s*=\s*['"]?[A-Za-z0-9/+_.-]{12,}/, 'gizli değişken ataması'],
];
const sorun = [];
for (const d of dosyalar) {
  if (YASAK_YOL.some((r) => r.test(d))) { sorun.push(`${d}: gizli bölge yolu`); continue; }
  if (/\.(png|jpe?g|webp|mp3|woff2?|ico|lock)$/.test(d) || d === 'package-lock.json') continue;
  let metin = '';
  try { metin = readFileSync(d, 'utf8'); } catch { continue; }
  metin.split('\n').forEach((satir, i) => { for (const [r, ad] of KALIP) if (r.test(satir) && !/gizli-denetim: izinli/.test(satir)) sorun.push(`${d}:${i + 1}: ${ad}`); });
}
if (sorun.length) {
  console.error('✗ Gizli değer/gizli bölge dosyası commit edilemez (AGENTS.md §Gizli bölge):\n  ' + sorun.join('\n  '));
  console.error('Gizli değerleri gizli/.env içine taşıyın. Yanlış alarmsa satıra "gizli-denetim: izinli" yorumu ekleyin.');
  process.exit(1);
}
console.log(`✓ gizli denetim: ${dosyalar.length} dosya temiz`);
