/**
 * Ateş ve Su masası: canvas'ta 60 adım/sn fizik (motor/atesSuFizik.ts), dokunmatik tuşlar ve klavye.
 * Eşitleme motor/atesSu.ts başındaki açıklamada: kendi karakterin sende, dünya "ev" oyuncusunda, bölüm/ölüm hamleyle sunucuda.
 * Çizimler bu dosyada kodla çizilir (özgün; hazır görsel yok). Renkler yalnız --a-* jetonları (canvas'a okunur).
 */
import { cizimEklentileri, eklentiIsiklari } from './atesSuCizimEklenti';
import './eklentiler';
import { canliCiz, duraganCiz, duraganKatman, temaBul } from './atesSuCevre';
import { siviCiz } from './atesSuSivi';
import { golgeOlcekle, kalite } from './atesSuKalite';
import { karanlikGL } from './atesSuIsikGL';
import { fpsKayitAcik, fpsOrnek, fpsRapor } from './atesSuFpsKayit';
import { balonCiz } from './atesSuBalon';
import { bagCiz, etkiCiz, rehberAyar, rehberCiz } from './atesSuRehber';
import { gecitCiz, teraziCiz } from './atesSuMekanizma';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Droplet, Flame, Map as HaritaSimge, Pause, RotateCcw } from 'lucide-react';
import AtesSuHarita, { siradakiSahne } from './AtesSuHarita';
import AtesSuSahne from './AtesSuSahne';
import { arkadasAnahtar, arkadasYaz, dogrudanAl, sahneGoruldu, sonMasaYaz, yerelKayit, yerelKayitYaz } from './atesSuGorulen';
import AtesSuMenu, { type MenuEkran } from './AtesSuMenu';
import AtesSuOdul from './AtesSuOdul';
import AtesSuYukleme, { useAcilis } from './AtesSuYukleme';
import AtesSuBitis, { type BitisBilgi } from './AtesSuBitis';
import { bolumDuragi, DURAKLAR } from '../../../services/masa/motor/atesSuHarita';
/** Oyuncunun gördüğü sıra haritadaki hikâye duraklarıdır (ana menüdeki "Hikâye: n/N" ile aynı ölçek, K4 N8). */
const HIKAYE = DURAKLAR.filter((d) => d.tur !== 'yan').map((d) => d.bolum);
const zorlukNokta = (z?: number) => { const n = Math.min(5, Math.max(1, Math.ceil((z || 1) / 2))); return '●'.repeat(n) + '○'.repeat(5 - n); };
import { canavarCiz } from './atesSuCanavarCiz';
import { KARAKTER_CIZ } from './atesSuKarakterCiz';
import { efektCiz } from './atesSuEfektCiz';
import { yerlestir, yerlestirOnbellekli } from './atesSuCizOrtak';
import { CANAVARLAR, canavarBoy, yeniCanavar } from '../../../services/masa/motor/atesSuCanavar';
import { efektAdimYerinde, YAYICI, type Efekt } from '../../../services/masa/motor/atesSuEfekt';
import type { AtesSuGorunum, OdaGorunum } from '../../../services/masa/tipler';
import type { Sahne as OlaySahne } from '../../../services/masa/motor/atesSuSahneler';
import { masa } from '../../../services/masa/istemci';
import { bolumBilgi, bolumSira, type AtesSuBolum } from '../../../services/masa/motor/atesSuBolumler';
import { bolgeYukle } from '../../../services/masa/motor/atesSuYukle';
import { useBolum } from './useBolum';
import {
  ADIM, adim, hazirla, sonduMu, halatKutu, bocekY, BOCEK_G, BOCEK_Y, ikisiKapida, KAR_G, KAR_Y, KUTU, SAG, SIVI_DERIN, SOL, YUKARI, ASAGI, AT, GIRDI_MASKE, TOP_R, etkinler, yeniDunya,
  type Dunya, type Hazir, type Kim,
  dugmeUst, kolUst,
} from '../../../services/masa/motor/atesSuFizik';
import { efekt as sesCal, muzikCal, muzikDur, titret } from './atesSuSes';
import { cozunurluk, cozunurlukAyarla, cozunurlukSifirla } from './atesSuCozunurluk';
import '../../../styles/masa/atessu.css';
import '../../../styles/masa/atessu-tema.css';
import '../../../styles/masa/atessu-hud.css';

const AD: Record<Kim, string> = { ates: 'Kor', su: 'Damla' };
const NEDEN = { lav: 'lavda buharlaştı', su: 'suda söndü', zehir: 'zehre düştü', diken: 'dikenlere çarptı', bocek: 'bir böceğe yakalandı', canavar: 'bir canavara yakalandı', bag: 've eşi birbirinden çok uzak kaldı; bağları koptu' } as const;
const ADI = (kim: Kim, neden: keyof typeof NEDEN) => `${AD[kim]} ${NEDEN[neden]}.`;

type Paket = { n: number; b: string; k?: number[]; g: number; e: number; kp: number; yo?: number; w?: { k: number[][]; p: number[][]; l: number[]; a?: number[]; z?: number[]; t: number; y?: number[]; bo?: number[]; ts?: number[]; /** canavarlar: [n, x, y, yon, olcek, dost, can] */ cn?: number[][]; /** eklenti durumları (atesSuEklenti) */ ek?: Record<string, unknown> } };

/** Sunucu (uç fonksiyon) istemciden eski sürümdeyse görünümde yeni alanlar eksik gelebilir: çökmesin diye boşlarla tamamlanır */
const BOS_HARITA: AtesSuGorunum['harita'] = { durak: 'o1', bitti: [], elmas: 0, para: 0, can: 0, canKipi: false, techizat: [], parca: 0, envanter: {}, iksirler: {}, yoncalar: [], hazir: [], altinSandik: false };
function gorunumTamamla(g: AtesSuGorunum): AtesSuGorunum {
  return { ...g, sonuclar: g.sonuclar || {}, harita: { ...BOS_HARITA, ...(g.harita || {}) } };
}

/** Dokunmatik tuş. Modül düzeyinde tanımlı: Sahne içinde tanımlanınca her render'da yeni bileşen türü olur,
 * React düğmeyi yeniden kurar ve basılı tuş (pointer capture) kaybolurdu (H1). */
function DokunTus({ kim, bit, etiket, ikon, dokun }: { kim: Kim; bit: number; etiket: string; ikon: React.ReactNode; dokun: (kim: Kim, bit: number, bas: boolean) => void }) {
  return (
    <button type="button" className={`as-tus is-${kim}`} aria-label={etiket}
      onPointerDown={(e) => { e.preventDefault(); dokun(kim, bit, true); try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* yakalama yoksa bırakınca yine çözülür */ } }}
      onPointerUp={() => dokun(kim, bit, false)} onPointerCancel={() => dokun(kim, bit, false)} onLostPointerCapture={() => dokun(kim, bit, false)}
      onContextMenu={(e) => e.preventDefault()}>{ikon}</button>
  );
}
/** Gizli kol: bölgede nereye dokunulursa orada belirir; yana sürükle yürü, yukarı sürükle zıpla. Modül düzeyinde (H1: durum korunur). */
function DokunKol({ kim, ayarla }: { kim: Kim; ayarla: (kim: Kim, b: number) => void }) {
  // Sürükleme React durumu olmadan izlenir: parmak her kıpırdadığında (telefonda saniyede 60–240 kez) React yeniden çizimi ve
  // getBoundingClientRect (zorunlu yerleşim hesabı) ana iş parçacığını meşgul edip oyunu takıltıyordu. Artık React yalnız
  // dokunuş başlayıp bitince çalışır; topuz doğrudan stil ile kayar, kutu konumu dokunuş başında bir kez okunur.
  const [taban, setTaban] = useState<{ x: number; y: number } | null>(null);
  const bas = useRef<{ x: number; y: number; sol: number; ust: number; bit: number } | null>(null);
  const topuz = useRef<HTMLSpanElement>(null);
  const bitler = (dx: number, dy: number) => (dx > 16 ? SAG : dx < -16 ? SOL : 0) | (dy < -30 ? YUKARI : dy > 30 ? ASAGI : 0);
  const birak = () => { bas.current = null; setTaban(null); ayarla(kim, 0); };
  return (
    <div className={`as-kol is-${kim}`} role="group" aria-label={`${AD[kim]} kolu: sürükle yürü, yukarı çek zıpla`}
      onPointerDown={(e) => {
        e.preventDefault();
        const r = e.currentTarget.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        bas.current = { x, y, sol: r.left, ust: r.top, bit: 0 }; setTaban({ x, y });
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* yok */ }
      }}
      onPointerMove={(e) => {
        const b = bas.current; if (!b) return;
        const dx = e.clientX - b.sol - b.x, dy = e.clientY - b.ust - b.y, n = Math.min(1, 44 / Math.max(1, Math.hypot(dx, dy)));
        if (topuz.current) topuz.current.style.transform = `translate(${dx * n}px, ${dy * n}px)`;
        const bit = bitler(dx, dy);
        if (bit !== b.bit) { b.bit = bit; ayarla(kim, bit); } // yalnız yön değişince
      }}
      onPointerUp={birak} onPointerCancel={birak}
      onContextMenu={(e) => e.preventDefault()}>
      {taban ? (
        <span className="as-kol-taban" style={{ left: taban.x, top: taban.y }}><span ref={topuz} className="as-kol-top" /></span>
      ) : <span className="as-kol-ipucu">{AD[kim]}: dokun ve sürükle</span>}
    </div>
  );
}

/** Tablet/telefon: tuval yoğunluğu 1.25'te tutulur; 2x çizim zayıf GPU'da kareyi ikiye katlıyor, fark gözle seçilmiyor. */
const DOKUNMATIK_CIHAZ = typeof window !== 'undefined' && (navigator.maxTouchPoints > 0 || 'ontouchstart' in window);

export default function AtesSuMasa({ oda }: { oda: OdaGorunum }) {
  const g = useMemo(() => (oda.oyun?.tur === 'atessu' ? gorunumTamamla(oda.oyun as AtesSuGorunum) : null), [oda.oyun]);
  if (!g) return null;
  return <Sahne oda={oda} g={g} />;
}

/** Klavye: aynı cihazda Kor WASD, Damla oklar; iki cihazda ikisi de kendi karakterin */
function tusBit(k: string): { kim: Kim | null; bit: number } {
  const t: Record<string, [Kim, number]> = {
    a: ['ates', SOL], d: ['ates', SAG], w: ['ates', YUKARI], ' ': ['ates', YUKARI], s: ['ates', ASAGI], e: ['ates', AT], f: ['ates', AT],
    ArrowLeft: ['su', SOL], ArrowRight: ['su', SAG], ArrowUp: ['su', YUKARI], ArrowDown: ['su', ASAGI], Enter: ['su', AT], '/': ['su', AT], '0': ['su', AT],
  };
  const x = t[k.length === 1 ? k.toLowerCase() : k];
  return x ? { kim: x[0], bit: x[1] } : { kim: null, bit: 0 };
}

/** Sayfalı yükleme: bölüm gövdesi gelene dek çizilen boş oda (fizik bu sırada durur) */
const YER_TUTUCU: AtesSuBolum = {
  id: '', ad: '', ipucu: '', dugmeler: [], kollar: [], gecitler: [], platformlar: [],
  harita: ['#'.repeat(24), ...Array.from({ length: 11 }, () => '#' + ' '.repeat(22) + '#'), '#  a A' + ' '.repeat(12) + 'S s  #', '#'.repeat(24)],
};

