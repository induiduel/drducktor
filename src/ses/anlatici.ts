/**
 * EMA sesli anlatıcı: oyun olaylarında hazır klip arşivinden (public/ses/ema, ses/ses_uret.py) rastgele bir varyant çalar.
 * - Arşiv bildirimi ilk kullanımda indirilir (~8 kB); klipler istenince (ortalama ~6 kB, hizmet işçisi önbelleğe alır).
 * - Cihaz tercihi `anlatici` kapalıysa, veri tasarrufu açıksa ya da sekme arka plandaysa susar.
 * - Aynı kimlik `aralik` ms içinde tekrar edilmez; yeni klip çalanı keser (gecikmiş anlatım olmasın).
 */
import { tercihOku } from '../components/masa/ortak';

type Klip = { dosya: string; metin: string; sure: number };
let bildirim: Record<string, Klip[]> | null = null;
let yukleniyor: Promise<void> | null = null;
let calan: HTMLAudioElement | null = null;
const son = new Map<string, number>();
const KOK = `${import.meta.env.BASE_URL || '/'}ses/ema/`;

function tasarruf(): boolean {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !!c?.saveData;
}
async function yukle() {
  if (bildirim) return;
  yukleniyor ||= fetch(`${KOK}manifest.json`).then((r) => r.json()).then((m) => { bildirim = m.klipler; }).catch(() => { yukleniyor = null; });
  await yukleniyor;
}

/** kimlik: senaryolar.json anahtarı (ör. "tabu.tabu", "genel.sira_sende"); aralik: aynı kimliğin en sık tekrarı (ms) */
export async function anlat(kimlik: string, aralik = 2500) {
  try {
    if (!tercihOku().anlatici || tasarruf() || document.visibilityState === 'hidden') return;
    const z = Date.now();
    if (z - (son.get(kimlik) || 0) < aralik) return;
    son.set(kimlik, z);
    await yukle();
    const l = bildirim?.[kimlik];
    if (!l?.length) return;
    const k = l[Math.floor(Math.random() * l.length)];
    calan?.pause();
    const a = new Audio(KOK + encodeURIComponent(k.dosya));
    a.volume = 0.95;
    calan = a;
    await a.play();
  } catch { /* otomatik oynatma engeli ya da ağ: sessiz geç */ }
}
