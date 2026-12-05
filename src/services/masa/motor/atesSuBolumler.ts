/**
 * Ateş ve Su bölümleri (özgün; 24×14 kare). Harf anlamları:
 *   #  duvar · boşluk hava · L lav · W su · Z zehir (sıvı yüzeyi karenin 0,3 altında)
 *   a/s  Kor (ateş) ve Damla (su) başlangıcı · A/S  Kor'un ve Damla'nın kapısı · r/b  Kor'un (kırmızı) ve Damla'nın (mavi) elması
 *   Y  yay (fırlatır) · F  rüzgâr (yukarı iter) · O  ışınlayıcı (iki tane, birbirine) · ^  diken
 *   k  itilebilir kutu · T  ağır taş (yavaş itilir, terazide 2 sayılır) · U  testi (Damla su topuyla doldurur, doldukça ağırlaşır)
 *   H  merdiven (yukarı/aşağı ile tırmanılır; tepesi üstten basılabilir)
 * Nesneler: düğme ve kol bir `hedef`i etkin yapar; geçit (gecitler) hedef etkinken açılır (`ters`: etkinken kapanır);
 * dus: üstüne basılınca düşen tahta · diken: alt yüzü dikenli (değen biter; çoğu zaman oto ile inip kalkan ezici).
 * platform hedef etkinken (dx, dy) kadar kayar, `oto` verilirse kendi kendine gidip gelir (bir yön `oto` sn).
 * Her bölüm atesSu.sinama.ts'te betikli bir çözümle baştan sona oynanır.
 *
 * Biçim v2: her bölüm `veri/atessu/<bolge>/<id>.json` dosyasıdır; burada derleme zamanında içe aktarılır
 * (düz JSON importu: Vite, tsx ve esbuild/edge paketi üçü de destekler; import.meta.glob yalnız Vite'ta çalışırdı).
 */
export interface AtesSuBolum {
  /** kalıcı kimlik (dosya adı); kayıtlar ve duraklar buna bakar */
  id: string;
  ad: string;
  ipucu: string;
  harita: string[];
  /** agir: yalnız ağırlık ≥ 2 (dolu testi, taş) basabilir */
  dugmeler: { x: number; y: number; hedef: string; agir?: boolean }[];
  kollar: { x: number; y: number; hedef: string; acik?: boolean }[];
  gecitler: { id: string; x: number; y: number; w: number; h: number; ters?: boolean }[];
  platformlar: { x: number; y: number; w: number; h: number; dx: number; dy: number; hedef?: string; oto?: number; dus?: boolean; diken?: boolean }[];
  /** Tahterevalli ya da makara: A ve B tablalarının orta (o = 0) konumu; o = 1'de A genlik kadar iner, B kalkar. bas: başlangıç o */
  teraziler?: { tip: 'tahterevalli' | 'makara'; a: { x: number; y: number }; b: { x: number; y: number }; w: number; genlik: number; bas?: number }[];
  /** Anahtar: dokunan alır; hedef kalıcı etkin olur */
  anahtarlar?: { x: number; y: number; hedef: string }[];
  /** su borusu: hedef etkin olunca alandaki lavı söndürür (lav kalıcı taşa döner). x,y boru ağzı */
  borular?: { x: number; y: number; hedef: string; alan: { x: number; y: number; w: number } }[];
  /** dik çubuk: yon'a doğru itilince devrilir, boy uzunluğunda köprü olur. x,y taban karesi */
  cubuklar?: { x: number; y: number; boy: number; yon: 1 | -1 }[];
  /** halat: iki vida (aynı satır); birine dokunulunca aralarına halat köprü gerilir */
  halatlar?: { a: { x: number; y: number }; b: { x: number; y: number } }[];
  /** böcek: y satırındaki zeminde min–max arasında dolaşır; değen biter, üstüne zıplayan ezer */
  bocekler?: { x: number; y: number; min: number; max: number }[];
  /** sarmaşık: katı perde; Kor'un ateş topu yakar */
  sarmasiklar?: { x: number; y: number; w: number; h: number }[];
  /** eğitim konuşma balonları: bir karakter (x, y) karesine `yaricap` (vars. 2.5) kare yaklaşınca görünür */
  balonlar?: { x: number; y: number; metin: string; yaricap?: number }[];
  /** ayrı düşme bölümü: Kor ile Damla ayrı yollardan gider; ortak bağ çubuğu `sure` saniye uzak kalınca biter */
  ayri?: { sure: number };
  /** şans yoncası (bölümde en çok bir; ikisinden biri alır): bitirişte motor yonca verir, sandığı bir kat iyileştirir */
  yonca?: { x: number; y: number };
  /** canavarlar (atesSuCanavar.ts kimliği; x, y başlangıç karesi) */
  canavarlar?: { id: string; x: number; y: number; yon?: 1 | -1 }[];
  /** yalnız görünen hikâye karakteri (ör. Dr. Ducktor kapının ardından izler) */
  figur?: { id: 'ducktor' | 'vak' | 'lili'; x: number; y: number; ifade?: string };
  /** çevre teması (yoksa sıraya göre) */
  tema?: 'orman' | 'kuru' | 'magara';
  /** kayıtlı çözüm (atesSuOyna betiği; düzenleyici kaydeder, sınama oynar) */
  cozum?: BetikAdim[];
  /** yan bölüm zorluğu (1–10, üreteç) */
  zorluk?: number;
}

