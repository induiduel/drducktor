/**
 * Vitrin kataloğu: oynanabilir oyunlar (masa motoru) + yakında gelecekler. Kategoriler buradan dizilir.
 * Yeni oyun: `OYUNLAR`'a ekle → oynanabilir ise `tur` masa motorundaki `OyunTur` olmalı (docs/OYUN_EKLEME.md).
 */
import { OYUNCU_SINIR, OYUN_ADI, type OyunTur } from '../services/masa/tipler';
import { OYUN_CUMLE } from '../components/masa/oyunKatalog';

export type KategoriId = 'parti' | 'birlikte' | 'okey' | 'kart' | 'tahta' | 'zeka';
export interface Kategori { id: KategoriId; ad: string; alt: string; renk: string }
export interface OyunKarti {
  id: string; ad: string; cumle: string; kategori: KategoriId; renk: string;
  oyuncu: string; sure: string; etiket?: string[];
  /** Oynanabilir ise masa motoru türü; yoksa "yakında" kartı (plan: docs/OYUN_FIKIRLERI.md) */
  tur?: OyunTur;
}

/** Sıra: kalabalık ve ortak oynanan oyunlar önde (en çok 10 kişi) */
export const KATEGORILER: Kategori[] = [
  { id: 'parti', ad: 'Parti', alt: 'Kalabalık masalar: takımlar, anlatma, blöf', renk: '#ff8fab' },
  { id: 'birlikte', ad: 'Birlikte', alt: 'Herkes aynı takımda; birlikte kazan', renk: '#7fb069' },
  { id: 'zeka', ad: 'Bilgi ve strateji', alt: 'Bil, fethet, kelime ve sayı düelloları', renk: '#5cc8f2' },
  { id: 'okey', ad: 'Okey ve taş', alt: 'Istakalı klasikler ve açık masa oyunları', renk: '#e8b04a' },
  { id: 'kart', ad: 'Kart', alt: 'Uno destesi ve 52’lik iskambil', renk: '#e4572e' },
  { id: 'tahta', ad: 'Tahta', alt: 'İki kişilik strateji', renk: '#c9a27a' },
];

const oyuncuYazi = ([a, b]: readonly [number, number]) => (a === b ? `${a} kişi` : `${a}–${b} kişi`);
const oyna = (tur: OyunTur, kategori: KategoriId, renk: string, sure: string, etiket?: string[]): OyunKarti => ({
  id: tur, tur, ad: OYUN_ADI[tur], cumle: OYUN_CUMLE[tur], kategori, renk, oyuncu: oyuncuYazi(OYUNCU_SINIR[tur]), sure, etiket,
});

const yakinda = (id: string, ad: string, kategori: KategoriId, renk: string, oyuncu: string, cumle: string, etiket?: string[]): OyunKarti => ({ id, ad, kategori, renk, oyuncu, sure: '', cumle, etiket });

