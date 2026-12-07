/**
 * Işınlanma çifti — Diyar III (Yankı Mağaraları) uyarlaması: bir çembere giren öbür çemberden çıkar.
 * Çift yönlü çalışır; çıkışta `isinlamaBekle` saniye bekleme var (üst üste ışınlanmayı önler).
 * Karakter çemberin merkezine oturtulur, hızı korunur (momentum korunur), zemin durumu sıfırlanır.
 */
import { TILE } from '../entities/Varliklar';
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { IsinlanmaTanim } from './tanim';

const BEKLE = 0.45;

export interface IsinlanmaDurum { ax: number; ay: number; bx: number; by: number; /** karakter başına bekleme */ bekle: [number, number] }

mekanikKaydet<IsinlanmaDurum[], IsinlanmaTanim[]>({
  ad: 'isinlanma',
  alan: 'isinlanmalar',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v) => v.map((i) => ({ ax: i.ax * TILE + TILE / 2, ay: i.ay * TILE + TILE / 2, bx: i.bx * TILE + TILE / 2, by: i.by * TILE + TILE / 2, bekle: [0, 0] })),
  sifirla: (s) => { for (let i = 0; i < s.length; i++) { s[i].bekle[0] = 0; s[i].bekle[1] = 0; } },
  adim(s, b: MekanikBaglam, dt: number) {
    const w = b.world;
    for (let i = 0; i < s.length; i++) {
      const z = s[i];
      for (let k = 0; k < 2; k++) {
        const c = w.karakterler[k];
        if (!c.canli) continue;
        if (z.bekle[k] > 0) { z.bekle[k] -= dt; continue; }
        const cx = c.x + c.w / 2, cy = c.y + c.h / 2;
        // çemberin dolgusu: yatayda 24, dikeyde 34 piksel (karakter içine yürüyünce tetikler)
        const a = Math.abs(cx - z.ax) < 24 && Math.abs(cy - z.ay) < 34;
        const bb = Math.abs(cx - z.bx) < 24 && Math.abs(cy - z.by) < 34;
        const hedef = a ? [z.bx, z.by] : bb ? [z.ax, z.ay] : null;
        if (!hedef) continue;
        // konumu çembere oturt, hızı koru
        c.x = hedef[0] - c.w / 2; c.y = hedef[1] - c.h / 2;
        c.px = c.x; c.py = c.y;
        c.yerde = false; c.zeminPlat = -1; c.zeminCisim = -1;
        z.bekle[k] = BEKLE;
        w.etkiYay('isin', hedef[0], hedef[1]);
      }
    }
  },
});
