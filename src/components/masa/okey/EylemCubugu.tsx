/** Eylem çubuğu: hamleler önde (büyük), sık araçlar simge düğmesi, gerisi "Araçlar" panelinde gruplu.
 *  Yalnız geçerli düğmeler etkin; sıra bende değilken "Sıra: <ad>" yazar. */
import React, { useEffect, useRef, useState } from 'react';
import { Ellipsis } from 'lucide-react';

export interface Eylem { ad: string; etiket: string; ikon: React.ReactNode; etkin: boolean; birincil?: boolean; asistan?: boolean; ipucu?: string; calis(): void }

/** Hep görünen sık araçlar (simge + kısa yazı) */
const SIK = ['sirala', 'ipucu', 'geri'];
/** Araçlar panelindeki gruplar */
const GRUP: { baslik: string; adlar: string[] }[] = [
  { baslik: 'Yardım', adlar: ['oto', 'plan'] },
  { baslik: 'Düzen', adlar: ['duzenle', 'masadiz', 'yenidiz'] },
];
const PANEL = new Set(GRUP.flatMap((g) => g.adlar));

function Dugme({ e, sinif = '' }: { e: Eylem; sinif?: string }) {
  return (
    <button type="button" className={`om-dugme${sinif}${e.birincil && e.etkin ? ' om-dugme--birincil' : ''}${e.asistan ? ' om-dugme--asistan' : ''}`} disabled={!e.etkin} onClick={e.calis} title={e.ipucu || e.etiket} aria-label={e.etiket} data-om-eylem={e.ad}>
      {e.ikon}<span className="om-dugme-yazi">{e.etiket}</span>
    </button>
  );
}

export default function EylemCubugu({ eylemler, durum, kisa, children }: { eylemler: Eylem[]; durum: string; kisa: boolean; children?: React.ReactNode }) {
  const [acik, setAcik] = useState(false);
  const kok = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!acik) return;
    const tik = (ev: PointerEvent) => { if (!kok.current?.contains(ev.target as Node)) setAcik(false); };
    const tus = (ev: KeyboardEvent) => { if (ev.key === 'Escape') setAcik(false); };
    document.addEventListener('pointerdown', tik); document.addEventListener('keydown', tus);
    return () => { document.removeEventListener('pointerdown', tik); document.removeEventListener('keydown', tus); };
  }, [acik]);

  const hamleler = eylemler.filter((e) => !SIK.includes(e.ad) && !PANEL.has(e.ad));
  const sik = SIK.map((a) => eylemler.find((e) => e.ad === a)).filter((e): e is Eylem => !!e);
  const gruplar = GRUP.map((g) => ({ ...g, liste: g.adlar.map((a) => eylemler.find((e) => e.ad === a)).filter((e): e is Eylem => !!e) })).filter((g) => g.liste.length);

  return (
    <div className={`om-eylem${kisa ? ' om-eylem--kisa' : ''}`} role="toolbar" aria-label="Hamleler">
      <div className="om-eylem-bilgi"><span className="om-eylem-durum" aria-live="polite">{durum}</span>{children}</div>
      <div className="om-eylem-dugmeler om-eylem-yeni">
        <div className="om-eylem-hamle">{hamleler.map((e) => <Dugme key={e.ad} e={e} />)}</div>
        <div className="om-eylem-arac" ref={kok}>
          {sik.map((e) => <Dugme key={e.ad} e={e} sinif=" om-dugme--arac" />)}
          {gruplar.length > 0 && (
            <button type="button" className={`om-dugme om-dugme--arac${acik ? ' is-acik' : ''}`} aria-haspopup="true" aria-expanded={acik} aria-label="Diğer araçlar" title="Diğer araçlar" onClick={() => setAcik((a) => !a)}>
              <Ellipsis size={18} aria-hidden="true" /><span className="om-dugme-yazi">Araçlar</span>
            </button>
          )}
          {acik && (
            <div className="om-arac-panel" role="menu" aria-label="Diğer araçlar">
              {gruplar.map((g) => (
                <div key={g.baslik} className="om-arac-grup" role="group" aria-label={g.baslik}>
                  <span className="om-arac-baslik">{g.baslik}</span>
                  {g.liste.map((e) => (
                    <button key={e.ad} type="button" role="menuitem" className="om-arac-satir" disabled={!e.etkin} title={e.ipucu || e.etiket} data-om-eylem={e.ad} onClick={() => { setAcik(false); e.calis(); }}>
                      {e.ikon}<span>{e.etiket}{!e.etkin && e.ipucu && <small className="om-arac-neden">{e.ipucu}</small>}</span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
