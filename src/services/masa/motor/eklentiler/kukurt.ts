/**
 * Patlayan kükürt kabarcığı — Diyar V (Kükürt Gölleri): yerden belli aralıkla patlayan kabarcık (ADR-0001 eklentisi).
 *   - Kabarcık periyodun başında patlar: üstündeki karakteri (ikisini de) `guc` hızıyla havaya fırlatır. Arada şişer, zararsızdır.
 *   - Patlama anını beklemek ya da kaçırmak bulmacanın kendisidir. Belirlenimci: yalnız `d.t`'ye bağlı.
 * Bölümde: `kukurt: [{ x, y, periyot, faz?, guc? }]` (x,y kabarcığın karesi; periyot sn; faz 0–1; guc vars. 17).
 */
import { eklentiKaydet } from '../atesSuEklenti';
import { ADIM, KAR_G, KAR_Y, type Hazir } from '../atesSuFizik';

export const KUKURT_AD = 'kukurt';
/** patlama süresi (periyodun kesri): bu aralıkta üstüne gelen fırlar */
export const KUKURT_PATLAMA = 0.1;

export interface Kukurt { x: number; y: number; periyot: number; faz?: number; guc?: number }
export interface KukurtBolum { kukurt?: Kukurt[] }
/** kabarcık başına evre 0–1 (0 patlama anı) */
export interface KukurtDurum { evre: number[] }

export const kukurtler = (h: Hazir) => (h.bolum as KukurtBolum).kukurt ?? [];
export const kukurtEvre = (k: Kukurt, t: number) => ((((t * ADIM) / k.periyot + (k.faz ?? 0)) % 1) + 1) % 1;

eklentiKaydet<KukurtDurum>({
  ad: KUKURT_AD,
  etkin: (h) => kukurtler(h).length > 0,
  kur: (h, d) => ({ evre: kukurtler(h).map((k) => kukurtEvre(k, d.t)) }),
  adim: (h, d, _giris, s) => {
    s.evre = kukurtler(h).map((k) => kukurtEvre(k, d.t + 1));
    kukurtler(h).forEach((o, i) => {
      if (s.evre[i] >= KUKURT_PATLAMA) return;
      for (const k of [d.ates, d.su]) {
        const ox = k.x + KAR_G / 2, ay = k.y + KAR_Y;
        if (!k.olu && ox >= o.x - 0.1 && ox <= o.x + 1.1 && ay >= o.y - 0.6 && ay <= o.y + 1.05 && k.vy > -(o.guc ?? 17) * 0.5) k.vy = -(o.guc ?? 17);
      }
    });
  },
});
