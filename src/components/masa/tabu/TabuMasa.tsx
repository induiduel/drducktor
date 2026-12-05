/**
 * Tabu masası. Rol görünümleri: anlatıcı (kart + ipucu/pas/doğru), tahminci (ipuçları + tahmin kutusu),
 * gözcü (kart + TABU düğmesi), izleyici. Kurallar motor/tabu.ts; süre sunucu saatine göre sayılır.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Hand, HelpCircle, Megaphone, Redo2, Send, SkipForward, Star, Timer, X } from 'lucide-react';
import type { OdaGorunum, TabuGorunum, Takim } from '../../../services/masa/tipler';
import { masa } from '../../../services/masa/istemci';
import { azHareket, sesCal, titret } from '../ortak';
import { sadeAd } from '../kabukOrtak';
import { useOyunTema } from '../../../temalar/tema';
import { useOyunAyar } from '../../../oyunlar/ayarlar';
import { anlat } from '../../../ses/anlatici';
import '../../../styles/masa/tabu.css';
import '../../../styles/temalar/tabu.css';

export default function TabuMasa({ oda }: { oda: OdaGorunum }) {
  const g = oda.oyun?.tur === 'tabu' ? (oda.oyun as TabuGorunum) : null;
  if (!g) return null;
  return <Masa oda={oda} g={g} />;
}

function useKalan(bitis: number | null) {
  const [simdi, setSimdi] = useState(() => masa.sunucuSaat());
  useEffect(() => {
    if (bitis == null) return;
    const t = setInterval(() => setSimdi(masa.sunucuSaat()), 250);
    return () => clearInterval(t);
  }, [bitis]);
  return bitis == null ? null : Math.max(0, Math.ceil((bitis - simdi) / 1000));
}

function Masa({ oda, g }: { oda: OdaGorunum; g: TabuGorunum }) {
  const ad = useMemo(() => Object.fromEntries(oda.oyuncular.map((o) => [o.id, sadeAd(o.ad)])), [oda.oyuncular]);
  const kalan = useKalan(g.asama === 'anlat' ? g.bitis : null);
  const [isik, setIsik] = useState<{ t: 'dogru' | 'tabu' | 'pas'; kelime: string; neden?: string; k: number } | null>(null);
  const tema = useOyunTema('tabu');
  const ayar = useOyunAyar('tabu');
  const benimTakim: Takim | null = g.aktif.find((t) => g.takimlar[t]?.includes(oda.ben)) || null;

  useEffect(() => masa.olayDinle((olaylar) => {
    for (const o of olaylar) {
      if (o.t === 'dogru' || o.t === 'tabu' || o.t === 'pas') {
        setIsik({ t: o.t, kelime: String(o.kelime || ''), neden: o.neden as string | undefined, k: Date.now() });
        void anlat(`tabu.${o.t}`, 700);
        sesCal(o.t === 'dogru' ? 'kazan' : o.t === 'tabu' ? 'ceza' : 'cek');
        if (o.t !== 'pas') titret(o.t === 'tabu' ? [30, 40, 30] : 15);
      } else if (o.t === 'turBasladi') { sesCal('dagit'); void anlat('tabu.tur_basladi'); }
      else if (o.t === 'turBitti') { sesCal('sira'); void anlat('tabu.tur_bitti'); }
    }
  }), []);
  useEffect(() => { if (!isik) return; const t = setTimeout(() => setIsik(null), 1600); return () => clearTimeout(t); }, [isik]);
  // son 5 saniye tıkırtısı
  useEffect(() => { if (ayar.tikirti && kalan != null && kalan > 0 && kalan <= 5) sesCal('tas'); }, [kalan]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={`tb tb-rol-${g.rol}${ayar.buyukKart ? ' is-buyuk' : ''}`} data-takim={g.siraTakim} data-tema={tema}>
      <header className={`tb-skor${g.aktif.length === 3 ? ' is-uc' : ''}`}>
        <div className="tb-orta">
          <small>Tur {Math.min(g.tur_, g.turSayisi)}/{g.turSayisi}</small>
          {g.asama === 'anlat' && kalan != null ? <Sayac kalan={kalan} sure={g.sure} /> : <span className="tb-vs">–</span>}
        </div>
        {g.aktif.map((t) => <TakimKutu key={t} t={t} g={g} ad={ad} ben={benimTakim === t} />)}
      </header>

      <p className="mp-sr" role="status" aria-live="polite">{g.gecmis.length ? (() => { const x = g.gecmis[g.gecmis.length - 1]; return `Son kart ${x.kelime}: ${x.sonuc === 'dogru' ? 'doğru' : x.sonuc === 'tabu' ? 'tabu' : 'pas'}`; })() : ''}</p>
      <main className="tb-sahne">
        {g.asama === 'hazir' ? <Hazir g={g} ad={ad} oda={oda} /> : (
          <>
            <Kart g={g} />
            <AnimatePresence>
              {isik && (
                <motion.div key={isik.k} className={`tb-isik is-${isik.t}`} initial={azHareket() ? false : { scale: .6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}>
                  <b>{isik.t === 'dogru' ? '+1 Doğru!' : isik.t === 'tabu' ? '−1 TABU!' : 'Pas'}</b>
                  <span>{isik.kelime}{isik.neden ? ` · ${isik.neden}` : ''}</span>
                </motion.div>
              )}
            </AnimatePresence>
            <Akis g={g} ad={ad} />
          </>
        )}
      </main>

      {g.asama === 'anlat' && <Eylemler g={g} otoOdak={ayar.otoOdak} />}
      <Gecmis g={g} ad={ad} />
    </div>
  );
}

function TakimKutu({ t, g, ad, ben }: { t: Takim; g: TabuGorunum; ad: Record<string, string>; ben: boolean }) {
  const sirada = g.siraTakim === t && g.asama !== 'bitti';
  return (
    <div className={`tb-takim is-${t}${sirada ? ' is-sirada' : ''}`}>
      <span className="tb-takim-bas"><i>{t}</i>{g.ortak ? 'Ortak puan' : ben ? 'Takımın' : `${t} takımı`}</span>
      <b className="tb-puan">{g.puan[t]}</b>
      <span className="tb-uyeler">{g.takimlar[t].map((id) => <span key={id} className={id === g.anlatici && sirada ? 'is-anlatici' : ''}>{id === g.anlatici && sirada && <Megaphone size={11} />}{ad[id] || '?'}</span>)}</span>
    </div>
  );
}

function Sayac({ kalan, sure, etiket }: { kalan: number; sure: number; etiket?: string }) {
  const r = 22, c = 2 * Math.PI * r, oran = Math.max(0, Math.min(1, kalan / sure));
  return (
    <div className={`tb-sayac${kalan <= 10 ? ' is-az' : ''}`} role="timer" aria-label={etiket ?? `${kalan} saniye`}>
      <svg viewBox="0 0 52 52"><circle cx="26" cy="26" r={r} className="tb-sayac-iz" /><circle cx="26" cy="26" r={r} className="tb-sayac-dolu" strokeDasharray={c} strokeDashoffset={c * (1 - oran)} /></svg>
      <b>{kalan}</b>
    </div>
  );
}

/** Hazır aşamasında anlatıcının başlatma süresi (sunucu TABU_HAZIR_SURE sonunda turu puansız geçer) */
const HAZIR_SN = 30;

