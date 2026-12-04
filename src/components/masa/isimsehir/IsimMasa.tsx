/**
 * İsim Şehir masası. Yazma: büyük harf, kategori başına kutu (Enter sonraki kutuya), yazdıkça sessizce kaydedilir,
 * "Bitti!" düğmesi. İtiraz: cevaplar kategori kategori; listeyle denetlenenler kendiliğinden ✓/✗, diğerlerine dokunarak itiraz.
 * Gösterim: puanlı tablo. Kurallar motor/isimsehir.ts.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Flag, Hand, X } from 'lucide-react';
import type { IsimGorunum, OdaGorunum } from '../../../services/masa/tipler';
import { masa } from '../../../services/masa/istemci';
import { sesCal, titret } from '../ortak';
import { sadeAd } from '../kabukOrtak';
import { useOyunAyar } from '../../../oyunlar/ayarlar';
import { anlat } from '../../../ses/anlatici';
import '../../../styles/masa/isimsehir.css';

export default function IsimMasa({ oda }: { oda: OdaGorunum }) {
  const g = oda.oyun?.tur === 'isimsehir' ? (oda.oyun as IsimGorunum) : null;
  if (!g) return null;
  return <Masa oda={oda} g={g} />;
}

function useKalan(bitis: number) {
  const [simdi, setSimdi] = useState(() => masa.sunucuSaat());
  useEffect(() => { const t = setInterval(() => setSimdi(masa.sunucuSaat()), 250); return () => clearInterval(t); }, [bitis]);
  return Math.max(0, Math.ceil((bitis - simdi) / 1000));
}

function Masa({ oda, g }: { oda: OdaGorunum; g: IsimGorunum }) {
  const ad = useMemo(() => Object.fromEntries(oda.oyuncular.map((o) => [o.id, sadeAd(o.ad)])), [oda.oyuncular]);
  const kalan = useKalan(g.bitis);
  useEffect(() => masa.olayDinle((olaylar) => {
    for (const o of olaylar) {
      if (o.t === 'yeniHarf') { sesCal('dagit'); titret(15); void anlat(`isim.harf.${String(o.harf)}`, 500); }
      else if (o.t === 'bittiDedi') { sesCal('uno'); void anlat('isim.bitti'); }
      else if (o.t === 'itirazBasladi') { sesCal('sira'); void anlat('isim.itiraz'); }
      else if (o.t === 'puanlandi') { sesCal('kazan'); void anlat('isim.puan'); }
    }
  }), []);
  useEffect(() => { if (g.asama === 'yaz' && kalan > 0 && kalan <= 5) sesCal('tas'); }, [kalan, g.asama]);

  return (
    <div className="is">
      <header className="is-ust">
        <span className="is-harf" aria-label={`Harf ${g.harf}`}>{g.harf}</span>
        <div className="is-bilgi" aria-live="polite">
          <b>{g.asama === 'yaz' ? `“${g.harf}” ile başlayan kelimeler yaz` : g.asama === 'itiraz' ? 'Cevapları kontrol et: yanlışsa itiraz et' : g.asama === 'goster' ? 'Bu turun puanları' : 'Oyun bitti'}</b>
          <small>Tur {g.no}/{g.turSayisi}{g.bittiDiyen ? ` · ${ad[g.bittiDiyen]} “Bitti!” dedi` : ''}</small>
        </div>
        {g.asama !== 'bitti' && <span className={`is-sn${kalan <= 10 ? ' is-az' : ''}`} role="timer" aria-label={`${kalan} saniye`}>{kalan}</span>}
      </header>
      {g.asama === 'yaz' && <YazForm g={g} oyuncu={g.oyuncular.includes(oda.ben)} />}
      {g.asama === 'yaz' && <p className="is-dolu">Bitirenler: {g.dolduran.length ? g.dolduran.map((o) => ad[o]).join(', ') : '—'}</p>}
      {g.asama === 'itiraz' && g.cevaplar && <Itiraz g={g} ben={oda.ben} ad={ad} />}
      {(g.asama === 'goster' || g.asama === 'bitti') && g.tablo && <Tablo g={g} ad={ad} ben={oda.ben} />}
    </div>
  );
}

function YazForm({ g, oyuncu }: { g: IsimGorunum; oyuncu: boolean }) {
  const ayar = useOyunAyar('isimsehir');
  const [c, setC] = useState<Record<string, string>>(() => g.benim || {});
  const kutular = useRef<(HTMLInputElement | null)[]>([]);
  const zaman = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { setC(g.benim || {}); kutular.current[0]?.focus(); }, [g.harf, g.no]); // eslint-disable-line react-hooks/exhaustive-deps
  const yaz = (k: string, v: string) => {
    const yeni = { ...c, [k]: v };
    setC(yeni);
    if (zaman.current) clearTimeout(zaman.current);
    zaman.current = setTimeout(() => masa.hamle({ t: 'yaz', cevaplar: yeni }), 450);
  };
  useEffect(() => () => { if (zaman.current) clearTimeout(zaman.current); }, []);
  const hepsi = g.kategoriler.every((k) => (c[k.id] || '').trim());
  const harfUymuyor = (v: string) => v.trim() !== '' && v.trim().charAt(0).toLocaleUpperCase('tr-TR') !== g.harf;
  return (
    <form className="is-form" onSubmit={(e) => { e.preventDefault(); if (hepsi) { masa.hamle({ t: 'yaz', cevaplar: c }); setTimeout(() => masa.hamle({ t: 'bitti' }), 60); } }}>
      {g.kategoriler.map((k, i) => (
        <label key={k.id} className={`is-kutu${harfUymuyor(c[k.id] || '') ? ' is-uyari' : ''}`}>
          <span>{k.ad}</span>
          <input ref={(el) => { kutular.current[i] = el; }} className="mk-giris" value={c[k.id] || ''} maxLength={30} disabled={!oyuncu} autoComplete="off" autoCorrect="off" spellCheck={false}
            enterKeyHint={i === g.kategoriler.length - 1 ? 'done' : 'next'} placeholder={`${g.harf}…`}
            onChange={(e) => yaz(k.id, e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && ayar.sonrakiKutu && i < g.kategoriler.length - 1) { e.preventDefault(); kutular.current[i + 1]?.focus(); } }} />
          {harfUymuyor(c[k.id] || '') && <small>“{g.harf}” ile başlamalı</small>}
        </label>
      ))}
      {oyuncu && <button type="submit" className="mk-dugme is-ana is-buyuk" disabled={!hepsi || !!g.bittiDiyen}><Flag size={18} /> Bitti!</button>}
    </form>
  );
}

function Itiraz({ g, ben, ad }: { g: IsimGorunum; ben: string; ad: Record<string, string> }) {
  return (
    <div className="is-kategoriler">
      {g.kategoriler.map((k, ki) => (
        <section key={k.id} className="is-kat">
          <h3>{k.ad}{k.liste && <small>listeyle denetlenir</small>}</h3>
          <ul>
            {g.cevaplar!.map(({ o, satir }) => {
              const s = satir[ki];
              const benim = o === ben;
              const itirazEdilir = !benim && !s.oto && !k.liste && g.oyuncular.includes(ben);
              return (
                <li key={o} className={s.oto ? 'is-gecersiz' : s.liste ? 'is-gecerli' : ''}>
                  <span className="is-kim">{ad[o]}</span>
                  <span className="is-metin">{s.metin || '—'}</span>
                  {s.oto ? <em><X size={14} /> {s.oto}</em> : s.liste ? <em><Check size={14} /></em> : null}
                  {itirazEdilir && (
                    <button type="button" className={`is-itiraz${s.benItiraz ? ' is-on' : ''}`} aria-pressed={s.benItiraz} onClick={() => masa.hamle({ t: 'itiraz', hedef: o, kat: k.id })} aria-label={`${ad[o]}: ${s.metin} — itiraz et`}>
                      <Hand size={14} /> {s.itiraz > 0 ? s.itiraz : ''}
                    </button>
                  )}
                  {!itirazEdilir && s.itiraz > 0 && <em className="is-sayi">{s.itiraz} itiraz</em>}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <p className="is-not">Diğer oyuncuların yarısından çoğu itiraz ederse cevap geçersiz sayılır. Şehir ve ülke kendiliğinden denetlenir.</p>
    </div>
  );
}

function Tablo({ g, ad, ben }: { g: IsimGorunum; ad: Record<string, string>; ben: string }) {
  const sirali = [...g.oyuncular].sort((a, b) => (g.puan[b] || 0) - (g.puan[a] || 0));
  const tur = Object.fromEntries(g.oyuncular.map((o) => [o, g.tablo!.filter((x) => x.o === o).reduce((t, x) => t + x.puan, 0) + (g.bittiSonuc?.o === o ? g.bittiSonuc.puan : 0)]));
  return (
    <div className="is-kategoriler">
      {g.bittiSonuc && (
        <p className={`is-bitti-sonuc${g.bittiSonuc.puan > 0 ? ' is-iyi' : ' is-kotu'}`} role="status">
          {ad[g.bittiSonuc.o]} “Bitti!” dedi: {g.bittiSonuc.puan > 0 ? `bütün cevapları geçerli, +${g.bittiSonuc.puan}` : `geçersiz cevabı var, ${g.bittiSonuc.puan}`}
        </p>
      )}
      {g.kategoriler.map((k) => (
        <section key={k.id} className="is-kat">
          <h3>{k.ad}</h3>
          <ul>{g.tablo!.filter((x) => x.kat === k.id).map((x) => (
            <li key={x.o} className={x.gecerli ? '' : 'is-gecersiz'}>
              <span className="is-kim">{ad[x.o]}</span><span className="is-metin">{x.metin || '—'}</span>
              {x.neden && <em>{x.neden}</em>}<b className={`is-puan p${x.puan}`}>{x.puan}</b>
            </li>
          ))}</ul>
        </section>
      ))}
      <ol className="is-toplam" aria-label="Toplam puan">
        {sirali.map((o, i) => <li key={o} className={o === ben ? 'is-ben' : ''}><i>{i + 1}</i><span>{ad[o]}</span><small>{tur[o] >= 0 ? '+' : ''}{tur[o]}</small><b>{g.puan[o] || 0}</b></li>)}
      </ol>
    </div>
  );
}
