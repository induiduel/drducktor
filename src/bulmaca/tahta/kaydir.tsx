import { useEffect } from 'react';
import type { TahtaOzellik } from '../tipler';
import type { KaydirD, KaydirH } from '../motor/kaydir';
import '../../styles/bulmaca/kaydir.css';

export default function Tahta({ d, oyna, bitti, ipucu }: TahtaOzellik<KaydirD, KaydirH>) {
  const n = d.n;
  const bos = d.t.indexOf(0);
  const yer: Record<number, number> = {};
  d.t.forEach((v, i) => { yer[v] = i; });

  // Klavye: ok tuşu, boşluğa o yönden gelecek taşı kaydırır
  useEffect(() => {
    if (bitti) return;
    const f = (e: KeyboardEvent) => {
      const r = Math.floor(bos / n), c = bos % n;
      const k = { ArrowUp: r < n - 1 ? bos + n : -1, ArrowDown: r > 0 ? bos - n : -1, ArrowLeft: c < n - 1 ? bos + 1 : -1, ArrowRight: c > 0 ? bos - 1 : -1 }[e.key];
      if (k === undefined) return;
      e.preventDefault();
      if (k >= 0) oyna({ t: 'tas', i: k });
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [bos, n, bitti, oyna]);

  const taslar = [...Array(n * n - 1).keys()].map((k) => k + 1);
  return (
    <div className={`bs-kaydir${bitti ? ' bs-kaydir-bitti' : ''}`} style={{ ['--n' as string]: n }}>
      {taslar.map((v) => {
        const i = yer[v];
        const r = Math.floor(i / n), c = i % n;
        const dogru = i === v - 1;
        const oynar = Math.floor(i / n) === Math.floor(bos / n) || i % n === bos % n;
        return (
          <button
            key={v}
            type="button"
            className={`bs-kaydir-tas${dogru ? ' bs-kaydir-dogru' : ''}${oynar ? '' : ' bs-kaydir-sabit'}${ipucu?.i === i ? ' bs-kaydir-ipucu' : ''}`}
            style={{ transform: `translate(${c * 100}%, ${r * 100}%)` }}
            disabled={bitti}
            aria-disabled={!oynar || undefined}
            aria-label={`Taş ${v}, satır ${r + 1} sütun ${c + 1}${dogru ? ', yerinde' : ''}${oynar ? '' : ', kayamaz'}`}
            onClick={() => oynar && oyna({ t: 'tas', i })}
          >
            <span>{v}</span>
          </button>
        );
      })}
    </div>
  );
}
