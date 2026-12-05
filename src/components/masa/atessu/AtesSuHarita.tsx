/**
 * Ateş ve Su — hikâye haritası katmanı. Kodla çizilmiş özgün SVG dünya haritası: bölgeler, kıvrılan yol,
 * türüne göre durak simgeleri (eğitim / hikâye / yan), kilitler, ödüller, elmas–para–can göstergesi ve profesör hikâyesi.
 * Veri: motor/atesSuHarita.ts; seçim `sec` (durak), can kipi `canKipi` hamlesiyle.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import AtesSuDefter from './AtesSuDefter';
import AtesSuBarinak from './AtesSuBarinak';
import AtesSuSahne from './AtesSuSahne';
import { gorulenler, sahneGoruldu } from './atesSuGorulen';
import { bolgeSahnesi, durakSahnesi, kampSahnesi, SAHNELER, type Sahne, yenikSahnesi } from '../../../services/masa/motor/atesSuSahneler';
import { Arazi } from './atesSuArazi';
import { yerlestir } from './atesSuCizOrtak';
import { KARAKTER_CIZ } from './atesSuKarakterCiz';
import { BookOpen, Check, ChevronLeft, Coins, Crown, Flag, FlaskConical, Gem, Gift, GraduationCap, Heart, LocateFixed, Lock, Map as HaritaSimge, Puzzle, Store, Tent, Trophy, X } from 'lucide-react';
import { DIYAR_H, yolDilimi, yolDuzeni, yolParcalari } from '../../../services/masa/motor/atesSuYol';
import type { AtesSuGorunum } from '../../../services/masa/tipler';
import { masa } from '../../../services/masa/istemci';
import {
  BOLGELER, CAN_BAS, DURAKLAR, durakAcikMi, dukkandaMi, durakBolgesi, HIKAYE_SONU_DURAK, kilitNedeni, TECHIZAT, TECHIZAT_SIRASI, type Bolge, type Durak, type DurakOdul,
} from '../../../services/masa/motor/atesSuHarita';
import { BOLUM_IKSIRLERI, CAN_YERINE_PARA, HARITA_IKSIRLERI, MALZEMELER, MALZEME_SIRASI, SANDIK_ADI, TARIFLER, TARIF_SIRASI, yapilabilir } from '../../../services/masa/motor/atesSuSimya';
import { bolumBilgi, YAN_IDLER } from '../../../services/masa/motor/atesSuBolumler';
import { bolgeYukle } from '../../../services/masa/motor/atesSuYukle';
import { yanAcikMi, yanPara } from '../../../services/masa/motor/atesSu';
import { basarimlar } from '../../../services/masa/motor/atesSuBasarim';
import '../../../styles/masa/atessu-harita.css';
import '../../../styles/masa/atessu-tema.css';

const PARCA_TOPLAM = DURAKLAR.reduce((t, d) => t + (d.odul?.parca || 0), 0);
/** günün yan bölümü: açık yan bölümlerden güne göre (UTC gün sayısı) seçilir; herkes aynı günü aynı bölümle görür */
export const gununYani = (aciklar: string[], gun = Math.floor(Date.now() / 86400000)) => (aciklar.length ? aciklar[gun % aciklar.length] : null);

function YanBolumler({ bitti, sonuclar, kurucu, onGit }: { bitti: string[]; sonuclar: AtesSuGorunum['sonuclar']; kurucu: boolean; onGit: () => void }) {
  const [hepsi, setHepsi] = useState(false);
  const aciklar = useMemo(() => YAN_IDLER.filter((id) => yanAcikMi(id, bitti)).map((id) => ({ id, ...bolumBilgi(id)! })), [bitti]);
  if (!aciklar.length) return null;
  const gunun = gununYani(aciklar.map((b) => b.id));
  const sirali = [...aciklar].sort((a, b) => (a.id === gunun ? -1 : b.id === gunun ? 1 : (sonuclar[a.id] ? 1 : 0) - (sonuclar[b.id] ? 1 : 0) || (a.zorluk || 0) - (b.zorluk || 0)));
  const liste = hepsi ? sirali : sirali.slice(0, 6);
  const biten = aciklar.filter((b) => sonuclar[b.id]).length;
  return (
    <section className="ash-tezgah ash-yan" aria-label="Yan bölümler">
      <h3><Puzzle size={15} aria-hidden="true" /> Yan bölümler <small>{biten}/{aciklar.length}</small></h3>
      <ul>
        {liste.map((b) => (
          <li key={b.id} className={b.id === gunun ? 'is-gunun' : ''}>
            <div>
              <strong>{b.ad}{b.id === gunun && <em> · Günün bölümü</em>}</strong>
              <small aria-label={`zorluk ${b.zorluk} / 10`}>{'●'.repeat(Math.ceil((b.zorluk || 1) / 2))}{'○'.repeat(5 - Math.ceil((b.zorluk || 1) / 2))} · {sonuclar[b.id] ? `en iyi ${sonuclar[b.id]!.elmas} elmas` : `${yanPara(b.zorluk)} para`}</small>
            </div>
            {kurucu && <button type="button" onClick={() => { masa.hamle({ t: 'yan', bolum: b.id }); onGit(); }}>Oyna</button>}
          </li>
        ))}
      </ul>
      {aciklar.length > 6 && <button type="button" className="ash-baglanti" onClick={() => setHepsi(!hepsi)}>{hepsi ? 'Daha az göster' : `Tümünü göster (${aciklar.length})`}</button>}
    </section>
  );
}

