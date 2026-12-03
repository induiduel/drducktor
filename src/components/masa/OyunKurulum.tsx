/** Oyun kurulumu: biçim (arkadaş/bot), bot sayısı, el, mod, zorluk, tahta ayarı. Oyun sayfasında gömülü çizilir. */
import { useEffect, useState } from 'react';
import { BookOpen, Bot, Users } from 'lucide-react';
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
import YeniOyunAyar from './YeniOyunAyar';
import type { KuralSekme } from './MasaKurallar';
import { profilOku } from '../../services/auth';
import { ayarKaydet } from '../../hesap/depo';
import KurulumSahne from './KurulumSahne';
import { oyunBul } from '../../vitrin/katalog';
import '../../styles/masa/lobi.css';
import '../../styles/masa/kurulum-sahne.css';

const BOT_SECENEK: Record<OyunTur, number[]> = { yedili: [1, 2, 3, 4, 5], takim: [1, 3, 5], yuzbir: [1, 2, 3], uno: [1, 2, 3, 4, 5, 6, 7], go: [1], cizgi: [1], xox: [1], remi: [1, 2, 3], kastet: [1, 2, 3], duz: [1, 2, 3], pisti: [1, 3], domino: [1, 2, 3], tabu: [], cizbil: [], bilgi: [1, 2, 3, 4, 5, 6, 7, 8, 9], harita: [1, 2, 3], yabanci: [], isimsehir: [], zincir: [], tavla: [1], batak: [1, 2, 3], kelimezinciri: [1, 2, 3, 4, 5], kurtgecesi: [3, 4, 5, 6, 7], dortbagla: [1], mangala: [1], sayi: [1], king: [3], gozkarari: [1, 2, 3, 4, 5, 6, 7], dama: [1], satranc: [1], sessizsira: [1, 2, 3, 4, 5, 6, 7], frekans: [1, 2, 3, 4, 5, 6, 7, 8, 9], hikaye: [1, 2, 3, 4, 5, 6, 7], kilitli: [], emoji: [1, 2, 3, 4, 5, 6, 7, 8, 9], yakin: [1, 2, 3, 4, 5, 6, 7, 8, 9], blof: [1, 2, 3, 4, 5, 6, 7], kelimeavi: [1, 2, 3, 4, 5], minik: [0, 1, 2, 3, 4, 5, 6, 7] };
const BOT_VARSAYILAN: Record<OyunTur, number> = { yedili: 2, takim: 3, yuzbir: 3, uno: 3, go: 1, cizgi: 1, xox: 1, remi: 1, kastet: 3, duz: 3, pisti: 1, domino: 1, tabu: 0, cizbil: 0, bilgi: 3, harita: 2, yabanci: 0, isimsehir: 0, zincir: 0, tavla: 1, batak: 3, kelimezinciri: 2, kurtgecesi: 5, dortbagla: 1, mangala: 1, sayi: 1, king: 3, gozkarari: 2, dama: 1, satranc: 1, sessizsira: 1, frekans: 2, hikaye: 2, kilitli: 0, emoji: 3, yakin: 3, blof: 3, kelimeavi: 2, minik: 1 };
/** Kurulumda kendi ayarı olan yeni oyunlar (Emoji Bilmece, Kim Daha Yakın?, Blöf, Kelime Avı) */
const YENI_AYARLI: OyunTur[] = ['emoji', 'yakin', 'blof', 'kelimeavi', 'minik'];
const botSecenekBul = (t: OyunTur, m: UnoMod) => (t === 'uno' ? BOT_SECENEK.uno.filter((b) => !unoOyuncuUygun(m, b + 1)) : BOT_SECENEK[t]);

interface Secim { kip: 'arkadas' | 'bot'; botN: number; elN: number; tahta: Partial<OdaAyar>; asistan: boolean; unoMod: UnoMod; tasN: 7 | 14; hedef?: number; esli?: boolean }

export type KurFn = (tur: OyunTur, botSayisi: number, ayar?: Partial<OdaAyar>) => void;

