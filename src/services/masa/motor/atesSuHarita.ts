/**
 * Ateş ve Su — hikâye haritası (dünya haritası üzerinde ilerleme).
 *
 * Hikâye (docs/atessu-hikaye.md): ördek profesör ve simyacı Dr. Ducktor, yasaklı simyayla canavarlar yarattı; Kor'u (ateş) ve Damla'yı (su) da o yarattı ama ikisi kaçtı.
 * Yolculuk boyunca tuzakları aşar, laboratuvara giden yolu açığa çıkaran harita parçalarını toplarlar; sonunda profesörü durdururlar.
 *
 * Yapı (yüzlerce durağa ölçeklenir):
 *   BOLGELER → her bölge bir biyom/bölüm grubu; duraklar bölge içinde sıralıdır ve bölge bölge (sayfa sayfa) üretilebilir.
 *   Durak türleri: 'egitim' (konuşma balonlarıyla öğreten), 'hikaye' (ana yol; kapılardan geçilir), 'yan' (elmasla açılır, ödül verir).
 *   Açılma kuralı: `onceki` (hepsi bitmiş olmalı) ve/veya `elmas` (toplam en iyi elmas eşiği).
 * Saf veri + saf yardımcılar; motor (atesSu.ts) ve arayüz (AtesSuHarita.tsx) ikisi de buradan okur.
 */

import type { SandikTuru } from './atesSuSimya';

export type DurakTur = 'egitim' | 'hikaye' | 'yan';

export interface DurakOdul {
  para?: number;
  can?: number;
  /** TECHIZAT anahtarı */
  techizat?: string;
  /** harita parçası sayısı */
  parca?: number;
  /** hazine sandığı: içeriği sunucuda açılırken belirlenir (atesSuSimya.ts) */
  sandik?: SandikTuru;
}

export interface Durak {
  id: string;
  tur: DurakTur;
  /** bölüm kimliği (`bolumBul`; veri/atessu/<bolge>/<id>.json) */
  bolum: string;
  ad: string;
  /** harita üzerindeki konum (0–1000 × 0–600 SVG birimi) */
  x: number;
  y: number;
  /** açılma: bu duraklar bitmiş olmalı */
  onceki?: string[];
  /** açılma: toplam elmas en az bu kadar olmalı */
  elmas?: number;
  odul?: DurakOdul;
  /** hikâyenin asıl sonu (Ducktor'un itirafı, `SAHNELER.son`): bu durak bitince son sahne oynar; oyun sürebilir */
  hikayeSonu?: true;
  /** oyunun (şimdilik oynanabilir içeriğin) sonu: bu durak bitince el sonuçlanır. Tam olarak bir durakta durur */
  oyunSonu?: true;
}

export interface Bolge {
  id: string;
  ad: string;
  /** bölgeye girişte gösterilen hikâye metni */
  giris: string;
  /** bölge bitince gösterilen metin */
  cikis: string;
  tema: 'orman' | 'kuru' | 'magara' | 'lab' | 'deniz';
  /** haritadaki bölge alanı (SVG birimi) */
  alan: { x: number; y: number; w: number; h: number };
  duraklar: Durak[];
}

export interface Techizat {
  id: string; ad: string; aciklama: string;
  /** dükkân fiyatı (para) */
  fiyat: number;
  /** dükkânda satılmaya başladığı bölge (BOLGELER kimliği); o bölgeye varınca açılır */
  bolge: string;
}

/**
 * Teçhizat kataloğu. Etkiler küçük ve fizik ayarına bağlı (`hazirla(bolum, { techizat })`), pusula yalnız haritada.
 * Ödül olarak da gelir; dükkânda `satinAl` hamlesiyle para karşılığı alınır (fiyat ve kontrol motorda).
 */
