/**
 * Oyuna özel ayarlar. Her oyunun özelleştirilebilir yeri farklıdır:
 *  - `cihaz`: ortak cihaz tercihlerinden (components/masa/ortak.ts) o oyunda GERÇEKTEN etkisi olanlar
 *  - `ozel`: yalnız o oyuna ait kişisel tercihler (hesapta `ayarlar.oyunAyar[oyun][id]`)
 * Masa kuralları (el sayısı, mod, süre, tahta boyu…) ayrı yerdedir: kurulum ekranı ve lobi (herkes için aynı).
 */
import { useSyncExternalStore } from 'react';
import { profilAbone, profilOku } from '../services/auth';

export type CihazAnahtar = 'ses' | 'anlatici' | 'titresim' | 'ipucu' | 'otoSira' | 'boyut';
export interface OzelAyar { id: string; ad: string; alt: string; varsayilan: boolean }
export interface OyunAyarTanim { cihaz: CihazAnahtar[]; ozel: OzelAyar[]; kurallar: string }

const OKEY: OyunAyarTanim = { cihaz: ['ses', 'anlatici', 'titresim', 'ipucu', 'otoSira', 'boyut'], ozel: [], kurallar: 'El sayısı, zorluk, taş renkleri ve tema lobide seçilir.' };

/** Atılan taşların açık durduğu oyunlarda (Düz Okey, 101) taş takibi */
const TAKIP: OzelAyar = { id: 'takip', ad: 'Taş takibi', alt: 'Masada görünen taşlara göre her taştan kaç kopyanın dışarıda kaldığını gösterir; iki kopyası da çıkmış taşı beklemezsin', varsayilan: false };

