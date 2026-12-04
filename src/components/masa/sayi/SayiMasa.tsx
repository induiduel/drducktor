/**
 * Sayı Tahmin masası: önce gizli sayını seçersin, sonra sırayla tahmin. Her tahminin yanında +/− ipucu.
 * Rakamlara dokunarak not alabilirsin (eledim / var): yalnız senin ekranında. Kurallar motor/sayi.ts.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Delete, Flag, Lock, Pencil, RotateCcw, Send } from 'lucide-react';
import type { OdaGorunum, SayiGorunum, SayiTahmin } from '../../../services/masa/tipler';
import { masa } from '../../../services/masa/istemci';
import { sesCal, titret } from '../ortak';
import { OyuncuSerit, benOyuncuMu, rakipId } from '../tahta/ortak';
import { Onay } from '../kabukOrtak';
import '../../../styles/masa/tahta.css';
import '../../../styles/masa/ikili.css';

export default function SayiMasa({ oda }: { oda: OdaGorunum }) {
  const g = oda.oyun?.tur === 'sayi' ? (oda.oyun as SayiGorunum) : null;
  if (!g) return null;
  return <Masa oda={oda} g={g} />;
}

const gecerli = (s: string) => /^[1-9]\d{3}$/.test(s) && new Set(s).size === 4;

function Ipucu({ t }: { t: SayiTahmin }) {
  return (
    <span className="ik-sy-ipucu" aria-label={`${t.arti} artı, ${t.eksi} eksi`}>
      {t.arti === 0 && t.eksi === 0 ? <i className="is-sifir">0</i> : <>
        {t.arti > 0 && <i className="is-arti">+{t.arti}</i>}
        {t.eksi > 0 && <i className="is-eksi">−{t.eksi}</i>}
      </>}
    </span>
  );
}

function Liste({ baslik, l, bos }: { baslik: ReactNode; l: SayiTahmin[]; bos: string }) {
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => { ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: 'smooth' }); }, [l.length]);
  return (
    <section className="ik-sy-liste">
      <h3>{baslik}</h3>
      <ol ref={ref}>
        {l.length ? l.map((t, i) => (
          <li key={i} className={t.arti === 4 ? 'is-buldu' : ''}><small>{i + 1}</small><b>{t.sayi}</b><Ipucu t={t} /></li>
        )) : <li className="is-bos">{bos}</li>}
      </ol>
    </section>
  );
}

function Masa({ oda, g }: { oda: OdaGorunum; g: SayiGorunum }) {
  const ben = oda.ben, rakip = rakipId(oda), oyuncu = benOyuncuMu(oda);
  const etkin = oyuncu && oda.asama === 'oyun' && !oda.durdu && !g.bitti;
  const secimde = etkin && g.asama === 'secim' && !g.secti[ben];
  const siraBende = etkin && g.asama === 'tahmin' && g.sira === ben;
  const yazabilir = secimde || siraBende;
  const [giris, setGiris] = useState('');
  // Not: rakam → 0 yok, 1 eledim, 2 var
  const [notlar, setNotlar] = useState<Record<string, 1 | 2>>({});
  const [notKip, setNotKip] = useState(false);
  const [teslim, setTeslim] = useState(false);
  const [uyari, setUyari] = useState('');

  const benim = g.tahminler.filter((t) => t.o === ben), onun = g.tahminler.filter((t) => t.o !== ben);
  const sayi = g.tahminler.length;
  const onceki = useRef(sayi);
  useEffect(() => {
    if (sayi > onceki.current) { const s = g.tahminler[sayi - 1]; sesCal(s.arti === 4 ? 'kazan' : 'tas'); }
    onceki.current = sayi;
  }, [sayi]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setGiris(''); }, [g.asama, g.elNo]);
  useEffect(() => { setNotlar({}); }, [g.elNo]);

  const bas = (r: string) => {
    if (notKip) { setNotlar((n) => { const v = n[r]; const y = { ...n }; if (!v) y[r] = 1; else if (v === 1) y[r] = 2; else delete y[r]; return y; }); return; }
    if (!yazabilir || giris.length >= 4 || giris.includes(r) || (r === '0' && !giris)) { sesCal('hata'); return; }
    setGiris(giris + r); setUyari(''); titret(6);
  };
  const yineleme = siraBende && giris.length === 4 && benim.some((t) => t.sayi === giris);
  const gonder = () => {
    if (!gecerli(giris)) { sesCal('hata'); return; }
    if (yineleme) { sesCal('hata'); setUyari(`${giris} sayısını zaten denedin. Başka bir sayı yaz.`); return; }
    setUyari('');
    masa.hamle(secimde ? { t: 'sec', sayi: giris } : { t: 'tahmin', sayi: giris });
    setGiris('');
  };
  useEffect(() => {
    if (!yazabilir) return;
    const k = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (/^\d$/.test(e.key)) bas(e.key);
      else if (e.key === 'Backspace') setGiris((s) => s.slice(0, -1));
      else if (e.key === 'Enter') gonder();
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });

  const durum = g.bitti ? 'El bitti.'
    : g.asama === 'secim' ? (g.secti[ben] ? 'Rakibin sayısını seçmesi bekleniyor…' : oyuncu ? 'Gizli sayını seç: 4 farklı rakam, 0 ile başlamaz.' : 'Oyuncular sayı seçiyor…')
    : g.sonHak ? (g.sira === ben ? 'Rakip buldu! Son hakkın: bulursan berabere.' : 'Buldun! Rakibin son hakkı…')
    : siraBende ? 'Rakibin sayısını tahmin et.' : 'Rakip tahmin ediyor…';

  return (
    <div className="tm-kok ik-sy">
      <OyuncuSerit oda={oda} id={rakip} sag={g.acik?.[rakip] ? <b className="ik-sy-acik">{g.acik[rakip]}</b> : <small>{onun.length}/{g.sinir}</small>} />
      <div className="ik-sy-govde">
        <Liste baslik="Senin tahminlerin" l={benim} bos={g.asama === 'secim' ? 'Henüz başlamadı' : 'İlk tahminini yap'} />
        <Liste baslik={<>Rakibin tahminleri {g.benim && <span className="ik-sy-gizli"><Lock size={12} /> {g.benim}</span>}</>} l={onun} bos="Henüz tahmin yok" />
      </div>
      <OyuncuSerit oda={oda} id={ben} alt sag={g.acik?.[ben] ? <b className="ik-sy-acik">{g.acik[ben]}</b> : <small>{benim.length}/{g.sinir}</small>} />
      {oyuncu && (
        <div className="ik-sy-alt">
          <p className={`tm-not${uyari || yineleme ? ' is-uyari' : ''}`} aria-live="polite">{uyari || (yineleme ? `${giris} sayısını zaten denedin.` : durum)}</p>
          {!g.bitti && <>
            <div className="ik-sy-giris" aria-label="Yazdığın sayı">
              {[0, 1, 2, 3].map((i) => <span key={i} className={giris[i] ? 'is-dolu' : ''}>{giris[i] || ''}</span>)}
            </div>
            <div className="ik-sy-tus" role="group" aria-label="Rakamlar">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((r) => (
                <button key={r} type="button" className={`${notlar[r] === 1 ? 'is-elendi' : notlar[r] === 2 ? 'is-var' : ''}${giris.includes(r) ? ' is-kullan' : ''}`}
                  disabled={!notKip && (!yazabilir || giris.includes(r) || (r === '0' && !giris))} onClick={() => bas(r)}
                  aria-label={`${r}${notlar[r] === 1 ? ', elendi' : notlar[r] === 2 ? ', var' : ''}${notKip ? ' (not kipi)' : ''}`}>{r}</button>
              ))}
              <button type="button" className="is-sil" disabled={notKip || !giris} onClick={() => setGiris(giris.slice(0, -1))} aria-label="Sil"><Delete size={18} /></button>
            </div>
            <div className="tm-eylem">
              <button type="button" className={`mk-dugme is-soluk${notKip ? ' is-on' : ''}`} aria-pressed={notKip} onClick={() => setNotKip(!notKip)} title="Rakamlara not al: bir dokunuş eledim, iki dokunuş var"><Pencil size={16} aria-hidden="true" /> Not</button>
              <button type="button" className="mk-dugme is-ana" disabled={!yazabilir || !gecerli(giris) || yineleme} onClick={gonder}>
                {secimde ? <><Lock size={16} /> Sayımı kilitle</> : <><Send size={16} /> Tahmin et</>}
              </button>
              {(oda.geriAl ?? 0) > 0 && <button type="button" className="mk-dugme is-soluk" disabled={!siraBende} onClick={() => masa.geriAl()} aria-label="Son tahminini geri al" title="Son tahminini (ve botun yanıtını) geri al"><RotateCcw size={18} /></button>}
              <button type="button" className="mk-dugme is-soluk" disabled={!etkin} onClick={() => setTeslim(true)} aria-label="Teslim ol"><Flag size={18} /></button>
            </div>
          </>}
        </div>
      )}
      <Onay ac={teslim} kapat={() => setTeslim(false)} baslik="Teslim ol" onayAd="Teslim ol" tehlike onay={() => masa.hamle({ t: 'teslim' })} metin="Bu eli rakibe bırakırsın." />
    </div>
  );
}
