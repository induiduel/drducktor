/**
 * Hikâye Zinciri masası: açılış cümlesi, yazılan cümleler, benim gizli kelimelerim (yerleşenler işaretli), yazma kutusu
 * ve sonda en iyi cümle oylaması (motor/hikaye.ts).
 */
import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, Send, Vote, X } from 'lucide-react';
import type { OdaGorunum } from '../../../services/masa/tipler';
import type { HikayeGorunum } from '../../../services/masa/motor/hikaye';
import { masa } from '../../../services/masa/istemci';
import { sesCal, titret } from '../ortak';
import { sadeAd } from '../kabukOrtak';
import '../../../styles/masa/hikaye.css';

export default function HikayeMasa({ oda }: { oda: OdaGorunum }) {
  const g = oda.oyun?.tur === 'hikaye' ? (oda.oyun as HikayeGorunum) : null;
  if (!g) return null;
  return <Masa oda={oda} g={g} />;
}

function useKalan(bitis: number) {
  const [simdi, setSimdi] = useState(() => masa.sunucuSaat());
  useEffect(() => { const t = setInterval(() => setSimdi(masa.sunucuSaat()), 250); return () => clearInterval(t); }, [bitis]);
  return Math.max(0, Math.ceil((bitis - simdi) / 1000));
}

function Masa({ oda, g }: { oda: OdaGorunum; g: HikayeGorunum }) {
  const oy = useMemo(() => Object.fromEntries(oda.oyuncular.map((o) => [o.id, o])), [oda.oyuncular]);
  const ad = (id?: string | null) => (id ? sadeAd(oy[id]?.ad || '?') : '');
  const ben = oda.ben;
  const kalan = useKalan(g.bitis);

  useEffect(() => masa.olayDinle((olaylar) => {
    for (const o of olaylar) {
      if (o.t === 'sira' && o.o === ben) { sesCal('sira'); titret(15); }
      else if (o.t === 'cumle') sesCal((o.yeni as number) > 0 ? 'ac' : 'birak');
      else if (o.t === 'oylama') sesCal('dagit');
      else if (o.t === 'elBitti') sesCal(o.kazandi ? 'kazan' : 'kaybet');
    }
  }), [ben]);

  return (
    <div className="hk">
      <header className="hk-ust">
        <span className="hk-evre" aria-live="polite">{g.asama === 'yaz' ? `Cümle ${Math.min(g.cumleler.length + 1, g.toplamCumle)}/${g.toplamCumle}` : g.asama === 'oy' ? 'En iyi cümle oylaması' : 'Hikâye bitti'}</span>
        {g.asama !== 'bitti' && <span className={`hk-sn${kalan <= 10 ? ' is-az' : ''}`} role="timer" aria-label={`${kalan} saniye`}>{kalan}</span>}
      </header>

      {g.benim && (
        <section className="hk-kelimeler" aria-label="Gizli kelimelerin">
          <small>Gizli kelimelerin</small>
          {g.benim.map((k) => <span key={k.k} className={k.tamam ? 'is-tamam' : ''}>{k.tamam && <Check size={14} aria-hidden="true" />}{k.k}</span>)}
        </section>
      )}

      <article className="hk-hikaye" aria-label="Hikâye" aria-live="polite">
        <p className="hk-baslangic"><BookOpen size={16} aria-hidden="true" /> {g.baslangic}</p>
        {g.cumleler.map((c, i) => {
          const oylanir = g.asama === 'oy' && c.metin && c.o !== ben && g.oyuncular.includes(ben);
          const oyum = g.benimOyum === i;
          return (
            <p key={i} className={`hk-cumle${g.enIyi.includes(i) ? ' is-eniyi' : ''}${oyum ? ' is-oyum' : ''}`}>
              <b>{ad(c.o)}</b>
              <span>{c.metin || <em>(süre doldu)</em>}{c.yerlesen.length > 0 && <small className="hk-yerlesen"> <Check size={12} aria-label="Yerleşen kelimeler" /> {c.yerlesen.join(', ')}</small>}</span>
              {oylanir && <button type="button" className={`mk-cip${oyum ? ' is-on' : ''}`} aria-pressed={oyum} onClick={() => masa.hamle({ t: 'oy', cumle: i })}><Vote size={14} /> {oyum ? 'Oyum' : 'Oy ver'}</button>}
              {g.oylar?.[i] ? <small className="hk-oy">{g.oylar[i]} oy</small> : null}
            </p>
          );
        })}
        {g.asama === 'yaz' && <p className="hk-bekle"><b>{ad(g.sira)}</b> <span>{g.sira === ben ? 'sıra sende…' : 'yazıyor…'}</span></p>}
      </article>

      {g.asama === 'yaz' && g.sira === ben && <CumleKutusu />}
      {g.asama !== 'bitti' && (
        <ul className="hk-durum" aria-label="Yerleşen kelimeler">
          {g.oyuncular.map((o) => <li key={o}>{ad(o)}: <b>{g.yerlesen[o]}/2</b></li>)}
        </ul>
      )}
      {g.asama === 'oy' && <p className="hk-not">{g.oyVerenler.length}/{g.oyuncular.length} oy verildi. Kendi cümlene oy veremezsin.</p>}
      {g.asama === 'bitti' && (
        <section className={`hk-sonuc${g.kazandi ? ' is-kazan' : ''}`} role="status">
          <h3>{g.kazandi ? 'Bütün gizli kelimeler hikâyede!' : 'Bazı kelimeler hikâyeye giremedi.'}</h3>
          {g.kelimeler && <ul>{Object.entries(g.kelimeler).map(([o, l]) => <li key={o}>{ad(o)}: {l.map((k, j) => <span key={k.k} className={`hk-k${k.tamam ? ' is-tamam' : ''}`}>{j > 0 && ', '}{k.tamam ? <Check size={12} aria-label="Yerleşti" /> : <X size={12} aria-label="Yerleşmedi" />} {k.k}</span>)}</li>)}</ul>}
        </section>
      )}
    </div>
  );
}

function CumleKutusu() {
  const [metin, setMetin] = useState('');
  const gonder = (e: React.FormEvent) => { e.preventDefault(); if (metin.trim()) { masa.hamle({ t: 'yaz', metin: metin.trim() }); setMetin(''); } };
  return (
    <form className="hk-yaz" onSubmit={gonder}>
      <textarea className="mk-giris" autoFocus value={metin} maxLength={180} rows={2} placeholder="Hikâyeye bir cümle ekle (gizli kelimelerini doğal biçimde kullan)" aria-label="Cümle"
        onChange={(e) => setMetin(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) gonder(e); }} />
      <button type="submit" className="mk-dugme is-ana" disabled={!metin.trim()} aria-label="Gönder"><Send size={18} /></button>
    </form>
  );
}