export const OYUN_AYAR: Record<string, OyunAyarTanim> = {
  yedili: OKEY, takim: OKEY, kastet: OKEY, remi: OKEY,
  duz: { ...OKEY, ozel: [TAKIP] }, yuzbir: { ...OKEY, ozel: [TAKIP] },
  domino: { cihaz: ['ses', 'anlatici', 'titresim', 'boyut'], ozel: [], kurallar: 'El sayısı ve taş teması lobide seçilir.' },
  uno: {
    cihaz: ['ses', 'anlatici', 'titresim', 'ipucu', 'boyut'],
    ozel: [{ id: 'renkIzi', ad: 'Renk izi', alt: 'Rakibin çekip pas geçtiği renkleri adının altında gösterir (herkesin görebildiği bilgi; ipucu da bunu kullanır)', varsayilan: false }],
    kurallar: 'Uno modu (16 mod), el sayısı ve deste teması lobide seçilir.' },
  pisti: {
    cihaz: ['ses', 'anlatici', 'titresim'],
    ozel: [{ id: 'sayac', ad: 'Kart sayacı', alt: 'Her değerden kaç kartın çıktığını gösterir (herkesin görebildiği bilgi; ipucu da bunu kullanır)', varsayilan: false }],
    kurallar: 'El sayısı ve hedef puan lobide seçilir.',
  },
  tavla: { cihaz: ['ses', 'anlatici', 'titresim'], ozel: [], kurallar: 'Maç hedefi (3/5/7) ve bot gücü kurulumda ve lobide seçilir.' },
  batak: { cihaz: ['ses', 'anlatici', 'titresim'], ozel: [], kurallar: 'Oyuncu sayısı (2–4), tekli/eşli (4 kişide), el sayısı ve bot gücü kurulumda ve lobide seçilir.' },
  kelimezinciri: { cihaz: ['ses', 'anlatici', 'titresim'], ozel: [], kurallar: 'Can ve başlangıç süresi kurulumda ve lobide seçilir.' },
  emoji: { cihaz: ['ses', 'titresim'], ozel: [], kurallar: 'Bilmece sayısı ve bot gücü kurulumda ve lobide seçilir.' },
  yakin: { cihaz: ['ses', 'titresim'], ozel: [], kurallar: 'Soru sayısı, süre ve bot gücü kurulumda ve lobide seçilir.' },
  blof: { cihaz: ['ses', 'titresim'], ozel: [], kurallar: 'Bot gücü kurulumda ve lobide seçilir.' },
  minik: { cihaz: ['ses', 'titresim'], ozel: [{ id: 'sesliOku', ad: 'Soruyu sesli oku', alt: 'Her yeni soruda soru cümlesi kendiliğinden okunur (tarayıcının Türkçe sesiyle)', varsayilan: true }], kurallar: 'Soru türü, zorluk, kip ve bot gücü kurulumda ve lobide seçilir.' },
  kelimeavi: { cihaz: ['ses', 'titresim'], ozel: [], kurallar: 'Izgara boyu, tur süresi, tur sayısı, ortak kelime kuralı ve bot gücü kurulumda ve lobide seçilir.' },
  king: { cihaz: ['ses', 'anlatici', 'titresim'], ozel: [], kurallar: 'Maç 20 eldir; bot gücü kurulumda ve lobide seçilir.' },
  gozkarari: { cihaz: ['ses', 'titresim'], ozel: [], kurallar: 'Bot gücü kurulumda ve lobide seçilir; bir el desteyi bitirene dek sürer.' },
  kurtgecesi: { cihaz: ['ses', 'anlatici', 'titresim'], ozel: [], kurallar: 'Gündüz tartışma süresi kurulumda ve lobide seçilir.' },
  go: { cihaz: ['ses', 'anlatici', 'titresim'], ozel: [], kurallar: 'Tahta boyu, komi, handikap, süre ve zorluk kurulumda seçilir.' },
  dama: { cihaz: ['ses', 'anlatici', 'titresim'], ozel: [], kurallar: 'Bot gücü kurulumda ve lobide seçilir.' },
  satranc: { cihaz: ['ses', 'anlatici', 'titresim'], ozel: [], kurallar: 'Bot gücü ve süre kurulumda ve lobide seçilir.' },
  dortbagla: { cihaz: ['ses', 'anlatici', 'titresim'], ozel: [], kurallar: 'Bot gücü kurulumda ve lobide seçilir.' },
  agac: { cihaz: ['ses', 'anlatici', 'titresim'], ozel: [], kurallar: 'Ağaç boyu ve bot gücü kurulumda ve lobide seçilir.' },
  atessu: { cihaz: ['ses', 'titresim'], ozel: [], kurallar: 'Aynı cihazda iki kişi için masaya bot ekle: bot koltuğundaki karakteri yanındaki kişi yönetir.' },
  hediye: { cihaz: ['ses', 'anlatici', 'titresim'], ozel: [], kurallar: 'Bot gücü kurulumda ve lobide seçilir.' },
  mangala: { cihaz: ['ses', 'anlatici', 'titresim'], ozel: [], kurallar: 'Bot gücü kurulumda ve lobide seçilir.' },
  sayi: { cihaz: ['ses', 'anlatici', 'titresim'], ozel: [], kurallar: 'Bot gücü kurulumda ve lobide seçilir.' },
  cizgi: { cihaz: ['ses', 'anlatici', 'titresim'], ozel: [], kurallar: 'Yol uzunluğu ve mod kurulumda seçilir.' },
  xox: {
    cihaz: ['ses', 'anlatici', 'titresim'],
    ozel: [
      { id: 'cizim', ad: 'Çizim animasyonu', alt: 'X ve O kalemle çiziliyormuş gibi belirir', varsayilan: true },
      { id: 'sonHamle', ad: 'Son hamle işareti', alt: 'Son konan işaretin köşesinde küçük nokta', varsayilan: true },
    ],
    kurallar: 'Tahta boyu (3×3 – 6×6) ve bot gücü kurulumda seçilir.',
  },
  zincir: {
    cihaz: ['ses', 'anlatici', 'titresim'],
    ozel: [{ id: 'otoGec', ad: 'Sergide kendiliğinden ilerle', alt: 'Kapalıyken zincirleri “Sonraki” ile sen geçersin', varsayilan: true }],
    kurallar: 'Ayar yok: herkes aynı anda oynar, adım sayısı oyuncu sayısı kadardır.',
  },
  isimsehir: {
    cihaz: ['ses', 'anlatici', 'titresim'],
    ozel: [{ id: 'sonrakiKutu', ad: 'Enter ile sonraki kutu', alt: 'Bir kutuyu yazınca Enter imleci sonrakine taşır', varsayilan: true }],
    kurallar: 'Kategoriler ve tur sayısı kurulumda ve lobide seçilir.',
  },
  yabanci: {
    cihaz: ['ses', 'anlatici', 'titresim'],
    ozel: [{ id: 'gizle', ad: 'Kelimemi gizle', alt: 'Kelime basılı tutunca görünür (yanındakiler görmesin)', varsayilan: false }],
    kurallar: 'Kelime paketi ve ipucu turu sayısı kurulumda ve lobide seçilir.',
  },
  sessizsira: { cihaz: ['ses', 'anlatici', 'titresim'], ozel: [], kurallar: 'Ayar yok: seviye sayısı oyuncu sayısına göre belirlenir.' },
  frekans: { cihaz: ['ses', 'anlatici', 'titresim'], ozel: [], kurallar: 'Ayar yok: tur sayısı oyuncu sayısına göre (6–10).' },
  hikaye: { cihaz: ['ses', 'anlatici', 'titresim'], ozel: [], kurallar: 'Ayar yok: cümle sayısı oyuncu sayısına göre belirlenir.' },
  kilitli: { cihaz: ['ses', 'anlatici', 'titresim'], ozel: [], kurallar: 'Ayar yok: oda her elde değişir, süre 15 dakikadır.' },
  harita: {
    cihaz: ['ses', 'anlatici', 'titresim'],
    ozel: [
      { id: 'degerler', ad: 'İl değerlerini göster', alt: 'Her ilin puanı haritada yazar', varsayilan: true },
      { id: 'adlar', ad: 'İl adlarını göster', alt: 'Küçük haritada açık; tüm Türkiye haritasında üzerine gelince görünür', varsayilan: false },
      { id: 'tikirti', ad: 'Son saniye tıkırtısı', alt: 'Sorunun son 3 saniyesinde kısa ses', varsayilan: true },
    ],
    kurallar: 'Savaş turu sayısı ve bot gücü kurulumda ve lobide seçilir.',
  },
  bilgi: {
    cihaz: ['ses', 'anlatici', 'titresim'],
    ozel: [
      { id: 'onayla', ad: 'Şıkkı onaylayarak gönder', alt: 'Yanlışlıkla dokunmaya karşı: önce seç, sonra Gönder', varsayilan: false },
      { id: 'tikirti', ad: 'Son saniye tıkırtısı', alt: 'Sorunun son 3 saniyesinde kısa ses', varsayilan: true },
    ],
    kurallar: 'Soru sayısı, süre, kategoriler ve bot gücü kurulumda ve lobide seçilir.',
  },
  cizbil: {
    cihaz: ['ses', 'anlatici', 'titresim'],
    ozel: [
      { id: 'tahminSesi', ad: 'Tahmin sesi', alt: 'Başkası tahmin yazınca kısa ses', varsayilan: false },
      { id: 'solak', ad: 'Solak düzen', alt: 'Çizim araçları tuvalin solunda', varsayilan: false },
    ],
    kurallar: 'Çizim süresi, herkesin kaç kez çizeceği ve kelime zorluğu kurulumda ve lobide seçilir.',
  },
  tabu: {
    cihaz: ['ses', 'anlatici', 'titresim'],
    ozel: [
      { id: 'tikirti', ad: 'Son saniye tıkırtısı', alt: 'Turun son 5 saniyesinde her saniye kısa ses', varsayilan: true },
      { id: 'buyukKart', ad: 'Büyük kart yazısı', alt: 'Kelime ve yasaklar daha iri; uzaktan okumak için', varsayilan: false },
      { id: 'otoOdak', ad: 'Yazı kutusuna otomatik geç', alt: 'Tur başlayınca klavye açılır (telefonda ekranı kaplayabilir)', varsayilan: false },
    ],
    kurallar: 'Anlatım biçimi (yazılı/sesli), tur süresi ve takım başına anlatım sayısı kurulumda ve lobide seçilir.',
  },
};
const BOS: OyunAyarTanim = { cihaz: ['ses', 'anlatici', 'titresim'], ozel: [], kurallar: '' };
export const oyunAyarTanim = (oyun: string): OyunAyarTanim => OYUN_AYAR[oyun] || BOS;

/** Oyuncunun o oyundaki özel ayarları (varsayılanlarla birleşik) */
export function oyunAyarOku(oyun: string): Record<string, boolean> {
  const kayit = ((profilOku()?.ayarlar?.oyunAyar as Record<string, Record<string, boolean>> | undefined)?.[oyun]) || {};
  return Object.fromEntries(oyunAyarTanim(oyun).ozel.map((a) => [a.id, typeof kayit[a.id] === 'boolean' ? kayit[a.id] : a.varsayilan]));
}
let onbellek = new Map<string, { ham: unknown; deger: Record<string, boolean> }>();
export function useOyunAyar(oyun: string): Record<string, boolean> {
  const oku = () => {
    const ham = profilOku()?.ayarlar?.oyunAyar;
    const o = onbellek.get(oyun);
    if (o && o.ham === ham) return o.deger;
    const deger = oyunAyarOku(oyun);
    onbellek.set(oyun, { ham, deger });
    if (onbellek.size > 50) onbellek = new Map();
    return deger;
  };
  return useSyncExternalStore(profilAbone, oku, oku);
}
