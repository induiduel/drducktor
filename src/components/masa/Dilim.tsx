/**
 * Ortak ayar denetimi: etiketli dilimli seçici + seçili değerin canlı açıklaması ("Bot gücü — Orta: ara sıra hata yapar").
 * Kurulum (oyun sayfası) ve lobi aynı bileşeni kullanır; böylece iki yerde de ayarlar aynı görünür ve aynı dille anlatılır.
 */
import React from 'react';
import type { BotZorluk, OdaAyar, OyunTur } from '../../services/masa/tipler';

/** Seçenek: [değer, düğme yazısı, seçilince altta görünen kısa açıklama] */
export type DilimSecenek<T> = readonly [T, React.ReactNode, string?];

export function Dilim<T extends string | number | boolean>({ ad, secenek, deger, sec, kilitli, not, sinif }: {
  ad: string; secenek: readonly DilimSecenek<T>[]; deger: T; sec: (v: T) => void; kilitli?: boolean;
  /** Seçeneğin kendi açıklaması yoksa gösterilen genel not */
  not?: React.ReactNode; sinif?: string;
}) {
  const secili = secenek.find(([v]) => v === deger);
  const aciklama = secili?.[2];
  return (
    <div className="mk-alan">
      <span className="mk-alan-ad">{ad}</span>
      <div className={`mk-dilim${sinif ? ` ${sinif}` : ''}`} role="radiogroup" aria-label={ad}>
        {secenek.map(([v, yazi]) => (
          <button key={String(v)} type="button" role="radio" aria-checked={deger === v} disabled={kilitli} className={deger === v ? 'is-on' : ''} onClick={() => sec(v)}>{yazi}</button>
        ))}
      </div>
      {aciklama ? <small className="mk-alan-not" aria-live="polite"><b>{typeof secili?.[1] === 'string' || typeof secili?.[1] === 'number' ? secili[1] : ''}</b>{typeof secili?.[1] === 'string' || typeof secili?.[1] === 'number' ? ' — ' : ''}{aciklama}</small>
        : not ? <small className="mk-alan-not">{not}</small> : null}
    </div>
  );
}

type GucNot = Record<BotZorluk, string>;
const GENEL: GucNot = { kolay: 'sık hata yapar; öğrenmek için.', orta: 'ara sıra hata yapar; yenilebilir.', zor: 'az hata yapar; en güçlü hâli.' };
const KART: GucNot = { kolay: 'kartları saymaz, sık yanlış atar.', orta: 'çıkan kartları kabaca izler.', zor: 'kart sayar, en iyi hamleyi arar.' };

