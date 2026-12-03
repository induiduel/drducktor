/**
 * Aynı Frekans masası: iki uç kavram, 0–100 kadran (yatay şerit). İpucu veren gizli hedefi görür ve ipucu yazar;
 * diğerleri kendi ibresini kaydırıp kilitler. Açılışta hedef, herkesin ibresi ve ortalama gösterilir (motor/frekans.ts).
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Lock, Radio, Send } from 'lucide-react';
import type { OdaGorunum } from '../../../services/masa/tipler';
import type { FrekansGorunum } from '../../../services/masa/motor/frekans';
import { masa } from '../../../services/masa/istemci';
import { sesCal, titret } from '../ortak';
import { sadeAd } from '../kabukOrtak';
import '../../../styles/masa/frekans.css';

export default function FrekansMasa({ oda }: { oda: OdaGorunum }) {
  const g = oda.oyun?.tur === 'frekans' ? (oda.oyun as FrekansGorunum) : null;
  if (!g) return null;
  return <Masa oda={oda} g={g} />;
}

function useKalan(bitis: number) {
  const [simdi, setSimdi] = useState(() => masa.sunucuSaat());
  useEffect(() => { const t = setInterval(() => setSimdi(masa.sunucuSaat()), 250); return () => clearInterval(t); }, [bitis]);
  return Math.max(0, Math.ceil((bitis - simdi) / 1000));
}

function Masa({ oda, g }: { oda: OdaGorunum; g: FrekansGorunum }) {
  const oy = useMemo(() => Object.fromEntries(oda.oyuncular.map((o) => [o.id, o])), [oda.oyuncular]);
  const ad = (id?: string | null) => (id ? sadeAd(oy[id]?.ad || '?') : '');
  const ben = oda.ben;
  const kalan = useKalan(g.bitis);
  const benVeren = g.sira === ben;
  const tahminci = !benVeren && g.oyuncular.includes(ben);
  const [ibre, setIbre] = useState(50);
  const turAnahtar = `${g.no}`;
  useEffect(() => { setIbre(50); }, [turAnahtar]);
  useEffect(() => { if (g.benimIbre != null) setIbre(g.benimIbre); }, [g.benimIbre]);

  useEffect(() => masa.olayDinle((olaylar) => {
    for (const o of olaylar) {
      if (o.t === 'sira' && o.o === ben) { sesCal('sira'); titret(15); }
      else if (o.t === 'ipucu') sesCal('dagit');
      else if (o.t === 'acildi') sesCal((o.puan as number) >= 3 ? 'kazan' : (o.puan as number) > 0 ? 'ac' : 'hata');
      else if (o.t === 'elBitti') sesCal(o.kazandi ? 'kazan' : 'kaybet');
    }
  }), [ben]);

  const acik = g.asama === 'acik' || g.asama === 'bitti';
  const gonder = () => masa.hamle({ t: 'ibre', v: ibre });
  return (
    <div className="fq">
      <header className="fq-ust">
        <span className="fq-tur">Tur {g.no}/{g.turSayisi}</span>
        <span className="fq-puan"><Radio size={16} aria-hidden="true" /> Takım: <b>{g.puan}</b>/{4 * g.turSayisi}</span>
        {g.asama !== 'bitti' && <span className={`fq-sn${kalan <= 10 ? ' is-az' : ''}`} role="timer" aria-label={`${kalan} saniye`}>{kalan}</span>}
      </header>

      <p className="fq-durum" aria-live="polite">
        {g.asama === 'ipucu' ? (benVeren ? 'Hedefi gördün: tek bir ipucu yaz.' : `${ad(g.sira)} ipucu düşünüyor…`)
          : g.asama === 'tahmin' ? <>İpucu ({ad(g.sira)}): <b className="fq-ipucu">“{g.ipucu}”</b></>
          : g.asama === 'acik' ? <>İpucu: <b className="fq-ipucu">“{g.ipucu ?? '—'}”</b> · Ortalama {g.ortalama ?? '—'} · Hedef {g.hedef} · <b>+{g.turPuan}</b></>
          : null}
      </p>

      <section className="fq-kadran" aria-label={`${g.sol} ile ${g.sag} arası kadran`}>
        <div className="fq-uclar"><b>← {g.sol}</b><b>{g.sag} →</b></div>
        <div className="fq-serit">
          {g.hedef != null && (
            <>
              <span className="fq-bant is-2" style={{ left: `${Math.max(0, g.hedef - 15)}%`, width: `${Math.min(100, g.hedef + 15) - Math.max(0, g.hedef - 15)}%` }} />
              <span className="fq-bant is-3" style={{ left: `${Math.max(0, g.hedef - 9)}%`, width: `${Math.min(100, g.hedef + 9) - Math.max(0, g.hedef - 9)}%` }} />
              <span className="fq-bant is-4" style={{ left: `${Math.max(0, g.hedef - 4)}%`, width: `${Math.min(100, g.hedef + 4) - Math.max(0, g.hedef - 4)}%` }} />
              <span className="fq-hedef" style={{ left: `${g.hedef}%` }} aria-label={`Hedef ${g.hedef}`} />
            </>
          )}
          {acik && g.ibreler && Object.entries(g.ibreler).map(([o, v]) => <span key={o} className="fq-ibre is-kisi" style={{ left: `${v}%` }} title={`${ad(o)}: ${v}`} />)}
          {acik && g.ortalama != null && <span className="fq-ibre is-ort" style={{ left: `${g.ortalama}%` }} aria-label={`Ortalama ${g.ortalama}`} />}
          {g.asama === 'tahmin' && tahminci && <span className="fq-ibre is-ben" style={{ left: `${ibre}%` }} />}
        </div>
        {g.asama === 'tahmin' && tahminci && (
          <input type="range" className="fq-range" min={0} max={100} value={ibre} disabled={g.benKilitli} aria-label="İbren"
            onChange={(e) => setIbre(Number(e.target.value))} onPointerUp={gonder} onKeyUp={gonder} />
        )}
      </section>

      {g.asama === 'ipucu' && benVeren && <IpucuKutusu />}
      {g.asama === 'tahmin' && tahminci && (
        <button type="button" className="mk-dugme is-ana fq-kilit" disabled={g.benKilitli} onClick={() => { titret(10); masa.hamle({ t: 'kilit', v: ibre }); }}>
          <Lock size={18} /> {g.benKilitli ? `Kilitlendi (${ibre})` : `Kilitle: ${ibre}`}
        </button>
      )}
      {g.asama === 'tahmin' && (
        <p className="fq-not">{g.kilitleyenler.length}/{g.oyuncular.length - 1} kilitledi{g.kilitleyenler.length ? `: ${g.kilitleyenler.map(ad).join(', ')}` : ''}. Takımın tahmini, ibrelerin ortalamasıdır.</p>
      )}

      {g.asama === 'bitti' && (
        <section className={`fq-sonuc${g.kazandi ? ' is-kazan' : ''}`} role="status">
          <h3>{g.derece}</h3>
          <p>Takım puanı {g.puan}/{4 * g.turSayisi}</p>
        </section>
      )}
      {g.gecmis.length > 0 && (
        <details className="fq-gecmis" open={g.asama === 'bitti'}>
          <summary>Turlar ({g.gecmis.length})</summary>
          <ol>{g.gecmis.map((x, i) => <li key={i}><span>{x.sol} ↔ {x.sag}</span><span>“{x.ipucu}” ({ad(x.veren)})</span><span>hedef {x.hedef} · ort. {x.ortalama ?? '—'} · <b>+{x.puan}</b></span></li>)}</ol>
        </details>
      )}
    </div>
  );
}

function IpucuKutusu() {
  const [metin, setMetin] = useState('');
  const gonder = (e: React.FormEvent) => { e.preventDefault(); if (metin.trim()) masa.hamle({ t: 'ipucu', metin: metin.trim() }); };
  return (
    <form className="fq-yaz" onSubmit={gonder}>
      <input className="mk-giris" autoFocus value={metin} maxLength={40} placeholder="Tek ipucu (uçlardaki kelimeler olmaz)" aria-label="İpucu" autoComplete="off" onChange={(e) => setMetin(e.target.value)} />
      <button type="submit" className="mk-dugme is-ana" disabled={!metin.trim()} aria-label="Gönder"><Send size={18} /></button>
    </form>
  );
}
