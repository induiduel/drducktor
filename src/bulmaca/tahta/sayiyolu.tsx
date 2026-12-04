import { useState } from 'react';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import type { TahtaOzellik } from '../tipler';
import type { SayiyoluD, SayiyoluH } from '../motor/sayiyolu';
import '../../styles/bulmaca/sayiyolu.css';

export default function Tahta({ d, oyna, bitti, ipucu }: TahtaOzellik<SayiyoluD, SayiyoluH>) {
  const n = d.n, N = n * n;
  const konum = new Array(N + 2).fill(-1);
  d.v.forEach((x, i) => { if (x) konum[x] = i; });
  const eksik = (from = 1) => { for (let k = from; k <= N; k++) if (konum[k] < 0) return k; for (let k = 1; k < from; k++) if (konum[k] < 0) return k; return 0; };
  const [secili, setSecili] = useState(0);
  const sira = secili && konum[secili] < 0 ? secili : eksik();

  const degistir = (yon: 1 | -1) => {
    let k = sira;
    for (let s = 0; s < N; s++) { k = ((k - 1 + yon + N) % N) + 1; if (konum[k] < 0) break; }
    setSecili(k);
  };
  const dokun = (i: number) => {
    if (bitti || d.verili[i]) return;
    if (d.v[i]) { oyna({ t: 'yaz', i, v: 0 }); setSecili(d.v[i]); return; }
    if (!sira) return;
    oyna({ t: 'yaz', i, v: sira });
    setSecili(eksikSonra(sira));
  };
  const eksikSonra = (k: number) => { for (let x = k + 1; x <= N; x++) if (konum[x] < 0) return x; for (let x = 1; x < k; x++) if (konum[x] < 0) return x; return 0; };

  const merkez = (i: number) => [(i % n) + 0.5, Math.floor(i / n) + 0.5];
  const cizgiler: [number, number, number, number][] = [];
  for (let k = 1; k < N; k++) {
    const a = konum[k], b = konum[k + 1];
    if (a < 0 || b < 0) continue;
    if (Math.abs(Math.floor(a / n) - Math.floor(b / n)) + Math.abs((a % n) - (b % n)) !== 1) continue;
    const [x1, y1] = merkez(a), [x2, y2] = merkez(b);
    cizgiler.push([x1, y1, x2, y2]);
  }

  return (
    <div className={`bs-yol${bitti ? ' bs-yol-bitti' : ''}`} style={{ ['--n' as string]: n }}>
      <div className="bs-yol-tahta">
        <svg className="bs-yol-cizgi" viewBox={`0 0 ${n} ${n}`} aria-hidden="true">
          {cizgiler.map(([x1, y1, x2, y2], k) => <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} />)}
        </svg>
        {d.v.map((x, i) => (
          <button
            key={i}
            type="button"
            className={`bs-yol-hucre${d.verili[i] ? ' bs-yol-verili' : x ? ' bs-yol-dolu' : ''}${ipucu?.i === i ? ' bs-yol-ipucu' : ''}`}
            disabled={bitti || d.verili[i]}
            aria-label={d.verili[i] ? `Verili ${x}` : x ? `${x}, satır ${Math.floor(i / n) + 1} sütun ${(i % n) + 1}` : `Boş, satır ${Math.floor(i / n) + 1} sütun ${(i % n) + 1}`}
            onClick={() => dokun(i)}
          >
            {x ? <span key={x} className="bs-yol-sayi">{x}</span> : ipucu?.i === i ? <span className="bs-yol-oneri">{ipucu.v}</span> : null}
          </button>
        ))}
      </div>
      <div className="bs-yol-secici" aria-live="polite">
        <button type="button" className="bs-yol-ok" disabled={bitti || !sira} onClick={() => degistir(-1)} aria-label="Önceki eksik sayı"><ChevronLeft size={24} aria-hidden="true" /></button>
        <div className="bs-yol-sira">
          <small>Sıradaki sayı</small>
          <strong>{sira || <Check size={26} aria-label="Tamam" />}</strong>
        </div>
        <button type="button" className="bs-yol-ok" disabled={bitti || !sira} onClick={() => degistir(1)} aria-label="Sonraki eksik sayı"><ChevronRight size={24} aria-hidden="true" /></button>
      </div>
      <p className="bs-yol-not">Boş kareye dokun: sıradaki sayı yazılır. Yazdığın sayıya dokununca silinir.</p>
    </div>
  );
}
