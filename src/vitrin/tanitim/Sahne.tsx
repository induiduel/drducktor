/**
 * Tanıtım görselleri: veriden çizilen küçük SVG sahneler (kart, taş, tahta, oyuncular, soru, harf, puan, zar…).
 * Sade dil: krem kâğıt zemin, ince çizgi, tek vurgu rengi (oyunun rengi). Her sahne 240×120 kutuya çizilir ve genişliğe sığar.
 */
import React from 'react';

/** Tahta hücresi: a/b oyuncu taşı, x/o işaret, d dolu (vurgu), s soluk; başka yazı olduğu gibi */
type Hucre = string;
export type G =
  | { t: 'kart'; k: string[]; v?: number[]; alt?: string }
  | { t: 'uno'; k: [string, string][]; v?: number[]; alt?: string }
  | { t: 'tas'; k: [number, number][]; v?: number[]; alt?: string; ara?: number[] }
  | { t: 'izgara'; s: number; c?: number; h?: Record<string, Hucre>; yol?: [number, number][]; alt?: string; nokta?: boolean }
  | { t: 'kisiler'; n: number; aktif?: number[]; etiket?: string[]; orta?: string; alt?: string }
  | { t: 'soru'; s: string; sik: string[]; d?: number; alt?: string }
  | { t: 'harf'; h: string; v?: number[]; alt?: string; ust?: string }
  | { t: 'puan'; p: [string, number][]; alt?: string }
  | { t: 'zar'; z: number[]; alt?: string }
  | { t: 'balon'; k: [string, string][]; alt?: string }
  | { t: 'dogru'; min: string; max: string; hedef: number; isaret: [string, number][]; alt?: string }
  | { t: 'akis'; k: string[]; alt?: string }
  | { t: 'sure'; s: string; alt?: string }
  | { t: 'kuyu'; k: number[]; v?: number[]; alt?: string };

const MUREKKEP = '#1d2b2a', SOLUK = '#8a8270', KAGIT = '#fffdf8', KREM = '#f7f3ea', CIZGI = 'rgba(29,43,42,.16)';
const TAS_RENK = ['#d62839', '#1d4ed8', '#1d1d1f', '#b9860b'];
const UNO_RENK: Record<string, string> = { k: '#d8323c', m: '#1f6feb', y: '#2a9d4b', s: '#e8b021', j: '#1d1d1f' };

const Yazi = ({ x, y, c, b = 11, k = MUREKKEP, w = 600, a = 'middle' }: { x: number; y: number; c: React.ReactNode; b?: number; k?: string; w?: number; a?: 'middle' | 'start' | 'end' }) => (
  <text x={x} y={y} fontSize={b} fill={k} fontWeight={w} textAnchor={a} fontFamily="system-ui, sans-serif">{c}</text>
);
const Alt = ({ s }: { s?: string }) => (s ? <Yazi x={120} y={114} c={s} b={9.5} k={SOLUK} w={500} /> : null);

/** n öğeyi genişliğe ortalı dizer */
const dizi = (n: number, w: number, bosluk: number, en = 228) => {
  const toplam = n * w + (n - 1) * bosluk, s = Math.max(0, (240 - Math.min(toplam, en)) / 2), olcek = Math.min(1, en / toplam);
  return Array.from({ length: n }, (_, i) => s + i * (w + bosluk) * olcek);
};

