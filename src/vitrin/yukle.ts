/** "Uygulamayı yükle": Chrome/Edge/Android `beforeinstallprompt`; iOS Safari'de yönerge gösterilir. */
import { useSyncExternalStore } from 'react';

let istem: any = null;
const aboneler = new Set<() => void>();
const bildir = () => aboneler.forEach((f) => f());
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); istem = e; bildir(); });
  window.addEventListener('appinstalled', () => { istem = null; bildir(); });
}
const kurulu = () => typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone === true);
export const iosMu = () => typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

type Durum = 'yok' | 'hazir' | 'ios' | 'kurulu';
const oku = (): Durum => (kurulu() ? 'kurulu' : istem ? 'hazir' : iosMu() ? 'ios' : 'yok');
export function useYukle(): Durum { return useSyncExternalStore((f) => { aboneler.add(f); return () => { aboneler.delete(f); }; }, oku, oku); }
export async function yukle() { if (!istem) return; istem.prompt(); try { await istem.userChoice; } finally { istem = null; bildir(); } }
