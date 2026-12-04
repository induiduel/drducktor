/** Soru oyunlarının ortak yardımcıları (Bilgi Yarışması, Harita Savaşı): soru seçimi, sayısal yakınlık sıralaması, bot cevabı. */
import type { Rng } from '../tipler';
import { COKTAN, SAYISAL, type Kategori } from './sorular';

/** Kullanılmamış, istenen kategorideki rastgele soru numarası; hepsi kullanıldıysa yeniden başlar */
export function soruSec(tip: 'c' | 'n', rng: Rng, kullanilan: number[], kategoriler?: Kategori[], zorluklar?: number[]): number {
  const banka: readonly { k: Kategori; z: number }[] = tip === 'c' ? COKTAN : SAYISAL;
  const uygun = (kullanVar: boolean, zorlukla: boolean) => banka.map((s, i) => [s, i] as const)
    .filter(([s, i]) => (!kategoriler?.length || kategoriler.includes(s.k)) && (!zorlukla || !zorluklar?.length || zorluklar.includes(s.z))
      && (!kullanVar || !kullanilan.includes(tip === 'c' ? i : -1 - i)))
    .map(([, i]) => i);
  // Önce: kullanılmamış + istenen zorluk; yoksa zorluğu gevşet; o da yoksa kullanılmışlar da olur
  let l = uygun(true, true);
  if (!l.length) l = uygun(true, false);
  if (!l.length) l = uygun(false, true);
  if (!l.length) l = uygun(false, false);
  if (!l.length) l = banka.map((_, i) => i);
  return l[Math.floor(rng() * l.length)];
}
/** Kullanılan listesine yazım: çoktan seçmeli i, sayısal −1−i */
export const kullanimNo = (tip: 'c' | 'n', i: number) => (tip === 'c' ? i : -1 - i);

/** Sayısal cevapları yakınlığa göre sırala (eşit uzaklıkta önce cevaplayan önde) */
export function yakinlikSirasi(dogru: number, cevaplar: { o: string; n: number; z: number }[]) {
  return [...cevaplar].sort((a, b) => Math.abs(a.n - dogru) - Math.abs(b.n - dogru) || a.z - b.z);
}

/** Bot doğruluk oranı (çoktan seçmeli) ve sayısal tahmin gürültüsü */
const ORAN = { kolay: 0.45, orta: 0.65, zor: 0.85 } as const;
const GURULTU = { kolay: 0.35, orta: 0.18, zor: 0.07 } as const;
export type BotGuc = keyof typeof ORAN;
export function botCoktan(dogru: number, z: 1 | 2 | 3, guc: BotGuc, rng: Rng): number {
  const oran = ORAN[guc] - (z - 1) * 0.12;
  if (rng() < oran) return dogru;
  const yanlis = [0, 1, 2, 3].filter((x) => x !== dogru);
  return yanlis[Math.floor(rng() * yanlis.length)];
}
export function botSayi(dogru: number, guc: BotGuc, rng: Rng): number {
  const g = GURULTU[guc];
  const v = dogru * (1 + (rng() * 2 - 1) * g);
  return Number.isInteger(dogru) ? Math.round(v) : Math.round(v * 10) / 10;
}
