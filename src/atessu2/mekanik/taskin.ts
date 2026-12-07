/**
 * Taşkın — yükselen sıvı (klasik volkan/kovalamaca). Yüzey `alt` satırından başlar, `sure` saniyede
 * `ust` satırına yükselir. `dongu` true ise tepeye varınca başa döner; değilse durur.
 * Sıvı `world.ekSiviler` içinde tek bir bölge olarak tutulur; karakter batma oranına göre ölür.
 * `hedef` verilirse yüzey yarıyı geçince o hedef etkinleşir.
 */
import { Hucre, TILE } from '../entities/Varliklar';
import type { EkSivi } from '../entities/World';
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { TaskinTanim } from './tanim';

export interface TaskinDurum {
  x: number; w: number; tur: number;
  ustY: number; altY: number; sure: number; faz: number;
  dongu: boolean; hedef: string;
  ilerleme: number; yuzey: number; ek: EkSivi | null;
}

mekanikKaydet<TaskinDurum[], TaskinTanim[]>({
  ad: 'taskin',
  alan: 'taskinlar',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v, b: MekanikBaglam) => v.map((d) => ({
    x: (d.x ?? 0) * TILE,
    w: Math.max(1, d.genislik ?? b.world.gen) * TILE,
    tur: d.tur === 'L' ? Hucre.Lav : d.tur === 'S' ? Hucre.Su : Hucre.Zehir,
    ustY: d.ust * TILE, altY: d.alt * TILE,
    sure: Math.max(0.2, d.sure), faz: d.faz ?? 0,
    dongu: !!d.dongu, hedef: d.hedef ?? '',
    ilerleme: 0, yuzey: d.alt * TILE, ek: null,
  })),
  sifirla: (s) => { for (let i = 0; i < s.length; i++) { s[i].ilerleme = 0; s[i].yuzey = s[i].altY; s[i].ek = null; } },
  adim(s, b: MekanikBaglam) {
    const w = b.world;
    const dip = w.yuk * TILE;
    for (let i = 0; i < s.length; i++) {
      const t = s[i];
      let p = w.sure / t.sure + t.faz;
      if (t.dongu) p %= 1;
      else p = Math.min(1, Math.max(0, p));
      t.ilerleme = p;
      t.yuzey = t.altY + (t.ustY - t.altY) * p;
      const h = dip - t.yuzey;
      if (h < 0.5) {
        if (t.ek) { const j = w.ekSiviler.indexOf(t.ek); if (j >= 0) w.ekSiviler.splice(j, 1); t.ek = null; }
        continue;
      }
      if (!t.ek) { t.ek = { x: t.x, y: t.yuzey, w: t.w, h, tur: t.tur }; w.ekSiviler.push(t.ek); }
      else { t.ek.x = t.x; t.ek.y = t.yuzey; t.ek.w = t.w; t.ek.h = h; }
    }
  },
  hedefler(s, _b, hedef) {
    for (let i = 0; i < s.length; i++) if (s[i].hedef && s[i].ilerleme > 0.5) hedef.add(s[i].hedef);
  },
});