const BASARIM_ANAHTAR = 'atessu-basarimlar';
function Basarimlar({ h, sonuclar }: { h: AtesSuGorunum['harita']; sonuclar: AtesSuGorunum['sonuclar'] }) {
  const liste = useMemo(() => basarimlar({ bitti: h.bitti || [], sonuclar: sonuclar || {}, para: h.para || 0, techizat: h.techizat || [], yoncalar: h.yoncalar || [], parca: h.parca || 0 }), [h, sonuclar]);
  const [gorulen] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(BASARIM_ANAHTAR) || '[]'); } catch { return []; } });
  const kazanilan = liste.filter((b) => b.acik);
  const yeni = kazanilan.filter((b) => !gorulen.includes(b.id));
  const kazanilanAnahtar = kazanilan.map((b) => b.id).join(',');
  useEffect(() => { try { localStorage.setItem(BASARIM_ANAHTAR, JSON.stringify(kazanilanAnahtar ? kazanilanAnahtar.split(',') : [])); } catch { /* yok */ } }, [kazanilanAnahtar]);
  return (
    <section className="ash-tezgah ash-basarim" aria-label="Başarımlar">
      <h3><Trophy size={15} aria-hidden="true" /> Başarımlar <small>{kazanilan.length}/{liste.length}</small></h3>
      {yeni.length > 0 && <p className="ash-basarim-yeni" role="status">Yeni: {yeni.map((b) => b.ad).join(', ')}</p>}
      <ul>
        {liste.map((b) => (
          <li key={b.id} className={b.acik ? 'is-acik' : ''}>
            <div>
              <strong>{b.acik ? '★ ' : ''}{b.ad}</strong>
              <small>{b.aciklama}</small>
            </div>
            <meter min={0} max={b.ilerleme[1]} value={b.ilerleme[0]} aria-label={`${b.ad}: ${b.ilerleme[0]} / ${b.ilerleme[1]}`} />
          </li>
        ))}
      </ul>
    </section>
  );
}

const odulYazi = (o?: DurakOdul) => {
  if (!o) return [];
  const y: string[] = [];
  if (o.para) y.push(`${o.para} para`);
  if (o.can) y.push(`+${o.can} can`);
  if (o.techizat) y.push(TECHIZAT[o.techizat]?.ad || o.techizat);
  if (o.parca) y.push('harita parçası');
  if (o.sandik) y.push(SANDIK_ADI[o.sandik]);
  return y;
};
const TUR_AD = { egitim: 'Eğitim', hikaye: 'Hikâye', yan: 'Yan görev' } as const;

/**
 * Kor Dağları (Diyar V–VI) bölgelerinin kendi harita görünümü: yalnız çizim katmanı, bölge kimliğine göre zemin rengi
 * ve süs. Kimliği burada olmayan bölge temasının varsayılan görünümünü alır. (x, y) süs yeri, i sıra.
 */
const SUS: Record<string, { zemin: string; sus: (x: number, y: number, i: number) => React.ReactNode; adet: number }> = {
  duman: { zemin: '#4a4550', adet: 6, sus: (x, y, i) => <g key={i} className="ash-sus-duman"><circle cx={x} cy={y} r="9" /><circle cx={x + 8} cy={y - 7} r="7" /><circle cx={x - 7} cy={y - 5} r="6" /></g> },
  obsidyen: { zemin: '#231c2c', adet: 6, sus: (x, y, i) => <path key={i} className="ash-sus-kristal" d={`M${x},${y - 18} L${x + 8},${y} L${x},${y + 8} L${x - 8},${y} Z M${x + 10},${y - 6} l5,8 l-5,4 l-4,-6 Z`} /> },
  kukurt: { zemin: '#6b5a1e', adet: 6, sus: (x, y, i) => <g key={i}><ellipse className="ash-sus-kukurt" cx={x} cy={y} rx="10" ry="4" /><path className="ash-sus-buhar" d={`M${x - 3},${y - 4} q-4,-8 0,-14 q4,-6 0,-12`} /></g> },
  demirci: { zemin: '#4b3a33', adet: 4, sus: (x, y, i) => <path key={i} className="ash-sus-ors" d={`M${x - 12},${y - 4} h24 l-4,6 h-4 v6 h6 v4 h-20 v-4 h6 v-6 h-4 Z`} /> },
  korbahce: { zemin: '#5a2a22', adet: 7, sus: (x, y, i) => <g key={i} className="ash-sus-korcicek"><path d={`M${x},${y + 10} v-10`} /><circle cx={x} cy={y - 3} r="5" /></g> },
  kanyon: { zemin: '#7a4a2c', adet: 4, sus: (x, y, i) => <path key={i} className="ash-sus-yarik" d={`M${x - 20},${y} l8,-4 l6,5 l9,-6 l7,4 l10,-3`} /> },
  lavakinti: { zemin: '#3b2220', adet: 3, sus: (x, y, i) => <path key={i} className="ash-sus-lav" d={`M${x - 30},${y} q15,-10 30,0 t30,0`} /> },
  buhar: { zemin: '#3e4a52', adet: 6, sus: (x, y, i) => <path key={i} className="ash-sus-buhar" d={`M${x},${y + 8} q-6,-8 0,-16 q6,-8 0,-16`} /> },
  mezarlik: { zemin: '#2e2b36', adet: 6, sus: (x, y, i) => <path key={i} className="ash-sus-tas" d={`M${x - 6},${y + 8} v-12 a6,6 0 0 1 12,0 v12 Z`} /> },
  kozbaba: { zemin: '#4a1d14', adet: 1, sus: (x, y, i) => <g key={i} className="ash-sus-yanardag"><path d={`M${x - 40},${y + 26} L${x - 10},${y - 22} h20 L${x + 40},${y + 26} Z`} /><path className="ash-sus-lav" d={`M${x - 8},${y - 22} q8,10 0,24 M${x + 6},${y - 22} q-4,14 6,30`} /></g> },
};

