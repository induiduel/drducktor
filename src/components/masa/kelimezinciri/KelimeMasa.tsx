/**
 * Kelime Zinciri masası: harf rozeti, kısalan süre çubuğu, canlar, zincir akışı, yazı kutusu ve sözlük dışı kelime oylaması.
 */
import { KELIME_KONULARI } from '../../../services/masa/tipler';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Asterisk, Check, Heart, Send, X } from 'lucide-react';
import { KonuIkon } from './konuIkon';
import type { OdaGorunum } from '../../../services/masa/tipler';
import { masa, useMasa } from '../../../services/masa/istemci';
import { ilkKatla, sonHarf, type KelimeGorunum } from '../../../services/masa/motor/kelimeZinciri';
import { sesCal, titret } from '../ortak';
import { Avatar, sadeAd } from '../kabukOrtak';
import '../../../styles/masa/kelimezinciri.css';

export default function KelimeMasa({ oda }: { oda: OdaGorunum }) {
  const g = (oda.oyun as unknown as KelimeGorunum | undefined)?.tur === 'kelimezinciri' ? (oda.oyun as unknown as KelimeGorunum) : null;
  if (!g) return null;
  return <Masa oda={oda} g={g} />;
}

function useKalanMs(bitis: number) {
  const [simdi, setSimdi] = useState(() => masa.sunucuSaat());
  useEffect(() => { const t = setInterval(() => setSimdi(masa.sunucuSaat()), 100); return () => clearInterval(t); }, [bitis]);
  return Math.max(0, bitis - simdi);
}

