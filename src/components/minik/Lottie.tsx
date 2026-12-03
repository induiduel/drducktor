/**
 * Tembel Lottie oynatıcı: `<Lottie src="/lottie/dogru.json" />`. lottie-web'in hafif (svg) yapısı yalnız ilk kullanımda yüklenir.
 * Hareket azaltma (prefers-reduced-motion) ya da veri tasarrufu açıksa animasyon oynamaz, yerine `yedek` çizilir.
 */
import React, { useEffect, useRef, useState } from 'react';

type Oynatici = { destroy(): void };
type LottieModul = { loadAnimation(o: { container: Element; renderer: 'svg'; loop: boolean; autoplay: boolean; animationData: unknown }): Oynatici };

const TABAN = (import.meta.env?.BASE_URL || '/').replace(/\/$/, '');
let modul: Promise<LottieModul> | null = null;
const veri = new Map<string, Promise<unknown>>();

export const hareketAz = () => {
  try {
    const sd = !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    return sd || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch { return false; }
};

export default function Lottie({ src, dongu = false, yedek, className, etiket }: { src: string; dongu?: boolean; yedek?: React.ReactNode; className?: string; etiket?: string }) {
  const kap = useRef<HTMLDivElement>(null);
  const [kapali] = useState(hareketAz);
  const [hata, setHata] = useState(false);
  useEffect(() => {
    if (kapali || !kap.current) return;
    let canli = true; let o: Oynatici | null = null;
    modul ||= import('lottie-web/build/player/lottie_light').then((m) => (m.default || m) as unknown as LottieModul);
    const yol = src.startsWith('/') ? TABAN + src : src;
    if (!veri.has(yol)) veri.set(yol, fetch(yol).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }));
    Promise.all([modul, veri.get(yol)!]).then(([m, d]) => {
      if (!canli || !kap.current) return;
      o = m.loadAnimation({ container: kap.current, renderer: 'svg', loop: dongu, autoplay: true, animationData: JSON.parse(JSON.stringify(d)) });
    }).catch(() => { veri.delete(yol); if (canli) setHata(true); });
    return () => { canli = false; o?.destroy(); };
  }, [src, dongu, kapali]);
  if (kapali || hata) return <div className={className} role={etiket ? 'img' : undefined} aria-label={etiket}>{yedek}</div>;
  return <div ref={kap} className={className} role={etiket ? 'img' : undefined} aria-label={etiket} aria-hidden={etiket ? undefined : true} />;
}