function Sahne({ oda, g }: { oda: OdaGorunum; g: AtesSuGorunum }) {
  const ben = oda.ben;
  const benimler: Kim[] = useMemo(() => (g.yerel && g.kim ? ['ates', 'su'] : g.kim ? [g.kim] : []), [g.yerel, g.kim]);
  const evMi = g.yerel || g.ev === ben;
  // Masa açılınca önce ana menü; ara menü (Esc / ⏸) ve harita açıkken bu cihazda fizik durur (hamle akışı aynı)
  const [ekran, setEkran] = useState<MenuEkran | null>(() => (dogrudanAl() ? null : 'ana'));
  const [haritaAcik, setHaritaAcik] = useState(false);
  // Ara sahneler oyunda oynar: bölüm başında (önsöz, bölge girişi, durak) ve bitince (kamp, patron, bölge çıkışı, son).
  // Harita ya da menü açıkken beklerler; sahne sürerken fizik durur.
  // Bölüm başına en çok bir kendiliğinden sahne: ardışık sahne zinciri oyunu bekletmesin; kalanlar sonraki bölümlerde sırayla gelir.
  const sahneHakki = useRef(false);
  // "İlk yonca/sandık/parça/tezgâh" olay sahneleri sahne olarak oynamaz: görüldü sayılır, ödül bildirimi olur (K4 N12)
  const [olaylar, setOlaylar] = useState<OlaySahne[]>([]);
  const sahneSec = (gg: AtesSuGorunum) => {
    const olay: OlaySahne[] = [];
    let s = siradakiSahne(gg);
    while (s && s.id.startsWith('ilk-') && olay.length < 8) { sahneGoruldu(s.id); olay.push(s); s = siradakiSahne(gg); }
    return { s, olay };
  };
  const [hikaye, setHikaye] = useState(() => (g.harita ? sahneSec(g).s : null));
  useEffect(() => { sahneHakki.current = true; }, [g.bolum]);
  useEffect(() => {
    if (!g.harita) return;
    const { s, olay } = sahneSec(g);
    if (olay.length) setOlaylar((q) => [...q, ...olay]);
    if (s && sahneHakki.current) { sahneHakki.current = false; setHikaye((o) => o || s); }
  }, [g]);
  const hikayeKapat = () => { if (hikaye) sahneGoruldu(hikaye.id); setHikaye(null); };
  // Sayfalı yükleme: bölümün bölge parçası gelene dek yer tutucu çizilir, fizik durur; bölge ve komşuları arka planda yüklenir
  const { bolum: yuklu, hata: yukHata, yeniden: yukYeniden } = useBolum(g.bolum);
  const bolum = yuklu ?? YER_TUTUCU;
  const bilgi = bolumBilgi(g.bolum);
  useEffect(() => { if (bilgi) bolgeYukle(bilgi.parca.replace(/^yan-/, ''), true).catch(() => undefined); }, [bilgi]);
  // Bölüm sonu ekranı: döngü oynanan bölümün anlık sonucunu (nesne üretmeden) yazar; bölüm oyun sürerken değişirse bölüm geçilmiştir
  const acilis = useAcilis(g.bolum);
  const [bitis, setBitis] = useState<BitisBilgi | null>(null);
  const anlik = useRef({ bolum: '', elmas: 0, toplam: 0, t: 0, yonca: false, oy: false, enIyi: undefined as BitisBilgi['enIyi'] });
  useEffect(() => {
    const a = anlik.current;
    if (a.bolum && a.bolum !== g.bolum && a.oy) setBitis({ bolum: a.bolum, elmas: a.elmas, toplam: a.toplam, sure: Math.round(a.t / 6) / 10, yonca: a.yonca, enIyi: a.enIyi });
    a.oy = false;
  }, [g.bolum]);
  // Arkadaş masası (atessuOrtak): kişisel kayda dokunulmaz; kalınan yer o arkadaşın adıyla saklanır
  const ortak = !g.yerel && !!oda.ayar.atessuOrtak;
  const arkadas = ortak ? oda.oyuncular.find((o) => o.id !== ben && !o.bot) : undefined;
  // Son masa özeti (cihazda): başka/yeni masada "kaldığın masaya dön" önerisi için
  useEffect(() => { if (g.harita && !ortak) sonMasaYaz({ kod: oda.kod, durak: g.harita.durak, bitti: g.harita.bitti.length, zaman: Date.now(), ben: masa.oku().ben }); }, [oda.kod, g.harita, ortak]);
  // Cihaz kaydı: her ilerleme değişiminde yazılır (daha geri bir masa daha ileri kaydı ezmez)
  useEffect(() => {
    const h = g.harita;
    if (!h) return;
    const { sonOdul: _s, elmas: _e, hazir: _h, ...ilerleme } = h;
    const kayit = { surum: 1, ilerleme: { ...ilerleme, hazir: [] }, sonuclar: g.sonuclar };
    if (ortak) {
      if (arkadas) arkadasYaz({ anahtar: arkadasAnahtar(arkadas.ad), ad: arkadas.ad, kod: oda.kod, durak: h.durak, bitti: h.bitti.length, zaman: Date.now(), kayit });
      return;
    }
    const eski = yerelKayit() as { ilerleme?: { bitti?: string[] } } | null;
    if ((eski?.ilerleme?.bitti?.length || 0) > h.bitti.length) return;
    yerelKayitYaz(kayit);
  }, [g.harita, g.sonuclar, ortak, arkadas?.ad, oda.kod]); // eslint-disable-line react-hooks/exhaustive-deps
  // Müzik kancası: ekrana göre parça (dosya yoksa sessiz; atesSuSes.ts)
  useEffect(() => { muzikCal(haritaAcik ? 'harita' : ekran ? 'menu' : 'oyun'); }, [haritaAcik, ekran]);
  useEffect(() => () => muzikDur(), []);
  const oynuyor = oda.asama === 'oyun' && !oda.durdu && !g.bitti && !ekran && !haritaAcik && !hikaye && !bitis && !!yuklu;
  const tuval = useRef<HTMLCanvasElement>(null);
  const kutu = useRef<HTMLDivElement>(null);
  const [elmasSay, setElmasSay] = useState(0);
  const [olum, setOlum] = useState<string | null>(null);
  const kok = useRef<HTMLDivElement>(null);
  // Varsayılan: tam ekran (kullanıcı kapatırsa tercih saklanır). Tarayıcı gerçek tam ekranı yalnız kullanıcı hareketiyle
  // verdiği için ilk dokunuş/tuşta istenir; iOS Safari gibi desteklemeyenlerde CSS tam ekranı (is-tam) kalır.
  const [tam, setTam] = useState(() => { try { return localStorage.getItem('atessu-tam') !== '0'; } catch { return true; } });
  const gercekTam = useRef(false);
  useEffect(() => {
    const f = () => { if (!document.fullscreenElement && gercekTam.current) { gercekTam.current = false; setTam(false); try { localStorage.setItem('atessu-tam', '0'); } catch { /* yok */ } } };
    document.addEventListener('fullscreenchange', f);
    return () => document.removeEventListener('fullscreenchange', f);
  }, []);
  useEffect(() => {
    if (!tam || document.fullscreenElement) return;
    const iste = () => {
      kaldir();
      const el = kok.current;
      if (!el?.requestFullscreen || document.fullscreenElement) return;
      el.requestFullscreen({ navigationUI: 'hide' }).then(() => {
        gercekTam.current = true;
        return (screen.orientation as unknown as { lock?: (o: string) => Promise<void> })?.lock?.('landscape');
      }).catch(() => undefined);
    };
    const kaldir = () => { window.removeEventListener('pointerup', iste, true); window.removeEventListener('keydown', iste, true); };
    window.addEventListener('pointerup', iste, true);
    window.addEventListener('keydown', iste, true);
    return kaldir;
  }, [tam]);
  /** Tam ekran: oyun her zaman ekranı kaplar (CSS); tarayıcı izin verirse gerçek tam ekrana ve yataya da geçer */
  const tamEkran = () => {
    try { localStorage.setItem('atessu-tam', tam ? '0' : '1'); } catch { /* yok */ }
    if (tam) {
      setTam(false);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
      return;
    }
    setTam(true);
    const el = kok.current;
    if (el?.requestFullscreen) {
      el.requestFullscreen().then(() => {
        gercekTam.current = true;
        return (screen.orientation as unknown as { lock?: (o: string) => Promise<void> })?.lock?.('landscape');
      }).catch(() => undefined);
    }
  };
  const [kontrol, setKontrol] = useState<'tus' | 'kol'>(() => { try { return localStorage.getItem('atessu-kontrol2') === 'tus' ? 'tus' : 'kol'; } catch { return 'kol'; } }); // varsayılan joystick
  const kontrolDegis = () => { const y = kontrol === 'kol' ? 'tus' : 'kol'; setKontrol(y); try { localStorage.setItem('atessu-kontrol2', y); } catch { /* yok */ } st.current.dokun = { ates: 0, su: 0 }; };
  const [dokunmatik, setDokunmatik] = useState(() => typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0));
  // Dokunmatik ekranlı PC/tablet: ilk dokunuşta tuşlar belirir (klavye de çalışmaya devam eder)
  useEffect(() => {
    if (dokunmatik) return;
    const f = (e: PointerEvent) => { if (e.pointerType === 'touch') setDokunmatik(true); };
    window.addEventListener('pointerdown', f);
    return () => window.removeEventListener('pointerdown', f);
  }, [dokunmatik]);

  // Değişmeyen çağrılar için güncel değerler
  const arkada = !!(haritaAcik || ekran || bitis || !acilis.bitti);
  const canli = useRef({ g, benimler, evMi, oynuyor, arkada });
  canli.current = { g, benimler, evMi, oynuyor, arkada };

  const st = useRef<{ h: Hazir; d: Dunya; anahtar: string; klavye: Record<Kim, number>; dokun: Record<Kim, number>; uzak: Paket | null; uzakZaman: number; oldum: boolean; gectim: boolean; elmasUzak: number; kalkan: boolean; guvenli: Partial<Record<Kim, { x: number; y: number }>>; tec: string }>(null!);
  const anahtar = `${g.bolum}:${g.deneme}:${yuklu ? 1 : 0}`;
  // Teçhizat fizik ayarıdır (görünümden: iki istemcide aynı). Bölüm ortasında değişirse (dükkân) dünya korunur, ayar yenilenir.
  const tecAnahtar = (g.harita?.techizat || []).join(',');
  if (!st.current || st.current.anahtar !== anahtar) {
    const h = hazirla(bolum, { techizat: g.harita?.techizat });
    st.current = { h, d: yeniDunya(h), anahtar, tec: tecAnahtar, klavye: st.current?.klavye || { ates: 0, su: 0 }, dokun: { ates: 0, su: 0 }, uzak: null, uzakZaman: 0, oldum: false, gectim: false, elmasUzak: 0, kalkan: false, guvenli: {} };
  } else if (st.current.tec !== tecAnahtar) {
    const h = hazirla(bolum, { techizat: g.harita?.techizat });
    st.current.h = h; st.current.tec = tecAnahtar; st.current.d.eldiven = h.tec.eldiven; st.current.d.fener = h.tec.fener;
  }

  useEffect(() => {
    setOlum(g.sonOlum && g.deneme > 0 ? ADI(g.sonOlum.kim, g.sonOlum.neden) : null);
    setElmasSay(0);
    const z = setTimeout(() => setOlum(null), 2200);
    return () => clearTimeout(z);
  }, [anahtar, g.sonOlum, g.deneme]);

  // Yalnız ?masatest sınama kipinde: başsız tarayıcı sınaması dünyayı okuyabilsin
  useEffect(() => {
    if (!(window as unknown as { __masaTest?: unknown }).__masaTest) return;
    (window as unknown as { __atesSu?: unknown }).__atesSu = () => st.current;
    if (import.meta.env.DEV) void import('./atesSuSinamaKipi').then((m) => m.kur(() => st.current)); // çözüm oynatma, durak açma
  }, []);

  // Klavye
  useEffect(() => {
    const yaz = (e: KeyboardEvent, bas: boolean) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      const { kim, bit } = tusBit(e.key);
      if (!kim) return;
      const { benimler: bm, g: gg } = canli.current;
      const hedef: Kim | null = gg.yerel ? kim : bm[0] || null;
      if (!hedef) return;
      e.preventDefault();
      const s = st.current;
      // iki cihazda: hem WASD hem oklar senin karakterine; bitler kim bazında ayrı tutulur ki biri bırakınca öbürü kalsın
      const kanal = hedef;
      const ek = gg.yerel ? 0 : kim === 'su' ? 8 : 0; // oklar 8 kaydırılmış bitlerde
      s.klavye[kanal] = bas ? s.klavye[kanal] | (bit << ek) : s.klavye[kanal] & ~(bit << ek);
    };
    const asagi = (e: KeyboardEvent) => yaz(e, true), yukari = (e: KeyboardEvent) => yaz(e, false);
    const kayip = () => { st.current.klavye = { ates: 0, su: 0 }; };
    window.addEventListener('keydown', asagi); window.addEventListener('keyup', yukari); window.addEventListener('blur', kayip);
    return () => { window.removeEventListener('keydown', asagi); window.removeEventListener('keyup', yukari); window.removeEventListener('blur', kayip); };
  }, []);

  // Esc: oyundayken ara menüyü açar (menü ve harita açıkken kendi Esc'lerini kendileri işler)
  const katman = useRef({ ekran, haritaAcik });
  katman.current = { ekran, haritaAcik };
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const { ekran: ek, haritaAcik: ha } = katman.current;
      if (ek || ha || document.querySelector('.ass-sahne, .asd')) return;
      e.preventDefault(); setEkran('ara');
    };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, []);

  // Uzak paketler
  useEffect(() => masa.akisDinle((m) => {
    if (m.t !== 'akis') return;
    const p = m.v as Paket, s = st.current, { g: gg, evMi: ev, benimler: bm } = canli.current;
    if (!p || p.n !== gg.deneme || p.b !== gg.bolum) return;
    const kim: Kim | null = m.o === gg.oyuncular[0] ? 'ates' : m.o === gg.oyuncular[1] ? 'su' : null;
    if (!kim || bm.includes(kim)) return;
    s.uzak = p; s.uzakZaman = performance.now();
    const k = s.d[kim];
    if (p.k?.length === 4) {
      const [x, y, vx, vy] = p.k;
      const uzak = Math.hypot(x - k.x, y - k.y) > 1.2;
      k.x = uzak ? x : k.x + (x - k.x) * 0.6; k.y = uzak ? y : k.y + (y - k.y) * 0.6; k.vx = vx; k.vy = vy;
    }
    k.kapida = !!p.kp;
    s.h.elmaslar.forEach((e, i) => { if (e.renk === kim && p.e & (1 << i)) s.d.elmas[i] = true; });
    if (p.yo && s.h.bolum.yonca) s.d.yonca = true;
    if (!ev && p.w && m.o === gg.ev) {
      p.w.k.forEach((b, i) => { const t = s.d.kutular[i]; if (t && b.length === 3) { t.x = b[0]; t.y = b[1]; t.vy = b[2]; } });
      p.w.p.forEach((b, i) => { const t = s.d.platformlar[i]; if (t && b.length >= 2) { t.x = b[0]; t.y = b[1]; } });
      p.w.l.forEach((v, i) => { if (i < s.d.kollar.length) s.d.kollar[i] = !!v; });
      p.w.a?.forEach((v, i) => { if (v && i < s.d.anahtar.length) s.d.anahtar[i] = true; });
      p.w.z?.forEach((v, i) => { if (i < s.d.terazi.length) s.d.terazi[i] = Math.max(-1, Math.min(1, v)); });
      p.w.y?.forEach((v, i) => { if (i < s.d.yanik.length && v > s.d.yanik[i]) s.d.yanik[i] = v; });
      p.w.bo?.forEach((v, i) => { const b = s.d.bocek[i]; if (b && v) b.olu = true; });
      if (p.w.cn) s.d.canavar = p.w.cn.flatMap(([n, cx, cy, yon, olcek, dost, can], i) => {
        const t = s.h.bolum.canavarlar?.[n]; if (!t || !CANAVARLAR[t.id]) return [];
        const o = s.d.canavar[i]?.n === n ? s.d.canavar[i] : { ...yeniCanavar(t.id, cx, cy), n };
        const uzak = Math.hypot(cx - o.x, cy - o.y) > 1.2;
        return [{ ...o, x: uzak ? cx : o.x + (cx - o.x) * 0.6, y: uzak ? cy : o.y + (cy - o.y) * 0.6, yon: (yon < 0 ? -1 : 1) as 1 | -1, olcek, dost: !!dost, can }];
      });
      p.w.ts?.forEach((v, i) => { const t = s.d.kutular[i]; if (t && t.su !== undefined) t.su = v; });
      if (p.w.ek) s.d.ek = p.w.ek; // eklenti durumları: ev oyuncusunun dünyası geçerli
      if (Math.abs(p.w.t - s.d.t) > 20) s.d.t = p.w.t;
    }
  }), []);

  // Döngü: sabit adım + çizim + yayın
  useEffect(() => {
    let onceki: Konumlar | null = null;
    const kOnce = yeniKonum(), kSimdi = yeniKonum(), kAra = yeniKonum();
    const sonW: Record<string, string> = {}; let sonTamYayin = 0;
    let raf = 0, son = performance.now(), birikim = 0, sonYayin = 0, sonElmas = -1, sonYonca = false, sonCiz = performance.now(), gizliydi = false;
    const anim = { a: yeniAnim(), anahtar: '' };
    const renk = renkOku();
    const gozlem = new MutationObserver(() => { jetonBellek.clear(); Object.assign(renk, renkOku()); });
    gozlem.observe(document.documentElement, { attributes: true, attributeFilter: ['data-arayuz'] });
    const tur = (simdi: number) => {
      raf = requestAnimationFrame(tur);
      const s = st.current, { g: gg, benimler: bm, evMi: ev, oynuyor: oy, arkada: ark } = canli.current;
      // Yakalama tavanı: karede en çok 3 fizik adımı (ölüm sarmalı yok); gizliyken hiç adım yok
      if (document.hidden) { birikim = 0; son = simdi; return; }
      birikim = Math.min(ADIM * 3, birikim + (simdi - son) / 1000); son = simdi;
      const girdi = (kim: Kim) => {
        const kl = s.klavye[kim];
        return (kl | (kl >> 8) | s.dokun[kim]) & GIRDI_MASKE;
      };
      while (birikim >= ADIM) {
        birikim -= ADIM;
        if (!oy) continue;
        const uzakG = s.uzak && simdi - s.uzakZaman < 600 ? s.uzak.g : 0;
        const giris = { ates: bm.includes('ates') ? girdi('ates') : uzakG, su: bm.includes('su') ? girdi('su') : uzakG };
        if (!bm.length) { giris.ates = 0; giris.su = 0; }
        const onceOlum = s.d.olum;
        onceki = konumAl(s.d, kOnce);
        adim(s.h, s.d, giris, bm);
        for (const k of bm) { const c = s.d[k]; if (!c.olu && c.yerde > 0) s.guvenli[k] = { x: c.x, y: c.y }; }
        // Taş Deri: bölümde bir kez ölümü emer; karakter son güvenli yerinde dirilir
        if (s.d.olum && !onceOlum && !s.kalkan && gg.harita?.hazir?.includes('tasDeri') && bm.includes(s.d.olum.kim) && s.guvenli[s.d.olum.kim]) {
          const kim = s.d.olum.kim, c = s.d[kim], gv = s.guvenli[kim]!;
          s.kalkan = true; c.olu = false; c.x = gv.x; c.y = gv.y; c.vx = 0; c.vy = 0; s.d.olum = null;
          sesCal('isle'); titret(20);
          masa.hamle({ t: 'kalkan', bolum: gg.bolum, deneme: gg.deneme });
        }
        if (s.d.olum && !onceOlum && !s.oldum) {
          s.oldum = true;
          sesCal('kaybet'); titret([30, 40, 30]);
          setOlum(ADI(s.d.olum.kim, s.d.olum.neden));
          masa.hamle({ t: 'oldu', bolum: gg.bolum, deneme: gg.deneme, kim: s.d.olum.kim, neden: s.d.olum.neden });
        }
      }
      let n = 0; for (const e of s.d.elmas) if (e) n++; // kare içinde dizi üretmeden say
      { const a = anlik.current; // bölüm sonu ekranı için anlık sonuç (yalnız alan yazılır)
        if (a.bolum !== gg.bolum) { a.bolum = gg.bolum; a.enIyi = gg.sonuclar[gg.bolum]; }
        a.oy = oy; a.elmas = n; a.toplam = s.h.elmaslar.length; a.t = s.d.t; a.yonca = s.d.yonca; }
      if (n !== sonElmas) { if (sonElmas >= 0 && n > sonElmas) sesCal('isle'); sonElmas = n; setElmasSay(n); }
      if (s.d.yonca !== sonYonca) { if (s.d.yonca) { sesCal('kazan'); titret(20); } sonYonca = s.d.yonca; }
      // Bölüm sonu: ev oyuncusu bildirir (iki cihazda uzak karakterin kapıda olduğunu kendi paketi söyler)
      if (oy && ev && !s.gectim && !s.d.olum) {
        const uzakKapida = gg.yerel || (s.uzak?.kp === 1 && simdi - s.uzakZaman < 1000);
        const kapi = gg.yerel ? ikisiKapida(s.d) : bm.every((k) => s.d[k].kapida) && uzakKapida;
        if (kapi) { s.gectim = true; sesCal('kazan'); titret(40); masa.hamle({ t: 'gec', bolum: gg.bolum, elmas: n, sure: Math.round(s.d.t / 6) / 10, yonca: s.d.yonca }); }
      }
      // Yayın ~20/sn (aynı cihazda gerek yok)
      if (oy && !gg.yerel && bm.length && simdi - sonYayin > 50) {
        sonYayin = simdi;
        const kim = bm[0], k = s.d[kim];
        let e = 0;
        s.h.elmaslar.forEach((x, i) => { if (x.renk === kim && s.d.elmas[i]) e |= 1 << i; });
        const p: Paket = { n: gg.deneme, b: gg.bolum, k: [k.x, k.y, k.vx, k.vy].map((v) => Math.round(v * 1000) / 1000), g: girdi(kim), e, kp: k.kapida ? 1 : 0, yo: s.d.yonca ? 1 : 0 };
        if (ev) {
          p.w = {
            k: s.d.kutular.map((b) => [b.x, b.y, b.vy].map((v) => Math.round(v * 1000) / 1000)),
            p: s.d.platformlar.map((b) => [Math.round(b.x * 1000) / 1000, Math.round(b.y * 1000) / 1000]),
            l: s.d.kollar.map((v) => (v ? 1 : 0)), t: s.d.t,
          };
          // Seyrek değişen alanlar yalnız değişince (ve tazeleme için ~1 sn'de bir) gönderilir: paket küçülür, alıcı yoksa eskisini tutar
          const tazele = simdi - sonTamYayin > 1000;
          if (tazele) sonTamYayin = simdi;
          const ekle = <A extends 'a' | 'z' | 'y' | 'bo' | 'ts' | 'cn' | 'ek'>(ad: A, v: NonNullable<NonNullable<Paket['w']>[A]> | undefined) => {
            if (v === undefined) return;
            const j = JSON.stringify(v);
            if (tazele || sonW[ad] !== j) { sonW[ad] = j; p.w![ad] = v; }
          };
          ekle('a', s.d.anahtar.map((v) => (v ? 1 : 0)));
          ekle('z', s.d.terazi.map((v) => Math.round(v * 1000) / 1000));
          ekle('y', s.d.yanik.map((v) => Math.round(v * 100) / 100));
          ekle('bo', s.d.bocek.map((b) => (b.olu ? 1 : 0)));
          ekle('ts', s.d.kutular.map((b) => b.su ?? 0));
          ekle('ek', s.d.ek);
          ekle('cn', s.d.canavar.map((c) => [c.n, Math.round(c.x * 1000) / 1000, Math.round(c.y * 1000) / 1000, c.yon, Math.round(c.olcek * 100) / 100, c.dost ? 1 : 0, c.can]));
        }
        masa.akis(p);
      }
      // Menü/harita/sahne açıkken (oyun durmuşken) sahne örtü altında: ~8 kare/sn çiz, menü tuvallerine yer aç
      if (ark && !oy && simdi - sonCiz < 125) return;
      if (document.hidden) gizliydi = true;
      else if (ark && !oy) gizliydi = true; // yavaş çizim çözünürlük ölçümünü bozmasın; dönünce sıfırlanır
      else if (gizliydi) { gizliydi = false; cozunurlukSifirla(); } else cozunurlukAyarla(simdi - sonCiz);
      if (perf) perfKare(simdi - sonCiz, tuval.current, !oy ? (ark ? 'menü' : 'bekliyor') : 'oynuyor', s.h);
      const dtG = Math.min(0.05, (simdi - sonCiz) / 1000); sonCiz = simdi;
      if (anim.anahtar !== s.anahtar) { anim.a = yeniAnim(); anim.anahtar = s.anahtar; }
      animYurut(anim.a, s.d, dtG, s.h);
      rehberAyar.surekli = !!gg.harita?.hazir?.includes('sesFisegi');
      s.d.bagYavas = !!gg.harita?.hazir?.includes('bagIksiri');
      { const hz = gg.harita?.hazir || []; s.d.etki = { donusum: hz.includes('donusum'), pelerin: hz.includes('golgePelerini'), arinma: hz.includes('arinma') }; }
      rehberAyar.elmaslar = !!gg.harita?.hazir?.includes('cifteSes');
      if (s.d.tuket?.length) { // tek kullanımlık iksir harcandı: sunucuya bildir (yalnız kendi karakterimiz oynayan cihaz)
        for (const iksir of s.d.tuket) { if (bm.length) masa.hamle({ t: 'tuket', iksir, bolum: gg.bolum }); sesCal('isle'); }
        s.d.tuket = [];
      }
      s.d.tuyHafif = !!gg.harita?.hazir?.includes('tuyHafifligi');
      // Ara değer: fizik 60/sn sabit adımlı; ekran daha hızlıysa iki adım arasını karıştırarak çiz (titreme yok)
      const geri = onceki && oy ? araDeger(s.d, onceki, birikim / ADIM, kSimdi, kAra) : null;
      ciz(tuval.current, s.h, s.d, renk, simdi / 1000, anim.a, dtG);
      if (geri) konumKoy(s.d, geri);
    };
    raf = requestAnimationFrame(tur);
    return () => { cancelAnimationFrame(raf); gozlem.disconnect(); };
  }, []);

  const dokun = (kim: Kim, bit: number, bas: boolean) => {
    const s = st.current;
    s.dokun[kim] = bas ? s.dokun[kim] | bit : s.dokun[kim] & ~bit;
    if (bas) titret(8);
  };
  const kolAyarla = (kim: Kim, b: number) => { const s = st.current; const eski = s.dokun[kim]; s.dokun[kim] = b; if ((b & ~eski) !== 0) titret(6); };
  const Tus = (p: { kim: Kim; bit: number; etiket: string; ikon: React.ReactNode }) => <DokunTus key={`${p.kim}-${p.bit}`} {...p} dokun={dokun} />;
  const Kol = (kim: Kim) => <DokunKol key={`kol-${kim}`} kim={kim} ayarla={kolAyarla} />;
  const Atis = (kim: Kim) => Tus({ kim, bit: AT, etiket: kim === 'ates' ? 'Kor ateş topu at' : 'Damla su topu at', ikon: kim === 'ates' ? <Flame size={24} /> : <Droplet size={24} /> });
  const kume = (kim: Kim, tek?: boolean) => kontrol === 'kol' ? (
    <div className={`as-kume is-kol${tek ? ' is-tek' : ''}`}>{Kol(kim)}{Tus({ kim, bit: YUKARI, etiket: `${AD[kim]} zıpla`, ikon: <ArrowUp size={26} /> })}{Atis(kim)}</div>
  ) : (
    <div className={`as-kume${tek ? ' is-tek' : ''}`} role="group" aria-label={`${AD[kim]} tuşları`}>
      <div className="as-yon">
        {Tus({ kim, bit: SOL, etiket: `${AD[kim]} sola`, ikon: <ArrowLeft size={26} /> })}
        {Tus({ kim, bit: SAG, etiket: `${AD[kim]} sağa`, ikon: <ArrowRight size={26} /> })}
      </div>
      <div className="as-yon">
        {Tus({ kim, bit: ASAGI, etiket: `${AD[kim]} merdivenden in`, ikon: <ArrowDown size={22} /> })}
        {Tus({ kim, bit: YUKARI, etiket: `${AD[kim]} zıpla ya da tırman`, ikon: <ArrowUp size={26} /> })}
      </div>
      {Atis(kim)}
    </div>
  );

  const ad = (id: string) => (id === ben ? 'Sen' : oda.oyuncular.find((o) => o.id === id)?.ad || 'Oyuncu');
  const toplam = st.current.h.elmaslar.length;
  // renk başına elmas (madalyonlar); elmasSay değişince yeniden hesaplanır
  const elmasRenk = { ates: 0, su: 0 }, elmasToplam = { ates: 0, su: 0 };
  st.current.h.elmaslar.forEach((e, i) => { elmasToplam[e.renk]++; if (st.current.d.elmas[i]) elmasRenk[e.renk]++; });
  const kurucu = oda.kurucu === ben || g.yerel;

  return (
    <div className={`as-kok${tam ? ' is-tam' : ''}${haritaAcik || ekran || bitis || !acilis.bitti ? ' is-arkada' : ''}`} data-kat="birlikte" ref={kok}>
      <div className="as-sahne" ref={kutu}>
        {/* Oyun içi gösterge: sahnenin üstüne oturan yarı saydam taş-altın HUD (oyunu kapatmaz; yalnız düğmeler tıklanır) */}
        <div className="as-hud">
          <div className="as-hud-ikili">
            <span className="as-madalyon is-ates" title={`${AD.ates}: ${ad(g.oyuncular[0])}`}>
              <span className="as-madalyon-amblem"><KorSimge /></span>
              <span className="as-madalyon-yazi"><b>{AD.ates}</b><small>{ad(g.oyuncular[0])}{g.yerel && g.kim === 'su' ? ' (yanındaki)' : ''}</small></span>
              <span className="as-madalyon-elmas" aria-label="Kor elmasları">{elmasRenk.ates}/{elmasToplam.ates}</span>
            </span>
            <span className="as-madalyon is-su" title={`${AD.su}: ${g.yerel && g.kim === 'ates' ? 'yanındaki kişi' : ad(g.oyuncular[1])}`}>
              <span className="as-madalyon-amblem"><DamlaSimge /></span>
              <span className="as-madalyon-yazi"><b>{AD.su}</b><small>{g.yerel && g.kim === 'ates' ? 'yanındaki kişi' : ad(g.oyuncular[1])}</small></span>
              <span className="as-madalyon-elmas" aria-label="Damla elmasları">{elmasRenk.su}/{elmasToplam.su}</span>
            </span>
          </div>
          <div className="as-levha" aria-live="polite">
            <span className="as-levha-no">{bolumSira(g.bolum) < 0 ? <>Yan bölüm<i aria-label={`zorluk ${bilgi?.zorluk ?? '?'} / 10`}> · {zorlukNokta(bilgi?.zorluk)}</i></> : HIKAYE.includes(g.bolum) ? <>Bölüm {HIKAYE.indexOf(g.bolum) + 1}<i>/{HIKAYE.length}</i></> : 'Bölüm'}</span>
            <b className="as-levha-ad">{bilgi?.ad ?? bolum.ad}</b>
            <span className="as-levha-alt" title="Toplam elmas · deneme">◆ {elmasSay}/{toplam}<span aria-hidden="true"> · </span>↻ {g.olum}</span>
          </div>
          <div className="as-hud-dugmeler">
            <button type="button" className="as-hud-dugme" onClick={() => setEkran('ara')} title="Duraklat (Esc)" aria-label="Duraklat"><Pause size={18} aria-hidden="true" /></button>
            <button type="button" className="as-hud-dugme" onClick={() => setHaritaAcik(true)} title="Harita" aria-label="Harita"><HaritaSimge size={18} aria-hidden="true" /></button>
            <button type="button" className="as-hud-dugme" onClick={() => masa.hamle({ t: 'bastan' })} title="Bölümü baştan" aria-label="Bölümü baştan"><RotateCcw size={18} aria-hidden="true" /></button>
          </div>
        </div>
        <canvas ref={tuval} className="as-tuval" role="img" aria-label={`${bolum.ad}: ${bolum.ipucu}`} />
        {/* bölüm ipucu: oyun başlayınca tuvalin altında belirir ve kendiliğinden söner (yazı akışı sayfayı itmez) */}
        {oynuyor && bolum.ipucu && <p className="as-ipucu" key={`${g.bolum}-${g.deneme}`}>{bolum.ipucu}</p>}
        {!yuklu && (
          <p className="as-duyuru as-yukleniyor" role="status">
            {yukHata ? <>Bölüm yüklenemedi. <button type="button" onClick={yukYeniden}>Yeniden dene</button></> : 'Bölüm yükleniyor…'}
          </p>
        )}
        {olum && <p className="as-duyuru is-hata" role="status">{olum} Bölüm baştan.</p>}
        {g.bitti && <p className="as-duyuru is-ok" role="status">{HIKAYE.length} bölümün hepsi bitti. Birlikte kazandınız!</p>}
      </div>
      {dokunmatik && benimler.length > 0 && oynuyor && (
        <div className={`as-tuslar${benimler.length > 1 ? ' is-iki' : ''}${kontrol === 'kol' ? ' is-kol' : ''}`}>
          {benimler.length > 1 ? (<>{kume('ates')}{kume('su')}</>) : kume(benimler[0], true)}
        </div>
      )}
      {g.harita && <AtesSuOdul g={g} olaylar={olaylar} />}
      {acilis.bitti && hikaye && !ekran && !haritaAcik && !bitis && <AtesSuSahne key={hikaye.id} sahne={hikaye} onKapat={hikayeKapat} />}
      {bitis && !ekran && !haritaAcik && (
        <AtesSuBitis b={bitis} kurucu={kurucu} onSonraki={() => setBitis(null)} onHarita={() => { setBitis(null); setHaritaAcik(true); }}
          onTekrar={() => { const d = bolumDuragi(bitis.bolum); masa.hamle(d ? { t: 'sec', durak: d.id } : { t: 'yan', bolum: bitis.bolum }); setBitis(null); }} />
      )}
      {!acilis.bitti && <AtesSuYukleme oran={acilis.oran} hata={acilis.hata} onYeniden={acilis.yeniden} />}
      {acilis.bitti && ekran && !haritaAcik && (
        <AtesSuMenu tur={ekran} g={g} kurucu={kurucu} dokunmatik={dokunmatik && benimler.length > 0} kontrol={kontrol} onKontrol={kontrolDegis} tam={tam} onTam={tamEkran}
          onDevam={() => setEkran(null)} onHarita={() => setHaritaAcik(true)} onAnaMenu={() => setEkran('ana')}
          onBastan={() => { masa.hamle({ t: 'bastan' }); setEkran(null); }} kod={oda.kod} />
      )}
      {haritaAcik && g.harita && <AtesSuHarita g={g} kurucu={kurucu} onKapat={() => setHaritaAcik(false)} onGit={() => setEkran(null)} />}
    </div>
  );
}

