/**
 * Satranç masası: ahşap 8×8 tahta (SVG, dama ile ortak görünüm), dokun-seç-dokun-oyna, yasal kareler, son hamle,
 * çekilen şah, terfi seçimi, alınan taşlar, hamle kaydı ve (süreliyse) saat. Kurallar motor/satranc.ts.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Flag, Handshake, RotateCcw, X } from 'lucide-react';
import type { OdaGorunum } from '../../../services/masa/tipler';
import type { SatrancAdim, SatrancGorunum, SatrancRenk, Terfi } from '../../../services/masa/motor/satranc';
import { masa } from '../../../services/masa/istemci';
import { sesCal, titret } from '../ortak';
import { OyuncuSerit, benOyuncuMu, rakipId } from '../tahta/ortak';
import { Onay } from '../kabukOrtak';
import { useIzgaraKlavye } from '../tahtaHucre';
import { TasSekli, TasSimge } from './taslar';
import '../../../styles/masa/tahta.css';
import '../../../styles/masa/dama.css';
import '../../../styles/masa/satranc.css';

const S = 100;
const AD: Record<string, string> = { K: 'şah', Q: 'vezir', R: 'kale', B: 'fil', N: 'at', P: 'piyon' };
const renkOf = (p: string): SatrancRenk => (p === p.toUpperCase() ? 'w' : 'b');
const kareAd = (i: number) => `${String.fromCharCode(97 + (i % 8))}${8 - Math.floor(i / 8)}`;

export default function SatrancMasa({ oda }: { oda: OdaGorunum }) {
  const g = (oda.oyun as unknown as SatrancGorunum | undefined)?.tur === 'satranc' ? (oda.oyun as unknown as SatrancGorunum) : null;
  if (!g) return null;
  return <Tahta oda={oda} g={g} />;
}


/** Kalan süre; sırası gelen için yerel olarak geri sayar */
function Saat({ g, renk }: { g: SatrancGorunum; renk: SatrancRenk }) {
  const aktif = !g.bitti && g.renkler[g.sira] === renk;
  const alindi = useRef(Date.now());
  const [, setT] = useState(0);
  useEffect(() => { alindi.current = Date.now(); }, [g]);
  useEffect(() => { if (!aktif || !g.saat) return; const i = setInterval(() => setT((x) => x + 1), 250); return () => clearInterval(i); }, [aktif, g.saat]);
  if (!g.saat) return null;
  const ms = Math.max(0, g.saat.kalan[renk] - (aktif ? g.saat.gecen + (Date.now() - alindi.current) : 0));
  const sn = Math.ceil(ms / 1000);
  const metin = `${Math.floor(sn / 60)}:${String(sn % 60).padStart(2, '0')}`;
  return <span className={`tm-saat${aktif ? ' is-aktif' : ''}${aktif && ms < 20_000 ? ' is-az' : ''}`} role="timer" aria-label={`Kalan süre ${metin}`}>{metin}</span>;
}

function Alinan({ taslar }: { taslar: string[] }) {
  if (!taslar.length) return null;
  return <span className="ss-alinan" aria-label={`Alınan: ${taslar.map((p) => AD[p.toUpperCase()]).join(', ')}`}>{taslar.map((p, i) => <TasSimge key={i} p={p} boyut={18} />)}</span>;
}

