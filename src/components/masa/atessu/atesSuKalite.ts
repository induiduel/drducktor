/**
 * Ateş ve Su görüntü kalitesi kademesi (cihazda saklanır, menü → Ayarlar → Görüntü kalitesi).
 *   gorsel     : en keskin (dpr ≤ 3, ≤ 1920×1080 piksel), tam ışıltı (shadowBlur), tüm sıvı/çevre süsleri, 300 parçacık
 *   dengeli    : keskin (dpr ≤ 2, ≤ 1600×1000 piksel, ekran pikselinin altına inmez) ve tüm süsler; ışıltı yarıçapı yarıya iner (shadowBlur'un maliyeti yarıçapla büyür),
 *                parçacık 200, karanlık katman yarım çözünürlükte — dokunmatik cihazların varsayılanı
 *   performans : dpr ≤ 1,25 (≤ 1100×700 piksel), ışıltı kapalı, derin sıvı süsleri ve ateşböceklerinin 2/3'ü yok, 120 parçacık
 * Hangi kademede olursa olsun uyarlanır çözünürlük (atesSuCozunurluk) kare yetişmezse çözünürlüğü kendisi düşürür.
 */
import { cevreKalite } from './atesSuCevre';
import { siviKalite } from './atesSuSivi';

export type Kademe = 'gorsel' | 'dengeli' | 'performans';
export const KADEMELER: Kademe[] = ['gorsel', 'dengeli', 'performans'];
export const KADEME_AD: Record<Kademe, string> = { gorsel: 'Görsel', dengeli: 'Dengeli', performans: 'Performans' };
export const KADEME_ACIKLAMA: Record<Kademe, string> = {
  gorsel: 'En keskin ve en parlak görüntü',
  dengeli: 'Keskin görüntü, hafif ışıltı',
  performans: 'Eski ya da yavaş cihazlar için',
};

const DOKUNMATIK = typeof window !== 'undefined' && (navigator.maxTouchPoints > 0 || 'ontouchstart' in window);
const ANAHTAR = 'atessu-kalite';

/** dprUst/dprAlt: tuval piksel yoğunluğu sınırları (uyarlanır çözünürlük dprAlt'ın altına inemez: eskiden 0,75'e kadar
 *  inip görüntüyü bulanıklaştırıyordu); piksel: toplam piksel tavanı (çizim maliyeti neredeyse yalnız piksel sayısıyla büyür) */
export const kalite = { kademe: 'gorsel' as Kademe, dprUst: 2, dprAlt: 1, piksel: 1920 * 1080, golge: 1, efekt: 300, karanlik: 1, canavarHz: 30 };

export function kaliteAyarla(k: Kademe, sakla = true) {
  kalite.kademe = k;
  Object.assign(kalite, k === 'gorsel' ? { dprUst: 3, dprAlt: 1, piksel: 1920 * 1080, golge: 1, efekt: 300, karanlik: 1, canavarHz: 30 }
    : k === 'dengeli' ? { dprUst: 2, dprAlt: 1, piksel: 1600 * 1000, golge: 0.5, efekt: 200, karanlik: 0.5, canavarHz: 20 }
      : { dprUst: 1.25, dprAlt: 0.75, piksel: 1100 * 700, golge: 0, efekt: 120, karanlik: 0.5, canavarHz: 15 });
  siviKalite.dusuk = k === 'performans';
  cevreKalite.dusuk = k === 'performans';
  if (sakla) try { localStorage.setItem(ANAHTAR, k); } catch { /* gizli pencere: yalnız bu oturum */ }
}

function ilkKademe(): Kademe {
  try { const v = localStorage.getItem(ANAHTAR); if (v && (KADEMELER as string[]).includes(v)) return v as Kademe; } catch { /* yok */ }
  return DOKUNMATIK ? 'dengeli' : 'gorsel';
}
kaliteAyarla(ilkKademe(), false);

/** shadowBlur her atamada kademe çarpanıyla ölçeklenir (0: kapalı). Bağlam başına bir kez kurulur; tüm çiziciler için tek yer. */
const ozgun = typeof CanvasRenderingContext2D !== 'undefined' ? Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'shadowBlur') : undefined;
export function golgeOlcekle(x: CanvasRenderingContext2D) {
  if (!ozgun?.set || !ozgun.get) return;
  const al = ozgun.get, koy = ozgun.set;
  Object.defineProperty(x, 'shadowBlur', { get() { return al.call(this); }, set(v: number) { koy.call(this, v * kalite.golge); }, configurable: true });
}
