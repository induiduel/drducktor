/**
 * Bölümler. Izgara karakterleri:
 *  # kaya · . boş · L lav · S su · Z zehir (sıvılar zemin çukurudur: içine girilir, kendi sıvısında yüzülür, yanlışında sönülür;
 *  zehir ikisini de söndürür) · F ateş perdesi (Damla geçemez; su balonu söndürür)
 *  K Kor · D Damla · r ateş elması · b su elması · f Kor kapısı · d Damla kapısı (kapı bu hücre ve üstünü kaplar)
 *  B tahta kutu (yüzer, yanar) · T taş blok (ağır, batar) · k kütük (yuvarlanır, yüzer, yanar) · C sandık (açılınca iki elmas)
 *  t meşale · u sönük meşale (ateş topu yakar) · V buhar bacası (yukarı akım) · M / N canavar (atışla arınır)
 *  1-4 düğme (grup) · 5-8 kol (grup = rakam − 4)
 * Hücre birimli ek düzenekler: platformlar (asansör/geçit; grupla ya da salınımla), plakalar (basma plakası, kütle ≥ 2),
 * köprüler (kalkan köprü: menteşe hücresi, uzunluk, yön), halatlar (tavana asılı platform; ateş topu halatı yakar),
 * makaralar (iki kefe: ağır taraf iner), çarklar (itildikçe sarılır, bağlı geçidi kaldırır).
 */
export type Tema = 'orman' | 'magara' | 'kuru' | 'tapinak' | 'karanlik';
export interface PlatformTanim { x: number; y: number; w: number; h: number; bx: number; by: number; grup: number; salinim?: boolean; hiz?: number; tur?: 'tas' | 'gecit' | 'asansor' }
export interface BolumTanim {
  id: string;
  ad: string;
  hikaye: string;
  tema: Tema;
  karanlik?: boolean;
  harita: string[];
  platformlar?: PlatformTanim[];
  plakalar?: { x: number; y: number; grup: number }[];
  kopruler?: { x: number; y: number; uz: number; yon: 1 | -1; grup: number }[];
  halatlar?: { ax: number; ay: number; x: number; y: number; w: number }[];
  makaralar?: { ax: number; ay: number; bx: number; by: number; w: number; menzil: number; ustY: number }[];
  carklar?: { x: number; y: number; gecit: { x: number; y: number; w: number; h: number; bx: number; by: number } }[];
}

import { SINAMA_BOLUMLERI } from './sinamaBolumleri';

