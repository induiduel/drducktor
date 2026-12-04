import { useEffect, useRef, useState } from 'react';
import type { TahtaOzellik } from '../tipler';
import { cizgi, type KelimeAviD, type KelimeAviH, type Nokta } from '../motor/kelimeavi';
import '../../styles/bulmaca/kelimeavi.css';

/** Bulunan kelime tonları (jeton adı; şerit --a-<ton>, hap zemini --a-<ton>-yumusak + koyu yazı) */
const TONLAR = ['vurgu', 'ok', 'mor', 'uyari', 'hata', 'camgobegi'];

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

export default function Tahta({ d, oyna, bitti, ipucu, ipucuSira = 0 }: TahtaOzellik<KelimeAviD, KelimeAviH>) {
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
  const dene = (bas: Nokta, son: Nokta) => {
    if (bas[0] === son[0] && bas[1] === son[1]) return;
    const s = cizgi(bas, son)!.map(([r, c]) => d.izgara[r][c]).join('');
    const ters = [...s].reverse().join('');
    if (d.kelimeler.some((w) => !w.bulundu && (w.k === s || w.k === ters))) oyna({ t: 'sec', bas, son });
    else setSalla((x) => x + 1);
  };
  const birak = () => {
    if (!secim) return;
    const { bas, son } = secim;
    setSecim(null);
    dene(bas, son);
  };

  /* Klavye: ok tuşlarıyla gez, Enter/Boşluk ile başlat, ikinci basışta bitir; Esc vazgeçer */
  const [odak, setOdak] = useState<Nokta>([0, 0]);
  const [kBas, setKBas] = useState<Nokta | null>(null);
  const hucreRef = useRef<(HTMLDivElement | null)[]>([]);
  const klavyeOdak = useRef(false);
  useEffect(() => { if (klavyeOdak.current) hucreRef.current[odak[0] * n + odak[1]]?.focus(); }, [odak, n]);
  const tus = (e: React.KeyboardEvent) => {
    if (bitti) return;
    const ok: Record<string, Nokta> = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
    if (e.key in ok) {
      e.preventDefault(); klavyeOdak.current = true;
      const y: Nokta = [Math.max(0, Math.min(n - 1, odak[0] + ok[e.key][0])), Math.max(0, Math.min(n - 1, odak[1] + ok[e.key][1]))];
      setOdak(y);
      if (kBas) setSecim({ bas: kBas, son: kilitle(kBas, y[0], y[1], n) });
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!kBas) { setKBas(odak); setSecim({ bas: odak, son: odak }); return; }
      const son = kilitle(kBas, odak[0], odak[1], n);
      setKBas(null); setSecim(null); dene(kBas, son);
      return;
    }
    if (e.key === 'Escape' && kBas) { e.preventDefault(); setKBas(null); setSecim(null); }
  };

  const serit = (bas: Nokta, son: Nokta, renk: string, key: string, gecici = false) => (
    <line key={key} className={gecici ? 'bs-ka-serit bs-ka-gecici' : 'bs-ka-serit'} x1={bas[1] + 0.5} y1={bas[0] + 0.5} x2={son[1] + 0.5} y2={son[0] + 0.5} style={{ stroke: renk }} />
  );
  const secili = new Set((secim ? cizgi(secim.bas, secim.son) ?? [] : []).map(([r, c]) => r * n + c));
  const ipucuHucre = ipucu && !bitti ? ipucu.bas[0] * n + ipucu.bas[1] : -1;
  // Aynı ipucu tekrar istenince son harf (dolayısıyla yön) de gösterilir
  const ipucuSon = ipucu && !bitti && ipucuSira > 0 ? ipucu.son[0] * n + ipucu.son[1] : -1;
  const bulunan = d.kelimeler.filter((w) => w.bulundu).length;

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
        onKeyDown={tus}
        role="grid"
        aria-label={`${d.tema} kelime avı. Ok tuşlarıyla gez, Enter ile ilk harfi, yine Enter ile son harfi seç.`}
      >
        <svg className="bs-ka-svg" viewBox={`0 0 ${n} ${n}`} aria-hidden="true">
          {d.kelimeler.map((w, i) => (w.bulundu ? serit(w.bas, w.son, `var(--a-${TONLAR[i % TONLAR.length]})`, w.k) : null))}
          {secim && serit(secim.bas, secim.son, 'var(--a-vurgu)', 'gecici', true)}
        </svg>
        {d.izgara.flatMap((satir, r) => satir.map((h, c) => {
          const i = r * n + c, od = odak[0] === r && odak[1] === c;
          return (
            <div key={`${r}-${c}`} ref={(el) => { hucreRef.current[i] = el; }} role="gridcell" tabIndex={od ? 0 : -1}
              aria-selected={secili.has(i)} aria-label={`${h}, satır ${r + 1}, sütun ${c + 1}${kBas && kBas[0] === r && kBas[1] === c ? ', başlangıç' : ''}`}
              onFocus={() => { if (!od) setOdak([r, c]); }}
              className={`bs-ka-harf${secili.has(i) ? ' bs-ka-secili' : ''}${ipucuHucre === i || ipucuSon === i ? ' bs-ka-ipucu' : ''}`}>{h}</div>
          );
        }))}
      </div>
      <p className="bs-ka-durum" aria-live="polite">{bulunan} / {d.kelimeler.length} kelime bulundu</p>
      <ul className="bs-ka-liste" aria-label="Bulunacak kelimeler">
        {d.kelimeler.map((w, i) => (
          <li key={w.k} className={w.bulundu ? 'bs-ka-bulundu' : ''} data-ton={TONLAR[i % TONLAR.length]}
            style={w.bulundu ? { ['--renk' as string]: `var(--a-${TONLAR[i % TONLAR.length]})`, ['--renk-z' as string]: `var(--a-${TONLAR[i % TONLAR.length]}-yumusak)` } : undefined}>
            {w.k}{w.bulundu && <span className="bs-gizli"> (bulundu)</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
