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
  /** haritadaki bölge alanı (SVG birimi; kendi sayfasının 1000×600 alanında) */
  alan: { x: number; y: number; w: number; h: number };
  /** harita sayfası (yoksa 0): her sayfa ayrı bir 1000×600 harita. 0 = Diyar I–IV, 1 = Diyar V, 2 = Diyar VI (bkz. SAYFALAR) */
  sayfa?: number;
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
  // belgedeki sıra korunur, Diyar IV haritanın denizinde (sağ alt, güney kıyısı ve kuzeybatı) durur ve oyundaki son hikâye durağına (m4) kilitle bağlanır.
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
      { id: 'c4', tur: 'hikaye', bolum: 'mercan-kapisi', ad: 'Mercan Kapısı', x: 705, y: 535, onceki: ['c3'], odul: { para: 35, sandik: 'altin' } },
    ],
  },
  // Bölge 33–34 denizin güney kıyısında (batı yönüne), 35–40 haritanın kuzeybatısındaki açık denizde.
  {
    id: 'gemi', ad: 'Batık Gemi', tema: 'deniz', alan: { x: 505, y: 465, w: 150, h: 120 },
    giris: 'Mercanların ardında yan yatmış dev bir gemi. Güvertesi eğik: durana kayma, yürüyene ağır yol.',
    cikis: 'Kaptan köşkünde paslı bir pusula buldular. İğnesi kuzeyi değil, derinleri gösteriyor.',
    duraklar: [
      { id: 'g1', tur: 'egitim', bolum: 'egik-guverte', ad: 'Eğik Güverte', x: 630, y: 490, onceki: ['c4'], odul: { para: 15 } },
      { id: 'g2', tur: 'egitim', bolum: 'ambar-kapagi', ad: 'Ambar Kapağı', x: 565, y: 495, onceki: ['g1'], odul: { para: 20, sandik: 'tahta' } },
      { id: 'g3', tur: 'hikaye', bolum: 'pasli-pusula', ad: 'Paslı Pusula', x: 615, y: 545, onceki: ['g2'], odul: { para: 20 } },
      { id: 'g4', tur: 'hikaye', bolum: 'hayalet-ahtapot', ad: 'Hayalet Ahtapot', x: 540, y: 550, onceki: ['g3'], odul: { para: 35, sandik: 'gumus' } },
    ],
  },
  {
    id: 'yosun', ad: 'Deniz Yosunu Ormanı', tema: 'deniz', alan: { x: 355, y: 465, w: 145, h: 120 },
    giris: 'Boy boy yosunlar ayağa dolanıyor. Kor\'un ateş topu yosunu yakar, ama yosun çabuk büyür.',
    cikis: 'Yosunların arasından bir ip uzanıyor: kuzeydeki ışıklı derinliğe iniyor.',
    duraklar: [
      { id: 'y1', tur: 'egitim', bolum: 'yosun-tarlasi', ad: 'Yosun Tarlası', x: 475, y: 490, onceki: ['g4'], odul: { para: 15 } },
      { id: 'y2', tur: 'egitim', bolum: 'yanan-yosun', ad: 'Yanan Yosun', x: 410, y: 495, onceki: ['y1'], odul: { para: 20, sandik: 'tahta' } },
      { id: 'y3', tur: 'hikaye', bolum: 'yosun-yilani', ad: 'Yosun Yılanı', x: 460, y: 548, onceki: ['y2'], odul: { para: 25 } },
      { id: 'y4', tur: 'hikaye', bolum: 'yosun-ipi', ad: 'Yosun İpi', x: 385, y: 550, onceki: ['y3'], odul: { para: 35, sandik: 'gumus' } },
    ],
  },
  {
    id: 'derinlik', ad: 'Işıklı Derinlik', tema: 'deniz', alan: { x: 225, y: 20, w: 100, h: 135 },
    giris: 'Işığın bittiği yer. Kor\'un alevi bile sönük; yolu yalnız fener balıkları gösteriyor.',
    cikis: 'Bir fener balığı onlara bir damla fosfor bıraktı. Karanlıkta bile birbirlerini bulabilecekler.',
    duraklar: [
      { id: 'd1', tur: 'egitim', bolum: 'fener-baligi', ad: 'Fener Balığı', x: 250, y: 45, onceki: ['y4'], odul: { para: 20 } },
      { id: 'd2', tur: 'egitim', bolum: 'fosfor-damlasi', ad: 'Fosfor Damlası', x: 300, y: 60, onceki: ['d1'], odul: { para: 20, sandik: 'tahta' } },
      { id: 'd3', tur: 'hikaye', bolum: 'fosfor-yolu', ad: 'Fosfor Yolu', x: 255, y: 95, onceki: ['d2'], odul: { para: 25 } },
      { id: 'd4', tur: 'hikaye', bolum: 'derin-gecit', ad: 'Derin Geçit', x: 300, y: 110, onceki: ['d3'], odul: { para: 35, sandik: 'gumus' } },
    ],
  },
  {
    id: 'akinti', ad: 'Akıntı Labirenti', tema: 'deniz', alan: { x: 122, y: 20, w: 100, h: 135 },
    giris: 'Su burada hiç durmuyor. Akıntı okları kimi yolu kısaltıyor, kimini imkânsız kılıyor.',
    cikis: 'Labirentin çıkışında akıntı kabuğu: içinde sarayın uğultusu duyuluyor.',
    duraklar: [
      { id: 'a1', tur: 'egitim', bolum: 'akinti-oklari', ad: 'Akıntı Okları', x: 195, y: 45, onceki: ['d4'], odul: { para: 20 } },
      { id: 'a2', tur: 'egitim', bolum: 'ters-akinti', ad: 'Ters Akıntı', x: 145, y: 60, onceki: ['a1'], odul: { para: 20, sandik: 'tahta' } },
      { id: 'a3', tur: 'hikaye', bolum: 'girdap-vatozu', ad: 'Girdap Vatozu', x: 195, y: 100, onceki: ['a2'], odul: { para: 25 } },
      { id: 'a4', tur: 'hikaye', bolum: 'akinti-kabugu', ad: 'Akıntı Kabuğu', x: 145, y: 115, onceki: ['a3'], odul: { para: 35, sandik: 'gumus' } },
    ],
  },
  {
    id: 'saray', ad: 'İnci Sarayı', tema: 'deniz', alan: { x: 20, y: 20, w: 100, h: 135 },
    giris: 'Kraliçe Dalga\'nın sarayı. Salonları kendi kendine döner; kapılar sırayla açılır, sırayla kapanır.',
    cikis: 'Muhafızlar çekildi. Saray avlusundan aşağı, buz gibi bir kuyu iniyor.',
    duraklar: [
      { id: 's1', tur: 'egitim', bolum: 'donen-salon', ad: 'Dönen Salon', x: 95, y: 45, onceki: ['a4'], odul: { para: 20 } },
      { id: 's2', tur: 'egitim', bolum: 'inci-kapilar', ad: 'İnci Kapılar', x: 45, y: 60, onceki: ['s1'], odul: { para: 25, sandik: 'tahta' } },
      { id: 's3', tur: 'hikaye', bolum: 'saray-muhafizi', ad: 'Saray Muhafızı', x: 95, y: 100, onceki: ['s2'], odul: { para: 25 } },
      { id: 's4', tur: 'hikaye', bolum: 'inci-salonu', ad: 'İnci Salonu', x: 45, y: 115, onceki: ['s3'], odul: { para: 40, sandik: 'gumus' } },
    ],
  },
  {
    id: 'buzkuyu', ad: 'Buz Kuyusu', tema: 'deniz', alan: { x: 20, y: 160, w: 100, h: 135 },
    giris: 'Kuyunun suyu donup çözülüyor. Buz tutunca Kor geçebilir; çatırdarsa geri durmalı.',
    cikis: 'Kuyunun dibinde kutup suyu: Damla bir yudum alınca Kor\'un elini daha sıkı tuttu.',
    duraklar: [
      { id: 'b1', tur: 'egitim', bolum: 'donan-su', ad: 'Donan Su', x: 45, y: 185, onceki: ['s4'], odul: { para: 20 } },
      { id: 'b2', tur: 'egitim', bolum: 'buz-kopru', ad: 'Buz Köprü', x: 95, y: 200, onceki: ['b1'], odul: { para: 25, sandik: 'tahta' } },
      { id: 'b3', tur: 'hikaye', bolum: 'murekkep-baligi', ad: 'Mürekkep Balığı', x: 45, y: 240, onceki: ['b2'], odul: { para: 30 } },
      { id: 'b4', tur: 'hikaye', bolum: 'kutup-suyu', ad: 'Kutup Suyu', x: 95, y: 255, onceki: ['b3'], odul: { para: 40, sandik: 'gumus' } },
    ],
  },
  {
    id: 'bahce', ad: 'Kraliçenin Bahçesi', tema: 'deniz', alan: { x: 122, y: 160, w: 100, h: 135 },
    giris: 'Dalga bahçesini ikiye böldü: Kor yukarıdan, Damla aşağıdan. Aralarındaki bağ uzaklaştıkça zayıflıyor.',
    cikis: 'Gelgit çiçeği iki yolun buluştuğu yerde açtı. Tahtın kapısı ardında.',
    duraklar: [
      { id: 'h1', tur: 'egitim', bolum: 'ayri-yollar', ad: 'Ayrı Yollar', x: 145, y: 185, onceki: ['b4'], odul: { para: 20 } },
      { id: 'h2', tur: 'egitim', bolum: 'gumus-yol', ad: 'Gümüş Yol', x: 195, y: 200, onceki: ['h1'], odul: { para: 25, sandik: 'tahta' } },
      { id: 'h3', tur: 'hikaye', bolum: 'kopekbaligi-gecidi', ad: 'Köpek Balığı Geçidi', x: 145, y: 240, onceki: ['h2'], odul: { para: 30 } },
      { id: 'h4', tur: 'hikaye', bolum: 'gelgit-cicegi', ad: 'Gelgit Çiçeği', x: 195, y: 255, onceki: ['h3'], odul: { para: 40, sandik: 'gumus' } },
    ],
  },
  {
    id: 'taht', ad: 'Dalga\'nın Tahtı', tema: 'deniz', alan: { x: 225, y: 160, w: 100, h: 135 },
    giris: 'Taht salonu. Dalga son kez sınayacak: Damla krallıkta mı kalacak, Kor\'la mı gidecek?',
    cikis: 'Damla Kor\'u seçti. Dalga gözyaşını bir taşa döktü ve verdi: Gelgit Taşı. "Su nereye giderse gitsin, denize döner."',
    duraklar: [
      { id: 't1', tur: 'egitim', bolum: 'tahtin-esigi', ad: 'Tahtın Eşiği', x: 250, y: 185, onceki: ['h4'], odul: { para: 25 } },
      { id: 't2', tur: 'hikaye', bolum: 'bag-cubugu', ad: 'Bağ Çubuğu', x: 300, y: 200, onceki: ['t1'], odul: { para: 30, sandik: 'tahta' } },
      { id: 't3', tur: 'hikaye', bolum: 'ayrilik', ad: 'Ayrılık', x: 250, y: 240, onceki: ['t2'], odul: { para: 35 } },
      { id: 'tp', tur: 'hikaye', bolum: 'dalganin-tahti', ad: 'Dalga\'nın Tahtı', x: 300, y: 260, onceki: ['t3'], odul: { para: 60, sandik: 'altin' } },
    ],
  },
  // Diyar V — Kor Dağları (docs/atessu-hikaye.md, bölge 41–50): kendi harita sayfasında (sayfa 1), üst sıra soldan sağa, alt sıra sağdan sola.
  // Diyar IV'ün son durağına (tp) kilitle bağlıdır.
  {
    id: 'duman', ad: 'Duman Patikası', tema: 'magara', sayfa: 1, alan: { x: 20, y: 30, w: 180, h: 265 },
    giris: 'Gelgit Taşı\'nın ardında dağlar tütüyor. Kor\'un kökeni burada: Kor Dağları. Sıcak hava akımları Kor\'u havalandırır, Damla\'yı yerde bırakır.',
    cikis: 'Patikanın sonunda bir şişe dolusu duman: içinde bir ejderin uzak kükremesi.',
    duraklar: [
      { id: 'dm1', tur: 'egitim', bolum: 'duman-patikasi', ad: 'Duman Patikası', x: 65, y: 78, onceki: ['tp'], odul: { para: 25 } },
      { id: 'dm2', tur: 'egitim', bolum: 'sicak-baca', ad: 'Sıcak Baca', x: 150, y: 110, onceki: ['dm1'], odul: { para: 25, sandik: 'tahta' } },
      { id: 'dm3', tur: 'hikaye', bolum: 'duman-kurdu', ad: 'Duman Kurdu', x: 74, y: 168, onceki: ['dm2'], odul: { para: 30 } },
      { id: 'dm4', tur: 'hikaye', bolum: 'duman-sisesi', ad: 'Duman Şişesi', x: 146, y: 205, onceki: ['dm3'], odul: { para: 40, sandik: 'gumus' } },
    ],
  },
  {
    id: 'obsidyen', ad: 'Obsidyen Ocakları', tema: 'magara', sayfa: 1, alan: { x: 216, y: 30, w: 180, h: 265 },
    giris: 'Lav ocakları. Damla buraya hiç ait değil, ama suyu lavı bir süreliğine taşa çevirebiliyor.',
    cikis: 'Obsidyen kaplumbağa kabuğundan bir parça bıraktı: kapkara, ayna gibi bir taş.',
    duraklar: [
      { id: 'ob1', tur: 'egitim', bolum: 'obsidyen-ocagi', ad: 'Obsidyen Ocağı', x: 261, y: 78, onceki: ['dm4'], odul: { para: 28 } },
      { id: 'ob2', tur: 'egitim', bolum: 'iki-tas', ad: 'İki Taş', x: 346, y: 110, onceki: ['ob1'], odul: { para: 28, sandik: 'tahta' } },
      { id: 'ob3', tur: 'hikaye', bolum: 'obsidyen-kaplumbaga', ad: 'Obsidyen Kaplumbağa', x: 270, y: 168, onceki: ['ob2'], odul: { para: 33 } },
      { id: 'ob4', tur: 'hikaye', bolum: 'obsidyen', ad: 'Obsidyen', x: 342, y: 205, onceki: ['ob3'], odul: { para: 43, sandik: 'gumus' } },
    ],
  },
  {
    id: 'kukurt', ad: 'Kükürt Gölleri', tema: 'magara', sayfa: 1, alan: { x: 412, y: 30, w: 180, h: 265 },
    giris: 'Sarı göller fokurduyor. Kabarcıklar patlarken üstündekini göğe fırlatıyor.',
    cikis: 'Kükürt kurbağası vıraklayıp kaçtı; geride sarı bir kristal: kükürt.',
    duraklar: [
      { id: 'kk1', tur: 'egitim', bolum: 'kukurt-golu', ad: 'Kükürt Gölü', x: 457, y: 78, onceki: ['ob4'], odul: { para: 31 } },
      { id: 'kk2', tur: 'egitim', bolum: 'kabarcik-merdiveni', ad: 'Kabarcık Merdiveni', x: 542, y: 110, onceki: ['kk1'], odul: { para: 31, sandik: 'tahta' } },
      { id: 'kk3', tur: 'hikaye', bolum: 'kukurt-kurbagasi', ad: 'Kükürt Kurbağası', x: 466, y: 168, onceki: ['kk2'], odul: { para: 36 } },
      { id: 'kk4', tur: 'hikaye', bolum: 'kukurt', ad: 'Kükürt', x: 538, y: 205, onceki: ['kk3'], odul: { para: 46, sandik: 'gumus' } },
    ],
  },
  {
    id: 'demirci', ad: 'Demirci Köyü', tema: 'magara', sayfa: 1, alan: { x: 608, y: 30, w: 180, h: 265 },
    giris: 'Dağın yamacında bir demirci köyü. Örsler kendi kendine iniyor, körükler aralıklı esiyor.',
    cikis: 'Golem çekiçleri bıraktı. "Közbaba bize ateşi verdi," dedi, "ama bir gün ateşi bir kuşa da verdi."',
    duraklar: [
      { id: 'dc1', tur: 'egitim', bolum: 'demirci-korugu', ad: 'Demirci Körüğü', x: 653, y: 78, onceki: ['kk4'], odul: { para: 34 } },
      { id: 'dc2', tur: 'egitim', bolum: 'ors-ezici', ad: 'Örs Ezici', x: 738, y: 110, onceki: ['dc1'], odul: { para: 34, sandik: 'tahta' } },
      { id: 'dc3', tur: 'hikaye', bolum: 'demirci-golem', ad: 'Demirci Golem', x: 662, y: 168, onceki: ['dc2'], odul: { para: 39 } },
      { id: 'dc4', tur: 'hikaye', bolum: 'dokum-demir', ad: 'Döküm Demir', x: 734, y: 205, onceki: ['dc3'], odul: { para: 49, sandik: 'gumus' } },
    ],
  },
  {
    id: 'korbahce', ad: 'Kor Bahçeleri', tema: 'magara', sayfa: 1, alan: { x: 804, y: 30, w: 180, h: 265 },
    giris: 'Kor çiçekleri lavın içinde açıyor. Damla burada buharlaşır; yalnız gölge bulutları onu korur.',
    cikis: 'Ateş kelebekleri Kor\'un başına kondu: "Hoş geldin, kardeş." Kor ilk kez evinde gibi hissetti.',
    duraklar: [
      { id: 'kb1', tur: 'egitim', bolum: 'golge-bulutu', ad: 'Gölge Bulutu', x: 849, y: 78, onceki: ['dc4'], odul: { para: 37 } },
      { id: 'kb2', tur: 'egitim', bolum: 'buluttan-buluta', ad: 'Buluttan Buluta', x: 934, y: 110, onceki: ['kb1'], odul: { para: 37, sandik: 'tahta' } },
      { id: 'kb3', tur: 'hikaye', bolum: 'ates-kelebegi', ad: 'Ateş Kelebeği', x: 858, y: 168, onceki: ['kb2'], odul: { para: 42 } },
      { id: 'kb4', tur: 'hikaye', bolum: 'kor-cicegi', ad: 'Kor Çiçeği', x: 930, y: 205, onceki: ['kb3'], odul: { para: 52, sandik: 'gumus' } },
    ],
  },
  {
    id: 'kanyon', ad: 'Kızıl Kanyon', tema: 'magara', sayfa: 1, alan: { x: 804, y: 320, w: 180, h: 265 },
    giris: 'Kızıl kanyonun duvarlarından kaya yağıyor. Gölgeye bak, sonra koş.',
    cikis: 'Kaya kartalı tepeden süzüldü ve kanyonun dibine kızıl bir kum serpti: yol lav akıntılarına iniyor.',
    duraklar: [
      { id: 'ky1', tur: 'egitim', bolum: 'dusen-kaya', ad: 'Düşen Kaya', x: 849, y: 368, onceki: ['kb4'], odul: { para: 40 } },
      { id: 'ky2', tur: 'egitim', bolum: 'kaya-yagmuru', ad: 'Kaya Yağmuru', x: 934, y: 400, onceki: ['ky1'], odul: { para: 40, sandik: 'tahta' } },
      { id: 'ky3', tur: 'hikaye', bolum: 'kaya-kartali', ad: 'Kaya Kartalı', x: 858, y: 458, onceki: ['ky2'], odul: { para: 45 } },
      { id: 'ky4', tur: 'hikaye', bolum: 'kizil-kum', ad: 'Kızıl Kum', x: 930, y: 495, onceki: ['ky3'], odul: { para: 55, sandik: 'gumus' } },
    ],
  },
  {
    id: 'lavakinti', ad: 'Lav Akıntıları', tema: 'magara', sayfa: 1, alan: { x: 608, y: 320, w: 180, h: 265 },
    giris: 'Lav ırmak gibi akıyor. Üstünde obsidyen tahtalar: Damla bunlarla sörf yapabilir.',
    cikis: 'Akıntının sonunda bir magma incisi parladı. Kor onu Damla\'ya verdi: "Artık lav da senin yolun."',
    duraklar: [
      { id: 'la1', tur: 'egitim', bolum: 'lav-sorfu', ad: 'Lav Sörfü', x: 653, y: 368, onceki: ['ky4'], odul: { para: 43 } },
      { id: 'la2', tur: 'egitim', bolum: 'ters-akinti-lav', ad: 'Ters Akıntı', x: 738, y: 400, onceki: ['la1'], odul: { para: 43, sandik: 'tahta' } },
      { id: 'la3', tur: 'hikaye', bolum: 'magma-baligi', ad: 'Magma Balığı', x: 662, y: 458, onceki: ['la2'], odul: { para: 48 } },
      { id: 'la4', tur: 'hikaye', bolum: 'magma-incisi', ad: 'Magma İncisi', x: 734, y: 495, onceki: ['la3'], odul: { para: 58, sandik: 'gumus' } },
    ],
  },
  {
    id: 'buhar', ad: 'Buhar Vadisi', tema: 'magara', sayfa: 1, alan: { x: 412, y: 320, w: 180, h: 265 },
    giris: 'Vadinin ağızları ancak ateş ile su birlikte basınca buhar püskürtüyor.',
    cikis: 'Buhar ruhu ikisinin çevresinde döndü: "Ateş suyu söndürmez, su ateşi boğmaz." Lili\'nin sözü burada da yazılıydı.',
    duraklar: [
      { id: 'bh1', tur: 'egitim', bolum: 'buhar-sutunu', ad: 'Buhar Sütunu', x: 457, y: 368, onceki: ['la4'], odul: { para: 46 } },
      { id: 'bh2', tur: 'egitim', bolum: 'iki-agiz', ad: 'İki Ağız', x: 542, y: 400, onceki: ['bh1'], odul: { para: 46, sandik: 'tahta' } },
      { id: 'bh3', tur: 'hikaye', bolum: 'buhar-ruhu', ad: 'Buhar Ruhu', x: 466, y: 458, onceki: ['bh2'], odul: { para: 51 } },
      { id: 'bh4', tur: 'hikaye', bolum: 'buhar-kristali', ad: 'Buhar Kristali', x: 538, y: 495, onceki: ['bh3'], odul: { para: 61, sandik: 'gumus' } },
    ],
  },
  {
    id: 'mezarlik', ad: 'Ejder Mezarlığı', tema: 'magara', sayfa: 1, alan: { x: 216, y: 320, w: 180, h: 265 },
    giris: 'Eski ejderlerin kemikleri köprü olmuş. Çatırdıyorlar: biriniz geçerken öbürü beklemeli.',
    cikis: 'Kemik ejdercik bir pul bıraktı. Pulun üstünde bir kuzgun pençesinin izi vardı.',
    duraklar: [
      { id: 'mz1', tur: 'egitim', bolum: 'kemik-kopru', ad: 'Kemik Köprü', x: 261, y: 368, onceki: ['bh4'], odul: { para: 49 } },
      { id: 'mz2', tur: 'egitim', bolum: 'tek-tek', ad: 'Tek Tek', x: 346, y: 400, onceki: ['mz1'], odul: { para: 49, sandik: 'tahta' } },
      { id: 'mz3', tur: 'hikaye', bolum: 'kemik-ejdercik', ad: 'Kemik Ejdercik', x: 270, y: 458, onceki: ['mz2'], odul: { para: 54 } },
      { id: 'mz4', tur: 'hikaye', bolum: 'ejder-pulu', ad: 'Ejder Pulu', x: 342, y: 495, onceki: ['mz3'], odul: { para: 64, sandik: 'gumus' } },
    ],
  },
  {
    id: 'kozbaba', ad: 'Közbaba\'nın Yuvası', tema: 'magara', sayfa: 1, alan: { x: 20, y: 320, w: 180, h: 265 },
    giris: 'Lav Ejderi Közbaba\'nın yuvası. Ejderin kalbi sönmek üzere; ateşle değil, suyla kurtulacak.',
    cikis: 'Közbaba\'nın kalbi serinledi ve yeniden düzgün atmaya başladı. Ejder, Kor\'a kendi közünden bir parça verdi: Ejder Kalbi Közü.',
    duraklar: [
      { id: 'kz1', tur: 'egitim', bolum: 'ejder-kalbi', ad: 'Ejder Kalbi', x: 65, y: 368, onceki: ['mz4'], odul: { para: 52 } },
      { id: 'kz2', tur: 'hikaye', bolum: 'kozbaba-uyaniyor', ad: 'Közbaba Uyanıyor', x: 150, y: 400, onceki: ['kz1'], odul: { para: 52, sandik: 'tahta' } },
      { id: 'kz3', tur: 'hikaye', bolum: 'kul-yagmuru', ad: 'Kül Yağmuru', x: 74, y: 458, onceki: ['kz2'], odul: { para: 57 } },
      { id: 'kzp', tur: 'hikaye', bolum: 'kozbabanin-yuvasi', ad: "Közbaba'nın Yuvası", x: 146, y: 495, onceki: ['kz3'], odul: { para: 80, sandik: 'altin' }, oyunSonu: true },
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

/**
 * Harita sayfaları: dünya haritası kalabalıklaşınca her diyar (ya da diyar grubu) kendi 1000×600 sayfasında çizilir.
 * Bölgenin `sayfa` alanı hangi sayfada durduğunu söyler; arayüz yalnız seçili durağın sayfasını çizer, sayfalar arası geçiş sekmeyle.
 */
export const SAYFALAR: readonly { ad: string; alt: string }[] = [
  { ad: 'Diyar I–IV', alt: 'Ducktor\'un Gölgesi · Derinlerin Krallığı' },
  { ad: 'Diyar V', alt: 'Kor Dağları' },
];
/** bölgenin harita sayfası */
export const bolgeSayfasi = (b: Bolge): number => b.sayfa ?? 0;
/** durağın harita sayfası (bilinmeyen durak 0) */
export const durakSayfasi = (id: string): number => { const b = durakBolgesi(id); return b ? bolgeSayfasi(b) : 0; };
/** bir sayfanın bölgeleri ve durakları (harita sırasıyla) */
export const sayfaBolgeleri = (sayfa: number): Bolge[] => BOLGELER.filter((b) => bolgeSayfasi(b) === sayfa);
export const sayfaDuraklari = (sayfa: number): Durak[] => sayfaBolgeleri(sayfa).flatMap((b) => b.duraklar);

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
