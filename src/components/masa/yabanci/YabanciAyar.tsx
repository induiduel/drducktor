/** Aramızdaki Yabancı ayarları: kelime paketi ve ipucu turu */
import type { OdaAyar } from '../../../services/masa/tipler';
import { YABANCI_PAKETLER } from '../../../services/masa/motor/yabanciKelime';

export default function YabanciAyar({ ayar, degistir, kilitli }: { ayar: Partial<OdaAyar>; degistir: (a: Partial<OdaAyar>) => void; kilitli?: boolean }) {
  const paket = ayar.yabanciPaket || 'mekan', tur = ayar.yabanciTur || 2;
  return (
    <>
      <div className="mk-alan">
        <span className="mk-alan-ad">Kelime paketi</span>
        <div className="mk-dilim" role="radiogroup" aria-label="Kelime paketi">
          {YABANCI_PAKETLER.map((p) => <button key={p.id} type="button" role="radio" aria-checked={paket === p.id} disabled={kilitli} className={paket === p.id ? 'is-on' : ''} onClick={() => degistir({ yabanciPaket: p.id })}>{p.ad}</button>)}
        </div>
      </div>
      <div className="mk-alan">
        <span className="mk-alan-ad">İpucu turu</span>
        <div className="mk-dilim" role="radiogroup" aria-label="İpucu turu">
          {[1, 2, 3].map((n) => <button key={n} type="button" role="radio" aria-checked={tur === n} disabled={kilitli} className={tur === n ? 'is-on' : ''} onClick={() => degistir({ yabanciTur: n })}>{n}</button>)}
        </div>
        <small className="mk-alan-not">Her turda herkes bir ipucu yazar; sonra oylama başlar.</small>
      </div>
    </>
  );
}
