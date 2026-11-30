/** Küçük yönlendirici (bağımlılık yok): history API + popstate. Yollar: `/`, `/oyun/:tur`, `/kategori/:id`. */
import { useSyncExternalStore } from 'react';

const aboneler = new Set<() => void>();
const bildir = () => aboneler.forEach((f) => f());
if (typeof window !== 'undefined') window.addEventListener('popstate', bildir);

export function git(yol: string, degistir = false) {
  if (yol === location.pathname + location.search) return;
  history[degistir ? 'replaceState' : 'pushState'](null, '', yol);
  bildir();
  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
}

export function geri(yedek = '/') {
  if (history.state !== null || history.length > 1) { const once = location.pathname; history.back(); setTimeout(() => { if (location.pathname === once) git(yedek, true); }, 120); }
  else git(yedek, true);
}

const oku = () => location.pathname;
export function useYol(): string { return useSyncExternalStore((f) => { aboneler.add(f); return () => { aboneler.delete(f); }; }, oku, oku); }

/** Bağlantı tıklamasını yönlendiriciye verir (yeni sekme / orta tık tarayıcıda kalır) */
export function bagTikla(e: React.MouseEvent<HTMLAnchorElement>) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  git(e.currentTarget.getAttribute('href') || '/');
}
