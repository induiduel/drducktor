/**
 * Gelgit — Diyar IV (Kıyı Mağaraları): bir havzada su yavaşça yükselir ve iner (ADR-0001 eklentisi).
 *   - Su yüzeyi `alt` (en düşük; genelde zeminin altında, havza kuru) ile `ust` (en yüksek) arasında kosinüsle gidip gelir.
 *   - Kor'un ayakları yüzeyin `GELGIT_DALMA` kare altına inerse söner (neden 'su'); hava kabarcığı korur (eklentiKorur).
 *   - Damla'ya dokunmaz: o su zaten. Belirlenimci: yalnız `d.t`'ye bağlı.
 *   - `hedef` verilirse su yarıdan yüksekken o hedef etkindir (düğme gibi): yüksek su kapak açar.
 * Bölümde: `gelgit: [{ x, w, ust, alt, periyot, faz?, hedef? }]` (x/w sütun aralığı; ust/alt yüzeyin y'si, kare; periyot sn; faz 0–1).
 */
import { eklentiKaydet, eklentiKorur } from '../atesSuEklenti';
import { ADIM, KAR_G, KAR_Y, type Hazir } from '../atesSuFizik';

export const GELGIT_AD = 'gelgit';
/** Kor'un ayağı yüzeyin bu kadar altına inince söner */
export const GELGIT_DALMA = 0.3;

export interface Gelgit {
  x: number; w: number; ust: number; alt: number; periyot: number; faz?: number;
  /** su yarıdan yüksekken etkin olan hedef (ör. gelgitin yüzdürdüğü kapak); yoksa yalnız tehlike */
  hedef?: string;
}
export interface GelgitBolum { gelgit?: Gelgit[] }
/** her havzanın şimdiki yüzeyi (çizim ve çözücü özeti; ¼ kareye yuvarlı değil, tam) */
export interface GelgitDurum { yuzey: number[] }

export const gelgitler = (h: Hazir) => (h.bolum as GelgitBolum).gelgit ?? [];
/** t adımında yüzey y'si: faz 0'da en düşük (alt), yarı periyotta en yüksek (ust) */
export function gelgitYuzey(g: Gelgit, t: number): number {
  const a = ((t * ADIM) / g.periyot + (g.faz ?? 0)) * Math.PI * 2;
  return g.alt - (g.alt - g.ust) * (0.5 - 0.5 * Math.cos(a));
}

eklentiKaydet<GelgitDurum>({
  ad: GELGIT_AD,
  etkin: (h) => gelgitler(h).length > 0,
  kur: (h, d) => ({ yuzey: gelgitler(h).map((g) => gelgitYuzey(g, d.t)) }),
  adim: (h, d, _giris, s) => {
    const liste = gelgitler(h);
    s.yuzey = liste.map((g) => gelgitYuzey(g, d.t + 1));
    const k = d.ates;
    if (k.olu || d.olum) return;
    liste.forEach((g, i) => {
      if (d.olum) return;
      const ortak = Math.min(k.x + KAR_G, g.x + g.w) - Math.max(k.x, g.x);
      if (ortak < 0.2 || k.y + KAR_Y <= s.yuzey[i] + GELGIT_DALMA) return;
      if (eklentiKorur(h, d, 'ates', 'su')) return;
      k.olu = true; d.olum = { kim: 'ates', neden: 'su' };
    });
  },
  hedefler: (h, _d, s) => gelgitler(h).filter((g, i) => g.hedef && s.yuzey[i] < (g.ust + g.alt) / 2).map((g) => g.hedef!),
});
