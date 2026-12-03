/**
 * Minik Dâhiler ortak oyun yüzü: soru kartı (istem + 🔊, sahne, ezber, 2×2 büyük resim şıkları), ilerleme yıldızları,
 * süre çubuğu, canlar, doğru/yanlış Lottie geri bildirimi, puan şeridi ve bitiş ekranı (yıldızlar + beceri raporu).
 * Çok oyunculu masa (MinikMasa) ve tek kişilik sayfalar (MinikSayfa) aynı bileşeni kullanır; yalnız `gonder` ve saat farklıdır.
 */
import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Volume2 } from 'lucide-react';
import type { MinikGorunum } from '../../services/masa/motor/minik';
import { KIP_AYAR } from '../../services/masa/motor/minik';
import { BECERI_AD, TUR_BILGI, type Beceri, type SoruGorunum } from '../../minik/tipler';
import Gorsel, { gorselAd } from './Gorsel';
import Lottie, { hareketAz } from './Lottie';
import { oku, sesVar, sus } from './ses';
import '../../styles/minik.css';

const HARF = ['A', 'B', 'C', 'D'];

export function Baykus({ konus, kucuk }: { konus?: string; kucuk?: boolean }) {
  return (
    <div className={`mn-baykus${kucuk ? ' is-kucuk' : ''}`}>
      <Lottie src="/lottie/baykus.json" dongu className="mn-baykus-resim" etiket="Baykuş Bilge" yedek={<span className="mn-baykus-yedek" aria-hidden="true">🦉</span>} />
      {konus && <p className="mn-balon">{konus}</p>}
    </div>
  );
}

export function SesDugme({ metin }: { metin: string }) {
  if (!sesVar()) return null;
  return <button type="button" className="mn-ses" onClick={() => oku(metin)} aria-label="Soruyu sesli oku"><Volume2 size={26} aria-hidden="true" /></button>;
}

