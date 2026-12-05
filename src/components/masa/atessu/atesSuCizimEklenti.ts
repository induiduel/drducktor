/**
 * Ateş ve Su — çizim eklentileri: fizik eklentisinin (atesSuEklenti) görünümü kendi dosyasında yazılır.
 * `ciz` dünya biriminde (1 = bir kare) çağrılır; kamera dönüşümü hazırdır. Katman: 'arka' (karakterlerden önce) · 'on' (sonra).
 */
import type { Dunya, Hazir } from '../../../services/masa/motor/atesSuFizik';

export interface CizimEklenti {
  ad: string;
  katman: 'arka' | 'on';
  ciz: (x: CanvasRenderingContext2D, h: Hazir, d: Dunya, renk: (jeton: string) => string, zaman: number, durum: unknown) => void;
  /** karanlık bölümde karanlığa oyulan ışıklar (dünya birimi; ör. fener balığı) */
  isiklar?: (h: Hazir, d: Dunya, durum: unknown) => { x: number; y: number; r: number }[];
}
const kayit: CizimEklenti[] = [];
export function cizimKaydet(e: CizimEklenti) {
  const i = kayit.findIndex((x) => x.ad === e.ad);
  if (i >= 0) kayit[i] = e; else kayit.push(e);
}
export function cizimEklentileri(x: CanvasRenderingContext2D, katman: CizimEklenti['katman'], h: Hazir, d: Dunya, renk: (j: string) => string, zaman: number) {
  for (const e of kayit) {
    if (e.katman !== katman) continue;
    x.save(); e.ciz(x, h, d, renk, zaman, d.ek?.[e.ad]); x.restore();
  }
}
/** karanlık çizimi çağırır: eklentilerin ışıkları */
export const eklentiIsiklari = (h: Hazir, d: Dunya) => kayit.flatMap((e) => (e.isiklar ? e.isiklar(h, d, d.ek?.[e.ad]) : []));
