/**
 * Kaçış Odası masası: oda adı ve öyküsü, geri sayım, bu bulmacadaki KENDİ ipucu parçalarım, kod girişi, ipucu düğmesi,
 * açılan kilitler ve son denemeler. Parçalar masa sohbetinde paylaşılır (motor/kilitli.ts).
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, KeyRound, Lightbulb, LockOpen, X } from 'lucide-react';
import type { OdaGorunum } from '../../../services/masa/tipler';
import { YANLIS_BEKLE, type KilitliGorunum } from '../../../services/masa/motor/kilitli';
import { masa } from '../../../services/masa/istemci';
import { sesCal, titret } from '../ortak';
import { sadeAd } from '../kabukOrtak';
import '../../../styles/masa/kilitli.css';

export default function KilitliMasa({ oda }: { oda: OdaGorunum }) {
  const g = oda.oyun?.tur === 'kilitli' ? (oda.oyun as KilitliGorunum) : null;
  if (!g) return null;
  return <Masa oda={oda} g={g} />;
}

function useKalan(bitis: number) {
  const [simdi, setSimdi] = useState(() => masa.sunucuSaat());
  useEffect(() => { const t = setInterval(() => setSimdi(masa.sunucuSaat()), 500); return () => clearInterval(t); }, [bitis]);
  return Math.max(0, Math.ceil((bitis - simdi) / 1000));
}

function Masa({ oda, g }: { oda: OdaGorunum; g: KilitliGorunum }) {
  const oy = useMemo(() => Object.fromEntries(oda.oyuncular.map((o) => [o.id, o])), [oda.oyuncular]);
  const ad = (id: string) => sadeAd(oy[id]?.ad || '?');
  const kalan = useKalan(g.bitis);
  const oyuncu = g.oyuncular.includes(oda.ben);
  const [durum, setDurum] = useState('');
  const [bekleBitis, setBekleBitis] = useState(0);
  const [duyuru, setDuyuru] = useState('');
  const duyurulan = useRef<Set<number>>(new Set());

  // 60 ve 10 saniye kala nazik duyuru
  useEffect(() => {
    if (g.asama !== 'oyna') return;
    for (const esik of [60, 10]) {
      if (kalan <= esik && kalan > 0 && !duyurulan.current.has(esik)) {
        duyurulan.current.add(esik);
        setDuyuru(esik === 60 ? 'Son 1 dakika!' : 'Son 10 saniye!');
      }
    }
  }, [kalan, g.asama]);
  useEffect(() => { if (!durum) return; const t = setTimeout(() => setDurum(''), 4000); return () => clearTimeout(t); }, [durum]);
  useEffect(() => {
    if (!bekleBitis) return;
    const t = setTimeout(() => setBekleBitis(0), Math.max(0, bekleBitis - Date.now()));
    return () => clearTimeout(t);
  }, [bekleBitis]);

  useEffect(() => masa.olayDinle((olaylar) => {
    for (const o of olaylar) {
      if (o.t === 'yanlis') {
        sesCal('hata'); titret([30, 40, 30]);
        setDurum('Yanlış, −45 sn');
        if (o.o === oda.ben) setBekleBitis(Date.now() + YANLIS_BEKLE);
      }
      else if (o.t === 'acildi') sesCal('ac');
      else if (o.t === 'ipucu') sesCal('dagit');
      else if (o.t === 'elBitti') sesCal(o.kazandi ? 'kazan' : 'kaybet');
    }
  }), [oda.ben]);

  const dk = Math.floor(kalan / 60), sn = kalan % 60;
  return (
    <div className="ko">
      <header className="ko-ust">
        <span className="ko-oda">{g.oda}</span>
        {g.asama !== 'bitti' && <span className={`ko-saat${kalan <= 60 ? ' is-az' : ''}`} role="timer" aria-label={`${dk} dakika ${sn} saniye`}>{dk}:{String(sn).padStart(2, '0')}</span>}
      </header>
      <p className="mp-sr" aria-live="polite">{duyuru}</p>
      <p className={`ko-durum${durum ? ' is-yanlis' : ''}`} role="status">{durum}</p>
      <p className="ko-giris">{g.giris}</p>
      <ol className="ko-kilitler" aria-label="Kilitler">
        {[0, 1, 2].map((i) => {
          const c = g.cozulen[i];
          return <li key={i} className={c ? 'is-acik' : i === g.no - 1 && g.asama !== 'bitti' ? 'is-simdi' : ''}>{c ? <><LockOpen size={16} aria-hidden="true" /> {c.baslik}: <b>{c.cevap}</b></> : i === g.no - 1 && g.asama !== 'bitti' ? <><KeyRound size={16} aria-hidden="true" /> {g.baslik}</> : `Kilit ${i + 1}`}</li>;
        })}
      </ol>

      {g.asama === 'oyna' && (
        <>
          <section className="ko-parcalar" aria-label="Senin ipucu parçaların">
            <h3>{g.baslik} <small>({g.bicim})</small></h3>
            {oyuncu ? g.parcalarim.map((p) => <p key={p.harf} className="ko-parca"><b>{p.harf}</b><span>{p.metin}</span></p>) : <p>İzliyorsun: parçaları yalnız oyuncular görür.</p>}
            <p className="ko-not">Bu parçaları yalnız sen görüyorsun. Öbür oyuncular başka parçalar görüyor: sohbette paylaşın!</p>
          </section>
          {g.ipucu && <p className="ko-ipucu"><Lightbulb size={16} aria-hidden="true" /> {g.ipucu}</p>}
          {oyuncu && <KodKutusu ipucuVar={!!g.ipucu} anahtar={g.no} bekle={bekleBitis > 0} />}
          {g.denemeler.length > 0 && <ul className="ko-denemeler" aria-label="Son denemeler">{g.denemeler.slice().reverse().map((x, i) => <li key={i} className={x.dogru ? 'is-dogru' : ''}>{ad(x.o)}: <code>{x.kod}</code> {x.dogru ? <Check size={14} aria-label="Doğru" /> : <><X size={14} aria-label="Yanlış" /> −45 sn</>}</li>)}</ul>}
        </>
      )}

      {g.asama === 'bitti' && (
        <section className={`ko-sonuc${g.kazandi ? ' is-kazan' : ''}`} role="status">
          <h3>{g.kazandi ? 'Kapı açıldı, dışarıdasınız!' : 'Süre doldu, oda kilitli kaldı.'}</h3>
          {g.tumParcalar && g.tumParcalar.map((b) => (
            <details key={b.baslik}><summary>{b.baslik}: <b>{b.cevap}</b></summary><ol type="A">{b.parcalar.map((p, i) => <li key={i}>{p}</li>)}</ol></details>
          ))}
        </section>
      )}
    </div>
  );
}

function KodKutusu({ ipucuVar, anahtar, bekle }: { ipucuVar: boolean; anahtar: number; bekle: boolean }) {
  const [kod, setKod] = useState('');
  useEffect(() => setKod(''), [anahtar]);
  const gonder = (e: React.FormEvent) => { e.preventDefault(); if (kod.trim()) { masa.hamle({ t: 'kod', kod: kod.trim() }); setKod(''); } };
  return (
    <div className="ko-kod">
      <form onSubmit={gonder}>
        <input className="mk-giris" value={kod} maxLength={24} placeholder="Kodu gir" aria-label="Kod" autoComplete="off" autoCapitalize="characters" onChange={(e) => setKod(e.target.value)} />
        <button type="submit" className="mk-dugme is-ana" disabled={!kod.trim() || bekle}><KeyRound size={18} /> {bekle ? 'Bekle…' : 'Dene'}</button>
      </form>
      {!ipucuVar && <button type="button" className="mk-dugme" onClick={() => { if (window.confirm('İpucu 90 saniyeye mal olur. Açılsın mı?')) masa.hamle({ t: 'ipucu' }); }}><Lightbulb size={16} /> İpucu (−90 sn)</button>}
    </div>
  );
}
