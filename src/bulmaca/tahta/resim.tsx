import { useMemo, useRef, useState } from 'react';
import type { TahtaOzellik } from '../tipler';
import { ipucuCikar, type ResimD, type ResimH, type ResimKip } from '../motor/resim';
import '../../styles/bulmaca/resim.css';

const KOD: ResimKip[] = ['bos', 'dolu', 'carpi'];
const esit = (a: number[], b: number[]) => a.length === b.length && a.every((v, i) => v === b[i]);

export default function Tahta({ d, oyna, bitti, ipucu }: TahtaOzellik<ResimD, ResimH>) {
  const { w, h, tablo } = d;
  const [kip, setKip] = useState<'dolu' | 'carpi'>('dolu');
  /** sürükleme: uygulanacak kip ve dokunulan hücreler */
  const surukle = useRef<{ k: ResimKip; goruldu: Set<number> } | null>(null);

  const tamamSatir = useMemo(() => Array.from({ length: h }, (_, r) =>
    esit(ipucuCikar(tablo.slice(r * w, r * w + w).map((v) => (v === 1 ? 1 : 0))), d.satir[r])), [tablo, w, h, d.satir]);
  const tamamSutun = useMemo(() => Array.from({ length: w }, (_, c) =>
    esit(ipucuCikar(Array.from({ length: h }, (_, r) => (tablo[r * w + c] === 1 ? 1 : 0))), d.sutun[c])), [tablo, w, h, d.sutun]);

  const uygula = (i: number) => {
    const s = surukle.current;
    if (!s || s.goruldu.has(i)) return;
    s.goruldu.add(i);
    if (KOD[tablo[i]] !== s.k) oyna({ t: 'boya', i, k: s.k });
  };
  const hucreBul = (x: number, y: number) => {
    const el = document.elementFromPoint(x, y) as HTMLElement | null;
    const v = el?.dataset?.i;
    return v == null ? -1 : Number(v);
  };
  const bas = (e: React.PointerEvent, i: number) => {
    if (bitti) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
    const hedef = kip === 'dolu' ? 1 : 2;
    surukle.current = { k: tablo[i] === hedef ? 'bos' : kip, goruldu: new Set() };
    uygula(i);
  };
  const kaydir = (e: React.PointerEvent) => {
    if (!surukle.current) return;
    const i = hucreBul(e.clientX, e.clientY);
    if (i >= 0) uygula(i);
  };
  const birak = () => { surukle.current = null; };

  const enUzunSatir = Math.max(1, ...d.satir.map((s) => s.length));
  const enUzunSutun = Math.max(1, ...d.sutun.map((s) => s.length));

  return (
    <div className={`bs-resim${bitti ? ' bs-resim--bitti' : ''}`}>
      <div className="bs-resim-cerceve"
        style={{ ['--w' as string]: w, ['--h' as string]: h, ['--sk' as string]: enUzunSatir, ['--uk' as string]: enUzunSutun }}
        onPointerMove={kaydir} onPointerUp={birak} onPointerCancel={birak} onPointerLeave={birak}>
        <div className="bs-resim-kose" />
        <div className="bs-resim-ust">
          {d.sutun.map((s, c) => (
            <div key={c} className={`bs-resim-ip bs-resim-ip--sutun${tamamSutun[c] ? ' bs-resim-ip--tamam' : ''}`}>
              {s.map((v, k) => <span key={k}>{v}</span>)}
            </div>
          ))}
        </div>
        <div className="bs-resim-sol">
          {d.satir.map((s, r) => (
            <div key={r} className={`bs-resim-ip bs-resim-ip--satir${tamamSatir[r] ? ' bs-resim-ip--tamam' : ''}`}>
              {s.map((v, k) => <span key={k}>{v}</span>)}
            </div>
          ))}
        </div>
        <div className="bs-resim-izgara" role="grid" aria-label={`${w}×${h} resimli bulmaca`}>
          {tablo.map((v, i) => {
            const r = Math.floor(i / w), c = i % w;
            const cls = ['bs-resim-hucre', v === 1 ? 'bs-resim-hucre--dolu' : v === 2 ? 'bs-resim-hucre--carpi' : '',
              ipucu?.i === i ? 'bs-resim-hucre--ipucu' : '',
              c % 5 === 4 && c < w - 1 ? 'bs-resim-hucre--sag5' : '', r % 5 === 4 && r < h - 1 ? 'bs-resim-hucre--alt5' : ''].filter(Boolean).join(' ');
            return <div key={i} data-i={i} role="gridcell" aria-label={`Satır ${r + 1}, sütun ${c + 1}`} className={cls} onPointerDown={(e) => bas(e, i)} />;
          })}
        </div>
      </div>
      <div className="bs-resim-kipler" role="radiogroup" aria-label="Boyama kipi">
        {(['dolu', 'carpi'] as const).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={kip === k} disabled={bitti}
            className={`bs-resim-kip${kip === k ? ' bs-resim-kip--secili' : ''}`} onClick={() => setKip(k)}>
            <span className={`bs-resim-kip-ornek bs-resim-kip-ornek--${k}`} aria-hidden />{k === 'dolu' ? 'Boya' : 'Çarpı'}
          </button>
        ))}
      </div>
    </div>
  );
}
