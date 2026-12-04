/**
 * Paylaşılan çizim tuvali (Kulaktan Kulağa Çiz). `duzen` açıkken işaretçiyle çizilir; parçalar `gonder` ile akışa gider.
 * `duzen` kapalıyken yalnız `cizgiler` çizilir (görüntüleyici). Mantıksal alan 1000×750 (4:3).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Eraser, Trash2, Undo2 } from 'lucide-react';
import type { CizCizgi } from '../../../services/masa/tipler';
import { CIZ_KALINLIK, CIZ_RENKLER } from '../../../services/masa/motor/cizbil';

const G = 1000, Y = 750;
const RENK_AD = ['Siyah', 'Kırmızı', 'Turuncu', 'Sarı', 'Yeşil', 'Mavi', 'Mor', 'Kahverengi', 'Silgi'];

export function cizgiCiz(c: HTMLCanvasElement, cizgiler: CizCizgi[]) {
  const ctx = c.getContext('2d'); if (!ctx) return;
  const s = c.width / G;
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const l of cizgiler) {
    ctx.strokeStyle = CIZ_RENKLER[l.r] || '#000'; ctx.lineWidth = l.k * s;
    ctx.beginPath(); ctx.moveTo(l.p[0] * s, l.p[1] * s);
    if (l.p.length === 2) ctx.lineTo(l.p[0] * s + 0.01, l.p[1] * s);
    for (let i = 2; i < l.p.length; i += 2) ctx.lineTo(l.p[i] * s, l.p[i + 1] * s);
    ctx.stroke();
  }
}

export default function CizimTuval({ cizgiler: ilk, duzen, gonder, geri, temizle, etiket }: {
  cizgiler: CizCizgi[]; duzen: boolean; etiket: string;
  gonder?: (parca: { n: number; r: number; k: number; p: number[] }) => void; geri?: () => void; temizle?: () => void;
}) {
  const tuval = useRef<HTMLCanvasElement>(null);
  const cizgiler = useRef<CizCizgi[]>(ilk.map((x) => ({ ...x, p: [...x.p] })));
  const [renk, setRenk] = useState(0);
  const [kalin, setKalin] = useState(1);
  const ciz = useCallback(() => { if (tuval.current) cizgiCiz(tuval.current, cizgiler.current); }, []);
  // Dışarıdan gelen çizgiler (görüntüleyici ya da kopup dönünce akisTam) yerel çizim yokken uygulanır
  const yerel = useRef(false);
  useEffect(() => { if (!yerel.current) { cizgiler.current = ilk.map((x) => ({ ...x, p: [...x.p] })); ciz(); } }, [ilk, ciz]);
  useEffect(() => {
    const c = tuval.current; if (!c) return;
    const boyutla = () => { const w = c.clientWidth, dpr = Math.min(2, window.devicePixelRatio || 1); c.width = Math.round(w * dpr); c.height = Math.round(w * dpr * (Y / G)); ciz(); };
    const ro = new ResizeObserver(boyutla); ro.observe(c); boyutla();
    return () => ro.disconnect();
  }, [ciz]);
  useEffect(() => {
    const c = tuval.current; if (!c || !duzen || !gonder) return;
    let aktif: { n: number; bekleyen: number[] } | null = null;
    let zaman: ReturnType<typeof setInterval> | null = null;
    const nokta = (e: PointerEvent) => { const r = c.getBoundingClientRect(); return [Math.round(((e.clientX - r.left) / r.width) * G), Math.round(((e.clientY - r.top) / r.height) * Y)]; };
    const yolla = () => { if (!aktif) return; const l = cizgiler.current[aktif.n]; while (aktif.bekleyen.length) gonder({ n: aktif.n, r: l.r, k: l.k, p: aktif.bekleyen.splice(0, 240) }); };
    const bas = (e: PointerEvent) => {
      if (e.button > 0) return; e.preventDefault(); c.setPointerCapture(e.pointerId); yerel.current = true;
      const [x, y] = nokta(e); const n = cizgiler.current.length;
      cizgiler.current.push({ r: renk, k: CIZ_KALINLIK[kalin], p: [x, y] }); aktif = { n, bekleyen: [x, y] };
      ciz(); yolla(); zaman = setInterval(yolla, 150);
    };
    const tasi = (e: PointerEvent) => {
      if (!aktif) return;
      const l = cizgiler.current[aktif.n];
      for (const ev of (e as PointerEvent & { getCoalescedEvents?: () => PointerEvent[] }).getCoalescedEvents?.() || [e]) {
        const [px, py] = nokta(ev);
        if (Math.abs(px - l.p[l.p.length - 2]) + Math.abs(py - l.p[l.p.length - 1]) < 4) continue;
        l.p.push(px, py); aktif.bekleyen.push(px, py);
      }
      ciz();
    };
    const birak = () => { if (!aktif) return; yolla(); if (zaman) clearInterval(zaman); zaman = null; aktif = null; };
    c.addEventListener('pointerdown', bas); c.addEventListener('pointermove', tasi); c.addEventListener('pointerup', birak); c.addEventListener('pointercancel', birak); c.addEventListener('lostpointercapture', birak);
    return () => { c.removeEventListener('pointerdown', bas); c.removeEventListener('pointermove', tasi); c.removeEventListener('pointerup', birak); c.removeEventListener('pointercancel', birak); c.removeEventListener('lostpointercapture', birak); if (zaman) clearInterval(zaman); };
  }, [duzen, gonder, renk, kalin, ciz]);

  return (
    <div className="zc-tuval-kap">
      <canvas ref={tuval} className={`cb-tuval zc-tuval${duzen ? ' is-cizer' : ''}`} role="img" aria-label={etiket} />
      {duzen && (
        <div className="cb-araclar" role="toolbar" aria-label="Çizim araçları">
          <div className="cb-renkler" role="radiogroup" aria-label="Renk">
            {CIZ_RENKLER.map((r, i) => <button key={r} type="button" role="radio" aria-checked={renk === i} aria-label={RENK_AD[i]} className={`cb-renk${renk === i ? ' is-on' : ''}${i === CIZ_RENKLER.length - 1 ? ' is-silgi' : ''}`} style={{ background: r }} onClick={() => setRenk(i)}>{i === CIZ_RENKLER.length - 1 && <Eraser size={16} />}</button>)}
          </div>
          <div className="cb-kalinlik" role="radiogroup" aria-label="Kalınlık">
            {CIZ_KALINLIK.map((k, i) => <button key={k} type="button" role="radio" aria-checked={kalin === i} aria-label={`${k} kalınlık`} className={kalin === i ? 'is-on' : ''} onClick={() => setKalin(i)}><i style={{ width: 4 + i * 5, height: 4 + i * 5 }} /></button>)}
          </div>
          {geri && <button type="button" className="cb-arac" aria-label="Son çizgiyi geri al" onClick={() => { cizgiler.current.pop(); ciz(); geri(); }}><Undo2 size={18} /></button>}
          {temizle && <button type="button" className="cb-arac" aria-label="Tuvali temizle" onClick={() => { cizgiler.current = []; ciz(); temizle(); }}><Trash2 size={18} /></button>}
        </div>
      )}
    </div>
  );
}

/** Küçük, salt okunur çizim (sergi) */
export function CizimGoster({ cizgiler, etiket }: { cizgiler: CizCizgi[]; etiket: string }) {
  const t = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = t.current; if (!c) return;
    const boyutla = () => { const w = c.clientWidth, dpr = Math.min(2, window.devicePixelRatio || 1); c.width = Math.round(w * dpr); c.height = Math.round(w * dpr * (Y / G)); cizgiCiz(c, cizgiler); };
    const ro = new ResizeObserver(boyutla); ro.observe(c); boyutla();
    return () => ro.disconnect();
  }, [cizgiler]);
  return <canvas ref={t} className="zc-goster" role="img" aria-label={etiket} />;
}
