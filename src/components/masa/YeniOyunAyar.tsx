/** Emoji Bilmece, Kim Daha Yakın?, Blöf, Kelime Avı ve Zekâ Soruları ayarları (kurulum ve lobi) */
import type { OdaAyar, OyunTur } from '../../services/masa/tipler';
import MinikAyar from '../minik/MinikAyar';

export const YENI_OYUN: OyunTur[] = ['emoji', 'yakin', 'blof', 'kelimeavi', 'minik'];

type Degistir = (a: Partial<OdaAyar>) => void;

function Dilim<T extends string | number | boolean>({ ad, secenek, deger, sec, kilitli, not }: {
  ad: string; secenek: readonly (readonly [T, string])[]; deger: T; sec: (v: T) => void; kilitli?: boolean; not?: string;
}) {
  return (
    <div className="mk-alan">
      <span className="mk-alan-ad">{ad}</span>
      <div className="mk-dilim" role="radiogroup" aria-label={ad}>
        {secenek.map(([v, yazi]) => <button key={String(v)} type="button" role="radio" aria-checked={deger === v} disabled={kilitli} className={deger === v ? 'is-on' : ''} onClick={() => sec(v)}>{yazi}</button>)}
      </div>
      {not && <small className="mk-alan-not">{not}</small>}
    </div>
  );
}

const BOT_NOT: Record<string, string> = {
  emoji: 'Botlar bilmecelerin bir kısmını bilir; güçlü bot daha çok ve daha hızlı bilir.',
  yakin: 'Botların tahmini doğruya gücüne göre yakındır.',
  blof: 'Güçlü bot daha sık blöf yapar ve kart sayarak daha isabetli itiraz eder.',
  minik: 'Botlar da çocuk gibi bazen yanılır; güçlü bot daha çok bilir.',
  kelimeavi: 'Botlar ızgarada sözlükten kelime arar; güçlü bot daha çok ve daha uzun kelime bulur.',
};

export default function YeniOyunAyar({ tur, ayar, degistir, kilitli }: { tur: OyunTur; ayar: Partial<OdaAyar>; degistir: Degistir; kilitli?: boolean }) {
  return (
    <>
      {tur === 'emoji' && <Dilim ad="Bilmece sayısı" secenek={[[10, '10'], [15, '15'], [20, '20']]} deger={ayar.emojiTur || 10} sec={(v) => degistir({ emojiTur: v })} kilitli={kilitli} not="Her bilmece için 45 sn; süre ilerledikçe harfler açılır." />}
      {tur === 'yakin' && <>
        <Dilim ad="Soru sayısı" secenek={[[10, '10'], [15, '15'], [20, '20']]} deger={ayar.yakinSoru || 10} sec={(v) => degistir({ yakinSoru: v })} kilitli={kilitli} not="Son soru çift puandır." />
        <Dilim ad="Süre" secenek={[[15, '15 sn'], [20, '20 sn'], [30, '30 sn']]} deger={ayar.yakinSure || 20} sec={(v) => degistir({ yakinSure: v })} kilitli={kilitli} />
      </>}
      {tur === 'minik' && <MinikAyar ayar={ayar} degistir={degistir} kilitli={kilitli} />}
      {tur === 'kelimeavi' && <>
        <Dilim ad="Izgara" secenek={[[4, '4×4'], [5, '5×5']]} deger={ayar.avBoyut === 5 ? 5 : 4} sec={(v) => degistir({ avBoyut: v })} kilitli={kilitli} />
        <Dilim ad="Tur süresi" secenek={[[60, '60 sn'], [90, '90 sn'], [120, '120 sn']]} deger={ayar.avSure || 90} sec={(v) => degistir({ avSure: v })} kilitli={kilitli} />
        <Dilim ad="Tur sayısı" secenek={[[1, '1'], [2, '2'], [3, '3']]} deger={ayar.avTur || 2} sec={(v) => degistir({ avTur: v })} kilitli={kilitli} not="Her turda yeni bir ızgara." />
        <Dilim ad="Ortak kelime" secenek={[[true, '0 puan (klasik)'], [false, 'Herkese puan']]} deger={ayar.avTekil !== false} sec={(v) => degistir({ avTekil: v })} kilitli={kilitli}
          not={ayar.avTekil !== false ? 'Birden çok oyuncunun bulduğu kelime kimseye puan getirmez: herkesin göremediğini bul!' : 'Bulduğun her kelime puan getirir.'} />
      </>}
      <Dilim ad="Bot gücü" secenek={[['kolay', 'Kolay'], ['orta', 'Orta'], ['zor', 'Zor']] as const} deger={ayar.botZorluk || 'orta'} sec={(v) => degistir({ botZorluk: v })} kilitli={kilitli} not={BOT_NOT[tur]} />
    </>
  );
}