/** Bandın tema süsü: kenar şeritlerinde (yol sütununun iki yakası), bölge kimliğine özel süs ya da temanın varsayılanı. */
function temaSus(b: Bolge, x: number, y: number, i: number): React.ReactNode {
  const ozel = SUS[b.id];
  if (ozel) return ozel.sus(x, y, i);
  if (b.tema === 'orman') return <g key={i} className="ash-agac" transform={`translate(${x} ${y})`}><rect x="-2" y="6" width="4" height="8" /><circle r="11" /></g>;
  if (b.tema === 'kuru') return <path key={i} className="ash-kaktus" d={`M${x},${y + 16} v-22 a4,4 0 0 1 8,0 v22 M${x},${y} h-7 v-8 M${x + 8},${y - 4} h7 v-8`} />;
  if (b.tema === 'deniz') return <g key={i} transform={`translate(${x} ${y})`}><path className="ash-mercan" d="M0,14 v-10 m0,4 l-7,-8 m7,4 l6,-9" /><circle className="ash-kabarcik" cx="9" cy="-14" r="3" /><circle className="ash-kabarcik" cx="13" cy="-22" r="2" /></g>;
  return <path key={i} className="ash-dag" d={`M${x - 24},${y + 16} L${x},${y - 20} L${x + 24},${y + 16} Z`} />;
}

function DurakSimge({ d, acik }: { d: Durak; acik: boolean }) {
  const s = d.tur === 'yan' ? 18 : 24;
  if (!acik) return <Lock size={s - 4} aria-hidden="true" />;
  if (d.tur === 'egitim') return <GraduationCap size={s} aria-hidden="true" />;
  if (d.tur === 'yan') return <Gift size={s} aria-hidden="true" />;
  if (d.hikayeSonu) return <FlaskConical size={s} aria-hidden="true" />;
  if (d.oyunSonu) return <Crown size={s} aria-hidden="true" />;
  return <Flag size={s} aria-hidden="true" />;
}

type Sekme = 'harita' | 'kamp' | 'defter';
const SEKMELER: { id: Sekme; ad: string; ikon: React.ReactNode }[] = [
  { id: 'harita', ad: 'Harita', ikon: <HaritaSimge size={16} aria-hidden="true" /> },
  { id: 'kamp', ad: 'Kamp', ikon: <Tent size={16} aria-hidden="true" /> },
  { id: 'defter', ad: 'Defter', ikon: <BookOpen size={16} aria-hidden="true" /> },
];
/**
 * Diyar başları: ilk bölge ve bölge giriş sahnesinin başlığı "Diyar N: Ad" olan bölgeler (atesSuSahneler).
 * Veri dosyasına alan eklemeden sahne başlıklarından türer.
 */
const diyarBasi = (b: Bolge, i: number) => {
  if (i === 0) return { ad: 'Diyar I', alt: 'Ducktor\'un Gölgesi' };
  const m = /^(Diyar\s+[IVXLC]+)\s*:\s*(.+)$/.exec(bolgeSahnesi(b.id, 'giris')?.baslik || '');
  return m ? { ad: m[1], alt: m[2] } : null;
};
/** bandın zemin rengi (CSS'teki tema zeminleriyle aynı); komşu bantlar arasındaki yumuşak geçiş için */
const TEMA_ZEMIN: Record<Bolge['tema'], string> = { orman: '#24452a', kuru: '#5b4630', magara: '#2c2440', deniz: '#123a55', lab: '#22332a' };
const zeminOf = (b?: Bolge) => (b ? SUS[b.id]?.zemin || TEMA_ZEMIN[b.tema] : undefined);
const DUZEN = yolDuzeni(BOLGELER, diyarBasi);
const PARCA = yolParcalari(DUZEN.ana);
const DIYARLAR = DUZEN.bantlar.filter((bt) => bt.diyar);

/**
 * Yol yönü: dikey (varsayılan; telefon portresi ve masaüstü) ya da yatay (alçak, yatık ekran: telefon yan çevrilince).
 * Yatayda boyuna eksen ekranın x'i olur: ekran (X, Y) = (H − y, x); yol soldan sağa uzanır, zigzag yukarı-aşağı salınır.
 */
