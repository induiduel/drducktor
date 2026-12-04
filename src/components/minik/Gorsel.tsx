/**
 * Minik Dâhiler görsel çizici: soru sözleşmesindeki G öğelerini (minik/tipler.ts) SVG, fotoğraf ya da emoji olarak çizer.
 * Fotoğraf yoksa (ya da veri tasarrufu açıksa) emoji yedeği çizilir. Her öğenin ekran okuyucu adı `gorselAd` ile verilir.
 */
import React, { useState } from 'react';
import { RENK_AD, RENK_HEX, type G, type Renk, type Sekil } from '../../minik/tipler';
import { FOTO } from '../../minik/veri';
import { FOTO_VAR } from '../../minik/fotoListe';
import { saatYazi, tl } from '../../minik/uretec';

const TABAN = (import.meta.env?.BASE_URL || '/').replace(/\/?$/, '/');
const veriAz = () => { try { return !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData; } catch { return false; } };
const renk = (r: string) => (r === 'h' ? '#868e96' : RENK_HEX[r as Renk] || '#adb5bd');

const SEKIL_AD: Record<Sekil, string> = { daire: 'daire', kare: 'kare', ucgen: 'üçgen', yildiz: 'yıldız', kalp: 'kalp', altigen: 'altıgen', arti: 'artı', ok: 'ok' };
const YON_AD = { y: 'yukarı', a: 'aşağı', s: 'sola', g: 'sağa' } as const;
const YON_OK = { y: '⬆️', a: '⬇️', s: '⬅️', g: '➡️' } as const;

/** Ekran okuyucu ve sesli okuma için kısa ad */
export function gorselAd(g: G): string {
  switch (g.k) {
    case 'sekil': return `${g.n && g.n > 1 ? `${g.n} ` : ''}${g.b === 1 ? 'küçük ' : g.b === 3 ? 'büyük ' : ''}${RENK_AD[g.r]} ${SEKIL_AD[g.s]}${g.a ? `, ${g.a} derece dönmüş` : ''}`;
    case 'foto': return FOTO[g.ad]?.ad || g.ad;
    case 'emoji': return g.golge ? 'gölge' : g.e;
    case 'renk': return RENK_AD[g.r];
    case 'sayi': return String(g.n);
    case 'metin': return g.m;
    case 'saat': return `saat ${saatYazi(g.s, g.d)}`;
    case 'para': return `${g.l.length} para`;
    case 'piksel': return 'desen';
    case 'grup': return g.l.map(gorselAd).join(', ');
    case 'dizi': return `${g.l.length} resim`;
    case 'kup': return 'küp kulesi';
    case 'yazi': return `${g.m} yazısı`;
    case 'terazi': return 'terazi';
    case 'izgara': return 'tablo';
    case 'ipler': return 'karışık ipler';
    case 'yonizgara': return `oklar: ${g.ok.map((o) => YON_AD[o]).join(', ')}`;
    case 'soru': return 'soru işareti';
  }
}

