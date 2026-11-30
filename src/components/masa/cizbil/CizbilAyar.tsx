/** Çiz Bil ayarları (kurulum ve lobi): çizim süresi, herkes kaç kez çizer, kelime zorluğu */
import type { OdaAyar } from '../../../services/masa/tipler';

export default function CizbilAyar({ ayar, degistir, kilitli }: { ayar: Partial<OdaAyar>; degistir: (a: Partial<OdaAyar>) => void; kilitli?: boolean }) {
  const sure = ayar.cizSure || 80, tur = ayar.cizTur || 2, zor = ayar.cizZorluk || 'karisik';
  const dilim = <T extends string | number>(ad: string, secenek: readonly (readonly [T, string])[], deger: T, sec: (v: T) => void, not?: string) => (
    <div className="mk-alan">
      <span className="mk-alan-ad">{ad}</span>
      <div className="mk-dilim" role="radiogroup" aria-label={ad}>
        {secenek.map(([v, etiket]) => <button key={String(v)} type="button" role="radio" aria-checked={deger === v} disabled={kilitli} className={deger === v ? 'is-on' : ''} onClick={() => sec(v)}>{etiket}</button>)}
      </div>
      {not && <small className="mk-alan-not">{not}</small>}
    </div>
  );
  return (
    <>
      {dilim('Çizim süresi', [[60, '60 sn'], [80, '80 sn'], [100, '100 sn']] as const, sure, (v) => degistir({ cizSure: v }))}
      {dilim('Herkes kaç kez çizer', [[1, '1'], [2, '2'], [3, '3']] as const, tur, (v) => degistir({ cizTur: v }))}
      {dilim('Kelimeler', [['karisik', 'Karışık'], ['kolay', 'Kolay'], ['orta', 'Orta'], ['zor', 'Zor']] as const, zor, (v) => degistir({ cizZorluk: v }),
        zor === 'karisik' ? 'Çizer her turda bir kolay, bir orta, bir zor kelime arasından seçer; zor kelime 1,5 kat puan.' : undefined)}
    </>
  );
}
