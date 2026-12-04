/**
 * Dama masası: ahşap 8×8 tahta (SVG), dokun-seç-dokun-oyna, yasal kareler, son hamle izi ve alınan taşların yeri.
 * Siyahla oynayan tahtayı kendi tarafından görür. Kurallar motor/dama.ts.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flag, RotateCcw } from 'lucide-react';
import type { OdaGorunum } from '../../../services/masa/tipler';
import type { DamaGorunum, DamaKare, DamaYasal } from '../../../services/masa/motor/dama';
import { masa } from '../../../services/masa/istemci';
import { sesCal, titret } from '../ortak';
import { OyuncuSerit, benOyuncuMu, rakipId } from '../tahta/ortak';
import { Onay } from '../kabukOrtak';
import { useIzgaraKlavye } from '../tahtaHucre';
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
  /** Alma dizisinde seçilmiş ara duraklar (aynı kareye birden çok yol varsa adım adım seçilir) */
  const [onek, setOnek] = useState<number[]>([]);
  const [bakilan, setBakilan] = useState<number | null>(null);
  const [teslim, setTeslim] = useState(false);
  const [uyari, setUyari] = useState('');

  const sonImza = g.son ? g.son.yol.join(',') : '';
  const onceki = useRef(sonImza);
  useEffect(() => {
    if (sonImza && sonImza !== onceki.current) { sesCal(g.son?.al.length ? 'ac' : 'tas'); if (g.son?.al.length && g.sira === ben) titret([30, 30]); }
    onceki.current = sonImza;
    setSecili(null); setOnek([]); setUyari('');
  }, [sonImza]); // eslint-disable-line react-hooks/exhaustive-deps

  const yasal = siraBende ? g.yasal : [];
  const oynayabilen = useMemo(() => new Set(yasal.map((y) => y.yol[0])), [yasal]);
  // Seçili taşın, şimdiye dek seçilen duraklarla uyumlu yolları
  const adaylar = useMemo(() => (secili == null ? [] : yasal.filter((y) => y.yol[0] === secili && onek.every((k, j) => y.yol[j + 1] === k))), [yasal, secili, onek]);
  const adim = onek.length + 1;
  /** kare → o kareye dokununca uyan yollar (bitiş karesi ya da sıradaki durak) */
  const hedefler = useMemo(() => {
    const m = new Map<number, DamaYasal[]>();
    for (const y of adaylar) {
      const son = y.yol[y.yol.length - 1];
      m.set(son, [...(m.get(son) ?? []), y]);
      const sonraki = y.yol[adim];
      if (sonraki != null && sonraki !== son) m.set(sonraki, [...(m.get(sonraki) ?? []), y]);
    }
    return m;
  }, [adaylar, adim]);
  const zorunlu = yasal.length > 0 && yasal[0].al.length > 0;
  const ayni = (a: DamaYasal[]) => a.every((y) => y.yol.join() === a[0].yol.join());

  const yer = (i: number) => {
    const r = Math.floor(i / 8), c = i % 8;
    return ters ? { r: 7 - r, c: 7 - c } : { r, c };
  };
  const ad = (i: number) => `${String.fromCharCode(97 + (i % 8))}${8 - Math.floor(i / 8)}`;
  const oyna = (yol: number[]) => { masa.hamle({ t: 'oyna', yol }); titret(10); setSecili(null); setOnek([]); setUyari(''); };
  const dokun = (i: number) => {
    if (!siraBende) return;
    const uyan = hedefler.get(i);
    if (uyan) {
      const biten = uyan.filter((y) => y.yol[y.yol.length - 1] === i);
      if (biten.length && ayni(biten)) { oyna(biten[0].yol); return; }
      const durak = adaylar.filter((y) => y.yol[adim] === i);
      if (durak.length) {
        if (ayni(durak)) { oyna(durak[0].yol); return; }
        setOnek([...onek, i]); setUyari(''); titret(6); return;
      }
      setUyari('Bu kareye birden çok alma yolu var: önce ara durağa dokun.'); sesCal('hata'); return;
    }
    if (oynayabilen.has(i)) { setSecili(i === secili ? null : i); setOnek([]); setUyari(''); return; }
    if (g.tahta[i] && g.renkler[ben] === g.tahta[i].toLowerCase()) sesCal('hata');
    setSecili(null); setOnek([]);
  };
  const klavye = useIzgaraKlavye({ sutun: 8, satir: 8, baslangic: 0 });
  // Ekran sırası (ters tahtada döner) ↔ kare dizini
  const kareOf = (ekran: number) => (ters ? 63 - ekran : ekran);

  const say = (r: 'b' | 's') => g.tahta.filter((k) => k && k.toLowerCase() === r).length;
  const ikon = (r: 'b' | 's') => <span className={`ds-ikon is-${r === 'b' ? 'beyaz' : 'siyah'}`} aria-hidden="true" />;
  const rakipRenk = benRenk === 'b' ? 's' : 'b';
  const sonKareler = new Set(g.son?.yol ?? []);
  const merkez = (i: number) => { const { r, c } = yer(i); return `${c * S + S / 2},${r * S + S / 2}`; };
  const onizleme = bakilan != null ? (hedefler.get(bakilan) ?? []) : [];

  return (
    <div className="tm-kok ds-kok">
      <OyuncuSerit oda={oda} id={rakip} isaret={<>{ikon(rakipRenk)} {rakipRenk === 'b' ? 'Beyaz' : 'Siyah'}</>} sag={<small>{say(rakipRenk)} taş</small>} />
      <div className="ds-sahne">
        <svg className="ds-tahta" viewBox={`-14 -14 ${8 * S + 28} ${8 * S + 28}`} role="grid" aria-label="Dama tahtası" onMouseLeave={() => setBakilan(null)}>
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
                {onek.includes(i) && <rect x={x + 10} y={y + 10} width={S - 20} height={S - 20} rx="8" className="ds-secili is-durak" />}
                {secili == null && zorunlu && oynayabilen.has(i) && <circle cx={x + S / 2} cy={y + S / 2} r={S * 0.44} className="ds-zorunlu" />}
                {hedef && <circle cx={x + S / 2} cy={y + S / 2} r={S * 0.14} className="ds-hedef" />}
              </g>
            );
          })}
          {/* Alma yolu önizlemesi: üstüne gelinen / odaklanan hedefe giden yol(lar) */}
          {secili != null && onizleme.map((y, j) => (
            <polyline key={j} points={y.yol.map(merkez).join(' ')} className="ds-yol" />
          ))}
          {secili != null && onizleme.map((y) => y.al.map((a) => { const { r, c } = yer(a); return <circle key={`a${a}`} cx={c * S + S / 2} cy={r * S + S / 2} r={S * 0.2} className="ds-yol-al" />; }))}
          {Array.from({ length: 64 }, (_, ekran) => {
            const i = kareOf(ekran), { r, c } = yer(i), k = g.tahta[i], hedef = hedefler.has(i);
            const kp = klavye.hucre(ekran, () => dokun(i));
            const yollar = hedefler.get(i);
            return (
              <rect key={`d${i}`} x={c * S} y={r * S} width={S} height={S} fill="transparent" role="gridcell" className="tm-hucre"
                aria-label={`${ad(i)}${k ? (k.toLowerCase() === 'b' ? ' beyaz' : ' siyah') + (k === 'B' || k === 'S' ? ' dama' : ' taş') : ' boş'}${secili === i ? ', seçili' : ''}${hedef ? `, gidilebilir${yollar?.[0].al.length ? `: ${yollar[0].al.length} taş alır, yol ${yollar[0].yol.map(ad).join('-')}` : ''}` : ''}`}
                style={{ cursor: siraBende && (hedef || oynayabilen.has(i)) ? 'pointer' : 'default' }}
                tabIndex={kp.tabIndex} ref={kp.ref} onKeyDown={kp.onKeyDown} onClick={kp.onClick}
                onFocus={() => { kp.onFocus(); setBakilan(i); }} onMouseEnter={() => setBakilan(i)} />
            );
          })}
        </svg>
      </div>
      <OyuncuSerit oda={oda} id={ben} alt isaret={<>{ikon(benRenk)} {benRenk === 'b' ? 'Beyaz' : 'Siyah'}</>} sag={<small>{say(benRenk)} taş</small>} />
      {oyuncu && (
        <div className="tm-eylem">
          <p className="tm-not" aria-live="polite">{g.bitti ? (g.aciklama ?? 'Oyun bitti.') : uyari ? uyari : siraBende ? (onek.length ? 'Sıradaki durağa ya da bitiş karesine dokun.' : zorunlu && secili == null ? `Alma zorunlu: ${yasal[0].al.length} taş alan hamleyi oyna.` : secili == null ? 'Oynatmak istediğin taşa dokun.' : 'Gideceği kareye dokun.') : 'Rakip düşünüyor…'}</p>
          {(oda.geriAl ?? 0) > 0 && <button type="button" className="mk-dugme is-soluk" disabled={!siraBende} onClick={() => masa.geriAl()} aria-label="Son hamleni geri al" title="Son hamleni (ve botun yanıtını) geri al"><RotateCcw size={18} /></button>}
          <button type="button" className="mk-dugme is-soluk" disabled={!etkin} onClick={() => setTeslim(true)} aria-label="Teslim ol" title="Teslim ol"><Flag size={18} /></button>
        </div>
      )}
      <Onay ac={teslim} kapat={() => setTeslim(false)} baslik="Teslim ol" onayAd="Teslim ol" tehlike onay={() => masa.hamle({ t: 'teslim' })} metin="Bu eli rakibe bırakırsın." />
    </div>
  );
}
