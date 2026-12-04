/**
 * Oyun kurulumu (oyun sayfasında gömülü): biçim (bota karşı / arkadaşlarla), kısa "nasıl oynanır", o oyunda gerçekten
 * işe yarayan ayarlar (sık olmayanlar "Diğer ayarlar" altında) ve ne olacağını söyleyen başlat düğmesi.
 */
import { useEffect, useState } from 'react';
import { Bot, ChevronDown, Play, Users } from 'lucide-react';
import { EL_SECENEK, unoModTanim, unoOyuncuUygun, type OdaAyar, type OyunTur, type UnoMod } from '../../services/masa/tipler';
import { TahtaAyar, tahtaMi } from './tahta/ortak';
import { OyunModu, UnoModu } from './ModSecici';
import TabuAyar from './tabu/TabuAyar';
import CizbilAyar from './cizbil/CizbilAyar';
import BilgiAyar from './bilgi/BilgiAyar';
import HaritaAyar from './harita/HaritaAyar';
import YabanciAyar from './yabanci/YabanciAyar';
import KelimeAyar from './kelimezinciri/KelimeAyar';
import KurtAyar from './kurtgecesi/KurtAyar';
import IsimAyar from './isimsehir/IsimAyar';
import YeniOyunAyar, { YENI_OYUN } from './YeniOyunAyar';
import { ASISTANLI, AYRI_BOT_GUCU, BotGucu, Dilim } from './Dilim';
import { OZET } from './MasaLobi';
import type { KuralSekme } from './MasaKurallar';
import { profilOku } from '../../services/auth';
import { ayarKaydet } from '../../hesap/depo';
import KurulumSahne from './KurulumSahne';
import { oyunBul } from '../../vitrin/katalog';
import '../../styles/masa/lobi.css';
import '../../styles/masa/kurulum-sahne.css';

const BOT_SECENEK: Record<OyunTur, number[]> = { yedili: [1, 2, 3, 4, 5], takim: [1, 3, 5], yuzbir: [1, 2, 3], uno: [1, 2, 3, 4, 5, 6, 7], go: [1], cizgi: [1], xox: [1], remi: [1, 2, 3], kastet: [1, 2, 3], duz: [1, 2, 3], pisti: [1, 3], domino: [1, 2, 3], tabu: [], cizbil: [], bilgi: [1, 2, 3, 4, 5, 6, 7, 8, 9], harita: [1, 2, 3], yabanci: [], isimsehir: [], zincir: [], tavla: [1], batak: [1, 2, 3], kelimezinciri: [1, 2, 3, 4, 5], kurtgecesi: [3, 4, 5, 6, 7], dortbagla: [1], mangala: [1], sayi: [1], king: [3], gozkarari: [1, 2, 3, 4, 5, 6, 7], dama: [1], satranc: [1], sessizsira: [1, 2, 3, 4, 5, 6, 7], frekans: [1, 2, 3, 4, 5, 6, 7, 8, 9], hikaye: [1, 2, 3, 4, 5, 6, 7], kilitli: [], emoji: [1, 2, 3, 4, 5, 6, 7, 8, 9], yakin: [1, 2, 3, 4, 5, 6, 7, 8, 9], blof: [1, 2, 3, 4, 5, 6, 7], kelimeavi: [1, 2, 3, 4, 5], minik: [0, 1, 2, 3, 4, 5, 6, 7], agac: [1, 2, 3], hediye: [1, 2, 3], atessu: [1] };
const BOT_VARSAYILAN: Record<OyunTur, number> = { yedili: 2, takim: 3, yuzbir: 3, uno: 3, go: 1, cizgi: 1, xox: 1, remi: 1, kastet: 3, duz: 3, pisti: 1, domino: 1, tabu: 0, cizbil: 0, bilgi: 3, harita: 2, yabanci: 0, isimsehir: 0, zincir: 0, tavla: 1, batak: 3, kelimezinciri: 2, kurtgecesi: 5, dortbagla: 1, mangala: 1, sayi: 1, king: 3, gozkarari: 2, dama: 1, satranc: 1, sessizsira: 1, frekans: 2, hikaye: 2, kilitli: 0, emoji: 3, yakin: 3, blof: 3, kelimeavi: 2, minik: 1, agac: 1, hediye: 1, atessu: 1 };
/** El sayısının anlamlı olduğu (maç birden çok elden oluşan) oyunlar: tek oturumluk oyunlarda gizlenir */
const ELSIZ: readonly OyunTur[] = ['king'];
const HEDEFLER: Partial<Record<OyunTur, number[]>> = { pisti: [101, 151], domino: [100, 200], tavla: [3, 5, 7] };
const botSecenekBul = (t: OyunTur, m: UnoMod) => (t === 'uno' ? BOT_SECENEK.uno.filter((b) => !unoOyuncuUygun(m, b + 1)) : BOT_SECENEK[t]);