const YATAY_SORGU = '(orientation: landscape) and (max-height: 560px)';
function useYatay() {
  const [yatay, setYatay] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(YATAY_SORGU).matches);
  useEffect(() => { const m = matchMedia(YATAY_SORGU), f = () => setYatay(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  return yatay;
}
/** yol koordinatını (x enine, y boyuna) bandın yerel SVG koordinatına çevirir */
const nokta = (yatay: boolean, x: number, y: number) => (yatay ? { x: DUZEN.H - y, y: x } : { x, y });
const NOKTA_DIKEY = (x: number, y: number) => ({ x, y });
const NOKTA_YATAY = (x: number, y: number) => ({ x: DUZEN.H - y, y: x });
const egriCevir = (yatay: boolean, d: string) => (yatay ? d.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => `${DUZEN.H - +y},${x}`) : d);

/** Kor ve Damla: bulunulan durağın üstünde, küçük tuvalde bir kez çizilir (kıpırtı CSS'te; hareket azaltılmışsa durur) */
function Ikili() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current, x = c?.getContext('2d'); if (!c || !x) return;
    const cs = getComputedStyle(document.documentElement), renk = (j: string) => (j.startsWith('--') ? cs.getPropertyValue(j).trim() || '#888' : j);
    const dpr = Math.min(2, devicePixelRatio || 1); c.width = 72 * dpr; c.height = 52 * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
    yerlestir(x, KARAKTER_CIZ.kor, 22, 50, 44, { t: 0, renk, yon: 1 });
    yerlestir(x, KARAKTER_CIZ.damla, 50, 50, 40, { t: 0, renk, yon: -1 });
  }, []);
  return <canvas ref={ref} className="ash-ikili" aria-hidden="true" />;
}

const SON_BEKLENEN = 'atessu-harita-son';

