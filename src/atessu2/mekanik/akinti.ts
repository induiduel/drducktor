/**
 * Akıntı şeridi — suyun içinden geçen akıntı (Diyar IV Akıntı Labirenti'nin uyarlaması).
 * Şeridin içindeki karakterler `dx` kare/sn ile sürüklenir (yerde ya da havada); iki kişi de.
 * Akıntıya karşı yürümek yavaştır, havada taşınmak uzağa atlatır. Kayma katılara çarpar.
 */
import { TILE } from '../entities/Varliklar';
import type { Karakter } from '../entities/Varliklar';
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { AkintiTanim } from './tanim';

export interface AkintiDurum { x: number; y: number; w: number; h: number; dx: number }

const icinde = (d: AkintiDurum, c: Karakter): boolean =>
  c.x + c.w > d.x && c.x < d.x + d.w && c.y + c.h > d.y && c.y < d.y + d.h;

mekanikKaydet<AkintiDurum[], AkintiTanim[]>({
  ad: 'akinti',
  alan: 'akintilar',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v) => v.map((a) => ({ x: a.x * TILE, y: a.y * TILE, w: a.w * TILE, h: a.h * TILE, dx: a.dx })),
  sifirla: () => { /* konum sabit: sıfırlanacak durum yok */ },
  adim(s, b: MekanikBaglam, dt: number) {
    const w = b.world;
    for (let i = 0; i < s.length; i++) {
      const a = s[i];
      for (let k = 0; k < 2; k++) {
        const c = w.karakterler[k];
        if (!c.canli || !icinde(a, c)) continue;
        // sürükleme: gerçek yer değişimi kareyi sınırlar; çarpışma hareketX ile çözülür
        const m = w.hareketX(c, a.dx * dt, false);
        c.vx += (a.dx * 8 - c.vx) * Math.min(1, dt * 4);
        if (Math.abs(m) > 0.01) c.akintida = 1;
      }
    }
  },
});
