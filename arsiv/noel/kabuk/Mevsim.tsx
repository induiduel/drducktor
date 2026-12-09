/**
 * Mevsim katmanı (Yılbaşı): üstte ince ışık dizisi, açılışta 4 sn kar (azaltılmış harekette yok), günde bir karşılama.
 * Yalnız --a-* jetonları; tuval Page 3 · Yılbaşı › YGorunum / TYLobi.
 */
import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { adr, bagTikla } from '../vitrin/yol';
import { mevsimUygula, selamSirasi, useMevsim } from '../temalar/mevsim';
import { Findik, Leblebi } from '../components/masa/yilbasi/Karakterler';
import '../styles/arayuz/mevsim.css';

const KAR_MS = 4000;
const azHareket = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function Mevsim() {
  const [m, , donem] = useMevsim();
  const etkin = m.acik && donem;
  const [kar, setKar] = useState(false);
  const [selam, setSelam] = useState(false);

  useEffect(() => { mevsimUygula(m); }, [m]);
  useEffect(() => {
    if (!etkin || !m.kar || azHareket()) return;
    setKar(true);
    const z = setTimeout(() => setKar(false), KAR_MS);
    return () => clearTimeout(z);
  }, [etkin, m.kar]);
  useEffect(() => { if (etkin && m.selam && selamSirasi()) setSelam(true); }, [etkin, m.selam]);

  if (!etkin) return null;
  return (
    <>
      <svg className="ms-isik" viewBox="0 0 400 18" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 4 Q25 14 50 4 T100 4 T150 4 T200 4 T250 4 T300 4 T350 4 T400 4" fill="none" stroke="var(--a-cizgi-2)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={12.5 + i * 25} cy={i % 2 ? 6 : 10} r="3" className={`ms-ampul is-${i % 3}`} />)}
      </svg>
      {kar && (
        <div className="ms-kar" aria-hidden="true">
          {Array.from({ length: 28 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 7) * 0.35}s`, animationDuration: `${2.6 + (i % 5) * 0.3}s` }} />)}
        </div>
      )}
      {selam && (
        <div className="ms-selam" role="status">
          <span className="ms-selam-ikili" aria-hidden="true"><Findik boy={40} /><Leblebi boy={34} /></span>
          <span><b>İyi yıllar!</b> Yılbaşı oyunları açıldı: Ağaç Süsleme ve Hediye Avı.</span>
          <a className="a-dugme is-ince" href={adr('/oyun/agac')} onClick={(e) => { setSelam(false); bagTikla(e); }}>Oyunlara bak</a>
          <button type="button" className="ms-kapat" onClick={() => setSelam(false)} aria-label="Kapat"><X size={18} /></button>
        </div>
      )}
    </>
  );
}
