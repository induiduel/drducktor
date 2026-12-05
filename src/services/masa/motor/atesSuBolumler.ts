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
 * Biçim v2: her bölüm `veri/atessu/<bolge>/<id>.json` dosyasıdır. Sayfalı yükleme: `node scripts/atessu-dizin.mjs` hafif dizini (atesSuVeri/dizin.ts)
 * ve bölge parçalarını (atesSuVeri/p/*.ts) üretir; istemci gövdeleri bölge bölge `import()` eder (atesSuYukle.ts), sunucu/sınama hepsini eşzamanlı görür.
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
  /** süs ögeleri (yalnız görünüm; fiziğe girmez). x,y: karenin sol üstü; öge karenin tabanına oturur (zincir/sarkıt tavana asılır) */
  suslar?: { x: number; y: number; tur: SusTur }[];
  /** zorluk (1–10; ≤3 kolay, ≤6 orta, ≤8 zor, 9–10 çok zor). Yan bölümde üreteç, hikâyede ölçülerek yazılır */
  zorluk?: number;
}

import type { BetikAdim } from './atesSuOyna';
/** süs türleri (atesSuSusCiz.ts çizer) */
export type SusTur = 'ot' | 'mantar' | 'kristal' | 'zincir' | 'fener' | 'cicek' | 'sarkit' | 'kemik';
import { ANA_IDLER, DIZIN, YAN_IDLER, type BolumBilgi } from './atesSuVeri/dizin';
// Sunucu, edge ve sınamalarda bütün gövdeler; istemci paketinde boş (vite.config.ts bunu ./atesSuVeri/bos.ts yapar) —
// istemci gövdeleri bölge bölge `atesSuYukle.ts` ile yükler. Bu yüzden arayüz BOLUMLER/YAN_BOLUMLER'e değil dizine bakar.
import { TUM } from './atesSuVeri/tum';
export { ANA_IDLER, YAN_IDLER, type BolumBilgi };

/** yüklenmiş bölüm gövdeleri (kimlik → bölüm) */
const GOVDE = new Map<string, AtesSuBolum>();
/** yüklenen parçanın bölümlerini kaydeder (istemci yükleyicisi çağırır) */
export const bolumKaydet = (bolumler: readonly AtesSuBolum[]) => { for (const b of bolumler) if (DIZIN[b.id]) GOVDE.set(b.id, b); };
bolumKaydet(TUM);

/**
 * Bütün hikâye bölümleri, KALICI sırayla (veri/atessu-sira.json; eski v1 kayıtları indisle tutuyordu, `eskiBolumId` bu sırayla çevirir).
 * Yalnız sunucu/edge/sınama içindir: istemcide boştur (sayfalı yükleme) — arayüz `ANA_IDLER`, `bolumBilgi`, `bolumBul` kullanır.
 */
export const BOLUMLER: readonly AtesSuBolum[] = ANA_IDLER.map((id) => GOVDE.get(id)!).filter(Boolean);
/** üreteçle üretilmiş yan bölümler (zorluk 1–10); BOLUMLER gibi yalnız sunucu/sınama */
export const YAN_BOLUMLER: readonly AtesSuBolum[] = YAN_IDLER.map((id) => GOVDE.get(id)!).filter(Boolean);

/** hafif dizin bilgisi (ad, parça, elmas, tema, zorluk…): gövde yüklenmemişken de eşzamanlı */
export const bolumBilgi = (id: string): BolumBilgi | undefined => (Object.prototype.hasOwnProperty.call(DIZIN, id) ? DIZIN[id] : undefined);
/** böyle bir bölüm var mı (gövde yüklü olmasa da) */
export const bolumVar = (id: string): boolean => !!bolumBilgi(id);
/** yan bölüm mü (üreteçle üretilmiş; haritada durak değil, Yan bölümler panelinden açılır) */
export const yanMi = (id: string): boolean => id.startsWith('yan-') && bolumVar(id);
/** bölüm gövdesi; istemcide parçası henüz yüklenmediyse undefined (bkz. atesSuYukle.ts) */
export const bolumBul = (id: string): AtesSuBolum | undefined => GOVDE.get(id);
/** bölümün kalıcı sırası (0'dan; ekranda "Bölüm n") — bulunamazsa -1 */
export const bolumSira = (id: string): number => ANA_IDLER.indexOf(id);
/** v1 kaydındaki sayısal bölüm indisini kimliğe çevirir (zaten kimlikse olduğu gibi döner) */
export const eskiBolumId = (b: unknown): string | undefined =>
  typeof b === 'string' ? (bolumVar(b) ? b : undefined) : Number.isInteger(b) ? ANA_IDLER[b as number] : undefined;