/* ------------------------------------------------------------------ şekiller ------------------------------------------------------------------ */
function yol(s: Sekil, r: number): React.ReactElement {
  const p = (l: [number, number][]) => <polygon points={l.map(([x, y]) => `${50 + x * r},${50 + y * r}`).join(' ')} />;
  switch (s) {
    case 'daire': return <circle cx="50" cy="50" r={r} />;
    case 'kare': return <rect x={50 - r * 0.88} y={50 - r * 0.88} width={r * 1.76} height={r * 1.76} rx={r * 0.12} />;
    case 'ucgen': return p([[0, -1], [0.95, 0.75], [-0.95, 0.75]]);
    case 'yildiz': return p(Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, k = i % 2 ? 0.45 : 1; return [Math.cos(a) * k, Math.sin(a) * k] as [number, number]; }));
    case 'altigen': return p(Array.from({ length: 6 }, (_, i) => { const a = (i * Math.PI) / 3; return [Math.cos(a), Math.sin(a)] as [number, number]; }));
    case 'arti': return p([[-0.33, -1], [0.33, -1], [0.33, -0.33], [1, -0.33], [1, 0.33], [0.33, 0.33], [0.33, 1], [-0.33, 1], [-0.33, 0.33], [-1, 0.33], [-1, -0.33], [-0.33, -0.33]]);
    case 'ok': return p([[0, -1], [0.75, -0.15], [0.3, -0.15], [0.3, 1], [-0.3, 1], [-0.3, -0.15], [-0.75, -0.15]]);
    case 'kalp': return <path d={`M50 ${50 + r * 0.9} C ${50 - r * 1.3} ${50 - r * 0.1}, ${50 - r * 0.6} ${50 - r * 1.1}, 50 ${50 - r * 0.45} C ${50 + r * 0.6} ${50 - r * 1.1}, ${50 + r * 1.3} ${50 - r * 0.1}, 50 ${50 + r * 0.9} Z`} />;
  }
}
const YERLER: Record<number, [number, number][]> = {
  1: [[50, 50]], 2: [[30, 50], [70, 50]], 3: [[30, 32], [70, 32], [50, 70]], 4: [[30, 30], [70, 30], [30, 70], [70, 70]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]], 6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
  7: [[28, 22], [72, 22], [28, 50], [50, 50], [72, 50], [28, 78], [72, 78]], 8: [[28, 20], [72, 20], [28, 40], [72, 40], [28, 60], [72, 60], [28, 80], [72, 80]],
};
function SekilCiz({ g }: { g: Extract<G, { k: 'sekil' }> }) {
  const r = g.b === 1 ? 20 : g.b === 2 ? 30 : g.b === 3 ? 42 : 36;
  const n = g.n || 1;
  return (
    <svg viewBox="0 0 100 100" className="mn-svg" role="img" aria-label={gorselAd(g)}>
      <g fill={renk(g.r)} stroke="rgba(0,0,0,.25)" strokeWidth="2" strokeLinejoin="round">
        {n === 1 ? <g transform={`rotate(${g.a || 0} 50 50)`}>{yol(g.s, r)}</g>
          : (YERLER[n] || YERLER[8]).map(([x, y], i) => <g key={i} transform={`translate(${x - 50} ${y - 50}) translate(50 50) scale(0.36) translate(-50 -50) rotate(${g.a || 0} 50 50)`}>{yol(g.s, 40)}</g>)}
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ fotoğraf / emoji ------------------------------------------------------------------ */
export function Foto({ ad, kucuk }: { ad: string; kucuk?: boolean }) {
  const f = FOTO[ad];
  const [hata, setHata] = useState(false);
  if (FOTO_VAR.has(ad) && !veriAz() && !hata) return <img className={`mn-foto${kucuk ? ' is-kucuk' : ''}`} src={`${TABAN}minik/foto/${ad}.webp`} alt={f?.ad || ad} loading="lazy" decoding="async" draggable={false} onError={() => setHata(true)} />;
  return <span className={`mn-emoji${kucuk ? ' is-kucuk' : ''}`} role="img" aria-label={f?.ad || ad}>{f?.e || '❓'}</span>;
}

/* ------------------------------------------------------------------ piksel deseni ------------------------------------------------------------------ */
function PikselCiz({ g }: { g: Extract<G, { k: 'piksel' }> }) {
  const n = g.n, m = g.m || g.n, b = 100 / Math.max(n, m);
  return (
    <svg viewBox={`-2 -2 ${n * b + 4 + (g.cizgi ? 10 : 0)} ${m * b + 4}`} className="mn-svg" role="img" aria-label="desen">
      {g.h.map((v, i) => <rect key={i} x={(i % n) * b} y={Math.floor(i / n) * b} width={b} height={b} rx={b * 0.12} fill={v ? renk(v) : 'var(--mn-bos)'} stroke="var(--mn-cizgi)" strokeWidth="1.2" />)}
      {g.cizgi && <line x1={n * b + 5} x2={n * b + 5} y1="-2" y2={m * b + 2} stroke="#4dabf7" strokeWidth="3" strokeDasharray="5 4" />}
    </svg>
  );
}

/* ------------------------------------------------------------------ küp kulesi (izometrik) ------------------------------------------------------------------ */
function KupCiz({ h }: { h: number[][] }) {
  const W = 20;
  const l: { r: number; c: number; z: number }[] = [];
  h.forEach((sat, r) => sat.forEach((yuk, c) => { for (let z = 0; z < yuk; z++) l.push({ r, c, z }); }));
  l.sort((a, b) => a.r + a.c - (b.r + b.c) || a.z - b.z || a.c - b.c);
  const R = h.length, C = h[0].length, H = Math.max(1, ...h.flat());
  const minX = -R * W - 2, maxX = C * W + 2, minY = -H * W - 2, maxY = ((R + C) * W) / 2 + 2;
  return (
    <svg viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} className="mn-svg is-kup" role="img" aria-label="küp kulesi">
      {l.map(({ r, c, z }, i) => {
        const X = (c - r) * W, Y = ((c + r) * W) / 2 - z * W;
        const t = `${X},${Y} ${X + W},${Y + W / 2} ${X},${Y + W} ${X - W},${Y + W / 2}`;
        const sol = `${X - W},${Y + W / 2} ${X},${Y + W} ${X},${Y + 2 * W} ${X - W},${Y + 1.5 * W}`;
        const sag = `${X},${Y + W} ${X + W},${Y + W / 2} ${X + W},${Y + 1.5 * W} ${X},${Y + 2 * W}`;
        return <g key={i} stroke="#7a4a12" strokeWidth="1" strokeLinejoin="round"><polygon points={t} fill="#ffd8a8" /><polygon points={sol} fill="#ffa94d" /><polygon points={sag} fill="#e8590c" /></g>;
      })}
    </svg>
  );
}

/* ------------------------------------------------------------------ terazi ------------------------------------------------------------------ */
function KefeIc({ l }: { l: [string, number][] }) {
  return <span className="mn-kefe-ic">{l.flatMap(([ad, n]) => Array.from({ length: n }, (_, i) => <Foto key={`${ad}${i}`} ad={ad} kucuk />))}</span>;
}
function TeraziCiz({ g }: { g: Extract<G, { k: 'terazi' }> }) {
  return (
    <div className={`mn-terazi is-egim${g.egim}`} role="img" aria-label={g.egim === 0 ? 'terazi dengede' : g.egim < 0 ? 'terazinin sol tarafı ağır' : 'terazinin sağ tarafı ağır'}>
      <div className="mn-terazi-kol"><span className="mn-kefe"><KefeIc l={g.sol} /></span><span className="mn-kefe"><KefeIc l={g.sag} /></span></div>
      <span className="mn-terazi-ayak" aria-hidden="true" />
    </div>
  );
}

/* ------------------------------------------------------------------ ipler ------------------------------------------------------------------ */
const IP_RENK = ['#e03131', '#1c7ed6', '#2f9e44', '#f59f00', '#7048e8'];
function IplerCiz({ g }: { g: Extract<G, { k: 'ipler' }> }) {
  const n = g.bas.length, k = g.y[0].length;
  const ly = (i: number) => 26 + i * 44;
  const x0 = 46, x1 = 254, dx = (x1 - x0) / Math.max(1, k - 1);
  return (
    <svg viewBox={`0 0 300 ${ly(n - 1) + 26}`} className="mn-svg is-genis" role="img" aria-label="karışık ipler">
      {g.y.map((l, i) => {
        let d = `M ${x0 - 18} ${ly(l[0])} L ${x0} ${ly(l[0])}`;
        for (let j = 1; j < l.length; j++) { const xa = x0 + (j - 1) * dx, xb = x0 + j * dx; d += ` C ${xa + dx / 2} ${ly(l[j - 1])}, ${xb - dx / 2} ${ly(l[j])}, ${xb} ${ly(l[j])}`; }
        d += ` L ${x1 + 18} ${ly(l[l.length - 1])}`;
        return <path key={i} d={d} fill="none" stroke={g.renkli ? IP_RENK[i % 5] : '#868e96'} strokeWidth={i === g.q ? 5 : 4} strokeLinecap="round" opacity={g.renkli || i === g.q ? 1 : 0.85} />;
      })}
      {g.bas.map((e, i) => <g key={`b${i}`}>{i === g.q && <circle cx="16" cy={ly(i)} r="17" fill="#ffd43b" />}<text x="16" y={ly(i) + 9} fontSize="24" textAnchor="middle">{e}</text></g>)}
      {g.son.map((e, i) => <text key={`s${i}`} x="284" y={ly(i) + 9} fontSize="24" textAnchor="middle">{e}</text>)}
    </svg>
  );
}

/* ------------------------------------------------------------------ ok yolu ------------------------------------------------------------------ */
function YonCiz({ g }: { g: Extract<G, { k: 'yonizgara' }> }) {
  const hucre = (r: number, c: number) => {
    if (r === g.bas[0] && c === g.bas[1]) return '🤖';
    return g.nesne.find(([y, x]) => y === r && x === c)?.[2] || '';
  };
  return (
    <div className="mn-yon">
      <div className="mn-yon-izgara" style={{ gridTemplateColumns: `repeat(${g.n}, 1fr)` }} role="img" aria-label={`${g.n} çarpı ${g.n} ızgara, robot başta`}>
        {Array.from({ length: g.n * g.n }, (_, i) => <span key={i} className={i === g.bas[0] * g.n + g.bas[1] ? 'is-bas' : ''}>{hucre(Math.floor(i / g.n), i % g.n)}</span>)}
      </div>
      <div className="mn-yon-oklar" aria-label={gorselAd(g)}>{g.ok.map((o, i) => <span key={i}>{YON_OK[o]}</span>)}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ saat ------------------------------------------------------------------ */
function SaatCiz({ s, d }: { s: number; d: number }) {
  const ak = ((s % 12) + d / 60) * 30, yel = d * 6;
  return (
    <svg viewBox="0 0 100 100" className="mn-svg" role="img" aria-label={`saat ${saatYazi(s, d)}`}>
      <circle cx="50" cy="50" r="46" fill="#fff" stroke="#0ca678" strokeWidth="5" />
      {Array.from({ length: 12 }, (_, i) => { const a = ((i + 1) * Math.PI) / 6; return <text key={i} x={50 + Math.sin(a) * 34} y={54 - Math.cos(a) * 34} fontSize="10" fontWeight="800" textAnchor="middle" fill="#343a40">{i + 1}</text>; })}
      <line x1="50" y1="50" x2={50 + Math.sin((ak * Math.PI) / 180) * 22} y2={50 - Math.cos((ak * Math.PI) / 180) * 22} stroke="#212529" strokeWidth="5" strokeLinecap="round" />
      <line x1="50" y1="50" x2={50 + Math.sin((yel * Math.PI) / 180) * 34} y2={50 - Math.cos((yel * Math.PI) / 180) * 34} stroke="#e03131" strokeWidth="3" strokeLinecap="round" />
      <circle cx="50" cy="50" r="3.5" fill="#212529" />
    </svg>
  );
}

/* ------------------------------------------------------------------ para ------------------------------------------------------------------ */
function ParaCiz({ l }: { l: number[] }) {
  return (
    <span className="mn-para" role="img" aria-label={`paralar: ${l.map(tl).join(', ')}`}>
      {l.map((v, i) => v >= 500
        ? <span key={i} className={`mn-banknot is-${v}`}>{v / 100}<small>TL</small></span>
        : <span key={i} className={`mn-madeni is-${v}`}>{v === 100 ? <>1<small>TL</small></> : <>{v}<small>kr</small></>}</span>)}
    </span>
  );
}

/* ------------------------------------------------------------------ ana çizici ------------------------------------------------------------------ */
export default function Gorsel({ g, kucuk }: { g: G; kucuk?: boolean }): React.ReactElement {
  switch (g.k) {
    case 'sekil': return <SekilCiz g={g} />;
    case 'foto': return <Foto ad={g.ad} kucuk={kucuk} />;
    case 'emoji': return <span className={`mn-emoji${g.golge ? ' is-golge' : ''}${g.ayna ? ' is-ayna' : ''}${kucuk ? ' is-kucuk' : ''}`} role="img" aria-label={gorselAd(g)}>{g.e}</span>;
    case 'renk': return <span className="mn-boya" style={{ background: renk(g.r) }} role="img" aria-label={RENK_AD[g.r]} />;
    case 'sayi': return <span className="mn-sayi">{g.n}</span>;
    case 'metin': return <span className="mn-metin">{g.m}</span>;
    case 'soru': return <span className="mn-soru-isaret" role="img" aria-label="soru işareti">?</span>;
    case 'yazi': return <span className="mn-yazi" style={{ color: renk(g.r), background: g.z ? renk(g.z) : undefined }} lang="tr">{g.m}</span>;
    case 'piksel': return <PikselCiz g={g} />;
    case 'kup': return <KupCiz h={g.h} />;
    case 'terazi': return <TeraziCiz g={g} />;
    case 'ipler': return <IplerCiz g={g} />;
    case 'yonizgara': return <YonCiz g={g} />;
    case 'saat': return <SaatCiz s={g.s} d={g.d} />;
    case 'para': return <ParaCiz l={g.l} />;
    case 'dizi': return (
      <span className="mn-dizi" role="img" aria-label={gorselAd(g)}>
        {g.l.map(([e, x, y], i) => <span key={i} style={{ gridColumn: x + 1, gridRow: y + 1 }}>{e}</span>)}
      </span>
    );
    case 'izgara': return (
      <span className={`mn-izgara is-n${g.n}`} style={{ gridTemplateColumns: `repeat(${g.n}, 1fr)` }} role="img" aria-label="tablo">
        {g.h.map((x, i) => <span key={i} className="mn-izgara-hucre">{x ? <Gorsel g={x} kucuk /> : <span className="mn-soru-isaret">?</span>}</span>)}
      </span>
    );
    case 'grup': return (
      <span className={`mn-grup${g.ayrac ? ` is-${g.ayrac}` : ''}`}>
        {g.l.map((x, i) => <React.Fragment key={i}>{i > 0 && g.ayrac === 'kopru' && <span className="mn-ayrac" aria-hidden="true">→</span>}<span className="mn-grup-oge"><Gorsel g={x} kucuk /></span></React.Fragment>)}
      </span>
    );
  }
}