export const TECHIZAT: Record<string, Techizat> = {
  pusula: { id: 'pusula', ad: 'Paslı Pusula', aciklama: 'Haritada sıradaki durağı parlatır.', fiyat: 25, bolge: 'orman' },
  ayakkabi: { id: 'ayakkabi', ad: 'Yaylı Ayakkabı', aciklama: 'Her bölümde bir kez havada ikinci zıplama.', fiyat: 60, bolge: 'orman' },
  eldiven: { id: 'eldiven', ad: 'Kaya Eldiveni', aciklama: 'Ağır taşları biraz daha kolay itersin.', fiyat: 50, bolge: 'orman' },
  kumSaati: { id: 'kumSaati', ad: 'Kum Saati', aciklama: 'Düşen tahtalar bir saniye geç düşer.', fiyat: 70, bolge: 'vadi' },
  buzKalkani: { id: 'buzKalkani', ad: 'Buz Kalkanı', aciklama: 'Kor her bölümde bir kez suya değince sönmez (kısa süre korunur).', fiyat: 80, bolge: 'vadi' },
  yagmurluk: { id: 'yagmurluk', ad: 'Yağmurluk', aciklama: 'Damla her bölümde bir kez lava değince buharlaşmaz (kısa süre korunur).', fiyat: 80, bolge: 'vadi' },
  fener: { id: 'fener', ad: 'Ateşböceği Feneri', aciklama: 'Karanlık mağaralarda ikinizin de ışığını büyütür.', fiyat: 60, bolge: 'magara' },
  miknatis: { id: 'miknatis', ad: 'Mıknatıslı Kemer', aciklama: 'İki kare yakındaki elmasları çeker.', fiyat: 90, bolge: 'magara' },
};
/** dükkân sırası */
export const TECHIZAT_SIRASI = Object.keys(TECHIZAT);

/** Oyuncunun vardığı en ileri bölgenin sırası (bulunulan ya da bitmiş duraklara göre) */
export function varilanBolge(il: { durak: string; bitti: string[] }): number {
  return [il.durak, ...il.bitti].reduce((m, id) => Math.max(m, BOLGELER.findIndex((b) => b.duraklar.some((d) => d.id === id))), 0);
}
/** Teçhizat dükkânda satılıyor mu (bölgesine varıldı mı) */
export const dukkandaMi = (id: string, il: { durak: string; bitti: string[] }) =>
  Object.hasOwn(TECHIZAT, id) && BOLGELER.findIndex((b) => b.id === TECHIZAT[id].bolge) <= varilanBolge(il);

export const CAN_BAS = 3;
export const CAN_EN_COK = 9;
export const HIKAYE_GIRIS =
  'Fırtınalı bir gece. Gözlüklü, önlüklü ördek profesör Dr. Ducktor, kale-laboratuvarında yasaklı Yaşam Özü\'nü bir lav parçasına ve bir yağmur damlasına döktü: Kor ile Damla gözlerini açtı. ' +
  '"Hepiniz benim ordumsunuz!" diye vakladı; kafeslerde kül böcekleri, cam yarasalar, mürekkep balçıkları kıpırdıyordu. Yardımcısı Vak kafes kapısını "kazara" açık bıraktı ve ikisi kaçtı. ' +
  'Laboratuvarın yolu gizli; yalnız dağılmış harita parçaları onu gösterebilir.';
export const HIKAYE_SON =
  'Son harita parçası yerine oturunca dev mekanik ördek göründü. Kor ile Damla Kara Kazan\'ın vanalarını birlikte kapattı ve son Yaşam Özü\'nü Ducktor\'u kurtarmak için kullandı. ' +
  'Profesör simyayı bıraktı; artık Kâhin Lili\'nin yanında iyi simya öğreniyor. Ama kazandan düşen bir kristal hâlâ parlıyor…';

