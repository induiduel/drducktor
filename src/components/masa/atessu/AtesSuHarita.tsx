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
import { yerlestir } from './atesSuCizOrtak';
import { KARAKTER_CIZ } from './atesSuKarakterCiz';
import { BookOpen, ChevronLeft, Coins, FlaskConical, Gem, Heart, LocateFixed, Lock, Map as HaritaSimge, Minus, Plus, Puzzle, Store, Tent, Trophy, X } from 'lucide-react';
import type { AtesSuGorunum } from '../../../services/masa/tipler';
import { masa } from '../../../services/masa/istemci';
import {
  BOLGELER, CAN_BAS, DURAKLAR, durakAcikMi, dukkandaMi, durakBolgesi, HIKAYE_GIRIS, HIKAYE_SON, HIKAYE_SONU_DURAK, kilitNedeni, TECHIZAT, TECHIZAT_SIRASI, type Bolge, type Durak, type DurakOdul,
} from '../../../services/masa/motor/atesSuHarita';
import { BOLUM_IKSIRLERI, CAN_YERINE_PARA, HARITA_IKSIRLERI, MALZEMELER, MALZEME_SIRASI, SANDIK_ADI, TARIFLER, TARIF_SIRASI, yapilabilir } from '../../../services/masa/motor/atesSuSimya';
import { bolumBilgi, YAN_IDLER } from '../../../services/masa/motor/atesSuBolumler';
import { bolgeYukle } from '../../../services/masa/motor/atesSuYukle';
import * as HaritaVeri from '../../../services/masa/motor/atesSuHarita';
import { yanAcikMi, yanPara } from '../../../services/masa/motor/atesSu';
import { basarimlar } from '../../../services/masa/motor/atesSuBasarim';
import '../../../styles/masa/atessu-harita.css';
import '../../../styles/masa/atessu-tema.css';

const PARCA_TOPLAM = DURAKLAR.reduce((t, d) => t + (d.odul?.parca || 0), 0);
const ANA = DURAKLAR.filter((d) => d.tur !== 'yan');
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

