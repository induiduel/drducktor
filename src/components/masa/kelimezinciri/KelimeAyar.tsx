/** Kelime Zinciri ayarları: konu, can ve başlangıç süresi */
import { KELIME_KONULARI, type OdaAyar } from '../../../services/masa/tipler';
import { Dilim } from '../Dilim';

export default function KelimeAyar({ ayar, degistir, kilitli }: { ayar: Partial<OdaAyar>; degistir: (a: Partial<OdaAyar>) => void; kilitli?: boolean }) {
  return (
    <>
      <Dilim ad="Konu" sinif="kz-konular" deger={ayar.kelimeKonu || ''} sec={(v) => degistir({ kelimeKonu: v })} kilitli={kilitli}
        secenek={[['', '🔤 Serbest', 'Türkçede kullanılan her kelime geçer.'], ...KELIME_KONULARI.map((k) => [k.id, `${k.ikon} ${k.ad}`, `Her kelime bu konudan olmalı; listede olmayanı öbür oyuncular oylar.`] as const)]} />
      <Dilim ad="Can" deger={ayar.kelimeCan || 2} sec={(v) => degistir({ kelimeCan: v })} kilitli={kilitli}
        secenek={[[1, '1', 'İlk hatada elenirsin.'], [2, '2', 'Önerilen.'], [3, '3', 'Hata payı geniş.']]} />
      <Dilim ad="Başlangıç süresi" deger={ayar.kelimeSure || 15} sec={(v) => degistir({ kelimeSure: v })} kilitli={kilitli}
        secenek={[[20, '20 sn'], [15, '15 sn'], [10, '10 sn']]} not="Her tam turda 1 saniye kısalır (en az 6 sn)." />
    </>
  );
}