export const BOLGELER: Bolge[] = [
  {
    id: 'orman', ad: 'Kıvılcım Ormanı', tema: 'orman', alan: { x: 20, y: 300, w: 330, h: 280 },
    giris: 'Kaçışın ilk gecesi. Kor ile Damla birbirlerinin gücünü tanımalı: biri lavdan, öbürü sudan geçer.',
    cikis: 'Ormanın kenarındaki sandıktan katlanmış bir kâğıt çıktı: üstünde bir dağ ve bir duman çizgisi. İlk harita parçası!',
    duraklar: [
      { id: 'o1', tur: 'egitim', bolum: 'kivilcim-ile-damla', ad: 'Kıvılcım ile Damla', x: 70, y: 530 },
      { id: 'o2', tur: 'egitim', bolum: 'nobetci-dugmeler', ad: 'Nöbetçi Düğmeler', x: 150, y: 480, onceki: ['o1'] },
      { id: 'o3', tur: 'egitim', bolum: 'kutu-basamak', ad: 'Kutu Basamak', x: 230, y: 520, onceki: ['o2'], odul: { para: 10, sandik: 'tahta' } },
      { id: 'o4', tur: 'hikaye', bolum: 'iki-asansor', ad: 'İki Asansör', x: 290, y: 440, onceki: ['o3'], odul: { para: 10 } },
      { id: 'o5', tur: 'hikaye', bolum: 'zehir-golu', ad: 'Zehir Gölü', x: 220, y: 370, onceki: ['o4'], odul: { para: 15, sandik: 'tahta' } },
      { id: 'o6', tur: 'yan', bolum: 'tahterevalli-ve-anahtar', ad: 'Tahterevalli Hazinesi', x: 90, y: 380, onceki: ['o4'], elmas: 8, odul: { techizat: 'pusula', para: 20, sandik: 'gumus' } },
      { id: 'o7', tur: 'yan', bolum: 'merdiven-sarmasik-ve-testi', ad: 'Merdiven, Sarmaşık ve Testi', x: 150, y: 330, onceki: ['o5'], odul: { para: 20 } },
      { id: 'o8', tur: 'hikaye', bolum: 'atesbocegi-patikasi', ad: 'Ateşböceği Patikası', x: 310, y: 375, onceki: ['o5'], odul: { para: 15 } },
      { id: 'o9', tur: 'hikaye', bolum: 'sandik-nobetci', ad: 'Sandık Nöbetçi', x: 250, y: 315, onceki: ['o8'], odul: { para: 15, sandik: 'tahta' } },
      { id: 'o10', tur: 'hikaye', bolum: 'sal-ve-asansor', ad: 'Sal ve Asansör', x: 330, y: 315, onceki: ['o9'], odul: { parca: 1, para: 20, sandik: 'tahta' } },
      { id: 'o11', tur: 'hikaye', bolum: 'capraz-kollar', ad: 'Çapraz Kollar', x: 230, y: 470, onceki: ['o10'], odul: { para: 20 } },
      { id: 'op', tur: 'hikaye', bolum: 'donuk-kugu', ad: 'Donuk Kuğu', x: 110, y: 450, onceki: ['o11'], odul: { para: 40, sandik: 'altin' } },
    ],
  },
  {
    id: 'vadi', ad: 'Kuru Vadi', tema: 'kuru', alan: { x: 330, y: 160, w: 330, h: 300 },
    giris: 'Ağaçlar seyreldi, toprak çatladı. Profesörün makaraları ve asılı tuzakları vadinin her yerinde.',
    cikis: 'Vadi çıkışındaki eski kulübenin sandığından ikinci harita parçası çıktı. Yol dağa doğru kıvrılıyor.',
    duraklar: [
      { id: 'v1', tur: 'hikaye', bolum: 'makara-ve-tas', ad: 'Makara ve Taş', x: 380, y: 400, onceki: ['op'], odul: { para: 15 } },
      { id: 'v2', tur: 'hikaye', bolum: 'asili-tuzaklar', ad: 'Asılı Tuzaklar', x: 480, y: 330, onceki: ['v1'], odul: { para: 15, sandik: 'tahta' } },
      { id: 'v4', tur: 'hikaye', bolum: 'yarik-vadi', ad: 'Yarık Vadi', x: 540, y: 360, onceki: ['v2'], odul: { para: 20, sandik: 'tahta' } },
      { id: 'v3', tur: 'yan', bolum: 'yaylar-ve-ruzgar', ad: 'Rüzgâr Sandığı', x: 600, y: 400, onceki: ['v1'], elmas: 14, odul: { can: 1, techizat: 'eldiven', sandik: 'gumus' } },
      { id: 'v5', tur: 'hikaye', bolum: 'yay-basamaklari', ad: 'Yay Basamakları', x: 600, y: 300, onceki: ['v4'], odul: { para: 20 } },
      { id: 'v6', tur: 'hikaye', bolum: 'kol-takasi', ad: 'Kol Takası', x: 520, y: 270, onceki: ['v5'], odul: { para: 20, sandik: 'tahta' } },
      { id: 'v7', tur: 'hikaye', bolum: 'coken-kopru', ad: 'Çöken Köprü', x: 440, y: 250, onceki: ['v6'], odul: { para: 20 } },
      { id: 'v8', tur: 'hikaye', bolum: 'ruzgar-bacasi', ad: 'Rüzgâr Bacası', x: 380, y: 300, onceki: ['v7'], odul: { para: 25, sandik: 'tahta' } },
      { id: 'v9', tur: 'hikaye', bolum: 'bocek-yuvasi', ad: 'Böcek Yuvası', x: 390, y: 200, onceki: ['v8'], odul: { para: 25 } },
      { id: 'v10', tur: 'hikaye', bolum: 'vadi-kapisi', ad: 'Vadi Kapısı', x: 480, y: 180, onceki: ['v9'], odul: { parca: 1, para: 30, sandik: 'gumus' } },
      { id: 'vp', tur: 'hikaye', bolum: 'magma-ordegi', ad: 'Magma Ördeği', x: 600, y: 200, onceki: ['v10'], odul: { para: 45, sandik: 'altin' } },
      { id: 'v11', tur: 'yan', bolum: 'ayna-vadisi', ad: 'Ayna Vadisi', x: 460, y: 420, onceki: ['v6'], elmas: 32, odul: { can: 1, para: 30, sandik: 'gumus' } },
    ],
  },
  {
    id: 'magara', ad: 'Yankı Mağaraları', tema: 'magara', alan: { x: 620, y: 40, w: 360, h: 330 },
    giris: 'Dağın içinden geçen mağaralar laboratuvara çıkıyor. Böcekler ve borular… profesör yakında.',
    cikis: 'Mağaranın sandığından üçüncü parça çıktı! Parçalar birleşince laboratuvarın kapısı ortaya çıktı.',
    duraklar: [
      { id: 'm1', tur: 'hikaye', bolum: 'isinlayici', ad: 'Işınlayıcı', x: 560, y: 250, onceki: ['vp'], odul: { para: 20 } },
      { id: 'm2', tur: 'yan', bolum: 'ruzgar-magarasi', ad: 'Yankı Hazinesi', x: 690, y: 320, onceki: ['m1'], elmas: 20, odul: { techizat: 'fener', para: 30, can: 1, sandik: 'altin' } },
      { id: 'm3', tur: 'hikaye', bolum: 'boru-sal-ve-bocek', ad: 'Boru, Sal ve Böcek', x: 700, y: 180, onceki: ['m1'], odul: { parca: 1, para: 20, sandik: 'gumus' } },
      { id: 'm5', tur: 'hikaye', bolum: 'catlak-magara', ad: 'Çatlak Mağara', x: 790, y: 150, onceki: ['m3'], odul: { para: 25, sandik: 'gumus' } },
      { id: 'm6', tur: 'hikaye', bolum: 'ayna-kuyusu', ad: 'Ayna Kuyusu', x: 800, y: 230, onceki: ['m5'], odul: { parca: 1, para: 25, sandik: 'gumus' } },
      { id: 'mp', tur: 'hikaye', bolum: 'konduktor-golem', ad: 'Kondüktör Golem', x: 900, y: 250, onceki: ['m6'], odul: { para: 50, sandik: 'altin' } },
      { id: 'm4', tur: 'hikaye', bolum: 'direk-ve-halat', ad: 'Laboratuvar Kapısı', x: 860, y: 100, onceki: ['mp'], odul: { para: 50, sandik: 'altin' }, hikayeSonu: true },
    ],
  },
  // Diyar IV — Derinlerin Krallığı (docs/atessu-hikaye.md, bölge 31–40). Diyar I'in 4–10. bölgeleri ile Diyar II–III henüz oyunda yok:
  // belgedeki sıra korunur, Diyar IV haritanın denizinde (sağ alt) durur ve oyundaki son hikâye durağına (m4) kilitle bağlanır.
  {
    id: 'kiyi', ad: 'Kıyı Mağaraları', tema: 'deniz', alan: { x: 850, y: 390, w: 135, h: 195 },
    giris: 'Damla kökenini arıyor: yağmurun indiği deniz. Kıyı mağaralarında gelgit gelip gidiyor; Kor su yükselmeden geçmeli.',
    cikis: 'Mağaranın dibinde mercan kokan bir akıntı: Derinlerin Krallığı\'nın kapısı açıldı.',
    duraklar: [
      { id: 'k1', tur: 'egitim', bolum: 'gelgit-magarasi', ad: 'Gelgit Mağarası', x: 885, y: 420, onceki: ['m4'], odul: { para: 15 } },
      { id: 'k2', tur: 'egitim', bolum: 'ada-tasi', ad: 'Ada Taşı', x: 955, y: 445, onceki: ['k1'], odul: { para: 15, sandik: 'tahta' } },
      { id: 'k3', tur: 'hikaye', bolum: 'nobetci-kaya', ad: 'Nöbetçi Kaya', x: 895, y: 495, onceki: ['k2'], odul: { para: 20 } },
      { id: 'k4', tur: 'hikaye', bolum: 'kiyi-kapisi', ad: 'Kıyı Kapısı', x: 955, y: 530, onceki: ['k3'], odul: { para: 30, sandik: 'gumus' } },
    ],
  },
  {
    id: 'mercan', ad: 'Mercan Bahçesi', tema: 'deniz', alan: { x: 670, y: 400, w: 160, h: 185 },
    giris: 'Su Kraliçesi Dalga\'nın bahçesi. Kor burada çok zayıf: yalnız mercanların hava kabarcıkları onu korur.',
    cikis: 'Dalga, Damla\'ya "kızım" dedi ve Kor\'a sırtını döndü. İnci Sarayı\'nın yolu ileride, ama ikisi el ele.',
    duraklar: [
      { id: 'c1', tur: 'egitim', bolum: 'hava-kabarcigi', ad: 'Hava Kabarcığı', x: 800, y: 440, onceki: ['k4'], odul: { para: 15 } },
      { id: 'c2', tur: 'egitim', bolum: 'kabarciktan-kabarciga', ad: 'Kabarcıktan Kabarcığa', x: 725, y: 435, onceki: ['c1'], odul: { para: 20, sandik: 'tahta' } },
      { id: 'c3', tur: 'hikaye', bolum: 'ates-mercani', ad: 'Ateş Mercanı', x: 765, y: 495, onceki: ['c2'], odul: { para: 20 } },
      { id: 'c4', tur: 'hikaye', bolum: 'mercan-kapisi', ad: 'Mercan Kapısı', x: 705, y: 535, onceki: ['c3'], odul: { para: 35, sandik: 'altin' }, oyunSonu: true },
    ],
  },
];

