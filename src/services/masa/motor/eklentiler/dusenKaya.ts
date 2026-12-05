/**
 * Düşen kaya — Diyar V (Kızıl Kanyon): kanyon duvarından belli aralıkla kaya düşer (ADR-0001 eklentisi).
 *   - Evre 0–0,5: kaya yukarıda sallanır (gölgesi yerde uyarır). 0,5–0,7: `ust` satırından `alt` satırına düşer; değeni ezer.
 *     0,7'den sonra yere çarpıp dağılır (zararsız). Kayalar katı değildir; yalnız düşerken tehlikedir.
 *   - Belirlenimci: yalnız `d.t`'ye bağlı.
 *   - `hedef` verilirse çarpmadan sonraki kısa sarsıntıda (evre 0,7–0,95) o hedef etkindir.
 * Bölümde: `kayalar: [{ x, ust, alt, periyot, faz?, hedef? }]` (x sütun; ust/alt satır; periyot sn).
 */
import { eklentiKaydet } from '../atesSuEklenti';
import { ADIM, KAR_G, KAR_Y, type Hazir } from '../atesSuFizik';

export const KAYA_AD = 'dusenKaya';
export const KAYA_BOY = 0.8;

export interface Kaya {
  x: number; ust: number; alt: number; periyot: number; faz?: number;
  /** kaya yere çarpınca (evre 0,7–0,95) sarsıntının kısa süre etkin yaptığı hedef (ör. sarsılan kapak) */
  hedef?: string;
}
export interface KayaBolum { kayalar?: Kaya[] }
/** kaya başına şimdiki üst y'si (null: düşmüyor) */
export interface KayaDurum { y: (number | null)[] }

export const kayalar = (h: Hazir) => (h.bolum as KayaBolum).kayalar ?? [];
export const kayaEvre = (k: Kaya, t: number) => ((((t * ADIM) / k.periyot + (k.faz ?? 0)) % 1) + 1) % 1;
/** t adımında düşen kayanın üst y'si; düşmüyorsa null */
export function kayaY(k: Kaya, t: number): number | null {
  const e = kayaEvre(k, t);
  if (e < 0.5 || e >= 0.7) return null;
  const p = (e - 0.5) / 0.2;
  return k.ust + (k.alt + 1 - KAYA_BOY - k.ust) * p * p;
}

eklentiKaydet<KayaDurum>({
  ad: KAYA_AD,
  etkin: (h) => kayalar(h).length > 0,
  kur: (h, d) => ({ y: kayalar(h).map((k) => kayaY(k, d.t)) }),
  adim: (h, d, _giris, s) => {
    s.y = kayalar(h).map((k) => kayaY(k, d.t + 1));
    kayalar(h).forEach((o, i) => {
      const y = s.y[i];
      if (y === null || d.olum) return;
      for (const kim of ['ates', 'su'] as const) {
        const k = d[kim];
        if (k.olu || d.olum) continue;
        if (k.x < o.x + 0.1 + KAYA_BOY && k.x + KAR_G > o.x + 0.1 && k.y < y + KAYA_BOY && k.y + KAR_Y > y) { k.olu = true; d.olum = { kim, neden: 'diken' }; }
      }
    });
  },
  hedefler: (h, d) => kayalar(h).filter((k) => { const e = kayaEvre(k, d.t); return k.hedef && e >= 0.7 && e < 0.95; }).map((k) => k.hedef!),
});