/** Tek soru kartı (soru sayfası, tek kişilik ve çok oyunculu ortak) */
export function SoruKart({ soru, ezberde, secim, benim, dogru, sec, kilit, isaret, kalanEzber }: {
  soru: SoruGorunum; ezberde?: boolean; secim?: number | null; benim?: number | null; dogru: number | null;
  sec: (i: number) => void; kilit: boolean; isaret?: Record<number, React.ReactNode>; kalanEzber?: number;
}) {
  const az = hareketAz();
  const acik = dogru !== null;
  return (
    <section className="mn-kart" aria-live="polite">
      <header className="mn-istem">
        <span className="mn-tur-rozet" style={{ background: TUR_BILGI[soru.tur].renk }} aria-hidden="true">{TUR_BILGI[soru.tur].emoji}</span>
        <h2>{soru.istem}</h2>
        <SesDugme metin={soru.istem} />
      </header>
      {ezberde && soru.ezber ? (
        <div className="mn-ezber">
          <p className="mn-ezber-not">İyi bak! {kalanEzber !== undefined && <b>{Math.ceil(kalanEzber / 1000)}</b>}</p>
          <div className="mn-ezber-kutu">{soru.ezber.map((g, i) => <motion.span key={i} className="mn-ezber-oge" initial={az ? false : { scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: i * 0.12 }}><Gorsel g={g} /></motion.span>)}</div>
        </div>
      ) : (
        <>
          {soru.sahne.length > 0 && <div className={`mn-sahne is-${soru.tur}`}>{soru.sahne.map((g, i) => <div key={i} className="mn-sahne-oge"><Gorsel g={g} /></div>)}</div>}
          {soru.tur === 'hafiza' && acik && soru.ezber && <div className="mn-ezber-geri" aria-label="Kutudakiler">{soru.ezber.map((g, i) => <Gorsel key={i} g={g} kucuk />)}</div>}
          <div className={`mn-siklar is-${soru.secenek.length}`} role="radiogroup" aria-label="Seçenekler">
            {soru.secenek.map((g, i) => {
              const d = acik && dogru === i, y = acik && benim === i && dogru !== i;
              return (
                <motion.button key={`${soru.id}-${i}`} type="button" role="radio" aria-checked={benim === i || secim === i} disabled={kilit}
                  aria-label={`Seçenek ${HARF[i]}: ${gorselAd(g)}${d ? ', doğru cevap' : ''}${y ? ', senin seçimin, yanlış' : ''}`}
                  className={`mn-sik${d ? ' is-dogru' : ''}${y ? ' is-yanlis' : ''}${!acik && (benim === i || secim === i) ? ' is-secili' : ''}`}
                  initial={az ? false : { y: 24, opacity: 0, scale: 0.92 }} animate={y && !az ? { x: [0, -8, 8, -5, 5, 0], opacity: 1, y: 0, scale: 1 } : d && !az ? { scale: [1, 1.08, 1], opacity: 1, y: 0 } : { y: 0, opacity: 1, scale: 1 }}
                  transition={{ delay: acik ? 0 : i * 0.07, duration: acik ? 0.45 : 0.3 }} onClick={() => sec(i)}>
                  <i className="mn-harf" aria-hidden="true">{HARF[i]}</i>
                  <span className="mn-sik-ic"><Gorsel g={g} /></span>
                  {isaret?.[i] && <span className="mn-sik-isaret">{isaret[i]}</span>}
                </motion.button>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}

export function useKalan(bitis: number, saat: () => number) {
  const [simdi, setSimdi] = useState(saat);
  useEffect(() => { const t = setInterval(() => setSimdi(saat()), 200); return () => clearInterval(t); }, [bitis, saat]);
  return Math.max(0, bitis - simdi);
}

function Yildizlar({ n, buyuk }: { n: number; buyuk?: boolean }) {
  const az = hareketAz();
  return (
    <span className={`mn-yildizlar${buyuk ? ' is-buyuk' : ''}`} role="img" aria-label={`${n} yıldız`}>
      {[1, 2, 3].map((i) => <motion.span key={i} className={i <= n ? 'is-dolu' : ''} initial={az ? false : { scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.3 + i * 0.25, type: 'spring' }}>★</motion.span>)}
    </span>
  );
}

const OVGU = ['Harika!', 'Süpersin!', 'Bravo!', 'Aferin!', 'Çok iyi!'];
const TESELLI = ['Olsun, bir dahakine!', 'Az kaldı!', 'Tekrar deneyelim!'];

export interface TahtaOzellik {
  g: MinikGorunum; ben: string; gonder: (i: number) => void; saat: () => number;
  ad: (id: string) => string; tekKisi?: boolean; sonButon?: React.ReactNode; sesliOku?: boolean;
}

export default function MinikTahta({ g, ben, gonder, saat, ad, tekKisi, sonButon, sesliOku = true }: TahtaOzellik) {
  const kalan = useKalan(g.bitis, saat);
  const oyuncu = g.oyuncular.includes(ben);
  const elendi = !!g.can && (g.can[ben] ?? 1) <= 0;
  const acik = g.asama === 'acik' || g.asama === 'bitti';
  const [geri, setGeri] = useState<'dogru' | 'tekrar' | null>(null);
  const sonNo = useRef(0);

  useEffect(() => {
    if (g.asama === 'acik' && g.benim !== null) {
      const d = g.benim === g.dogru;
      setGeri(d ? 'dogru' : 'tekrar');
      const t = setTimeout(() => setGeri(null), 1600);
      return () => clearTimeout(t);
    }
    setGeri(null);
  }, [g.asama, g.no]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (sesliOku && (g.asama === 'soru' || g.asama === 'ezber') && sonNo.current !== g.no) { sonNo.current = g.no; oku(g.soru.istem); }
  }, [g.no, g.asama]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => sus(), []);

  if (g.asama === 'bitti') return <Bitis g={g} ben={ben} ad={ad} tekKisi={tekKisi} sonButon={sonButon} />;

  const oran = Math.max(0, Math.min(1, kalan / (g.sure * 1000)));
  const sirali = [...g.oyuncular].sort((a, b) => (g.puan[b] || 0) - (g.puan[a] || 0));
  return (
    <div className="mn-oyun">
      <header className="mn-ust">
        <span className="mn-ilerleme" aria-label={`Soru ${g.no} / ${g.toplam}`}>
          <b>{g.no}</b>/{g.toplam}
        </span>
        <span className="mn-kip">{KIP_AYAR[g.kip].ad}</span>
        {g.can && oyuncu && <span className="mn-canlar" aria-label={`${g.can[ben]} can`}>{[0, 1, 2].map((i) => <span key={i} className={i < (g.can![ben] || 0) ? 'is-dolu' : ''}>♥</span>)}</span>}
        <span className="mn-puan" aria-label={`${g.puan[ben] || 0} puan`}>⭐ {g.puan[ben] || 0}</span>
      </header>
      <div className="mn-sure" aria-hidden="true"><i style={{ transform: `scaleX(${acik ? 0 : oran})` }} className={!acik && kalan < 5000 ? 'is-az' : ''} /></div>
      <SoruKart soru={g.soru} ezberde={g.asama === 'ezber'} kalanEzber={kalan} benim={g.benim} dogru={g.dogru}
        kilit={g.asama !== 'soru' || g.benim !== null || !oyuncu || elendi} sec={(i) => gonder(i)}
        isaret={!tekKisi && acik && g.cevaplar ? secenIsaret(g, ad) : undefined} />
      <p className="mn-durum" role="status">
        {elendi ? 'Canların bitti; arkadaşlarını izliyorsun.' : g.asama === 'ezber' ? 'Resimleri aklında tut!' : acik ? (g.benim === null ? 'Süre bitti.' : g.benim === g.dogru ? `${OVGU[g.no % OVGU.length]} +${g.kazanc?.[ben] || 0}` : TESELLI[g.no % TESELLI.length])
          : g.benim !== null ? (tekKisi ? 'Bakalım…' : `Cevabın alındı. ${g.cevapladi.length}/${g.oyuncular.length}`) : `${Math.ceil(kalan / 1000)} saniye`}
      </p>
      <AnimatePresence>
        {geri && (
          <motion.div className="mn-geri" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} aria-hidden="true">
            <Lottie src={geri === 'dogru' ? '/lottie/dogru.json' : '/lottie/tekrar.json'} className="mn-geri-lottie" yedek={<span className="mn-geri-yedek">{geri === 'dogru' ? '⭐' : '🙂'}</span>} />
          </motion.div>
        )}
      </AnimatePresence>
      {!tekKisi && (
        <ol className="mn-tablo" aria-label="Puan durumu">
          {sirali.map((o) => (
            <li key={o} className={o === ben ? 'is-ben' : ''}>
              <span>{ad(o)}</span>
              {g.can && <small aria-label={`${g.can[o]} can`}>{'♥'.repeat(g.can[o] || 0)}</small>}
              {!acik && g.cevapladi.includes(o) && <small>✓</small>}
              {acik && g.kazanc?.[o] ? <em>+{g.kazanc[o]}</em> : null}
              <b>{g.puan[o] || 0}</b>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** Açılışta her şıkkı kimlerin seçtiği: baş harf rozetleri */
function secenIsaret(g: MinikGorunum, ad: (id: string) => string): Record<number, React.ReactNode> {
  const l: Record<number, React.ReactNode> = {};
  for (let i = 0; i < g.soru.secenek.length; i++) {
    const kim = Object.entries(g.cevaplar || {}).filter(([, c]) => c === i).map(([o]) => o);
    if (kim.length) l[i] = kim.map((o) => <i key={o} className="mn-rozet" title={ad(o)}>{ad(o).slice(0, 1).toLocaleUpperCase('tr-TR')}</i>);
  }
  return l;
}

function Bitis({ g, ben, ad, tekKisi, sonButon }: { g: MinikGorunum; ben: string; ad: (id: string) => string; tekKisi?: boolean; sonButon?: React.ReactNode }) {
  const y = g.yildiz?.[ben] ?? 1;
  const rapor = g.rapor?.[ben] || {};
  const sirali = [...g.oyuncular].sort((a, b) => (g.puan[b] || 0) - (g.puan[a] || 0));
  const deneme = g.kip.startsWith('deneme');
  return (
    <div className="mn-bitis">
      <Lottie src="/lottie/konfeti.json" className="mn-konfeti" />
      <Baykus konus={y === 3 ? 'Muhteşemsin! Üç yıldız!' : y === 2 ? 'Çok iyi gidiyorsun!' : 'Her denemede daha da güçleniyorsun!'} />
      <Yildizlar n={y} buyuk />
      <p className="mn-bitis-ozet"><b>{g.dogruSayisi[ben] || 0}</b> doğru · <b>{g.puan[ben] || 0}</b> puan</p>
      {(deneme || Object.keys(rapor).length > 1) && (
        <section className="mn-rapor" aria-label="Beceri raporu">
          <h3>{deneme ? 'Deneme raporu' : 'Becerilerin'}</h3>
          {(Object.keys(BECERI_AD) as Beceri[]).filter((b) => rapor[b]).map((b) => {
            const [d, n] = rapor[b]!;
            return (
              <div key={b} className="mn-rapor-satir">
                <span>{BECERI_AD[b]}</span>
                <span className="mn-rapor-cubuk" role="meter" aria-valuemin={0} aria-valuemax={n} aria-valuenow={d} aria-label={`${BECERI_AD[b]}: ${d}/${n}`}><i style={{ width: `${(100 * d) / Math.max(1, n)}%` }} /></span>
                <b>{d}/{n}</b>
              </div>
            );
          })}
        </section>
      )}
      {!tekKisi && (
        <ol className="mn-bitis-liste">
          {sirali.map((o) => <li key={o} className={o === ben ? 'is-ben' : ''}><span>{ad(o)}</span><Yildizlar n={g.yildiz?.[o] ?? 1} /><b>{g.puan[o] || 0}</b></li>)}
        </ol>
      )}
      {sonButon}
    </div>
  );
}