/** Bütün duraklar, harita sırasıyla */
export const DURAKLAR: Durak[] = BOLGELER.flatMap((b) => b.duraklar);
const DIZIN = new Map(DURAKLAR.map((d) => [d.id, d]));
const tekIsaret = (k: 'hikayeSonu' | 'oyunSonu'): string => {
  const l = DURAKLAR.filter((d) => d[k]);
  if (l.length !== 1) throw new Error(`Ateş ve Su haritası: tam bir durakta \`${k}\` olmalı (${l.length})`);
  return l[0].id;
};
/** Oyunun son durağı (açık `oyunSonu` işareti; en son eklenen durak değil): bitince el sonuçlanır */
export const SON_DURAK = tekIsaret('oyunSonu');
/** Hikâyenin asıl sonu (açık `hikayeSonu` işareti): bitince son sahne (Ducktor'un itirafı) oynar */
export const HIKAYE_SONU_DURAK = tekIsaret('hikayeSonu');
export const ILK_DURAK = DURAKLAR[0].id;

export const durakBul = (id: string): Durak | undefined => DIZIN.get(id);
export const bolumDuragi = (bolum: string): Durak | undefined => DURAKLAR.find((d) => d.bolum === bolum);
export const durakBolgesi = (id: string): Bolge | undefined => BOLGELER.find((b) => b.duraklar.some((d) => d.id === id));

