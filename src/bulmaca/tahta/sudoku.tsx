import { useEffect, useMemo, useState } from 'react';
import type { TahtaOzellik } from '../tipler';
import { cakismalar, kutuNo, type SudokuD, type SudokuH } from '../motor/sudoku';
import '../../styles/bulmaca/sudoku.css';

export default function Tahta({ d, oyna, bitti, ipucu }: TahtaOzellik<SudokuD, SudokuH>) {
  const { n, kr, kc } = d;
  const [sec, setSec] = useState<number | null>(null);
  const cak = useMemo(() => cakismalar(d), [d]);
  const sv = sec != null ? d.tablo[sec] : 0;

  const yaz = (v: number) => { if (bitti || sec == null || d.verili[sec]) return; if (d.tablo[sec] !== v) oyna({ t: 'yaz', i: sec, v }); };

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (bitti) return;
      const k = e.key;
      if (/^[1-9]$/.test(k) && Number(k) <= n) { yaz(Number(k)); e.preventDefault(); return; }
      if (k === 'Backspace' || k === 'Delete' || k === '0') { yaz(0); e.preventDefault(); return; }
      const ok: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n };
      if (k in ok) { e.preventDefault(); setSec((s) => { const y = (s ?? 0) + ok[k]; return y < 0 || y >= n * n ? s ?? 0 : y; }); }
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  });

  return (
    <div className={`bs-sudoku${bitti ? ' bs-sudoku--bitti' : ''}`} style={{ ['--n' as string]: n }}>
      <div className="bs-sudoku-izgara" role="grid" aria-label={`${n}×${n} Sudoku`}>
        {d.tablo.map((v, i) => {
          const r = Math.floor(i / n), c = i % n;
          const ilgili = sec != null && (Math.floor(sec / n) === r || sec % n === c || kutuNo(n, kr, kc, sec) === kutuNo(n, kr, kc, i));
          const cls = ['bs-sudoku-hucre',
            d.verili[i] ? 'bs-sudoku-hucre--verili' : '',
            sec === i ? 'bs-sudoku-hucre--secili' : ilgili ? 'bs-sudoku-hucre--ilgili' : '',
            v && sv === v && sec !== i ? 'bs-sudoku-hucre--ayni' : '',
            cak.has(i) && !d.verili[i] ? 'bs-sudoku-hucre--cakisma' : '',
            ipucu?.i === i ? 'bs-sudoku-hucre--ipucu' : '',
            c % kc === kc - 1 && c < n - 1 ? 'bs-sudoku-hucre--sag' : '',
            r % kr === kr - 1 && r < n - 1 ? 'bs-sudoku-hucre--alt' : '',
          ].filter(Boolean).join(' ');
          return (
            <button key={i} type="button" role="gridcell" className={cls} disabled={bitti} onClick={() => setSec(i)}
              aria-label={`Satır ${r + 1}, sütun ${c + 1}: ${v || 'boş'}`}>
              {v || ''}
            </button>
          );
        })}
      </div>
      <div className="bs-sudoku-tuslar" style={{ ['--tus' as string]: n + 1 }}>
        {Array.from({ length: n }, (_, k) => k + 1).map((v) => (
          <button key={v} type="button" className={`bs-sudoku-tus${ipucu && ipucu.i === sec && ipucu.v === v ? ' bs-sudoku-tus--ipucu' : ''}`}
            disabled={bitti || sec == null || !!d.verili[sec]} onClick={() => yaz(v)}>{v}</button>
        ))}
        <button type="button" className="bs-sudoku-tus bs-sudoku-tus--sil" aria-label="Sil"
          disabled={bitti || sec == null || !!d.verili[sec] || !d.tablo[sec]} onClick={() => yaz(0)}>⌫</button>
      </div>
    </div>
  );
}
