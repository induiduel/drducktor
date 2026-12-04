/**
 * Mangala masası: ahşap tahta, altta kendi 6 kuyun ve sağda hazinen; üstte rakibin kuyuları (saat yönünün tersine).
 * Hamle gelince taşlar kuyu kuyu dağıtılır gibi gösterilir, sonra sunucudaki son duruma (yakalamalar dahil) oturur.
 * Kurallar motor/mangala.ts.
 */
import { useEffect, useRef, useState } from 'react';
import { Flag, RotateCcw } from 'lucide-react';
import type { MangalaGorunum, OdaGorunum } from '../../../services/masa/tipler';
import { masa } from '../../../services/masa/istemci';
import { azHareket, sesCal, titret } from '../ortak';
import { OyuncuSerit, benOyuncuMu, rakipId } from '../tahta/ortak';
import { Onay } from '../kabukOrtak';
import '../../../styles/masa/tahta.css';
import '../../../styles/masa/ikili.css';

const HAZINE = [6, 13];
const ADIM_MS = 150;

export default function MangalaMasa({ oda }: { oda: OdaGorunum }) {
  const g = oda.oyun?.tur === 'mangala' ? (oda.oyun as MangalaGorunum) : null;
  if (!g) return null;
  return <Tahta oda={oda} g={g} />;
}

/** Dağıtım adımları (yakalamasız): her adımda kuyuların hâli */
function adimlar(onceki: number[], bas: number): { k: number[]; i: number }[] {
  const t = bas < 6 ? 0 : 1, rakipHazine = HAZINE[1 - t];
  const k = onceki.slice(), n = k[bas], r: { k: number[]; i: number }[] = [];
  if (!n) return r;
  k[bas] = 0;
  let i = bas, kalan = n;
  if (n === 1) { i = (bas + 1) % 14; k[i]++; kalan = 0; r.push({ k: k.slice(), i }); } else { k[bas] = 1; kalan--; r.push({ k: k.slice(), i }); }
  while (kalan > 0) { i = (i + 1) % 14; if (i === rakipHazine) continue; k[i]++; kalan--; r.push({ k: k.slice(), i }); }
  return r;
}

/** Taş benekleri: kuyu dizinine göre sabit, dağınık yerleşim */
function Benekler({ n, id, hazine }: { n: number; id: number; hazine?: boolean }) {
  const goster = Math.min(n, hazine ? 30 : 14);
  return (
    <span className="ik-mg-benekler" aria-hidden="true">
      {Array.from({ length: goster }, (_, j) => {
        const a = (j * 137.5 + id * 41) * (Math.PI / 180), r = Math.sqrt(j + 0.5) / Math.sqrt(goster + 0.5) * 34;
        return <i key={j} className={`is-r${(j + id) % 4}`} style={{ left: `${50 + Math.cos(a) * r}%`, top: `${50 + Math.sin(a) * r * (hazine ? 1.5 : 1)}%` }} />;
      })}
    </span>
  );
}