function Tahta({ oda, g }: { oda: OdaGorunum; g: SatrancGorunum }) {
  const ben = oda.ben, rakip = rakipId(oda), oyuncu = benOyuncuMu(oda);
  const benRenk: SatrancRenk = g.renkler[ben] ?? 'w';
  const rakipRenk: SatrancRenk = benRenk === 'w' ? 'b' : 'w';
  const ters = benRenk === 'b';
  const etkin = oyuncu && oda.asama === 'oyun' && !oda.durdu && !g.bitti;
  const siraBende = etkin && g.sira === ben;
  const [secili, setSecili] = useState<number | null>(null);
  const [terfi, setTerfi] = useState<SatrancAdim | null>(null);
  const kayitRef = useRef<HTMLOListElement>(null);
  const terfiRef = useRef<HTMLDivElement>(null);
  const [teslim, setTeslim] = useState(false);
  const [berabere, setBerabere] = useState(false);
  const [redNot, setRedNot] = useState(false);
  // Teklifim reddedilince kısa bir not göster (bot hemen yanıtlar; bekleyen bildirim kendiliğinden kalkar)
  useEffect(() => masa.olayDinle((olaylar) => {
    for (const o of olaylar) {
      if (o.t === 'beraberlikRed' && o.o !== ben) setRedNot(true);
      if (o.t === 'beraberlikTeklif' && o.o !== ben) { sesCal('sira'); titret([20, 40, 20]); }
    }
  }), [ben]);
  useEffect(() => { if (!redNot) return; const t = setTimeout(() => setRedNot(false), 3500); return () => clearTimeout(t); }, [redNot]);
  const klavye = useIzgaraKlavye({ sutun: 8, satir: 8, baslangic: 52 });
  // Terfi seçimi açılınca ilk seçenek odaklanır; Escape seçimi kapatır, odak tahtaya döner
  useEffect(() => { if (terfi) terfiRef.current?.querySelector<HTMLButtonElement>('button')?.focus(); }, [terfi]);
  const terfiKapat = () => { const h = terfi?.h; setTerfi(null); if (h != null) klavye.git(ters ? 63 - h : h); };

  const n = g.kayit.length;
  const onceki = useRef(n);
  useEffect(() => {
    if (n > onceki.current) {
      const son = g.kayit[n - 1] ?? '';
      sesCal(son.includes('x') ? 'ac' : 'tas');
      if (son.includes('+') && g.sira === ben) titret([30, 30]);
    }
    onceki.current = n;
    setSecili(null); setTerfi(null);
    kayitRef.current?.scrollTo({ left: kayitRef.current.scrollWidth });
  }, [n]); // eslint-disable-line react-hooks/exhaustive-deps

  const yasal = siraBende ? g.yasal : [];
  const oynayabilen = useMemo(() => new Set(yasal.map((m) => m.k)), [yasal]);
  const hedefler = useMemo(() => new Set(secili == null ? [] : yasal.filter((m) => m.k === secili).map((m) => m.h)), [yasal, secili]);

  const yer = (i: number) => {
    const r = Math.floor(i / 8), c = i % 8;
    return ters ? { r: 7 - r, c: 7 - c } : { r, c };
  };
  const oyna = (m: SatrancAdim) => { masa.hamle({ t: 'oyna', k: m.k, h: m.h, ...(m.terfi ? { terfi: m.terfi } : {}) }); titret(10); setSecili(null); setTerfi(null); };
  const dokun = (i: number) => {
    if (!siraBende) return;
    setTerfi(null);
    if (secili != null && hedefler.has(i)) {
      const ms = yasal.filter((m) => m.k === secili && m.h === i);
      if (ms.length > 1) setTerfi({ k: secili, h: i }); else oyna(ms[0]);
      return;
    }
    if (oynayabilen.has(i)) { setSecili(i === secili ? null : i); return; }
    if (g.tahta[i] && renkOf(g.tahta[i]) === benRenk) sesCal('hata');
    setSecili(null);
  };

  const sonK = new Set(g.son ? [g.son.k, g.son.h] : []);
  const ikon = (r: SatrancRenk) => <span className={`ds-ikon is-${r === 'w' ? 'beyaz' : 'siyah'}`} aria-hidden="true" />;
  const teklifBende = etkin && g.teklif != null && g.teklif === rakipRenk;
  const teklifBekliyor = etkin && g.teklif != null && g.teklif === benRenk;
  const durum = g.bitti ? (g.aciklama ?? 'Oyun bitti.')
    : siraBende ? (g.sah != null ? 'Şah! Şahını kurtar.' : secili == null ? 'Oynatmak istediğin taşa dokun.' : 'Gideceği kareye dokun.')
      : g.sah != null ? 'Şah çektin. Rakip düşünüyor…' : 'Rakip düşünüyor…';

  return (
    <div className="tm-kok ds-kok">
      <OyuncuSerit oda={oda} id={rakip} isaret={<>{ikon(rakipRenk)} <Alinan taslar={g.alinan[benRenk]} /></>} sag={<Saat g={g} renk={rakipRenk} />} />
      <div className="ds-sahne">
        <svg className="ds-tahta" viewBox={`-14 -14 ${8 * S + 28} ${8 * S + 28}`} role="grid" aria-label="Satranç tahtası">
          <rect x="-14" y="-14" width={8 * S + 28} height={8 * S + 28} rx="16" className="ds-cerceve" />
          {Array.from({ length: 64 }, (_, i) => {
            const { r, c } = yer(i), x = c * S, y = r * S, p = g.tahta[i];
            const hedef = hedefler.has(i);
            return (
              <g key={i}>
                <rect x={x} y={y} width={S} height={S} className={`ds-kare ${(r + c) % 2 ? 'is-koyu' : 'is-acik'}${sonK.has(i) ? ' is-son' : ''}`} />
                {g.sah === i && <><rect x={x} y={y} width={S} height={S} className="ss-sah" /><rect x={x + 4} y={y + 4} width={S - 8} height={S - 8} rx="6" className="ss-sah-halka" /></>}
                {c === 0 && <text x={x + 6} y={y + 22} className={`ss-koord ${(r + c) % 2 ? 'is-acik' : 'is-koyu'}`}>{8 - Math.floor(i / 8)}</text>}
                {r === 7 && <text x={x + S - 6} y={y + S - 7} textAnchor="end" className={`ss-koord ${(r + c) % 2 ? 'is-acik' : 'is-koyu'}`}>{String.fromCharCode(97 + (i % 8))}</text>}
                {p && <TasSekli p={p} x={x + S / 2} y={y + S / 2} boy={S} />}
                {secili === i && <rect x={x + 3} y={y + 3} width={S - 6} height={S - 6} rx="8" className="ds-secili" />}
                {hedef && (p ? <circle cx={x + S / 2} cy={y + S / 2} r={S * 0.45} className="ss-hedef-al" /> : <circle cx={x + S / 2} cy={y + S / 2} r={S * 0.14} className="ds-hedef" />)}
              </g>
            );
          })}
          {/* Dokunma / klavye hücreleri ekran sırasında (ters tahtada oklar görünen yöne gider) */}
          {Array.from({ length: 64 }, (_, ekran) => {
            const i = ters ? 63 - ekran : ekran, { r, c } = yer(i), p = g.tahta[i], hedef = hedefler.has(i);
            return (
              <rect key={`d${i}`} x={c * S} y={r * S} width={S} height={S} fill="transparent" role="gridcell" className="tm-hucre"
                aria-label={`${kareAd(i)}${p ? ` ${renkOf(p) === 'w' ? 'beyaz' : 'siyah'} ${AD[p.toUpperCase()]}` : ' boş'}${g.sah === i ? ', şah çekili' : ''}${secili === i ? ', seçili' : ''}${hedef ? ', gidilebilir' : ''}`}
                style={{ cursor: siraBende && (hedef || oynayabilen.has(i)) ? 'pointer' : 'default' }}
                {...klavye.hucre(ekran, () => dokun(i))} />
            );
          })}
        </svg>
        {terfi && (
          <div className="ss-terfi" role="dialog" aria-label="Terfi: taş seç" ref={terfiRef}
            onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); terfiKapat(); } }}>
            {(['Q', 'R', 'B', 'N'] as Terfi[]).map((t) => (
              <button key={t} type="button" className="ss-terfi-dugme" aria-label={AD[t]} onClick={() => oyna({ ...terfi, terfi: t })}>
                <TasSimge p={benRenk === 'w' ? t : t.toLowerCase()} boyut={44} />
              </button>
            ))}
            <button type="button" className="ss-terfi-dugme is-vazgec" aria-label="Vazgeç" onClick={terfiKapat}><X size={22} /></button>
          </div>
        )}
      </div>
      <OyuncuSerit oda={oda} id={ben} alt isaret={<>{ikon(benRenk)} <Alinan taslar={g.alinan[rakipRenk]} /></>} sag={<Saat g={g} renk={benRenk} />} />
      {n > 0 && (
        <ol className="ss-kayit" ref={kayitRef} aria-label="Hamle kaydı">
          {Array.from({ length: Math.ceil(n / 2) }, (_, k) => (
            <li key={k}><b>{k + 1}.</b> {g.kayit[2 * k]} {g.kayit[2 * k + 1] ?? ''}</li>
          ))}
        </ol>
      )}
      {teklifBende && (
        <div className="ss-teklif" role="alert">
          <span><Handshake size={18} aria-hidden="true" /> Rakibin beraberlik teklif ediyor.</span>
          <button type="button" className="mk-dugme is-ana" onClick={() => masa.hamle({ t: 'beraberlikKabul' })}><Check size={16} aria-hidden="true" /> Kabul</button>
          <button type="button" className="mk-dugme is-acik" onClick={() => masa.hamle({ t: 'beraberlikRed' })}><X size={16} aria-hidden="true" /> Reddet</button>
        </div>
      )}
      {redNot && !teklifBekliyor && <p className="ss-teklif is-bekliyor" role="status">Rakibin beraberlik teklifini reddetti.</p>}
      {teklifBekliyor && <p className="ss-teklif is-bekliyor" role="status">Beraberlik teklifin rakibe iletildi. Hamle yapmaya devam edebilirsin.</p>}
      {oyuncu && (
        <div className="tm-eylem">
          <p className={`tm-not${!g.bitti && siraBende && g.sah != null ? ' is-uyari' : ''}`} aria-live="polite">{durum}</p>
          {(oda.geriAl ?? 0) > 0 && <button type="button" className="mk-dugme is-soluk" disabled={!siraBende} onClick={() => masa.geriAl()} aria-label="Son hamleni geri al" title="Son hamleni (ve botun yanıtını) geri al"><RotateCcw size={18} /></button>}
          <button type="button" className="mk-dugme is-soluk" disabled={!etkin || !g.teklifEdebilir} onClick={() => setBerabere(true)} aria-label="Berabere teklif et"
            title={g.teklifEdebilir ? 'Berabere teklif et' : 'Beraberliği kendi sıranda teklif edebilirsin (birkaç hamlede bir)'}><Handshake size={18} /></button>
          <button type="button" className="mk-dugme is-soluk" disabled={!etkin} onClick={() => setTeslim(true)} aria-label="Teslim ol" title="Teslim ol"><Flag size={18} /></button>
        </div>
      )}
      <Onay ac={berabere} kapat={() => setBerabere(false)} baslik="Berabere teklif et" onayAd="Teklif et" onay={() => masa.hamle({ t: 'beraberlikTeklif' })} metin="Rakibin kabul ederse oyun berabere biter. Reddederse birkaç hamle sonra yeniden teklif edebilirsin." />
      <Onay ac={teslim} kapat={() => setTeslim(false)} baslik="Teslim ol" onayAd="Teslim ol" tehlike onay={() => masa.hamle({ t: 'teslim' })} metin="Bu eli rakibe bırakırsın." />
    </div>
  );
}