function KorSimge() {
  return <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M10 19c-5 0-7-4-4.5-8 .8 1.6 2 1.6 2.4.3.6-3 2.5-5.6 4.3-6.8-.6 3.6 3.8 5 2.6 10-.6 2.8-2.4 4.5-4.8 4.5z" fill="var(--a-kor)" /></svg>;
}
function DamlaSimge() {
  return <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M10 19c-4 0-6-3-5-6.5C6 9 10 4 10 1c0 3 4 8 5 11.5 1 3.5-1 6.5-5 6.5z" fill="var(--a-damla)" /></svg>;
}

/* ------------------------------------------------------------ çizim ------------------------------------------------------------ */

const JETONLAR = ['--a-kor', '--a-damla', '--a-lav', '--a-su', '--a-zehir', '--a-magara', '--a-magara-2', '--a-kaya', '--a-kaya-2', '--a-mekanizma', '--a-kar', '--a-isik',
  '--a-ahsap', '--a-ahsap-2', '--a-metal', '--a-metal-2', '--a-hata', '--a-bag-1', '--a-bag-2', '--a-bag-3', '--a-bag-4', '--a-bag-5', '--a-yanak', '--a-gok', '--a-gok-2', '--a-uzak', '--a-yaprak', '--a-yaprak-2', '--a-yosun', '--a-cicek', '--a-mantar', '--a-kurukok', '--a-bocek'] as const;
type Renk = Record<(typeof JETONLAR)[number], string>;
function renkOku(): Renk {
  const cs = getComputedStyle(document.documentElement);
  return Object.fromEntries(JETONLAR.map((j) => [j, cs.getPropertyValue(j).trim() || '#888'])) as Renk;
}

type Parca = { x: number; y: number; vx: number; vy: number; om: number; omMax: number; r: number; renk: keyof Renk };
type GorselK = { y: number; sx: number; sy: number; hava: boolean; ilk: boolean; sivi?: boolean };
type Anim = { ates: GorselK; su: GorselK; parca: Parca[]; kam?: { x: number; y: number; z: number; hz: number }; dug?: number[]; halka?: { x: number; y: number; t: number; renk: string }[]; /** efekt parçacıkları (atesSuEfekt fiziği) ve canavarların önceki hâli */ ef?: Efekt[]; cn?: Map<number, CnBilgi>; cnYedek?: Map<number, CnBilgi>; cnHavuz?: CnBilgi[] };
type CnBilgi = { x: number; y: number; dost: boolean; adet: number; id: string };
const yeniAnim = (): Anim => ({ ates: { y: 0, sx: 1, sy: 1, hava: false, ilk: true }, su: { y: 0, sx: 1, sy: 1, hava: false, ilk: true }, parca: [] });

