/**
 * Ateş ve Su — ses ve müzik kancaları. Efektler ortak sentez sesini (`sesCal`) oyunun kendi ayarıyla süzer;
 * müzik parçaları `MUZIK` eşlemesinden çalınır. Eşlemede dosya yoksa kanca sessizdir (istek de atılmaz).
 * Ayarlar cihazda saklanır (`atessu-ses`): efekt açık/kapalı, müzik açık/kapalı.
 */
import { sesCal, titret } from '../ortak';

type Efekt = Parameters<typeof sesCal>[0];
export type MuzikParca = 'menu' | 'harita' | 'oyun' | 'patron';

/** Müzik dosyaları (public/ altında yol). Dosya eklenince buraya yazılır; boşken müzik kancası sessizdir. */
const MUZIK: Partial<Record<MuzikParca, string>> = {};

const ANAHTAR = 'atessu-ses';
export const sesAyar: { efekt: boolean; muzik: boolean } = (() => {
  try { return { efekt: true, muzik: true, ...JSON.parse(localStorage.getItem(ANAHTAR) || '{}') }; } catch { return { efekt: true, muzik: true }; }
})();
export function sesAyarla(yeni: Partial<typeof sesAyar>) {
  Object.assign(sesAyar, yeni);
  try { localStorage.setItem(ANAHTAR, JSON.stringify(sesAyar)); } catch { /* yok */ }
  if (!sesAyar.muzik) muzikDur(); else if (istenen) muzikCal(istenen);
}
export const muzikVar = () => Object.keys(MUZIK).length > 0;

export function efekt(ad: Efekt) { if (sesAyar.efekt) sesCal(ad); }
export { titret };

let calan: HTMLAudioElement | null = null, calanParca: MuzikParca | null = null, istenen: MuzikParca | null = null;
/** Müzik parçasını başlatır (aynı parça çalıyorsa dokunmaz); dosya yoksa ya da müzik kapalıysa sessiz */
export function muzikCal(parca: MuzikParca) {
  istenen = parca;
  const yol = MUZIK[parca];
  if (!sesAyar.muzik || !yol) { muzikDur(); return; }
  if (calanParca === parca && calan) return;
  muzikDur();
  try {
    calan = new Audio(yol); calan.loop = true; calan.volume = 0.35; calanParca = parca;
    void calan.play().catch(() => undefined); // ilk dokunuştan önce tarayıcı izin vermez: sessiz geç
  } catch { calan = null; calanParca = null; }
}
export function muzikDur() {
  if (calan) { calan.pause(); calan = null; }
  calanParca = null;
}

/** Sekme gizlenince (başka sekme, telefon kilidi, uygulama değişimi) müzik duraklar; geri gelince kaldığı yerden sürer (H3). */
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!calan) return;
    if (document.hidden) calan.pause();
    else if (sesAyar.muzik && istenen === calanParca) void calan.play().catch(() => undefined);
  });
}
