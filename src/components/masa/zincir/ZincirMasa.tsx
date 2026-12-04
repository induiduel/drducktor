/** Kulaktan Kulağa Çiz masası: adım adım çiz / yaz (herkes aynı anda), sonra zincirlerin sergisi. Kurallar motor/zincir.ts. */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Heart, Send } from 'lucide-react';
import type { CizCizgi, OdaGorunum, ZincirGorunum } from '../../../services/masa/tipler';
import { masa } from '../../../services/masa/istemci';
import { sesCal, titret } from '../ortak';
import { sadeAd } from '../kabukOrtak';
import { useOyunAyar } from '../../../oyunlar/ayarlar';
import { anlat } from '../../../ses/anlatici';
import CizimTuval, { CizimGoster } from './CizimTuval';
import '../../../styles/masa/cizbil.css';
import '../../../styles/masa/zincir.css';

export default function ZincirMasa({ oda }: { oda: OdaGorunum }) {
  const g = oda.oyun?.tur === 'zincir' ? (oda.oyun as ZincirGorunum) : null;
  if (!g) return null;
  return <Masa oda={oda} g={g} />;
}

function useKalan(bitis: number) {
  const [simdi, setSimdi] = useState(() => masa.sunucuSaat());
  useEffect(() => { const t = setInterval(() => setSimdi(masa.sunucuSaat()), 250); return () => clearInterval(t); }, [bitis]);
  return Math.max(0, Math.ceil((bitis - simdi) / 1000));
}

function Masa({ oda, g }: { oda: OdaGorunum; g: ZincirGorunum }) {
  const ad = useMemo(() => Object.fromEntries(oda.oyuncular.map((o) => [o.id, sadeAd(o.ad)])), [oda.oyuncular]);
  const kalan = useKalan(g.bitis);
  const ayar = useOyunAyar('zincir');
  useEffect(() => masa.olayDinle((olaylar) => {
    for (const o of olaylar) {
      if (o.t === 'yeniAdim') { sesCal('dagit'); titret(15); void anlat(Number(o.adim) % 2 === 0 ? 'zincir.ciz' : 'zincir.yaz'); }
      else if (o.t === 'begeni' && o.o !== oda.ben) sesCal('tas');
      else if (o.t === 'sergi' || o.t === 'sergiIleri') { sesCal('kazan'); if (o.t === 'sergi') void anlat('zincir.sergi'); }
    }
  }), []);
  useEffect(() => { if (g.asama === 'adim' && !g.benTamam && kalan > 0 && kalan <= 5) sesCal('tas'); }, [kalan]); // eslint-disable-line react-hooks/exhaustive-deps
  // Sergide kendiliğinden ilerleme kapalıysa süre dolunca da sunucu ilerletir; düğme hızlandırır
  void ayar;

  return (
    <div className="zc">
      <header className="cb-ust">
        <div className="cb-kelime" aria-live="polite">
          {g.asama === 'adim' ? (g.gorev?.tip === 'ciz' ? <><small>Bunu çiz</small><b className="cb-acik">{g.gorev.metin}</b></> : g.gorev?.tip === 'yaz' ? <span className="cb-bilgi">Bu çizim ne? Yaz!</span> : <span className="cb-bilgi">İzliyorsun</span>)
            : <span className="cb-bilgi">{g.asama === 'sergi' ? `Zincir ${g.sergiNo + 1}/${g.oyuncular.length}` : 'Bütün zincirler'}</span>}
          <small>{g.asama === 'adim' ? `Adım ${g.adim}/${g.adimSayisi} · ${g.tamam.length}/${g.oyuncular.length} hazır` : ''}</small>
        </div>
        {g.asama !== 'bitti' && <div className={`cb-sure${kalan <= 10 ? ' is-az' : ''}`} role="timer" aria-label={`${kalan} saniye`}>{kalan}</div>}
      </header>
      {g.asama === 'adim' && g.gorev && (g.benTamam ? <Bekle g={g} ad={ad} /> : g.gorev.tip === 'ciz' ? <CizAdim key={`c${g.adim}`} adim={g.adim - 1} /> : <YazAdim key={`y${g.adim}`} cizim={g.gorev.cizim} />)}
      {g.sergi && <Sergi g={g} ad={ad} ben={oda.ben} />}
    </div>
  );
}

function Bekle({ g, ad }: { g: ZincirGorunum; ad: Record<string, string> }) {
  const bekleyen = g.oyuncular.filter((o) => !g.tamam.includes(o));
  return <p className="zc-bekle" role="status"><Check size={18} /> Hazırsın. Bekleniyor: {bekleyen.map((o) => ad[o]).join(', ')}</p>;
}

