/** Kurt Adam ayarı: gündüz tartışma süresi */
import type { OdaAyar } from '../../../services/masa/tipler';
import { Dilim } from '../Dilim';

export default function KurtAyar({ ayar, degistir, kilitli }: { ayar: Partial<OdaAyar>; degistir: (a: Partial<OdaAyar>) => void; kilitli?: boolean }) {
  return (
    <Dilim ad="Gündüz tartışması" deger={ayar.kurtSure || 90} sec={(v) => degistir({ kurtSure: v })} kilitli={kilitli}
      secenek={[[60, '60 sn', 'Hızlı oyun; kısa konuşma. Çoğunluk isterse oylamaya hemen geçilir.'], [90, '90 sn', 'Önerilen; herkese söz düşer. Çoğunluk isterse oylamaya hemen geçilir.'], [120, '120 sn', 'Uzun tartışma, kalabalık masalar için. Çoğunluk isterse oylamaya hemen geçilir.']]} />
  );
}