function Masa({ oda, g }: { oda: OdaGorunum; g: KelimeGorunum }) {
  const { hata } = useMasa();
  const oy = useMemo(() => Object.fromEntries(oda.oyuncular.map((o) => [o.id, o])), [oda.oyuncular]);
  const ad = (id?: string | null) => (id ? (id === oda.ben ? 'Sen' : sadeAd(oy[id]?.ad || '?')) : '');
  const ben = oda.ben;
  const kalanMs = useKalanMs(g.bitis);
  const kalan = Math.ceil(kalanMs / 1000);
  const siraBende = g.asama === 'yaz' && g.sira === ben && oda.asama === 'oyun' && !oda.durdu;
  const [yazi, setYazi] = useState('');
  const giris = useRef<HTMLInputElement>(null);
  const akis = useRef<HTMLOListElement>(null);
  const [sars, setSars] = useState(0);

  useEffect(() => masa.olayDinle((olaylar) => {
    for (const o of olaylar) {
      if (o.t === 'sira' && o.o === ben) { sesCal('sira'); titret(15); }
      else if (o.t === 'kelime') sesCal(o.uzun ? 'kazan' : 'birak');
      else if (o.t === 'canKaybetti') { sesCal(o.o === ben ? 'kaybet' : 'ceza'); if (o.o === ben) titret([40, 40, 40]); }
      else if (o.t === 'oylama') sesCal('dagit');
    }
  }), [ben]);
  useEffect(() => {
    if (!siraBende) return;
    setYazi('');
    const t = setTimeout(() => giris.current?.focus(), 50);
    return () => clearTimeout(t);
  }, [siraBende, g.harf, g.zincir.length]);
  useEffect(() => { akis.current?.scrollTo({ top: akis.current.scrollHeight, behavior: 'smooth' }); }, [g.zincir.length]);
  const sonHata = useRef(hata?.at ?? 0);
  useEffect(() => { if (hata && hata.at !== sonHata.current) { sonHata.current = hata.at; setSars((n) => n + 1); titret(30); } }, [hata]);
  useEffect(() => { if (!sars) return; const t = setTimeout(() => setSars(0), 320); return () => clearTimeout(t); }, [sars]);
  // Son saniyeler tıkırtısı
  const sonTik = useRef(0);
  useEffect(() => { if (siraBende && kalan <= 3 && kalan > 0 && sonTik.current !== kalan) { sonTik.current = kalan; sesCal('tas'); } }, [kalan, siraBende]);

  const gonder = (e?: React.FormEvent) => {
    e?.preventDefault();
    const k = yazi.trim();
    if (!k || !siraBende) return;
    masa.hamle({ t: 'kelime', kelime: k } as never);
  };
  const harf = (g.harf ?? '').toLocaleUpperCase('tr-TR');
  const konu = KELIME_KONULARI.find((k) => k.id === g.konu);
  const harfYazi = g.harf ? `“${harf}” ile başlayan` : 'herhangi bir harfle başlayan';
  const yuzde = g.sure > 0 ? Math.min(100, (kalanMs / (g.sure * 1000)) * 100) : 0;
  const yanlisHarf = !!yazi && !!g.harf && ilkKatla(yazi.toLocaleLowerCase('tr-TR')[0]) !== ilkKatla(g.harf);

  return (
    <div className="kz">
      <ul className="kz-oyuncular">
        {g.oyuncular.map((p) => (
          <li key={p.id} className={`${p.id === g.sira ? 'is-sira' : ''}${p.elendi ? ' is-elendi' : ''}`}>
            <Avatar ad={oy[p.id]?.ad || '?'} foto={oy[p.id]?.foto} bot={oy[p.id]?.bot} id={p.id} boy={34} tac={g.kazanan === p.id} />
            <span className="kz-ad">{ad(p.id)}</span>
            <span className="kz-can" aria-label={`${p.can} can`}>{Array.from({ length: g.maxCan }, (_, i) => <Heart key={i} size={13} className={i < p.can ? 'is-dolu' : ''} aria-hidden="true" />)}</span>
            <small>{p.kelime} kelime</small>
          </li>
        ))}
      </ul>

      <section className={`kz-sahne${siraBende ? ' is-ben' : ''}`}>
        <div className={`kz-harf${g.harf ? '' : ' is-serbest'}`} aria-label={g.harf ? `Harf: ${harf}` : 'Harf serbest'}><b key={harf || 'serbest'}>{harf || <Asterisk size={28} aria-hidden="true" />}</b></div>
        <div className="kz-bilgi">
          <span role="status" aria-live="polite">{g.asama === 'bitti' ? `${ad(g.kazanan)} kazandı!` : g.asama === 'oy' ? `“${g.oylama?.kelime}” ${konu ? 'konu listesinde' : 'sözlükte'} yok: oylanıyor` : siraBende ? `Sıra sende: ${harfYazi} bir ${konu ? `${konu.ad.toLocaleLowerCase('tr-TR')} kelimesi` : 'kelime'}` : `${ad(g.sira)} düşünüyor…`}</span>
          {konu && <span className="kz-konu"><KonuIkon ikon={konu.ikon} size={14} /> {konu.ad}{g.harf ? '' : ' · harf serbest'}</span>}
          {g.asama !== 'bitti' && <div className={`kz-sure${kalan <= 3 ? ' is-az' : ''}`} role="timer" aria-label={`${kalan} saniye`}><i style={{ width: `${yuzde}%` }} /><b>{kalan}</b></div>}
        </div>
      </section>

      {g.asama === 'oy' && g.oylama && (
        <section className="kz-oylama">
          <p><b>{ad(g.oylama.o)}</b> “<b>{g.oylama.kelime}</b>” dedi. {konu ? `Bu kelime “${konu.ad}” konusuna uyuyor mu?` : 'Bu bir Türkçe kelime mi?'}</p>
          {g.oylama.oyHakkim ? (
            <div className="kz-oy-dugmeler">
              <button type="button" className={`mk-dugme${g.oylama.benimOyum === true ? ' is-on' : ''}`} onClick={() => masa.hamle({ t: 'oy', kabul: true } as never)}><Check size={18} aria-hidden="true" /> Kabul</button>
              <button type="button" className={`mk-dugme kz-red${g.oylama.benimOyum === false ? ' is-on' : ''}`} onClick={() => masa.hamle({ t: 'oy', kabul: false } as never)}><X size={18} aria-hidden="true" /> Red</button>
            </div>
          ) : <small>{g.oylama.o === ben ? 'Öbür oyuncular oyluyor…' : 'Bu oylamada oyun yok.'}</small>}
          <small>{g.oylama.oyVerenler.length} oy verildi · oy yoksa kabul sayılır</small>
        </section>
      )}

      <ol className="kz-zincir" ref={akis} aria-label="Kelime zinciri">
        {g.zincir.map((k, i) => (
          <li key={i} className={`${k.ret ? 'is-ret' : ''}${!k.sozlukte && !k.ret ? ' is-oylu' : ''}`}>
            <span className="kz-z-ad">{ad(k.o)}</span>
            <b>{k.ret ? k.kelime : <><span className="kz-ilk">{k.kelime[0]}</span>{k.kelime.slice(1, -1)}<span className="kz-son">{k.kelime.length > 1 ? k.kelime.slice(-1) : ''}</span></>}</b>
            {k.ret && <small>reddedildi</small>}
            {!k.sozlukte && !k.ret && <small>oyla kabul</small>}
          </li>
        ))}
        {!g.zincir.length && <li className="kz-bos">İlk kelime {g.harf ? `“${harf}” ile başlasın` : 'herhangi bir harfle başlayabilir'}{konu ? ` · konu: ${konu.ad}` : ''}.</li>}
      </ol>

      {siraBende && (
        <form className={`kz-yaz${sars ? ' is-sars' : ''}`} onSubmit={gonder}>
          <input ref={giris} className={`mk-giris${yanlisHarf ? ' is-hatali' : ''}`} value={yazi} onChange={(e) => setYazi(e.target.value.replace(/\s/g, ''))} maxLength={30}
            placeholder={g.harf ? `${harf}…` : 'Kelime…'} aria-label={g.harf ? `${harf} ile başlayan kelime` : 'Kelime'} autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="send" />
          <button type="submit" className="mk-dugme mk-dugme--birincil" disabled={!yazi.trim() || yanlisHarf}><Send size={18} aria-hidden="true" /> Gönder</button>
        </form>
      )}
      {siraBende && yazi.length >= 3 && !yanlisHarf && <p className="kz-not">Sonraki oyuncu “{sonHarf(yazi).toLocaleUpperCase('tr-TR')}” ile başlayacak.</p>}
    </div>
  );
}
