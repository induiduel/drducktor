/**
 * Zekâ Soruları (6–8 yaş) soru sözleşmesi. Soru = çizilecek görseller (G) + seçenekler + doğru şık.
 * Sorular saf üreteçlerle (minik/uretec.ts) tohumdan üretilir; katalog (minik/katalog.ts) her soruya kalıcı kimlik verir.
 * Arayüz (components/minik/Gorsel.tsx) G'yi SVG / fotoğraf / emoji olarak çizer. Okuma neredeyse yok: `istem` sesli okunur.
 */

export const MINIK_TURLER = [
  'oruntu', 'matris', 'golge', 'ayna', 'kup', 'farkli', 'hafiza', 'renk', 'terazi', 'parca', 'dondur', 'benzerlik',
  'labirent', 'sayma', 'yon', 'fark', 'saat', 'para', 'sayidizi', 'sembol', 'katlama', 'ortusme', 'sudoku', 'sifre',
] as const;
export type MinikTur = (typeof MINIK_TURLER)[number];
/** Soru türü seçimi: 'karisik' (tümü) ya da virgülle ayrılmış türler (ör. 'oruntu' ya da 'golge,ayna,kup') */
export type MinikMod = string;
/** Seçimin türleri; geçersiz ya da boşsa tüm türler */
export function modTurler(mod: string | undefined): MinikTur[] {
  const l = String(mod || '').split(',').filter((t): t is MinikTur => (MINIK_TURLER as readonly string[]).includes(t));
  return l.length ? MINIK_TURLER.filter((t) => l.includes(t)) : [...MINIK_TURLER];
}
export type Zorluk = 1 | 2 | 3 | 4;
/** Zorluk adları (1–4) */
export const ZORLUK_ADLARI = ['Kolay', 'Orta', 'Zor', 'Uzman'] as const;

/** Oyun kipleri: düello (çok oyunculu), hızlı 10, hayatta kal, deneme sınavları (1–3. sınıf), günün soruları, seviye yolu (yalnız tek kişilik) */
export const MINIK_KIPLER = ['duello', 'hizli', 'hayatta', 'deneme1', 'deneme2', 'deneme3', 'gunun', 'seviye'] as const;
export type MinikKip = (typeof MINIK_KIPLER)[number];
export const KIP_AYAR: Record<MinikKip, { ad: string; soru: number; sure: number; can?: number; not: string }> = {
  duello: { ad: 'Düello', soru: 10, sure: 30, not: '10 soru; herkes aynı anda cevaplar.' },
  hizli: { ad: 'Hızlı 10', soru: 10, sure: 20, not: '10 soru, her biri 20 saniye.' },
  hayatta: { ad: 'Hayatta Kal', soru: 40, sure: 30, can: 3, not: '3 canın var; her yanlış bir can götürür.' },
  deneme1: { ad: 'Deneme Sınavı · 1. sınıf', soru: 40, sure: 45, not: '40 soru, çoğu kolay. Sonunda beceri raporu.' },
  deneme2: { ad: 'Deneme Sınavı · 2. sınıf', soru: 60, sure: 45, not: '60 soru, kolaydan zora. Sonunda beceri raporu.' },
  deneme3: { ad: 'Deneme Sınavı · 3. sınıf', soru: 70, sure: 50, not: '70 soru, ortadan uzmana. Sonunda beceri raporu.' },
  gunun: { ad: 'Günün Soruları', soru: 5, sure: 40, not: 'Bugünün 5 sorusu; herkese aynı.' },
  seviye: { ad: 'Seviye Yolu', soru: 5, sure: 40, not: 'Seviye başına 5 soru; yıldız topla, yeni seviye aç.' },
};

export type Beceri = 'akil' | 'uzamsal' | 'dikkat' | 'hafiza' | 'sayisal';
export const BECERI_AD: Record<Beceri, string> = { akil: 'Akıl yürütme', uzamsal: 'Görsel-uzamsal', dikkat: 'Dikkat', hafiza: 'Hafıza', sayisal: 'Sayısal' };

