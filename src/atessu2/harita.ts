/**
 * Ateş ve Su 2 — dünya haritası (eski oyundaki gibi): bölgeler soldan sağa TEK SIRA dizilir, yol bölgeler içinde zikzak çizer.
 * Duraklar x ekseninde hep ileri gittiği için yol hiçbir zaman kendini kesmez (çizgiler üst üste binmez).
 * Açılmamış bölgenin üstünde sis durur; bölgenin ilk durağı açılınca sis kalkar.
 * Düzen veriden HESAPLANIR (koordinat elle yazılmaz): yeni bölüm/bölge eklemek için yalnız `bolumler` listesine id eklenir.
 */
import type { Tema } from './levels';

export interface HaritaBolge { id: string; ad: string; tema: Tema; aciklama: string; /** bölgeye ilk girişte bir kez gösterilen hikâye (yaklaşık 3–5 bölümde bir) */ giris: string; /** bu bölgedeki bölümler, oynanış sırasıyla */ bolumler: string[] }
export interface HaritaDurak { bolum: string; bolge: string; x: number; y: number; sira: number }
export interface BolgeAlan { bolge: HaritaBolge; x0: number; x1: number; ilk: number }

export const HARITA_YUK = 560;
const DURAK_ARA = 120, BOLGE_PAY = 70;

export const HARITA_BOLGELERI: HaritaBolge[] = [
  {
    id: 'orman', ad: 'Kıvılcım Ormanı', tema: 'orman', bolumler: ['orman1', 'orman2', 'orman3', 'orman4'],
    aciklama: 'Yosunlu taşlar, sıvı çukurları, kökler arasında kalkan köprüler ve lav gölünün üstünde halatlı sallar.',
    giris: 'Simyacı Dr. Ducktor\'un laboratuvarından kaçan Kor ile Damla, ormanın altındaki eski tapınakta uyanır. Biri ateş, biri su; ayrı düşerlerse sönerler. Profesörün arkasında bıraktığı harita parçalarını izleyerek ormandan çıkmalılar.',
  },
  {
    id: 'vadi', ad: 'Kuru Vadi', tema: 'kuru', bolumler: ['vadi1', 'vadi2', 'vadi3'],
    aciklama: 'Çatlak toprak, buhar bacaları, çarklar ve asansörler; vadiyi kızgın canavarlar korur.',
    giris: 'Orman bitince kızgın bir vadi başlar. Toprağın çatlaklarından buhar fışkırır; profesörün eski makineleri hâlâ çalışıyor. Bacaların akımına binin, çarkları çevirin.',
  },
  {
    id: 'magara', ad: 'Yankı Mağaraları', tema: 'karanlik', bolumler: ['magara1', 'magara2', 'magara3'],
    aciklama: 'Zifiri karanlık; yankı kristalleri, dolaşan canavarlar ve derin kuyular.',
    giris: 'Vadinin sonunda mağaranın ağzı açılır. İçerisi zifiri karanlık: Kor\'un alevi ve Damla\'nın ışıltısı tek ışığınız. Fısıltılar yankılanıyor; laboratuvarın kapısı derinlerde bir yerde.',
  },
];

/** düzeni hesaplar: bölge alanları, duraklar (zikzak), toplam genişlik */
export function haritaDuzeni(bolgeler = HARITA_BOLGELERI): { gen: number; alanlar: BolgeAlan[]; duraklar: HaritaDurak[] } {
  const alanlar: BolgeAlan[] = [], duraklar: HaritaDurak[] = [];
  let x = BOLGE_PAY, sira = 0;
  for (const b of bolgeler) {
    const x0 = x - BOLGE_PAY + 10;
    alanlar.push({ bolge: b, x0, x1: 0, ilk: sira });
    b.bolumler.forEach((id, j) => {
      // zikzak: aşağı-yukarı salınır; bölge içinde genlik değişir ki yol tekdüze görünmesin
      const yon = sira % 2 === 0 ? 1 : -1;
      const genlik = 95 + ((j * 37 + b.id.length * 13) % 50);
      duraklar.push({ bolum: id, bolge: b.id, x: x + 20, y: HARITA_YUK / 2 + 30 + yon * genlik * 0.9, sira });
      x += DURAK_ARA; sira++;
    });
    x += BOLGE_PAY;
    alanlar[alanlar.length - 1].x1 = x - BOLGE_PAY + 10;
  }
  return { gen: x, alanlar, duraklar };
}

/** duraklar arası yol: yatay teğetli kübik eğriler (x tekdüze arttığından kesişmez) */
export function yolPath(d: HaritaDurak[]): string {
  if (!d.length) return '';
  let s = `M${d[0].x},${d[0].y}`;
  for (let i = 1; i < d.length; i++) {
    const a = d[i - 1], b = d[i], mx = (a.x + b.x) / 2;
    s += ` C${mx},${a.y} ${mx},${b.y} ${b.x},${b.y}`;
  }
  return s;
}

/** bir bölümün bölgesi */
export const bolumBolgesi = (id: string) => HARITA_BOLGELERI.find((b) => b.bolumler.includes(id));