function CizAdim({ adim }: { adim: number }) {
  const [ilk, setIlk] = useState<CizCizgi[]>(() => { const s = masa.sonAkisTam as { id?: number; cizimler?: CizCizgi[] } | null; return s?.id === adim && s.cizimler ? s.cizimler : []; });
  useEffect(() => masa.akisDinle((m) => { if (m.t === 'akisTam') { const v = m.v as { id: number; cizimler: CizCizgi[] }; if (v.id === adim) setIlk(v.cizimler); } }), [adim]);
  const gonder = useCallback((p: { n: number; r: number; k: number; p: number[] }) => masa.akis({ id: adim, ...p }), [adim]);
  // Son çizgi parçası akıştan gitsin diye kısa gecikme; çift basış olmasın, adım değişince zamanlayıcı temizlensin
  const [gonderildi, setGonderildi] = useState(false);
  const zaman = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (zaman.current) clearTimeout(zaman.current); }, []);
  const hazir = () => {
    if (gonderildi) return;
    setGonderildi(true);
    zaman.current = setTimeout(() => masa.hamle({ t: 'tamam' }), 200);
  };
  return (
    <>
      <CizimTuval cizgiler={ilk} duzen etiket="Çizim tuvalin" gonder={gonder} geri={() => masa.hamle({ t: 'geri' })} temizle={() => masa.hamle({ t: 'temizle' })} />
      <button type="button" className="mk-dugme is-ana is-buyuk" disabled={gonderildi} onClick={hazir}><Check size={18} /> {gonderildi ? 'Gönderiliyor…' : 'Çizimim hazır'}</button>
    </>
  );
}

function YazAdim({ cizim }: { cizim: CizCizgi[] }) {
  const [metin, setMetin] = useState('');
  const gonder = (e: React.FormEvent) => { e.preventDefault(); if (metin.trim()) masa.hamle({ t: 'yaz', metin: metin.trim() }); };
  return (
    <>
      <CizimTuval cizgiler={cizim} duzen={false} etiket="Tahmin edeceğin çizim" />
      <form className="cb-tahmin" onSubmit={gonder}>
        <input className="mk-giris" autoFocus value={metin} maxLength={40} placeholder="Bu ne?" aria-label="Tahmin" autoComplete="off" onChange={(e) => setMetin(e.target.value)} />
        <button type="submit" className="mk-dugme is-ana" disabled={!metin.trim()} aria-label="Gönder"><Send size={18} /></button>
      </form>
    </>
  );
}

function Sergi({ g, ad, ben }: { g: ZincirGorunum; ad: Record<string, string>; ben: string }) {
  const zincirler = (g.asama === 'bitti' ? g.sergi! : g.sergi!.slice(-1)).map((z) => ({ z, no: g.sergi!.indexOf(z) }));
  const oyuncu = g.oyuncular.includes(ben);
  return (
    <div className="zc-sergi">
      {zincirler.map(({ z, no }) => (
        <section key={z.sahip} className="zc-zincir" aria-label={`${ad[z.sahip]} zinciri`}>
          <h3>Zincir: {ad[z.sahip]}</h3>
          <ol>
            {z.ogeler.map((x, i) => (
              <li key={i} className={`zc-oge is-${x.tip}`}>
                {x.tip === 'cizim' ? <CizimGoster cizgiler={x.cizim || []} etiket={`${ad[x.o!]} çizimi`} /> : <b>{x.metin}</b>}
                <small>{x.tip === 'kelime' ? 'Başlangıç' : `${ad[x.o!]} ${x.tip === 'cizim' ? 'çizdi' : 'yazdı'}`}</small>
                {i > 0 && (() => {
                  const b = g.begeni?.[no], n = b?.sayi[i] || 0, benim = b?.benim === i;
                  const olur = g.asama === 'sergi' && oyuncu && x.o !== ben;
                  return olur || n ? (
                    <button type="button" className={`zc-begen${benim ? ' is-on' : ''}`} disabled={!olur} aria-pressed={benim}
                      aria-label={`${benim ? 'Beğeniyi geri al' : 'Beğen'} (${n})`} onClick={() => masa.hamle({ t: 'begen', zincir: no, oge: i })}>
                      <Heart size={14} fill={benim ? 'currentColor' : 'none'} /> {n || ''}
                    </button>
                  ) : null;
                })()}
              </li>
            ))}
          </ol>
        </section>
      ))}
      {g.asama === 'sergi' && <button type="button" className="mk-dugme is-ana" onClick={() => masa.hamle({ t: 'ileri' })}>Sonraki zincir <ArrowRight size={18} /></button>}
      {g.asama === 'bitti' && <ol className="is-toplam">{[...g.oyuncular].sort((a, b) => (g.puan[b] || 0) - (g.puan[a] || 0)).map((o, i) => <li key={o}><i>{i + 1}</i><span>{ad[o]}</span><b>{g.puan[o] || 0}</b></li>)}</ol>}
    </div>
  );
}
