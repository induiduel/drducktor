import { useRef, useState } from 'react';
import type { TahtaOzellik } from '../tipler';
import { cizgi, type KelimeAviD, type KelimeAviH, type Nokta } from '../motor/kelimeavi';
import '../../styles/bulmaca/kelimeavi.css';

const RENKLER = ['#ff8a5c', '#4f9dff', '#3cc48a', '#b57bff', '#ffc23d', '#ff6b9a', '#2cc4c4', '#8fbf3a', '#f2994a', '#7a8cff', '#e56bd6', '#4dbb6b'];

/** 8 yöne kilitlenen seçim sonu */
function kilitle(bas: Nokta, r: number, c: number, n: number): Nokta {
  const dr = r - bas[0], dc = c - bas[1];
  if (!dr && !dc) return bas;
  const aci = Math.round(Math.atan2(dr, dc) / (Math.PI / 4));
  const yr = Math.round(Math.sin((aci * Math.PI) / 4)), yc = Math.round(Math.cos((aci * Math.PI) / 4));
  let u = Math.max(Math.abs(dr), Math.abs(dc));
  while (u > 0) { const rr = bas[0] + yr * u, cc = bas[1] + yc * u; if (rr >= 0 && rr < n && cc >= 0 && cc < n) break; u--; }
  return [bas[0] + yr * u, bas[1] + yc * u];
}

export default function Tahta({ d, oyna, bitti, ipucu }: TahtaOzellik<KelimeAviD, KelimeAviH>) {
  const ref = useRef<HTMLDivElement>(null);
  const [secim, setSecim] = useState<{ bas: Nokta; son: Nokta } | null>(null);
  const [salla, setSalla] = useState(0);
  const n = d.n;

  const hucre = (e: React.PointerEvent): Nokta | null => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return null;
    const c = Math.floor(((e.clientX - r.left) / r.width) * n), s = Math.floor(((e.clientY - r.top) / r.height) * n);
    return [Math.max(0, Math.min(n - 1, s)), Math.max(0, Math.min(n - 1, c))];
  };
  const asagi = (e: React.PointerEvent<HTMLDivElement>) => {
    if (bitti) return;
    const h = hucre(e); if (!h) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setSecim({ bas: h, son: h });
  };
  const hareket = (e: React.PointerEvent) => {
    if (!secim) return;
    const h = hucre(e); if (!h) return;
    const son = kilitle(secim.bas, h[0], h[1], n);
    if (son[0] !== secim.son[0] || son[1] !== secim.son[1]) setSecim({ ...secim, son });
  };
  const birak = () => {
    if (!secim) return;
    const { bas, son } = secim;
    setSecim(null);
    if (bas[0] === son[0] && bas[1] === son[1]) return;
    const s = cizgi(bas, son)!.map(([r, c]) => d.izgara[r][c]).join('');
    const ters = [...s].reverse().join('');
    if (d.kelimeler.some((w) => !w.bulundu && (w.k === s || w.k === ters))) oyna({ t: 'sec', bas, son });
    else setSalla((x) => x + 1);
  };

  const serit = (bas: Nokta, son: Nokta, renk: string, key: string, gecici = false) => (
    <line key={key} className={gecici ? 'bs-ka-serit bs-ka-gecici' : 'bs-ka-serit'} x1={bas[1] + 0.5} y1={bas[0] + 0.5} x2={son[1] + 0.5} y2={son[0] + 0.5} stroke={renk} />
  );
  const secili = new Set((secim ? cizgi(secim.bas, secim.son) ?? [] : []).map(([r, c]) => r * n + c));
  const ipucuHucre = ipucu && !bitti ? ipucu.bas[0] * n + ipucu.bas[1] : -1;

  return (
    <div className={`bs-ka${bitti ? ' bs-ka-bitti' : ''}`} style={{ ['--n' as string]: n }}>
      <div className="bs-ka-tema">{d.tema}</div>
      <div
        ref={ref}
        key={salla}
        className={`bs-ka-izgara${salla ? ' bs-ka-salla' : ''}`}
        onPointerDown={asagi}
        onPointerMove={hareket}
        onPointerUp={birak}
        onPointerCancel={() => setSecim(null)}
        role="grid"
        aria-label={`${d.tema} kelime avı`}
      >
        <svg className="bs-ka-svg" viewBox={`0 0 ${n} ${n}`} aria-hidden="true">
          {d.kelimeler.map((w, i) => (w.bulundu ? serit(w.bas, w.son, RENKLER[i % RENKLER.length], w.k) : null))}
          {secim && serit(secim.bas, secim.son, 'var(--bl-ana)', 'gecici', true)}
        </svg>
        {d.izgara.flatMap((satir, r) => satir.map((h, c) => (
          <div key={`${r}-${c}`} className={`bs-ka-harf${secili.has(r * n + c) ? ' bs-ka-secili' : ''}${ipucuHucre === r * n + c ? ' bs-ka-ipucu' : ''}`}>{h}</div>
        )))}
      </div>
      <ul className="bs-ka-liste" aria-label="Bulunacak kelimeler">
        {d.kelimeler.map((w, i) => (
          <li key={w.k} className={w.bulundu ? 'bs-ka-bulundu' : ''} style={w.bulundu ? { ['--renk' as string]: RENKLER[i % RENKLER.length] } : undefined}>{w.k}</li>
        ))}
      </ul>
    </div>
  );
}
