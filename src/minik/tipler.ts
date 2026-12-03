/**
 * Minik Dâhiler (6–8 yaş) soru sözleşmesi. Soru = çizilecek görseller (G) + seçenekler + doğru şık.
 * Sorular saf üreteçlerle (minik/uretec.ts) tohumdan üretilir; katalog (minik/katalog.ts) her soruya kalıcı kimlik verir.
 * Arayüz (components/minik/Gorsel.tsx) G'yi SVG / fotoğraf / emoji olarak çizer. Okuma neredeyse yok: `istem` sesli okunur.
 */

export const MINIK_TURLER = [
  'oruntu', 'matris', 'golge', 'ayna', 'kup', 'farkli', 'hafiza', 'renk', 'terazi', 'parca', 'dondur', 'benzerlik',
  'labirent', 'sayma', 'yon', 'fark', 'saat', 'para',
] as const;
export type MinikTur = (typeof MINIK_TURLER)[number];
export type MinikMod = 'karisik' | MinikTur;
export type Zorluk = 1 | 2 | 3;

/** Oyun kipleri: düello (çok oyunculu), hızlı 10, hayatta kal, deneme sınavları (1–3. sınıf), günün soruları, seviye yolu (yalnız tek kişilik) */
export const MINIK_KIPLER = ['duello', 'hizli', 'hayatta', 'deneme1', 'deneme2', 'deneme3', 'gunun', 'seviye'] as const;
export type MinikKip = (typeof MINIK_KIPLER)[number];
export const KIP_AYAR: Record<MinikKip, { ad: string; soru: number; sure: number; can?: number; not: string }> = {
  duello: { ad: 'Düello', soru: 10, sure: 30, not: '10 soru; herkes aynı anda cevaplar.' },
  hizli: { ad: 'Hızlı 10', soru: 10, sure: 20, not: '10 soru, her biri 20 saniye.' },
  hayatta: { ad: 'Hayatta Kal', soru: 40, sure: 30, can: 3, not: '3 canın var; her yanlış bir can götürür.' },
  deneme1: { ad: 'Deneme Sınavı · 1. sınıf', soru: 40, sure: 45, not: '40 soru, çoğu kolay. Sonunda beceri raporu.' },
  deneme2: { ad: 'Deneme Sınavı · 2. sınıf', soru: 60, sure: 45, not: '60 soru, kolaydan zora. Sonunda beceri raporu.' },
  deneme3: { ad: 'Deneme Sınavı · 3. sınıf', soru: 70, sure: 45, not: '70 soru, orta ve zor. Sonunda beceri raporu.' },
  gunun: { ad: 'Günün Soruları', soru: 5, sure: 40, not: 'Bugünün 5 sorusu; herkese aynı.' },
  seviye: { ad: 'Seviye Yolu', soru: 5, sure: 40, not: 'Seviye başına 5 soru; yıldız topla, yeni seviye aç.' },
};

export type Beceri = 'akil' | 'uzamsal' | 'dikkat' | 'hafiza' | 'sayisal';
export const BECERI_AD: Record<Beceri, string> = { akil: 'Akıl yürütme', uzamsal: 'Görsel-uzamsal', dikkat: 'Dikkat', hafiza: 'Hafıza', sayisal: 'Sayısal' };

export interface TurBilgi { ad: string; emoji: string; renk: string; beceri: Beceri; kisa: string; ornek: string }
export const TUR_BILGI: Record<MinikTur, TurBilgi> = {
  oruntu: { ad: 'Örüntü Treni', emoji: '🚂', renk: '#ff6b6b', beceri: 'akil', kisa: 'Sıradaki vagonda ne var?', ornek: 'Şekil, renk, boy, dönme ve sayı örüntüleri' },
  matris: { ad: 'Eksik Parça', emoji: '🧩', renk: '#4dabf7', beceri: 'akil', kisa: 'Tablodaki boş kareye ne gelir?', ornek: '3×3 tablo: satır ve sütun kuralları' },
  golge: { ad: 'Gölge Avcısı', emoji: '🌑', renk: '#495057', beceri: 'uzamsal', kisa: 'Bu resmin gölgesi hangisi?', ornek: 'Resim ↔ gölge eşleme' },
  ayna: { ad: 'Ayna Ayna', emoji: '🪞', renk: '#74c0fc', beceri: 'uzamsal', kisa: 'Aynadaki görüntü hangisi?', ornek: 'Ayna görüntüsü ve simetri tamamlama' },
  kup: { ad: 'Küp Kulesi', emoji: '🧊', renk: '#ffa94d', beceri: 'uzamsal', kisa: 'Kaç küp var?', ornek: 'Görünmeyen destek küpleri de sayılır' },
  farkli: { ad: 'Farklı Olanı Bul', emoji: '🔍', renk: '#da77f2', beceri: 'dikkat', kisa: 'Hangisi diğerlerine benzemiyor?', ornek: 'Kategori ve şekil kuralı' },
  hafiza: { ad: 'Hafıza Kutusu', emoji: '📦', renk: '#38d9a9', beceri: 'hafiza', kisa: 'İyi bak, sonra hatırla!', ornek: '3–6 resim, birkaç saniye' },
  renk: { ad: 'Renk Tuzağı', emoji: '🎨', renk: '#f06595', beceri: 'dikkat', kisa: 'Yazının BOYASI ne renk?', ornek: 'Yazıyı değil, rengini seç' },
  terazi: { ad: 'Terazi', emoji: '⚖️', renk: '#94d82d', beceri: 'akil', kisa: 'Hangisi en ağır?', ornek: 'Terazilerden çıkarım' },
  parca: { ad: 'Parça-Bütün', emoji: '🧱', renk: '#ff922b', beceri: 'uzamsal', kisa: 'Hangi parçalar şekli yapar?', ornek: 'Parçaları birleştir' },
  dondur: { ad: 'Döndür Bakalım', emoji: '🔄', renk: '#5c7cfa', beceri: 'uzamsal', kisa: 'Hangisi döndürülmüş hâli?', ornek: 'Ters çevrilmiş olan tuzak!' },
  benzerlik: { ad: 'Benzerlik Köprüsü', emoji: '🌉', renk: '#20c997', beceri: 'akil', kisa: 'Bu ona ise, şu neye?', ornek: 'Kuş : yuva = arı : ?' },
  labirent: { ad: 'Yol Bulmaca', emoji: '🧶', renk: '#e8590c', beceri: 'dikkat', kisa: 'Bu yol nereye çıkıyor?', ornek: 'Karışık ipleri takip et' },
  sayma: { ad: 'Say Bakalım', emoji: '🔢', renk: '#fab005', beceri: 'sayisal', kisa: 'Kaç tane var?', ornek: 'Sayma ve sayı eşleme' },
  yon: { ad: 'Ok Yolu', emoji: '🧭', renk: '#1c7ed6', beceri: 'dikkat', kisa: 'Okları izle, nereye vardın?', ornek: 'Yön yönergeleri' },
  fark: { ad: 'Farkı Bul', emoji: '👀', renk: '#be4bdb', beceri: 'dikkat', kisa: 'Kaç fark var?', ornek: 'İki resmi karşılaştır' },
  saat: { ad: 'Saat Kaç?', emoji: '🕒', renk: '#0ca678', beceri: 'sayisal', kisa: 'Saat kaçı gösteriyor?', ornek: 'Tam, buçuk ve çeyrek' },
  para: { ad: 'Kumbara', emoji: '🪙', renk: '#f59f00', beceri: 'sayisal', kisa: 'Kaç lira eder?', ornek: 'Bozuk para ve banknot sayma' },
};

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
