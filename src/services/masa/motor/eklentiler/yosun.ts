/**
 * Dolaşan yosun — Diyar IV (Deniz Yosunu Ormanı): yosun tarlası ayağa dolanır (ADR-0001 eklentisi).
 *   - Yosunun içinde yatay hız yarıya iner ve zıplama kısalır (`YOSUN_ZIPLA`): uzun atlayışlar yosunsuz yerden yapılmalı.
 *   - Kor'un ateş topu yosun kümesini yakar: yanan küme `YOSUN_BEKLE` adım sonra yeniden büyür.
 * Bölümde: `yosunlar: [{ x, y, w, h }]` (kare alanı).
 */
import { eklentiKaydet } from '../atesSuEklenti';
import { ADIM, KAR_G, KAR_Y, karakterKaydir, ZIPLA, type Hazir } from '../atesSuFizik';

export const YOSUN_AD = 'yosun';
/** yosunda zıplama hızının üst sınırı (oran) ve yanan kümenin yeniden büyümesi (adım) */
export const YOSUN_ZIPLA = 0.7, YOSUN_BEKLE = 360;

export interface Yosun { x: number; y: number; w: number; h: number }
export interface YosunBolum { yosunlar?: Yosun[] }
/** küme başına yeniden büyümeye kalan adım (0 = sağlam) */
export interface YosunDurum { yanik: number[] }

export const yosunlar = (h: Hazir) => (h.bolum as YosunBolum).yosunlar ?? [];
const icinde = (px: number, py: number, a: Yosun) => px >= a.x && px <= a.x + a.w && py >= a.y && py <= a.y + a.h;

eklentiKaydet<YosunDurum>({
  ad: YOSUN_AD,
  etkin: (h) => yosunlar(h).length > 0,
  kur: (h) => ({ yanik: yosunlar(h).map(() => 0) }),
  adim: (h, d, _giris, s) => {
    const l = yosunlar(h);
    s.yanik = s.yanik.map((b) => Math.max(0, b - 1));
    for (const t of d.toplar) if (t.kim === 'ates') l.forEach((y, i) => { if (!s.yanik[i] && icinde(t.x, t.y, y)) s.yanik[i] = YOSUN_BEKLE; });
    for (const k of [d.ates, d.su]) {
      if (k.olu) continue;
      const i = l.findIndex((y, n) => !s.yanik[n] && icinde(k.x + KAR_G / 2, k.y + KAR_Y - 0.05, y));
      if (i < 0) continue;
      karakterKaydir(h, d, k, -k.vx * ADIM * 0.5); // bu adımdaki yatay yolun yarısını geri al
      if (k.vy < -ZIPLA * YOSUN_ZIPLA) k.vy = -ZIPLA * YOSUN_ZIPLA;
    }
  },
});
