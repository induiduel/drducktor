/**
 * Taş Masası kabuğu: bağlantı ömrü + duruma göre ekran (merkez → lobi → oyun katmanı).
 * Oyun sırasında gövdeye taşınan tam ekran `.mk-kabuk` çizilir; masa içini okey/ ve uno/ bileşenleri çizer.
 */
import React, { Suspense, useEffect, useRef, useState } from 'react';
import { guvenliLazy } from '../../utils/guvenliLazy';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Pause, Play, RefreshCw } from 'lucide-react';
import { kodDuzelt, masa, useMasa } from '../../services/masa/istemci';
import { CIKIS_KEY, yedekAl } from './otoKatil';
import { auth } from '../../services/auth';
import { IzleyiciSerit, KopukKatman, RakipBaglanti } from './MasaBaglanti';
import { OYUN_ADI, type OdaAyar, type OdaGorunum, type OyunTur } from '../../services/masa/tipler';
import { lockScroll, unlockScroll } from '../../utils/scrollLock';
import { azHareket, sesCal } from './ortak';
import { Bildirimler, HataSiniri, Yaprak, bildir, sadeAd } from './kabukOrtak';
import Vitrin from '../../vitrin/Vitrin';
import { git, soyYol } from '../../vitrin/yol';
/* Masa katmanları yalnız bir masaya oturunca yüklenir (vitrin/ilk açılış paketine girmez) */
const MasaLobi = guvenliLazy(() => import('./MasaLobi'));
const MasaUstCubuk = guvenliLazy(() => import('./MasaUstCubuk'));
const SohbetPanel = guvenliLazy(() => import('./MasaSohbet').then((m) => ({ default: m.SohbetPanel })));
const ElSonu = guvenliLazy(() => import('./MasaSonuc').then((m) => ({ default: m.ElSonu })));
const MacSonu = guvenliLazy(() => import('./MasaSonuc').then((m) => ({ default: m.MacSonu })));
const MasaIstatistik = guvenliLazy(() => import('./MasaIstatistik'));
import type { KuralSekme } from './MasaKurallar';
import '../../styles/masa/kabuk.css';
import '../../styles/masa/kabuk-oyun.css';

const OkeyMasa = guvenliLazy(() => import('./okey/OkeyMasa'));
const UnoMasa = guvenliLazy(() => import('./uno/UnoMasa'));
const PistiMasa = guvenliLazy(() => import('./pisti/PistiMasa'));
const TavlaMasa = guvenliLazy(() => import('./tavla/TavlaMasa'));
const DamaMasa = guvenliLazy(() => import('./dama/DamaMasa'));
const SatrancMasa = guvenliLazy(() => import('./satranc/SatrancMasa'));
const BatakMasa = guvenliLazy(() => import('./batak/BatakMasa'));
const KingMasa = guvenliLazy(() => import('./king/KingMasa'));
const GozKarariMasa = guvenliLazy(() => import('./gozkarari/GozKarariMasa'));
const KelimeMasa = guvenliLazy(() => import('./kelimezinciri/KelimeMasa'));
const EmojiMasa = guvenliLazy(() => import('./emoji/EmojiMasa'));
const YakinMasa = guvenliLazy(() => import('./yakin/YakinMasa'));
const BlofMasa = guvenliLazy(() => import('./blof/BlofMasa'));
const KelimeAviMasa = guvenliLazy(() => import('./kelimeavi/KelimeAviMasa'));
const MinikMasa = guvenliLazy(() => import('../minik/MinikMasa'));
const KurtMasa = guvenliLazy(() => import('./kurtgecesi/KurtMasa'));
const DominoMasa = guvenliLazy(() => import('./domino/DominoMasa'));
const GoMasa = guvenliLazy(() => import('./go/GoMasa'));
const CizgiMasa = guvenliLazy(() => import('./cizgi/CizgiMasa'));
const XoxMasa = guvenliLazy(() => import('./xox/XoxMasa'));
const DortMasa = guvenliLazy(() => import('./dortbagla/DortMasa'));
const MangalaMasa = guvenliLazy(() => import('./mangala/MangalaMasa'));
const AgacMasa = guvenliLazy(() => import('./yilbasi/AgacMasa'));
const HediyeMasa = guvenliLazy(() => import('./yilbasi/HediyeMasa'));
const AtesSuMasa = guvenliLazy(() => import('./atessu/AtesSuMasa'));
const SayiMasa = guvenliLazy(() => import('./sayi/SayiMasa'));
const TabuMasa = guvenliLazy(() => import('./tabu/TabuMasa'));
const CizbilMasa = guvenliLazy(() => import('./cizbil/CizbilMasa'));
const BilgiMasa = guvenliLazy(() => import('./bilgi/BilgiMasa'));
const HaritaMasa = guvenliLazy(() => import('./harita/HaritaMasa'));
const YabanciMasa = guvenliLazy(() => import('./yabanci/YabanciMasa'));
const IsimMasa = guvenliLazy(() => import('./isimsehir/IsimMasa'));
const ZincirMasa = guvenliLazy(() => import('./zincir/ZincirMasa'));
const SessizMasa = guvenliLazy(() => import('./sessizsira/SessizMasa'));
const FrekansMasa = guvenliLazy(() => import('./frekans/FrekansMasa'));
const HikayeMasa = guvenliLazy(() => import('./hikaye/HikayeMasa'));
const KilitliMasa = guvenliLazy(() => import('./kilitli/KilitliMasa'));
const MasaKurallar = guvenliLazy(() => import('./MasaKurallar'));

