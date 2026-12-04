/** Emoji Bilmece, Tahmin Yarışı, Yalancı ve Kelime Bulmaca ayarları (kurulum ve lobi) */
import type { OdaAyar, OyunTur } from '../../services/masa/tipler';
import { BotGucu, Dilim } from './Dilim';
import { KIP_AYAR, MINIK_TURLER, TUR_BILGI } from '../../minik/tipler';

export const YENI_OYUN: OyunTur[] = ['emoji', 'yakin', 'blof', 'kelimeavi', 'minik'];

type Degistir = (a: Partial<OdaAyar>) => void;

export default function YeniOyunAyar({ tur, ayar, degistir, kilitli }: { tur: OyunTur; ayar: Partial<OdaAyar>; degistir: Degistir; kilitli?: boolean }) {
  return (
    <>
      {tur === 'emoji' && <Dilim ad="Bilmece sayısı" secenek={[[10, '10'], [15, '15'], [20, '20']]} deger={ayar.emojiTur || 10} sec={(v) => degistir({ emojiTur: v })} kilitli={kilitli} not="Her bilmece için 45 sn; süre ilerledikçe harfler açılır." />}
      {tur === 'yakin' && <>
        <Dilim ad="Soru sayısı" secenek={[[10, '10'], [15, '15'], [20, '20']]} deger={ayar.yakinSoru || 10} sec={(v) => degistir({ yakinSoru: v })} kilitli={kilitli} not="Son soru çift puandır." />
        <Dilim ad="Süre" secenek={[[15, '15 sn'], [20, '20 sn'], [30, '30 sn']]} deger={ayar.yakinSure || 20} sec={(v) => degistir({ yakinSure: v })} kilitli={kilitli} />
      </>}
      {tur === 'minik' && <>
        <Dilim ad="Kip" secenek={(['duello', 'hizli', 'hayatta', 'deneme1', 'deneme2', 'deneme3', 'gunun'] as const).map((k) => [k, KIP_AYAR[k].ad] as const)} deger={(ayar.minikKip as 'duello') || 'duello'} sec={(v) => degistir({ minikKip: v })} kilitli={kilitli} not={KIP_AYAR[(ayar.minikKip as 'duello') || 'duello']?.not} />
        {!String(ayar.minikKip || '').startsWith('deneme') && ayar.minikKip !== 'gunun' && <>
          <Dilim ad="Soru türü" secenek={[['karisik', '🎲 Karışık'] as const, ...MINIK_TURLER.map((t) => [t, `${TUR_BILGI[t].emoji} ${TUR_BILGI[t].ad}`] as const)]} deger={ayar.minikMod || 'karisik'} sec={(v) => degistir({ minikMod: v })} kilitli={kilitli} />
          <Dilim ad="Zorluk" secenek={[[1, '⭐ Kolay'], [2, '⭐⭐ Orta'], [3, '⭐⭐⭐ Zor']]} deger={ayar.minikZorluk || 1} sec={(v) => degistir({ minikZorluk: v })} kilitli={kilitli} />
        </>}
      </>}
      {tur === 'kelimeavi' && <>
        <Dilim ad="Izgara" secenek={[[4, '4×4'], [5, '5×5']]} deger={ayar.avBoyut === 5 ? 5 : 4} sec={(v) => degistir({ avBoyut: v })} kilitli={kilitli} />
        <Dilim ad="Tur süresi" secenek={[[60, '60 sn'], [90, '90 sn'], [120, '120 sn']]} deger={ayar.avSure || 90} sec={(v) => degistir({ avSure: v })} kilitli={kilitli} />
        <Dilim ad="Tur sayısı" secenek={[[1, '1'], [2, '2'], [3, '3']]} deger={ayar.avTur || 2} sec={(v) => degistir({ avTur: v })} kilitli={kilitli} not="Her turda yeni bir ızgara." />
        <Dilim ad="Ortak kelime" secenek={[[true, '0 puan (klasik)'], [false, 'Herkese puan']]} deger={ayar.avTekil !== false} sec={(v) => degistir({ avTekil: v })} kilitli={kilitli}
          not={ayar.avTekil !== false ? 'Birden çok oyuncunun bulduğu kelime kimseye puan getirmez: herkesin göremediğini bul!' : 'Bulduğun her kelime puan getirir.'} />
      </>}
      <BotGucu tur={tur} ayar={ayar} degistir={degistir} kilitli={kilitli} />
    </>
  );
}
