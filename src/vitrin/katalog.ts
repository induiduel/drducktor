/**
 * Vitrin kataloğu: oynanabilir oyunlar (masa motoru) + yakında gelecekler. Kategoriler buradan dizilir.
 * Yeni oyun: `OYUNLAR`'a ekle → oynanabilir ise `tur` masa motorundaki `OyunTur` olmalı (docs/OYUN_EKLEME.md).
 */
import { OYUNCU_SINIR, OYUN_ADI, type OdaAyar, type OyunTur } from '../services/masa/tipler';
import { OYUN_CUMLE } from '../components/masa/oyunKatalog';

export type KategoriId = 'parti' | 'birlikte' | 'okey' | 'kart' | 'tahta' | 'zeka' | 'minik' | 'yilbasi';
export interface Kategori { id: KategoriId; ad: string; alt: string; renk: string }
export interface OyunKarti {
  id: string; ad: string; cumle: string; kategori: KategoriId; renk: string;
  oyuncu: string; sure: string; etiket?: string[];
  /** Oynanabilir ise masa motoru türü; yoksa "yakında" kartı (plan: docs/OYUN_FIKIRLERI.md) */
  tur?: OyunTur;
  /** Kartın ön seçili masa ayarı (ör. Zekâ Soruları türü); kurulumda başlangıç değeri olur */
  ayar?: Partial<OdaAyar>;
  /** Kartın kendi küçük resmi (emoji); yoksa oyunun çizimi */
  simge?: string;
}

/** Sıra: kalabalık ve ortak oynanan oyunlar önde (en çok 10 kişi) */
export const KATEGORILER: Kategori[] = [
  { id: 'parti', ad: 'Parti', alt: 'Kalabalık masalar: takımlar, anlatma, blöf', renk: '#ff8fab' },
  { id: 'minik', ad: 'Çocuk (6–8 yaş)', alt: 'BİLSEM hazırlığı: resimli zekâ soruları', renk: '#4c6ef5' },
  { id: 'zeka', ad: 'Bilgi ve strateji', alt: 'Bil, fethet, kelime ve sayı düelloları', renk: '#5cc8f2' },
  { id: 'okey', ad: 'Okey ve taş', alt: 'Istakalı klasikler ve açık masa oyunları', renk: '#e8b04a' },
  { id: 'kart', ad: 'Kart', alt: 'Uno destesi ve 52’lik iskambil', renk: '#e4572e' },
  { id: 'tahta', ad: 'Tahta', alt: 'İki kişilik strateji', renk: '#c9a27a' },
  { id: 'yilbasi', ad: 'Yılbaşı ve Noel', alt: 'Fındık ile Leblebi’yle mevsimlik oyunlar', renk: '#b42330' },
  { id: 'birlikte', ad: 'Birlikte', alt: 'Herkes aynı takımda; birlikte kazan', renk: '#7fb069' },
];

const oyuncuYazi = ([a, b]: readonly [number, number]) => (a === b ? `${a} kişi` : `${a}–${b} kişi`);
const oyna = (tur: OyunTur, kategori: KategoriId, renk: string, sure: string, etiket?: string[]): OyunKarti => ({
  id: tur, tur, ad: OYUN_ADI[tur], cumle: OYUN_CUMLE[tur], kategori, renk, oyuncu: oyuncuYazi(OYUNCU_SINIR[tur]), sure, etiket,
});

const yakinda = (id: string, ad: string, kategori: KategoriId, renk: string, oyuncu: string, cumle: string, etiket?: string[]): OyunKarti => ({ id, ad, kategori, renk, oyuncu, sure: '', cumle, etiket });

