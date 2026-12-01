/** Kurt Gecesi ayarı: gündüz tartışma süresi */
import type { OdaAyar } from '../../../services/masa/tipler';

export default function KurtAyar({ ayar, degistir, kilitli }: { ayar: Partial<OdaAyar>; degistir: (a: Partial<OdaAyar>) => void; kilitli?: boolean }) {
  const sure = ayar.kurtSure || 90;
  return (
    <div className="mk-alan">
      <span className="mk-alan-ad">Gündüz tartışması</span>
      <div className="mk-dilim" role="radiogroup" aria-label="Gündüz tartışması">
        {[60, 90, 120].map((n) => <button key={n} type="button" role="radio" aria-checked={sure === n} disabled={kilitli} className={sure === n ? 'is-on' : ''} onClick={() => degistir({ kurtSure: n })}>{n} sn</button>)}
      </div>
      <small className="mk-alan-not">Yaşayanların çoğu “Oylamaya geç” derse süre beklenmez. En az 4 oyuncu; boş koltuklara bot ekleyebilirsin.</small>
    </div>
  );
}
