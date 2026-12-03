/**
 * Dama masası: ahşap 8×8 tahta (SVG), dokun-seç-dokun-oyna, yasal kareler, son hamle izi ve alınan taşların yeri.
 * Siyahla oynayan tahtayı kendi tarafından görür. Kurallar motor/dama.ts.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flag } from 'lucide-react';
import type { OdaGorunum } from '../../../services/masa/tipler';
import type { DamaGorunum, DamaKare } from '../../../services/masa/motor/dama';
import { masa } from '../../../services/masa/istemci';
import { sesCal, titret } from '../ortak';
import { OyuncuSerit, benOyuncuMu, rakipId } from '../tahta/ortak';
import '../../../styles/masa/tahta.css';
import '../../../styles/masa/dama.css';

const S = 100;

export default function DamaMasa({ oda }: { oda: OdaGorunum }) {
  const g = (oda.oyun as unknown as DamaGorunum | undefined)?.tur === 'dama' ? (oda.oyun as unknown as DamaGorunum) : null;
  if (!g) return null;
  return <Tahta oda={oda} g={g} />;
}

function Tas({ k, x, y }: { k: DamaKare; x: number; y: number }) {
  const beyaz = k === 'b' || k === 'B';
  return (
    <g className={`ds-tas ${beyaz ? 'is-beyaz' : 'is-siyah'}`} transform={`translate(${x} ${y})`}>
      <circle r={S * 0.38} className="ds-tas-govde" />
      <circle r={S * 0.27} className="ds-tas-halka" />
      {(k === 'B' || k === 'S') && <path className="ds-tas-tac" d="M-17 8 L-20 -10 L-9 -1 L0 -15 L9 -1 L20 -10 L17 8 Z" />}
    </g>
  );
}

function Tahta({ oda, g }: { oda: OdaGorunum; g: DamaGorunum }) {
  const ben = oda.ben, rakip = rakipId(oda), oyuncu = benOyuncuMu(oda);
  const benRenk = g.renkler[ben] ?? 'b';
  const ters = benRenk === 's';
  const etkin = oyuncu && oda.asama === 'oyun' && !oda.durdu && !g.bitti;
  const siraBende = etkin && g.sira === ben;
  const [secili, setSecili] = useState<number | null>(null);

  const sonImza = g.son ? g.son.yol.join(',') : '';
  const onceki = useRef(sonImza);
  useEffect(() => {
    if (sonImza && sonImza !== onceki.current) { sesCal(g.son?.al.length ? 'ac' : 'tas'); if (g.son?.al.length && g.sira === ben) titret([30, 30]); }
    onceki.current = sonImza;
    setSecili(null);
  }, [sonImza]); // eslint-disable-line react-hooks/exhaustive-deps

  const yasal = siraBende ? g.yasal : [];
  const oynayabilen = useMemo(() => new Set(yasal.map((y) => y.yol[0])), [yasal]);
  const hedefler = useMemo(() => (secili == null ? new Map<number, number[]>() : new Map(yasal.filter((y) => y.yol[0] === secili).map((y) => [y.yol[y.yol.length - 1], y.yol]))), [yasal, secili]);
  const zorunlu = yasal.length > 0 && yasal[0].al.length > 0;

  const yer = (i: number) => {
    const r = Math.floor(i / 8), c = i % 8;
    return ters ? { r: 7 - r, c: 7 - c } : { r, c };
  };
  const dokun = (i: number) => {
    if (!siraBende) return;
    const yol = hedefler.get(i);
    if (yol) { masa.hamle({ t: 'oyna', yol }); titret(10); setSecili(null); return; }
    if (oynayabilen.has(i)) { setSecili(i === secili ? null : i); return; }
    if (g.tahta[i] && g.renkler[ben] === g.tahta[i].toLowerCase()) sesCal('hata');
    setSecili(null);
  };

  const say = (r: 'b' | 's') => g.tahta.filter((k) => k && k.toLowerCase() === r).length;
  const ikon = (r: 'b' | 's') => <span className={`ds-ikon is-${r === 'b' ? 'beyaz' : 'siyah'}`} aria-hidden="true" />;
  const rakipRenk = benRenk === 'b' ? 's' : 'b';
  const sonKareler = new Set(g.son?.yol ?? []);

  return (
    <div className="tm-kok ds-kok">
      <OyuncuSerit oda={oda} id={rakip} isaret={<>{ikon(rakipRenk)} {rakipRenk === 'b' ? 'Beyaz' : 'Siyah'}</>} sag={<small>{say(rakipRenk)} taş</small>} />
      <div className="ds-sahne">
        <svg className="ds-tahta" viewBox={`-14 -14 ${8 * S + 28} ${8 * S + 28}`} role="grid" aria-label="Dama tahtası">
          <rect x="-14" y="-14" width={8 * S + 28} height={8 * S + 28} rx="16" className="ds-cerceve" />
          {Array.from({ length: 64 }, (_, i) => {
            const { r, c } = yer(i), x = c * S, y = r * S, k = g.tahta[i];
            const hedef = hedefler.has(i);
            return (
              <g key={i}>
                <rect x={x} y={y} width={S} height={S} className={`ds-kare ${(r + c) % 2 ? 'is-koyu' : 'is-acik'}${sonKareler.has(i) ? ' is-son' : ''}`} />
                {g.son?.al.includes(i) && !k && <path className="ds-alindi" d={`M${x + 34} ${y + 34}l32 32M${x + 66} ${y + 34}l-32 32`} />}
                {k && <Tas k={k} x={x + S / 2} y={y + S / 2} />}
                {secili === i && <rect x={x + 3} y={y + 3} width={S - 6} height={S - 6} rx="8" className="ds-secili" />}
                {secili == null && zorunlu && oynayabilen.has(i) && <circle cx={x + S / 2} cy={y + S / 2} r={S * 0.44} className="ds-zorunlu" />}
                {hedef && <circle cx={x + S / 2} cy={y + S / 2} r={S * 0.14} className="ds-hedef" />}
                <rect x={x} y={y} width={S} height={S} fill="transparent" role="gridcell"
                  aria-label={`${String.fromCharCode(97 + (i % 8))}${8 - Math.floor(i / 8)}${k ? (k.toLowerCase() === 'b' ? ' beyaz' : ' siyah') + (k === 'B' || k === 'S' ? ' dama' : ' taş') : ' boş'}${hedef ? ', gidilebilir' : ''}`}
                  style={{ cursor: siraBende && (hedef || oynayabilen.has(i)) ? 'pointer' : 'default' }}
                  onClick={() => dokun(i)} />
              </g>
            );
          })}
        </svg>
      </div>
      <OyuncuSerit oda={oda} id={ben} alt isaret={<>{ikon(benRenk)} {benRenk === 'b' ? 'Beyaz' : 'Siyah'}</>} sag={<small>{say(benRenk)} taş</small>} />
      {oyuncu && (
        <div className="tm-eylem">
          <p className="tm-not">{g.bitti ? (g.aciklama ?? 'Oyun bitti.') : siraBende ? (zorunlu ? `Alma zorunlu: ${yasal[0].al.length} taş alan hamleyi oyna.` : secili == null ? 'Oynatmak istediğin taşa dokun.' : 'Gideceği kareye dokun.') : 'Rakip düşünüyor…'}</p>
          <button type="button" className="mk-dugme is-soluk" disabled={!etkin} onClick={() => masa.hamle({ t: 'teslim' })} aria-label="Teslim ol" title="Teslim ol"><Flag size={18} /></button>
        </div>
      )}
    </div>
  );
}