/** Noktalardan yumuşak (Catmull-Rom → Bezier) yol */
function yumusakYol(n: { x: number; y: number }[]): string {
  if (n.length < 2) return '';
  let s = `M${n[0].x},${n[0].y}`;
  for (let i = 0; i < n.length - 1; i++) {
    const p0 = n[i - 1] || n[i], p1 = n[i], p2 = n[i + 1], p3 = n[i + 2] || p2;
    s += ` C${p1.x + (p2.x - p0.x) / 6},${p1.y + (p2.y - p0.y) / 6} ${p2.x - (p3.x - p1.x) / 6},${p2.y - (p3.y - p1.y) / 6} ${p2.x},${p2.y}`;
  }
  return s;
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

function BolgeCiz({ b }: { b: Bolge }) {
  const ozel = SUS[b.id];
  const { x, y, w, h } = b.alan;
  // elle dalgalı kıyı: dört kenarı hafif şişkin kapalı eğri
  const d = `M${x + 30},${y} Q${x + w / 2},${y - 18} ${x + w - 30},${y + 6} Q${x + w + 14},${y + h / 2} ${x + w - 20},${y + h - 8} Q${x + w / 2},${y + h + 16} ${x + 24},${y + h - 4} Q${x - 16},${y + h / 2} ${x + 30},${y} Z`;
  return (
    <g className={`ash-bolge is-${b.tema}`}>
      <path d={d} className="ash-bolge-zemin" style={ozel ? { fill: ozel.zemin } : undefined} />
      {ozel && Array.from({ length: ozel.adet }, (_, i) => ozel.sus(x + 30 + ((i * 97) % Math.max(1, w - 60)), y + 40 + ((i * 61) % Math.max(1, h - 90)), i))}
      {!ozel && b.tema === 'orman' && [0, 1, 2, 3, 4, 5, 6].map((i) => {
        const tx = x + 40 + ((i * 97) % (w - 80)), ty = y + 40 + ((i * 61) % (h - 90));
        return <g key={i} className="ash-agac" transform={`translate(${tx} ${ty})`}><rect x="-2" y="6" width="4" height="8" /><circle r="11" /></g>;
      })}
      {!ozel && b.tema === 'kuru' && [0, 1, 2, 3, 4].map((i) => {
        const tx = x + 50 + ((i * 83) % (w - 100)), ty = y + 50 + ((i * 71) % (h - 100));
        return <path key={i} className="ash-kaktus" d={`M${tx},${ty + 16} v-22 a4,4 0 0 1 8,0 v22 M${tx},${ty} h-7 v-8 M${tx + 8},${ty - 4} h7 v-8`} />;
      })}
      {!ozel && b.tema === 'magara' && [0, 1, 2, 3].map((i) => {
        const tx = x + 40 + ((i * 113) % (w - 80)), ty = y + 60 + ((i * 89) % (h - 120));
        return <path key={i} className="ash-dag" d={`M${tx - 34},${ty + 22} L${tx},${ty - 26} L${tx + 34},${ty + 22} Z M${tx - 9},${ty - 13} L${tx},${ty - 26} L${tx + 9},${ty - 13} Z`} />;
      })}
      {!ozel && b.tema === 'deniz' && [0, 1, 2].map((i) => { // mercan dalı ve kabarcıklar (Diyar IV: su altı)
        const tx = x + 28 + ((i * 53) % (w - 56)), ty = y + 40 + ((i * 67) % (h - 90));
        return (
          <g key={i} transform={`translate(${tx} ${ty})`}>
            <path className="ash-mercan" d="M0,14 v-10 m0,4 l-7,-8 m7,4 l6,-9" />
            <circle className="ash-kabarcik" cx="9" cy="-14" r="3" /><circle className="ash-kabarcik" cx="13" cy="-22" r="2" />
          </g>
        );
      })}
      <text x={x + w / 2} y={y + h - 14} className="ash-bolge-ad" textAnchor="middle">{b.ad}</text>
    </g>
  );
}

function DurakSimge({ d }: { d: Durak }) {
  if (d.tur === 'egitim') return <path d="M-7,-3 L0,-8 L7,-3 L0,2 Z M-4,0 v4 q4,3 8,0 v-4" className="ash-ic" />; // kep
  if (d.tur === 'yan') return <path d="M-8,-2 h16 v8 h-16 Z M-8,-2 q8,-9 16,0 M0,1 v3" className="ash-ic" />; // sandık
  if (d.hikayeSonu) return <path d="M-6,7 v-9 l-2,0 l8,-7 l8,7 l-2,0 v9 Z M-2,7 v-5 h4 v5" className="ash-ic" />; // laboratuvar
  return <path d="M-3,8 v-16 M-3,-8 l10,4 l-10,4" className="ash-ic" />; // bayrak
}

type Sekme = 'harita' | 'kamp' | 'defter';
const SEKMELER: { id: Sekme; ad: string; ikon: React.ReactNode }[] = [
  { id: 'harita', ad: 'Harita', ikon: <HaritaSimge size={16} aria-hidden="true" /> },
  { id: 'kamp', ad: 'Kamp', ikon: <Tent size={16} aria-hidden="true" /> },
  { id: 'defter', ad: 'Defter', ikon: <BookOpen size={16} aria-hidden="true" /> },
];
/** Dünya çiziminin piksel boyu (yakınlık 1'de). Veri 1000×600 birimdir; çizim yalnız ölçeklenir. */
/** Harita sayfaları (her diyar grubu kendi 1000×600 alanında; veri atesSuHarita.ts `sayfa`/`SAYFALAR`). Alan yoksa tek sayfa. */
const sayfaNo = (b: Bolge) => (b as Bolge & { sayfa?: number }).sayfa ?? 0;
const SAYFA_ADLARI: readonly { ad: string; alt?: string }[] = (HaritaVeri as { SAYFALAR?: readonly { ad: string; alt?: string }[] }).SAYFALAR ?? [{ ad: 'Dünya' }];
const durakSayfa = (id: string) => { const b = durakBolgesi(id); return b ? sayfaNo(b) : 0; };
const DUNYA_W = 2000, DUNYA_H = 1200, OLCEK = DUNYA_W / 1000;

/**
 * Kaydırılabilir dünya: fare/parmakla sürükle, tekerlek ya da iki parmakla yakınlaştır.
 * Kaydırma React durumuna dokunmaz (dönüşüm doğrudan yazılır); sürükleme sonrası tıklama yutulur.
 */
function useKaydir(odak: { x: number; y: number }) {
  const pencere = useRef<HTMLDivElement>(null), katman = useRef<HTMLDivElement>(null);
  const d = useRef({ x: 0, y: 0, z: 1, zMin: 0.3 });
  const yaz = () => {
    const p = pencere.current, k = katman.current; if (!p || !k) return;
    const v = d.current, W = p.clientWidth, H = p.clientHeight;
    v.zMin = Math.max(W / DUNYA_W, H / DUNYA_H);
    v.z = Math.min(2, Math.max(v.zMin, v.z));
    v.x = Math.min(0, Math.max(W - DUNYA_W * v.z, v.x));
    v.y = Math.min(0, Math.max(H - DUNYA_H * v.z, v.y));
    k.style.transform = `translate3d(${v.x}px, ${v.y}px, 0) scale(${v.z})`;
  };
  const ortala = (x: number, y: number) => {
    const p = pencere.current; if (!p) return;
    const v = d.current; v.x = p.clientWidth / 2 - x * OLCEK * v.z; v.y = p.clientHeight / 2 - y * OLCEK * v.z; yaz();
  };
  useEffect(() => {
    const p = pencere.current; if (!p) return;
    d.current.z = Math.max(0.7, Math.max(p.clientWidth / DUNYA_W, p.clientHeight / DUNYA_H));
    ortala(odak.x, odak.y);
    const gozlem = new ResizeObserver(yaz); gozlem.observe(p);
    const isaret = new Map<number, { x: number; y: number }>();
    let surukle = 0, mesafe = 0;
    const yakinlas = (z: number, cx: number, cy: number) => {
      const v = d.current, r = p.getBoundingClientRect(), px = cx - r.left, py = cy - r.top;
      const yeni = Math.min(2, Math.max(v.zMin, z));
      v.x = px - (px - v.x) * (yeni / v.z); v.y = py - (py - v.y) * (yeni / v.z); v.z = yeni; yaz();
    };
    const asagi = (e: PointerEvent) => { isaret.set(e.pointerId, { x: e.clientX, y: e.clientY }); surukle = 0; if (isaret.size === 2) { const [a, b] = [...isaret.values()]; mesafe = Math.hypot(a.x - b.x, a.y - b.y); } };
    const hareket = (e: PointerEvent) => {
      const o = isaret.get(e.pointerId); if (!o) return;
      const dx = e.clientX - o.x, dy = e.clientY - o.y; o.x = e.clientX; o.y = e.clientY;
      if (isaret.size === 2) {
        const [a, b] = [...isaret.values()], m = Math.hypot(a.x - b.x, a.y - b.y);
        if (mesafe) yakinlas(d.current.z * (m / mesafe), (a.x + b.x) / 2, (a.y + b.y) / 2);
        mesafe = m; surukle += 10; return;
      }
      surukle += Math.abs(dx) + Math.abs(dy);
      if (surukle > 6) { if (!p.hasPointerCapture(e.pointerId)) p.setPointerCapture(e.pointerId); p.classList.add('is-surukle'); }
      d.current.x += dx; d.current.y += dy; yaz();
    };
    const yukari = (e: PointerEvent) => { isaret.delete(e.pointerId); if (!isaret.size) p.classList.remove('is-surukle'); mesafe = 0; };
    const tik = (e: MouseEvent) => { if (surukle > 6) { e.stopPropagation(); e.preventDefault(); } };
    const teker = (e: WheelEvent) => { e.preventDefault(); yakinlas(d.current.z * Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY); };
    p.addEventListener('pointerdown', asagi); p.addEventListener('pointermove', hareket);
    p.addEventListener('pointerup', yukari); p.addEventListener('pointercancel', yukari);
    p.addEventListener('click', tik, true); p.addEventListener('wheel', teker, { passive: false });
    return () => {
      gozlem.disconnect();
      p.removeEventListener('pointerdown', asagi); p.removeEventListener('pointermove', hareket);
      p.removeEventListener('pointerup', yukari); p.removeEventListener('pointercancel', yukari);
      p.removeEventListener('click', tik, true); p.removeEventListener('wheel', teker);
    };
    // açılışta bir kez bulunulan durağa ortalanır
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const yakinlik = (k: number) => { const p = pencere.current; if (!p) return; const r = p.getBoundingClientRect(), v = d.current, cx = r.width / 2, cy = r.height / 2, yeni = Math.min(2, Math.max(v.zMin, v.z * k)); v.x = cx - (cx - v.x) * (yeni / v.z); v.y = cy - (cy - v.y) * (yeni / v.z); v.z = yeni; yaz(); };
  return { pencere, katman, ortala, yakinlik };
}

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

  const [sayfa, setSayfa] = useState(() => durakSayfa(h.durak));
  const bolgeler = BOLGELER.filter((b) => sayfaNo(b) === sayfa);
  const duraklar = bolgeler.flatMap((b) => b.duraklar);
  const anaS = ANA.filter((d) => durakSayfa(d.id) === sayfa);
  const ana = yumusakYol(anaS);
  const acikSon = anaS.reduce((n, d, i) => (h.bitti.includes(d.id) || d.id === h.durak ? i : n), 0);
  const gidilen = yumusakYol(anaS.slice(0, acikSon + 1));
  const sec = DURAKLAR.find((d) => d.id === secili) || DURAKLAR[0];
  const burasi = DURAKLAR.find((d) => d.id === h.durak) || DURAKLAR[0];
  const secAcik = durakAcikMi(sec, il);
  const bolge = durakBolgesi(sec.id);
  const kay = useKaydir(burasi);
  // Sayfalı yükleme: görünen (seçili durağın) bölgesi ve komşuları arka planda yüklenir; oyun açılınca bölüm hazır olur
  useEffect(() => { if (bolge) bolgeYukle(bolge.id, true).catch(() => undefined); }, [bolge]);
  const sis = Math.max(0, 1 - h.parca / Math.max(1, PARCA_TOPLAM));
  // Paslı Pusula: sıradaki durak (bulunulan, bitmemiş) parlar
  const pusula = h.techizat.includes('pusula') && !h.bitti.includes(h.durak) ? h.durak : null;
  const dukkan = TECHIZAT_SIRASI.filter((t) => !h.techizat.includes(t) && dukkandaMi(t, h));
  const durakSec = (id: string) => { setSecili(id); setKart(true); };
  const sayfaSec = (n: number) => {
    setSayfa(n);
    const hedef = n === durakSayfa(h.durak) ? burasi : DURAKLAR.find((d) => durakSayfa(d.id) === n && d.tur !== 'yan');
    if (hedef) { setSecili(hedef.id); kay.ortala(hedef.x, hedef.y); }
  };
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
            <div className="ash-pencere" ref={kay.pencere}>
              <div className="ash-katman" ref={kay.katman} style={{ width: DUNYA_W, height: DUNYA_H }}>
                <svg viewBox="0 0 1000 600" width={DUNYA_W} height={DUNYA_H} className="ash-svg" role="img" aria-label="Dünya haritası">
                  <defs>
                    <pattern id="ash-dalga" width="40" height="20" patternUnits="userSpaceOnUse"><path d="M0,10 q10,-6 20,0 t20,0" className="ash-dalga" /></pattern>
                    <radialGradient id="ash-sis"><stop offset="0" className="ash-sis-ic" /><stop offset="1" className="ash-sis-dis" /></radialGradient>
                  </defs>
                  <rect width="1000" height="600" className="ash-deniz" />
                  <rect width="1000" height="600" fill="url(#ash-dalga)" />
                  {bolgeler.map((b) => <BolgeCiz key={b.id} b={b} />)}
                  {/* laboratuvar: harita parçaları sisi kaldırır */}
                  {sayfa === 0 && (
                    <>
                      <g className="ash-lab" transform="translate(905 70)">
                        <rect x="-26" y="-10" width="52" height="40" rx="4" /><rect x="10" y="-38" width="10" height="30" /><circle cx="15" cy="-46" r="7" className="ash-duman" />
                      </g>
                      <circle cx="880" cy="95" r="120" fill="url(#ash-sis)" opacity={sis} className="ash-sis" />
                    </>
                  )}
                  <path d={ana} className="ash-yol" />
                  <path d={gidilen} className="ash-yol is-gidilen" />
                  {duraklar.filter((d) => d.tur === 'yan').map((d) => {
                    const o = DURAKLAR.find((k) => k.id === d.onceki?.[0]);
                    return o ? <path key={d.id} d={`M${o.x},${o.y} Q${(o.x + d.x) / 2},${(o.y + d.y) / 2 - 30} ${d.x},${d.y}`} className="ash-yol is-yan" /> : null;
                  })}
                  {duraklar.map((d) => {
                    const acik = durakAcikMi(d, il), bitti = h.bitti.includes(d.id), burada = d.id === h.durak;
                    return (
                      <g key={d.id} transform={`translate(${d.x} ${d.y}) scale(.62)`} className={`ash-durak is-${d.tur}${acik ? '' : ' is-kilitli'}${bitti ? ' is-bitti' : ''}${burada ? ' is-burada' : ''}${secili === d.id ? ' is-secili' : ''}`}
                        role="button" tabIndex={0} aria-label={`${d.ad} (${TUR_AD[d.tur]}${acik ? '' : ', kilitli'}${bitti ? ', bitti' : ''})`}
                        onClick={() => durakSec(d.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); durakSec(d.id); } }}>
                        {burada && <circle r="24" className="ash-nabiz" />}
                        {pusula === d.id && <circle r="30" className="ash-pusula" />}
                        <circle r="17" className="ash-durak-zemin" />
                        {acik ? <DurakSimge d={d} /> : <path d="M-5,-1 v-4 a5,5 0 0 1 10,0 v4 M-7,-1 h14 v9 h-14 Z" className="ash-ic" />}
                        {bitti && <path d="M10,-16 l3,4 l6,-8" className="ash-tik" />}
                        {burada && <g className="ash-ikili" transform="translate(-10 -30)"><circle r="6" cx="0" className="is-kor" /><circle r="6" cx="14" className="is-damla" /></g>}
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
            {SAYFA_ADLARI.length > 1 && (
              <nav className="ash-diyarlar" role="tablist" aria-label="Harita sayfası">
                {SAYFA_ADLARI.map((p, i) => (
                  <button key={p.ad} type="button" role="tab" aria-selected={sayfa === i} className={sayfa === i ? 'is-secili' : ''} onClick={() => sayfaSec(i)} title={p.alt}>{p.ad}</button>
                ))}
              </nav>
            )}
            <button type="button" className="ash-siradaki" onClick={() => { setSayfa(durakSayfa(h.durak)); setSecili(h.durak); setKart(true); kay.ortala(burasi.x, burasi.y); }}>
              <small>{h.bitti.includes(h.durak) ? 'Buradasın' : 'Sıradaki'}</small> {durakBolgesi(h.durak)?.ad} · <b>{burasi.ad}</b>
            </button>
            <div className="ash-yakinlik" role="group" aria-label="Yakınlaştırma">
              <button type="button" onClick={() => kay.yakinlik(1.25)} aria-label="Yakınlaştır"><Plus size={18} aria-hidden="true" /></button>
              <button type="button" onClick={() => kay.yakinlik(0.8)} aria-label="Uzaklaştır"><Minus size={18} aria-hidden="true" /></button>
              <button type="button" onClick={() => { setSayfa(durakSayfa(h.durak)); setSecili(h.durak); setKart(true); kay.ortala(burasi.x, burasi.y); }} aria-label="Bulunduğun yere git"><LocateFixed size={18} aria-hidden="true" /></button>
            </div>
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