export const OYUNLAR: OyunKarti[] = [
  /* ---- çocuk: tek oyun, 18 soru türü oyunun içinde ---- */
  oyna('minik', 'minik', '#4c6ef5', '5–30 dk', ['6–8 yaş', 'BİLSEM']),
  /* ---- parti (hepsi 2–10) ---- */
  oyna('tabu', 'parti', '#7c3aed', '15–30 dk', ['Takım']),
  oyna('cizbil', 'parti', '#ff6b9a', '10–25 dk', ['Çizim']),
  oyna('zincir', 'parti', '#3a86ff', '8–15 dk', ['Çizim']),
  oyna('yabanci', 'parti', '#3d405b', '8–15 dk', ['Blöf']),
  oyna('kurtgecesi', 'parti', '#2b2d42', '10–25 dk', ['Gizli rol']),
  oyna('isimsehir', 'parti', '#e07a2e', '10–20 dk', ['Klasik']),
  oyna('emoji', 'parti', '#ffb703', '8–15 dk', ['Botla da']),
  oyna('blof', 'parti', '#f4a261', '5–15 dk', ['Blöf']),
  oyna('yakin', 'parti', '#219ebc', '5–10 dk', ['Botla da']),
  /* ---- birlikte (ortak, co-op) ---- */
  oyna('atessu', 'birlikte', '#e4572e', '10–20 dk', ['Yeni', 'Ortak', 'Gerçek zamanlı']),
  oyna('sessizsira', 'birlikte', '#6a994e', '10–20 dk', ['Ortak', 'Botla da']),
  oyna('frekans', 'birlikte', '#219ebc', '10–15 dk', ['Ortak', 'Botla da']),
  oyna('hikaye', 'birlikte', '#a7c957', '10–20 dk', ['Ortak']),
  oyna('kilitli', 'birlikte', '#2a9d8f', '15 dk', ['Ortak', 'Bulmaca']),
  /* ---- bilgi ve strateji ---- */
  oyna('harita', 'zeka', '#005f73', '10–30 dk', ['81 il', 'Bil ve fethet']),
  oyna('bilgi', 'zeka', '#0077b6', '5–10 dk', ['Botla da']),
  oyna('kelimeavi', 'zeka', '#2a9d8f', '3–8 dk', ['Kelime']),
  oyna('kelimezinciri', 'zeka', '#48cae4', '5–10 dk', ['Hızlı']),
  oyna('sayi', 'zeka', '#5cc8f2', '5–10 dk', ['Botla da']),
  /* ---- okey ve taş ---- */
  oyna('yedili', 'okey', '#1f6feb', '10–20 dk', ['Popüler']),
  oyna('duz', 'okey', '#d62839', '10–15 dk', ['Klasik']),
  oyna('yuzbir', 'okey', '#b9860b', '20–30 dk', ['Klasik']),
  oyna('takim', 'okey', '#2a9d8f', '15–25 dk', ['Eşli']),
  oyna('kastet', 'okey', '#56341a', '15–20 dk'),
  oyna('remi', 'okey', '#e8a400', '15–20 dk'),
  oyna('domino', 'okey', '#3a5a8c', '5–10 dk', ['Hızlı']),
  /* ---- kart ---- */
  oyna('uno', 'kart', '#d8323c', '5–15 dk', ['Popüler', '16 mod']),
  oyna('pisti', 'kart', '#1d1d1f', '10 dk', ['Klasik']),
  oyna('batak', 'kart', '#264653', '15–25 dk', ['İhaleli']),
  oyna('king', 'kart', '#6a4c93', '40–60 dk', ['20 el']),
  oyna('gozkarari', 'kart', '#ef476f', '3–5 dk', ['Refleks']),
  /* ---- tahta ---- */
  oyna('go', 'tahta', '#8a5a34', '10–40 dk', ['Strateji']),
  oyna('cizgi', 'tahta', '#e76f51', '5 dk', ['Hızlı', 'Zar']),
  oyna('xox', 'tahta', '#2b6cb0', '1–3 dk', ['Hızlı']),
  oyna('tavla', 'tahta', '#7a3b1d', '5–15 dk', ['Zar']),
  oyna('dama', 'tahta', '#3d3d3d', '10–20 dk'),
  oyna('satranc', 'tahta', '#1d2b2a', '10–40 dk', ['Strateji']),
  oyna('dortbagla', 'tahta', '#d62839', '2–5 dk', ['Hızlı']),
  oyna('mangala', 'tahta', '#b07d48', '5–10 dk', ['Geleneksel']),
  oyna('agac', 'yilbasi', '#1e6b48', '5–10 dk', ['Yeni', 'Mevsimlik']),
  oyna('hediye', 'yilbasi', '#b42330', '5–10 dk', ['Yeni', 'Mevsimlik']),
];

export const oyunBul = (id: string) => OYUNLAR.find((o) => o.id === id);
export const ONE_CIKAN: OyunTur[] = ['harita', 'bilgi', 'cizbil', 'tabu', 'yedili', 'uno', 'yuzbir', 'go'];
