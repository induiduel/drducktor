// Ateş ve Su bölümünü arayıcı çözücüyle çözer ve çözümü bölüm JSON'unun `cozum` alanına yazar.
//   node scripts/atessu-coz.mjs <bolum-id> [--sure 30] [--dugum 50000] [--yazma]
// --elmas: bütün elmasları da toplayan çözüm arar (ödül erişilebilirliği).
// --yazma: yalnız çözer ve betiği yazdırır (dosyaya dokunmaz). Bulunamazsa çıkış kodu 1.
import { register } from 'tsx/esm/api';
import { readdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

register();
const { bolumBul } = await import('../src/services/masa/motor/atesSuBolumler.ts');
const { coz } = await import('../src/services/masa/motor/atesSuCozucu.ts');
const { bolumJson } = await import('../src/services/masa/motor/atesSuDuzenle.ts');

const arg = process.argv.slice(2);
const id = arg.find((a) => !a.startsWith('--') && !/^\d+$/.test(a));
const sec = (ad, vars) => { const i = arg.indexOf(ad); return i >= 0 ? Number(arg[i + 1]) : vars; };
const b = id && bolumBul(id);
if (!b) { console.error('Kullanım: node scripts/atessu-coz.mjs <bolum-id> [--sure sn] [--dugum n] [--yazma]'); process.exit(2); }

const bas = Date.now();
const s = coz(b, { sureMs: sec('--sure', 30) * 1000, dugum: sec('--dugum', 50000), elmas: arg.includes('--elmas') });
if (!s) { console.error(`${id}: çözüm bulunamadı (${((Date.now() - bas) / 1000).toFixed(1)} sn); elle çözüm gerekli`); process.exit(1); }
console.log(`${id}: çözüldü — ${s.hamle} hamle, ${s.kare} kare, ${s.dugum} düğüm, ${((Date.now() - bas) / 1000).toFixed(1)} sn`);
if (arg.includes('--yazma')) { console.log(JSON.stringify(s.betik)); process.exit(0); }

const kok = 'veri/atessu';
const yol = readdirSync(kok).map((g) => join(kok, g, `${id}.json`)).find((p) => { try { return readdirSync(join(p, '..')).includes(`${id}.json`); } catch { return false; } });
if (!yol) { console.error(`${id}: JSON dosyası bulunamadı`); process.exit(2); }
// cozum alanı yoksa dosyanın sonuna eklenir (elle düzen bozulmaz); varsa düzenleyicinin biçimiyle baştan yazılır
const metin = readFileSync(yol, 'utf8');
const ek = `  "cozum": [\n${s.betik.map((a) => '    ' + JSON.stringify(a)).join(',\n')}\n  ]`;
writeFileSync(yol, 'cozum' in JSON.parse(metin) ? bolumJson({ ...b, cozum: s.betik }) : metin.replace(/\s*\}\s*$/, `,\n${ek}\n}\n`));
console.log(`yazıldı: ${yol}`);