function Tahta({ oda, g }: { oda: OdaGorunum; g: MangalaGorunum }) {
  const ben = oda.ben, rakip = rakipId(oda), oyuncu = benOyuncuMu(oda);
  const etkin = oyuncu && oda.asama === 'oyun' && !oda.durdu && !g.bitti;
  const siraBende = etkin && g.sira === ben;
  const taraf: 0 | 1 = g.taraflar[ben] ?? 0, rt = (1 - taraf) as 0 | 1;
  const benB = taraf * 7, rakipB = rt * 7;

  // Dağıtım animasyonu
  const [goster, setGoster] = useState<{ k: number[]; i: number | null }>({ k: g.kuyular, i: null });
  const onceki = useRef(g.kuyular);
  const sonAnahtar = g.son ? `${g.son.bas}:${g.son.bitis}:${g.kuyular.join(',')}` : '';
  useEffect(() => {
    const eski = onceki.current;
    onceki.current = g.kuyular;
    if (!g.son || azHareket() || eski === g.kuyular) { setGoster({ k: g.kuyular, i: null }); return; }
    const l = adimlar(eski, g.son.bas);
    if (!l.length || l.length > 48) { setGoster({ k: g.kuyular, i: null }); return; }
    let n = 0;
    setGoster({ k: eski.map((v, j) => (j === g.son!.bas ? 0 : v)), i: g.son.bas });
    const z = setInterval(() => {
      if (n < l.length) { setGoster({ k: l[n].k, i: l[n].i }); sesCal('tas'); n++; return; }
      clearInterval(z);
      setGoster({ k: g.kuyular, i: null });
      if (g.son?.olay === 'cift' || g.son?.olay === 'bos') { sesCal('isle'); titret([10, 30, 10]); }
    }, ADIM_MS);
    return () => clearInterval(z);
  }, [sonAnahtar]); // eslint-disable-line react-hooks/exhaustive-deps
  const oynuyor = goster.i != null;
  const [teslim, setTeslim] = useState(false);
  // Önizleme: üstüne gelinen / odaklanan kuyudan son taşın düşeceği yer (yakalamasız dağıtım adımları)
  const [onizle, setOnizle] = useState<number | null>(null);
  const inisYeri = onizle != null && siraBende && !oynuyor && g.kuyular[onizle] ? adimlar(g.kuyular, onizle).at(-1)?.i ?? null : null;

  const oyna = (k: number) => {
    if (!siraBende || oynuyor) return;
    if (!g.kuyular[benB + k]) { sesCal('hata'); return; }
    masa.hamle({ t: 'oyna', k });
    titret(10);
  };
  const son = g.son && !oynuyor ? g.son : null;
  const sinif = (i: number) => `ik-mg-kuyu${goster.i === i ? ' is-dusen' : ''}${inisYeri === i ? ' is-onizle' : ''}${son?.bitis === i ? ' is-son' : ''}${son?.bas === i ? ' is-bas' : ''}`;
  const olayYazi = son?.olay === 'ekstra' ? 'Son taş hazineye: bir daha oynar.' : son?.olay === 'cift' ? 'Çift yaptı, kuyuyu aldı.' : son?.olay === 'bos' ? 'Boş kuyu: karşıdakilerle birlikte aldı.' : '';
  const yerAd = (i: number) => (i === HAZINE[taraf] ? 'hazinene' : i === HAZINE[rt] ? 'rakibin hazinesine' : (i < 7) === (taraf === 0) ? `kendi ${(i % 7) + 1}. kuyuna` : `rakibin ${(i % 7) + 1}. kuyusuna`);
  const sonKim = son ? (son.bas < 6 ? 0 : 1) === taraf ? 'Sen' : 'Rakip' : '';

  return (
    <div className="tm-kok ik-mg">
      <OyuncuSerit oda={oda} id={rakip} sag={<b className="ik-mg-skor">{g.kuyular[HAZINE[rt]]}</b>} />
      <div className="ik-sahne">
        <div className="ik-mg-tahta" role="group" aria-label="Mangala tahtası">
          <div className={`${sinif(HAZINE[rt])} is-hazine is-sol`} role="img" aria-label={`Rakibin hazinesi: ${goster.k[HAZINE[rt]]} taş`}>
            <Benekler n={goster.k[HAZINE[rt]]} id={HAZINE[rt]} hazine /><b>{goster.k[HAZINE[rt]]}</b>
          </div>
          {[5, 4, 3, 2, 1, 0].map((k, x) => {
            const i = rakipB + k;
            return (
              <div key={i} className={`${sinif(i)} is-rakip`} style={{ gridColumn: x + 2, gridRow: 1 }} role="img" aria-label={`Rakip kuyusu ${k + 1}: ${goster.k[i]} taş`}>
                <Benekler n={goster.k[i]} id={i} /><b>{goster.k[i]}</b>
              </div>
            );
          })}
          {[0, 1, 2, 3, 4, 5].map((k) => {
            const i = benB + k, n = goster.k[i];
            return (
              <button key={i} type="button" className={`${sinif(i)} is-ben${siraBende && !oynuyor && n ? ' is-secilir' : ''}`} style={{ gridColumn: k + 2, gridRow: 2 }}
                disabled={!siraBende || oynuyor || !g.kuyular[i]} onClick={() => { setOnizle(null); oyna(k); }}
                onMouseEnter={() => setOnizle(i)} onMouseLeave={() => setOnizle(null)} onFocus={() => setOnizle(i)} onBlur={() => setOnizle(null)}
                aria-label={`Kuyun ${k + 1}: ${n} taş${siraBende && n ? `, son taş ${yerAd(adimlar(g.kuyular, i).at(-1)?.i ?? i)} düşer` : ''}`}>
                <Benekler n={n} id={i} /><b>{n}</b>
              </button>
            );
          })}
          <div className={`${sinif(HAZINE[taraf])} is-hazine is-sag`} role="img" aria-label={`Hazinen: ${goster.k[HAZINE[taraf]]} taş`}>
            <Benekler n={goster.k[HAZINE[taraf]]} id={HAZINE[taraf]} hazine /><b>{goster.k[HAZINE[taraf]]}</b>
          </div>
        </div>
      </div>
      <OyuncuSerit oda={oda} id={ben} alt sag={<b className="ik-mg-skor">{g.kuyular[HAZINE[taraf]]}</b>} />
      {oyuncu && (
        <div className="tm-eylem">
          <p className="tm-not ik-mg-durum" aria-live="polite">
            <span>{g.bitti ? 'Kuyular boşaldı: oyun bitti.' : oynuyor ? 'Taşlar dağıtılıyor…' : siraBende ? 'Sıra sende: kendi kuyularından birine dokun.' : 'Rakip düşünüyor…'}</span>
            {olayYazi && !oynuyor && <small>{sonKim}: {olayYazi}</small>}
          </p>
          {(oda.geriAl ?? 0) > 0 && <button type="button" className="mk-dugme is-soluk" disabled={!siraBende || oynuyor} onClick={() => masa.geriAl()} aria-label="Son hamleni geri al" title="Son hamleni (ve botun yanıtını) geri al"><RotateCcw size={18} /></button>}
          <button type="button" className="mk-dugme is-soluk" disabled={!etkin} onClick={() => setTeslim(true)} aria-label="Teslim ol"><Flag size={18} /></button>
        </div>
      )}
      <Onay ac={teslim} kapat={() => setTeslim(false)} baslik="Teslim ol" onayAd="Teslim ol" tehlike onay={() => masa.hamle({ t: 'teslim' })} metin="Bu eli rakibe bırakırsın." />
    </div>
  );
}