export interface HaritaIlerleme {
  bitti: string[];
  /** toplam en iyi elmas */
  elmas: number;
}

export function durakAcikMi(d: Durak, i: HaritaIlerleme): boolean {
  if (d.onceki && !d.onceki.every((o) => i.bitti.includes(o))) return false;
  if (d.elmas && i.elmas < d.elmas) return false;
  return true;
}

export const acikDuraklar = (i: HaritaIlerleme): Durak[] => DURAKLAR.filter((d) => durakAcikMi(d, i));

/** Bir durağı bitirince sıradaki ana yol (eğitim/hikâye) durağı: bunu `onceki` olarak gösteren ilk ana durak */
export function sonrakiAna(id: string): Durak | undefined {
  return DURAKLAR.find((d) => d.tur !== 'yan' && d.onceki?.includes(id));
}

/** Can bitince dönülen yer: durağın bölgesindeki ilk ana durak */
export function bolgeBasi(id: string): Durak {
  const b = durakBolgesi(id);
  return b?.duraklar.find((d) => d.tur !== 'yan') || DURAKLAR[0];
}

/** Bir durağın eksik koşulunu okunur anlatır (kilit simgesinin altı için) */
export function kilitNedeni(d: Durak, i: HaritaIlerleme): string | null {
  const eksik = (d.onceki || []).filter((o) => !i.bitti.includes(o)).map((o) => durakBul(o)?.ad || o);
  if (eksik.length) return `Önce: ${eksik.join(', ')}`;
  if (d.elmas && i.elmas < d.elmas) return `${d.elmas} elmas gerekli (${i.elmas})`;
  return null;
}