function Ic({ g, r }: { g: G; r: string }) {
  switch (g.t) {
    case 'kart': {
      const xs = dizi(g.k.length, 38, 8);
      return <>{g.k.map((k, i) => {
        const kirmizi = /[♥♦]/.test(k), on = g.v?.includes(i);
        return (
          <g key={i} transform={`translate(${xs[i]} ${on ? 14 : 22})`}>
            <rect width={38} height={56} rx={6} fill={KAGIT} stroke={on ? r : CIZGI} strokeWidth={on ? 2 : 1} />
            <Yazi x={19} y={34} c={k} b={k.length > 3 ? 10 : 15} k={kirmizi ? '#c0392b' : MUREKKEP} w={800} />
          </g>
        );
      })}<Alt s={g.alt} /></>;
    }
    case 'uno': {
      const xs = dizi(g.k.length, 36, 8);
      return <>{g.k.map(([renk, s], i) => {
        const on = g.v?.includes(i);
        return (
          <g key={i} transform={`translate(${xs[i]} ${on ? 14 : 22})`}>
            <rect width={36} height={54} rx={6} fill={UNO_RENK[renk] || renk} stroke={on ? MUREKKEP : 'none'} strokeWidth={2} />
            <ellipse cx={18} cy={27} rx={13} ry={19} fill="rgba(255,255,255,.92)" transform="rotate(-20 18 27)" />
            <Yazi x={18} y={32} c={s} b={s.length > 2 ? 9 : 14} k={UNO_RENK[renk] || MUREKKEP} w={900} />
          </g>
        );
      })}<Alt s={g.alt} /></>;
    }
    case 'tas': {
      const n = g.k.length, w = 24, xs = Array.from({ length: n }, (_, i) => i * (w + 4) + (g.ara || []).filter((a) => a <= i).length * 10);
      const top = xs[n - 1] + w, ol = Math.min(1, 224 / top), sx = (240 - top * ol) / 2;
      return <g><g transform={`translate(${sx} 20) scale(${ol})`}>{g.k.map(([s, rk], i) => {
        const on = g.v?.includes(i);
        return (
          <g key={i} transform={`translate(${xs[i]} ${on ? -6 : 0})`}>
            <rect width={w} height={36} rx={4} fill={KAGIT} stroke={on ? r : CIZGI} strokeWidth={on ? 2 : 1} />
            {s === 0 ? <Yazi x={12} y={24} c="★" b={14} k={r} /> : <Yazi x={12} y={23} c={s} b={14} k={TAS_RENK[rk]} w={800} />}
            <circle cx={12} cy={30} r={2} fill={TAS_RENK[rk]} />
          </g>
        );
      })}</g><Alt s={g.alt} /></g>;
    }
    case 'izgara': {
      const c = g.c || g.s, hc = Math.min(90 / g.s, 200 / c), w = hc * c, h = hc * g.s, x0 = (240 - w) / 2, y0 = (102 - h) / 2;
      const merk = (rr: number, cc: number) => [x0 + cc * hc + hc / 2, y0 + rr * hc + hc / 2];
      return <>
        <rect x={x0} y={y0} width={w} height={h} fill={g.nokta ? '#e9d3a8' : KAGIT} stroke={CIZGI} />
        {Array.from({ length: c + 1 }, (_, i) => <line key={'v' + i} x1={x0 + i * hc} y1={y0} x2={x0 + i * hc} y2={y0 + h} stroke={CIZGI} />)}
        {Array.from({ length: g.s + 1 }, (_, i) => <line key={'h' + i} x1={x0} y1={y0 + i * hc} x2={x0 + w} y2={y0 + i * hc} stroke={CIZGI} />)}
        {g.yol && <polyline points={g.yol.map(([a, b]) => merk(a, b).join(',')).join(' ')} fill="none" stroke={r} strokeWidth={Math.max(2, hc / 5)} strokeLinecap="round" strokeLinejoin="round" opacity={0.75} />}
        {Object.entries(g.h || {}).map(([kk, v]) => {
          const [rr, cc] = kk.split(',').map(Number), [cx, cy] = merk(rr, cc), rad = hc * 0.36;
          if (v === 'a') return <circle key={kk} cx={cx} cy={cy} r={rad} fill={MUREKKEP} />;
          if (v === 'b') return <circle key={kk} cx={cx} cy={cy} r={rad} fill={KAGIT} stroke={MUREKKEP} strokeWidth={1.4} />;
          if (v === 'r') return <circle key={kk} cx={cx} cy={cy} r={rad} fill={r} />;
          if (v === 'd') return <rect key={kk} x={cx - hc / 2 + 1} y={cy - hc / 2 + 1} width={hc - 2} height={hc - 2} fill={r} opacity={0.85} />;
          if (v === 's') return <rect key={kk} x={cx - hc / 2 + 1} y={cy - hc / 2 + 1} width={hc - 2} height={hc - 2} fill={r} opacity={0.22} />;
          if (v === 'x') return <g key={kk} stroke={r} strokeWidth={2.4} strokeLinecap="round"><line x1={cx - rad * 0.7} y1={cy - rad * 0.7} x2={cx + rad * 0.7} y2={cy + rad * 0.7} /><line x1={cx + rad * 0.7} y1={cy - rad * 0.7} x2={cx - rad * 0.7} y2={cy + rad * 0.7} /></g>;
          if (v === 'o') return <circle key={kk} cx={cx} cy={cy} r={rad * 0.75} fill="none" stroke={MUREKKEP} strokeWidth={2.4} />;
          return <Yazi key={kk} x={cx} y={cy + hc * 0.18} c={v} b={Math.min(14, hc * 0.55)} w={800} />;
        })}
        <Alt s={g.alt} />
      </>;
    }
    case 'kisiler': {
      const R = 36, cx = 120, cy = 52;
      return <>
        <circle cx={cx} cy={cy} r={R - 12} fill={KREM} stroke={CIZGI} />
        {g.orta && <Yazi x={cx} y={cy + 4} c={g.orta} b={g.orta.length > 4 ? 9 : 14} />}
        {Array.from({ length: g.n }, (_, i) => {
          const a = -Math.PI / 2 + (i * 2 * Math.PI) / g.n, x = cx + Math.cos(a) * (R + 8), y = cy + Math.sin(a) * (R + 4), on = g.aktif?.includes(i);
          return (
            <g key={i}>
              <circle cx={x} cy={y} r={10} fill={on ? r : KAGIT} stroke={on ? r : CIZGI} strokeWidth={1.4} />
              <circle cx={x} cy={y - 2.5} r={3.2} fill={on ? KAGIT : SOLUK} /><path d={`M${x - 5.5} ${y + 6} q5.5 -7 11 0`} fill={on ? KAGIT : SOLUK} />
              {g.etiket?.[i] && <Yazi x={x + (Math.cos(a) >= 0 ? 15 : -15)} y={y + 4} c={g.etiket[i]} b={9.5} a={Math.cos(a) >= 0 ? 'start' : 'end'} k={on ? MUREKKEP : SOLUK} />}
            </g>
          );
        })}
        <Alt s={g.alt} />
      </>;
    }
    case 'soru': {
      const n = g.sik.length, w = Math.min(100, (220 - (n - 1) * 6) / n), xs = dizi(n, w, 6);
      return <>
        <rect x={12} y={8} width={216} height={34} rx={8} fill={KREM} stroke={CIZGI} />
        <Yazi x={120} y={29} c={g.s} b={g.s.length > 34 ? 9.5 : 11} />
        {g.sik.map((s, i) => {
          const on = g.d === i;
          return <g key={i}><rect x={xs[i]} y={52} width={w} height={30} rx={8} fill={on ? r : KAGIT} stroke={on ? r : CIZGI} />
            <Yazi x={xs[i] + w / 2} y={71} c={s} b={s.length > 12 ? 9 : 10.5} k={on ? '#fff' : MUREKKEP} /></g>;
        })}
        <Alt s={g.alt} />
      </>;
    }
    case 'harf': {
      const hs = [...g.h], xs = dizi(hs.length, 24, 4);
      return <>
        {g.ust && <Yazi x={120} y={22} c={g.ust} b={10.5} k={SOLUK} w={500} />}
        {hs.map((h, i) => {
          const on = g.v?.includes(i);
          return h === ' ' ? null : <g key={i}><rect x={xs[i]} y={36} width={24} height={28} rx={5} fill={on ? r : KAGIT} stroke={on ? r : CIZGI} />
            <Yazi x={xs[i] + 12} y={55} c={h} b={14} k={on ? '#fff' : MUREKKEP} w={800} /></g>;
        })}
        <Alt s={g.alt} />
      </>;
    }
    case 'puan': {
      const enb = Math.max(...g.p.map((p) => Math.abs(p[1])), 1), n = g.p.length, h = Math.min(18, 88 / n - 4);
      return <>{g.p.map(([ad, p], i) => {
        const y = 8 + i * (h + 5), w = (Math.abs(p) / enb) * 120;
        return <g key={i}>
          <Yazi x={68} y={y + h * 0.72} c={ad} b={10} a="end" />
          <rect x={74} y={y} width={Math.max(2, w)} height={h} rx={4} fill={p < 0 ? '#c0392b' : r} opacity={i === 0 ? 1 : 0.55} />
          <Yazi x={78 + w} y={y + h * 0.72} c={p > 0 ? `+${p}` : p} b={10} a="start" k={SOLUK} />
        </g>;
      })}<Alt s={g.alt} /></>;
    }
    case 'zar': {
      const xs = dizi(g.z.length, 44, 14);
      const N: Record<number, [number, number][]> = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [0, 1], [0, 2], [2, 0], [2, 1], [2, 2]] };
      return <>{g.z.map((z, i) => <g key={i} transform={`translate(${xs[i]} 26)`}>
        <rect width={44} height={44} rx={9} fill={KAGIT} stroke={MUREKKEP} strokeWidth={1.4} />
        {(N[z] || []).map(([a, b], j) => <circle key={j} cx={10 + a * 12} cy={10 + b * 12} r={3.6} fill={z === 1 ? r : MUREKKEP} />)}
      </g>)}<Alt s={g.alt} /></>;
    }
    case 'balon': {
      return <>{g.k.slice(0, 3).map(([kim, s], i) => {
        const sag = i % 2 === 1, y = 6 + i * 32, fs = s.length > 30 ? 8.5 : 10, w = Math.min(168, 18 + s.length * fs * 0.53), x = sag ? 204 - w : 36, ax = sag ? 218 : 22;
        return <g key={i}>
          <circle cx={ax} cy={y + 13} r={9} fill={i === 0 ? r : KAGIT} stroke={CIZGI} />
          <Yazi x={ax} y={y + 16.5} c={kim.slice(0, 1)} b={9} k={i === 0 ? '#fff' : MUREKKEP} />
          <rect x={x} y={y} width={w} height={26} rx={10} fill={i === 0 ? '#efe7d6' : KAGIT} stroke={CIZGI} />
          <Yazi x={x + w / 2} y={y + 16.5} c={s} b={fs} w={500} />
        </g>;
      })}<Alt s={g.alt} /></>;
    }
    case 'dogru': {
      const x = (o: number) => 24 + o * 192;
      return <>
        <line x1={24} y1={54} x2={216} y2={54} stroke={MUREKKEP} strokeWidth={2} strokeLinecap="round" />
        <Yazi x={24} y={76} c={g.min} b={9.5} k={SOLUK} a="start" /><Yazi x={216} y={76} c={g.max} b={9.5} k={SOLUK} a="end" />
        <path d={`M${x(g.hedef)} 54 l-7 -14 h14 z`} fill={r} /><Yazi x={x(g.hedef)} y={34} c="hedef" b={9} k={r} />
        {g.isaret.map(([ad, o], i) => <g key={i}><circle cx={x(o)} cy={54} r={5} fill={KAGIT} stroke={MUREKKEP} strokeWidth={1.4} /><Yazi x={x(o)} y={92 - (i % 2) * 0} c={ad} b={9} /></g>)}
        <Alt s={g.alt} />
      </>;
    }
    case 'akis': {
      const n = g.k.length, w = Math.min(64, (224 - (n - 1) * 14) / n), xs = dizi(n, w, 14);
      return <>{g.k.map((s, i) => <g key={i}>
        <rect x={xs[i]} y={34} width={w} height={34} rx={9} fill={i === n - 1 ? r : KAGIT} stroke={i === n - 1 ? r : CIZGI} />
        <Yazi x={xs[i] + w / 2} y={55} c={s} b={s.length > 8 ? 8.5 : 10} k={i === n - 1 ? '#fff' : MUREKKEP} />
        {i < n - 1 && <path d={`M${xs[i] + w + 3} 51 h8 m-3 -3 l3 3 l-3 3`} fill="none" stroke={SOLUK} strokeWidth={1.4} />}
      </g>)}<Alt s={g.alt} /></>;
    }
    case 'sure': {
      return <>
        <circle cx={120} cy={50} r={32} fill={KAGIT} stroke={CIZGI} strokeWidth={6} />
        <path d="M120 18 A32 32 0 1 1 92 66" fill="none" stroke={r} strokeWidth={6} strokeLinecap="round" />
        <Yazi x={120} y={55} c={g.s} b={13} w={800} />
        <Alt s={g.alt} />
      </>;
    }
    case 'kuyu': {
      const yari = g.k.length / 2;
      return <>
        <rect x={10} y={14} width={220} height={78} rx={30} fill="#e9d3a8" stroke={CIZGI} />
        {g.k.map((n, i) => {
          const ust = i >= yari, sira = ust ? g.k.length - 1 - i : i, x = 44 + sira * (152 / Math.max(1, yari - 1)), y = ust ? 36 : 70, on = g.v?.includes(i);
          return <g key={i}><circle cx={x} cy={y} r={13} fill={on ? r : KREM} stroke={CIZGI} /><Yazi x={x} y={y + 4} c={n} b={11} k={on ? '#fff' : MUREKKEP} w={800} /></g>;
        })}
        <Alt s={g.alt} />
      </>;
    }
  }
}

export default function Sahne({ g, renk, etiket }: { g: G; renk: string; etiket?: string }) {
  return (
    <svg className="tn-sahne" viewBox="0 0 240 120" role="img" aria-label={etiket || g.alt || 'örnek'}>
      <rect x={0.5} y={0.5} width={239} height={119} rx={12} fill={KREM} stroke={CIZGI} />
      <Ic g={g} r={renk} />
    </svg>
  );
}
