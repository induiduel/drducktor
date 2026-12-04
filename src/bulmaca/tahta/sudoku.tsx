import { useEffect, useMemo, useState } from 'react';
import { Delete, Pencil } from 'lucide-react';
import type { TahtaOzellik } from '../tipler';
import { cakismalar, kutuNo, type SudokuD, type SudokuH } from '../motor/sudoku';
import '../../styles/bulmaca/sudoku.css';

export default function Tahta({ d, oyna, bitti, ipucu }: TahtaOzellik<SudokuD, SudokuH>) {
  const { n, kr, kc } = d;
  const [sec, setSec] = useState<number | null>(null);
  /** Kalem notları: hücre → aday rakamlar (yalnız tahtada; hamle sayılmaz) */
  const [notlar, setNotlar] = useState<Record<number, number[]>>({});
  const [notKip, setNotKip] = useState(false);
  const [duyuru, setDuyuru] = useState('');
  const cak = useMemo(() => cakismalar(d), [d]);
  const sv = sec != null ? d.tablo[sec] : 0;

  // İpucu gelince ilgili hücreyi seç ve ekran okuyucuya bildir
  useEffect(() => {
    if (!ipucu) return;
    setSec(ipucu.i);
    setDuyuru(`İpucu: satır ${Math.floor(ipucu.i / n) + 1}, sütun ${(ipucu.i % n) + 1} için ${ipucu.v}`);
  }, [ipucu, n]);

  const notDegis = (i: number, v: number) => setNotlar((o) => {
    const l = o[i] || [];
    return { ...o, [i]: l.includes(v) ? l.filter((x) => x !== v) : [...l, v].sort() };
  });
  const yaz = (v: number) => {
    if (bitti || sec == null || d.verili[sec]) return;
    if (notKip && v) { if (!d.tablo[sec]) notDegis(sec, v); return; }
    if (notKip && !v) { setNotlar((o) => ({ ...o, [sec]: [] })); return; }
    if (d.tablo[sec] !== v) { oyna({ t: 'yaz', i: sec, v }); if (v) setNotlar((o) => ({ ...o, [sec]: [] })); }
  };
  const ilkBos = () => { const i = d.tablo.findIndex((v, j) => !v && !d.verili[j]); return i < 0 ? 0 : i; };

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (bitti) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      const k = e.key;
      if (/^[1-9]$/.test(k) && Number(k) <= n) { yaz(Number(k)); e.preventDefault(); return; }
      if (k === 'Backspace' || k === 'Delete' || k === '0') { yaz(0); e.preventDefault(); return; }
      if (k === 'n' || k === 'N') { setNotKip((x) => !x); e.preventDefault(); return; }
      const ok: Record<string, [number, number]> = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
      if (k in ok) {
        e.preventDefault();
        setSec((s) => {
          if (s == null) return ilkBos();
          const r = Math.min(n - 1, Math.max(0, Math.floor(s / n) + ok[k][0]));
          const c = Math.min(n - 1, Math.max(0, (s % n) + ok[k][1]));
          return r * n + c;
        });
      }
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  });

  const kn = Math.ceil(Math.sqrt(n));
  return (
    <div className={`bs-sudoku${bitti ? ' bs-sudoku--bitti' : ''}`} style={{ ['--n' as string]: n, ['--kn' as string]: kn }}>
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
          const nl = !v ? notlar[i] || [] : [];
          return (
            <button key={i} type="button" role="gridcell" className={cls} disabled={bitti} onClick={() => setSec(i)}
              aria-selected={sec === i}
              aria-label={`Satır ${r + 1}, sütun ${c + 1}: ${v ? (d.verili[i] ? `verili ${v}` : v) : nl.length ? `boş, notlar ${nl.join(' ')}` : 'boş'}`}>
              {v || (nl.length ? <span className="bs-sudoku-not" aria-hidden="true">{Array.from({ length: n }, (_, k) => <i key={k}>{nl.includes(k + 1) ? k + 1 : ''}</i>)}</span> : '')}
            </button>
          );
        })}
      </div>
      <p className="bs-sudoku-duyuru" aria-live="polite">{duyuru}</p>
      <div className="bs-sudoku-tuslar" style={{ ['--tus' as string]: n + 2 }}>
        {Array.from({ length: n }, (_, k) => k + 1).map((v) => (
          <button key={v} type="button" className={`bs-sudoku-tus${ipucu && ipucu.i === sec && ipucu.v === v ? ' bs-sudoku-tus--ipucu' : ''}`}
            aria-label={notKip ? `${v} notu` : String(v)}
            disabled={bitti || sec == null || !!d.verili[sec]} onClick={() => yaz(v)}>{v}</button>
        ))}
        <button type="button" className="bs-sudoku-tus bs-sudoku-tus--sil" aria-label={notKip ? 'Notları sil' : 'Sil'}
          disabled={bitti || sec == null || !!d.verili[sec] || (!d.tablo[sec] && !notKip)} onClick={() => yaz(0)}><Delete size={22} aria-hidden="true" /></button>
        <button type="button" className={`bs-sudoku-tus bs-sudoku-tus--not${notKip ? ' is-on' : ''}`} aria-pressed={notKip} aria-label="Not kipi"
          disabled={bitti} onClick={() => setNotKip((x) => !x)}><Pencil size={20} aria-hidden="true" /><small>Not</small></button>
      </div>
    </div>
  );
}
