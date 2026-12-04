/** Casus ayarları: kelime paketi ve ipucu turu */
import type { OdaAyar } from '../../../services/masa/tipler';
import { YABANCI_PAKETLER } from '../../../services/masa/motor/yabanciKelime';
import { Dilim } from '../Dilim';

export default function YabanciAyar({ ayar, degistir, kilitli }: { ayar: Partial<OdaAyar>; degistir: (a: Partial<OdaAyar>) => void; kilitli?: boolean }) {
  return (
    <>
      <Dilim ad="Kelime paketi" deger={ayar.yabanciPaket || 'mekan'} sec={(v) => degistir({ yabanciPaket: v })} kilitli={kilitli}
        secenek={YABANCI_PAKETLER.map((p) => [p.id, p.ad] as const)} />
      <Dilim ad="İpucu turu" deger={ayar.yabanciTur || 2} sec={(v) => degistir({ yabanciTur: v })} kilitli={kilitli}
        secenek={[[1, '1', 'Herkes 1 ipucu yazar, sonra oylama. Casusun saklanması kolay.'], [2, '2', 'Herkes 2 ipucu yazar, sonra oylama. Önerilen.'], [3, '3', 'Herkes 3 ipucu yazar, sonra oylama. Casus zor saklanır.']]} />
    </>
  );
}