export default function AtesSuHarita({ g, kurucu, onKapat: kapatHemen, onGit }: { g: AtesSuGorunum; kurucu: boolean; onKapat: () => void; /** bölüm seçildi: menüler de kapanır */ onGit?: () => void }) {
  const h = g.harita;
  const il = useMemo(() => ({ bitti: h.bitti, elmas: h.elmas }), [h.bitti, h.elmas]);
  const [sekme, setSekme] = useState<Sekme>('harita');
  // Oyuna dönüş: sayfa kısa bir karartmayla çekilir (hareket azaltılmışsa hemen)
  const [cikiyor, setCikiyor] = useState(false);
  const onKapat = () => {
    if (cikiyor) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { kapatHemen(); return; }
    setCikiyor(true); setTimeout(kapatHemen, 180);
  };
  const [secili, setSecili] = useState<string>(h.durak);
  const [kart, setKart] = useState(true);
  // Ara sahneler haritada kendiliğinden açılmaz (masada bölüm başında/sonunda oynar); burada yalnız "Hikâyeyi oku" ile
  const [hikaye, setHikaye] = useState<Sahne | null>(null);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !hikaye) onKapat(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hikaye, cikiyor]);
  const hikayeKapat = () => { if (hikaye) sahneGoruldu(hikaye.id); setHikaye(null); };

  const yatay = useYatay();
  const acikSon = DUZEN.ana.reduce((n, a) => (h.bitti.includes(a.d.id) || a.d.id === h.durak ? a.i : n), 0);
  const sec = DURAKLAR.find((d) => d.id === secili) || DURAKLAR[0];
  const burasi = DUZEN.dizin.get(h.durak) || DUZEN.ana[0];
  const secAcik = durakAcikMi(sec, il);
  const bolge = durakBolgesi(sec.id);
  useEffect(() => { if (bolge) bolgeYukle(bolge.id, true).catch(() => undefined); }, [bolge]);
  const pusula = h.techizat.includes('pusula') && !h.bitti.includes(h.durak) ? h.durak : null;
  const dukkan = TECHIZAT_SIRASI.filter((t) => !h.techizat.includes(t) && dukkandaMi(t, h));
  const kaydirici = useRef<HTMLDivElement>(null);
  /** yol konumunu (boyuna y) görünür alanın `oran`ına getirir; tek eksen: dikeyde scrollTop, yatayda scrollLeft */
  const odakla = (y: number, oran: number, yumusak: boolean) => {
    const k = kaydirici.current; if (!k) return;
    const az = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const davranis: ScrollBehavior = yumusak && !az ? 'smooth' : 'auto';
    if (yatay) k.scrollTo({ left: DUZEN.H - y - k.clientWidth * oran, behavior: davranis });
    else k.scrollTo({ top: y - k.clientHeight * oran, behavior: davranis });
  };
  // Açılışta (ve yön değişince) bulunulan durağa: önce yakına anında, son parça yumuşak kayar
  useEffect(() => {
    const k = kaydirici.current; if (!k) return;
    const yakin = burasi.y;
    if (yatay) k.scrollLeft = DUZEN.H - yakin - k.clientWidth * 0.5 - 220; else k.scrollTop = yakin - k.clientHeight * 0.42 + 220;
    const r = requestAnimationFrame(() => odakla(burasi.y, yatay ? 0.5 : 0.42, true));
    return () => cancelAnimationFrame(r);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yatay]);
  // Fare tekerleği yatay kipte yatay kaydırır (dikey teker → yatay yol)
  useEffect(() => {
    const k = kaydirici.current; if (!k || !yatay) return;
    const f = (e: WheelEvent) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); k.scrollLeft += e.deltaY; } };
    k.addEventListener('wheel', f, { passive: false }); return () => k.removeEventListener('wheel', f);
  }, [yatay, sekme]);
  // Kor ile Damla bir önceki görülen duraktan bulunulana yürür (bir kez; hareket azaltılmışsa doğrudan)
  const [yuruyen, setYuruyen] = useState<{ x: number; y: number } | null>(() => {
    try {
      const onceki = DUZEN.dizin.get(localStorage.getItem(SON_BEKLENEN) || '');
      if (!onceki || onceki.d.id === h.durak || matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
      return { x: onceki.x, y: onceki.y };
    } catch { return null; }
  });
  useEffect(() => {
    try { localStorage.setItem(SON_BEKLENEN, h.durak); } catch { /* yok */ }
    if (!yuruyen) return;
    const t = setTimeout(() => setYuruyen(null), 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [h.durak]);
  const durakSec = (id: string) => {
    setSecili(id); setKart(true);
    const yd = DUZEN.dizin.get(id); if (yd) odakla(yd.y, yatay ? 0.4 : 0.38, true);
  };
  const ikiliYer = yuruyen || burasi;
  const ikiliNokta = nokta(yatay, ikiliYer.x, ikiliYer.y);
  const git = () => { if (sec.id !== h.durak) masa.hamle({ t: 'sec', durak: sec.id }); onGit?.(); onKapat(); };

  return (
    <div className={`ash${cikiyor ? ' is-cikis' : ''}`} aria-label="Dünya">
      <header className="ash-cubuk">
        <button type="button" className="ash-geri" onClick={onKapat} aria-label="Oyuna dön (Esc)" title="Oyuna dön (Esc)"><ChevronLeft size={22} aria-hidden="true" /></button>
        <nav className="ash-sekmeler" role="tablist" aria-label="Dünya">
          {SEKMELER.map((s) => (
            <button key={s.id} type="button" role="tab" aria-selected={sekme === s.id} className={sekme === s.id ? 'is-secili' : ''} onClick={() => setSekme(s.id)}>{s.ikon}<span>{s.ad}</span></button>
          ))}
        </nav>
        <div className="ash-hud" aria-label="Kaynaklar">
          <span title="Toplam elmas"><Gem size={15} aria-hidden="true" /> {h.elmas}</span>
          <span title="Para"><Coins size={15} aria-hidden="true" /> {h.para}</span>
          {h.canKipi && <span title="Can" className="is-can"><Heart size={15} aria-hidden="true" /> {h.can}</span>}
          <span title="Harita parçası" className="is-parca"><Puzzle size={15} aria-hidden="true" /> {h.parca}/{PARCA_TOPLAM}</span>
        </div>
      </header>

      <div className={`ash-sayfa is-${sekme}`} key={sekme}>
        {sekme === 'harita' && (
          <>
            <div className={`ash-yolculuk${yatay ? ' is-yatay' : ''}`} ref={kaydirici} role="region" aria-label="Macera yolu">
              <div className="ash-yigin" style={yatay ? { width: DUZEN.H } : { height: DUZEN.H }}>
                {DUZEN.bantlar.map((bt, bi) => {
                  const ozel = SUS[bt.b.id];
                  const biten = bt.duraklar.filter((y) => y.i >= 0 && h.bitti.includes(y.d.id)).length, anaSay = bt.duraklar.filter((y) => y.i >= 0).length;
                  const kutu = yatay ? `${DUZEN.H - bt.ust - bt.h} 0 ${bt.h} ${DUZEN.W}` : `0 ${bt.ust} ${DUZEN.W} ${bt.h}`;
                  const yol = egriCevir(yatay, yolDilimi(DUZEN.ana, PARCA, bt.ilk, bt.son));
                  const gidilen = egriCevir(yatay, yolDilimi(DUZEN.ana, PARCA, bt.ilk, Math.min(bt.son, acikSon)));
                  const adet = Math.max(2, Math.round(bt.h / 120));
                  const kilitliBolge = !bt.duraklar.some((y) => durakAcikMi(y.d, il));
                  const yer = (x: number, y: number): React.CSSProperties => (yatay
                    ? { left: DUZEN.H - y - (DUZEN.H - bt.ust - bt.h), top: `${(x / DUZEN.W) * 100}%` }
                    : { left: `${(x / DUZEN.W) * 100}%`, top: y - bt.ust });
                  return (
                    <section key={bt.b.id} className={`ash-bant is-${bt.b.tema}${kilitliBolge ? ' is-kilitli' : ''}`} aria-label={bt.b.ad}
                      style={{ ...(yatay ? { width: bt.h } : { height: bt.h }), ...(ozel ? { '--bant-zemin': ozel.zemin } : {}), '--sonraki-zemin': zeminOf(DUZEN.bantlar[bi + 1]?.b) || zeminOf(bt.b), '--onceki-zemin': zeminOf(DUZEN.bantlar[bi - 1]?.b) || zeminOf(bt.b) } as unknown as React.CSSProperties}>
                      {!yatay && (
                        <svg viewBox={`-620 ${bt.ust} 1640 ${bt.h}`} preserveAspectRatio="none" className="ash-arazi" aria-hidden="true">
                          <Arazi b={bt.b} ust={bt.ust} h={bt.h} n={NOKTA_DIKEY} genis />
                        </svg>
                      )}
                      <div className="ash-bant-ic">
                        <svg viewBox={kutu} preserveAspectRatio="none" className="ash-bant-svg" aria-hidden="true">
                          {yatay && <Arazi b={bt.b} ust={bt.ust} h={bt.h} n={NOKTA_YATAY} genis={false} />}
                          {Array.from({ length: adet }, (_, i) => {
                            const enine = i % 2 ? DUZEN.W - 26 - ((i * 13) % 20) : 26 + ((i * 17) % 20);
                            const p = nokta(yatay, enine, bt.ust + 40 + ((i + 0.5) * (bt.h - 80)) / adet);
                            return temaSus(bt.b, p.x, p.y, i);
                          })}
                          <path d={yol} className="ash-yol is-kenar" />
                          <path d={yol} className="ash-yol" />
                          {gidilen && <path d={gidilen} className="ash-yol is-gidilen" />}
                          {bt.duraklar.filter((y) => y.i < 0).map((y) => {
                            const ata = DUZEN.dizin.get(y.d.onceki?.[0] || ''); if (!ata) return null;
                            const a = nokta(yatay, ata.x, ata.y), b = nokta(yatay, y.x, y.y);
                            return <path key={y.d.id} d={`M${a.x},${a.y} Q${yatay ? b.x : a.x},${yatay ? a.y : b.y} ${b.x},${b.y}`} className="ash-yol is-yan" />;
                          })}
                        </svg>
                        {bt.diyar && (
                          <div className="ash-diyar" style={yatay ? { left: 0 } : { bottom: bi === 0 ? 70 : 0 }}>
                            <small>{bt.diyar.ad}</small><strong>{bt.diyar.alt}</strong>
                          </div>
                        )}
                        <div className="ash-tabela" style={yatay ? { left: (bt.diyar ? DIYAR_H : 0) + (bi === 0 ? 70 : 0) + 10 } : { bottom: (bt.diyar ? DIYAR_H : 0) + (bi === 0 ? 70 : 0) + 16 }}>
                          <span>{bt.b.ad}</span><small>{biten}/{anaSay}</small>
                        </div>
                        {bt.duraklar.map((y) => {
                          const d = y.d, acik = durakAcikMi(d, il), bitti = h.bitti.includes(d.id), burada = d.id === h.durak;
                          const rekor = g.sonuclar[d.bolum];
                          return (
                            <button key={d.id} type="button" style={yer(y.x, y.y)}
                              className={`ash-n is-${d.tur}${acik ? '' : ' is-kilitli'}${bitti ? ' is-bitti' : ''}${burada ? ' is-burada' : ''}${secili === d.id ? ' is-secili' : ''}${pusula === d.id ? ' is-pusula' : ''}`}
                              aria-label={`${acik || bitti ? d.ad : 'Kilitli durak'} (${TUR_AD[d.tur]}${acik ? '' : ', kilitli'}${bitti ? ', bitti' : ''}${burada ? ', buradasın' : ''})`}
                              aria-current={burada ? 'step' : undefined} onClick={() => durakSec(d.id)}>
                              <span className="ash-n-zemin" aria-hidden="true" />
                              {acik && !bitti && <span className="ash-n-kivilcim" aria-hidden="true"><i /><i /><i /></span>}
                              {!acik && !bitti && <span className="ash-n-sis" aria-hidden="true" />}
                              <span className="ash-n-tas"><DurakSimge d={d} acik={acik || bitti} /></span>
                              {bitti && <span className="ash-n-bayrak" aria-hidden="true" />}
                              {bitti && rekor && <span className="ash-n-elmas"><Gem size={11} aria-hidden="true" />{rekor.elmas}</span>}
                              {bitti && !rekor && <span className="ash-n-elmas"><Check size={12} aria-hidden="true" /></span>}
                              {y.i >= 0 && <span className="ash-n-ad">{acik || bitti ? d.ad : '?'}</span>}
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
                <div className="ash-ikili-yer" style={yatay ? { left: ikiliNokta.x, top: `${(ikiliNokta.y / DUZEN.W) * 100}%` } : { top: ikiliNokta.y, left: `calc(50% + ${ikiliNokta.x / DUZEN.W - 0.5} * min(420px, 100%))` }}><Ikili /></div>
                <div className="ash-yol-son" style={yatay ? { right: 0 } : { top: 0 }}><span>Sisin ardı: yakında</span></div>
              </div>
            </div>
            {DIYARLAR.length > 1 && (
              <nav className="ash-diyarlar" aria-label="Diyara atla">
                {DIYARLAR.map((bt) => (
                  <button key={bt.b.id} type="button" title={bt.diyar!.alt} onClick={() => odakla(bt.ust + bt.h - (bt === DUZEN.bantlar[0] ? 70 : 0) - DIYAR_H / 2, yatay ? 0.2 : 0.75, true)}>
                    {bt.diyar!.ad.replace('Diyar ', '')}
                  </button>
                ))}
              </nav>
            )}
            {!kart && (
              <button type="button" className="ash-siradaki" onClick={() => durakSec(h.durak)}>
                <LocateFixed size={16} aria-hidden="true" /><small>{h.bitti.includes(h.durak) ? 'Buradasın' : 'Sıradaki'}</small> <b>{burasi.d.ad}</b>
              </button>
            )}
            {kart && (
              <aside className="ash-bilgi" aria-live="polite" key={sec.id}>
                <button type="button" className="ash-bilgi-kapat" onClick={() => setKart(false)} aria-label="Kartı kapat"><X size={16} aria-hidden="true" /></button>
                <p className="ash-etiket">{bolge?.ad} · {TUR_AD[sec.tur]}</p>
                <h3>{secAcik || h.bitti.includes(sec.id) ? sec.ad : 'Sisli durak'}</h3>
                {sec.id === h.durak && bolge && <p className="ash-giris">{bolge.giris}</p>}
                {odulYazi(sec.odul).length > 0 && <p className="ash-odul">Ödül: {odulYazi(sec.odul).join(' · ')}{h.bitti.includes(sec.id) ? ' (alındı)' : ''}</p>}
                {g.sonuclar[sec.bolum] && <p className="ash-rekor">En iyi: {g.sonuclar[sec.bolum]!.elmas} elmas · {Math.round(g.sonuclar[sec.bolum]!.sure)} sn</p>}
                {!secAcik && <p className="ash-kilit"><Lock size={14} aria-hidden="true" /> {kilitNedeni(sec, il)}</p>}
                {kurucu
                  ? <button type="button" className="as-dugme is-birincil" disabled={!secAcik} onClick={git}>{sec.id === h.durak ? 'Oyna' : 'Bu bölüme git'}</button>
                  : <p className="ash-not">Bölümü masayı kuran seçer.</p>}
              </aside>
            )}
          </>
        )}

        {sekme === 'kamp' && (
          <div className="ash-kamp">
            <section className="ash-tezgah ash-canta" aria-label="Çanta">
              <h3>Çanta</h3>
              {h.techizat.length || MALZEME_SIRASI.some((m) => h.envanter[m]) ? (
                <ul className="ash-techizat">
                  {h.techizat.map((t) => <li key={t} title={TECHIZAT[t]?.aciklama}>{TECHIZAT[t]?.ad || t}</li>)}
                  {MALZEME_SIRASI.filter((m) => h.envanter[m]).map((m) => <li key={m} className="is-malzeme" title={MALZEMELER[m].aciklama}>{MALZEMELER[m].ad} ×{h.envanter[m]}</li>)}
                </ul>
              ) : <p className="ash-not">Çanta boş. Sandıklar ve dükkân teçhizat, bölümler simya malzemesi verir.</p>}
              {h.canKipi && <p className="ash-not">Can kipi açık ({CAN_BAS} can). Ana menüden değişir.</p>}
              <button type="button" className="as-dugme" onClick={() => setHikaye(SAHNELER[g.bitti || h.bitti.includes(HIKAYE_SONU_DURAK) ? 'son' : 'onsoz'])}><BookOpen size={16} aria-hidden="true" /> Hikâyeyi oku</button>
            </section>
            {dukkan.length > 0 && (
              <section className="ash-tezgah ash-dukkan" aria-label="Gezgin dükkânı">
                <h3><Store size={15} aria-hidden="true" /> Gezgin dükkânı</h3>
                <ul>
                  {dukkan.map((id) => {
                    const t = TECHIZAT[id];
                    return (
                      <li key={id}>
                        <div><strong>{t.ad}</strong><small>{t.aciklama}</small></div>
                        <button type="button" disabled={h.para < t.fiyat} onClick={() => masa.hamle({ t: 'satinAl', techizat: id })}
                          aria-label={`${t.ad} satın al, ${t.fiyat} para`}><Coins size={13} aria-hidden="true" /> {t.fiyat}</button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
            {TARIF_SIRASI.some((t) => Object.keys(TARIFLER[t].girdi).some((m) => h.envanter[m])) && (
              <section className="ash-tezgah" aria-label="Simya tezgâhı">
                <h3><FlaskConical size={15} aria-hidden="true" /> Simya tezgâhı</h3>
                <ul>
                  {TARIF_SIRASI.map((id) => {
                    const t = TARIFLER[id], var_ = yapilabilir(t, h.envanter);
                    const girdi = Object.entries(t.girdi).map(([m, n]) => `${MALZEMELER[m]?.ad || m} ${h.envanter[m] || 0}/${n}`).join(' · ');
                    const aciklama = 'can' in t.cikti && !h.canKipi ? `Can kipi kapalı: ${CAN_YERINE_PARA} para verir.` : t.aciklama;
                    return (
                      <li key={id}>
                        <div><strong>{t.ad}</strong>{h.iksirler[id] ? ` ×${h.iksirler[id]}` : ''}<small>{aciklama}</small><small className="ash-tezgah-girdi">{girdi}</small></div>
                        <button type="button" disabled={!var_} onClick={() => masa.hamle({ t: 'iksir', tarif: id })}>Karıştır</button>
                        {(BOLUM_IKSIRLERI.includes(id) || HARITA_IKSIRLERI.includes(id)) && ((h.hazir || []).includes(id) || (id === 'altinYonca' && h.altinSandik)
                          ? <span className="ash-tezgah-hazir">Etkin</span>
                          : h.iksirler[id] > 0 && <button type="button" onClick={() => masa.hamle({ t: 'iksirKullan', iksir: id })}>İç</button>)}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
            <YanBolumler bitti={h.bitti} sonuclar={g.sonuclar} kurucu={kurucu} onGit={() => { onGit?.(); onKapat(); }} />
            <Basarimlar h={h} sonuclar={g.sonuclar} />
            <AtesSuBarinak bitti={h.bitti} />
          </div>
        )}

        {sekme === 'defter' && <AtesSuDefter gomulu />}
      </div>
      {hikaye && <AtesSuSahne key={hikaye.id} sahne={hikaye} onKapat={hikayeKapat} />}
    </div>
  );
}

/** Henüz görülmemiş sıradaki sahne: önsöz → (biten bölgelerin çıkışı) → bulunulan bölgenin girişi → son */
export function siradakiSahne(g: AtesSuGorunum): Sahne | null {
  const gor = gorulenler(), h = g.harita;
  // Hesaptan gelen ilerlemeyle yeni cihazda eski bölgelerin sahneleri zorla oynatılmaz: yalnız bulunulan bölge ve bir öncekinin
  // (yeni bitmiş olabilir) sahneleri adaydır; önsöz yalnız hiç durak bitmemişken.
  const simdiki = BOLGELER.findIndex((b) => b.duraklar.some((d) => d.id === h.durak));
  const aday: (Sahne | null)[] = h.bitti.length ? [] : [SAHNELER.onsoz];
  for (const [i, b] of BOLGELER.entries()) {
    if (simdiki > 0 && i < simdiki - 1) continue;
    const bitti = b.duraklar.every((d) => d.tur === 'yan' || h.bitti.includes(d.id));
    const icinde = b.duraklar.some((d) => d.id === h.durak);
    if (bitti || icinde) aday.push(bolgeSahnesi(b.id, 'giris'));
    // kamp ateşi: bölgenin ana duraklarının yarısı bitince
    const ana = b.duraklar.filter((d) => d.tur !== 'yan');
    if (ana.filter((d) => h.bitti.includes(d.id)).length * 2 >= ana.length && ana.length > 1) aday.push(kampSahnesi(b.id));
    // patron yenildi: arenası bitmişse sonuç sahnesi (bölge çıkışından önce)
    for (const d of b.duraklar) if (h.bitti.includes(d.id)) aday.push(yenikSahnesi(d.id));
    if (bitti) aday.push(bolgeSahnesi(b.id, 'cikis'));
    // son sahne asıl hikâye sırasında: hikâye sonu durağı bitince, sonraki bölgelerin sahnelerinden önce
    if (b.duraklar.some((d) => d.id === HIKAYE_SONU_DURAK) && h.bitti.includes(HIKAYE_SONU_DURAK)) aday.push(SAHNELER.son);
  }
  aday.push(durakSahnesi(h.durak));
  // ödül anları (masada kaçırıldıysa haritada gösterilir)
  if (DURAKLAR.some((d) => d.odul?.sandik && h.bitti.includes(d.id))) aday.push(SAHNELER['ilk-sandik']);
  if (h.parca > 0) aday.push(SAHNELER['ilk-parca']);
  if (h.envanter.yonca || h.yoncalar?.length) aday.push(SAHNELER['ilk-yonca']);
  if (Object.keys(h.envanter).some((m) => m !== 'yonca') || Object.keys(h.iksirler).length) aday.push(SAHNELER['ilk-tezgah']);
  return aday.find((s): s is Sahne => !!s && !gor.includes(s.id)) || null;
}

/** Hikâye kartındaki canlı Dr. Ducktor portresi (tuval; atesSuKarakterCiz) */
function DucktorPortre({ ifade }: { ifade: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const cs = getComputedStyle(document.documentElement), renk = (j: string) => (j.startsWith('--') ? cs.getPropertyValue(j).trim() || '#888' : j);
    const az = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const tur = (simdi: number) => {
      const w = c.clientWidth, h = c.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
      if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
      const x = c.getContext('2d');
      if (x && w) { x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h); yerlestir(x, KARAKTER_CIZ.ducktor, w / 2, h * 0.96, h * 0.9, { t: az ? 0 : simdi / 1000, renk, ifade }); }
      if (!az) raf = requestAnimationFrame(tur);
    };
    raf = requestAnimationFrame(tur);
    return () => cancelAnimationFrame(raf);
  }, [ifade]);
  return <canvas ref={ref} className="ash-prof" aria-hidden="true" />;
}