export const BOLUMLER: BolumTanim[] = [
  {
    id: 'uyanis',
    ad: 'Uyanış',
    tema: 'orman',
    hikaye: 'Ormanın altındaki tapınakta Kor ile Damla uyanır. Kor lavda, Damla suda yüzer; yeşil zehir ikisini de söndürür. Sandığı açmayı unutmayın!',
    harita: [
      '################################',
      '#..............................#',
      '#..............................#',
      '#..............................#',
      '#..............................#',
      '#..............................#',
      '#..........................f.d.#',
      '#.........................######',
      '#..............................#',
      '#..............................#',
      '#.......................##.....#',
      '#........r.....b......C.##.....#',
      '#....................##.##.....#',
      '#.K.D......r.....b...##.##.....#',
      '########LL###SS####ZZ###########',
      '################################',
    ],
  },
  {
    id: 'dugme',
    ad: 'Taş Asansör',
    tema: 'tapinak',
    hikaye: 'Yol parmaklıklı bir geçitle kapalı. Biri düğmede beklesin, öbürü asansörle çıkıp kolu çeksin.',
    harita: [
      '####################################',
      '#..................................#',
      '#..................................#',
      '#..................................#',
      '#..................................#',
      '#..................................#',
      '#..................................#',
      '#...........b6.....................#',
      '#..........####....................#',
      '#..........####....................#',
      '#..........####....................#',
      '#..........####....................#',
      '#...................r...b..........#',
      '#..................................#',
      '#.K.D.1.....r..................f.d.#',
      '###################LL##SS###########',
      '####################################',
      '####################################',
    ],
    platformlar: [
      { x: 9, y: 14.5, w: 2, h: 0.5, bx: 9, by: 8, grup: 1, tur: 'asansor' },
      { x: 14, y: 12, w: 1, h: 3, bx: 14, by: 9, grup: 2, tur: 'gecit' },
    ],
  },
  {
    id: 'kutu',
    ad: 'Kutu ve Köprü',
    tema: 'magara',
    hikaye: 'Yüksek taşa çıkmak için kutuyu it. Zehirli yarığın üstüne kalkan köprüyü düğme indirir; kol onu aşağıda tutar.',
    harita: [
      '####################################',
      '#..................................#',
      '#..................................#',
      '#..................................#',
      '#..................................#',
      '#..................................#',
      '#..................................#',
      '#..................................#',
      '#..................................#',
      '#..................................#',
      '#................1...r.b...5...f.d.#',
      '#.............######.....####L######',
      '#.............######.....###########',
      '#....r....b...######.....###########',
      '#.KD...B......######.....###########',
      '####################ZZZZZ###########',
      '####################################',
      '####################################',
    ],
    kopruler: [{ x: 20, y: 11, uz: 5, yon: 1, grup: 1 }],
  },
  {
    id: 'halat',
    ad: 'Halat ve Makara',
    tema: 'orman',
    hikaye: 'Lav gölünün üstünde halata asılı bir sal var: Kor, halatı ateş topuyla yak! Makarada ağır kefe iner, hafif olan yükselir.',
    harita: [
      '########################################',
      '#......................................#',
      '#......................................#',
      '#......................................#',
      '#.......................t..............#',
      '#......................................#',
      '#......................................#',
      '#................rbB........f.d.r1.....#',
      '#.................###......########....#',
      '#.................###..................#',
      '#...t............####..................#',
      '#................####..................#',
      '#....##.........#####..................#',
      '#....##.........#####....b.............#',
      '#.KD.##.........#####..................#',
      '########LLLLLL##########################',
      '########################################',
      '########################################',
    ],
    halatlar: [{ ax: 10, ay: 1, x: 8, y: 10, w: 6 }],
    makaralar: [{ ax: 21, ay: 11, bx: 25, by: 11, w: 2, menzil: 3, ustY: 2 }],
    platformlar: [{ x: 35, y: 14.5, w: 2, h: 0.5, bx: 35, by: 8, grup: 1, tur: 'asansor' }],
  },
  {
    id: 'buhar',
    ad: 'Buhar Vadisi',
    tema: 'kuru',
    hikaye: 'Ateş perdesini Damla su balonuyla söndürür, lav gölünü soğutup taşa çevirir. Buhar bacası sizi yukarı taşır; çarkı çevirin, geçit kalksın.',
    harita: [
      '########################################',
      '#......................................#',
      '#......................................#',
      '#......................................#',
      '#......................................#',
      '#......................................#',
      '#.....................r..........t.....#',
      '#......................................#',
      '#.....................b................#',
      '#.......r.....................b....f.d.#',
      '#.....#####.........t..#################',
      '#.......F...............################',
      '#...t...F......br.......################',
      '#C......F...............################',
      '##KD....F.............V.################',
      '#############LLLLLL#####################',
      '########################################',
      '########################################',
    ],
    carklar: [{ x: 29, y: 9, gecit: { x: 32, y: 6, w: 1, h: 4, bx: 32, by: 2 } }],
  },
  {
    id: 'karanlik',
    ad: 'Karanlık Mağara',
    tema: 'karanlik',
    karanlik: true,
    hikaye: 'Mağaranın dibi zifiri karanlık. Kor sönük meşaleleri ateş topuyla yakar; dolaşan canavarı bir atışla arındırın. Asansör hiç durmaz.',
    harita: [
      '####################################',
      '#..................................#',
      '#..................................#',
      '#..................................#',
      '#..................................#',
      '#..................................#',
      '#........................u.........#',
      '#.......................f..d.rb....#',
      '#.....................###########..#',
      '#.................u................#',
      '#..................................#',
      '#..............b.M..r..............#',
      '#..u......r.C...###......b....u....#',
      '#..........###..###..###...........#',
      '#.K.D......###..###..###...........#',
      '#########ZZ###ZZ###ZZ###ZZ###S#L####',
      '####################################',
      '####################################',
    ],
    platformlar: [
      { x: 33, y: 14.5, w: 2, h: 0.5, bx: 33, by: 8, grup: 0, salinim: true, hiz: 80 },
    ],
  },
  ...SINAMA_BOLUMLERI,
];
