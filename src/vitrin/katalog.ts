/**
 * Vitrin kataloğu: oynanabilir oyunlar (masa motoru) + yakında gelecekler. Kategoriler buradan dizilir.
 * Yeni oyun: `OYUNLAR`'a ekle → oynanabilir ise `tur` masa motorundaki `OyunTur` olmalı (docs/OYUN_EKLEME.md).
 */
import { OYUNCU_SINIR, OYUN_ADI, type OdaAyar, type OyunTur } from '../services/masa/tipler';
import { MINIK_TURLER, TUR_BILGI } from '../minik/tipler';
import { OYUN_CUMLE } from '../components/masa/oyunKatalog';

export type KategoriId = 'parti' | 'birlikte' | 'okey' | 'kart' | 'tahta' | 'zeka' | 'minik';
export interface Kategori { id: KategoriId; ad: string; alt: string; renk: string }
export interface OyunKarti {
  id: string; ad: string; cumle: string; kategori: KategoriId; renk: string;
  oyuncu: string; sure: string; etiket?: string[];
  /** Oynanabilir ise masa motoru türü; yoksa "yakında" kartı (plan: docs/OYUN_FIKIRLERI.md) */
  tur?: OyunTur;
  /** Kartın ön seçili masa ayarı (ör. Minik Dâhiler türü); kurulumda başlangıç değeri olur */
  ayar?: Partial<OdaAyar>;
  /** Kartın kendi küçük resmi (emoji); yoksa oyunun çizimi */
  simge?: string;
}

/** Sıra: kalabalık ve ortak oynanan oyunlar önde (en çok 10 kişi) */
export const KATEGORILER: Kategori[] = [
  { id: 'parti', ad: 'Parti', alt: 'Kalabalık masalar: takımlar, anlatma, blöf', renk: '#ff8fab' },
  { id: 'minik', ad: 'Minik Dâhiler (6–8 yaş)', alt: 'BİLSEM tarzı resimli zekâ oyunları; okuma gerekmez', renk: '#ffa94d' },
  { id: 'zeka', ad: 'Bilgi ve strateji', alt: 'Bil, fethet, kelime ve sayı düelloları', renk: '#5cc8f2' },
  { id: 'okey', ad: 'Okey ve taş', alt: 'Istakalı klasikler ve açık masa oyunları', renk: '#e8b04a' },
  { id: 'kart', ad: 'Kart', alt: 'Uno destesi ve 52’lik iskambil', renk: '#e4572e' },
  { id: 'tahta', ad: 'Tahta', alt: 'İki kişilik strateji', renk: '#c9a27a' },
  { id: 'birlikte', ad: 'Birlikte', alt: 'Herkes aynı takımda; birlikte kazan', renk: '#7fb069' },
];

const oyuncuYazi = ([a, b]: readonly [number, number]) => (a === b ? `${a} kişi` : `${a}–${b} kişi`);
const oyna = (tur: OyunTur, kategori: KategoriId, renk: string, sure: string, etiket?: string[]): OyunKarti => ({
  id: tur, tur, ad: OYUN_ADI[tur], cumle: OYUN_CUMLE[tur], kategori, renk, oyuncu: oyuncuYazi(OYUNCU_SINIR[tur]), sure, etiket,
});

const yakinda = (id: string, ad: string, kategori: KategoriId, renk: string, oyuncu: string, cumle: string, etiket?: string[]): OyunKarti => ({ id, ad, kategori, renk, oyuncu, sure: '', cumle, etiket });

/** Minik Dâhiler: her soru türü ayrı kart, hepsi aynı masa motorunu (`minik`) o tür seçili açar */
const minikKart = (mod: (typeof MINIK_TURLER)[number]): OyunKarti => ({
  id: `minik${mod}`, tur: 'minik', ad: TUR_BILGI[mod].ad, cumle: `${TUR_BILGI[mod].kisa} ${TUR_BILGI[mod].ornek}. 6–8 yaş; tek başına ya da arkadaşlarla.`,
  kategori: 'minik', renk: TUR_BILGI[mod].renk, oyuncu: oyuncuYazi(OYUNCU_SINIR.minik), sure: '5 dk', etiket: ['Yeni', '6–8 yaş'], ayar: { minikMod: mod, minikKip: 'duello' }, simge: TUR_BILGI[mod].emoji,
});

