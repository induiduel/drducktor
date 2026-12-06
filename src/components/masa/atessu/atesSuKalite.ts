/**
 * Ateş ve Su görüntü kalitesi kademesi (cihazda saklanır, menü → Ayarlar → Görüntü kalitesi).
 *   gorsel     : en keskin (dpr ≤ 3, ≤ 1920×1080 piksel), tam ışıltı (shadowBlur), tüm sıvı/çevre süsleri, 300 parçacık
 *   dengeli    : keskin (dpr ≤ 2, ≤ 1600×1000 piksel) ve tüm süsler; ışıltı yarıçapı yarıya iner (shadowBlur'un
 *                maliyeti yarıçapla büyür), parçacık 200, canavar yenileme 20 Hz
 *   performans : dpr ≤ 1,25 (≤ 1100×700 piksel), ışıltı kapalı, derin sıvı süsleri ve ateşböceklerinin 2/3'ü yok, 120 parçacık
 * Varsayılan "gorsel"dir: en keskin ve en parlak görüntü. Sabit arka plan katmanı piksel hizalı 1:1 kopyalandığı ve
 * ışık hüzmeleri gradyan yerine dilimlerle çizildiği için bu kademe de 60 fps'e rahat sığar; kademeler yalnız çok
 * yavaş cihazlar içindir.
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

/** karanlik: WebGL mağara karanlığı katmanının çözünürlüğü (yumuşak geçişli; yarımda fark edilmez).
 *  dprUst/dprAlt: tuval piksel yoğunluğu sınırları (uyarlanır çözünürlük dprAlt'ın altına inemez: eskiden 0,75'e kadar
 *  inip görüntüyü bulanıklaştırıyordu); piksel: toplam piksel tavanı (çizim maliyeti neredeyse yalnız piksel sayısıyla büyür) */
export const kalite = { kademe: 'gorsel' as Kademe, dprUst: 2, dprAlt: 1, piksel: 1920 * 1080, golge: 1, efekt: 300, canavarHz: 30, karanlik: 1 };

export function kaliteAyarla(k: Kademe, sakla = true) {
  kalite.kademe = k;
  Object.assign(kalite, k === 'gorsel' ? { dprUst: 3, dprAlt: 1, piksel: 1920 * 1080, golge: 1, efekt: 300, canavarHz: 30, karanlik: 1 }
    : k === 'dengeli' ? { dprUst: 2, dprAlt: 1, piksel: 1600 * 1000, golge: 0.5, efekt: 200, canavarHz: 20, karanlik: 0.5 }
      : { dprUst: 1.25, dprAlt: 0.75, piksel: 1100 * 700, golge: 0, efekt: 120, canavarHz: 15, karanlik: 0.5 });
  siviKalite.dusuk = k === 'performans';
  cevreKalite.dusuk = k === 'performans';
  if (sakla) try { localStorage.setItem(ANAHTAR, k); } catch { /* gizli pencere: yalnız bu oturum */ }
}

function ilkKademe(): Kademe {
  try { const v = localStorage.getItem(ANAHTAR); if (v && (KADEMELER as string[]).includes(v)) return v as Kademe; } catch { /* yok */ }
  return 'gorsel'; // varsayılan tam kalite; yavaş cihazda menüden Dengeli/Performans
}
kaliteAyarla(ilkKademe(), false);

/** shadowBlur her atamada kademe çarpanıyla ölçeklenir (0: kapalı). Bağlam başına bir kez kurulur; tüm çiziciler için tek yer. */
const ozgun = typeof CanvasRenderingContext2D !== 'undefined' ? Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'shadowBlur') : undefined;
export function golgeOlcekle(x: CanvasRenderingContext2D) {
  if (!ozgun?.set || !ozgun.get) return;
  const al = ozgun.get, koy = ozgun.set;
  Object.defineProperty(x, 'shadowBlur', { get() { return al.call(this); }, set(v: number) { koy.call(this, v * kalite.golge); }, configurable: true });
}