export const OYUNLAR: OyunKarti[] = [
  /* ---- parti (3–10) ---- */
  oyna('tabu', 'parti', '#7c3aed', '15–30 dk', ['Yeni', 'Takım']),
  yakinda('cizbil', 'Çiz Bil', 'parti', '#ff8fab', '3–10 kişi', 'Biri çizer, herkes yazarak tahmin eder; erken bilen çok puan alır.', ['Takım']),
  yakinda('yabanci', 'Aramızdaki Yabancı', 'parti', '#e76f51', '4–10 kişi', 'Herkes aynı yeri bilir, biri bilmez. Soru sor, yabancıyı bul; yabancı da yeri tahmin etsin.'),
  yakinda('kurtgecesi', 'Kurt Gecesi', 'parti', '#3d405b', '5–10 kişi', 'Köylüler gündüz oylar, kurtlar gece seçer. Gizli roller, sesli ya da yazılı tartışma.'),
  yakinda('isimsehir', 'İsim Şehir', 'parti', '#f4a261', '2–10 kişi', 'Harf gelir, süre başlar: isim, şehir, hayvan, eşya… Aynı cevabı yazanın puanı yarıya düşer.'),
  yakinda('emoji', 'Emoji Bilmece', 'parti', '#ffb703', '2–10 kişi', 'Film, şarkı ya da atasözünü yalnız emojiyle anlat; ilk bilen kazanır.'),
  yakinda('blof', 'Blöf', 'parti', '#f4a261', '3–8 kişi', 'Kartını kapalı söyle; inanan kazanır, yakalanan alır.'),
  yakinda('yakin', 'Kim Daha Yakın?', 'parti', '#219ebc', '2–10 kişi', 'Galata Kulesi kaç metre? En yakın tahmin puanı alır; uzaklık kadar puan kaybı.'),
  /* ---- birlikte (ortak, co-op) ---- */
  yakinda('kilitli', 'Kilitli Oda', 'birlikte', '#2a9d8f', '2–6 kişi', 'Her oyuncu farklı ipucunu görür; konuşarak şifreleri çözün, süre bitmeden odadan çıkın.', ['Ortak']),
  yakinda('sessizsira', 'Sessiz Sıra', 'birlikte', '#6a994e', '2–8 kişi', 'Konuşmadan, sırayla değil: elindeki sayıları hep birlikte küçükten büyüğe masaya bırakın.', ['Ortak']),
  yakinda('frekans', 'Aynı Frekans', 'birlikte', '#8ecae6', '2–10 kişi', 'İki uç arasında gizli nokta: ipucuyla takımını oraya yaklaştır.', ['Ortak']),
  yakinda('hikaye', 'Ortak Hikâye', 'birlikte', '#a7c957', '3–8 kişi', 'Sırayla birer cümle; herkesin gizli kelimesi var. Hikâye kopmadan hepsini yerleştirin.', ['Ortak']),
  /* ---- bilgi ve strateji ---- */
  yakinda('haritahakimi', 'Harita Hâkimi', 'zeka', '#0077b6', '2–6 kişi', 'Bilgi sorusuyla bölge kap, komşuna saldır, kaleni koru. Haritanın en büyük parçası kimin olacak?', ['Bil ve fethet', 'Takım']),
  yakinda('bilgiduello', 'Bilgi Düellosu', 'zeka', '#5cc8f2', '2–10 kişi', 'Hızlı genel kültür turları; en hızlı doğru en çok puanı alır.'),
  yakinda('kelime', 'Kelime Avı', 'zeka', '#2a9d8f', '2–6 kişi', 'Harf ızgarasında süre bitmeden en çok kelimeyi bul.'),
  yakinda('kelimezinciri', 'Kelime Zinciri', 'zeka', '#48cae4', '2–8 kişi', 'Son harfle yeni kelime, her tur süre kısalır; tekrar eden ya da duran elenir.'),
  yakinda('sayi', 'Sayı Bulmaca', 'zeka', '#5cc8f2', '2 kişi', 'Rakibin gizli sayısını artı-eksi ipuçlarıyla bul.'),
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
  yakinda('batak', 'Batak', 'kart', '#264653', '4 kişi', 'İhaleli, kozlu el alma oyunu; eşli ya da tekli.'),
  yakinda('king', 'King', 'kart', '#6a4c93', '4 kişi', 'Ceza ve koz elleriyle uzun soluklu klasik.'),
  yakinda('gozkarari', 'Göz Kararı', 'kart', '#ef476f', '2–8 kişi', 'Ortadaki kartla elindeki kartın ortak simgesini ilk gören kapar. Saf refleks.'),
  /* ---- tahta ---- */
  oyna('go', 'tahta', '#8a5a34', '10–40 dk', ['Strateji']),
  oyna('cizgi', 'tahta', '#e76f51', '5 dk', ['Hızlı', 'Zar']),
  oyna('xox', 'tahta', '#2b6cb0', '1–3 dk', ['Hızlı']),
  yakinda('tavla', 'Tavla', 'tahta', '#7a3b1d', '2 kişi', 'Zarı at, pulları topla: mars, oyun ve kapı.'),
  yakinda('dama', 'Dama', 'tahta', '#3d3d3d', '2 kişi', 'Türk daması: düz ilerle, zorunlu al, dama ol.'),
  yakinda('satranc', 'Satranç', 'tahta', '#1d2b2a', '2 kişi', 'Süreli ya da süresiz klasik satranç.'),
  yakinda('dortbagla', 'Dört Bağla', 'tahta', '#d62839', '2 kişi', 'Pulu bırak, dört tanesini yan yana diz.'),
  yakinda('mangala', 'Mangala', 'tahta', '#b07d48', '2 kişi', 'Kuyulardan taş dağıt, hazineni doldur.'),
];

export const oyunBul = (id: string) => OYUNLAR.find((o) => o.id === id);
export const ONE_CIKAN: OyunTur[] = ['tabu', 'yedili', 'uno', 'yuzbir', 'go'];
