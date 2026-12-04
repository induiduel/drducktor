/**
 * Yalancı masası: rakipler (kart sayısı, sıra), ortada yığın + istenen değer + son beyan, "Yalan!/Geç" düğmeleri,
 * açılışta konan kartlar ve hüküm, elindeki kartlar (dokunarak seç, "Koy"). Kurallar motor/blof.ts.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Hand, Layers, SkipForward } from 'lucide-react';
import type { OdaGorunum } from '../../../services/masa/tipler';
import { DEGER_AD, kartDeger, kartRenk, type BlofGorunum } from '../../../services/masa/motor/blof';
import { masa, useMasa } from '../../../services/masa/istemci';
import { sesCal, titret } from '../ortak';
import { Avatar } from '../kabukOrtak';
import { SureCubuk, useAd, useKalanMs } from '../yeniOrtak';

const SEMBOL = ['♠', '♥', '♦', '♣'];
const kirmizi = (k: number) => kartRenk(k) === 1 || kartRenk(k) === 2;

export default function BlofMasa({ oda }: { oda: OdaGorunum }) {
  const g = (oda.oyun as unknown as BlofGorunum | undefined)?.tur === 'blof' ? (oda.oyun as unknown as BlofGorunum) : null;
  if (!g) return null;
  return <Masa oda={oda} g={g} />;
}

function Kart({ k, secili, tikla, kucuk }: { k: number; secili?: boolean; tikla?: () => void; kucuk?: boolean }) {
  const ad = `${DEGER_AD[kartDeger(k)]}${SEMBOL[kartRenk(k)]}`;
  const ic = <><b>{DEGER_AD[kartDeger(k)]}</b><span>{SEMBOL[kartRenk(k)]}</span></>;
  const sinif = `bf-kart${kirmizi(k) ? ' is-kirmizi' : ''}${secili ? ' is-secili' : ''}${kucuk ? ' is-kucuk' : ''}`;
  return tikla
    ? <button type="button" className={sinif} aria-pressed={!!secili} aria-label={ad} onClick={tikla}>{ic}</button>
    : <span className={sinif} aria-label={ad}>{ic}</span>;
}

function Masa({ oda, g }: { oda: OdaGorunum; g: BlofGorunum }) {
  const { oy, ad } = useAd(oda);
  const kalan = useKalanMs(g.bitis);
  const [secim, setSecim] = useState<number[]>([]);
  const [bekle, setBekle] = useState(false);
  const [uyari, setUyari] = useState<{ metin: string; n: number } | null>(null);
  const { hata } = useMasa();
  const sonHata = useRef(hata?.at ?? 0);
  // Çift basışa karşı: yanıt (yeni aşama/beyan) ya da hata gelene dek itiraz düğmeleri kilitli
  useEffect(() => { setBekle(false); }, [g.asama, g.beyan?.o, g.beyan?.adet, g.yigin, g.itirazHakkim, g.gecenler.length]);
  useEffect(() => { if (hata && hata.at !== sonHata.current) { sonHata.current = hata.at; setBekle(false); } }, [hata]);
  useEffect(() => { if (!uyari) return; const t = setTimeout(() => setUyari((u) => (u?.n === uyari.n ? null : u)), 2400); return () => clearTimeout(t); }, [uyari]);
  const itiraz = (h: { t: 'yalan' } | { t: 'gec' }) => { if (bekle) return; setBekle(true); masa.hamle(h); };
  const benimSira = g.asama === 'oyna' && g.sira === oda.ben && !oda.durdu;
  const elKey = g.el.join(',');
  useEffect(() => { setSecim((s) => s.filter((k) => g.el.includes(k))); }, [elKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!benimSira) setSecim([]); }, [benimSira]);

  useEffect(() => masa.olayDinle((olaylar) => {
    for (const o of olaylar) {
      if (o.t === 'sira' && o.o === oda.ben) { sesCal('sira'); titret(15); }
      else if (o.t === 'oynadi') sesCal('birak');
      else if (o.t === 'yalanDedi') { const ben = o.alan === oda.ben; sesCal(ben ? 'kaybet' : 'ceza'); if (ben) titret([40, 40, 40]); }
    }
  }), [oda.ben]);

  const sec = (k: number) => {
    if (!secim.includes(k) && secim.length >= 4) { setUyari({ metin: 'En fazla 4 kart koyabilirsin.', n: Date.now() }); titret(20); return; }
    setSecim((s) => (s.includes(k) ? s.filter((x) => x !== k) : s.length >= 4 ? s : [...s, k]));
  };
  const koy = () => { if (!benimSira || !secim.length) return; masa.hamle({ t: 'oyna', kartlar: secim }); setSecim([]); };
  const rakipler = useMemo(() => {
    const i = g.oyuncular.findIndex((p) => p.id === oda.ben);
    return i < 0 ? g.oyuncular : [...g.oyuncular.slice(i + 1), ...g.oyuncular.slice(0, i)];
  }, [g.oyuncular, oda.ben]);
  const istenen = DEGER_AD[g.istenen];
  const a = g.acilis;

  const durum = g.asama === 'bitti' ? `${ad(g.kazanan)} elini bitirdi!`
    : g.asama === 'oyna' ? (benimSira ? `Sıra sende: 1–4 kart seç, “${istenen}” diye koy.` : `${ad(g.sira)} “${istenen}” koyacak…`)
      : g.asama === 'itiraz' && g.beyan ? `${ad(g.beyan.o)}: “${g.beyan.adet} tane ${DEGER_AD[g.beyan.deger]}”${g.itirazHakkim ? ' — inanıyor musun?' : g.beyan.o === oda.ben ? ' — itiraz bekleniyor' : ''}`
        : a ? `${ad(a.itiraz)} “Yalan!” dedi: ${a.yalan ? 'gerçekten yalanmış' : 'doğru söylüyormuş'}! ${ad(a.alan)} ${a.adet} kartı aldı.` : '';

  return (
    <div className="yo bf">
      <ul className="bf-rakipler" aria-label="Oyuncular">
        {rakipler.map((p) => (
          <li key={p.id} className={`${g.sira === p.id && g.asama !== 'bitti' ? 'is-sira' : ''}${g.gecenler.includes(p.id) ? ' is-gecti' : ''}`}>
            <Avatar ad={oy[p.id]?.ad || '?'} foto={oy[p.id]?.foto} id={p.id} bot={oy[p.id]?.bot} boy={30} tac={g.kazanan === p.id} />
            <span className="yo-ad">{ad(p.id)}</span>
            <small><Layers size={12} aria-hidden="true" /> {p.kart}</small>
          </li>
        ))}
      </ul>

      <section className={`yo-kart bf-orta${a ? (a.yalan ? ' is-yalan' : ' is-dogru') : ''}`} aria-live="polite">
        <div className="bf-yigin" aria-label={`Ortada ${g.yigin} kart`}>
          <span className="bf-deste">{g.yigin > 0 ? [...Array(Math.min(4, g.yigin))].map((_, i) => <i key={i} style={{ transform: `rotate(${(i - 1.5) * 7}deg)` }} />) : null}</span>
          <b>{g.yigin}</b><small>yığın</small>
        </div>
        <div className="bf-istenen" aria-label={`İstenen değer ${istenen}`}><small>istenen</small><b key={g.istenen}>{istenen}</b></div>
        {a && <div className="bf-acilis">{a.kartlar.map((k) => <Kart key={k} k={k} kucuk />)}</div>}
        <p className="yo-durum">{durum}</p>
        {g.asama !== 'bitti' && <SureCubuk kalanMs={kalan} sure={g.sure} etiket={g.asama === 'itiraz' ? 'İtiraz' : g.asama === 'acik' ? 'Devam' : undefined} />}
        {g.itirazHakkim && (
          <div className="bf-itiraz">
            <button type="button" className="mk-dugme is-tehlike" disabled={bekle} onClick={() => itiraz({ t: 'yalan' })}><Hand size={18} aria-hidden="true" /> Yalan!</button>
            <button type="button" className="mk-dugme is-acik" disabled={bekle} onClick={() => itiraz({ t: 'gec' })}><SkipForward size={18} aria-hidden="true" /> Geç</button>
          </div>
        )}
      </section>

      {g.gecmis.length > 0 && (
        <ol className="bf-gecmis" aria-label="Son beyanlar">
          {g.gecmis.slice(-5).map((b, i) => <li key={i} className={b.sonuc ? `is-${b.sonuc}` : ''}>{ad(b.o)}: {b.adet}×{DEGER_AD[b.deger]}{b.sonuc === 'yalan' ? ' · yalan' : b.sonuc === 'dogru' ? ' · doğru' : ''}</li>)}
        </ol>
      )}

      {g.el.length > 0 && (
        <section className="bf-el" aria-label={`Elin: ${g.el.length} kart`}>
          <div className="bf-kartlar">{g.el.map((k) => <Kart key={k} k={k} secili={secim.includes(k)} tikla={benimSira ? () => sec(k) : undefined} />)}</div>
          {uyari && <p key={uyari.n} className="bf-uyari" role="status">{uyari.metin}</p>}
          {benimSira && (
            <button type="button" className="mk-dugme mk-dugme--birincil bf-koy" disabled={!secim.length} onClick={koy}>
              {secim.length ? `${secim.length} tane “${istenen}” diye koy` : 'Kart seç'}
            </button>
          )}
        </section>
      )}
    </div>
  );
}
