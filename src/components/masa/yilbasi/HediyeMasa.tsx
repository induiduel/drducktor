/**
 * Hediye Avı masası: 7×7 karlı bahçe, kar yığınları, hediyeler; sırası gelen en çok 2 kare yürür.
 * Kurallar motor/hediyeAvi.ts. Tuval: Page 3 · Yılbaşı › YHediye. Yalnız --a-* jetonları.
 */
import type { HediyeGorunum, OdaGorunum } from '../../../services/masa/tipler';
import { HEDIYE_ADIM, HEDIYE_BOYUT as N } from '../../../services/masa/tipler';
import { masa } from '../../../services/masa/istemci';
import { sesCal, titret } from '../ortak';
import { OyuncuSerit, benOyuncuMu } from '../tahta/ortak';
import { Karakter } from './Karakterler';
import '../../../styles/masa/tahta.css';
import '../../../styles/masa/yilbasi.css';

export default function HediyeMasa({ oda }: { oda: OdaGorunum }) {
  const g = oda.oyun?.tur === 'hediye' ? (oda.oyun as HediyeGorunum) : null;
  if (!g) return null;
  return <Bahce oda={oda} g={g} />;
}

/** İstemci tarafı ulaşılabilir kareler (motorla aynı BFS) */
function ulasilir(g: HediyeGorunum, o: string): Set<number> {
  const dolu = new Set(g.oyuncular.filter((x) => x !== o).map((x) => g.konum[x]));
  const m = new Map<number, number>([[g.konum[o], 0]]), k = [g.konum[o]];
  while (k.length) {
    const i = k.shift()!, d = m.get(i)!;
    if (d >= HEDIYE_ADIM) continue;
    const x = i % N, y = Math.floor(i / N);
    for (const j of [x > 0 ? i - 1 : -1, x < N - 1 ? i + 1 : -1, y > 0 ? i - N : -1, y < N - 1 ? i + N : -1])
      if (j >= 0 && !g.engel[j] && !dolu.has(j) && !m.has(j)) { m.set(j, d + 1); k.push(j); }
  }
  return new Set(m.keys());
}

function Hediye({ v }: { v: number }) {
  return (
    <svg viewBox="0 0 24 24" width="70%" height="70%" aria-hidden="true">
      <rect x="3" y="8" width="18" height="13" rx="2" fill={v >= 3 ? 'var(--a-sezon)' : v === 2 ? 'var(--a-cam)' : 'var(--a-sus-m)'} />
      <rect x="10.5" y="8" width="3" height="13" fill="var(--a-isik)" /><rect x="2" y="6" width="20" height="4" rx="1" fill="var(--a-isik)" />
      <path d="M12 6 q-5 -5 -6 -1 q1 2 6 1 q5 1 6 -1 q-1 -4 -6 1" fill="none" stroke="var(--a-isik)" strokeWidth="1.6" />
    </svg>
  );
}

function Bahce({ oda, g }: { oda: OdaGorunum; g: HediyeGorunum }) {
  const ben = oda.ben, oyuncu = benOyuncuMu(oda);
  const etkin = oyuncu && oda.asama === 'oyun' && !oda.durdu && !g.bitti;
  const siraBende = etkin && g.sira === ben;
  const yakin = siraBende ? ulasilir(g, ben) : new Set<number>();
  const kimde = new Map(g.oyuncular.map((o, n) => [g.konum[o], { o, n }]));
  const yol = new Set(g.son?.yol || []);
  const kimAd = (id: string) => (id === ben ? 'Sen' : oda.oyuncular.find((o) => o.id === id)?.ad || 'Oyuncu');

  const yuru = (i: number) => {
    if (!siraBende || !yakin.has(i)) { sesCal('hata'); return; }
    masa.hamle(i === g.konum[ben] ? { t: 'kal' } : { t: 'yuru', hedef: i });
    sesCal(g.hediyeler[i] ? 'kazan' : 'tas'); titret(10);
  };
  const not = g.bitti ? 'Av bitti.' : g.son?.aldi ? `${kimAd(g.son.o)} ${g.son.aldi} puanlık hediye aldı.` : siraBende ? 'En çok 2 kare: parlayan bir kareye dokun (kendi karen = bekle).' : 'Sıra bekleniyor…';

  return (
    <div className="tm-kok yb-masa" data-kat="yilbasi">
      <div className="yb-rakipler">
        {g.oyuncular.filter((o) => o !== ben).map((id) => (
          <OyuncuSerit key={id} oda={oda} id={id} isaret={<Karakter no={g.oyuncular.indexOf(id)} boy={20} />} sag={<b className="yb-skor">{g.puan[id] || 0}</b>} />
        ))}
      </div>
      <p className="yb-tur">Tur {g.tur_no} / {g.tur_sinir} · kalan hediye {Object.keys(g.hediyeler).length}</p>
      <div className="yb-sahne">
        <div className="yb-bahce" role="grid" aria-label="Karlı bahçe" style={{ gridTemplateColumns: `repeat(${N}, 1fr)` }}>
          {g.engel.map((e, i) => {
            const k = kimde.get(i), h = g.hediyeler[i];
            const etiket = e ? 'Kar yığını' : k ? (k.o === ben ? 'Sen (yerinde kal)' : kimAd(k.o)) : h ? `${h} puanlık hediye` : 'Boş kare';
            return (
              <button key={i} type="button" role="gridcell" className={`yb-kare${e ? ' is-kar' : ''}${yakin.has(i) ? ' is-yakin' : ''}${yol.has(i) ? ' is-yol' : ''}${k?.o === ben ? ' is-ben' : ''}`}
                disabled={e || !yakin.has(i)} onClick={() => yuru(i)} aria-label={etiket}>
                {k ? <Karakter no={k.n} boy={30} /> : h ? <Hediye v={h} /> : null}
              </button>
            );
          })}
        </div>
      </div>
      <OyuncuSerit oda={oda} id={ben} alt isaret={<Karakter no={g.oyuncular.indexOf(ben)} boy={20} />} sag={<b className="yb-skor">{g.puan[ben] || 0}</b>} />
      {oyuncu && <div className="tm-eylem"><p className="tm-not" aria-live="polite">{not}</p></div>}
    </div>
  );
}