import type { BetikAdim } from './atesSuOyna';
import { YAN_BOLUMLER } from './atesSuYanBolumler';
export { YAN_BOLUMLER };
import kivilcimIleDamla from '../../../../veri/atessu/orman/kivilcim-ile-damla.json';
import nobetciDugmeler from '../../../../veri/atessu/orman/nobetci-dugmeler.json';
import kutuBasamak from '../../../../veri/atessu/orman/kutu-basamak.json';
import ikiAsansor from '../../../../veri/atessu/orman/iki-asansor.json';
import zehirGolu from '../../../../veri/atessu/orman/zehir-golu.json';
import tahterevalliVeAnahtar from '../../../../veri/atessu/orman/tahterevalli-ve-anahtar.json';
import makaraVeTas from '../../../../veri/atessu/vadi/makara-ve-tas.json';
import asiliTuzaklar from '../../../../veri/atessu/vadi/asili-tuzaklar.json';
import yaylarVeRuzgar from '../../../../veri/atessu/vadi/yaylar-ve-ruzgar.json';
import isinlayici from '../../../../veri/atessu/magara/isinlayici.json';
import ruzgarMagarasi from '../../../../veri/atessu/magara/ruzgar-magarasi.json';
import boruSalVeBocek from '../../../../veri/atessu/magara/boru-sal-ve-bocek.json';
import direkVeHalat from '../../../../veri/atessu/magara/direk-ve-halat.json';
import merdivenSarmasikVeTesti from '../../../../veri/atessu/orman/merdiven-sarmasik-ve-testi.json';
import catlakMagara from '../../../../veri/atessu/magara/catlak-magara.json';
import yarikVadi from '../../../../veri/atessu/vadi/yarik-vadi.json';
import aynaKuyusu from '../../../../veri/atessu/magara/ayna-kuyusu.json';
import atesbocegiPatikasi from '../../../../veri/atessu/orman/atesbocegi-patikasi.json';
import sandikNobetci from '../../../../veri/atessu/orman/sandik-nobetci.json';
import salVeAsansor from '../../../../veri/atessu/orman/sal-ve-asansor.json';
import yayBasamaklari from '../../../../veri/atessu/vadi/yay-basamaklari.json';
import kolTakasi from '../../../../veri/atessu/vadi/kol-takasi.json';
import cokenKopru from '../../../../veri/atessu/vadi/coken-kopru.json';
import ruzgarBacasi from '../../../../veri/atessu/vadi/ruzgar-bacasi.json';
import bocekYuvasi from '../../../../veri/atessu/vadi/bocek-yuvasi.json';
import aynaVadisi from '../../../../veri/atessu/vadi/ayna-vadisi.json';
import vadiKapisi from '../../../../veri/atessu/vadi/vadi-kapisi.json';
import donukKugu from '../../../../veri/atessu/orman/donuk-kugu.json';
import magmaOrdegi from '../../../../veri/atessu/vadi/magma-ordegi.json';
import konduktorGolem from '../../../../veri/atessu/magara/konduktor-golem.json';
import caprazKollar from '../../../../veri/atessu/orman/capraz-kollar.json';

/**
 * Bütün bölümler. SIRA KALICIDIR: eski (v1) kayıtlarda bölüm bu dizideki indisle tutuluyordu; `eskiBolumId` bu sırayla çevirir.
 * Yeni bölüm yalnız sona eklenir.
 */
export const BOLUMLER: readonly AtesSuBolum[] = ([
  kivilcimIleDamla,
  nobetciDugmeler,
  kutuBasamak,
  ikiAsansor,
  zehirGolu,
  tahterevalliVeAnahtar,
  makaraVeTas,
  asiliTuzaklar,
  yaylarVeRuzgar,
  isinlayici,
  ruzgarMagarasi,
  boruSalVeBocek,
  direkVeHalat,
  merdivenSarmasikVeTesti,
  catlakMagara,
  yarikVadi,
  aynaKuyusu,
  atesbocegiPatikasi,
  sandikNobetci,
  salVeAsansor,
  yayBasamaklari,
  kolTakasi,
  cokenKopru,
  ruzgarBacasi,
  bocekYuvasi,
  aynaVadisi,
  vadiKapisi,
  donukKugu,
  magmaOrdegi,
  konduktorGolem,
  caprazKollar,
] as unknown[]) as AtesSuBolum[];

const DIZIN = new Map<string, AtesSuBolum>([...BOLUMLER, ...YAN_BOLUMLER].map((b) => [b.id, b]));
/** yan bölüm mü (üreteçle üretilmiş; haritada durak değil, Yan bölümler panelinden açılır) */
export const yanMi = (id: string): boolean => id.startsWith('yan-') && DIZIN.has(id);
export const bolumBul = (id: string): AtesSuBolum | undefined => DIZIN.get(id);
/** bölümün kalıcı sırası (0'dan; ekranda "Bölüm n") — bulunamazsa -1 */
export const bolumSira = (id: string): number => BOLUMLER.findIndex((b) => b.id === id);
/** v1 kaydındaki sayısal bölüm indisini kimliğe çevirir (zaten kimlikse olduğu gibi döner) */
export const eskiBolumId = (b: unknown): string | undefined =>
  typeof b === 'string' ? (DIZIN.has(b) ? b : undefined) : Number.isInteger(b) ? BOLUMLER[b as number]?.id : undefined;
