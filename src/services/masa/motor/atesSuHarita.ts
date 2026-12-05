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
  /** BOLUMLER dizinindeki bölüm (ileride üretilmiş bölüm kimliği de olabilir) */
  bolum: number;
  ad: string;
  /** harita üzerindeki konum (0–1000 × 0–600 SVG birimi) */
  x: number;
  y: number;
  /** açılma: bu duraklar bitmiş olmalı */
  onceki?: string[];
  /** açılma: toplam elmas en az bu kadar olmalı */
  elmas?: number;
  odul?: DurakOdul;
}

export interface Bolge {
  id: string;
  ad: string;
  /** bölgeye girişte gösterilen hikâye metni */
  giris: string;
  /** bölge bitince gösterilen metin */
  cikis: string;
  tema: 'orman' | 'kuru' | 'magara' | 'lab';
  /** haritadaki bölge alanı (SVG birimi) */
  alan: { x: number; y: number; w: number; h: number };
  duraklar: Durak[];
}

export interface Techizat { id: string; ad: string; aciklama: string }

/** Teçhizat kataloğu (etkiler yol haritasında; şimdilik koleksiyon ve rozet) */
export const TECHIZAT: Record<string, Techizat> = {
  pusula: { id: 'pusula', ad: 'Paslı Pusula', aciklama: 'Laboratuvarın yönünü titreyerek gösterir.' },
  eldiven: { id: 'eldiven', ad: 'Kaya Eldiveni', aciklama: 'Ağır taşları biraz daha kolay itersin.' },
  fener: { id: 'fener', ad: 'Ateşböceği Feneri', aciklama: 'Karanlık mağaralarda yolu aydınlatır.' },
};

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
    cikis: 'Ormanın kenarında yırtık bir kâğıt parçası: üstünde bir dağ ve bir duman çizgisi. İlk harita parçası!',
    duraklar: [
      { id: 'o1', tur: 'egitim', bolum: 0, ad: 'Kıvılcım ile Damla', x: 70, y: 530 },
      { id: 'o2', tur: 'egitim', bolum: 1, ad: 'Nöbetçi Düğmeler', x: 150, y: 480, onceki: ['o1'] },
      { id: 'o3', tur: 'egitim', bolum: 2, ad: 'Kutu Basamak', x: 230, y: 520, onceki: ['o2'], odul: { para: 10, sandik: 'tahta' } },
      { id: 'o4', tur: 'hikaye', bolum: 3, ad: 'İki Asansör', x: 290, y: 440, onceki: ['o3'], odul: { para: 10 } },
      { id: 'o5', tur: 'hikaye', bolum: 4, ad: 'Zehir Gölü', x: 220, y: 370, onceki: ['o4'], odul: { parca: 1, para: 15, sandik: 'tahta' } },
      { id: 'o6', tur: 'yan', bolum: 5, ad: 'Tahterevalli Hazinesi', x: 90, y: 380, onceki: ['o4'], elmas: 8, odul: { techizat: 'pusula', para: 20, sandik: 'gumus' } },
      { id: 'o7', tur: 'yan', bolum: 13, ad: 'Merdiven, Sarmaşık ve Testi', x: 150, y: 330, onceki: ['o5'], odul: { para: 20 } },
    ],
  },
  {
    id: 'vadi', ad: 'Kuru Vadi', tema: 'kuru', alan: { x: 330, y: 160, w: 330, h: 300 },
    giris: 'Ağaçlar seyreldi, toprak çatladı. Profesörün makaraları ve asılı tuzakları vadinin her yerinde.',
    cikis: 'Vadi çıkışındaki eski kulübede ikinci harita parçası duruyordu. Yol dağa doğru kıvrılıyor.',
    duraklar: [
      { id: 'v1', tur: 'hikaye', bolum: 6, ad: 'Makara ve Taş', x: 380, y: 400, onceki: ['o5'], odul: { para: 15 } },
      { id: 'v2', tur: 'hikaye', bolum: 7, ad: 'Asılı Tuzaklar', x: 480, y: 330, onceki: ['v1'], odul: { parca: 1, para: 15, sandik: 'tahta' } },
      { id: 'v3', tur: 'yan', bolum: 8, ad: 'Rüzgâr Sandığı', x: 600, y: 400, onceki: ['v1'], elmas: 14, odul: { can: 1, techizat: 'eldiven', sandik: 'gumus' } },
    ],
  },
  {
    id: 'magara', ad: 'Yankı Mağaraları', tema: 'magara', alan: { x: 620, y: 40, w: 360, h: 330 },
    giris: 'Dağın içinden geçen mağaralar laboratuvara çıkıyor. Böcekler ve borular… profesör yakında.',
    cikis: 'Üçüncü parça! Parçalar birleşince laboratuvarın kapısı ortaya çıktı.',
    duraklar: [
      { id: 'm1', tur: 'hikaye', bolum: 9, ad: 'Işınlayıcı', x: 560, y: 250, onceki: ['v2'], odul: { para: 20 } },
      { id: 'm2', tur: 'yan', bolum: 10, ad: 'Yankı Hazinesi', x: 690, y: 320, onceki: ['m1'], elmas: 20, odul: { techizat: 'fener', para: 30, can: 1, sandik: 'altin' } },
      { id: 'm3', tur: 'hikaye', bolum: 11, ad: 'Boru, Sal ve Böcek', x: 700, y: 180, onceki: ['m1'], odul: { parca: 1, para: 20, sandik: 'gumus' } },
      { id: 'm4', tur: 'hikaye', bolum: 12, ad: 'Laboratuvar Kapısı', x: 860, y: 100, onceki: ['m3'], odul: { para: 50, sandik: 'altin' } },
    ],
  },
];

/** Bütün duraklar, harita sırasıyla */
export const DURAKLAR: Durak[] = BOLGELER.flatMap((b) => b.duraklar);
const DIZIN = new Map(DURAKLAR.map((d) => [d.id, d]));
/** Hikâyenin son durağı: bitince oyun biter */
export const SON_DURAK = DURAKLAR.filter((d) => d.tur !== 'yan').at(-1)!.id;
export const ILK_DURAK = DURAKLAR[0].id;

export const durakBul = (id: string): Durak | undefined => DIZIN.get(id);
export const bolumDuragi = (bolum: number): Durak | undefined => DURAKLAR.find((d) => d.bolum === bolum);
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
