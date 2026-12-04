/** Bildirimler sayfası (tuval: Bildirimler.dc.html): tür simgesi, okunmamış çizgisi, davet/istek eylemleri. */
import type React from 'react';
import { ArrowLeft, Bell, Home, Trophy, UserPlus, Clock } from 'lucide-react';
import { bildirimOkundu, useNabiz, type Bildirim } from './depo';
import { bildirimAc, zamanYaz } from './UstCubuk';
import { geri, git } from '../vitrin/yol';
import '../styles/arayuz/bildirim.css';

const TUR: Record<string, { ton: string; ikon: React.ReactNode }> = {
  davet: { ton: 'okey', ikon: <Home size={20} aria-hidden="true" /> },
  istek: { ton: 'minik', ikon: <UserPlus size={20} aria-hidden="true" /> },
  kabul: { ton: 'minik', ikon: <UserPlus size={20} aria-hidden="true" /> },
  basari: { ton: 'parti', ikon: <Trophy size={20} aria-hidden="true" /> },
};
const turu = (b: Bildirim) => (b.baglanti?.includes('masa=') ? 'davet' : b.tur);

function Satir({ b }: { b: Bildirim }) {
  const t = turu(b);
  const g = TUR[t] || { ton: 'zeka', ikon: <Clock size={20} aria-hidden="true" /> };
  return (
    <article className="bl-kart is-yeni">
      <span className="bl-ikon" data-kat={g.ton}>{g.ikon}</span>
      <div className="bl-govde">
        <b className="bl-baslik">{b.baslik}</b>
        {b.mesaj && <span className="bl-mesaj">{b.mesaj}</span>}
        <small className="bl-zaman">{zamanYaz(b.zaman)}</small>
        {t === 'davet' && (
          <div className="bl-eylem">
            <button type="button" className="a-dugme" onClick={() => void bildirimOkundu([b.id])}>Sonra</button>
            <button type="button" className="a-dugme is-ana" onClick={() => bildirimAc(b)}>Masaya katıl</button>
          </div>
        )}
        {t === 'istek' && (
          <div className="bl-eylem">
            <button type="button" className="a-dugme" onClick={() => void bildirimOkundu([b.id])}>Sonra</button>
            <button type="button" className="a-dugme is-ana is-ok" onClick={() => { void bildirimOkundu([b.id]); git('/arkadaslar'); }}>İsteği gör</button>
          </div>
        )}
        {t !== 'davet' && t !== 'istek' && b.baglanti && (
          <div className="bl-eylem"><button type="button" className="a-dugme" onClick={() => bildirimAc(b)}>Aç</button></div>
        )}
      </div>
      <span className="bl-nokta" aria-label="Okunmadı" />
    </article>
  );
}

export default function Bildirimler() {
  const { bildirimler, istek } = useNabiz();
  return (
    <main className="bl">
      <header className="bl-ust">
        <button type="button" className="a-ikon" aria-label="Geri" onClick={() => geri()}><ArrowLeft size={20} aria-hidden="true" /></button>
        <h1>Bildirimler</h1>
        {!!bildirimler.length && <button type="button" className="bl-hepsi" onClick={() => void bildirimOkundu()}>Tümünü okundu say</button>}
      </header>
      {!!istek && (
        <button type="button" className="bl-istek" onClick={() => git('/arkadaslar')}>
          <span className="bl-ikon" data-kat="minik"><UserPlus size={20} aria-hidden="true" /></span>
          <span><b>{istek} arkadaşlık isteği</b><small>Kabul etmek ya da reddetmek için dokun</small></span>
        </button>
      )}
      {!bildirimler.length ? (
        <div className="bl-bos"><Bell size={40} aria-hidden="true" /><b>Yeni bildirim yok.</b></div>
      ) : (
        <div className="bl-liste" aria-live="polite">{bildirimler.map((b) => <Satir key={b.id} b={b} />)}</div>
      )}
    </main>
  );
}
