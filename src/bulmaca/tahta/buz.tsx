import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as PE, type ReactNode } from 'react';
import type { TahtaOzellik } from '../tipler';
import type { BuzD, BuzH, Yon } from '../motor/buz';
import '../../styles/bulmaca/buz.css';

const RENK = ['#ef476f', '#118ab2', '#f4a261', '#06d6a0', '#9b5de5'];
const RENK_AD = ['kırmızı', 'mavi', 'turuncu', 'yeşil', 'mor'];
const OK: Record<Yon, string> = { y: '↑', a: '↓', s: '←', g: '→' };
const YON_AD: Record<Yon, string> = { y: 'Yukarı', a: 'Aşağı', s: 'Sola', g: 'Sağa' };

export default function Tahta({ d, oyna, bitti, ipucu }: TahtaOzellik<BuzD, BuzH>) {
  const n = d.n;
  const [secili, setSecili] = useState(0);
  const basla = useRef<{ x: number; y: number; k: number } | null>(null);
  const blok = Math.min(secili, d.bloklar.length - 1);
  const it = (yon: Yon, k = blok) => { if (!bitti) oyna({ t: 'it', blok: k, yon }); };

  useEffect(() => {
    if (bitti) return;
    const f = (e: KeyboardEvent) => {
      const yon = ({ ArrowUp: 'y', ArrowDown: 'a', ArrowLeft: 's', ArrowRight: 'g' } as Record<string, Yon>)[e.key];
      if (yon) { e.preventDefault(); oyna({ t: 'it', blok, yon }); return; }
      if (e.key === 'Tab' && d.bloklar.length > 1 && document.activeElement === document.body) { e.preventDefault(); setSecili((blok + 1) % d.bloklar.length); }
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [blok, bitti, oyna, d.bloklar.length]);

  const asagi = (e: PE, k: number) => {
    if (bitti) return;
    setSecili(k);
    basla.current = { x: e.clientX, y: e.clientY, k };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const yukari = (e: PE) => {
    const b = basla.current;
    basla.current = null;
    if (!b) return;
    const dx = e.clientX - b.x, dy = e.clientY - b.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
    it(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'g' : 's') : dy > 0 ? 'a' : 'y', b.k);
  };

  const hucreler = d.duvar.map((duvar, i) => {
    let s = 'bs-buz-hucre';
    let ic: ReactNode = null;
    const stil: CSSProperties = {};
    if (duvar) s += ' bs-buz-duvar';
    else if (d.kilit[i] >= 0) {
      s += d.acik[d.kilit[i]] ? ' bs-buz-kilit bs-buz-acik' : ' bs-buz-kilit';
      stil.color = RENK[d.kilit[i]];
      ic = <span aria-hidden="true">{d.acik[d.kilit[i]] ? '🔓' : '🔒'}</span>;
    } else if (d.hedef[i] >= 0) {
      s += ' bs-buz-hedef';
      stil.color = RENK[d.hedef[i]];
    } else if (d.boya[i] >= 0) {
      s += ' bs-buz-boya';
      stil.color = RENK[d.boya[i]];
      ic = <span aria-hidden="true">🎨</span>;
    } else if (d.ok[i]) {
      s += ' bs-buz-ok';
      ic = <span aria-hidden="true">{OK[d.ok[i] as Yon]}</span>;
    }
    return <div key={i} className={s} style={stil}>{ic}</div>;
  });

  return (
    <div className={`bs-buz${bitti ? ' bs-buz-bitti' : ''}`} style={{ ['--n' as string]: n }}>
      <div className="bs-buz-tahta" onPointerUp={yukari} onPointerCancel={() => { basla.current = null; }}>
        {hucreler}
        {d.bloklar.map((b, k) => {
          const r = Math.floor(b.i / n), c = b.i % n;
          const yerinde = d.hedef[b.i] === b.r;
          return (
            <button
              key={k}
              type="button"
              className={`bs-buz-blok${k === blok && !bitti ? ' bs-buz-secili' : ''}${yerinde ? ' bs-buz-yerinde' : ''}${ipucu?.blok === k ? ' bs-buz-ipucu' : ''}`}
              style={{ transform: `translate(${c * 100}%, ${r * 100}%)`, ['--renk' as string]: RENK[b.r] }}
              disabled={bitti}
              aria-label={`${RENK_AD[b.r]} blok${k === blok ? ', seçili' : ''}`}
              onPointerDown={(e) => asagi(e, k)}
              onClick={() => setSecili(k)}
            >
              <span />
            </button>
          );
        })}
      </div>
      <div className="bs-buz-oklar" role="group" aria-label="Seçili bloğu it">
        {(['y', 's', 'g', 'a'] as Yon[]).map((y) => (
          <button
            key={y}
            type="button"
            className={`bs-buz-okd bs-buz-okd-${y}${ipucu && ipucu.blok === blok && ipucu.yon === y ? ' bs-buz-ipucu' : ''}${ipucu && ipucu.blok !== blok && ipucu.yon === y ? ' bs-buz-ipucu-sonra' : ''}`}
            style={{ ['--renk' as string]: RENK[d.bloklar[blok]?.r ?? 0] }}
            disabled={bitti}
            aria-label={YON_AD[y]}
            onClick={() => it(y)}
          >
            {OK[y]}
          </button>
        ))}
      </div>
    </div>
  );
}
