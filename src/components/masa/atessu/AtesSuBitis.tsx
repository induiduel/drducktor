/**
 * Ateş ve Su — bölüm sonu ekranı. Bölüm geçilince oyunun üstünde açılır: elmas ve süre sayarak artar,
 * en iyi sonuç ve yonca gösterilir; Sonraki (sunucunun açtığı sıradaki bölüm) / Tekrar / Harita.
 * Yalnız istemci katmanıdır; Tekrar `sec`/`yan` hamlesiyle aynı bölümü yeniden açar.
 */
import { useEffect, useRef, useState } from 'react';
import { Clover, Gem, Map as HaritaSimge, Play, RotateCcw, Timer } from 'lucide-react';
import { bolumBilgi } from '../../../services/masa/motor/atesSuBolumler';

export interface BitisBilgi { bolum: string; elmas: number; toplam: number; sure: number; yonca: boolean; enIyi?: { elmas: number; sure: number } }

/** 0'dan hedefe yumuşak sayım (hareket azaltılmışsa doğrudan hedef) */
function useSay(hedef: number, gecikme: number, sure = 700) {
  const [d, setD] = useState(0);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setD(hedef); return; }
    let raf = 0; const bas = performance.now() + gecikme;
    const tur = (t: number) => {
      const k = Math.max(0, Math.min(1, (t - bas) / sure));
      setD(hedef * (1 - (1 - k) ** 3));
      if (k < 1) raf = requestAnimationFrame(tur);
    };
    raf = requestAnimationFrame(tur);
    return () => cancelAnimationFrame(raf);
  }, [hedef, gecikme, sure]);
  return d;
}

export default function AtesSuBitis({ b, kurucu, onSonraki, onTekrar, onHarita }: { b: BitisBilgi; kurucu: boolean; onSonraki: () => void; onTekrar: () => void; onHarita: () => void }) {
  const elmas = useSay(b.elmas, 250);
  const sure = useSay(b.sure, 650);
  const ilk = useRef<HTMLButtonElement>(null);
  const tam = b.toplam > 0 && b.elmas === b.toplam;
  const rekor = !b.enIyi || b.elmas > b.enIyi.elmas || (b.elmas === b.enIyi.elmas && b.sure <= b.enIyi.sure);
  useEffect(() => { ilk.current?.focus(); }, []);
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); onHarita(); } };
    addEventListener('keydown', f, true); return () => removeEventListener('keydown', f, true);
  }, [onHarita]);
  return (
    <div className="asb" role="dialog" aria-modal="true" aria-label="Bölüm tamamlandı">
      <div className="asb-kart">
        <p className="asb-ust">Bölüm tamam</p>
        <h2>{bolumBilgi(b.bolum)?.ad || ''}</h2>
        <div className="asb-satirlar">
          <div className={`asb-deger${tam ? ' is-tam' : ''}`}><Gem size={22} aria-hidden="true" /><b>{Math.round(elmas)}<small>/{b.toplam}</small></b><span>elmas</span></div>
          <div className="asb-deger"><Timer size={22} aria-hidden="true" /><b>{sure.toFixed(1)}<small> sn</small></b><span>süre</span></div>
          {b.yonca && <div className="asb-deger is-yonca"><Clover size={22} aria-hidden="true" /><b>✓</b><span>yonca</span></div>}
        </div>
        {rekor ? <p className="asb-rekor">Yeni en iyi!</p> : b.enIyi && <p className="asb-not">En iyi: {b.enIyi.elmas} elmas · {b.enIyi.sure.toFixed(1)} sn</p>}
        <nav className="asb-dugmeler">
          <button ref={ilk} type="button" className="asm-dugme is-birincil" onClick={onSonraki}><Play size={18} aria-hidden="true" /> Sonraki</button>
          {kurucu && <button type="button" className="asm-dugme" onClick={onTekrar}><RotateCcw size={18} aria-hidden="true" /> Tekrar</button>}
          <button type="button" className="asm-dugme" onClick={onHarita}><HaritaSimge size={18} aria-hidden="true" /> Harita</button>
        </nav>
      </div>
    </div>
  );
}