const SON_KEY = 'medsoru_masa_son';
/** Bağlantıyla gelen (henüz giriş yapmamış olabilir) kişinin masa kodu: girişten sonra masaya döner */
const DAVET_KEY = 'medsoru_masa_davet';
const KOD = /^[A-Z0-9]{5}$/;
/** "Merkeze dön (oyun sürsün)": koltuk sunucuda kalır, bu sekme kendiliğinden geri oturmaz */
let ayrik = false;

interface Ucan { id: number; e: string; ad: string; x: number }

export default function MasaView() {
  const { oda, baglanti, hata, gecikme } = useMasa();
  const [kurallar, setKurallar] = useState<KuralSekme | null>(null);
  const [istat, setIstat] = useState(false);
  const [kalici, setKalici] = useState<{ mesaj: string; kod: string } | null>(null);
  const [ucanlar, setUcanlar] = useState<Ucan[]>([]);
  const botPlan = useRef(0);
  const sessiz = useRef(false);
  const ucanNo = useRef(0);

  // Bağlantı ömrü + adresle / yarım kalan masaya kendiliğinden oturma
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    let kod = kodDuzelt(p.get('masa') || '');
    // Masadayken sayfa yenilendiyse adresteki masaya dönülür
    if (!kod) { const m = soyYol().match(/^\/masa\/([A-Za-z0-9]+)$/); if (m) kod = kodDuzelt(m[1]); }
    if (!kod) { try { kod = sessionStorage.getItem(DAVET_KEY) || ''; } catch { /* yok */ } }
    if (KOD.test(kod)) { try { sessionStorage.setItem(DAVET_KEY, kod); } catch { /* yok */ } }
    if (p.has('masa')) {
      p.delete('masa');
      const s = p.toString();
      window.history.replaceState(window.history.state, '', window.location.pathname + (s ? `?${s}` : '') + window.location.hash);
    }
    // Yarım kalan masaya kendiliğinden oturulmaz (kullanıcıyı eski masaya atıyordu); ana sayfadaki "Yarım kalanlar"dan dönülür
    if (KOD.test(kod)) { ayrik = false; masa.katil(kod); }
    else if (ayrik) { /* kullanıcı masa seçene dek bağlanma */ }
    else masa.baglan();
    // Giriş yapılmadan açıldıysa: giriş tamamlanınca bağlantı yenilenir ve davet edilen masaya oturulur
    const girisYok = !auth.currentUser;
    const kapat = auth.onAuthStateChanged((k) => {
      if (!k || !girisYok) return;
      let d = '';
      try { d = sessionStorage.getItem(DAVET_KEY) || ''; } catch { /* yok */ }
      setKalici(null); masa.kapat(); ayrik = false;
      if (KOD.test(d)) masa.katil(d); else masa.baglan();
    });
    return () => { kapat(); masa.kapat(); };
  }, []);

  // Sunucu hataları
  useEffect(() => {
    if (!hata) return;
    const yedekKur = yedekAl();
    if (yedekKur) { const f = yedekKur; masa.hataSil(); if (hata.kod !== 'kimlik' && hata.kod !== 'kapali') { f(); return; } }
    if (hata.kod === 'oda-yok' || hata.kod === 'basladi' || hata.kod === 'dolu') { try { sessionStorage.removeItem(DAVET_KEY); } catch { /* yok */ } if (soyYol().startsWith('/masa/')) git('/', true); }
    if (sessiz.current && (hata.kod === 'oda-yok' || hata.kod === 'basladi' || hata.kod === 'dolu')) {
      sessiz.current = false;
      try { localStorage.removeItem(SON_KEY); } catch { /* yok */ }
      masa.hataSil();
      return;
    }
    botPlan.current = 0;
    if (hata.kod === 'kimlik' || hata.kod === 'kapali') setKalici({ mesaj: hata.mesaj, kod: hata.kod });
    else { bildir(hata.mesaj, 'hata', 3600); sesCal('hata'); }
  }, [hata]);

  useEffect(() => {
    if (!oda) return;
    yedekAl();
    sessiz.current = false; ayrik = false;
    setKalici(null);
    try { sessionStorage.removeItem(DAVET_KEY); } catch { /* yok */ }
    // Bota karşı: masa kurulunca botlar eklenir ve oyun hemen başlar
    if (botPlan.current && oda.asama === 'lobi' && oda.kurucu === oda.ben && oda.oyuncular.length === 1) {
      const n = Math.max(0, botPlan.current); // -1: tek başına (bot yok) hemen başla
      botPlan.current = 0;
      for (let i = 0; i < n; i++) masa.botEkle();
      masa.baslat();
    }
  }, [oda?.kod, oda?.asama]); // eslint-disable-line react-hooks/exhaustive-deps

  // Oda olayları: kısa bildirim + uçan tepki (durumun kaynağı değil)
  useEffect(() => masa.olayDinle((olaylar, yeni, onceki) => {
    const ad = (id?: string) => sadeAd((id && (yeni.oyuncular.find((o) => o.id === id) || onceki?.oyuncular.find((o) => o.id === id))?.ad) || 'Oyuncu');
    for (const o of olaylar) {
      if (o.t === 'tepki' && typeof o.e === 'string') {
        const id = ++ucanNo.current;
        setUcanlar((l) => [...l.slice(-7), { id, e: o.e as string, ad: o.o === yeni.ben ? 'Sen' : ad(o.o), x: 12 + ((id * 37) % 70) }]);
        setTimeout(() => setUcanlar((l) => l.filter((u) => u.id !== id)), 2200);
        if (o.o !== yeni.ben) sesCal('tepki');
      } else if (o.t === 'katildi' && o.o !== yeni.ben && !olaylar.some((x) => x.t === 'koltukAldi')) bildir(`${ad(o.o)} masaya ${yeni.asama === 'lobi' ? 'katıldı' : 'geri döndü'}.`, 'iyi');
      else if (o.t === 'izleyici') bildir(o.o === yeni.ben ? 'Oyun başlamış: izleyici olarak girdin. Bot koltuğunu isteyebilirsin.' : `${ad(o.o) === 'Oyuncu' ? (yeni.izleyiciler?.find((i) => i.id === o.o)?.ad || 'Biri') : ad(o.o)} masayı izliyor.`, 'iyi', 4500);
      else if (o.t === 'koltukIstek') { bildir(`${yeni.izleyiciler?.find((i) => i.id === o.o)?.ad || 'Bir izleyici'} oynamak için koltuk istiyor.`, 'bilgi', 5000); sesCal('tepki'); }
      else if (o.t === 'koltukAldi') bildir(o.o === yeni.ben ? 'Koltuğa oturdun; sıra gelince oynarsın.' : `${ad(o.o)} koltuğu devraldı.`, 'iyi');
      else if (o.t === 'botDevraldi') bildir(`${ad(o.o)} yerine bot oynuyor.`);
      else if (o.t === 'ayrildi' && o.o !== yeni.ben && !olaylar.some((x) => x.t === 'botDevraldi' && x.o === o.o)) bildir(`${ad(o.o)} masadan ayrıldı.`);
      else if (o.t === 'durdu') bildir(o.o === yeni.ben ? 'Oyunu durdurdun.' : 'Kurucu oyunu durdurdu.');
      else if (o.t === 'devam') bildir(o.o === yeni.ben ? 'Oyun devam ediyor.' : 'Kurucu oyunu devam ettirdi.', 'iyi');
    }
  }), []);

  // Masa adreste görünür (/masa/KOD): tarayıcı geri tuşu masadan merkeze döndürür (oyun sürer), sayfa kaymaz
  const odaKod = oda?.kod;
  useEffect(() => {
    const yol = soyYol();
    if (odaKod) { if (yol !== `/masa/${odaKod}`) git(`/masa/${odaKod}`, yol.startsWith('/masa/')); }
    else if (yol.startsWith('/masa/') && ilkYuklemeBitti.current) git('/', true);
    ilkYuklemeBitti.current = true;
  }, [odaKod]);
  useEffect(() => {
    const f = () => { if (masaAcik.current && !soyYol().startsWith('/masa/')) merkezeDon(); };
    window.addEventListener('popstate', f);
    return () => window.removeEventListener('popstate', f);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const masaAcik = useRef(false);
  const ilkYuklemeBitti = useRef(false);
  masaAcik.current = !!oda;

  const kur = (tur: OyunTur, botSayisi: number, ayar?: Partial<OdaAyar>) => {
    botPlan.current = botSayisi;
    masa.kur(tur, ayar);
  };
  const merkezeDon = () => {
    ayrik = true;
    try { sessionStorage.setItem(CIKIS_KEY, String(Date.now())); } catch { /* yok */ }
    try { localStorage.removeItem(SON_KEY); } catch { /* yok */ }
    masa.kapat();
  };

  return (
    <>
      {!oda && (
        <Vitrin
          baglanti={baglanti} ayrik={ayrik} kalici={kalici}
          kur={kur} katil={(k) => { ayrik = false; masa.katil(k); }}
          kurallarAc={(s) => setKurallar(s || 'yedili')} istatAc={() => setIstat(true)}
        />
      )}
      <Suspense fallback={null}>
      {oda?.asama === 'lobi' && <MasaLobi oda={oda} baglanti={baglanti} kurallarAc={(s) => setKurallar(s || oda.tur)} />}
      {oda && oda.asama !== 'lobi' && (
        <MasaOyun oda={oda} baglanti={baglanti} gecikme={gecikme} ucanlar={ucanlar} kurallarAc={() => setKurallar(oda.tur)} istatAc={() => setIstat(true)} merkezeDon={merkezeDon} />
      )}
      </Suspense>
      <Yaprak ac={!!kurallar} kapat={() => setKurallar(null)} baslik="Nasıl oynanır" tam tema={oda?.ayar.tema}>
        <Suspense fallback={<p className="mk-bos">Kurallar yükleniyor…</p>}>
          {kurallar && <MasaKurallar ilk={kurallar} renkler={oda?.ayar.renkler} />}
        </Suspense>
      </Yaprak>
      <Yaprak ac={istat} kapat={() => setIstat(false)} baslik="İstatistiklerim" tam>
        <Suspense fallback={<p className="mk-bos">Yükleniyor…</p>}>{istat && <MasaIstatistik />}</Suspense>
      </Yaprak>
      <Bildirimler />
      <MasaBekleme />
    </>
  );
}

/* ------------------------------------------------------------------ bekleme ekranı ------------------------------------------------------------------ */

/** Sunucudan yanıt beklenirken: masa kurma/katılma/dağıtımda tam ekran, hamlede küçük hap (kısa beklemede hiç görünmez) */
function MasaBekleme() {
  const { bekliyor, baglanti, oda } = useMasa();
  const [gorun, setGorun] = useState(false);
  const hamle = bekliyor?.ne === 'Hamlen gönderiliyor' || bekliyor?.ne === 'Hamle geri alınıyor';
  useEffect(() => {
    setGorun(false);
    if (!bekliyor) return;
    const t = setTimeout(() => setGorun(true), hamle ? 350 : 250);
    return () => clearTimeout(t);
  }, [bekliyor?.at]); // eslint-disable-line react-hooks/exhaustive-deps
  const [sure, setSure] = useState(0);
  useEffect(() => {
    if (!gorun) { setSure(0); return; }
    const i = setInterval(() => setSure(Math.floor((Date.now() - (bekliyor?.at || Date.now())) / 1000)), 500);
    return () => clearInterval(i);
  }, [gorun, bekliyor?.at]);
  if (!bekliyor || !gorun) return null;
  const alt = baglanti !== 'hazir' ? 'Sunucuya bağlanılıyor…' : sure >= 5 ? 'Sunucu biraz yavaş yanıt veriyor, bekleniyor…' : 'Lütfen bekle';
  return createPortal(
    <div className={`mk mk-bekleme${hamle && oda ? ' is-hap' : ''}`} role="status" aria-live="polite" data-tema={oda?.ayar.tema}>
      <div className="mk-bekleme-kutu">
        <span className="mk-donen" />
        <b>{bekliyor.ne}…</b>
        {!hamle && <small>{alt}</small>}
      </div>
    </div>,
    document.body,
  );
}

/* ------------------------------------------------------------------ oyun katmanı ------------------------------------------------------------------ */

function MasaOyun({ oda, baglanti, gecikme, ucanlar, kurallarAc, istatAc, merkezeDon }: {
  oda: OdaGorunum; baglanti: string; gecikme: number; ucanlar: Ucan[]; kurallarAc: () => void; istatAc: () => void; merkezeDon: () => void;
}) {
  const [masaAnahtar, setMasaAnahtar] = useState(0);
  /** Sonucu ekranda olan el (0 = kapalı); son hamle görülsün diye gecikmeyle açılır */
  const [elAcik, setElAcik] = useState(0);
  const [macAcik, setMacAcik] = useState(false);
  /** 'elSonu' aşamasında sonucu görülmüş el: maç bitince aynı el yeniden gösterilmez */
  const gorulen = useRef(0);
  const sonucVar = !!oda.elSonuc;

  // Oyun sırasında sitenin ağ/sorun hapı masanın üst çubuğunu örtmesin (bağlantıyı masa kendi gösterir)
  useEffect(() => { lockScroll(); document.documentElement.classList.add('mk-oyunda'); return () => { unlockScroll(); document.documentElement.classList.remove('mk-oyunda'); }; }, []);

  useEffect(() => {
    setElAcik(0); setMacAcik(false);
    if (oda.asama === 'elSonu' && sonucVar) {
      const t = setTimeout(() => { gorulen.current = oda.elNo; setElAcik(oda.elNo); }, 900);
      return () => clearTimeout(t);
    }
    if (oda.asama === 'bitti') {
      const elOnce = sonucVar && gorulen.current !== oda.elNo;
      const t = setTimeout(() => (elOnce ? setElAcik(oda.elNo) : setMacAcik(true)), elOnce ? 900 : 350);
      return () => clearTimeout(t);
    }
    if (oda.asama === 'oyun') gorulen.current = 0;
  }, [oda.kod, oda.asama, oda.elNo, sonucVar]);

  const kurucu = oda.kurucu === oda.ben;
  const { bekliyor: bekleyen } = useMasa();
  const bekliyor = bekleyen?.ne === 'Hamlen gönderiliyor';
  const Masa = oda.tur === 'minik' ? MinikMasa : oda.tur === 'emoji' ? EmojiMasa : oda.tur === 'yakin' ? YakinMasa : oda.tur === 'blof' ? BlofMasa : oda.tur === 'kelimeavi' ? KelimeAviMasa : oda.tur === 'dama' ? DamaMasa : oda.tur === 'satranc' ? SatrancMasa : oda.tur === 'dortbagla' ? DortMasa : oda.tur === 'mangala' ? MangalaMasa : oda.tur === 'agac' ? AgacMasa : oda.tur === 'atessu' ? AtesSuMasa : oda.tur === 'hediye' ? HediyeMasa : oda.tur === 'sayi' ? SayiMasa : oda.tur === 'kelimezinciri' ? KelimeMasa : oda.tur === 'kurtgecesi' ? KurtMasa : oda.tur === 'tavla' ? TavlaMasa : oda.tur === 'batak' ? BatakMasa : oda.tur === 'king' ? KingMasa : oda.tur === 'gozkarari' ? GozKarariMasa : oda.tur === 'pisti' ? PistiMasa : oda.tur === 'domino' ? DominoMasa : oda.tur === 'uno' ? UnoMasa : oda.tur === 'go' ? GoMasa : oda.tur === 'cizgi' ? CizgiMasa : oda.tur === 'xox' ? XoxMasa : oda.tur === 'tabu' ? TabuMasa : oda.tur === 'cizbil' ? CizbilMasa : oda.tur === 'bilgi' ? BilgiMasa : oda.tur === 'harita' ? HaritaMasa : oda.tur === 'yabanci' ? YabanciMasa : oda.tur === 'isimsehir' ? IsimMasa : oda.tur === 'zincir' ? ZincirMasa : oda.tur === 'sessizsira' ? SessizMasa : oda.tur === 'frekans' ? FrekansMasa : oda.tur === 'hikaye' ? HikayeMasa : oda.tur === 'kilitli' ? KilitliMasa : OkeyMasa;
  const az = azHareket();

  return createPortal(
    <div className={`mk mk-kabuk${oda.izliyor ? ' is-izleyici' : ''}${bekliyor ? ' is-gonderiliyor' : ''}`} data-tema={oda.ayar.tema} data-tur={oda.tur}>
      <MasaUstCubuk oda={oda} baglanti={baglanti} gecikme={gecikme} kurallarAc={kurallarAc} merkezeDon={merkezeDon} />
      <div className="mk-sahne">
        <div className="mk-masa-yuva">
          <HataSiniri key={masaAnahtar} yedek={(_s, hata) => (
            <div className="mk-sahne-ileti is-hata">
              <h3>Masa çizilemedi</h3>
              <p>Oyun sunucuda sürüyor; masayı yenileyince kaldığı yerden görünür.</p>
              {hata && <p className="mk-hata-ayrinti">{hata}</p>}
              <button type="button" className="mk-dugme is-ana" onClick={() => {
                // parça yüklenemediyse React.lazy reddi önbellekte tutar: yeniden bağlamak yetmez, sayfa yenilenir
                if (/dynamically imported|Importing a module|Failed to fetch|parça boş|Load failed/i.test(hata)) location.reload();
                else setMasaAnahtar((k) => k + 1);
              }}><RefreshCw size={18} /> Masayı yenile</button>
            </div>
          )}>
            <Suspense fallback={<div className="mk-sahne-ileti"><span className="mk-donen" /><p>{OYUN_ADI[oda.tur]} masası hazırlanıyor…</p></div>}>
              <Masa oda={oda} />
            </Suspense>
          </HataSiniri>
        </div>

        <div className="mk-durum-yigin">
          <IzleyiciSerit oda={oda} />
          <RakipBaglanti oda={oda} />
        </div>
        <KopukKatman />

        <AnimatePresence>
          {oda.durdu && oda.asama === 'oyun' && (
            <motion.div key="durdu" className="mk-durdu" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              <div className="mk-durdu-kutu">
                <span className="mk-durdu-ikon"><Pause size={28} /></span>
                <h3>Oyun durduruldu</h3>
                {kurucu
                  ? <button type="button" className="mk-dugme is-ana" onClick={() => masa.devam()}><Play size={18} /> Devam ettir</button>
                  : <p>Kurucunun devam ettirmesi bekleniyor.</p>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {elAcik === oda.elNo && oda.elSonuc && (
            <ElSonu key={`el-${oda.elNo}`} oda={oda} sonuc={oda.elSonuc} macBitti={oda.asama === 'bitti'} macaGec={() => { gorulen.current = oda.elNo; setElAcik(0); setMacAcik(true); }} />
          )}
          {macAcik && oda.asama === 'bitti' && <MacSonu key="mac" oda={oda} istatAc={istatAc} />}
        </AnimatePresence>

        <SohbetPanel oda={oda} />

        <div className="mk-ucanlar" aria-hidden="true">
          <AnimatePresence>
            {ucanlar.map((u) => (
              <motion.div key={u.id} className="mk-ucan" style={{ left: `${u.x}%` }}
                initial={{ opacity: 0, y: 30, scale: 0.5 }} animate={{ opacity: 1, y: az ? 0 : -90, scale: 1 }} exit={{ opacity: 0, y: az ? 0 : -150 }}
                transition={{ duration: az ? 0.2 : 0.9, ease: 'easeOut' }}>
                <span className="mk-ucan-e">{u.e}</span>
                <span className="mk-ucan-ad">{u.ad}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>,
    document.body,
  );
}
