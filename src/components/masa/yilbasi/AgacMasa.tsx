/**
 * Ağaç Süsleme masası: üçgen çam, eldeki 3 süs, sırayla as. Kurallar motor/agacSusleme.ts.
 * Tuval: Page 3 · Yılbaşı › YAgac / TYAgac. Yalnız --a-* jetonları.
 */
import { useState } from 'react';
import { Star } from 'lucide-react';
import type { AgacGorunum, OdaGorunum, SusRenk } from '../../../services/masa/tipler';
import { masa } from '../../../services/masa/istemci';
import { sesCal, titret } from '../ortak';
import { OyuncuSerit, benOyuncuMu } from '../tahta/ortak';
import { Findik, Leblebi } from './Karakterler';
import '../../../styles/masa/tahta.css';
import '../../../styles/masa/yilbasi.css';

const RENK_AD: Record<SusRenk, string> = { k: 'kırmızı', a: 'altın', m: 'mavi', g: 'gümüş' };

export default function AgacMasa({ oda }: { oda: OdaGorunum }) {
  const g = oda.oyun?.tur === 'agac' ? (oda.oyun as AgacGorunum) : null;
  if (!g) return null;
  return <Agac oda={oda} g={g} />;
}

function Sus({ r }: { r: SusRenk }) {
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">
      <rect x="10" y="1.5" width="4" height="4" rx="1" fill="var(--a-isik)" />
      <circle cx="12" cy="14" r="8.5" fill={`var(--a-sus-${r})`} stroke="var(--a-yazi)" strokeOpacity=".35" strokeWidth="1" />
      <path d="M7.5 12 a5 5 0 0 1 4 -4" stroke="var(--a-kar)" strokeOpacity=".75" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function Agac({ oda, g }: { oda: OdaGorunum; g: AgacGorunum }) {
  const ben = oda.ben, oyuncu = benOyuncuMu(oda);
  const etkin = oyuncu && oda.asama === 'oyun' && !oda.durdu && !g.bitti;
  const siraBende = etkin && g.sira === ben;
  const [sec, setSec] = useState(0);
  const secili = Math.min(sec, Math.max(0, g.el.length - 1));
  const rakipler = g.oyuncular.filter((o) => o !== ben);

  const as = (dal: number) => {
    if (!siraBende || g.dallar[dal] || !g.el.length) { sesCal('hata'); return; }
    masa.hamle({ t: 'as', el: secili, dal });
    sesCal('birak'); titret(10);
  };

  const satirlar = Array.from({ length: g.boy }, (_, r) => Array.from({ length: r + 1 }, (_, j) => (r * (r + 1)) / 2 + j));
  const son = g.son;
  const kimAd = (id: string) => (id === ben ? 'Sen' : oda.oyuncular.find((o) => o.id === id)?.ad || 'Oyuncu');
  const not = g.bitti ? `Ağaç doldu. Yıldızı ${g.yildiz ? kimAd(g.yildiz) : '—'} taktı.`
    : son ? `${kimAd(son.o)} +${son.kazanc} puan aldı.` : siraBende ? 'Bir süs seç, sonra boş bir dala dokun.' : 'Sıra bekleniyor…';

  return (
    <div className="tm-kok yb-masa" data-kat="yilbasi">
      <div className="yb-rakipler">
        {rakipler.map((id) => <OyuncuSerit key={id} oda={oda} id={id} sag={<b className="yb-skor">{g.puan[id] || 0}</b>} />)}
      </div>
      <div className="yb-sahne">
        <div className="yb-agac" role="group" aria-label="Çam ağacı">
          <span className={`yb-yildiz${g.yildiz ? ' is-on' : ''}`} aria-label={g.yildiz ? 'Yıldız takıldı' : 'Yıldız boş'}><Star size={28} strokeWidth={2} /></span>
          {satirlar.map((s, r) => (
            <div key={r} className="yb-agac-sira">
              {s.map((i) => {
                const d = g.dallar[i];
                return (
                  <button key={i} type="button" className={`yb-dal${d ? ' is-dolu' : ''}${son?.dal === i ? ' is-son' : ''}${siraBende && !d ? ' is-secilir' : ''}`}
                    disabled={!siraBende || !!d} onClick={() => as(i)} aria-label={d ? `${RENK_AD[d]} süs` : `Boş dal, sıra ${r + 1}`}>
                    {d ? <Sus r={d} /> : null}
                  </button>
                );
              })}
            </div>
          ))}
          <span className="yb-govde" aria-hidden="true" />
        </div>
        <div className="yb-ikili" aria-hidden="true"><Findik boy={56} /><Leblebi boy={48} /></div>
      </div>
      <OyuncuSerit oda={oda} id={ben} alt sag={<b className="yb-skor">{g.puan[ben] || 0}</b>} />
      {oyuncu && (
        <div className="yb-el" role="radiogroup" aria-label="Elindeki süsler">
          {g.el.map((r, i) => (
            <button key={i} type="button" role="radio" aria-checked={i === secili} className={`yb-el-sus${i === secili ? ' is-on' : ''}`}
              onClick={() => setSec(i)} aria-label={`${RENK_AD[r]} süs`}><Sus r={r} /></button>
          ))}
          <span className="yb-torba">Torbada {g.torba}</span>
        </div>
      )}
      {oyuncu && (
        <div className="tm-eylem"><p className="tm-not" aria-live="polite">{not}</p></div>
      )}
    </div>
  );
}
