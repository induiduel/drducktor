/** Tabu ayarları (kurulum ve lobi): kip, tur süresi, takım başına anlatım sayısı */
import { Keyboard, Mic } from 'lucide-react';
import type { OdaAyar } from '../../../services/masa/tipler';

export default function TabuAyar({ ayar, degistir, kilitli }: { ayar: Partial<OdaAyar>; degistir: (a: Partial<OdaAyar>) => void; kilitli?: boolean }) {
  const kip = ayar.tabuKip || 'yazili', sure = ayar.tabuSure || 60, tur = ayar.tabuTur || 3;
  return (
    <>
      <div className="mk-alan">
        <span className="mk-alan-ad">Anlatım</span>
        <div className="mk-secim" role="radiogroup" aria-label="Anlatım biçimi">
          <button type="button" role="radio" aria-checked={kip === 'yazili'} className={kip === 'yazili' ? 'is-on' : ''} disabled={kilitli} onClick={() => degistir({ tabuKip: 'yazili' })}>
            <Keyboard size={22} /><b>Yazılı</b><span>Anlatıcı ipucu yazar; yasak kelime kendiliğinden yakalanır.</span>
          </button>
          <button type="button" role="radio" aria-checked={kip === 'sesli'} className={kip === 'sesli' ? 'is-on' : ''} disabled={kilitli} onClick={() => degistir({ tabuKip: 'sesli' })}>
            <Mic size={22} /><b>Sesli</b><span>Aynı odada ya da sesli aramada anlat; karşı takım “Tabu!” basar.</span>
          </button>
        </div>
      </div>
      <div className="mk-alan">
        <span className="mk-alan-ad">Tur süresi</span>
        <div className="mk-dilim" role="radiogroup" aria-label="Tur süresi">
          {[60, 90, 120].map((n) => <button key={n} type="button" role="radio" aria-checked={sure === n} disabled={kilitli} className={sure === n ? 'is-on' : ''} onClick={() => degistir({ tabuSure: n })}>{n} sn</button>)}
        </div>
      </div>
      <div className="mk-alan">
        <span className="mk-alan-ad">Takım başına anlatım</span>
        <div className="mk-dilim" role="radiogroup" aria-label="Takım başına anlatım">
          {[2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={tur === n} disabled={kilitli} className={tur === n ? 'is-on' : ''} onClick={() => degistir({ tabuTur: n })}>{n}</button>)}
        </div>
        <small className="mk-alan-not">Anlatıcı her turda sırayla değişir. Pas hakkı tur başına 3.</small>
      </div>
    </>
  );
}
