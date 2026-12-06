#!/usr/bin/env node
/**
 * Ateş ve Su gerçek cihaz FPS raporu. Oyunda ?perf açıkken istemciler 15 sn'de bir data/atessu-fps.jsonl'e rapor yollar;
 * bu betik o kayıtları özetler: cihaz/mod (tam ekran, sayfa içi tam, normal)/pencere/durum başına ağırlıklı ortalama fps,
 * en düşük fps, p95, takılma/dk; ayrıca konsol hata/uyarı satırları.
 *   node scripts/atessu-fps-rapor.mjs                 # sunucudan (ssh root@SUNUCU) çeker
 *   node scripts/atessu-fps-rapor.mjs data/atessu-fps.jsonl   # yerel dosya
 *   --son 6   yalnız son 6 saat     --oturum abc123   tek oturum
 */
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const arg = process.argv.slice(2);
const deger = (ad) => { const i = arg.indexOf(ad); return i >= 0 ? arg[i + 1] : undefined; };
const dosya = arg.find((a) => a.endsWith('.jsonl'));
const sunucu = process.env.SUNUCU || '5.222.66.40';
const metin = dosya ? fs.readFileSync(dosya, 'utf8')
  : execFileSync('ssh', [`root@${sunucu}`, 'cat /srv/arzuturk/data/atessu-fps.jsonl 2>/dev/null || true'], { encoding: 'utf8', maxBuffer: 64e6 });
// Kayıtlar istemciden gelir (güvenilmez): uçbirim kaçış dizileri basılmasın diye denetim karakterleri ayıklanır
const temiz = (v) => v.replace(/[\x00-\x1f\x7f-\x9f]/g, '?').slice(0, 400);
const sonSaat = Number(deger('--son') || 0), tekOturum = deger('--oturum');

// Aynı oturum 15 sn'de bir birikimli rapor yollar: her oturumun yalnız en son raporu sayılır
const oturumlar = new Map();
for (const satir of metin.split('\n')) {
  if (!satir.trim()) continue;
  let r; try { r = JSON.parse(satir, (_k, v) => (typeof v === 'string' ? temiz(v) : v)); } catch { continue; }
  if (sonSaat && Date.now() - Date.parse(r.zaman) > sonSaat * 3600e3) continue;
  if (tekOturum && r.oturum !== tekOturum) continue;
  const o = oturumlar.get(r.oturum);
  if (!o || (r.genel?.sn ?? 0) >= (o.genel?.sn ?? 0)) oturumlar.set(r.oturum, r);
}
if (!oturumlar.size) { console.log('Kayıt yok. Oyunu adrese ?perf ekleyerek açıp en az 15 sn oynayın.'); process.exit(0); }

const gruplar = new Map();
for (const r of oturumlar.values()) {
  for (const k of r.kumeler || []) {
    const a = [r.cihaz, k.mod, k.pencere, k.durum].join(' | ');
    const g = gruplar.get(a) || { cihaz: r.cihaz, mod: k.mod, pencere: k.pencere, durum: k.durum, sn: 0, fps: 0, p95: 0, min: Infinity, enUzun: 0, takilma: 0, tuval: new Set(), oturum: new Set() };
    g.sn += k.sn; g.fps += k.ortFps * k.sn; g.p95 += k.ortP95 * k.sn; g.min = Math.min(g.min, k.minFps); g.enUzun = Math.max(g.enUzun, k.enUzun); g.takilma += k.takilma; g.tuval.add(k.tuval); g.oturum.add(r.oturum);
    gruplar.set(a, g);
  }
}
const y = (n) => Math.round(n * 10) / 10;
console.log(`\n${oturumlar.size} oturum\n`);
for (const r of oturumlar.values()) console.log(`• ${r.oturum} ${r.zaman} ${r.cihaz} ${r.ekran} gpu="${r.gpu}" çekirdek=${r.cekirdek} bellek=${r.bellek} → ort ${r.genel?.ortFps} fps, ${r.genel?.sn} sn, ${r.genel?.takilma} takılma`);
console.log('\nMod / pencere / durum başına (ağırlıklı ortalama):');
console.table([...gruplar.values()].sort((a, b) => b.sn - a.sn).map((g) => ({ cihaz: g.cihaz, mod: g.mod, pencere: g.pencere, durum: g.durum, sn: g.sn, ortFps: y(g.fps / g.sn), minFps: g.min, p95ms: y(g.p95 / g.sn), enUzunMs: g.enUzun, takilmaDk: y((g.takilma / g.sn) * 60), tuval: [...g.tuval].join(' '), oturum: g.oturum.size })));
const modlar = {};
for (const g of gruplar.values()) if (g.durum === 'oynuyor') { const m = (modlar[g.mod] ??= { sn: 0, fps: 0, takilma: 0 }); m.sn += g.sn; m.fps += g.fps; m.takilma += g.takilma; }
console.log('Oynarken mod karşılaştırması:');
console.table(Object.fromEntries(Object.entries(modlar).map(([m, v]) => [m, { sn: v.sn, ortFps: y(v.fps / v.sn), takilmaDk: y((v.takilma / v.sn) * 60) }])));
const hatalar = [];
for (const r of oturumlar.values()) for (const [t, tur, m] of r.konsol || []) if (tur !== 'log') hatalar.push(`${r.oturum} +${(t / 1000).toFixed(1)}s [${tur}] ${m}`);
console.log(hatalar.length ? `Konsol hata/uyarı (${hatalar.length}):\n${hatalar.slice(-60).join('\n')}` : 'Konsolda hata/uyarı yok.');