/** Görsel durum: basamakta konum yumuşar, inişte basılma + toz, zıplamada uzama; Kor kıvılcım, Damla damlacık saçar */
function animYurut(a: Anim, d: Dunya, dt: number, h?: Hazir) {
  for (const kim of ['ates', 'su'] as Kim[]) {
    const k = d[kim], g = a[kim];
    // Sıçrama: ayak sıvıya girdiği an damlacıklar (sıvının renginde)
    if (h) {
      const ci = Math.floor(k.x + KAR_G / 2), cj = Math.floor(k.y + KAR_Y - 0.31), c3 = h.hucre[cj]?.[ci];
      const sivida = (c3 === 'W' || c3 === 'L' || c3 === 'Z') && !sonduMu(h, d, ci, cj);
      if (sivida && !g.sivi) {
        const renk = c3 === 'W' ? '--a-su' : c3 === 'L' ? '--a-lav' : '--a-zehir';
        for (let i = 0; i < 14; i++) a.parca.push({ x: k.x + KAR_G / 2 + (Math.random() - 0.5) * 0.5, y: cj + 0.3, vx: (Math.random() - 0.5) * 3.5, vy: -2.5 - Math.random() * 3, om: 0.6, omMax: 0.6, r: 0.05, renk });
      }
      g.sivi = sivida;
    }
    if (g.ilk || Math.abs(k.y - g.y) > 1.2) { g.y = k.y; g.ilk = false; } else g.y += (k.y - g.y) * Math.min(1, dt * 22);
    const yerde = k.yerde > 0 && k.vy === 0;
    if (g.hava && yerde) {
      g.sx = 1.22; g.sy = 0.78;
      for (let i = 0; i < 7; i++) a.parca.push({ x: k.x + KAR_G / 2 + (Math.random() - 0.5) * 0.6, y: k.y + KAR_Y - 0.05, vx: (Math.random() - 0.5) * 2.4, vy: -Math.random() * 1.2, om: 0.45, omMax: 0.45, r: 0.06, renk: '--a-kaya-2' });
    }
    if (!g.hava && !yerde && k.vy < -4) { g.sx = 0.82; g.sy = 1.2; }
    g.hava = !yerde;
    g.sx += (1 - g.sx) * Math.min(1, dt * 10); g.sy += (1 - g.sy) * Math.min(1, dt * 10);
    if (k.olu) continue;
    const yuruyor = Math.abs(k.vx) > 0.1;
    if (kim === 'ates' && Math.random() < (yuruyor ? 0.5 : 0.2)) a.parca.push({ x: k.x + KAR_G / 2 + (Math.random() - 0.5) * 0.3, y: k.y + 0.1, vx: (Math.random() - 0.5) * 0.6 - k.vx * 0.05, vy: -1 - Math.random(), om: 0.6, omMax: 0.6, r: 0.045, renk: Math.random() < 0.5 ? '--a-isik' : '--a-lav' });
    if (kim === 'su' && yuruyor && yerde && Math.random() < 0.35) a.parca.push({ x: k.x + KAR_G / 2 - k.yon * 0.3, y: k.y + KAR_Y - 0.15, vx: -k.yon * (0.5 + Math.random()), vy: -1.5 - Math.random(), om: 0.5, omMax: 0.5, r: 0.045, renk: '--a-su' });
  }
  for (const p of a.parca) { p.om -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.renk === '--a-isik' || p.renk === '--a-lav' ? -0.5 : 6) * dt; }
  { let w = 0; for (const p of a.parca) if (p.om > 0) a.parca[w++] = p; a.parca.length = w; if (w > 120) a.parca.splice(0, w - 120); } // yerinde sıkıştır (ayırmasız)
  // Canavar efektleri: yok olan → patlama (+ sıvıdaysa buhar), arınan → arınma halkası, bölünen → mürekkep; patron/böcek ortam efektleri
  // İki Map dönüşümlü kullanılır (her karede yeni Map yok); değer nesneleri de yeniden kullanılır
  const ef = a.ef || [], once = a.cn, simdi = a.cnYedek || new Map<number, CnBilgi>();
  const havuz = a.cnHavuz || (a.cnHavuz = []);
  for (const v of simdi.values()) havuz.push(v);
  simdi.clear();
  for (const c of d.canavar) {
    const [w, hh] = canavarBoy(c), v = simdi.get(c.n);
    if (v) { v.x = c.x + w / 2; v.y = c.y + hh / 2; v.dost = c.dost || v.dost; v.adet++; v.id = c.id; }
    else { const y = havuz.pop() || { x: 0, y: 0, dost: false, adet: 0, id: '' }; y.x = c.x + w / 2; y.y = c.y + hh / 2; y.dost = !!c.dost; y.adet = 1; y.id = c.id; simdi.set(c.n, y); }
    if (!c.dost && Math.random() < dt * 4) {
      if (c.id === 'kivilcimBocegi' || c.id === 'magmaOrdegi') ef.push(...YAYICI.kivilcim(c.x + w / 2, c.y + 0.1, Math.random, 1));
      if (c.id === 'simyaGolgesi' || c.id === 'kondukturGolem') ef.push(...YAYICI.duman(c.x + w / 2, c.y, Math.random, 1));
    }
  }
  if (once) for (const [n, o] of once) {
    const y = simdi.get(n);
    if (!y) ef.push(...YAYICI.patlama(o.x, o.y, Math.random), ...(CANAVARLAR[o.id]?.zayif === 'su' ? YAYICI.buhar(o.x, o.y, Math.random, 8) : []));
    else if (y.dost && !o.dost) ef.push(...YAYICI.arinma(y.x, y.y, Math.random));
    else if (y.adet > o.adet) ef.push(...YAYICI.murekkep(y.x, y.y, Math.random));
  }
  a.cnYedek = once; a.cn = simdi;
  if (ef.length > kalite.efekt) ef.splice(0, ef.length - kalite.efekt); // kademeye göre parçacık tavanı
  a.ef = efektAdimYerinde(ef, dt, h ? (ex, ey) => h.hucre[Math.floor(ey)]?.[Math.floor(ex)] === '#' : undefined);
}

/** Ara değer çizimi için hareketli nesnelerin konumları (düz diziler). Diziler yeniden kullanılır: kare/adım başına ayırma yok. */
type Konumlar = { k: number[]; b: number[]; p: number[]; c: number[] };
const yeniKonum = (): Konumlar => ({ k: [0, 0, 0, 0], b: [], p: [], c: [] });
function konumAl(d: Dunya, q: Konumlar = yeniKonum()): Konumlar {
  q.k[0] = d.ates.x; q.k[1] = d.ates.y; q.k[2] = d.su.x; q.k[3] = d.su.y;
  q.b.length = 0; for (const o of d.kutular) q.b.push(o.x, o.y);
  q.p.length = 0; for (const o of d.platformlar) q.p.push(o.x, o.y);
  q.c.length = 0; for (const o of d.canavar) q.c.push(o.n, o.x, o.y);
  return q;
}
function konumKoy(d: Dunya, q: Konumlar) {
  d.ates.x = q.k[0]; d.ates.y = q.k[1]; d.su.x = q.k[2]; d.su.y = q.k[3];
  for (let i = 0; i < d.kutular.length; i++) { if (q.b.length > i * 2) { const o = d.kutular[i]; o.x = q.b[i * 2]; o.y = q.b[i * 2 + 1]; } }
  for (let i = 0; i < d.platformlar.length; i++) { if (q.p.length > i * 2) { const o = d.platformlar[i]; o.x = q.p[i * 2]; o.y = q.p[i * 2 + 1]; } }
  for (let i = 0; i < d.canavar.length; i++) { const o = d.canavar[i]; if (q.c[i * 3] === o.n) { o.x = q.c[i * 3 + 1]; o.y = q.c[i * 3 + 2]; } }
}
/** Tek eksen çifti ara değeri: bir kareden uzun sıçramalar (ışınlanma, diriliş) karıştırılmaz. out[i], out[i+1] yazılır. */
function araIki(out: number[], i: number, x0: number, x1: number, y0: number, y1: number, a: number) {
  if (Math.abs(x1 - x0) + Math.abs(y1 - y0) > 1) { out[i] = x1; out[i + 1] = y1; }
  else { out[i] = x0 + (x1 - x0) * a; out[i + 1] = y0 + (y1 - y0) * a; }
}
/** Dünyayı önceki adımla şimdiki arasında `t` (0…1) oranına çeker; geri almak için şimdiki konumları `simdi`ye yazıp döndürür. */
function araDeger(d: Dunya, o: Konumlar, t: number, simdi: Konumlar = yeniKonum(), ara: Konumlar = yeniKonum()): Konumlar {
  konumAl(d, simdi);
  const a = Math.max(0, Math.min(1, t));
  for (let i = 0; i < 4; i += 2) araIki(ara.k, i, o.k[i], simdi.k[i], o.k[i + 1], simdi.k[i + 1], a);
  for (const ad of ['b', 'p'] as const) {
    const s0 = o[ad], s1 = simdi[ad], out = ara[ad];
    out.length = s1.length;
    for (let i = 0; i < s1.length; i += 2) {
      if (s0.length === s1.length) araIki(out, i, s0[i], s1[i], s0[i + 1], s1[i + 1], a); else { out[i] = s1[i]; out[i + 1] = s1[i + 1]; }
    }
  }
  const sc = simdi.c, oc = o.c, ac = ara.c;
  ac.length = sc.length;
  for (let i = 0; i < sc.length; i += 3) {
    ac[i] = sc[i];
    if (oc.length === sc.length && oc[i] === sc[i]) araIki(ac, i + 1, oc[i + 1], sc[i + 1], oc[i + 2], sc[i + 2], a);
    else { ac[i + 1] = sc[i + 1]; ac[i + 2] = sc[i + 2]; }
  }
  konumKoy(d, ara);
  return simdi;
}

/** Kameranın en çok yaklaşma payı (0.15 = %15) */
const ZOOM_EK = 0.15;
/** Renk jetonu önbelleği: getComputedStyle her karede çağrılırsa stil yeniden hesaplanır (donma) */
const jetonBellek = new Map<string, string>();
const jetonCoz = (j: string) => {
  let v = jetonBellek.get(j);
  if (v === undefined) { v = getComputedStyle(document.documentElement).getPropertyValue(j).trim() || '#888'; jetonBellek.set(j, v); }
  return v;
};
const hedefBellek = new WeakMap<Hazir, string[]>();
/** Güvenli çizim: tek bir çizim hatası (ör. eksi yarıçap) karenin geri kalanını — karakterler, sıvılar, mekanizmalar —
 * her karede silmesin; tuval durumu sıfırlanır, hata bir kez raporlanır. */
let cizimHatasi = false;
/** Performans göstergesi (adrese ?perf eklenince): gerçek cihazda kare süresi ve takılmaları görmek için. DOM'a saniyede bir
 *  yazılır (React'e dokunmaz). Gösterir: fps, kare p95, en uzun kare, takılma (>50 ms) sayısı, tuval çözünürlüğü, kademe. */
const perf = fpsKayitAcik();
const perfV = { kareler: [] as number[], son: 0, takilma: 0, snTak: 0, el: null as HTMLDivElement | null };
function perfKare(ms: number, c: HTMLCanvasElement | null, durum: string, h: Hazir) {
  perfV.kareler.push(ms); if (ms > 50) { perfV.takilma++; perfV.snTak++; }
  const simdi = performance.now();
  if (simdi - perfV.son < 1000) return;
  perfV.son = simdi;
  const l = perfV.kareler.sort((a, b) => a - b); perfV.kareler = [];
  if (!perfV.el) { perfV.el = Object.assign(document.createElement('div'), { style: 'position:fixed;left:4px;top:4px;z-index:99999;font:11px/1.3 monospace;color:#0f0;background:rgba(0,0,0,.7);padding:3px 6px;pointer-events:none;white-space:pre' }); document.body.appendChild(perfV.el); }
  const p95 = l[Math.floor(l.length * 0.95)] || 0, enUzun = l[l.length - 1] || 0;
  const mod = document.fullscreenElement ? 'tam ekran' : document.querySelector('.as-kok.is-tam') ? 'sayfa içi tam' : 'normal';
  fpsOrnek(l.length, p95, enUzun, perfV.snTak, { mod, pencere: `${innerWidth}×${innerHeight}@${devicePixelRatio} ${innerWidth > innerHeight ? 'yatay' : 'dikey'}`, durum, bolum: h.bolum.id, tema: temaBul(h, bolumSira(h.bolum.id)), tuval: c ? `${c.width}×${c.height}` : '', kalite: `${kalite.kademe} k${cozunurluk.k.toFixed(2)}` });
  perfV.snTak = 0;
  const oz = fpsRapor().modOzet;
  perfV.el.textContent = `${l.length} fps · p95 ${p95.toFixed(1)} · en uzun ${enUzun.toFixed(0)} ms · takılma ${perfV.takilma}\n${c ? `${c.width}×${c.height}` : ''} · ${kalite.kademe} · çöz ${cozunurluk.k.toFixed(2)}\n${Object.entries(oz).map(([m, v]) => `${m}: ort ${v.ortFps} fps (${v.sn} sn, ${v.takilmaDk} takılma/dk)`).join('\n')}`;
}
/** Tuval boyutu ResizeObserver ile ölçülür, bağlam bir kez alınır: kare içinde zorunlu yerleşim (layout) ve bağlam araması yok.
 * Dokunmatik cihazda shadowBlur kapatılır (mobilde en pahalı Canvas2D işlemi; tüm çiziciler için tek yerde). */