/** Her oyunun bot gücü anlatımı: "Zor" her oyunda aynı anlama gelmez (XOX 3×3'te yenilmez, satrançta değil) */
const BOT_GUC: Partial<Record<OyunTur, GucNot>> = {
  xox: { kolay: 'çoğu zaman rastgele oynar.', orta: 'kazanan hamleyi görür, ara sıra savunmayı kaçırır.', zor: 'hata yapmaz; 3×3’te yenilmez, büyük tahtada çok güçlü.' },
  satranc: { kolay: 'yakın hamleye bakar, taş bırakır.', orta: 'birkaç hamle ileriyi hesaplar, ara sıra hata yapar.', zor: 'derin hesaplar; ciddi rakip.' },
  dama: { kolay: 'zorunlu almayı yapar, ötesini pek düşünmez.', orta: 'birkaç hamle ileriyi hesaplar.', zor: 'derin hesaplar; taş vermemeye çalışır.' },
  go: { kolay: 'grupları sık tehlikeye atar.', orta: 'basit almaları ve kaçışları görür.', zor: 'alan ve grup sağlığını birlikte tartar.' },
  dortbagla: { kolay: 'üçlü dizileri sık kaçırır.', orta: 'tehlikeyi çoğu zaman görür.', zor: 'birkaç hamle ileriyi hesaplar; zor yenilir.' },
  mangala: { kolay: 'taşları rastgele dağıtır.', orta: 'kapma ve ek hamle fırsatlarını görür.', zor: 'ileriyi hesaplar, hazinesini korur.' },
  sayi: { kolay: 'ipuçlarını yarım kullanır; uzun sürer.', orta: 'ipuçlarının çoğunu kullanır.', zor: 'bütün ipuçlarını kullanır; birkaç tahminde bulur.' },
  tavla: { kolay: 'pulları açıkta bırakır, kapı kurmaz.', orta: 'kırmayı ve kapıyı görür.', zor: 'zar olasılıklarını tartar; açık pul vermez.' },
  batak: { kolay: 'ihaleyi kabaca söyler.', orta: 'elini sayıp makul ihale verir.', zor: 'kart sayar, ihalesini sık tutturur.' },
  king: KART, pisti: KART,
  gozkarari: { kolay: 'ortak simgeyi yavaş bulur.', orta: 'insan hızında bulur.', zor: 'çok hızlı bulur.' },
  kelimezinciri: { kolay: 'kısa ve bilinen kelimeler söyler, sık takılır.', orta: 'çoğu harfte kelime bulur.', zor: 'zor harflerde de kelime bulur.' },
  bilgi: { kolay: 'sorulara sık yanlış cevap verir.', orta: 'kolay soruları bilir, zorlarda yanılır.', zor: 'çoğu soruyu bilir; sayısal tahmini yakındır.' },
  harita: { kolay: 'sorularda sık yanılır, rastgele saldırır.', orta: 'bilgisi orta, zayıf komşuya saldırır.', zor: 'çoğu soruyu bilir, saldırısını hesaplar.' },
  emoji: { kolay: 'bilmecelerin azını, geç bilir.', orta: 'bilmecelerin yarısını bilir.', zor: 'çoğunu ve hızlı bilir.' },
  yakin: { kolay: 'tahmini doğrudan epey uzak.', orta: 'tahmini doğruya yakın sayılır.', zor: 'tahmini çoğu zaman çok yakın.' },
  blof: { kolay: 'az blöf yapar, rastgele itiraz eder.', orta: 'ara sıra blöf yapar, kart sayar.', zor: 'sık blöf yapar, kart sayarak isabetli itiraz eder.' },
  kelimeavi: { kolay: 'birkaç kısa kelime bulur.', orta: 'orta sayıda kelime bulur.', zor: 'çok ve uzun kelime bulur.' },
  agac: { kolay: 'süsleri çoğu zaman rastgele asar.', orta: 'en çok puan getiren dalı seçer.', zor: 'rakibe kolay sıra ve yıldız bırakmaz.' },
  hediye: { kolay: 'sık rastgele yürür.', orta: 'en değerli yakın hediyeye gider.', zor: 'rakibin daha yakın olduğu hediyeyi bırakır.' },
  minik: { kolay: 'çocuk gibi sık yanılır.', orta: 'çoğu soruyu bilir.', zor: 'neredeyse hep bilir.' },
};
export const botGucNot = (tur: OyunTur, z: BotZorluk) => (BOT_GUC[tur] || GENEL)[z];
/** Bot gücü motorda gerçekten kullanılan oyunlar */
export const BOT_GUCLU: readonly OyunTur[] = ['xox', 'satranc', 'dama', 'go', 'dortbagla', 'mangala', 'sayi', 'tavla', 'batak', 'king', 'pisti', 'gozkarari', 'kelimezinciri', 'bilgi', 'harita', 'emoji', 'yakin', 'blof', 'kelimeavi', 'minik', 'agac', 'hediye'];

export function BotGucu({ tur, ayar, degistir, kilitli }: { tur: OyunTur; ayar: Partial<OdaAyar>; degistir: (a: Partial<OdaAyar>) => void; kilitli?: boolean }) {
  const ad = { kolay: 'Kolay', orta: 'Orta', zor: 'Zor' } as const;
  return (
    <Dilim<BotZorluk> ad="Bot gücü" deger={ayar.botZorluk ?? 'orta'} sec={(v) => degistir({ botZorluk: v })} kilitli={kilitli}
      secenek={(['kolay', 'orta', 'zor'] as const).map((z) => [z, ad[z], `Bot ${botGucNot(tur, z)}`] as const)} />
  );
}

/** Asistanın (ipucu, otomatik dizme, yasal hamle işareti) gerçekten iş gördüğü oyunlar */
export const ASISTANLI: readonly OyunTur[] = ['yedili', 'takim', 'duz', 'yuzbir', 'kastet', 'remi', 'domino', 'uno', 'pisti', 'king', 'batak', 'tavla', 'go'];
/** Bot gücü kendi ayar bileşeninde olmayan, ama motorda kullanılan oyunlar */
export const AYRI_BOT_GUCU: readonly OyunTur[] = ['tavla', 'batak', 'king', 'pisti', 'gozkarari', 'kelimezinciri'];
