/**
 * Düşen kaya — Kızıl Kanyon (Diyar V): kanyon duvarından belli aralıkla kaya düşer.
 * Evre 0–0,5: kaya yukarıda sallanır (gölgesi yerde uyarır). 0,5–0,7: `ust` satırından `alt` satırına düşer;
 * değeni ezer. 0,7'den sonra yere çarpıp dağılır (zararsız). Kayalar katı değildir; yalnız düşerken tehlikedir.
 * `hedef` verilirse çarpmadan sonraki kısa sarsıntıda o hedef etkindir. Yalnız zamana bağlı (belirlenimci).
 */
import { TILE } from '../entities/Varliklar';
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { KayaTanim } from './tanim';

const DUSME_BAS = 0.5, DUSME_SON = 0.72, SARSINTI_SON = 0.95;

export interface KayaDurum { x: number; ust: number; alt: number; periyot: number; faz: number; hedef: string; /** kayanın şu anki y'si (dünya birimi) */ y: number; /** evre (çizim) */ evre: number; /** düşüyor mu (tehlikeli) */ dusuyor: boolean }

mekanikKaydet<KayaDurum[], KayaTanim[]>({
  ad: 'dusenKaya',
  alan: 'kayalar',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v) => v.map((k) => ({ x: k.x * TILE + TILE / 2, ust: k.ust * TILE, alt: k.alt * TILE, periyot: k.periyot, faz: k.faz ?? 0, hedef: k.hedef ?? '', y: k.ust * TILE, evre: 0, dusuyor: false })),
  sifirla: (s) => { for (let i = 0; i < s.length; i++) { s[i].y = s[i].ust; s[i].evre = 0; s[i].dusuyor = false; } },
  adim(s, b: MekanikBaglam) {
    const w = b.world, t = w.sure;
    for (let i = 0; i < s.length; i++) {
      const k = s[i];
      k.evre = (t / k.periyot + k.faz) % 1;
      if (k.evre >= DUSME_BAS && k.evre < DUSME_SON) {
        const oran = (k.evre - DUSME_BAS) / (DUSME_SON - DUSME_BAS);
        k.y = k.ust + (k.alt - k.ust) * oran;
        k.dusuyor = true;
        for (let c = 0; c < 2; c++) {
          const ch = w.karakterler[c];
          if (!ch.canli) continue;
          if (Math.abs(ch.x + ch.w / 2 - k.x) < 16 && ch.y + ch.h > k.y - 10 && ch.y < k.y + 20) w.oldur(ch, 5);
        }
      } else {
        k.y = k.ust; k.dusuyor = false;
      }
    }
  },
  hedefler(s, _b, hedef) {
    for (let i = 0; i < s.length; i++) if (s[i].hedef && s[i].evre >= DUSME_SON && s[i].evre < SARSINTI_SON) hedef.add(s[i].hedef);
  },
});
