/** Kelime Zinciri ayarları: can ve başlangıç süresi */
import type { OdaAyar } from '../../../services/masa/tipler';

export default function KelimeAyar({ ayar, degistir, kilitli }: { ayar: Partial<OdaAyar>; degistir: (a: Partial<OdaAyar>) => void; kilitli?: boolean }) {
  const can = ayar.kelimeCan || 2, sure = ayar.kelimeSure || 15;
  return (
    <>
      <div className="mk-alan">
        <span className="mk-alan-ad">Can</span>
        <div className="mk-dilim" role="radiogroup" aria-label="Can">
          {[1, 2, 3].map((n) => <button key={n} type="button" role="radio" aria-checked={can === n} disabled={kilitli} className={can === n ? 'is-on' : ''} onClick={() => degistir({ kelimeCan: n })}>{n}</button>)}
        </div>
      </div>
      <div className="mk-alan">
        <span className="mk-alan-ad">Başlangıç süresi</span>
        <div className="mk-dilim" role="radiogroup" aria-label="Başlangıç süresi">
          {[20, 15, 10].map((n) => <button key={n} type="button" role="radio" aria-checked={sure === n} disabled={kilitli} className={sure === n ? 'is-on' : ''} onClick={() => degistir({ kelimeSure: n })}>{n} sn</button>)}
        </div>
        <small className="mk-alan-not">Her tam turda 1 saniye kısalır (en az 6 sn).</small>
      </div>
    </>
  );
}
