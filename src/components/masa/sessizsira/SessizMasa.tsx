/**
 * Sayı Sırası masası: canlar, yıldızlar, masadaki son sayı, kendi gizli sayılarım ve tek büyük "Bırak" düğmesi.
 * Sıra yoktur; düğme her an basılabilir (motor/sessizSira.ts).
 */
import { useEffect, useMemo } from 'react';
import { Heart, Star, X } from 'lucide-react';
import type { OdaGorunum } from '../../../services/masa/tipler';
import type { SessizGorunum } from '../../../services/masa/motor/sessizSira';
import { masa } from '../../../services/masa/istemci';
import { sesCal, titret } from '../ortak';
import { Avatar, sadeAd } from '../kabukOrtak';
import '../../../styles/masa/sessizsira.css';

export default function SessizMasa({ oda }: { oda: OdaGorunum }) {
  const g = oda.oyun?.tur === 'sessizsira' ? (oda.oyun as SessizGorunum) : null;
  if (!g) return null;
  return <Masa oda={oda} g={g} />;
}

function Masa({ oda, g }: { oda: OdaGorunum; g: SessizGorunum }) {
  const oy = useMemo(() => Object.fromEntries(oda.oyuncular.map((o) => [o.id, o])), [oda.oyuncular]);
  const ad = (id: string) => sadeAd(oy[id]?.ad || '?');
  const ben = oda.ben;
  const son = g.masa[g.masa.length - 1];

  useEffect(() => masa.olayDinle((olaylar) => {
    for (const o of olaylar) {
      if (o.t === 'birakti') sesCal('birak');
      else if (o.t === 'hata') { sesCal('hata'); titret([30, 40, 30]); }
      else if (o.t === 'seviyeGecildi') sesCal('kazan');
      else if (o.t === 'seviye') sesCal('dagit');
      else if (o.t === 'elBitti') sesCal(o.kazandi ? 'kazan' : 'kaybet');
    }
  }), []);

  const oneriBende = !!g.yildizOneri && !!ben && g.yildizOneri.includes(ben);
  return (
    <div className="ss">
      <header className="ss-ust">
        <span className="ss-seviye">Seviye <b>{g.seviye}</b>/{g.sonSeviye}</span>
        <span className="ss-can" aria-label={`${g.can} can`}>{Array.from({ length: g.can }, (_, i) => <Heart key={i} size={18} fill="currentColor" aria-hidden="true" />)}</span>
        <span className="ss-yildiz" aria-label={`${g.yildiz} yıldız`}>{Array.from({ length: g.yildiz }, (_, i) => <Star key={i} size={18} fill="currentColor" aria-hidden="true" />)}</span>
      </header>

      <section className="ss-masa" aria-live="polite">
        <small>Masadaki son sayı</small>
        <b className={son ? '' : 'is-bos'}>{son ? son.k : '—'}</b>
        {son && <span>{ad(son.o)} bıraktı</span>}
        {g.masa.length > 1 && <ol className="ss-dizi" aria-label="Bu seviyede bırakılanlar">{g.masa.map((m, i) => <li key={i}>{m.k}</li>)}</ol>}
      </section>

      {g.son && <p className={`ss-bilgi${g.son.hata ? ' is-hata' : ''}`} role="status">{g.son.metin}</p>}

      <ul className="ss-oyuncular" aria-label="Oyuncuların elinde kalan sayı">
        {g.oyuncular.map((o) => (
          <li key={o} className={o === ben ? 'is-ben' : ''}>
            <Avatar ad={oy[o]?.ad || '?'} id={o} bot={oy[o]?.bot} boy={28} />
            <span>{ad(o)}</span>
            <b aria-label={`${g.kalan[o]} sayı`}>{Array.from({ length: g.kalan[o] }, (_, i) => <i key={i} />)}</b>
          </li>
        ))}
      </ul>

      {g.benim && g.asama !== 'bitti' && (
        <section className="ss-el" aria-label="Senin sayıların">
          <div className="ss-kartlar">{g.benim.map((k, i) => <span key={k} className={`ss-kart${i === 0 ? ' is-ilk' : ''}`}>{k}</span>)}{!g.benim.length && <em>Elin boş; ötekileri bekle.</em>}</div>
          <button type="button" className="mk-dugme is-ana ss-birak" disabled={g.asama !== 'oyna' || !g.benim.length} onClick={() => { titret(10); masa.hamle({ t: 'oyna' }); }}>
            {g.benim.length ? <>Bırak: <b>{g.benim[0]}</b></> : 'Bekle'}
          </button>
          {g.yildiz > 0 && g.asama === 'oyna' && (
            <div className="ss-yildiz-kutu">
              {g.yildizOneri ? (
                <>
                  <span>Yıldız önerildi ({g.yildizOneri.length}/{g.oyuncular.filter((o) => g.kalan[o] > 0).length})</span>
                  {!oneriBende && <button type="button" className="mk-dugme" onClick={() => masa.hamle({ t: 'yildiz' })}><Star size={16} /> Onayla</button>}
                  <button type="button" className="mk-dugme" onClick={() => masa.hamle({ t: 'yildizRed' })}>Vazgeç</button>
                </>
              ) : (
                <button type="button" className="mk-dugme" disabled={!g.benim.length} onClick={() => masa.hamle({ t: 'yildiz' })}><Star size={16} /> Yıldız öner</button>
              )}
            </div>
          )}
        </section>
      )}

      {g.asama === 'ara' && <p className="ss-bilgi">Yeni seviye birazdan: herkese {g.seviye + 1} sayı.</p>}
      {g.atilan.length > 0 && <p className="ss-atilan">Atılanlar: {g.atilan.map((a, i) => <span key={i}>{i > 0 && ' · '}{a.k}{a.neden === 'yildiz' ? <Star size={12} fill="currentColor" aria-label="yıldızla" /> : <X size={12} aria-label="hatayla" />}</span>)}</p>}
      {g.asama === 'bitti' && (
        <section className={`ss-sonuc${g.kazandi ? ' is-kazan' : ''}`} role="status">
          <h3>{g.kazandi ? 'Kusursuz uyum! Bütün seviyeler geçildi.' : `Canlar bitti: ${g.seviye - 1}/${g.sonSeviye} seviye geçildi.`}</h3>
        </section>
      )}
    </div>
  );
}
