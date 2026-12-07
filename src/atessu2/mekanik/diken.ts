/**
 * Diken — klasik Ateş ve Su tuzağı. Değen karakteri öldürür.
 * `grup` verilirse yalnız o grup (düğme/kol/plaka) etkinken çıkar; boşsa her zaman çıkıktır.
 * Yön yalnız görünümü belirler; ölümcül alan verilen dikdörtgendir (kare birimi).
 */
import { TILE } from '../entities/Varliklar';
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { DikenTanim } from './tanim';

export interface DikenDurum {
  x: number; y: number; w: number; h: number;
  yon: 'yukari' | 'asagi' | 'sol' | 'sag';
  grup: number;
  acik: boolean;
  /** 0..1 çıkma canlandırması */
  anim: number;
}

mekanikKaydet<DikenDurum[], DikenTanim[]>({
  ad: 'diken',
  alan: 'dikenler',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v) => v.map((d) => {
    const grup = d.grup ?? 0;
    return {
      x: d.x * TILE, y: d.y * TILE,
      w: Math.max(1, d.genislik ?? 1) * TILE,
      h: Math.max(1, d.yukseklik ?? 1) * TILE,
      yon: d.yon ?? 'yukari', grup, acik: grup === 0, anim: grup === 0 ? 1 : 0,
    };
  }),
  sifirla: (s) => { for (let i = 0; i < s.length; i++) { s[i].acik = s[i].grup === 0; s[i].anim = s[i].acik ? 1 : 0; } },
  adim(s, b: MekanikBaglam, dt: number) {
    const w = b.world;
    for (let i = 0; i < s.length; i++) {
      const d = s[i];
      const hedef = d.grup === 0 || w.grupEtkin[d.grup] === 1;
      d.acik = hedef;
      d.anim += ((hedef ? 1 : 0) - d.anim) * Math.min(1, dt * 14);
      if (d.anim < 0.55) continue;
      // içe doğru 2px daralt: kenara sürtünen karakter haksız yere ölmesin
      const x0 = d.x + 2, y0 = d.y + 2, x1 = d.x + d.w - 2, y1 = d.y + d.h - 2;
      for (let k = 0; k < 2; k++) {
        const c = w.karakterler[k];
        if (!c.canli) continue;
        if (c.x < x1 && c.x + c.w > x0 && c.y < y1 && c.y + c.h > y0) w.oldur(c, 6);
      }
    }
  },
});