const tuvalBellek = new WeakMap<HTMLCanvasElement, { x: CanvasRenderingContext2D; gen: number; yuk: number }>();
function tuvalBilgi(c: HTMLCanvasElement) {
  let b = tuvalBellek.get(c);
  if (!b) {
    const x = c.getContext('2d', { alpha: false }) /* desynchronized yok: Android'de vsync dışı gösterim düzensiz kare akışı (kasma) yapıyordu */;
    if (!x) return null;
    golgeOlcekle(x); // ışıltı yarıçapı kalite kademesiyle ölçeklenir (atesSuKalite)
    const yeni = { x, gen: c.clientWidth || 1, yuk: c.clientHeight || 1 };
    b = yeni;
    tuvalBellek.set(c, yeni);
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { yeni.gen = c.clientWidth || 1; yeni.yuk = c.clientHeight || 1; }).observe(c);
  }
  return b;
}
function ciz(c: HTMLCanvasElement | null, h: Hazir, d: Dunya, r: Renk, zaman: number, anim?: Anim, dt = 1 / 60) {
  try { cizIc(c, h, d, r, zaman, anim, dt); } catch (e) {
    const x = c?.getContext('2d');
    if (x) { x.restore(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.shadowBlur = 0; x.globalCompositeOperation = 'source-over'; }
    if (!cizimHatasi) { cizimHatasi = true; console.error('Ateş ve Su çizim hatası', h.bolum.id, e); }
  }
}
function cizIc(c: HTMLCanvasElement | null, h: Hazir, d: Dunya, r: Renk, zaman: number, anim?: Anim, dt = 1 / 60) {
  if (!c) return;
  const tb = tuvalBilgi(c);
  if (!tb) return;
  const gen = tb.gen, yukE = tb.yuk;
  // Toplam piksel tavanı kademeye göre (atesSuKalite): büyük ekranda dpr 2 tuvali milyonlarca piksele çıkıp dolguyu darboğaz yapıyordu
  const dprTavan = Math.sqrt(kalite.piksel / (gen * yukE)), cihaz = Math.min(kalite.dprUst, dprTavan, window.devicePixelRatio || 1);
  const dpr = Math.max(Math.min(kalite.dprAlt, cihaz), cihaz * cozunurluk.k); // uyarlanır çözünürlük kademe tabanının altına inmez
  if (c.width !== Math.round(gen * dpr) || c.height !== Math.round(yukE * dpr)) { c.width = Math.round(gen * dpr); c.height = Math.round(yukE * dpr); }
  const x = tb.x;
  // Kamera: ekranı haritayla doldur (cover), iki karakter yakınsa en çok %15 yaklaş; orta noktayı izle, kenarlarda dur.
  // Yakınlaşma yavaş ve kare hızından bağımsız süzülür; küçük yayılım değişimleri ölü bölgede yutulur (kamera "nefes almaz").
  const W = c.width, H = c.height;
  const merkez = (k: Kim) => ({ x: d[k].x + KAR_G / 2, y: d[k].y + KAR_Y / 2 });
  const a1 = merkez('ates'), a2 = merkez('su');
  // Dikey ekran (en < boy): "cover" bölümün ~%70'ini kesiyordu (H5). Dikeyde bölümün tamamı sığar (contain), üstte durur;
  // altta kalan alan dokunmatik tuşlarındır.
  // Yatay telefonda (ör. 812×375) da cover üst sıraları — kapıları — HUD'un altında kesiyordu (H4). Cover bölümün %12'sinden
  // fazlasını gizleyecekse bölüm sığdırılır; yanlarda kalan boşluk dokunmatik tuşlarındır.
  const dikey = W < H;
  const kaplaK = Math.max(H / h.y, W / h.g), sigK = Math.min(H / h.y, W / h.g);
  const sigdir = dikey || kaplaK / sigK > 1.12;
  const temel = sigdir ? sigK : kaplaK;
  const yayilim = Math.max(Math.abs(a1.x - a2.x) / (W / temel), Math.abs(a1.y - a2.y) / (H / temel));
  const hamZ = sigdir ? 1 : 1 + ZOOM_EK * (1 - Math.min(1, Math.max(0, (yayilim - 0.3) / 0.35))); // dikeyde yakınlaşma yok: bölüm hep tam görünür
  const kam = anim?.kam || { x: (a1.x + a2.x) / 2, y: (a1.y + a2.y) / 2, z: 1, hz: 1 };
  if (anim) {
    if (Math.abs(hamZ - kam.hz) > ZOOM_EK * 0.3 || hamZ === 1 || hamZ === 1 + ZOOM_EK) kam.hz = hamZ; // ölü bölge
    const az = 1 - Math.exp(-dt / 1.2), ak = 1 - Math.exp(-dt / 0.2);
    kam.z += (kam.hz - kam.z) * az; kam.x += ((a1.x + a2.x) / 2 - kam.x) * ak; kam.y += ((a1.y + a2.y) / 2 - kam.y) * ak;
    kam.z = Math.min(1 + ZOOM_EK, Math.max(1, kam.z)); anim.kam = kam;
  }
  // Yakınlaşma yoksa ölçek tam sayıya (yukarı) yuvarlanır: saklanan arka plan katmanı ekranı her zaman tam kaplar ve
  // piksel hizalı 1:1 kopyalanır — ayrıca tam ekran dolgu (fillRect) gereksiz kalır.
  // Dinlenme yakınlaşması (karakterler yakınken, oyunun neredeyse tamamı): bu da tam sayıya yuvarlanır. Ara yakınlaşma
  // değerlerinde (kamera süzülürken, ~0,3 sn) eski ölçekli yol kullanılır; görüntü bugünküyle aynıdır.
  const dinlenmeZ = sigdir ? 1 : 1 + ZOOM_EK;
  if (anim && Math.abs(kam.z - dinlenmeZ) < 0.004) kam.z = dinlenmeZ; // kayan nokta artığı 1:1 yolunu engellemesin
  const yakin = Math.abs(kam.z - 1) < 1e-9 || Math.abs(kam.z - dinlenmeZ) < 1e-9;
  const K = yakin ? Math.max(1, Math.round(temel * kam.z)) : temel * kam.z;
  let vw = W / K, vh = H / K;
  let x0 = vw >= h.g ? (h.g - vw) / 2 : Math.max(0, Math.min(h.g - vw, kam.x - vw / 2));
  let y0 = vh >= h.y ? (dikey ? -Math.min((vh - h.y) / 2, 56 * (W / gen) / K) : (h.y - vh) / 2) : Math.max(0, Math.min(h.y - vh, kam.y - vh / 2));
  // Kamera, cihaz pikseli kafesine oturtulur: dünya dönüşümü tam sayı pikselle ötelenir; böylece saklanan arka plan
  // katmanı her karede yeniden ölçeklenmeden (bilinear) 1:1 kopyalanabilir — görüntü birebir aynı kalır, dolgu ~7 kat ucuzlar.
  x0 = Math.round(x0 * K) / K; y0 = Math.round(y0 * K) / K;
  // Dünya ekranı doldurmuyorsa (dikey/sığdır) kenar rengi gerekir; yakınlaşma yolunda da dolu zemin şart.
  if (!yakin) { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = r['--a-kaya']; x.fillRect(0, 0, W, H); }
  else if (h.g * K < W || h.y * K < H) { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = sigdir ? r['--a-magara'] : r['--a-kaya']; x.fillRect(0, 0, W, H); }
  // Çevre: saklanan durağan katman (gök, silüetler, dokulu kayalar, süsler) + canlı katman
  const tema = temaBul(h, bolumSira(h.bolum.id));
  // Yakınlaşma yokken (kam.z == 1) katman cihaz çözünürlüğünde bir kez üretilir ve piksel hizalı 1:1 kopyalanır;
  // yakınlaşma sırasında (iki karakter uzakken, ender) eski ölçekli yol kullanılır.
  if (yakin) {
    const kat = duraganKatman(h, r, tema, K);
    const olcek = K / kat.K; // normalde tam 1 (piksel hizalı, bilinear yok); önbellek sınırı/oynamasında ~1
    x.setTransform(olcek, 0, 0, olcek, -x0 * K, -y0 * K);
    x.drawImage(kat.tuval, 0, 0);
  } else {
    x.setTransform(K, 0, 0, K, -x0 * K, -y0 * K);
    // Aynı önbellekteki katman istenir (dinlenme ölçeği): yakınlaşma sırasında farklı bir çözünürlük istemek katmanı
    // yeniden ürettirip ~0,3 sn'lik geçişte donmaya yol açıyordu. Burada yalnızca ölçekli kopya yapılır.
    duraganCiz(x, h, r, tema, Math.max(1, Math.round(temel * dinlenmeZ)));
  }
  x.setTransform(K, 0, 0, K, -x0 * K, -y0 * K);
  x.lineJoin = 'round';
  canliCiz(x, h, r, tema, zaman * 1000);
  const etkin = etkinler(h, d);
  merdivenCiz(x, h, r);
  sarmasikCiz(x, h, d, r, zaman);

  // Kapılar: iki kare boyunda kemer; sahibi önündeyken ışır
  for (const kim of ['ates', 'su'] as Kim[]) {
    const p = h.kapilar[kim], ac = d[kim].kapida, rk = kim === 'ates' ? r['--a-kor'] : r['--a-damla'];
    const ust = p.y - 0.75, sol = p.x - 0.05, sag = p.x + 1.05;
    if (ac) { x.fillStyle = rk; x.globalAlpha = 0.25 + 0.1 * Math.sin(zaman * 6); x.fillRect(sol - 0.15, ust - 0.2, 1.4, 2); x.globalAlpha = 1; }
    x.fillStyle = r['--a-kaya-2'];
    x.beginPath(); x.moveTo(sol - 0.12, p.y + 1); x.lineTo(sol - 0.12, ust + 0.55); x.arc(p.x + 0.5, ust + 0.55, 0.67, Math.PI, 0); x.lineTo(sag + 0.12, p.y + 1); x.closePath(); x.fill();
    x.fillStyle = r['--a-magara'];
    x.beginPath(); x.moveTo(sol, p.y + 1); x.lineTo(sol, ust + 0.55); x.arc(p.x + 0.5, ust + 0.55, 0.55, Math.PI, 0); x.lineTo(sag, p.y + 1); x.closePath(); x.fill();
    x.save(); x.shadowColor = rk; x.shadowBlur = ac ? 18 : 8; x.strokeStyle = rk; x.lineWidth = 0.16; x.stroke(); x.restore();
    x.fillStyle = rk; x.globalAlpha = 0.18; x.fill(); x.globalAlpha = 1;
    for (const [px, py] of [[sol + 0.05, ust + 0.55], [sag - 0.05, ust + 0.55], [p.x + 0.5, ust - 0.08]]) { x.fillStyle = r['--a-isik']; x.beginPath(); x.arc(px, py, 0.06, 0, 7); x.fill(); }
    x.globalAlpha = ac ? 1 : 0.7;
    if (kim === 'ates') korYol(x, p.x + 0.5, ust + 0.6, 0.3); else damlaYol(x, p.x + 0.5, ust + 0.62, 0.28);
    x.fillStyle = rk; x.fill(); x.globalAlpha = 1;
  }

  // Bağlantı rengi: düğme/kol/anahtar ile açtığı geçit ya da asansör aynı renkte
  let hedefler = hedefBellek.get(h); // bölüm başına bir kez
  if (!hedefler) { hedefler = [...new Set([...h.bolum.dugmeler, ...h.bolum.kollar, ...(h.bolum.anahtarlar || [])].map((q) => q.hedef))]; hedefBellek.set(h, hedefler); }
  const BAG = ['--a-bag-1', '--a-bag-2', '--a-bag-3', '--a-bag-4', '--a-bag-5'] as const;
  const bagRenk = (id?: string) => (id && hedefler.includes(id) ? r[BAG[hedefler.indexOf(id) % BAG.length]] : r['--a-mekanizma']);

  // Düğmeler: metal yuva, yaylı renkli başlık yumuşakça iner; basıldığı an halka dalga + kıvılcım, basılıyken yuva ışığı yanar
  if (anim && (!anim.dug || anim.dug.length !== h.bolum.dugmeler.length)) anim.dug = h.bolum.dugmeler.map(() => 0);
  h.bolum.dugmeler.forEach((b, bi) => {
    const bas = etkin.has(b.hedef), rk = bagRenk(b.hedef);
    let o = bas ? 1 : 0;
    if (anim?.dug) {
      const eski = anim.dug[bi];
      o = anim.dug[bi] = eski + ((bas ? 1 : 0) - eski) * 0.35;
      if (bas && eski < 0.05) {
        anim.halka = [...(anim.halka || []), { x: b.x + 0.5, y: b.y + 0.9, t: 0, renk: rk }];
        for (let k = 0; k < 10; k++) anim.parca.push({ x: b.x + 0.5, y: b.y + 0.75, vx: (Math.random() - 0.5) * 4, vy: -1.5 - Math.random() * 2.5, om: 0.5, omMax: 0.5, r: 0.04, renk: '--a-isik' });
      }
    }
    // katı düğme (zemini taş): çizim fizik gövdesiyle aynı — alçak basamak, basılınca çöker
    const u0 = dugmeUst(h, b, false), u1 = dugmeUst(h, b, true);
    if (u0 !== null && u1 !== null) {
      const ust = u0 + (u1 - u0) * o, gx = b.x + 0.1, gw = 0.8;
      x.fillStyle = r['--a-metal-2']; yd(x, gx - 0.04, b.y + 0.94, gw + 0.08, 0.06, 0.03); x.fill();
      x.save(); x.globalAlpha = 0.25 + 0.6 * o; x.shadowColor = rk; x.shadowBlur = 4 + 14 * o;
      x.fillStyle = rk; yd(x, gx + 0.06, b.y + 0.92, gw - 0.12, 0.03, 0.015); x.fill(); x.restore();
      const gr = x.createLinearGradient(0, b.y + ust, 0, b.y + 0.94);
      gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(0.3, rk); gr.addColorStop(1, rk);
      x.fillStyle = gr; yd(x, gx, b.y + ust, gw, Math.max(0.03, 0.94 - ust), 0.04); x.fill();
      x.fillStyle = '#000'; x.globalAlpha = 0.18; yd(x, gx, b.y + ust + (0.94 - ust) * 0.6, gw, (0.94 - ust) * 0.4, 0.03); x.fill(); x.globalAlpha = 1;
      if (b.agir) { x.fillStyle = r['--a-metal-2']; x.beginPath(); x.moveTo(b.x + 0.36, b.y + 0.42); x.lineTo(b.x + 0.64, b.y + 0.42); x.lineTo(b.x + 0.72, b.y + 0.62); x.lineTo(b.x + 0.28, b.y + 0.62); x.closePath(); x.fill(); }
      return;
    }
    // yuva (gömme), iç ışık
    x.fillStyle = r['--a-metal-2']; yd(x, b.x + 0.04, b.y + 0.8, 0.92, 0.2, 0.06); x.fill();
    x.fillStyle = r['--a-magara']; yd(x, b.x + 0.14, b.y + 0.8, 0.72, 0.08, 0.04); x.fill();
    x.save(); x.globalAlpha = 0.25 + 0.6 * o; x.shadowColor = rk; x.shadowBlur = 4 + 14 * o;
    x.fillStyle = rk; yd(x, b.x + 0.16, b.y + 0.82, 0.68, 0.04, 0.02); x.fill(); x.restore();
    // vidalar
    x.fillStyle = r['--a-metal']; x.beginPath(); x.arc(b.x + 0.1, b.y + 0.92, 0.025, 0, 7); x.arc(b.x + 0.9, b.y + 0.92, 0.025, 0, 7); x.fill();
    // başlık: basıldıkça iner ve yassılaşır
    const bh = 0.22 - 0.15 * o, by = b.y + 0.8 - bh, gen = 0.6 + 0.06 * o;
    x.fillStyle = r['--a-magara']; x.globalAlpha = 0.35; yd(x, b.x + 0.5 - gen / 2, by + 0.04, gen, bh, 0.08); x.fill(); x.globalAlpha = 1;
    const gr = x.createLinearGradient(0, by, 0, by + bh);
    gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(0.25, rk); gr.addColorStop(1, rk);
    x.fillStyle = gr; yd(x, b.x + 0.5 - gen / 2, by, gen, bh, 0.08); x.fill();
    x.fillStyle = '#000'; x.globalAlpha = 0.18; yd(x, b.x + 0.5 - gen / 2, by + bh * 0.6, gen, bh * 0.4, 0.06); x.fill(); x.globalAlpha = 1;
    if (b.agir) { // ağır düğme: üstünde ağırlık simgesi
      x.fillStyle = r['--a-metal-2']; x.beginPath(); x.moveTo(b.x + 0.36, b.y + 0.42); x.lineTo(b.x + 0.64, b.y + 0.42); x.lineTo(b.x + 0.72, b.y + 0.62); x.lineTo(b.x + 0.28, b.y + 0.62); x.closePath(); x.fill();
      x.strokeStyle = r['--a-metal-2']; x.lineWidth = 0.04; x.beginPath(); x.arc(b.x + 0.5, b.y + 0.38, 0.06, 0, 7); x.stroke();
    }
  });
  if (anim?.halka) {
    for (const hk of anim.halka) {
      hk.t += 1 / 60;
      x.strokeStyle = hk.renk; x.lineWidth = 0.06 * (1 - hk.t / 0.6); x.globalAlpha = Math.max(0, 1 - hk.t / 0.6);
      x.beginPath(); x.ellipse(hk.x, hk.y, 0.3 + hk.t * 2, 0.1 + hk.t * 0.6, 0, 0, 7); x.stroke();
    }
    x.globalAlpha = 1; anim.halka = anim.halka.filter((hk) => hk.t < 0.6);
  }
  // Kollar: taban kutusu, metal sap, renkli topuz; sağa yatıkken (etkin) ışık yanar
  h.bolum.kollar.forEach((k, i) => {
    const on = d.kollar[i], rk = bagRenk(k.hedef);
    const ku = kolUst(h, k);
    if (ku !== null) { // katı taban: çizim fizik gövdesiyle aynı yükseklikte
      x.save(); x.translate(k.x + 0.5, k.y + ku + 0.04); x.rotate(on ? 0.65 : -0.65);
      x.fillStyle = r['--a-metal-2']; yd(x, -0.05, -0.62, 0.1, 0.62, 0.04); x.fill();
      x.fillStyle = rk; x.beginPath(); x.arc(0, -0.66, 0.13, 0, 7); x.fill();
      x.restore();
      x.fillStyle = r['--a-metal-2']; yd(x, k.x + 0.18, k.y + ku, 0.64, 1 - ku, 0.06); x.fill();
      x.fillStyle = on ? rk : r['--a-magara']; x.beginPath(); x.arc(k.x + 0.5, k.y + ku + (1 - ku) / 2, Math.min(0.05, (1 - ku) / 3), 0, 7); x.fill();
      return;
    }
    x.save(); x.translate(k.x + 0.5, k.y + 0.84); x.rotate(on ? 0.65 : -0.65);
    x.fillStyle = r['--a-metal-2']; yd(x, -0.05, -0.62, 0.1, 0.62, 0.04); x.fill();
    x.fillStyle = rk; x.beginPath(); x.arc(0, -0.66, 0.13, 0, 7); x.fill();
    x.fillStyle = r['--a-kar']; x.globalAlpha = 0.5; x.beginPath(); x.arc(-0.04, -0.7, 0.04, 0, 7); x.fill(); x.globalAlpha = 1;
    x.restore();
    x.fillStyle = r['--a-metal-2']; yd(x, k.x + 0.18, k.y + 0.74, 0.64, 0.26, 0.08); x.fill();
    x.fillStyle = r['--a-metal']; yd(x, k.x + 0.24, k.y + 0.78, 0.52, 0.06, 0.03); x.fill();
    x.fillStyle = on ? rk : r['--a-magara']; x.beginPath(); x.arc(k.x + 0.5, k.y + 0.9, 0.05, 0, 7); x.fill();
  });
  // Geçitler: taş yuva, sivri uçlu kalın parmaklıklar (görünen kısım = katı kısım), bağlantı renkli ışıklar
  h.bolum.gecitler.forEach((gc, gi) => gecitCiz(x, h, d, r, gi, bagRenk(gc.id), (h.bolum.anahtarlar || []).some((q) => q.hedef === gc.id), zaman));
  // Platformlar
  h.bolum.platformlar.forEach((p, i) => {
    const q = d.platformlar[i];
    if (p.diken) {
      // asılı ezici: zincir, perçinli metal gövde, alt yüzde dişler
      x.strokeStyle = r['--a-metal-2']; x.lineWidth = 0.08;
      for (let t = 0.9; t < q.y; t += 0.22) { x.beginPath(); x.ellipse(q.x + p.w / 2, t + 0.1, 0.05, 0.1, 0, 0, 7); x.stroke(); }
      x.fillStyle = r['--a-metal-2']; yd(x, q.x, q.y, p.w, p.h, 0.08); x.fill();
      x.fillStyle = r['--a-metal']; yd(x, q.x + 0.06, q.y + 0.06, p.w - 0.12, p.h - 0.2, 0.05); x.fill();
      x.fillStyle = r['--a-metal-2']; for (const t of [0.18, p.w - 0.18]) { x.beginPath(); x.arc(q.x + t, q.y + 0.2, 0.05, 0, 7); x.fill(); }
      x.fillStyle = r['--a-hata'];
      for (let t = q.x; t < q.x + p.w - 0.01; t += p.w / 6) { x.beginPath(); x.moveTo(t, q.y + p.h); x.lineTo(t + p.w / 12, q.y + p.h + 0.3); x.lineTo(t + p.w / 6, q.y + p.h); x.closePath(); x.fill(); }
      return;
    }
    const titre = p.dus && q.sayac ? Math.sin(zaman * 60) * 0.04 : 0;
    if (p.dus) {
      if (q.vy === undefined) {
        // ip ve tavandaki halkalar
        // ip tavana (ilk duvara) kadar uzanır, ucunda çivili metal plaka; tahta düşünce ip kopuk sarkar
        const dustu = q.y > p.y + 0.05;
        for (const t of [0.18, p.w - 0.18]) {
          const ix = p.x + t, sutun = Math.floor(ix);
          let tv = Math.floor(p.y) - 1; while (tv > 0 && h.hucre[tv]?.[sutun] !== '#') tv--;
          const tavan = tv + 1;
          x.strokeStyle = r['--a-ahsap-2']; x.lineWidth = 0.05; x.beginPath();
          if (dustu) { x.moveTo(ix, tavan); x.quadraticCurveTo(ix + 0.15, tavan + 0.5, ix + 0.05, tavan + 0.9); }
          else { x.moveTo(ix + titre, q.y); x.lineTo(ix, tavan + 0.08); }
          x.stroke();
          x.fillStyle = r['--a-metal-2']; yd(x, ix - 0.13, tavan - 0.02, 0.26, 0.12, 0.03); x.fill();
          x.fillStyle = r['--a-metal']; x.beginPath(); x.arc(ix - 0.07, tavan + 0.04, 0.025, 0, 7); x.arc(ix + 0.07, tavan + 0.04, 0.025, 0, 7); x.fill();
          x.strokeStyle = r['--a-metal']; x.lineWidth = 0.03; x.beginPath(); x.arc(ix, tavan + 0.12, 0.045, 0, 7); x.stroke();
        }
      }
      tahta(x, r, q.x + titre, q.y, p.w, Math.max(p.h, 0.32), true);
      return;
    }
    // asansör / sal: metal çerçeve, ahşap döşeme, renkli bağlantı şeridi
    x.fillStyle = r['--a-metal-2']; yd(x, q.x, q.y, p.w, p.h + 0.08, 0.06); x.fill();
    tahta(x, r, q.x + 0.04, q.y, p.w - 0.08, p.h - 0.02, false);
    x.fillStyle = p.oto ? r['--a-mekanizma'] : bagRenk(p.hedef);
    for (let t = q.x + 0.1; t < q.x + p.w - 0.15; t += 0.36) x.fillRect(t, q.y + p.h, 0.18, 0.08);
  });
  // Tahterevalli ve makara
  (h.bolum.teraziler || []).forEach((_, i) => teraziCiz(x, h, d, r, i, zaman));
  // Yaylar: metal taban, sarmal yay, renkli tabla; üstünde biri inerken basılır
  for (const y of h.yaylar) {
    const bas = (['ates', 'su'] as Kim[]).some((k) => Math.abs(d[k].x + KAR_G / 2 - y.x - 0.5) < 0.5 && d[k].y + KAR_Y > y.y + 0.5 && d[k].y + KAR_Y <= y.y + 1.01);
    const ust = y.y + (bas ? 0.78 : 0.55);
    x.fillStyle = r['--a-metal-2']; yd(x, y.x + 0.12, y.y + 0.9, 0.76, 0.1, 0.04); x.fill();
    x.strokeStyle = r['--a-metal']; x.lineWidth = 0.06; x.beginPath();
    const n = 4, ara = (y.y + 0.9 - ust - 0.08) / n;
    x.moveTo(y.x + 0.5, y.y + 0.9);
    for (let k = 0; k < n; k++) { x.lineTo(y.x + 0.25, y.y + 0.9 - ara * (k + 0.5)); x.lineTo(y.x + 0.75, y.y + 0.9 - ara * (k + 1)); }
    x.stroke();
    x.fillStyle = r['--a-bag-5']; yd(x, y.x + 0.08, ust - 0.08, 0.84, 0.14, 0.07); x.fill();
    x.fillStyle = '#FFFFFF'; x.globalAlpha = 0.45; yd(x, y.x + 0.16, ust - 0.06, 0.4, 0.04, 0.02); x.fill(); x.globalAlpha = 1;
  }
  // Rüzgâr: ızgaralı pervane yuvası, dönen kanatlar ve yukarı akan çizgiler
  for (const f of h.fanlar) {
    const cx = f.x + 0.5, cy = f.y + 0.85, don = zaman * 16;
    x.save(); x.globalAlpha = 0.3; const gr = x.createLinearGradient(0, f.y + 1, 0, f.y0); // 0.16'da ağaçlı arka planda seçilmiyordu
    gr.addColorStop(0, r['--a-bag-3']); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(f.x + 0.05, f.y0, 0.9, f.y + 1 - f.y0); x.restore();
    x.strokeStyle = r['--a-bag-3']; x.lineWidth = 0.055; x.globalAlpha = 0.85;
    for (let k = 0; k < 5; k++) {
      const boy = f.y + 1 - f.y0, o = (zaman * 3 + k * boy / 5) % boy, yy = f.y + 0.7 - o;
      const xx = f.x + 0.2 + ((k * 37) % 6) / 10;
      x.beginPath(); x.moveTo(xx, yy); x.quadraticCurveTo(xx + 0.08, yy - 0.2, xx, yy - 0.4); x.stroke();
    }
    x.globalAlpha = 1;
    x.fillStyle = r['--a-metal-2']; yd(x, f.x + 0.05, f.y + 0.7, 0.9, 0.3, 0.06); x.fill();
    x.save(); x.translate(cx, cy); x.scale(1, 0.32); x.rotate(don);
    x.fillStyle = r['--a-metal'];
    for (let k = 0; k < 3; k++) { x.rotate((Math.PI * 2) / 3); x.beginPath(); x.ellipse(0.18, 0, 0.2, 0.08, 0.3, 0, 7); x.fill(); }
    x.restore();
    x.strokeStyle = r['--a-metal']; x.lineWidth = 0.03;
    for (let k = 1; k < 5; k++) { x.beginPath(); x.moveTo(f.x + 0.05 + k * 0.18, f.y + 0.72); x.lineTo(f.x + 0.05 + k * 0.18, f.y + 0.98); x.stroke(); }
  }
  // Işınlayıcılar: taş çerçeveli kemer, içinde dönen renkli girdap
  // renk çifte göre (O ↔ O, Q ↔ Q): sıraya göre renk verince aynı çiftin iki ucu farklı renkte çıkıyordu
  h.portallar.forEach((p) => {
    const cx = p.x + 0.5, cy = p.y + 0.5, rk = p.g === 'Q' ? r['--a-bag-2'] : r['--a-bag-3'];
    x.fillStyle = r['--a-kaya-2']; x.beginPath(); x.ellipse(cx, cy, 0.46, 0.5, 0, 0, 7); x.fill();
    const g2 = x.createRadialGradient(cx, cy, 0.02, cx, cy, 0.4);
    g2.addColorStop(0, '#FFFFFF'); g2.addColorStop(0.35, rk); g2.addColorStop(1, r['--a-magara']);
    x.fillStyle = g2; x.beginPath(); x.ellipse(cx, cy, 0.36, 0.42, 0, 0, 7); x.fill();
    x.strokeStyle = '#FFFFFF'; x.lineWidth = 0.03; x.globalAlpha = 0.6;
    for (let k = 0; k < 3; k++) { const a = zaman * 2.5 + (k * Math.PI * 2) / 3; x.beginPath(); x.ellipse(cx, cy, 0.26, 0.32, 0, a, a + 1.6); x.stroke(); }
    x.globalAlpha = 1;
  });
  // Dikenler: metal taban üstünde sivri, parlak uçlu dişler
  for (const dk of h.dikenler) {
    x.fillStyle = r['--a-metal-2']; x.fillRect(dk.x + 0.05, dk.y + 0.9, 0.9, 0.1);
    for (let k = 0; k < 4; k++) {
      const sx = dk.x + 0.08 + k * 0.21;
      x.fillStyle = r['--a-metal']; x.beginPath(); x.moveTo(sx, dk.y + 0.92); x.lineTo(sx + 0.105, dk.y + 0.58); x.lineTo(sx + 0.21, dk.y + 0.92); x.fill();
      x.fillStyle = r['--a-hata']; x.beginPath(); x.moveTo(sx + 0.07, dk.y + 0.7); x.lineTo(sx + 0.105, dk.y + 0.58); x.lineTo(sx + 0.14, dk.y + 0.7); x.fill();
    }
  }
  // Su boruları: tavandan inen metal boru, bağlantı renkli vana; açılınca su şelalesi lavı söndürür (buhar)
  (h.bolum.borular || []).forEach((bo, n) => {
    const rk = bagRenk(bo.hedef);
    let tv = bo.y; while (tv > 0 && h.hucre[tv - 1]?.[bo.x] !== '#') tv--;
    x.fillStyle = r['--a-metal-2']; x.fillRect(bo.x + 0.3, tv, 0.4, bo.y + 0.6 - tv);
    x.fillStyle = r['--a-metal']; x.fillRect(bo.x + 0.36, tv, 0.08, bo.y + 0.6 - tv);
    x.fillStyle = r['--a-metal-2']; yd(x, bo.x + 0.2, bo.y + 0.5, 0.6, 0.25, 0.05); x.fill();
    x.save(); x.shadowColor = rk; x.shadowBlur = d.sondu[n] ? 10 : 3;
    x.fillStyle = rk; x.beginPath(); x.arc(bo.x + 0.5, bo.y + 0.3, 0.14, 0, 7); x.fill(); x.restore();
    x.strokeStyle = r['--a-metal']; x.lineWidth = 0.04; x.beginPath(); x.moveTo(bo.x + 0.36, bo.y + 0.3); x.lineTo(bo.x + 0.64, bo.y + 0.3); x.stroke();
    if (d.sondu[n]) {
      const ax = bo.alan.x, ay = bo.alan.y + 0.3, uc = bo.y + 0.75;
      x.fillStyle = r['--a-su']; x.globalAlpha = 0.6;
      x.beginPath(); x.moveTo(bo.x + 0.32, uc); x.quadraticCurveTo(bo.x + 0.3, ay - 0.5, ax + bo.alan.w / 2 - 0.4, ay); x.lineTo(ax + bo.alan.w / 2 + 0.4, ay); x.quadraticCurveTo(bo.x + 0.7, ay - 0.5, bo.x + 0.68, uc); x.fill();
      x.globalAlpha = 1;
      if (anim && Math.random() < 0.5) anim.parca.push({ x: ax + Math.random() * bo.alan.w, y: ay - 0.1, vx: (Math.random() - 0.5) * 0.6, vy: -1.2, om: 0.8, omMax: 0.8, r: 0.07, renk: '--a-kar' });
    }
  });
  // Devrilen çubuklar: ahşap direk; itilince tabanı etrafında döner, yatınca köprü olur
  (h.bolum.cubuklar || []).forEach((c, n) => {
    const o = d.cubuk[n], aci = (o * o) * (Math.PI / 2) * c.yon;
    x.save(); x.translate(c.x + 0.5, c.y + 1); x.rotate(aci);
    tahta(x, r, -0.15, -c.boy, 0.3, c.boy, false);
    x.restore();
    x.fillStyle = r['--a-metal-2']; yd(x, c.x + 0.25, c.y + 0.88, 0.5, 0.12, 0.04); x.fill();
  });
  // Halat vidaları ve halat köprüsü (bağlanınca sarkık halat üstünde tahtalar)
  (h.bolum.halatlar || []).forEach((t, n) => {
    for (const v of [t.a, t.b]) {
      x.fillStyle = r['--a-metal-2']; yd(x, v.x + 0.3, v.y + 0.5, 0.4, 0.5, 0.06); x.fill();
      x.fillStyle = r['--a-metal']; x.beginPath(); x.arc(v.x + 0.5, v.y + 0.62, 0.1, 0, 7); x.fill();
      x.strokeStyle = r['--a-metal-2']; x.lineWidth = 0.03; x.beginPath(); x.moveTo(v.x + 0.43, v.y + 0.62); x.lineTo(v.x + 0.57, v.y + 0.62); x.stroke();
    }
    const k = halatKutu(h, n);
    if (d.halat[n]) {
      const sark = 0.15;
      x.strokeStyle = r['--a-ahsap-2']; x.lineWidth = 0.05;
      for (const dy of [0, 0.18]) { x.beginPath(); x.moveTo(k.x, k.y - 0.08 + dy); x.quadraticCurveTo(k.x + k.w / 2, k.y + sark + dy, k.x + k.w, k.y - 0.08 + dy); x.stroke(); }
      for (let u = k.x + 0.1; u < k.x + k.w - 0.2; u += 0.32) {
        const f = (u - k.x) / k.w, yy = k.y - 0.08 + 4 * f * (1 - f) * (sark + 0.04);
        x.fillStyle = r['--a-ahsap']; yd(x, u, yy, 0.26, 0.16, 0.03); x.fill();
        x.fillStyle = r['--a-ahsap-2']; x.fillRect(u, yy + 0.12, 0.26, 0.04);
      }
    } else {
      x.strokeStyle = r['--a-ahsap']; x.lineWidth = 0.05;
      for (let q = 0; q < 3; q++) { x.beginPath(); x.ellipse(t.a.x + 0.5, t.a.y + 0.85, 0.22 - q * 0.04, 0.09, 0, 0, 7); x.stroke(); }
      x.fillStyle = r['--a-kar']; x.globalAlpha = 0.5 + 0.3 * Math.sin(zaman * 4);
      x.beginPath(); x.arc(t.b.x + 0.5, t.b.y + 0.62, 0.16, 0, 7); x.fill(); x.globalAlpha = 1;
    }
  });
  // Böcekler: yuvarlak kabuklu, benekli, kıpır kıpır bacaklı minik canavarlar; ezilince yassılaşır
  d.bocek.forEach((b, n) => {
    const by = bocekY(h, n), cx = b.x + BOCEK_G / 2;
    if (b.olu) { x.fillStyle = r['--a-mantar']; x.globalAlpha = 0.6; x.beginPath(); x.ellipse(cx, by + BOCEK_Y - 0.05, 0.32, 0.06, 0, 0, 7); x.fill(); x.globalAlpha = 1; return; }
    const adim2 = Math.sin(zaman * 18 + n);
    x.strokeStyle = r['--a-magara']; x.lineWidth = 0.035;
    for (const k of [-0.18, 0, 0.18]) { x.beginPath(); x.moveTo(cx + k, by + 0.25); x.lineTo(cx + k + adim2 * 0.05 * (k === 0 ? -1 : 1), by + BOCEK_Y); x.stroke(); }
    x.fillStyle = r['--a-mantar']; x.beginPath(); x.ellipse(cx, by + 0.22, 0.3, 0.2, 0, Math.PI, 0); x.lineTo(cx + 0.3, by + 0.28); x.lineTo(cx - 0.3, by + 0.28); x.fill();
    x.strokeStyle = r['--a-magara']; x.globalAlpha = 0.4; x.beginPath(); x.moveTo(cx, by + 0.03); x.lineTo(cx, by + 0.27); x.stroke(); x.globalAlpha = 1;
    x.fillStyle = r['--a-magara']; x.beginPath(); x.arc(cx - 0.12, by + 0.14, 0.04, 0, 7); x.arc(cx + 0.1, by + 0.1, 0.035, 0, 7); x.fill();
    const bx = cx + b.yon * 0.3;
    x.fillStyle = r['--a-magara']; x.beginPath(); x.arc(bx, by + 0.2, 0.1, 0, 7); x.fill();
    x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(bx + b.yon * 0.03, by + 0.17, 0.035, 0, 7); x.fill();
    x.fillStyle = '#111'; x.beginPath(); x.arc(bx + b.yon * 0.045, by + 0.17, 0.018, 0, 7); x.fill();
    x.strokeStyle = r['--a-magara']; x.lineWidth = 0.025; x.beginPath(); x.moveTo(bx, by + 0.12); x.quadraticCurveTo(bx + b.yon * 0.1, by - 0.02, bx + b.yon * 0.16, by + 0.02); x.stroke();
  });
  // Kutular
  for (const b of d.kutular) {
    if (b.agir) {
      x.fillStyle = r['--a-kaya-2']; x.beginPath(); x.ellipse(b.x + KUTU / 2, b.y + KUTU / 2 + 0.03, KUTU / 2, KUTU / 2 - 0.03, 0, 0, 7); x.fill();
      x.fillStyle = r['--a-kaya']; x.beginPath(); x.arc(b.x + 0.3, b.y + 0.35, 0.1, 0, 7); x.arc(b.x + 0.6, b.y + 0.6, 0.13, 0, 7); x.fill();
      continue;
    }
    if (b.su !== undefined) { testiCiz(x, r, b.x, b.y, b.su, zaman); continue; }
    sandik(x, r, b.x, b.y, zaman);
  }
  // Toplar: parlayan ateş ya da su küresi, arkasında kuyruk
  for (const t of d.toplar) {
    const rk = t.kim === 'ates' ? r['--a-kor'] : r['--a-damla'];
    x.save(); x.shadowColor = rk; x.shadowBlur = 12;
    for (let q = 3; q >= 1; q--) { x.globalAlpha = 0.18 * (4 - q); x.fillStyle = rk; x.beginPath(); x.arc(t.x - Math.sign(t.vx) * q * 0.12, t.y, TOP_R * (1 - q * 0.15), 0, 7); x.fill(); }
    x.globalAlpha = 1; x.fillStyle = rk; x.beginPath(); x.arc(t.x, t.y, TOP_R, 0, 7); x.fill();
    x.fillStyle = t.kim === 'ates' ? r['--a-isik'] : r['--a-kar']; x.beginPath(); x.arc(t.x + Math.sign(t.vx) * 0.04, t.y - 0.04, TOP_R * 0.45, 0, 7); x.fill();
    x.restore();
  }
  // Anahtarlar
  (h.bolum.anahtarlar || []).forEach((a, i) => {
    if (d.anahtar[i]) return;
    const cx = a.x + 0.5, cy = a.y + 0.5 + Math.sin(zaman * 2.5) * 0.06;
    const rk = bagRenk(a.hedef);
    x.fillStyle = rk; x.globalAlpha = 0.25 + 0.1 * Math.sin(zaman * 4); x.beginPath(); x.arc(cx, cy, 0.45, 0, 7); x.fill(); x.globalAlpha = 1;
    x.strokeStyle = r['--a-mekanizma']; x.fillStyle = r['--a-mekanizma']; x.lineWidth = 0.11;
    x.beginPath(); x.arc(cx - 0.17, cy, 0.15, 0, 7); x.stroke();
    x.fillStyle = rk; x.beginPath(); x.arc(cx - 0.17, cy, 0.07, 0, 7); x.fill();
    x.fillStyle = r['--a-mekanizma'];
    x.fillRect(cx - 0.03, cy - 0.045, 0.4, 0.09); x.fillRect(cx + 0.2, cy, 0.07, 0.15); x.fillRect(cx + 0.31, cy, 0.06, 0.11);
  });
  // Elmaslar
  h.elmaslar.forEach((e, i) => {
    if (d.elmas[i]) return;
    const sal = Math.sin(zaman * 3 + i) * 0.06, cx = e.x + 0.5, cy = e.y + 0.5 + sal;
    x.fillStyle = e.renk === 'ates' ? r['--a-kor'] : r['--a-damla'];
    x.beginPath(); x.moveTo(cx, cy - 0.3); x.lineTo(cx + 0.24, cy - 0.08); x.lineTo(cx, cy + 0.3); x.lineTo(cx - 0.24, cy - 0.08); x.closePath(); x.fill();
    x.fillStyle = r['--a-kar']; x.globalAlpha = 0.6; x.beginPath(); x.moveTo(cx - 0.12, cy - 0.12); x.lineTo(cx, cy - 0.24); x.lineTo(cx + 0.05, cy - 0.08); x.closePath(); x.fill(); x.globalAlpha = 1;
  });
  // Hikâye figürü (yalnız görünür) ve canavarlar
  const rf = (j: string) => (r as Record<string, string>)[j] || (j.startsWith('--') ? jetonCoz(j) : j);
  cizimEklentileri(x, 'arka', h, d, rf, zaman);
  const fg = h.bolum.figur;
  if (fg) yerlestir(x, KARAKTER_CIZ[fg.id], fg.x + 0.5, fg.y + 1, 1.9, { t: zaman, renk: rf, ifade: fg.ifade, yon: -1 });
  for (const c of d.canavar) {
    const [w, hh] = canavarBoy(c), t = CANAVARLAR[c.id];
    const boy = t.patron ? t.boy[1] : 2.2; // çizici: 100 birim = 2,2 kare (patron: tam boy)
    const o = { t: zaman + c.n * 0.37, renk: rf, yon: c.yon, dost: c.dost, vurus: Math.max(0, 1 - c.vurus / 0.5), saldiri: c.uyanik && (t.davranis === 'nobet' || (t.davranis === 'kovala' && c.vy < 0)) };
    const cc = (xx: CanvasRenderingContext2D, oo: typeof o) => canavarCiz(xx, c.id, oo);
    // Vuruş anı tam hızda; geri kalan zamanda canavar 15 kare/sn hazır görselden (kare başına onlarca yol yerine bir drawImage)
    if (o.vurus > 0) yerlestir(x, cc, c.x + w / 2, c.y + hh, boy * c.olcek, o);
    else yerlestirOnbellekli(x, 'cn' + c.n, c.id + (o.dost ? 'd' : '') + (o.saldiri ? 's' : '') + c.olcek.toFixed(2), cc, c.x + w / 2, c.y + hh, boy * c.olcek, o, kalite.canavarHz);
  }
  cizimEklentileri(x, 'on', h, d, rf, zaman);
  if (anim?.ef?.length) efektCiz(x, anim.ef, 1, rf);
  // Parçacıklar (toz, kıvılcım, damlacık) karakterlerin arkasında
  for (const p of anim?.parca || []) {
    x.globalAlpha = Math.max(0, p.om / p.omMax) * 0.9; x.fillStyle = r[p.renk];
    x.beginPath(); x.arc(p.x, p.y, p.r * (0.5 + 0.5 * p.om / p.omMax), 0, 7); x.fill();
  }
  x.globalAlpha = 1;
  // Karakterler: yumuşatılmış konum, esneme-basılma, eğilme, göz kırpma
  for (const kim of ['ates', 'su'] as Kim[]) {
    const k = d[kim], g = anim?.[kim];
    const ky = g ? g.y : k.y, sx = g ? g.sx : 1, sy = g ? g.sy : 1;
    const cx = k.x + KAR_G / 2, alt = ky + KAR_Y;
    const yuruyor = Math.abs(k.vx) > 0.1 && k.yerde > 0;
    const sek = yuruyor ? Math.abs(Math.sin(zaman * 16)) * 0.06 : Math.sin(zaman * 3 + (kim === 'su' ? 1 : 0)) * 0.015;
    const renk = kim === 'ates' ? r['--a-kor'] : r['--a-damla'];
    x.save();
    if (k.olu) x.globalAlpha = 0.35;
    // gölge
    x.fillStyle = r['--a-magara']; x.globalAlpha *= 0.35; x.beginPath(); x.ellipse(cx, k.y + KAR_Y - 0.02, 0.3 * sx, 0.06, 0, 0, 7); x.fill(); x.globalAlpha = k.olu ? 0.35 : 1;
    x.translate(cx, alt - sek); x.scale(sx, sy); x.rotate(yuruyor ? k.yon * 0.08 : 0);
    // ayaklar (koşarken sırayla)
    const adimF = yuruyor ? Math.sin(zaman * 16) * 0.09 : 0;
    x.fillStyle = kim === 'ates' ? r['--a-lav'] : r['--a-su'];
    for (const [o, f] of [[-0.13, adimF], [0.13, -adimF]]) { x.beginPath(); x.ellipse(o + f, -0.04, 0.1, 0.06, 0, 0, 7); x.fill(); }
    // gövde + hâle
    x.save(); x.shadowColor = renk; x.shadowBlur = kim === 'ates' ? 16 : 8;
    if (kim === 'ates') {
      korYol(x, 0, -0.44, 0.47, Math.sin(zaman * 9) * 0.05); x.fillStyle = r['--a-kor']; x.fill();
    } else { damlaYol(x, 0, -0.42, 0.43); x.fillStyle = r['--a-damla']; x.fill(); }
    x.restore();
    if (kim === 'ates') {
      korYol(x, 0, -0.32, 0.3, Math.sin(zaman * 11) * 0.06); x.fillStyle = r['--a-lav']; x.fill();
      korYol(x, 0.02, -0.24, 0.17, Math.sin(zaman * 13) * 0.05); x.fillStyle = r['--a-isik']; x.fill();
    } else {
      damlaYol(x, 0.04, -0.36, 0.3); x.fillStyle = r['--a-su']; x.fill();
      x.fillStyle = r['--a-kar']; x.globalAlpha *= 0.7;
      x.beginPath(); x.ellipse(-0.17, -0.55, 0.05, 0.12, -0.4, 0, 7); x.fill(); x.beginPath(); x.arc(-0.1, -0.74, 0.03, 0, 7); x.fill();
      x.globalAlpha = k.olu ? 0.35 : 1;
    }
    // yüz: kocaman gözler (parlak benekli), kırpma, yanaklar, gülümseme
    const kirp = (Math.floor(zaman * 10 + (kim === 'su' ? 17 : 0)) % 37) === 0;
    const gx = k.yon * 0.05, gy = -0.44;
    for (const o of [-0.12, 0.12]) {
      if (kirp) { x.strokeStyle = r['--a-magara']; x.lineWidth = 0.035; x.beginPath(); x.moveTo(gx + o - 0.07, gy); x.quadraticCurveTo(gx + o, gy + 0.04, gx + o + 0.07, gy); x.stroke(); continue; }
      x.fillStyle = r['--a-kar']; x.beginPath(); x.ellipse(gx + o, gy, 0.085, 0.11, 0, 0, 7); x.fill();
      x.fillStyle = r['--a-magara']; x.beginPath(); x.ellipse(gx + o + k.yon * 0.025, gy + 0.015, 0.055, 0.075, 0, 0, 7); x.fill();
      x.fillStyle = r['--a-kar']; x.beginPath(); x.arc(gx + o + k.yon * 0.025 - 0.02, gy - 0.02, 0.022, 0, 7); x.fill();
    }
    x.fillStyle = r['--a-yanak']; x.globalAlpha *= 0.65;
    for (const o of [-0.22, 0.22]) { x.beginPath(); x.ellipse(gx + o, gy + 0.12, 0.06, 0.035, 0, 0, 7); x.fill(); }
    x.globalAlpha = k.olu ? 0.35 : 1;
    x.strokeStyle = r['--a-magara']; x.lineWidth = 0.035; x.lineCap = 'round';
    x.beginPath(); x.arc(gx, gy + 0.1, 0.07, 0.2 * Math.PI, 0.8 * Math.PI); x.stroke(); x.lineCap = 'butt';
    x.restore();
  }

  // Sıvılar en üstte: karakter içine girdiğinde önünde kalır (yarı saydam yüzey)
  siviCiz(x, h, r, zaman * 1000, (i, j) => sonduMu(h, d, i, j));
  void SIVI_DERIN;
  // Mağara karanlığı: balonlar ve bağ çubuğu üstte kalsın diye onlardan önce
  if (tema === 'magara') karanlikCiz(x, h, d, W, H, zaman);
  // Konuşan rehber: eğitim balonları ve yol gösteren ateşböceği Işıltı
  balonCiz(x, h, d, r, zaman);
  rehberCiz(x, h, d, zaman);
  bagCiz(x, h, d, zaman);
  etkiCiz(x, d, zaman);
  // Şans yoncası (en üst katman: ön plandaki yapraklar örtmesin): dört yaprak, hafifçe döner
  if (h.bolum.yonca && !d.yonca) {
    const cx = h.bolum.yonca.x + 0.5, cy = h.bolum.yonca.y + 0.5 + Math.sin(zaman * 2) * 0.07, aci = Math.sin(zaman * 1.5) * 0.3;
    x.fillStyle = '#4caf50'; x.globalAlpha = 0.25 + 0.1 * Math.sin(zaman * 4); x.beginPath(); x.arc(cx, cy, 0.45, 0, 7); x.fill(); x.globalAlpha = 1;
    x.strokeStyle = '#2e7d32'; x.lineWidth = 0.06; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + 0.08, cy + 0.32); x.stroke();
    x.fillStyle = '#43a047';
    for (let i = 0; i < 4; i++) { const a = aci + i * Math.PI / 2 + Math.PI / 4; x.beginPath(); x.arc(cx + Math.cos(a) * 0.13, cy + Math.sin(a) * 0.13, 0.12, 0, 7); x.fill(); }
    x.fillStyle = '#a5d6a7'; x.beginPath(); x.arc(cx, cy, 0.04, 0, 7); x.fill();
  }
}