function Hazir({ g, ad, oda }: { g: TabuGorunum; ad: Record<string, string>; oda: OdaGorunum }) {
  const ben = g.anlatici === oda.ben;
  const kalan = useKalan(g.hazirBitis ?? null);
  return (
    <div className="tb-hazir">
      {kalan != null && (
        <div className="tb-hazir-sure">
          <Sayac kalan={kalan} sure={Math.max(HAZIR_SN, kalan)} etiket={ben ? `Başlatmak için ${kalan} saniye` : `Anlatıcının başlatması için ${kalan} saniye`} />
          {/* Ekran okuyucuya her saniye değil, yalnız son 10 saniyeye girilince bir kez söylenir */}
          <span className="mp-sr" aria-live="polite">{kalan <= 10 && kalan > 0 ? (ben ? 'Başlatmak için 10 saniyeden az kaldı.' : 'Anlatıcının başlatması için 10 saniyeden az kaldı.') : ''}</span>
        </div>
      )}
      <span className={`tb-rozet is-${g.siraTakim}`}>{g.ortak ? 'Ortak kip · birlikte rekor kırın' : `${g.siraTakim} takımı anlatıyor`}</span>
      <h2>{ben ? 'Sıra sende, anlatıcı sensin!' : <>Anlatıcı: <b>{ad[g.anlatici]}</b></>}</h2>
      <p>{ben ? (g.kip === 'yazili' ? 'Kartı göreceksin. İpucu yaz; kelimeyi ya da yasak kelimeleri yazarsan Tabu sayılır.' : 'Kartı göreceksin. Sesli anlat, takımın bilince “Doğru” bas.')
        : g.rol === 'tahminci' ? 'Takım arkadaşın anlatacak; tahminlerini yaz, ilk doğru tahmin puan getirir.'
        : g.rol === 'gozcu' ? 'Karşı takım anlatacak. Kartı sen de göreceksin; yasak kelime geçerse TABU bas!' : 'İzliyorsun.'}</p>
      {ben && <button type="button" className="mk-dugme is-ana is-buyuk" onClick={() => masa.hamle({ t: 'basla' })}><Timer size={20} /> Başla ({g.sure} sn)</button>}
      {ben ? <small className="tb-not">{HAZIR_SN} saniye içinde başlatmazsan sıra geçer.</small> : <small className="tb-not">Anlatıcı süre içinde başlatmazsa sıra geçer.</small>}
    </div>
  );
}