interface Secim { kip: 'arkadas' | 'bot'; botN: number; elN: number; tahta: Partial<OdaAyar>; asistan: boolean; unoMod: UnoMod; tasN: 7 | 14; hedef?: number; esli?: boolean }

export type KurFn = (tur: OyunTur, botSayisi: number, ayar?: Partial<OdaAyar>) => void;

/** "Nasıl oynanır": ilk ziyarette açık, sonra kapalı gelir (oyun başına localStorage) */
function NasilOynanir({ tur }: { tur: OyunTur }) {
  const anahtar = `nasil-goruldu:${tur}`;
  const [acik] = useState(() => { try { return !localStorage.getItem(anahtar); } catch { return true; } });
  useEffect(() => { try { localStorage.setItem(anahtar, '1'); } catch { /* gizli kip */ } }, [anahtar]);
  const adimlar = OZET[tur]?.slice(0, 3) || [];
  if (!adimlar.length) return null;
  return (
    <details className="mk-nasil" open={acik}>
      <summary><span>Nasıl oynanır?</span><ChevronDown size={18} aria-hidden="true" /></summary>
      <ol>{adimlar.map((a) => <li key={a}>{a}</li>)}</ol>
    </details>
  );
}

export default function OyunKurulum({ tur, kur, kurallarAc, bekle, ilkKip, onAyar }: {
  tur: OyunTur; kur: KurFn; kurallarAc: (s?: KuralSekme) => void; bekle?: boolean; ilkKip?: 'arkadas' | 'bot'; onAyar?: Partial<OdaAyar>;
}) {
  // Hesapta saklanan son seçim (ayarlar.oyun[tur]) varsayılanların yerine geçer
  const son = ((profilOku()?.ayarlar?.oyun as Record<string, Partial<Secim>> | undefined)?.[tur]) || {};
  const botYok = !BOT_SECENEK[tur].length;
  const [kip, setKip] = useState<'arkadas' | 'bot'>(botYok ? 'arkadas' : ilkKip || son.kip || 'bot');
  const [botN, setBotN] = useState(BOT_SECENEK[tur].includes(son.botN as number) ? son.botN! : BOT_VARSAYILAN[tur]);
  const [elN, setElN] = useState<number>((EL_SECENEK as readonly number[]).includes(son.elN as number) ? son.elN! : 3);
  const [ayar, setAyar] = useState<Partial<OdaAyar>>({ ...(son.tahta || {}), ...(onAyar || {}) });
  const [asistan, setAsistan] = useState(son.asistan ?? true);
  const [unoMod, setUnoMod] = useState<UnoMod>(son.unoMod || 'klasik');
  const [esli, setEsli] = useState(son.esli === true);
  const [tasN, setTasN] = useState<7 | 14>(son.tasN === 14 ? 14 : 7);
  const [hedef, setHedef] = useState<number>(HEDEFLER[tur]?.includes(son.hedef as number) ? son.hedef! : 0);
  const botSecenek = botSecenekBul(tur, unoMod);
  const degistir = (a: Partial<OdaAyar>) => setAyar((x) => ({ ...x, ...a }));
  const bot = kip === 'bot' && !botYok;

  // Uno: geçersiz kalan bot sayısı en yakın geçerliye çekilir (Takım: 4/6/8 toplam, Express: en çok 6)
  useEffect(() => {
    if (tur !== 'uno') return;
    const s = botSecenekBul('uno', unoMod);
    if (s.length && !s.includes(botN)) setBotN(s.reduce((en, b) => (Math.abs(b - botN) < Math.abs(en - botN) ? b : en)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unoMod, tur]);

  const baslat = () => {
    const eski = (profilOku()?.ayarlar?.oyun as Record<string, unknown>) || {};
    ayarKaydet({ oyun: { ...eski, [tur]: { kip, botN, elN, tahta: ayar, asistan, unoMod, tasN, hedef, esli } satisfies Secim } });
    if (!bot) { kur(tur, 0, ayar); return; }
    kur(tur, botN || -1, { ...ayar, elSayisi: elN, asistan, unoMod, tasSayisi: tasN, ...(tur === 'pisti' ? { pistiHedef: hedef } : tur === 'domino' ? { dominoHedef: hedef } : tur === 'tavla' ? { tavlaHedef: hedef } : tur === 'batak' ? { batakEsli: botN === 3 && esli } : {}) });
  };

  const tek = botN === 1 && botSecenek.length <= 1;
  const dugme = !bot ? 'Masayı kur ve kodu paylaş' : botN === 0 ? 'Tek başına başla' : tur === 'atessu' ? 'Aynı ekranda başla' : tek ? 'Bota karşı başla' : `${botN} botla başla`;

  // Bota karşı: önemli ayarlar üstte, sık değişmeyenler "Diğer ayarlar"da
  const diger = bot ? [
    !ELSIZ.includes(tur) && <Dilim<number> key="el" ad="Kaç el" deger={elN} sec={setElN}
      secenek={EL_SECENEK.map((n) => [n, n === 0 ? 'Bitirene dek' : String(n), n === 0 ? 'sen bitirene dek sürer.' : `${n} el sonunda en çok puanı olan kazanır.`] as const)} />,
    HEDEFLER[tur] && <Dilim<number> key="hedef" ad="Hedef puan" deger={hedef} sec={setHedef}
      secenek={[0, ...HEDEFLER[tur]!].map((n) => [n, n === 0 ? 'Yok' : String(n), n === 0 ? 'maç seçilen el sayısıyla biter.' : `${n} puana ilk ulaşan maçı kazanır.`] as const)} />,
    tur === 'takim' && botN <= 3 && <Dilim<7 | 14> key="tas" ad="Kişi başı taş" deger={tasN} sec={setTasN} secenek={[[7, '7 taş'], [14, '14 taş']] as const} />,
    ASISTANLI.includes(tur) && <OyunModu key="mod" tur={tur} asistan={asistan} sec={setAsistan} />,
  ].filter(Boolean) : [];

  return (
    <div className={`mk mk-kurulum vt-kurulum is-t-${tur}`}>
      {!botYok && (
        <div className="mk-secim" role="radiogroup" aria-label="Oyun biçimi">
          <button type="button" role="radio" aria-checked={kip === 'bot'} className={kip === 'bot' ? 'is-on' : ''} onClick={() => setKip('bot')}>
            <Bot size={22} aria-hidden="true" /><b>{tur === 'atessu' ? 'Aynı ekranda iki kişi' : 'Bota karşı'}</b><span>{tur === 'atessu' ? 'Tablet ya da PC: iki kişi tek cihazda.' : 'Hemen başlar, botlar oturur.'}</span>
          </button>
          <button type="button" role="radio" aria-checked={kip === 'arkadas'} className={kip === 'arkadas' ? 'is-on' : ''} onClick={() => setKip('arkadas')}>
            <Users size={22} aria-hidden="true" /><b>Arkadaşlarla</b><span>Masa kur, kodu paylaş.</span>
          </button>
        </div>
      )}

      <NasilOynanir tur={tur} />
      <KurulumSahne tur={tur} kip={bot ? 'bot' : 'arkadas'} botN={botN} esli={esli} renk={oyunBul(tur)?.renk} />

      {botYok && (
        <>
          <p className="mk-alan-not">{tur === 'kilitli' ? 'Bot yok: herkes farklı ipucu parçası görür, konuşarak çözersiniz. 2–6 kişi.' : 'Arkadaşlarla oynanır: masayı kur, kodu paylaş. 2 kişiyle de olur.'}</p>
          {tur === 'tabu' && <TabuAyar ayar={ayar} degistir={degistir} />}
          {tur === 'isimsehir' && <IsimAyar ayar={ayar} degistir={degistir} />}
          {tur === 'yabanci' && <YabanciAyar ayar={ayar} degistir={degistir} />}
          {tur === 'cizbil' && <CizbilAyar ayar={ayar} degistir={degistir} />}
        </>
      )}

      {bot && (
        <>
          {botSecenek.length > 1 && <Dilim<number> ad="Bot sayısı" deger={botN} sec={setBotN}
            secenek={botSecenek.map((n) => [n, String(n)] as const)}
            not={tur === 'uno' && botSecenek.length < BOT_SECENEK.uno.length ? (unoModTanim(unoMod).cift ? `${unoModTanim(unoMod).ad}: ikişerli takımlar, ${(botN + 1) / 2} takım.` : `${unoModTanim(unoMod).ad} en çok ${unoModTanim(unoMod).enCok} oyuncuyla oynanır.`)
              : tur === 'takim' ? 'Takımlar eşit olsun diye bot sayısı tektir; ortağın da bot olur.' : botN === 0 ? 'Tek başına oynarsın.' : `Masada sen ve ${botN} bot: ${botN + 1} kişi.`} />}
          {AYRI_BOT_GUCU.includes(tur) && <BotGucu tur={tur} ayar={ayar} degistir={degistir} />}
          {tur === 'batak' && botN === 3 && <Dilim<boolean> ad="Oyun" deger={esli} sec={setEsli}
            secenek={[[false, 'Tekli', 'herkes kendi için oynar.'], [true, 'Eşli', 'karşındaki bot ortağın; ihalede ikinizin aldığı el sayılır.']] as const} />}
          {tahtaMi(tur) && <TahtaAyar tur={tur} ayar={ayar} degistir={degistir} />}
          {tur === 'harita' && <HaritaAyar ayar={ayar} degistir={degistir} />}
          {tur === 'bilgi' && <BilgiAyar ayar={ayar} degistir={degistir} />}
          {tur === 'kelimezinciri' && <KelimeAyar ayar={ayar} degistir={degistir} />}
          {tur === 'kurtgecesi' && <KurtAyar ayar={ayar} degistir={degistir} />}
          {YENI_OYUN.includes(tur) && <YeniOyunAyar tur={tur} ayar={ayar} degistir={degistir} />}
          {tur === 'uno' && <UnoModu mod={unoMod} sec={setUnoMod} kurallarAc={(m) => kurallarAc(`uno:${m}`)} />}
          {!!diger.length && (
            <details className="mk-diger">
              <summary>Diğer ayarlar <small>{[!ELSIZ.includes(tur) && `${elN === 0 ? 'bitirene dek' : `${elN} el`}`, ASISTANLI.includes(tur) && (asistan ? 'yardımlı' : 'yardımsız'), HEDEFLER[tur] && (hedef ? `hedef ${hedef}` : '')].filter(Boolean).join(' · ')}</small></summary>
              {diger}
            </details>
          )}
        </>
      )}
      {!bot && !botYok && <p className="mk-alan-not">Arkadaşların kodla ya da bağlantıyla katılır. Ayarları lobide birlikte seçersiniz; boş koltuğa bot da ekleyebilirsin.</p>}

      <div className="vt-kurulum-alt">
        <button type="button" className="mk-dugme is-ana is-buyuk" onClick={baslat} disabled={bekle}>{bot ? <Play size={18} aria-hidden="true" /> : <Users size={18} aria-hidden="true" />} {dugme}</button>
      </div>
    </div>
  );
}