/** Mağara karanlığı (ayrı tuvalde, ışıklar oyularak). Kor ateştir: kendi ışığını saçar; Damla az parlar.
 *  Lav, kapılar ve alınmamış elmaslar hafif ışır (hedef hep seçilir). Ateşböceği Feneri ikisinin ışığını büyütür. */
let karanlikTuval: HTMLCanvasElement | null = null;
/** Işık lekesi: siyah yumuşak daire ekran pikseli boyutunda önbelleklenir (her ışık için gradient yerine drawImage).
 *  ÖNEMLİ: leke, çizileceği ekran boyutuna yakın üretilmelidir; tek 128 px görseli 500+ px'e büyütmek bilinear yeniden
 *  örneklemeyi devreye sokup mobilde tam ekran bir katmandan pahalıya geliyordu (ölçüm: 16 ışık 28 ms → 2,7 ms). */
const isikBellek = new Map<number, HTMLCanvasElement>();
function isikLekesi(px: number) {
  let B = 64; while (B < px && B < 1024) B *= 2; // gereken boyuta en yakın (aşmayan) 2'nin kuvveti: büyütme en çok 2×
  let c = isikBellek.get(B);
  if (!c) {
    c = Object.assign(document.createElement('canvas'), { width: B, height: B });
    const y = c.getContext('2d');
    if (y) {
      const g = y.createRadialGradient(B / 2, B / 2, 0, B / 2, B / 2, B / 2);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,0.75)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      y.fillStyle = g; y.fillRect(0, 0, B, B);
    }
    if (isikBellek.size > 8) isikBellek.clear();
    isikBellek.set(B, c);
  }
  return c;
}
/** Lav hücreleri bölüm başına bir kez bulunur (her karede tüm ızgara taranmaz) */
const lavBellek = new WeakMap<Hazir, number[]>();
function lavHucreleri(h: Hazir) {
  let l = lavBellek.get(h);
  if (!l) { l = []; for (let j = 0; j < h.y; j++) for (let i = 0; i < h.g; i++) if (h.hucre[j][i] === 'L') l.push(i, j); lavBellek.set(h, l); }
  return l;
}
/** Görünür ışıklar ekran pikselinde (WebGL yolu için; ekran dışındakiler ayıklanır) */
let glIsik = new Float32Array(256);
function karanlikCiz(x: CanvasRenderingContext2D, h: Hazir, d: Dunya, W: number, H: number, zaman: number) {
  const m = x.getTransform();
  const titre = 1 + Math.sin(zaman * 9) * 0.03 + Math.sin(zaman * 23) * 0.02;
  const fen = d.fener ? 2.6 : 0;
  // Işık listesi bir kez kurulur; WebGL yolu (tek gölgelendirici geçişi) ve Canvas2D yolu aynı listeyi kullanır
  const liste: number[] = isikListe; liste.length = 0;
  const ekle = (cx: number, cy: number, r: number, guc = 1) => liste.push(cx, cy, r, guc);
  ekle(d.ates.x + KAR_G / 2, d.ates.y + KAR_Y / 2, (3.4 + fen) * titre);
  ekle(d.su.x + KAR_G / 2, d.su.y + KAR_Y / 2, 2.1 + fen);
  const lav = lavHucreleri(h);
  for (let n = 0; n < lav.length; n += 2) { const i = lav[n], j = lav[n + 1]; if (!sonduMu(h, d, i, j)) ekle(i + 0.5, j + 0.6, 1.4 * titre, 0.7); }
  for (const kim of ['ates', 'su'] as Kim[]) { const p = h.kapilar[kim]; if (p) ekle(p.x + 0.5, p.y, 1.6, 0.8); }
  for (let i = 0; i < h.elmaslar.length; i++) if (!d.elmas[i]) { const e = h.elmaslar[i]; ekle(e.x + 0.5, e.y + 0.5, 0.9, 0.6); }
  for (const l of eklentiIsiklari(h, d)) ekle(l.x, l.y, l.r * titre, 0.9); // eklenti ışıkları (ör. fener balığı)
  const alfa = d.fener ? 0.62 : 0.86;
  // WebGL: ışıklar cihaz pikseline çevrilir, ekranı kesmeyenler atılır
  const K = Math.hypot(m.a, m.b) || 1;
  let n = 0;
  if (glIsik.length < liste.length) glIsik = new Float32Array(liste.length * 2);
  for (let i = 0; i < liste.length; i += 4) {
    const px = m.a * liste[i] + m.c * liste[i + 1] + m.e, py = m.b * liste[i] + m.d * liste[i + 1] + m.f, pr = liste[i + 2] * K;
    if (px + pr < 0 || py + pr < 0 || px - pr > W || py - pr > H) continue;
    glIsik[n * 4] = px; glIsik[n * 4 + 1] = py; glIsik[n * 4 + 2] = pr; glIsik[n * 4 + 3] = liste[i + 3]; n++;
  }
  const gl = karanlikGL(glIsik, n, alfa, W, H, kalite.karanlik);
  if (gl) { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(gl, 0, 0, W, H); x.restore(); return; }
  // Canvas2D yolu (WebGL yoksa): karanlık katmana her ışık destination-out ile oyulur
  // (Dengeli/Performans kademede yarım çözünürlükte üretilip ölçekli kopyalanır: oyulan piksel dörtte bire iner)
  const ko = kalite.karanlik, kw = Math.max(1, Math.round(W * ko)), kh = Math.max(1, Math.round(H * ko));
  const o = (karanlikTuval ??= document.createElement('canvas'));
  if (o.width !== kw || o.height !== kh) { o.width = kw; o.height = kh; }
  const k = o.getContext('2d');
  if (!k) return;
  k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-over'; k.globalAlpha = 1; k.clearRect(0, 0, kw, kh);
  k.fillStyle = `rgba(6,4,14,${alfa})`; k.fillRect(0, 0, kw, kh);
  k.setTransform(m.a * ko, m.b * ko, m.c * ko, m.d * ko, m.e * ko, m.f * ko);
  k.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < liste.length; i += 4) { const r = liste[i + 2]; k.globalAlpha = liste[i + 3]; k.drawImage(isikLekesi(r * 2 * K * ko), liste[i] - r, liste[i + 1] - r, r * 2, r * 2); }
  k.globalAlpha = 1;
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(o, 0, 0, W, H); x.restore();
}
const isikListe: number[] = [];

