/**
 * Donan akıntı — Diyar IV (Buz Kuyusu): kuyunun suyu soğukla donar, sonra yeniden çözülür (ADR-0001 eklentisi).
 *   - `x`…`x+w` sütunlarındaki su, periyodun ilk yarısında buzdur: Kor üstünden geçebilir (su onu söndürmez).
 *   - Buz çözülürken üstünde kalan Kor söner. Damla'ya etkisi yok. Yalnız `d.t`'ye bağlı (belirlenimci).
 * Bölümde: `buzlar: [{ x, w, periyot, faz? }]` (periyot sn; faz 0–1).
 */
import { eklentiKaydet } from '../atesSuEklenti';
import { ADIM, KAR_G, type Hazir } from '../atesSuFizik';

export const BUZ_AD = 'donanAkinti';
/** çözülmeden önce çatırdama uyarısı (periyot oranı; çizim) */
export const BUZ_UYARI = 0.1;

export interface Buz { x: number; w: number; periyot: number; faz?: number }
export interface BuzBolum { buzlar?: Buz[] }
/** buz başına donuk mu */
export interface BuzDurum { donuk: boolean[] }

export const buzlar = (h: Hazir) => (h.bolum as BuzBolum).buzlar ?? [];
/** t adımında periyot içindeki yer 0–1 (0–0,5 donuk) */
export const buzEvre = (b: Buz, t: number) => ((((t * ADIM) / b.periyot + (b.faz ?? 0)) % 1) + 1) % 1;

eklentiKaydet<BuzDurum>({
  ad: BUZ_AD,
  etkin: (h) => buzlar(h).length > 0,
  kur: (h, d) => ({ donuk: buzlar(h).map((b) => buzEvre(b, d.t) < 0.5) }),
  adim: (h, d, _giris, s) => { s.donuk = buzlar(h).map((b) => buzEvre(b, d.t + 1) < 0.5); },
  koru: (h, d, kim, neden, s) => {
    if (kim !== 'ates' || neden !== 'su') return false;
    const ox = d.ates.x + KAR_G / 2;
    return buzlar(h).some((b, i) => s.donuk[i] && ox >= b.x && ox <= b.x + b.w);
  },
});
