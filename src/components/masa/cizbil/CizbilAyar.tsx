/** Kulaktan Kulağa Çiz ayarları: çizim süresi, herkes kaç kez çizer, kelime zorluğu */
import type { OdaAyar } from '../../../services/masa/tipler';
import { Dilim } from '../Dilim';

export default function CizbilAyar({ ayar, degistir, kilitli }: { ayar: Partial<OdaAyar>; degistir: (a: Partial<OdaAyar>) => void; kilitli?: boolean }) {
  return (
    <>
      <Dilim ad="Çizim süresi" deger={ayar.cizSure || 80} sec={(v) => degistir({ cizSure: v })} kilitli={kilitli}
        secenek={[[60, '60 sn', 'Hızlı çizim, daha çok tahmin.'], [80, '80 sn', 'Önerilen.'], [100, '100 sn', 'Ayrıntılı çizime zaman kalır.']]} />
      <Dilim ad="Herkes kaç kez çizer" deger={ayar.cizTur || 2} sec={(v) => degistir({ cizTur: v })} kilitli={kilitli}
        secenek={[[1, '1', 'Kısa oyun.'], [2, '2', 'Önerilen.'], [3, '3', 'Uzun oyun.']]} />
      <Dilim ad="Kelimeler" deger={ayar.cizZorluk || 'karisik'} sec={(v) => degistir({ cizZorluk: v })} kilitli={kilitli}
        secenek={[['karisik', 'Karışık', 'Çizer kolay, orta ve zor arasından seçer; zor kelime 1,5 kat puan.'], ['kolay', 'Kolay', 'Somut, çizmesi kolay kelimeler.'], ['orta', 'Orta', 'Biraz düşündüren kelimeler.'], ['zor', 'Zor', 'Soyut ya da ayrıntılı kelimeler.']]} />
    </>
  );
}