export const OYUNLAR: OyunKarti[] = [
  /* ---- minik dâhiler ---- */
  { ...oyna('minik', 'minik', '#ffa94d', '10–30 dk', ['Yeni', '6–8 yaş', 'Sınav']), ad: 'Karışık Deneme', ayar: { minikMod: 'karisik', minikKip: 'deneme1' } },
  ...MINIK_TURLER.map(minikKart),
  /* ---- parti (hepsi 2–10) ---- */
  oyna('tabu', 'parti', '#7c3aed', '15–30 dk', ['Yeni', 'Takım']),
  oyna('cizbil', 'parti', '#ff6b9a', '10–25 dk', ['Çizim']),
  oyna('zincir', 'parti', '#3a86ff', '8–15 dk', ['Yeni', 'Çizim']),
  oyna('yabanci', 'parti', '#3d405b', '8–15 dk', ['Yeni', 'Blöf']),
  oyna('kurtgecesi', 'parti', '#2b2d42', '10–25 dk', ['Yeni', 'Gizli rol']),
  oyna('isimsehir', 'parti', '#e07a2e', '10–20 dk', ['Yeni', 'Klasik']),
  oyna('emoji', 'parti', '#ffb703', '8–15 dk', ['Yeni', 'Botla da']),
  oyna('blof', 'parti', '#f4a261', '5–15 dk', ['Yeni', 'Blöf']),
  oyna('yakin', 'parti', '#219ebc', '5–10 dk', ['Yeni', 'Botla da']),
  /* ---- birlikte (ortak, co-op) ---- */
  oyna('sessizsira', 'birlikte', '#6a994e', '10–20 dk', ['Yeni', 'Ortak', 'Botla da']),
  oyna('frekans', 'birlikte', '#219ebc', '10–15 dk', ['Yeni', 'Ortak', 'Botla da']),
  oyna('hikaye', 'birlikte', '#a7c957', '10–20 dk', ['Yeni', 'Ortak']),
  oyna('kilitli', 'birlikte', '#2a9d8f', '15 dk', ['Yeni', 'Ortak', 'Bulmaca']),
  /* ---- bilgi ve strateji ---- */
  oyna('harita', 'zeka', '#005f73', '10–30 dk', ['Yeni', '81 il', 'Bil ve fethet']),
  oyna('bilgi', 'zeka', '#0077b6', '5–10 dk', ['Yeni', 'Botla da']),
  oyna('kelimeavi', 'zeka', '#2a9d8f', '3–8 dk', ['Yeni', 'Kelime']),
  oyna('kelimezinciri', 'zeka', '#48cae4', '5–10 dk', ['Yeni', 'Hızlı']),
  oyna('sayi', 'zeka', '#5cc8f2', '5–10 dk', ['Yeni', 'Botla da']),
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
  oyna('batak', 'kart', '#264653', '15–25 dk', ['Yeni', 'İhaleli']),
  oyna('king', 'kart', '#6a4c93', '40–60 dk', ['Yeni', '20 el']),
  oyna('gozkarari', 'kart', '#ef476f', '3–5 dk', ['Yeni', 'Refleks']),
  /* ---- tahta ---- */
  oyna('go', 'tahta', '#8a5a34', '10–40 dk', ['Strateji']),
  oyna('cizgi', 'tahta', '#e76f51', '5 dk', ['Hızlı', 'Zar']),
  oyna('xox', 'tahta', '#2b6cb0', '1–3 dk', ['Hızlı']),
  oyna('tavla', 'tahta', '#7a3b1d', '5–15 dk', ['Yeni', 'Zar']),
  oyna('dama', 'tahta', '#3d3d3d', '10–20 dk', ['Yeni']),
  oyna('satranc', 'tahta', '#1d2b2a', '10–40 dk', ['Yeni', 'Strateji']),
  oyna('dortbagla', 'tahta', '#d62839', '2–5 dk', ['Yeni', 'Hızlı']),
  oyna('mangala', 'tahta', '#b07d48', '5–10 dk', ['Yeni', 'Geleneksel']),
];

export const oyunBul = (id: string) => OYUNLAR.find((o) => o.id === id);
export const ONE_CIKAN: OyunTur[] = ['harita', 'bilgi', 'cizbil', 'tabu', 'yedili', 'uno', 'yuzbir', 'go'];