export interface TurBilgi { ad: string; beceri: Beceri; aciklama: string }
/** Soru türleri (konu): sade adlar; beceri alanı arayüzdeki gruplamayı belirler */
export const TUR_BILGI: Record<MinikTur, TurBilgi> = {
  oruntu: { ad: 'Örüntü', beceri: 'akil', aciklama: 'Şekil, renk, boy, yön ve sayı dizilerinde sıradaki öğeyi bulma.' },
  matris: { ad: 'Matris (Eksik Parça)', beceri: 'akil', aciklama: '3×3 tabloda satır ve sütun kuralını bulup boş kareyi tamamlama.' },
  terazi: { ad: 'Terazi (Denge)', beceri: 'akil', aciklama: 'Terazilerden en ağır ya da en hafif nesneyi, eşit ağırlıkları çıkarma.' },
  benzerlik: { ad: 'Benzetme (İlişki)', beceri: 'akil', aciklama: 'İki resim arasındaki ilişkiyi (yaşadığı yer, yediği, birlikte kullanılan) yeni resme uygulama.' },
  golge: { ad: 'Gölge Eşleme', beceri: 'uzamsal', aciklama: 'Resmi gölgesiyle, gölgeyi resmiyle eşleştirme.' },
  ayna: { ad: 'Ayna Görüntüsü', beceri: 'uzamsal', aciklama: 'Şeklin aynadaki görüntüsünü bulma ve simetriyi tamamlama.' },
  kup: { ad: 'Küp Sayma', beceri: 'uzamsal', aciklama: 'Görünmeyen destek küpleri de sayarak yapıdaki küpleri sayma.' },
  parca: { ad: 'Parça–Bütün', beceri: 'uzamsal', aciklama: 'Birleşince verilen şekli oluşturan parçaları seçme.' },
  dondur: { ad: 'Döndürme', beceri: 'uzamsal', aciklama: 'Şeklin döndürülmüş hâlini, ayna görüntüsünden ayırarak bulma.' },
  farkli: { ad: 'Farklı Olanı Bulma', beceri: 'dikkat', aciklama: 'Kategori ya da şekil kuralına uymayan resmi bulma.' },
  renk: { ad: 'Renk–Kelime (Dikkat)', beceri: 'dikkat', aciklama: 'Yazının anlamını değil, yazıldığı rengi seçme (Stroop).' },
  labirent: { ad: 'İp Takibi', beceri: 'dikkat', aciklama: 'Karışan ipleri gözle izleyip ucunu bulma.' },
  yon: { ad: 'Yön Takibi', beceri: 'dikkat', aciklama: 'Ok yönergelerini sırayla izleyip varılan kareyi bulma.' },
  fark: { ad: 'Fark Bulma', beceri: 'dikkat', aciklama: 'İki resim arasındaki farkları sayma.' },
  hafiza: { ad: 'Görsel Hafıza', beceri: 'hafiza', aciklama: 'Kısa süre gösterilen resimleri hatırlama.' },
  sayma: { ad: 'Sayı–Miktar Eşleme', beceri: 'sayisal', aciklama: 'Nesneleri sayma, sayıyı miktarla eşleme, seçerek sayma.' },
  saat: { ad: 'Saat Okuma', beceri: 'sayisal', aciklama: 'Tam, buçuk ve çeyrek saatleri okuma ve kurma.' },
  sayidizi: { ad: 'Sayı Örüntüsü', beceri: 'akil', aciklama: 'Sayı dizilerinin kuralını (artma, katlanma, iç içe diziler) bulup sıradakini yazma.' },
  sembol: { ad: 'Şekil Denklemi', beceri: 'sayisal', aciklama: 'Resimlerin yerine geçen sayıları eşitliklerden çıkarma.' },
  katlama: { ad: 'Kâğıt Katlama', beceri: 'uzamsal', aciklama: 'Katlanıp delinen kâğıdın açılınca nasıl görüneceğini bulma.' },
  ortusme: { ad: 'Saydam Kartlar', beceri: 'uzamsal', aciklama: 'Üst üste konan saydam kartların oluşturduğu deseni bulma.' },
  sudoku: { ad: 'Mini Sudoku', beceri: 'akil', aciklama: 'Her satır ve sütunda her resim bir kez: eksik kareyi mantıkla bulma.' },
  sifre: { ad: 'Şifre Çözme', beceri: 'hafiza', aciklama: 'Resim–rakam anahtarını kullanarak şifreli sayıyı okuma ve yazma.' },
  para: { ad: 'Para Sayma', beceri: 'sayisal', aciklama: 'Bozuk para ve banknotların toplamını bulma.' },
};
/** Beceri alanı → türler (arayüzdeki sıra) */
export const BECERI_TURLER: Record<Beceri, MinikTur[]> = Object.fromEntries(
  (Object.keys(BECERI_AD) as Beceri[]).map((b) => [b, MINIK_TURLER.filter((t) => TUR_BILGI[t].beceri === b)]),
) as Record<Beceri, MinikTur[]>;