export default function OyunKurulum({ tur, kur, kurallarAc, bekle, ilkKip, onAyar }: {
  tur: OyunTur; kur: KurFn; kurallarAc: (s?: KuralSekme) => void; bekle?: boolean; ilkKip?: 'arkadas' | 'bot'; onAyar?: Partial<OdaAyar>;
}) {
  // Hesapta saklanan son seçim (ayarlar.oyun[tur]) varsayılanların yerine geçer
  const son = ((profilOku()?.ayarlar?.oyun as Record<string, Partial<Secim>> | undefined)?.[tur]) || {};
  const [kip, setKip] = useState<'arkadas' | 'bot'>(ilkKip || son.kip || (tahtaMi(tur) ? 'bot' : 'arkadas'));
  const [botN, setBotN] = useState(BOT_SECENEK[tur].includes(son.botN as number) ? son.botN! : BOT_VARSAYILAN[tur]);
  const [elN, setElN] = useState<number>((EL_SECENEK as readonly number[]).includes(son.elN as number) ? son.elN! : 3);
  const [tahtaAyar, setTahtaAyar] = useState<Partial<OdaAyar>>(son.tahta || {});
  const [asistan, setAsistan] = useState(son.asistan ?? true);
  const [unoMod, setUnoMod] = useState<UnoMod>(son.unoMod || 'klasik');
  const [esli, setEsli] = useState(son.esli === true);
  const [tasN, setTasN] = useState<7 | 14>(son.tasN === 14 ? 14 : 7);
  const HEDEFLER: Partial<Record<OyunTur, number[]>> = { pisti: [101, 151], domino: [100, 200], tavla: [3, 5, 7] };
  const [hedef, setHedef] = useState<number>(HEDEFLER[tur]?.includes(son.hedef as number) ? son.hedef! : 0);
  const botSecenek = botSecenekBul(tur, unoMod);
  const botYok = !BOT_SECENEK[tur].length;
  const [tabu, setTabu] = useState<Partial<OdaAyar>>({ ...(son.tahta || {}), ...(onAyar || {}) });

  // Uno: geçersiz kalan bot sayısı en yakın geçerliye çekilir (Takım: 4/6/8 toplam, Express: en çok 6)
  useEffect(() => {
    if (tur !== 'uno') return;
    const s = botSecenekBul('uno', unoMod);
    if (s.length && !s.includes(botN)) setBotN(s.reduce((en, b) => (Math.abs(b - botN) < Math.abs(en - botN) ? b : en)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unoMod, tur]);

  const baslat = () => {
    const eski = (profilOku()?.ayarlar?.oyun as Record<string, unknown>) || {};
    ayarKaydet({ oyun: { ...eski, [tur]: { kip, botN, elN, tahta: tur === 'tabu' || tur === 'cizbil' || tur === 'bilgi' || tur === 'harita' || tur === 'yabanci' || tur === 'isimsehir' || tur === 'kelimezinciri' || tur === 'kurtgecesi' || YENI_AYARLI.includes(tur) ? tabu : tahtaAyar, asistan, unoMod, tasN, hedef, esli } satisfies Secim } });
    const t = tahtaMi(tur) ? tahtaAyar : tur === 'tabu' || tur === 'cizbil' || tur === 'bilgi' || tur === 'harita' || tur === 'yabanci' || tur === 'isimsehir' || tur === 'kelimezinciri' || tur === 'kurtgecesi' || YENI_AYARLI.includes(tur) ? tabu : {};
    if (botYok) { kur(tur, 0, t); return; }
    kur(tur, kip === 'bot' ? botN || -1 : 0, kip === 'bot' ? { ...t, elSayisi: elN, asistan, unoMod, tasSayisi: tasN, ...(tur === 'pisti' ? { pistiHedef: hedef } : tur === 'domino' ? { dominoHedef: hedef } : tur === 'tavla' ? { tavlaHedef: hedef } : tur === 'batak' ? { batakEsli: botN === 3 && esli } : {}) } : tahtaMi(tur) || tur === 'minik' ? t : undefined);
  };

  return (
    <div className={`mk mk-kurulum vt-kurulum is-t-${tur}`}>
      <KurulumSahne tur={tur} kip={botYok ? 'arkadas' : kip} botN={botN} esli={esli} renk={oyunBul(tur)?.renk} />
      {botYok ? (
        <>
          <p className="mk-alan-not">{tur === 'tabu' ? 'Arkadaşlarla oynanır: masayı kur, kodu ya da bağlantıyı paylaş. 2–3 kişide ortak kip; 4+ kişide lobide takımları seçersiniz.' : tur === 'kilitli' ? 'Arkadaşlarla oynanır (bot yok): her oyuncu farklı ipucu parçası görür, masa sohbetinde ya da sesli paylaşırsınız. 2–6 kişi.' : 'Arkadaşlarla oynanır: masayı kur, kodu ya da bağlantıyı paylaş. 2 kişiyle de oynanır.'}</p>
          {tur === 'tabu' && <TabuAyar ayar={tabu} degistir={(a) => setTabu((x) => ({ ...x, ...a }))} />}
          {tur === 'isimsehir' && <IsimAyar ayar={tabu} degistir={(a) => setTabu((x) => ({ ...x, ...a }))} />}
          {tur === 'yabanci' && <YabanciAyar ayar={tabu} degistir={(a) => setTabu((x) => ({ ...x, ...a }))} />}
          {tur === 'cizbil' && <CizbilAyar ayar={tabu} degistir={(a) => setTabu((x) => ({ ...x, ...a }))} />}
        </>
      ) : <>
      <div className="mk-secim" role="radiogroup" aria-label="Oyun biçimi">
        <button type="button" role="radio" aria-checked={kip === 'bot'} className={kip === 'bot' ? 'is-on' : ''} onClick={() => setKip('bot')}>
          <Bot size={22} /><b>Bota karşı</b><span>Botlar oturur, oyun hemen başlar.</span>
        </button>
        <button type="button" role="radio" aria-checked={kip === 'arkadas'} className={kip === 'arkadas' ? 'is-on' : ''} onClick={() => setKip('arkadas')}>
          <Users size={22} /><b>Arkadaşlarla</b><span>Masa kurulur, kodu paylaşırsın. Boş koltuğa bot ekleyebilirsin.</span>
        </button>
      </div>
      {kip === 'bot' ? (
        <>
          {botSecenek.length > 1 && <div className="mk-alan">
            <span className="mk-alan-ad">Bot sayısı</span>
            <div className="mk-dilim" role="radiogroup" aria-label="Bot sayısı">
              {botSecenek.map((n) => <button key={n} type="button" role="radio" aria-checked={botN === n} className={botN === n ? 'is-on' : ''} onClick={() => setBotN(n)}>{n}</button>)}
            </div>
            {tur === 'uno' && botSecenek.length < BOT_SECENEK.uno.length && <small className="mk-alan-not">{unoModTanim(unoMod).cift ? `${unoModTanim(unoMod).ad} modu ikişerli takımlarla oynanır: sen ve ${botN} bot, ${(botN + 1) / 2} takım.` : `${unoModTanim(unoMod).ad} modu en çok ${unoModTanim(unoMod).enCok} oyuncuyla oynanır.`}</small>}
            {tur === 'takim' && <small className="mk-alan-not">Takımlar eşit olsun diye bot sayısı tektir; ortağın da bot olur.</small>}
          </div>}
          {tur !== 'king' && <div className="mk-alan">
            <span className="mk-alan-ad">Kaç el</span>
            <div className="mk-dilim" role="radiogroup" aria-label="El sayısı">
              {EL_SECENEK.map((n) => <button key={n} type="button" role="radio" aria-checked={elN === n} className={elN === n ? 'is-on' : ''} onClick={() => setElN(n)}>{n === 0 ? 'Bitirene dek' : n}</button>)}
            </div>
          </div>}
          {HEDEFLER[tur] && <div className="mk-alan">
            <span className="mk-alan-ad">Hedef puan</span>
            <div className="mk-dilim" role="radiogroup" aria-label="Hedef puan">
              {[0, ...HEDEFLER[tur]!].map((n) => <button key={n} type="button" role="radio" aria-checked={hedef === n} className={hedef === n ? 'is-on' : ''} onClick={() => setHedef(n)}>{n === 0 ? 'Yok' : n}</button>)}
            </div>
            <small className="mk-alan-not">{hedef ? `Toplamda ${hedef} puana ilk ulaşan maçı kazanır (el sayısı da sınırdır; “Bitirene dek” seçersen yalnız hedef sayılır).` : 'Maç seçilen el sayısıyla biter.'}</small>
          </div>}
          {tur === 'batak' && botN === 3 && <div className="mk-alan">
            <span className="mk-alan-ad">Oyun</span>
            <div className="mk-dilim" role="radiogroup" aria-label="Tekli ya da eşli">
              {([false, true] as const).map((e) => <button key={String(e)} type="button" role="radio" aria-checked={esli === e} className={esli === e ? 'is-on' : ''} onClick={() => setEsli(e)}>{e ? 'Eşli' : 'Tekli'}</button>)}
            </div>
            <small className="mk-alan-not">{esli ? 'Karşındaki bot ortağın: ihaleyi tutturmak için ikinizin aldığı el sayılır, puanı takım alır.' : 'Herkes kendi için oynar.'}</small>
          </div>}
          {tur === 'kelimezinciri' && <KelimeAyar ayar={tabu} degistir={(a) => setTabu((x) => ({ ...x, ...a }))} />}
          {tur === 'kurtgecesi' && <KurtAyar ayar={tabu} degistir={(a) => setTabu((x) => ({ ...x, ...a }))} />}
          {YENI_AYARLI.includes(tur) && <YeniOyunAyar tur={tur} ayar={tabu} degistir={(a) => setTabu((x) => ({ ...x, ...a }))} />}
          {tur === 'uno' && <UnoModu mod={unoMod} sec={setUnoMod} kurallarAc={(m) => kurallarAc(`uno:${m}`)} />}
          {tur === 'takim' && botN <= 3 && <div className="mk-alan">
            <span className="mk-alan-ad">Kişi başı taş</span>
            <div className="mk-dilim" role="radiogroup" aria-label="Kişi başı taş">
              {([7, 14] as const).map((n) => <button key={n} type="button" role="radio" aria-checked={tasN === n} className={tasN === n ? 'is-on' : ''} onClick={() => setTasN(n)}>{n} taş</button>)}
            </div>
          </div>}
          {((!tahtaMi(tur) && tur !== 'bilgi' && tur !== 'harita' && !YENI_AYARLI.includes(tur)) || tur === 'go') && <OyunModu tur={tur} asistan={asistan} sec={setAsistan} />}
        </>
      ) : (
        <p className="mk-alan-not">{tahtaMi(tur) ? 'Arkadaşın kodla katılır; ayarları lobide de değiştirebilirsin.' : <>El sayısını, {tur === 'uno' ? 'Uno modunu, ' : ''}zorluğu ve temayı lobide ayarlarsın.</>}</p>
      )}
      </>}
      {tur === 'harita' && <HaritaAyar ayar={tabu} degistir={(a) => setTabu((x) => ({ ...x, ...a }))} />}
      {tur === 'bilgi' && <BilgiAyar ayar={tabu} degistir={(a) => setTabu((x) => ({ ...x, ...a }))} />}
      {tahtaMi(tur) && <TahtaAyar tur={tur} ayar={tahtaAyar} degistir={(a) => setTahtaAyar((x) => ({ ...x, ...a }))} />}
      <div className="vt-kurulum-alt">
        <button type="button" className="mk-baglanti" onClick={() => kurallarAc(tur === 'uno' && kip === 'bot' ? `uno:${unoMod}` : tur)}><BookOpen size={16} /> Kurallar</button>
        <button type="button" className="mk-dugme is-ana is-buyuk" onClick={baslat} disabled={bekle}>{kip === 'bot' && !botYok ? 'Oyunu başlat' : 'Masayı kur'}</button>
      </div>
    </div>
  );
}