/** Ahşap sandık: kalın çerçeve, çapraz destek, tahta damarları, metal köşelikler ve perçinler */
function sandik(x: CanvasRenderingContext2D, r: Renk, a: number, b: number, zaman: number) {
  const k = KUTU;
  void zaman;
  x.fillStyle = r['--a-magara']; x.globalAlpha = 0.3; yd(x, a + 0.04, b + 0.06, k, k, 0.08); x.fill(); x.globalAlpha = 1;
  x.fillStyle = r['--a-ahsap']; yd(x, a, b, k, k, 0.07); x.fill();
  // iç tahtalar
  x.strokeStyle = r['--a-ahsap-2']; x.lineWidth = 0.025; x.globalAlpha = 0.6;
  for (let t = 0.3; t < k; t += 0.3) { x.beginPath(); x.moveTo(a + 0.12, b + t); x.lineTo(a + k - 0.12, b + t); x.stroke(); }
  x.globalAlpha = 0.25;
  for (let t = 0; t < 4; t++) { x.beginPath(); x.moveTo(a + 0.2 + t * 0.17, b + 0.15 + (t % 2) * 0.1); x.quadraticCurveTo(a + 0.3 + t * 0.17, b + 0.2, a + 0.25 + t * 0.17, b + 0.27); x.stroke(); }
  x.globalAlpha = 1;
  // çerçeve
  x.strokeStyle = r['--a-ahsap-2']; x.lineWidth = 0.1; yd(x, a + 0.05, b + 0.05, k - 0.1, k - 0.1, 0.05); x.stroke();
  // çapraz destek
  x.lineWidth = 0.11; x.beginPath(); x.moveTo(a + 0.12, b + k - 0.12); x.lineTo(a + k - 0.12, b + 0.12); x.stroke();
  x.strokeStyle = r['--a-ahsap']; x.lineWidth = 0.04; x.beginPath(); x.moveTo(a + 0.14, b + k - 0.16); x.lineTo(a + k - 0.16, b + 0.14); x.stroke();
  // üst parıltı
  x.fillStyle = '#FFFFFF'; x.globalAlpha = 0.15; yd(x, a + 0.06, b + 0.03, k - 0.12, 0.06, 0.03); x.fill(); x.globalAlpha = 1;
  // metal köşelikler + perçin
  for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const px = a + (u ? k - 0.2 : 0), py = b + (v ? k - 0.2 : 0);
    x.fillStyle = r['--a-metal-2']; yd(x, px, py, 0.2, 0.2, 0.05); x.fill();
    x.fillStyle = r['--a-metal']; x.beginPath(); x.arc(px + 0.1, py + 0.1, 0.035, 0, 7); x.fill();
  }
}

