/**
 * Bilgi Yarışması masası: soru kartı, 4 şık (A–D; klavyede 1–4 ya da A–D) ya da sayı kutusu, süre çubuğu,
 * kim cevapladı (cevaplar gizli), açılışta doğru şık + herkesin seçimi + kazançlar, puan tablosu.
 * Kurallar motor/bilgi.ts. Erişilebilirlik: şıklar radyo grubu, süre ve sonuç aria-live.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Divide, Flame, Send, Sparkles, X } from 'lucide-react';
import type { BilgiGorunum, OdaGorunum } from '../../../services/masa/tipler';
import { masa } from '../../../services/masa/istemci';
import { sesCal, titret } from '../ortak';
import { Avatar, sadeAd } from '../kabukOrtak';
import { useOyunAyar } from '../../../oyunlar/ayarlar';
import { anlat } from '../../../ses/anlatici';
import '../../../styles/masa/bilgi.css';

const HARF = ['A', 'B', 'C', 'D'];

export default function BilgiMasa({ oda }: { oda: OdaGorunum }) {
  const g = oda.oyun?.tur === 'bilgi' ? (oda.oyun as BilgiGorunum) : null;
  if (!g) return null;
  return <Masa oda={oda} g={g} />;
}

function useKalanMs(bitis: number) {
  const [simdi, setSimdi] = useState(() => masa.sunucuSaat());
  useEffect(() => { const t = setInterval(() => setSimdi(masa.sunucuSaat()), 100); return () => clearInterval(t); }, [bitis]);
  return Math.max(0, bitis - simdi);
}

function Masa({ oda, g }: { oda: OdaGorunum; g: BilgiGorunum }) {
  const oy = useMemo(() => Object.fromEntries(oda.oyuncular.map((o) => [o.id, o])), [oda.oyuncular]);
  const ad = (id: string) => sadeAd(oy[id]?.ad || '?');
  const ayar = useOyunAyar('bilgi');
  const kalan = useKalanMs(g.bitis);
  const sn = Math.ceil(kalan / 1000);
  const oyuncu = g.oyuncular.includes(oda.ben);
  const [secim, setSecim] = useState<number | null>(null);
  const [sayi, setSayi] = useState('');
  const acik = g.asama !== 'soru';
  const cevapladim = !!g.benim;

  useEffect(() => { setSecim(null); setSayi(''); }, [g.no]);
  useEffect(() => masa.olayDinle((olaylar, yeni) => {
    for (const o of olaylar) {
      if (o.t === 'acildi') {
        const b = yeni.oyun as BilgiGorunum;
        const k = b.kazanc?.[oda.ben] || 0;
        sesCal(k > 0 ? 'kazan' : 'hata'); if (k > 0) titret(20);
        if (b.benim) void anlat(k > 0 ? 'bilgi.dogru' : 'bilgi.yanlis', 1000);
      } else if (o.t === 'yeniSoru') { sesCal('dagit'); const b = yeni.oyun as BilgiGorunum; void anlat(b.no === b.soruSayisi ? 'bilgi.son_soru' : b.tip === 'n' ? 'bilgi.sayisal' : 'bilgi.yeni_soru', 1000); }
      else if (o.t === 'cevapladi' && o.o !== oda.ben) sesCal('tas');
    }
  }), [oda.ben]);
  useEffect(() => { if (ayar.tikirti && !acik && !cevapladim && sn > 0 && sn <= 3) sesCal('sira'); }, [sn]); // eslint-disable-line react-hooks/exhaustive-deps

  const silinen = new Set(g.silinen);
  const gonder = (i: number) => { if (acik || cevapladim || !oyuncu || silinen.has(i)) return; masa.hamle({ t: 'cevap', i }); titret(10); };
  const sik = (i: number) => { if (ayar.onayla) setSecim(i); else gonder(i); };

  // Klavye: 1–4 / A–D şık seçer (onay kipinde Enter gönderir)
  useEffect(() => {
    if (g.tip !== 'c') return;
    const dinle = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || e.metaKey || e.ctrlKey || e.altKey) return;
      const i = ['1', '2', '3', '4'].indexOf(e.key) >= 0 ? ['1', '2', '3', '4'].indexOf(e.key) : HARF.indexOf(e.key.toUpperCase());
      if (i >= 0) { e.preventDefault(); sik(i); } else if (e.key === 'Enter' && secim !== null) gonder(secim);
    };
    window.addEventListener('keydown', dinle);
    return () => window.removeEventListener('keydown', dinle);
  });

  const sirali = [...g.oyuncular].sort((a, b) => (g.puan[b] || 0) - (g.puan[a] || 0));
  const oran = Math.max(0, Math.min(1, kalan / (g.sure * 1000)));

  return (
    <div className="bd">
      <header className="bd-ust">
        <span className={`bd-no${g.final ? ' is-final' : ''}`}>{g.final ? <><Sparkles size={14} aria-hidden="true" /> Büyük final · ×2</> : `Soru ${g.no}/${g.soruSayisi}`}</span>
        <span className="bd-kat">{g.kategori}{g.tip === 'n' && ' · sayısal'}</span>
        <span className={`bd-sn${!acik && sn <= 5 ? ' is-az' : ''}`} role="timer" aria-label={`${sn} saniye`}>{acik ? '' : sn}</span>
      </header>
      <div className="bd-cubuk" aria-hidden="true"><i style={{ transform: `scaleX(${acik ? 0 : oran})` }} className={!acik && sn <= 5 ? 'is-az' : ''} /></div>

      <section className="bd-soru" aria-live="polite">
        <h2>{g.soru}</h2>
        {g.tip === 'c' && g.siklar ? (
          <div className="bd-siklar" role="radiogroup" aria-label="Şıklar">
            {g.siklar.map((s, i) => {
              const dogru = acik && g.dogru === i;
              const benimki = g.benim?.i === i;
              const secenler = acik && g.cevaplar ? Object.entries(g.cevaplar).filter(([, c]) => c.i === i).map(([o]) => o) : [];
              const silik = silinen.has(i) && !dogru;
              return (
                <button key={i} type="button" role="radio" aria-checked={benimki || secim === i} disabled={acik || cevapladim || !oyuncu || silik}
                  className={`bd-sik${dogru ? ' is-dogru' : ''}${acik && benimki && !dogru ? ' is-yanlis' : ''}${!acik && (benimki || secim === i) ? ' is-secili' : ''}${silik ? ' is-silik' : ''}`}
                  onClick={() => sik(i)} aria-label={silik ? `${HARF[i]}: %50 ile silindi` : undefined}>
                  <i className="bd-harf">{HARF[i]}</i><span>{silik && !acik ? '—' : s}</span>
                  {dogru && <Check size={20} aria-label="doğru" />}{acik && benimki && !dogru && <X size={20} aria-label="yanlış" />}
                  {secenler.length > 0 && <span className="bd-secenler">{secenler.map((o) => <Avatar key={o} ad={oy[o]?.ad || '?'} id={o} bot={oy[o]?.bot} boy={22} />)}</span>}
                </button>
              );
            })}
          </div>
        ) : (
          <SayiCevap g={g} sayi={sayi} setSayi={setSayi} kilit={acik || cevapladim || !oyuncu} ad={ad} />
        )}
        {!acik && !cevapladim && oyuncu && g.jokerler.length > 0 && (
          <div className="bd-jokerler" aria-label="Jokerler (maç başına birer)">
            {g.tip === 'c' && g.jokerler.includes('yari') && <button type="button" className="bd-joker" onClick={() => masa.hamle({ t: 'joker', j: 'yari' })} title="İki yanlış şık silinir"><Divide size={16} /> %50</button>}
            {g.jokerler.includes('cift') && !g.cift.includes(oda.ben) && <button type="button" className="bd-joker is-cift" onClick={() => masa.hamle({ t: 'joker', j: 'cift' })} title="Bu sorunun kazancı ikiye katlanır">×2</button>}
          </div>
        )}
        {!acik && g.cift.includes(oda.ben) && <p className="bd-cift-not">×2 açık: bu soruda kazancın ikiye katlanır{g.final ? ' (finalle ×4)' : ''}.</p>}
        {ayar.onayla && g.tip === 'c' && !acik && !cevapladim && oyuncu && (
          <button type="button" className="mk-dugme is-ana is-buyuk bd-gonder" disabled={secim === null} onClick={() => secim !== null && gonder(secim)}><Send size={18} /> Gönder</button>
        )}
        <p className="bd-durum" role="status">
          {acik ? (g.kazanc?.[oda.ben] ? `+${g.kazanc[oda.ben]} puan!` : oyuncu ? (g.benim ? 'Bu soruda puan yok.' : 'Süre doldu, cevap vermedin.') : '')
            : cevapladim ? `Cevabın gönderildi. ${g.cevapladi.length}/${g.oyuncular.length} kişi cevapladı.` : `${g.cevapladi.length}/${g.oyuncular.length} kişi cevapladı.`}
        </p>
      </section>

      <ol className="bd-tablo" aria-label="Puan durumu">
        {sirali.map((o, i) => (
          <li key={o} className={`${o === oda.ben ? 'is-ben' : ''}${g.cevapladi.includes(o) && !acik ? ' is-cevapladi' : ''}`}>
            <i>{i + 1}</i><Avatar ad={oy[o]?.ad || '?'} id={o} bot={oy[o]?.bot} boy={26} /><span className="bd-ad">{ad(o)}</span>
            {(g.seri[o] || 0) >= 2 && <span className="bd-seri" title={`${g.seri[o]} soru üst üste doğru`}><Flame size={13} aria-hidden="true" />{g.seri[o]}</span>}
            {acik && g.cift.includes(o) && <span className="bd-cift" title="×2 jokeri">×2</span>}
            {acik && g.kazanc?.[o] ? <em>+{g.kazanc[o]}</em> : !acik && g.cevapladi.includes(o) ? <Check size={14} aria-label="cevapladı" /> : null}
            <b>{g.puan[o] || 0}</b>
          </li>
        ))}
      </ol>
    </div>
  );
}

function SayiCevap({ g, sayi, setSayi, kilit, ad }: { g: BilgiGorunum; sayi: string; setSayi: (s: string) => void; kilit: boolean; ad: (id: string) => string }) {
  const giris = useRef<HTMLInputElement>(null);
  const acik = g.asama !== 'soru';
  const gonder = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(sayi.replace(/\./g, '').replace(',', '.'));
    if (!sayi.trim() || !Number.isFinite(n)) return;
    masa.hamle({ t: 'cevap', n });
  };
  if (acik && g.cevaplar) {
    const dogru = g.dogru ?? 0;
    const l = Object.entries(g.cevaplar).filter(([, c]) => typeof c.n === 'number').sort((a, b) => Math.abs(a[1].n! - dogru) - Math.abs(b[1].n! - dogru));
    return (
      <div className="bd-sayi-sonuc">
        <p className="bd-sayi-dogru">Doğru cevap: <b>{dogru.toLocaleString('tr-TR')}</b> {g.birim}</p>
        <ol>{l.map(([o, c]) => <li key={o}><span>{ad(o)}</span><b>{c.n!.toLocaleString('tr-TR')}</b><small>{c.n === dogru ? 'tam isabet!' : `${Math.abs(c.n! - dogru).toLocaleString('tr-TR')} fark`}</small>{g.kazanc?.[o] ? <em>+{g.kazanc[o]}</em> : null}</li>)}</ol>
      </div>
    );
  }
  return (
    <form className="bd-sayi" onSubmit={gonder}>
      <input ref={giris} className="mk-giris" inputMode="decimal" value={g.benim?.n !== undefined ? String(g.benim.n) : sayi} disabled={kilit} autoComplete="off"
        placeholder="Tahminin" aria-label={`Sayı tahmini${g.birim ? ` (${g.birim})` : ''}`} onChange={(e) => setSayi(e.target.value.replace(/[^0-9.,-]/g, ''))} />
      {g.birim && <span className="bd-birim">{g.birim}</span>}
      <button type="submit" className="mk-dugme is-ana" disabled={kilit || !sayi.trim()}><Send size={18} /> Gönder</button>
    </form>
  );
}
