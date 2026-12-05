/**
 * Satranç taşları: özgün, sade SVG siluetleri (bu proje için çizildi; dış kaynaklı çizim yok).
 * Koordinatlar 45×45 kutuda; renkler satranc.css'te --ds-* jetonlarından (beyaz: açık gövde + koyu kenar,
 * siyah: koyu gövde + açık kenar ve iç çizgiler), böylece iki renk her karede ve her temada ayırt edilir.
 */

/** Taş başına: gövde yolları ve iç ayrıntı çizgileri */
const SEKIL: Record<string, { govde: string[]; cizgi?: string[]; daire?: [number, number, number][] }> = {
  P: {
    daire: [[22.5, 12.5, 5.5]],
    govde: [
      'M16.5 20.5h12l-1.6 3.5h-8.8z',
      'M18.6 24c-1 6-4.6 10.2-7.6 14.5h23c-3-4.3-6.6-8.5-7.6-14.5z',
    ],
  },
  R: {
    govde: [
      'M11 8.5h5v3.5h4.2V8.5h4.6v3.5H29V8.5h5v8l-3 2.5H14l-3-2.5z',
      'M14.8 19h15.4l1.3 16H13.5z',
      'M11.5 35h22l2 3.5h-26z',
    ],
    cizgi: ['M14 16.5h17', 'M13.8 32h17.4'],
  },
  N: {
    govde: [
      'M13.5 38.5c-.4-7 1.6-11.4 6.2-15.2-3.3-.6-6.1.6-8.1 2.6-2-.8-3.2-2.8-2.4-5 2.6-5.2 6.6-9.6 11-11.8l1-4.1 3.4 3.7c6.8 1.6 11 8.4 10.9 16.8l-.3 13z',
    ],
    cizgi: ['M24.5 10.5c4.6 1.6 7.4 6 7.8 12'],
    daire: [[19.2, 15.2, 1.3]],
  },
  B: {
    daire: [[22.5, 7, 2.6]],
    govde: [
      'M22.5 10c-6.2 4.4-8.6 10.2-6.6 16h13.2c2-5.8-.4-11.6-6.6-16z',
      'M15 26.5h15v3.2H15z',
      'M16.2 29.7c-.8 3.8-2.8 6.4-5 8.8h22.6c-2.2-2.4-4.2-5-5-8.8z',
    ],
    cizgi: ['M22.5 14.5v7', 'M19.2 18h6.6'],
  },
  Q: {
    daire: [[8.5, 11.5, 2.3], [15.5, 9.5, 2.3], [22.5, 8.5, 2.3], [29.5, 9.5, 2.3], [36.5, 11.5, 2.3]],
    govde: [
      'M9.2 14l4 14.5 2.2-15.2 3.8 14.3 3.3-15 3.3 15 3.8-14.3 2.2 15.2 4-14.5-3 19H12.2z',
      'M12.2 33h20.6l1.6 5.5H10.6z',
    ],
    cizgi: ['M12.6 30.5h19.8'],
  },
  K: {
    govde: [
      'M21 3.5h3v3h3v3h-3v4.2h-3V9.5h-3v-3h3z',
      'M22.5 14.5c-6 0-13.5 2.2-13.5 9.2 0 4.6 3.4 7.4 3.4 9.3h20.2c0-1.9 3.4-4.7 3.4-9.3 0-7-7.5-9.2-13.5-9.2z',
      'M12.2 33h20.6l1.6 5.5H10.6z',
    ],
    cizgi: ['M22.5 15v14', 'M12.8 29.5h19.4'],
  },
};

/** Tahta içinde (üst SVG'nin koordinatlarında) bir taş; (x, y) karenin merkezi, `boy` karenin kenarı */
export function TasSekli({ p, x = 22.5, y = 22.5, boy = 45 }: { p: string; x?: number; y?: number; boy?: number }) {
  const s = SEKIL[p.toUpperCase()];
  if (!s) return null;
  const olcek = (boy / 45) * 0.9;
  const beyaz = p === p.toUpperCase();
  return (
    <g className={`ss-tas ${beyaz ? 'is-beyaz' : 'is-siyah'}`} transform={`translate(${x - 22.5 * olcek} ${y - 22.5 * olcek}) scale(${olcek})`} aria-hidden="true">
      <path className="ss-tas-taban" d="M9.5 38.5h26a2 2 0 0 1 2 2v1.5h-30v-1.5a2 2 0 0 1 2-2z" />
      {s.govde.map((d) => <path key={d} className="ss-tas-govde" d={d} />)}
      {s.daire?.map(([cx, cy, r]) => <circle key={`${cx},${cy}`} className={r < 2 ? 'ss-tas-goz' : 'ss-tas-govde'} cx={cx} cy={cy} r={r} />)}
      {s.cizgi?.map((d) => <path key={d} className="ss-tas-cizgi" d={d} />)}
    </g>
  );
}

/** Tahta dışında (terfi seçimi, alınan taşlar) tek başına taş simgesi */
export function TasSimge({ p, boyut = 40, className }: { p: string; boyut?: number; className?: string }) {
  return (
    <svg className={`ss-simge${className ? ` ${className}` : ''}`} width={boyut} height={boyut} viewBox="0 0 45 45" aria-hidden="true" focusable="false">
      <TasSekli p={p} boy={50} />
    </svg>
  );
}