function Kart({ g }: { g: TabuGorunum }) {
  if (!g.kart) {
    return (
      <div className={`tb-kart is-kapali${g.altin ? ' is-altin' : ''}`} aria-label={g.altin ? 'Altın kart gizli: çift puan' : 'Kart gizli'}>
        <span aria-hidden="true">{g.altin ? <Star size={40} fill="currentColor" /> : <HelpCircle size={40} />}</span><small>{g.altin ? 'ALTIN KART · doğru +2, Tabu −2' : g.rol === 'tahminci' ? 'Kelimeyi tahmin et' : 'Kart anlatıcıda'}</small>
      </div>
    );
  }
  const [kelime, ...yasak] = g.kart;
  return (
    <motion.div key={g.kartNo} className={`tb-kart${g.altin ? ' is-altin' : ''}`} initial={azHareket() ? false : { rotateY: 90, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} transition={{ duration: .3 }}>
      {g.altin && <div className="tb-altin-serit" aria-label="Altın kart: çift puan"><Star size={14} fill="currentColor" aria-hidden="true" /> ALTIN KART · ×2</div>}
      <div className="tb-kart-bas">{kelime}</div>
      <ul>{yasak.map((y) => <li key={y}>{y}</li>)}</ul>
    </motion.div>
  );
}

function Akis({ g, ad }: { g: TabuGorunum; ad: Record<string, string> }) {
  const son = useRef<HTMLDivElement>(null);
  useEffect(() => { son.current?.scrollTo({ top: son.current.scrollHeight }); }, [g.ipuclari.length, g.tahminler.length]);
  if (!g.ipuclari.length && !g.tahminler.length) return null;
  return (
    <div className="tb-akis" ref={son} aria-live="polite">
      {!!g.ipuclari.length && <div className="tb-ipuclari">{g.ipuclari.map((m, i) => <span key={i} className="tb-ipucu"><Megaphone size={12} /> {m}</span>)}</div>}
      {!!g.tahminler.length && <div className="tb-tahminler">{g.tahminler.map((m, i) => <span key={i} className={m.dogru ? 'is-dogru' : ''}><b>{ad[m.o]}:</b> {m.metin}</span>)}</div>}
    </div>
  );
}

function Eylemler({ g, otoOdak }: { g: TabuGorunum; otoOdak: boolean }) {
  const [metin, setMetin] = useState('');
  const giris = useRef<HTMLInputElement>(null);
  useEffect(() => { setMetin(''); if (otoOdak) giris.current?.focus(); }, [g.kartNo]); // eslint-disable-line react-hooks/exhaustive-deps
  const yazar = (g.rol === 'anlatici' && g.kip === 'yazili') || g.rol === 'tahminci';
  const gonder = (e: React.FormEvent) => {
    e.preventDefault();
    const m = metin.trim();
    if (!m) return;
    masa.hamle(g.rol === 'anlatici' ? { t: 'ipucu', metin: m } : { t: 'tahmin', metin: m, kartNo: g.kartNo });
    setMetin('');
    giris.current?.focus();
  };
  return (
    <footer className="tb-eylem">
      {yazar && (
        <form className="tb-yaz" onSubmit={gonder}>
          <input ref={giris} className="mk-giris" value={metin} maxLength={g.rol === 'anlatici' ? 80 : 40} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="send"
            placeholder={g.rol === 'anlatici' ? 'İpucu yaz (yasak kelime yok!)' : 'Tahminini yaz'} aria-label={g.rol === 'anlatici' ? 'İpucu' : 'Tahmin'} onChange={(e) => setMetin(e.target.value)} />
          <button type="submit" className="mk-dugme is-ana" disabled={!metin.trim()} aria-label="Gönder"><Send size={18} /></button>
        </form>
      )}
      {g.rol === 'anlatici' && (
        <div className="tb-dugmeler">
          <button type="button" className="mk-dugme is-acik" disabled={g.pasKalan <= 0} onClick={() => masa.hamle({ t: 'pas' })}><SkipForward size={18} /> Pas ({g.pasKalan})</button>
          {g.kip === 'sesli' && <button type="button" className="mk-dugme is-ana" onClick={() => masa.hamle({ t: 'dogru' })}><Check size={18} /> Doğru</button>}
        </div>
      )}
      {g.rol === 'gozcu' && (
        <button type="button" className="tb-tabu-dugme" disabled={g.tabuBasildi} onClick={() => masa.hamle({ t: 'tabu', kartNo: g.kartNo })}>
          <Hand size={22} /> TABU!
        </button>
      )}
      {g.rol === 'gozcu' && g.kip === 'yazili' && <small className="tb-not">Yazılı kipte yasak kelime kendiliğinden yakalanır; anlamı aynı bir hile görürsen yine bas.</small>}
    </footer>
  );
}

function Gecmis({ g, ad }: { g: TabuGorunum; ad: Record<string, string> }) {
  if (!g.gecmis.length) return null;
  return (
    <ol className="tb-gecmis" aria-label="Son kartlar">
      {g.gecmis.slice().reverse().map((x, i) => (
        <li key={i} className={`is-${x.sonuc}`} title={x.o ? `${ad[x.o] || ''}${x.neden ? ` · ${x.neden}` : ''}` : undefined}>
          {x.sonuc === 'dogru' ? <Check size={14} aria-label="Doğru" /> : x.sonuc === 'tabu' ? <X size={14} aria-label="Tabu" /> : <Redo2 size={14} aria-label="Pas" />} {x.kelime}
        </li>
      ))}
    </ol>
  );
}
