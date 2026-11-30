/**
 * Oyun temaları: oyun içi ögelerin (tahta, kart, taş, işaret, zemin, ses tonu) baştan sona yeniden çizildiği görünümler.
 * - Kişisel temalar: her oyuncu kendi ekranında seçer (hesap ayarları `tema[oyun]`), masadaki diğerlerini etkilemez.
 * - Masa temaları (Okey/Uno `oda.ayar.tema`): kurucu lobide seçer, herkes aynı desteyi görür.
 * Uygulama: oyun kökü `data-tema="<id>"` alır; styles/temalar/<oyun>.css değişkenleri ve gerekirse ögeleri yeniden tanımlar.
 * `durum: 'plan'` olanlar tasarım listesidir (docs/TEMALAR.md) — seçicide "Yakında" görünür.
 */
import { useSyncExternalStore } from 'react';
import { profilAbone, profilOku } from '../services/auth';

export interface Tema { id: string; ad: string; aciklama: string; renkler: [string, string, string]; durum: 'hazir' | 'plan'; masa?: boolean }
const T = (id: string, ad: string, aciklama: string, renkler: [string, string, string], durum: Tema['durum'] = 'plan', masa?: boolean): Tema => ({ id, ad, aciklama, renkler, durum, masa });

export const OYUN_TEMALARI: Record<string, Tema[]> = {
  tabu: [
    T('klasik', 'Mor Kart', 'Klasik mor kart, krem zemin', ['#7c3aed', '#fffaf0', '#dc2626'], 'hazir'),
    T('neon', 'Gece Kulübü', 'Siyah zemin, neon pembe-cam göbeği; parlayan kart ve sayaç', ['#0b0614', '#ff2bd6', '#22e4ff'], 'hazir'),
    T('defter', 'Okul Defteri', 'Kareli defter, kurşun kalem çizgileri, kırmızı kalem yasaklar', ['#f7f3e8', '#2b4c7e', '#d43c3c'], 'hazir'),
    T('tv', 'Stüdyo Yarışması', 'Işıklı stüdyo, LED skor tabelası, alkış efekti', ['#111827', '#fbbf24', '#ef4444']),
    T('kamp', 'Kamp Ateşi', 'Orman gecesi, ahşap tabela kart, kıvılcımlı sayaç', ['#1b2a1e', '#f97316', '#fde68a']),
  ],
  xox: [
    T('kagit', 'Kâğıt', 'El çizimi kalem işaretleri', ['#fffaf0', '#c2410c', '#1d4ed8'], 'hazir'),
    T('karatahta', 'Kara Tahta', 'Yeşil tahta, tebeşir çizgileri ve tozu', ['#1f3d33', '#f5f5f0', '#ffd166'], 'hazir'),
    T('neon', 'Neon', 'Karanlıkta parlayan tüp işaretler', ['#07070d', '#ff2bd6', '#22e4ff'], 'hazir'),
    T('kum', 'Kumsal', 'Islak kuma parmakla çizim, deniz kabuğu O', ['#e9d3a5', '#8b5e34', '#2a9d8f']),
  ],
  go: [
    T('kaya', 'Kaya Ağacı', 'Açık ahşap tahta, istiridye-arduvaz taşlar', ['#ddb065', '#111', '#f4f1ea'], 'hazir'),
    T('mermer', 'Mermer', 'Beyaz mermer tahta, oniks ve yeşim taşlar', ['#ecebe7', '#1c1c1c', '#7fb69a']),
    T('gece', 'Yıldızlı Gece', 'Takımyıldız çizgileri, gezegen taşlar', ['#0b132b', '#f2e9e4', '#5bc0be']),
  ],
  cizgi: [
    T('kagit', 'Kareli Kâğıt', 'Kalem çizgisi, silgi izi', ['#fffaf0', '#2563eb', '#dc2626'], 'hazir'),
    T('metro', 'Metro Haritası', 'İstasyonlar, renkli hatlar, kapışma kavşakları', ['#f8fafc', '#e11d48', '#0ea5e9']),
    T('yaris', 'Yarış Pisti', 'Asfalt şerit, araba başlar, damalı bitiş', ['#374151', '#facc15', '#f8fafc']),
  ],
  uno: [
    T('klasik', 'Klasik', 'Dört renk, beyaz oval', ['#d8323c', '#f2b417', '#2a6fdb'], 'hazir', true),
    T('dostlar', 'Sevimli Dostlar', 'Karakter kartları (özgün çizime yenilenecek)', ['#ffb3c7', '#9a5fe0', '#3fc56b'], 'hazir', true),
    T('tropik', 'Tropik Okyanus', 'Okyanus mavisi, tropik yapraklar', ['#0ea5e9', '#22c55e', '#facc15'], 'hazir', true),
    T('gece', 'Gece Parşömeni', 'Parşömen, altın yaldız, gece mavisi', ['#1e1b4b', '#dcbb62', '#f5f0e1'], 'hazir', true),
    T('piksel', 'Piksel', '8-bit kartlar, piksel sayılar, çiptün sesler', ['#0f0f1b', '#38bdf8', '#f472b6'], 'plan', true),
    T('cini', 'Çini', 'İznik desenli kart sırtı, kobalt-mercan renkler', ['#1e3a8a', '#ef4444', '#f8fafc'], 'plan', true),
  ],
  okey: [
    T('klasik', 'Klasik', 'Yeşil keçe, ahşap ıstaka', ['#0f4c4d', '#8a5a34', '#f6efdf'], 'hazir', true),
    T('seker', 'Şeker Pembe', 'Pembe, fiyonklu, şeker tonları', ['#ff8fb8', '#fff0f6', '#e0558a'], 'hazir', true),
    T('kahvehane', 'Kahvehane', 'Mermer masa, çay bardağı, tespih', ['#e7e5e4', '#7c2d12', '#b45309'], 'plan', true),
    T('altin', 'Saray', 'Kadife yeşil, altın varaklı taşlar', ['#064e3b', '#d4af37', '#fef3c7'], 'plan', true),
  ],
  pisti: [
    T('klasik', 'Klasik', 'Yeşil çuha, kırmızı sırt', ['#14532d', '#b91c1c', '#f8fafc'], 'hazir', true),
    T('cini', 'Çini Deste', 'Lale ve karanfil motifli yüz kartları', ['#1e3a8a', '#ef4444', '#f8fafc'], 'plan', true),
  ],
  domino: [
    T('klasik', 'Klasik', 'Okey taşları, keçe masa', ['#0f4c4d', '#f6efdf', '#d62839'], 'hazir', true),
    T('fildisi', 'Fildişi', 'Siyah zemin, fildişi taş, pirinç çivi', ['#111', '#f3ead3', '#b08d57'], 'plan', true),
  ],
  cizbil: [
    T('kagit', 'Beyaz Kâğıt', 'Tükenmez kalem paleti', ['#fff', '#111', '#2563eb']),
    T('duvar', 'Grafiti Duvarı', 'Tuğla duvar, sprey boya fırçaları', ['#7f1d1d', '#facc15', '#22d3ee']),
  ],
  haritahakimi: [
    T('anadolu', 'Anadolu', 'Bölge haritası, kale ve bayrak taşları', ['#e9d8a6', '#9b2226', '#005f73']),
    T('ada', 'Takımada', 'Adalar, köprüler, deniz savaşı', ['#90e0ef', '#0077b6', '#ffb703']),
    T('uzay', 'Galaksi', 'Gezegen sistemleri, uzay üsleri', ['#03045e', '#f72585', '#4cc9f0']),
  ],
};
/** Ortak tema verisi olmayan oyunlar (okey ailesinin hepsi) aynı listeyi kullanır */
const AILE: Record<string, string> = { yedili: 'okey', takim: 'okey', duz: 'okey', yuzbir: 'okey', remi: 'okey', kastet: 'okey' };
export const temalar = (oyun: string): Tema[] => OYUN_TEMALARI[AILE[oyun] || oyun] || [];
export const kisiselTemaVar = (oyun: string) => temalar(oyun).some((t) => t.durum === 'hazir' && !t.masa) && temalar(oyun).filter((t) => t.durum === 'hazir').length > 1;

/** Oyuncunun bu oyun için seçtiği kişisel tema (hesap ayarlarında) */
export function seciliTema(oyun: string): string {
  const s = (profilOku()?.ayarlar?.tema as Record<string, string> | undefined)?.[oyun];
  const l = temalar(oyun);
  return l.find((t) => t.id === s && t.durum === 'hazir' && !t.masa)?.id || l[0]?.id || 'klasik';
}
export function useOyunTema(oyun: string): string {
  return useSyncExternalStore(profilAbone, () => seciliTema(oyun), () => seciliTema(oyun));
}
