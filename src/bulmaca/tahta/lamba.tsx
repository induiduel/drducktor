import type { TahtaOzellik } from '../tipler';
import type { LambaD, LambaH } from '../motor/lamba';
import '../../styles/bulmaca/lamba.css';

export default function Tahta({ d, oyna, bitti, ipucu }: TahtaOzellik<LambaD, LambaH>) {
  return (
    <div className={`bs-lamba${bitti ? ' bs-lamba-bitti' : ''}`} style={{ ['--n' as string]: d.n }}>
      {d.l.map((v, i) => (
        <button
          key={i}
          type="button"
          className={`bs-lamba-hucre${v ? ' bs-lamba-yanik' : ''}${ipucu?.i === i ? ' bs-lamba-ipucu' : ''}`}
          disabled={bitti}
          aria-label={`Lamba ${Math.floor(i / d.n) + 1}. satır ${(i % d.n) + 1}. sütun, ${v ? 'yanık' : 'sönük'}`}
          aria-pressed={!!v}
          onClick={() => oyna({ t: 'bas', i })}
        >
          <span className="bs-lamba-ampul" />
        </button>
      ))}
    </div>
  );
}