/** Yuvarlak köşeli dikdörtgen yolu */
function yd(x: CanvasRenderingContext2D, a: number, b: number, w: number, h: number, rr: number) {
  // Yarıçap hiçbir zaman eksi olmaz: eksi en/boy (ör. tam basılmış düğme) arcTo'yu patlatıp karenin geri kalanını siliyordu
  if (!(w > 0 && h > 0)) { x.beginPath(); return; }
  const q = Math.max(0, Math.min(rr, w / 2, h / 2));
  x.beginPath(); x.moveTo(a + q, b); x.arcTo(a + w, b, a + w, b + h, q); x.arcTo(a + w, b + h, a, b + h, q); x.arcTo(a, b + h, a, b, q); x.arcTo(a, b, a + w, b, q); x.closePath();
}

/** Ahşap kalas: koyu kenar, damar çizgileri, çiviler (asılıysa uçta ip düğümü) */
function tahta(x: CanvasRenderingContext2D, r: Renk, a: number, b: number, w: number, h: number, asili: boolean) {
  x.fillStyle = r['--a-ahsap-2']; yd(x, a, b, w, h, 0.06); x.fill();
  x.fillStyle = r['--a-ahsap']; yd(x, a + 0.03, b + 0.03, w - 0.06, h - 0.09, 0.04); x.fill();
  x.strokeStyle = r['--a-ahsap-2']; x.lineWidth = 0.025; x.globalAlpha = 0.6; x.beginPath();
  for (let t = a + 0.5; t < a + w - 0.1; t += 0.5) { x.moveTo(t, b + 0.04); x.lineTo(t, b + h - 0.06); }
  x.moveTo(a + 0.1, b + h * 0.45); x.quadraticCurveTo(a + w / 2, b + h * 0.3, a + w - 0.1, b + h * 0.5); x.stroke(); x.globalAlpha = 1;
  x.fillStyle = r['--a-metal-2'];
  for (const t of [0.12, w - 0.12]) { x.beginPath(); x.arc(a + t, b + h * 0.4, 0.035, 0, 7); x.fill(); }
  if (asili) { x.fillStyle = r['--a-ahsap-2']; for (const t of [0.18, w - 0.18]) { x.beginPath(); x.arc(a + t, b, 0.06, 0, 7); x.fill(); } }
}

/** Alev biçimi: (cx, alt-orta y), boy */
function korYol(x: CanvasRenderingContext2D, cx: number, cy: number, s: number, salin = 0) {
  x.beginPath();
  x.moveTo(cx, cy + s);
  x.bezierCurveTo(cx - s * 1.1, cy + s, cx - s * 1.0, cy - s * 0.1, cx - s * 0.45, cy - s * 0.5);
  x.quadraticCurveTo(cx - s * 0.3, cy - s * 0.1, cx - s * 0.12, cy - s * 0.35);
  x.quadraticCurveTo(cx + salin, cy - s * 1.2, cx + s * 0.25 + salin, cy - s * 1.35);
  x.quadraticCurveTo(cx + s * 0.25, cy - s * 0.7, cx + s * 0.6, cy - s * 0.45);
  x.bezierCurveTo(cx + s * 1.1, cy, cx + s * 0.9, cy + s, cx, cy + s);
  x.closePath();
}
/** Damla biçimi */
function damlaYol(x: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  x.beginPath();
  x.moveTo(cx, cy - s * 1.25);
  x.bezierCurveTo(cx + s * 0.3, cy - s * 0.6, cx + s * 1.0, cy - s * 0.1, cx + s * 0.95, cy + s * 0.4);
  x.arc(cx, cy + s * 0.4, s * 0.95, 0, Math.PI);
  x.bezierCurveTo(cx - s * 1.0, cy - s * 0.1, cx - s * 0.3, cy - s * 0.6, cx, cy - s * 1.25);
  x.closePath();
}

/** Merdiven: iki ahşap direk ve basamaklar (her merdiven karesi) */
function merdivenCiz(x: CanvasRenderingContext2D, h: Hazir, r: Renk) {
  for (const k of h.merdiven) {
    const [i, j] = k.split(',').map(Number);
    x.fillStyle = r['--a-ahsap-2']; x.fillRect(i + 0.18, j, 0.1, 1); x.fillRect(i + 0.72, j, 0.1, 1);
    x.fillStyle = r['--a-ahsap'];
    for (const u of [0.15, 0.48, 0.81]) { yd(x, i + 0.16, j + u, 0.68, 0.09, 0.03); x.fill(); }
  }
}

/** Sarmaşık perdesi: sarkan yapraklı dallar; yanarken kararır ve kıvılcımlanır */
function sarmasikCiz(x: CanvasRenderingContext2D, h: Hazir, d: Dunya, r: Renk, zaman: number) {
  (h.bolum.sarmasiklar || []).forEach((s, n) => {
    const y = d.yanik[n] ?? 0;
    if (y >= 1) return;
    x.save(); x.globalAlpha = 1 - y * 0.8;
    const dal = Math.max(2, Math.round(s.w / 0.2));
    for (let q = 0; q < dal; q++) {
      const ax = s.x + (q + 0.5) * (s.w / dal);
      x.strokeStyle = y > 0 ? r['--a-kurukok'] : r['--a-yaprak-2']; x.lineWidth = 0.07;
      x.beginPath(); x.moveTo(ax, s.y);
      for (let u = 0.25; u <= s.h + 0.01; u += 0.25) x.lineTo(ax + Math.sin(u * 4 + q + zaman * 1.5) * 0.06, s.y + u);
      x.stroke();
      x.fillStyle = y > 0 ? r['--a-kurukok'] : q % 2 ? r['--a-yaprak'] : r['--a-yosun'];
      for (let u = 0.2; u < s.h; u += 0.45) { x.beginPath(); x.ellipse(ax + (q % 2 ? 0.08 : -0.08), s.y + u + q * 0.1, 0.1, 0.05, q % 2 ? 0.6 : -0.6, 0, 7); x.fill(); }
    }
    if (y > 0) {
      x.globalAlpha = 0.8; x.fillStyle = r['--a-kor'];
      for (let q = 0; q < 6; q++) { const fy = s.y + s.h - ((zaman * 2 + q / 6) % 1) * s.h; x.beginPath(); x.arc(s.x + s.w * ((q * 37) % 10) / 10, fy, 0.08, 0, 7); x.fill(); }
    }
    x.restore();
  });
}

/** Testi: toprak çömlek; içindeki su düzeyi görünür (dolunca taşar gibi parlar) */
function testiCiz(x: CanvasRenderingContext2D, r: Renk, a: number, b: number, su: number, zaman: number) {
  const cx = a + KUTU / 2, alt = b + KUTU;
  const govde = () => { x.beginPath(); x.moveTo(cx - 0.16, b + 0.08); x.lineTo(cx + 0.16, b + 0.08); x.quadraticCurveTo(cx + 0.18, b + 0.24, cx + 0.42, alt - 0.38); x.quadraticCurveTo(cx + 0.46, alt - 0.02, cx, alt); x.quadraticCurveTo(cx - 0.46, alt - 0.02, cx - 0.42, alt - 0.38); x.quadraticCurveTo(cx - 0.18, b + 0.24, cx - 0.16, b + 0.08); x.closePath(); };
  x.fillStyle = r['--a-ahsap']; govde(); x.fill();
  if (su > 0) {
    x.save(); govde(); x.clip();
    const ust = alt - 0.05 - su * (KUTU - 0.2);
    x.fillStyle = r['--a-su']; x.globalAlpha = 0.85; x.beginPath(); x.moveTo(a, ust);
    for (let u = 0; u <= 1.001; u += 0.1) x.lineTo(a + u * KUTU, ust + Math.sin(u * 9 + zaman * 4) * 0.02);
    x.lineTo(a + KUTU, alt); x.lineTo(a, alt); x.closePath(); x.fill();
    x.restore();
  }
  x.strokeStyle = r['--a-ahsap-2']; x.lineWidth = 0.05; govde(); x.stroke();
  x.fillStyle = r['--a-ahsap-2']; yd(x, cx - 0.2, b + 0.02, 0.4, 0.09, 0.03); x.fill();
  x.strokeStyle = r['--a-ahsap-2']; x.lineWidth = 0.04; x.beginPath(); x.moveTo(cx - 0.3, alt - 0.45); x.lineTo(cx + 0.3, alt - 0.45); x.stroke();
  if (su >= 1) { x.fillStyle = r['--a-kar']; x.globalAlpha = 0.5 + 0.3 * Math.sin(zaman * 5); x.beginPath(); x.arc(cx + 0.18, b + 0.3, 0.04, 0, 7); x.fill(); x.globalAlpha = 1; }
}

/** Bölüm düzenleyicisinin "oyna" ekranı aynı çizimi kullanır (duzenle/AtesSuDuzenle.tsx; yalnız geliştirici kipinde yüklenir) */
export const oyunCizimi = { ciz, renkOku, yeniAnim, animYurut };
