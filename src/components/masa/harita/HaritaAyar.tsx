/** Harita Hâkimi ayarları: savaş turu sayısı ve bot gücü */
import type { OdaAyar } from '../../../services/masa/tipler';

export default function HaritaAyar({ ayar, degistir, kilitli }: { ayar: Partial<OdaAyar>; degistir: (a: Partial<OdaAyar>) => void; kilitli?: boolean }) {
  const tur = ayar.haritaTur || 3, guc = ayar.botZorluk || 'orta';
  return (
    <>
      <div className="mk-alan">
        <span className="mk-alan-ad">Savaş turu</span>
        <div className="mk-dilim" role="radiogroup" aria-label="Savaş turu">
          {[2, 3, 4].map((n) => <button key={n} type="button" role="radio" aria-checked={tur === n} disabled={kilitli} className={tur === n ? 'is-on' : ''} onClick={() => degistir({ haritaTur: n })}>{n}</button>)}
        </div>
        <small className="mk-alan-not">Her oyuncu bu kadar saldırı yapar. 3 tur yaklaşık 15–20 dakika sürer.</small>
      </div>
      <div className="mk-alan">
        <span className="mk-alan-ad">Bot gücü</span>
        <div className="mk-dilim" role="radiogroup" aria-label="Bot gücü">
          {([['kolay', 'Kolay'], ['orta', 'Orta'], ['zor', 'Zor']] as const).map(([v, ad]) => <button key={v} type="button" role="radio" aria-checked={guc === v} disabled={kilitli} className={guc === v ? 'is-on' : ''} onClick={() => degistir({ botZorluk: v })}>{ad}</button>)}
        </div>
      </div>
    </>
  );
}
