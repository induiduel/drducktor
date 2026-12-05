/**
 * Ateş ve Su — haritanın kuş bakışı arazi katmanı. Her bölge bandı için tohumlu (bölge kimliğinden) ve
 * kodla üretilen ayrıntılı bir yeryüzü: zemin lekeleri, su (nehir / göl / akıntı), gölgeli ağaç kümeleri, kayalar,
 * otlar, çiçekler, kristaller ve canlılar (kuşlar, bulut gölgeleri, balıklar, ateşböcekleri).
 * Koordinatlar yol düzeniyle aynıdır: x enine (yol sütunu 0–400; dikeyde kenarlara taşar), y boyuna piksel.
 * Yol sütununun ortası (yaklaşık 90–310) boş bırakılır; oraya yalnız küçük otlar düşer.
 */
import { memo } from 'react';
import type { Bolge } from '../../../services/masa/motor/atesSuHarita';

type Nokta = (x: number, y: number) => { x: number; y: number };

/** bölge kimliğinden tohumlanan küçük rastgele üreteci (mulberry32) */
function tohumlu(ad: string) {
  let s = 0;
  for (const c of ad) s = (Math.imul(s ^ c.charCodeAt(0), 2654435761) + 7) | 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Kor Dağları bölgeleri ateşli araziye düşer; geri kalanlar temalarının arazisini alır */
const KOR = new Set(['duman', 'obsidyen', 'kukurt', 'demirci', 'korbahce', 'kanyon', 'lavakinti', 'buhar', 'mezarlik', 'kozbaba']);
type Arazi = 'orman' | 'kuru' | 'magara' | 'deniz' | 'lab' | 'kor';

const RENK: Record<Arazi, { leke: string[]; agac: string[]; kaya: string; su: string; ot: string; cicek: string[] }> = {
  orman: { leke: ['#2f5a33', '#1d3a21', '#3a6a3a'], agac: ['#2e6b34', '#3f8a3f', '#25562b'], kaya: '#6f7468', su: '#2d6f8f', ot: '#4f8f4a', cicek: ['#f3c969', '#ff9a8a', '#e8e3ff'] },
  kuru: { leke: ['#6b543a', '#4d3b27', '#7a6244'], agac: ['#6c7a3a', '#83904a', '#56602e'], kaya: '#8a6e50', su: '#3e6f7c', ot: '#9a8a4e', cicek: ['#f0a04b', '#e4d27a'] },
  magara: { leke: ['#3a3052', '#221b33', '#43395e'], agac: ['#4c5f7a', '#5b4e86', '#3a3a66'], kaya: '#4f4766', su: '#355d8a', ot: '#5d6a8a', cicek: ['#9be3ff', '#c9a6ff'] },
  deniz: { leke: ['#174a6b', '#0c2c44', '#1d5878'], agac: ['#2f7d5a', '#3b9a6b', '#22604a'], kaya: '#3b5566', su: '#2a86b0', ot: '#3b9a6b', cicek: ['#ff8f70', '#ffd36a', '#f58fd0'] },
  lab: { leke: ['#2b4034', '#1a2a21', '#33503f'], agac: ['#3e7a55', '#4e9466', '#2f5f43'], kaya: '#56645c', su: '#46b3a0', ot: '#5a9a72', cicek: ['#9effc7', '#f3c969'] },
  kor: { leke: ['#4a2620', '#2a1512', '#5a3024'], agac: ['#3a2a28', '#4b3530', '#2a1e1c'], kaya: '#3b3036', su: '#ff6a1f', ot: '#7a4a32', cicek: ['#ff7a3a', '#ffb347'] },
};

const ORTA_SOL = 85, ORTA_SAG = 315;

interface Ozellik { x: number; y: number; s: number; k: number }

function Agac({ p, s, renk, k }: { p: { x: number; y: number }; s: number; renk: string[]; k: number }) {
  const r = 9 * s;
  return (
    <g transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>
      <ellipse cx={r * 0.45} cy={r * 0.55} rx={r * 1.15} ry={r * 0.9} className="asa-golge" />
      <circle r={r} fill={renk[k % renk.length]} />
      <circle cx={-r * 0.35} cy={-r * 0.2} r={r * 0.62} fill={renk[(k + 1) % renk.length]} />
      <circle cx={r * 0.3} cy={r * 0.3} r={r * 0.55} fill={renk[(k + 2) % renk.length]} opacity=".85" />
      <circle cx={-r * 0.4} cy={-r * 0.45} r={r * 0.25} className="asa-parilti" />
    </g>
  );
}

function Kaya({ p, s, renk }: { p: { x: number; y: number }; s: number; renk: string }) {
  const r = 7 * s;
  return (
    <g transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>
      <ellipse cx={r * 0.4} cy={r * 0.5} rx={r * 1.1} ry={r * 0.7} className="asa-golge" />
      <path d={`M${-r},${r * 0.3} L${-r * 0.6},${-r * 0.6} L${r * 0.2},${-r * 0.9} L${r},${-r * 0.2} L${r * 0.7},${r * 0.6} Z`} fill={renk} />
      <path d={`M${-r * 0.6},${-r * 0.6} L${r * 0.2},${-r * 0.9} L${r * 0.1},${-r * 0.1} Z`} className="asa-parilti" />
    </g>
  );
}

function ArazBant({ b, ust, h, n, genis }: { b: Bolge; ust: number; h: number; n: Nokta; genis: boolean }) {
  const tur: Arazi = KOR.has(b.id) ? 'kor' : b.tema;
  const R = RENK[tur];
  const r = tohumlu(b.id);
  const sol = genis ? -620 : 0, sag = genis ? 1020 : 400;
  const alan = (sag - sol) * h;
  const yer = (merkezdenKac = true): { x: number; y: number } => {
    for (let i = 0; i < 8; i++) {
      const x = sol + r() * (sag - sol), y = ust + 10 + r() * (h - 20);
      if (!merkezdenKac || x < ORTA_SOL || x > ORTA_SAG) return { x, y };
    }
    return { x: r() < 0.5 ? sol + r() * (ORTA_SOL - sol) : ORTA_SAG + r() * (sag - ORTA_SAG), y: ust + r() * h };
  };
  const sayi = (yogunluk: number) => Math.round((alan / 100000) * yogunluk);

  // zemin lekeleri: geniş, yumuşak renk adaları (çimen, kum, taban taşı dokusu)
  const lekeler = Array.from({ length: sayi(9) }, (_, i) => ({ ...yer(false), s: 40 + r() * 90, k: i }));
  // su yolu: yolun bir yakasında kıvrılan nehir (deniz: akıntı şeridi, kor: lav ırmağı)
  // nehir bütün haritada aynı yakadan akar ve x'i genel y'ye bağlıdır: bant sınırlarında kopmadan sürer
  const suXi = (y: number) => (genis ? 520 : 365) + Math.sin(y / 95) * 30 + Math.sin(y / 41) * 9;
  const suNoktalar: string[] = [];
  for (let y = Math.floor((ust - 20) / 30) * 30; y <= ust + h + 30; y += 30) {
    const p = n(suXi(y), y);
    suNoktalar.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
  }
  const suYolu = `M${suNoktalar.join(' L')}`;
  // ağaç kümeleri (orman/kuru: ağaç, deniz: yosun, mağara: mantar, kor: yanık kütük)
  const kumeler: Ozellik[] = [];
  for (let i = 0; i < sayi(tur === 'orman' ? 7 : tur === 'deniz' || tur === 'lab' ? 4 : 3); i++) {
    const m = yer(); const adet = 3 + Math.floor(r() * 6);
    for (let j = 0; j < adet; j++) {
      const x = m.x + (r() - 0.5) * 70, y = m.y + (r() - 0.5) * 60;
      if ((x > ORTA_SOL && x < ORTA_SAG) || (tur !== 'lab' && Math.abs(x - suXi(y)) < 26)) continue;
      kumeler.push({ x, y, s: 0.8 + r() * 0.9, k: Math.floor(r() * 3) });
    }
  }
  kumeler.sort((a, c) => a.y - c.y);
  const kayalar = Array.from({ length: sayi(tur === 'magara' || tur === 'kor' ? 9 : 4) }, () => ({ ...yer(), s: 0.7 + r() * 1.4, k: 0 }));
  const otlar = Array.from({ length: sayi(26) }, () => ({ ...yer(r() < 0.7), s: 0.7 + r() * 0.8, k: Math.floor(r() * 3) }));
  const cicekler = Array.from({ length: sayi(tur === 'orman' || tur === 'deniz' ? 14 : 6) }, () => ({ ...yer(), s: 1, k: Math.floor(r() * 9) }));
  const canlilar = Array.from({ length: Math.max(2, sayi(2)) }, () => ({ ...yer(), s: 0.8 + r() * 0.5, k: Math.floor(r() * 4) }));
  const kristaller = tur === 'magara' || tur === 'lab' ? Array.from({ length: sayi(5) }, () => ({ ...yer(), s: 0.7 + r() * 0.9, k: 0 })) : [];

  return (
    <g className={`asa is-${tur}`}>
      {lekeler.map((l) => { const p = n(l.x, l.y); return <ellipse key={`l${l.k}`} cx={p.x} cy={p.y} rx={l.s * 1.4} ry={l.s} fill={R.leke[l.k % 3]} className="asa-leke" />; })}
      {tur !== 'lab' && <>
        <path d={suYolu} className="asa-su-kiyi" />
        <path d={suYolu} className="asa-su" stroke={R.su} />
        <path d={suYolu} className="asa-su-parilti" />
      </>}
      {tur === 'lab' && Array.from({ length: Math.ceil(h / 90) }, (_, i) => {
        const a = n(genis ? -600 : 10, ust + i * 90 + 30), c = n(genis ? 1000 : 390, ust + i * 90 + 30);
        return <line key={`b${i}`} x1={a.x} y1={a.y} x2={c.x} y2={c.y} className="asa-boru" />;
      })}
      {otlar.map((o, i) => { const p = n(o.x, o.y); return <path key={`o${i}`} d={`M${p.x - 3 * o.s},${p.y} l${2 * o.s},${-6 * o.s} M${p.x},${p.y} l0,${-8 * o.s} M${p.x + 3 * o.s},${p.y} l${-2 * o.s},${-6 * o.s}`} stroke={R.ot} className="asa-ot" />; })}
      {cicekler.map((c, i) => { const p = n(c.x, c.y); return <circle key={`c${i}`} cx={p.x} cy={p.y} r="2.2" fill={R.cicek[c.k % R.cicek.length]} className="asa-cicek" />; })}
      {kayalar.map((k, i) => <Kaya key={`k${i}`} p={n(k.x, k.y)} s={k.s} renk={R.kaya} />)}
      {kristaller.map((k, i) => { const p = n(k.x, k.y), s = 8 * k.s; return <path key={`r${i}`} d={`M${p.x},${p.y - s * 1.6} L${p.x + s * 0.6},${p.y} L${p.x},${p.y + s * 0.5} L${p.x - s * 0.6},${p.y} Z`} className="asa-kristal" style={{ animationDelay: `${(i % 7) * 0.6}s` }} />; })}
      {kumeler.map((a, i) => <Agac key={`a${i}`} p={n(a.x, a.y)} s={a.s} renk={R.agac} k={a.k} />)}
      {canlilar.map((c, i) => {
        const p = n(c.x, c.y), gec = { animationDelay: `${-(i * 3.7) % 14}s` };
        if (tur === 'deniz') return <g key={`v${i}`} className="asa-balik" style={gec}><path d={`M${p.x},${p.y} q8,-5 16,0 q-8,5 -16,0 Z M${p.x},${p.y} l-6,-4 v8 Z`} /></g>;
        if (tur === 'magara' || tur === 'kor') return <circle key={`v${i}`} cx={p.x} cy={p.y} r={2.4 * c.s} className="asa-bocek" style={gec} />;
        return <path key={`v${i}`} d={`M${p.x - 7},${p.y} q3.5,-4 7,0 q3.5,-4 7,0`} className="asa-kus" style={gec} />;
      })}
      {tur !== 'magara' && Array.from({ length: Math.max(1, Math.round(h / 500)) }, (_, i) => {
        const p = n(genis ? -300 + r() * 1000 : r() * 400, ust + r() * h);
        return <ellipse key={`u${i}`} cx={p.x} cy={p.y} rx={110} ry={60} className="asa-bulut" style={{ animationDelay: `${-r() * 40}s` }} />;
      })}
    </g>
  );
}

/**
 * Bir bölge bandının arazisi. `genis` (dikey kip): yol sütununun dışına, bandın kenarlarına kadar uzanan geniş tuval;
 * yatay kipte yol sütunu içinde kalır ve `n` koordinatları döndürür.
 */
export const Arazi = memo(ArazBant, (a, b) => a.b.id === b.b.id && a.ust === b.ust && a.h === b.h && a.genis === b.genis && a.n === b.n);
