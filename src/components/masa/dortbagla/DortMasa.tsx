/**
 * Dört Bağla masası: mavi dikey tahta, sütuna dokununca pul yukarıdan düşer (sekme animasyonu), kazanan dörtlü parlar.
 * Kurallar motor/dortbagla.ts.
 */
import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Flag, RotateCcw } from 'lucide-react';
import { DORT_SATIR as SATIR, DORT_SUTUN as SUTUN, type DortGorunum, type OdaGorunum } from '../../../services/masa/tipler';
import { masa } from '../../../services/masa/istemci';
import { azHareket, sesCal, titret } from '../ortak';
import { OyuncuSerit, benOyuncuMu, rakipId } from '../tahta/ortak';
import { Onay } from '../kabukOrtak';
import { useIzgaraKlavye } from '../tahtaHucre';
import '../../../styles/masa/tahta.css';
import '../../../styles/masa/ikili.css';

const PUL_AD = { K: 'Kırmızı', S: 'Sarı' };

export default function DortMasa({ oda }: { oda: OdaGorunum }) {
  const g = oda.oyun?.tur === 'dortbagla' ? (oda.oyun as DortGorunum) : null;
  if (!g) return null;
  return <Tahta oda={oda} g={g} />;
}

function Tahta({ oda, g }: { oda: OdaGorunum; g: DortGorunum }) {
  const ben = oda.ben, rakip = rakipId(oda), oyuncu = benOyuncuMu(oda);
  const etkin = oyuncu && oda.asama === 'oyun' && !oda.durdu && !g.bitti;
  const siraBende = etkin && g.sira === ben;
  const [ust, setUst] = useState<number | null>(null);
  const [teslim, setTeslim] = useState(false);
  // Dokunmatik: ilk dokunuş sütunu seçer (önizleme), aynı sütuna ikinci dokunuş pulu bırakır
  const dokunma = useRef(false);
  const klavye = useIzgaraKlavye({ sutun: SUTUN, satir: 1, baslangic: 3 });
  useEffect(() => { setUst(null); }, [g.son, g.sira]);
  const S = 100, W = SUTUN * S, H = SATIR * S;
  const dolu = g.tahta.filter(Boolean).length;
  const onceki = useRef(dolu);
  useEffect(() => {
    if (dolu > onceki.current) { sesCal('tas'); titret(8); }
    onceki.current = dolu;
  }, [dolu]);

  const benPul = g.renkler[ben], rakipPul = g.renkler[rakip];
  const ikon = (p?: 'K' | 'S') => p && <i className={`ik-dort-ikon is-${p}`} aria-label={PUL_AD[p]} />;
  const birak = (s: number) => {
    if (!siraBende) return;
    if (g.tahta[s]) { sesCal('hata'); return; }
    masa.hamle({ t: 'birak', s }); setUst(null);
  };
  const dokun = (s: number) => {
    if (dokunma.current && ust !== s) { setUst(s); if (siraBende && !g.tahta[s]) titret(6); return; }
    birak(s);
  };
  // Pulun düşeceği satır (önizleme halkası için)
  const inis = (s: number) => { for (let r = SATIR - 1; r >= 0; r--) if (!g.tahta[r * SUTUN + s]) return r; return -1; };
  const kazanan = new Set(g.cizgi || []);
  const az = azHareket();

  return (
    <div className="tm-kok ik-dort">
      <OyuncuSerit oda={oda} id={rakip} isaret={ikon(rakipPul)} sag={<small>{rakipPul ? PUL_AD[rakipPul] : ''}</small>} />
      <div className="ik-sahne">
        <svg className="ik-dort-tahta" viewBox={`-12 -${S + 4} ${W + 24} ${H + S + 22}`} role="grid" aria-label="Dört Bağla tahtası, 7 sütun 6 satır"
          onMouseLeave={() => setUst(null)}>
          <defs>
            <mask id="ik-dort-delik">
              <rect x="-12" y="-6" width={W + 24} height={H + 18} rx="22" fill="#fff" />
              {Array.from({ length: SUTUN * SATIR }, (_, i) => <circle key={i} cx={(i % SUTUN) * S + S / 2} cy={Math.floor(i / SUTUN) * S + S / 2} r={S * 0.39} fill="#000" />)}
            </mask>
          </defs>
          {/* Sıradakinin pulu sütun üstünde bekler */}
          {siraBende && ust != null && benPul && !g.tahta[ust] && (
            <g pointerEvents="none">
              <circle cx={ust * S + S / 2} cy={-S / 2} r={S * 0.38} className={`ik-dort-pul is-${benPul} is-bekle`} />
              {inis(ust) >= 0 && <circle cx={ust * S + S / 2} cy={inis(ust) * S + S / 2} r={S * 0.36} className={`ik-dort-pul is-${benPul} is-iz`} />}
            </g>
          )}
          {g.tahta.map((p, i) => {
            if (!p) return null;
            const x = (i % SUTUN) * S + S / 2, y = Math.floor(i / SUTUN) * S + S / 2;
            const yeni = i === g.son && !az;
            const gecis = yeni ? { type: 'spring' as const, stiffness: 520, damping: 22, mass: 0.9 } : { duration: 0 };
            return (
              <g key={`${i}-${p}`}>
                <motion.circle cx={x} r={S * 0.4} className={`ik-dort-pul is-${p}${kazanan.has(i) ? ' is-kazan' : ''}`}
                  initial={yeni ? { cy: -S / 2 } : false} animate={{ cy: y }} transition={gecis} />
                {/* renk körlüğü: sarı pulun içinde halka işareti */}
                {p === 'S' && <motion.circle cx={x} r={S * 0.17} className="ik-dort-isaret" initial={yeni ? { cy: -S / 2 } : false} animate={{ cy: y }} transition={gecis} />}
              </g>
            );
          })}
          <rect x="-12" y="-6" width={W + 24} height={H + 18} rx="22" className="ik-dort-cerceve" mask="url(#ik-dort-delik)" />
          {Array.from({ length: SUTUN * SATIR }, (_, i) => <circle key={i} cx={(i % SUTUN) * S + S / 2} cy={Math.floor(i / SUTUN) * S + S / 2} r={S * 0.39} className="ik-dort-halka" />)}
          {g.son != null && g.son >= 0 && g.tahta[g.son] && !g.cizgi && (
            <circle cx={(g.son % SUTUN) * S + S / 2} cy={Math.floor(g.son / SUTUN) * S + S / 2} r={S * 0.44} className="ik-dort-son" />
          )}
          {g.cizgi && g.cizgi.length > 1 && (() => {
            const a = g.cizgi[0], b = g.cizgi[g.cizgi.length - 1];
            const m = (i: number) => ({ x: (i % SUTUN) * S + S / 2, y: Math.floor(i / SUTUN) * S + S / 2 });
            return <motion.line x1={m(a).x} y1={m(a).y} x2={m(b).x} y2={m(b).y} className="ik-dort-cizgi"
              initial={az ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.4, delay: 0.35 }} />;
          })()}
          {Array.from({ length: SUTUN }, (_, s) => { const kp = klavye.hucre(s, () => { dokunma.current = false; birak(s); }); return (
            <rect key={s} x={s * S} y={-S} width={S} height={H + S} fill="transparent" role="gridcell" className="tm-hucre"
              aria-label={`${s + 1}. sütun${g.tahta[s] ? ', dolu' : `, ${SATIR - inis(s)}. sıraya düşer`}${ust === s && dokunma.current ? ', bırakmak için yine dokun' : ''}`}
              style={{ cursor: siraBende && !g.tahta[s] ? 'pointer' : 'default' }}
              onPointerDown={(e) => { dokunma.current = e.pointerType !== 'mouse'; }}
              onMouseEnter={() => setUst(s)}
              tabIndex={kp.tabIndex} ref={kp.ref} onKeyDown={kp.onKeyDown}
              onClick={() => dokun(s)}
              onFocus={() => { kp.onFocus(); setUst(s); }} />
          ); })}
        </svg>
      </div>
      <OyuncuSerit oda={oda} id={ben} alt isaret={ikon(benPul)} sag={<small>{benPul ? PUL_AD[benPul] : ''}</small>} />
      {oyuncu && (
        <div className="tm-eylem">
          <p className="tm-not" aria-live="polite">{g.bitti ? (g.cizgi ? 'Dört pul yan yana!' : 'Tahta doldu: berabere.') : siraBende ? (ust != null && dokunma.current ? `${ust + 1}. sütun seçili: bırakmak için yine dokun.` : 'Bir sütun seç; pul en alta düşer. Klavyede ←/→ ve Enter.') : 'Rakip düşünüyor…'}</p>
          {(oda.geriAl ?? 0) > 0 && <button type="button" className="mk-dugme is-soluk" disabled={!siraBende} onClick={() => masa.geriAl()} aria-label="Son hamleni geri al" title="Son hamleni (ve botun yanıtını) geri al"><RotateCcw size={18} /></button>}
          <button type="button" className="mk-dugme is-soluk" disabled={!etkin} onClick={() => setTeslim(true)} aria-label="Teslim ol"><Flag size={18} /></button>
        </div>
      )}
      <Onay ac={teslim} kapat={() => setTeslim(false)} baslik="Teslim ol" onayAd="Teslim ol" tehlike onay={() => masa.hamle({ t: 'teslim' })} metin="Bu eli rakibe bırakırsın." />
    </div>
  );
}