export type Renk = 'k' | 'm' | 's' | 'y' | 't' | 'p' | 'e' | 'h';
export const RENK_HEX: Record<Renk, string> = { k: '#e03131', m: '#1c7ed6', s: '#fcc419', y: '#2f9e44', t: '#f76707', p: '#7048e8', e: '#f06595', h: '#868e96' };
export const RENK_AD: Record<Renk, string> = { k: 'kırmızı', m: 'mavi', s: 'sarı', y: 'yeşil', t: 'turuncu', p: 'mor', e: 'pembe', h: 'gri' };
export type Sekil = 'daire' | 'kare' | 'ucgen' | 'yildiz' | 'kalp' | 'altigen' | 'arti' | 'ok';

/** Görsel öğe */
export type G =
  | { k: 'sekil'; s: Sekil; r: Renk; b?: 1 | 2 | 3; a?: number; n?: number }
  | { k: 'foto'; ad: string }
  | { k: 'emoji'; e: string; golge?: boolean; ayna?: boolean }
  | { k: 'izgara'; n: number; h: (G | null)[] }
  | { k: 'piksel'; n: number; m?: number; h: string[]; cizgi?: 'dikey' }
  | { k: 'kup'; h: number[][] }
  | { k: 'yazi'; m: string; r: Renk; z?: Renk }
  | { k: 'renk'; r: Renk }
  | { k: 'terazi'; sol: [string, number][]; sag: [string, number][]; egim: -1 | 0 | 1 }
  | { k: 'sayi'; n: number }
  | { k: 'metin'; m: string }
  | { k: 'dizi'; l: [string, number, number][] }
  | { k: 'ipler'; bas: string[]; son: string[]; y: number[][]; q: number; renkli: boolean }
  | { k: 'yonizgara'; n: number; bas: [number, number]; ok: ('y' | 'a' | 's' | 'g')[]; nesne: [number, number, string][] }
  | { k: 'saat'; s: number; d: number }
  | { k: 'para'; l: number[] }
  | { k: 'grup'; l: G[]; ayrac?: string }
  | { k: 'soru' };

export interface SoruCekirdek {
  istem: string;
  sahne: G[];
  secenek: G[];
  d: number;
  /** Hafıza: önce bu gösterilir, sonra gizlenir */
  ezber?: G[];
  alt?: string;
}
export interface Soru extends SoruCekirdek { id: string; tur: MinikTur; z: Zorluk }
/** Görünümde (sunucu süzer): doğru şık ve ezber aşaması bitince ezber yok */
export type SoruGorunum = Omit<Soru, 'd' | 'ezber'> & { ezber?: G[] };
