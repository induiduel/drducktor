/** Küçük yönlendirici (bağımlılık yok): history API + popstate. Yollar: `/`, `/oyun/:tur`, `/kategori/:id`. */
import { useSyncExternalStore } from 'react';

/** Site alt yolu (GitHub Pages: /drducktor/) — uygulama içi yollar her zaman `/` ile başlar */
export const TABAN = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
/** Uygulama yolu → gerçek adres */
export const adr = (yol: string) => TABAN + yol;
const soy = (p: string) => (TABAN && p.startsWith(TABAN) ? p.slice(TABAN.length) || '/' : p);

const aboneler = new Set<() => void>();
const bildir = () => aboneler.forEach((f) => f());
if (typeof window !== 'undefined') window.addEventListener('popstate', bildir);

export function git(yol: string, degistir = false) {
  if (yol === soy(location.pathname) + location.search) return;
  history[degistir ? 'replaceState' : 'pushState'](null, '', adr(yol));
  bildir();
  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
}

export function geri(yedek = '/') {
  if (history.state !== null || history.length > 1) { const once = location.pathname; history.back(); setTimeout(() => { if (location.pathname === once) git(yedek, true); }, 120); }
  else git(yedek, true);
}

const oku = () => soy(location.pathname);
export function useYol(): string { return useSyncExternalStore((f) => { aboneler.add(f); return () => { aboneler.delete(f); }; }, oku, oku); }

/** Bağlantı tıklamasını yönlendiriciye verir (yeni sekme / orta tık tarayıcıda kalır) */
export function bagTikla(e: React.MouseEvent<HTMLAnchorElement>) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  git(soy(e.currentTarget.getAttribute('href') || '/'));
}
