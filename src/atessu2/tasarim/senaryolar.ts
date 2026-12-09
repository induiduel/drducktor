/**
 * 20 SENARYO TEST BÖLÜMÜ (serbest erişim · arayüzde "Test" sekmesi).
 *
 * Her bölüm önce çözüm olarak yazılmıştır (docs/atessu2-bolum-tasarim-kurallari.md):
 * üç katman, çapraz doğuş/kapı, nedensellik zinciri, en az 4 oyun kurucu değişimi,
 * eşzamanlı iş birliği anı, güvenli doğuş, kapalı dış çerçeve ve softlock koruması.
 *
 * Bu dosya `Senaryo` verisidir; ızgara `senaryoDerle.ts` tarafından üretilir.
 * Denetim: npx tsx scripts/atessu2-senaryo-denetle.ts
 */
import type { Adim, Komut } from '../senaryo';
import type { Senaryo, ElmasTohum, KatiBlok, SiviBlok } from './senaryoSemasi';
import type { Tema } from '../levels';
import type { Zorluk } from './derle';

const git = (x: number): Komut => ['git', x];
const atla = (x: number): Komut => ['atla', x];
const dur = (n: number): Komut => ['dur', n];
const bas = (n: number, y: 1 | -1): Komut => ['bas', n, y];
const plat = (i: number, y: number): Komut => ['plat', i, y];
const bin = (i: number, x: number): Komut => ['bin', i, x];
const at = (y: 1 | -1, n: number): Komut => ['at', y, n];

/** 1. bölüm: devre dışı köprü, iki salınım asansörü ve çapraz kapılar */
const TEST1: Senaryo = {
  id: 'test1', ad: 'Sallanan Köprü', tema: 'tapinak', zorluk: 'orta',
  ipucu: 'Asansörler hiç durmaz; köprüyü açan kolu bul, sonra karşıya geç.',
  gen: 54, yuk: 24,
  katlar: [{ ad: 'alt havuzlar', y: 20, h: 1 }, { ad: 'orta köprü', y: 11, h: 1 }, { ad: 'zirve', y: 5, h: 1 }],
  katilar: [
    { x: 1, y: 21, w: 52, h: 2 },           // alt zemin
    { x: 1, y: 12, w: 3, h: 1 },             // orta sol uç
    { x: 9, y: 12, w: 9, h: 1 },             // orta sol sahanlık (7–8 köprü boşluğu)
    { x: 18, y: 13, w: 18, h: 1 },           // asit çukuru tabanı
    { x: 18, y: 14, w: 18, h: 1 },           // asit çukurunun alt tabanı (sıvı zemine gömülür)
    { x: 36, y: 12, w: 9, h: 1 },            // orta sağ sahanlık (45–46 köprü boşluğu)
    { x: 50, y: 12, w: 3, h: 1 },            // orta sağ uç
    { x: 1, y: 6, w: 7, h: 1 },              // zirve sol
    { x: 11, y: 6, w: 33, h: 1 },            // zirve orta
    { x: 47, y: 6, w: 6, h: 1 },             // zirve sağ
  ],
  sivilar: [
    { x: 18, y: 13, w: 18, h: 1, tur: 'Z' }, // orta asit çukuru (zemine gömülü)
    { x: 44, y: 21, w: 3, h: 2, tur: 'S' },  // su geçidi (yalnız Damla, zemine gömülü)
    { x: 15, y: 21, w: 3, h: 2, tur: 'L' },  // lav geçidi (yalnız Kor, zemine gömülü)
  ],
  baslangic: { kor: [2, 20], damla: [42, 20] },
  kapilar: { kor: [51, 5], damla: [2, 5] },
  elmaslar: [
    { x: 3, y: 20, tur: 'r' }, { x: 41, y: 20, tur: 'b' },
    { x: 12, y: 11, tur: 'r' }, { x: 39, y: 11, tur: 'b' },
    { x: 50, y: 5, tur: 'r' }, { x: 4, y: 5, tur: 'b' },
  ],
  mesaleler: [{ x: 1, y: 5 }, { x: 52, y: 5 }],
  kollar: [
    { x: 52, y: 20, grup: 1, kalici: true },  // su geçidinin ardındaki kol → sol asansör kapısı
    { x: 13, y: 11, grup: 2, kalici: true },  // orta solda Kor'un kolu → sağ asansör kapısı
    { x: 16, y: 11, grup: 3, kalici: true },  // orta solda köprü kolu
  ],
  dugmeler: [
    { x: 40, y: 11, grup: 4 },  // Damla basar → Kor'un zirve asansörü
    { x: 48, y: 5, grup: 5 },   // Kor basar → Damla'nın asansörünü aşağı çağırır
  ],
  platformlar: [
    { x: 4, y: 21, w: 3, h: 0.5, bx: 4, by: 12, grup: 0, salinim: true, hiz: 82, tur: 'asansor' },
    { x: 47, y: 21, w: 3, h: 0.5, bx: 47, by: 12, grup: 0, salinim: true, hiz: 82, tur: 'asansor' },
    { x: 44, y: 12, w: 3, h: 0.5, bx: 44, by: 6, grup: 4, tur: 'asansor' },
    { x: 8, y: 6, w: 3, h: 0.5, bx: 8, by: 12, grup: 5, tur: 'asansor' },
  ],
  kopruler: [
    { x: 7, y: 12, uz: 2, yon: 1, grup: 1 },   // sol asansör çıkış kapısı
    { x: 45, y: 12, uz: 2, yon: 1, grup: 2 },  // sağ asansör çıkış köprüsü (45–46 boşluğu)
    // merkez köprü altı parça: her parça kısa, dikey haldeyken zirveyi kesmez
    { x: 18, y: 12, uz: 3, yon: 1, grup: 3 },
    { x: 21, y: 12, uz: 3, yon: 1, grup: 3 },
    { x: 24, y: 12, uz: 3, yon: 1, grup: 3 },
    { x: 27, y: 12, uz: 3, yon: 1, grup: 3 },
    { x: 30, y: 12, uz: 3, yon: 1, grup: 3 },
    { x: 33, y: 12, uz: 3, yon: 1, grup: 3 },
  ],
  cozum: [
    { k: git(3.5), d: git(41.5) },                        // ilk elmaslar
    { k: git(2.5) },                                      // Kor asansör atlayışı için geri çekilir
    { d: git(43.6) },                                     // Damla su havuzunun kıyısına
    { d: atla(47.8) },                                    // havuzu zıplayarak geç (zemine gömülü)
    { d: git(52.5) },                                     // Damla kolu çeker
    { k: plat(0, 21) },                                   // Kor asansörü aşağıda beklet
    { k: atla(5.5) },                                     // Kor asansöre atlar
    { k: plat(0, 12) },                                   // Kor orta kata çıkar
    { k: git(13.5) },                                     // Kor sol kapıyı açar
    { k: git(16.5) },                                     // Kor köprü kolunu çeker
    { k: dur(90), d: plat(1, 21) },                       // köprü iner; Damla asansörü bekler
    { d: atla(48.5) },                                    // Damla asansöre atlar
    { k: git(35.5), d: plat(1, 12) },                     // Kor köprüyü geçer, Damla çıkar
    { k: git(38.5), d: git(46.5) },                       // Kor düğmeden kaçınır; Damla kapıdan çıkar
    { k: atla(42.5), d: git(41.8) },                      // Kor düğmenin üstünden atlar; Damla düğmenin yanında bekler
    { k: git(45.5) },                                     // Kor zirve asansörüne biner
    { k: plat(2, 6), d: git(40.5) },                      // Damla düğmeye basar; Kor zirveye çıkar
    { k: git(48.5) },                                     // Kor üst düğmeye basar (Damla'nın asansörünü çağırır)
    { d: git(11.8) },                                     // Damla köprüden sola geçer
    { d: plat(3, 12) },                                   // Damla asansörün inmesini bekler
    { d: git(9.5) },                                      // Damla asansöre biner
    { k: git(50.6), d: plat(3, 6) },                      // Kor düğmeyi bırakıp kapısına yaslanır; Damla yükselir
    { k: git(51.5), d: git(2.5) },                        // iki kapı
  ],
  hedefler: { donusSayisi: 5, bagimlilikDerinligi: 5, isbirligiAni: 2 },
};

void bas; void bin; void at; // ilerideki bölümlerde kullanılacak komut yardımcıları

/** Bir senaryoyu yatayda aynalar: geometri, düzenekler ve çözüm betiği birlikte yansıtılır. */
function aynala(s: Senaryo, id: string, ad: string, ipucu?: string): Senaryo {
  const G = s.gen;
  const nx = (x: number): number => G - 1 - x;
  const blok = (b: { x: number; w: number }): { x: number; w: number } => ({ x: G - (b.x + b.w), w: b.w });
  const plat = (p: { x: number; w: number; bx: number }): { x: number; bx: number } => ({ x: G - (p.x + p.w), bx: G - (p.bx + p.w) });
  return {
    ...s, id, ad, ipucu: ipucu ?? s.ipucu,
    katilar: s.katilar.map((b) => ({ ...b, ...blok(b) })),
    sivilar: (s.sivilar ?? []).map((b) => ({ ...b, ...blok(b) })),
    elmaslar: (s.elmaslar ?? []).map((e) => ({ ...e, x: nx(e.x) })),
    kutular: (s.kutular ?? []).map((k) => ({ ...k, x: nx(k.x) })),
    mesaleler: (s.mesaleler ?? []).map((m) => ({ ...m, x: nx(m.x) })),
    canavarlar: (s.canavarlar ?? []).map(([x, y]) => [nx(x), y] as [number, number]),
    baslangic: { kor: [nx(s.baslangic.kor[0]), s.baslangic.kor[1]], damla: [nx(s.baslangic.damla[0]), s.baslangic.damla[1]] },
    kapilar: { kor: [nx(s.kapilar.kor[0]), s.kapilar.kor[1]], damla: [nx(s.kapilar.damla[0]), s.kapilar.damla[1]] },
    plakalar: (s.plakalar ?? []).map((p) => ({ ...p, x: nx(p.x) })),
    dugmeler: (s.dugmeler ?? []).map((p) => ({ ...p, x: nx(p.x) })),
    kollar: (s.kollar ?? []).map((p) => ({ ...p, x: nx(p.x) })),
    platformlar: (s.platformlar ?? []).map((p) => ({ ...p, ...plat(p) })),
    kopruler: (s.kopruler ?? []).map((k) => ({ ...k, x: G - (k.x + k.uz), yon: (k.yon === 1 ? -1 : 1) as 1 | -1 })),
    cozum: s.cozum.map((a) => ({
      ...a,
      k: a.k ? aynaKomut(a.k, G, s) : undefined,
      d: a.d ? aynaKomut(a.d, G, s) : undefined,
    })),
  };
}
function aynaKomut(c: Komut, G: number, s: Senaryo): Komut {
  if (!c) return c;
  if (c[0] === 'git' || c[0] === 'atla') return [c[0], G - c[1]];
  // bin(i, x): x platformun SOL kenarıdır; aynada sol kenar G − (x + genişlik) olur
  if (c[0] === 'bin') return ['bin', c[1], G - (c[2] + (s.platformlar?.[c[1]]?.w ?? 0))];
  if (c[0] === 'bas') return ['bas', c[1], (c[2] === 1 ? -1 : 1) as 1 | -1];
  if (c[0] === 'at') return ['at', (c[1] === 1 ? -1 : 1) as 1 | -1, c[2]];
  return c;
}

const TEST2 = aynala(TEST1, 'test2', 'Ters Kule', 'Aynı tuzak, ters yön: soldan değil sağdan başla.');
TEST2.tema = 'kuru';

/** 3. bölüm: paralel ikiz koridorlar — her karakter karşı tarafın asansörünü açar */
const TEST3: Senaryo = {
  id: 'test3', ad: 'İkiz Koridor', tema: 'orman', zorluk: 'orta',
  ipucu: 'Orta duvarı aşamazsın; karşı koridordaki kolu senin için partnerin çeker.',
  gen: 50, yuk: 24,
  katlar: [{ ad: 'alt salon', y: 20, h: 1 }, { ad: 'ikiz koridor', y: 11, h: 1 }, { ad: 'zirve geçidi', y: 5, h: 1 }],
  katilar: [
    { x: 1, y: 21, w: 48, h: 2 },
    { x: 1, y: 12, w: 1, h: 1 }, { x: 5, y: 12, w: 29, h: 1 }, { x: 36, y: 12, w: 9, h: 1 }, { x: 48, y: 12, w: 1, h: 1 },
    { x: 24, y: 7, w: 2, h: 5 },              // ikiz koridorları ayıran duvar
    { x: 1, y: 6, w: 7, h: 1 }, { x: 11, y: 6, w: 28, h: 1 }, { x: 42, y: 6, w: 7, h: 1 },
  ],
  sivilar: [
    { x: 10, y: 21, w: 3, h: 2, tur: 'L' },
    { x: 37, y: 21, w: 3, h: 2, tur: 'S' },
  ],
  baslangic: { kor: [6, 20], damla: [43, 20] },
  kapilar: { kor: [2, 5], damla: [47, 5] },
  elmaslar: [
    { x: 5, y: 20, tur: 'r' }, { x: 44, y: 20, tur: 'b' },
    { x: 12, y: 11, tur: 'r' }, { x: 33, y: 11, tur: 'b' },
    { x: 3, y: 5, tur: 'r' }, { x: 46, y: 5, tur: 'b' },
  ],
  mesaleler: [{ x: 1, y: 5 }, { x: 48, y: 5 }],
  // Bütün asansörler düğmeyle: biri basılı tutarken öbürü yükselir; bırakınca asansör evine döner (kilit yok).
  dugmeler: [
    { x: 41, y: 20, grup: 6 },  // Damla → Kor'un alt asansörü
    { x: 6, y: 11, grup: 7 },   // Kor → Damla'nın alt asansörü
    { x: 30, y: 11, grup: 3 },  // Damla → Kor'un zirve asansörü
    { x: 5, y: 5, grup: 4 },    // Kor → Damla'nın zirve asansörü
  ],
  kollar: [
    { x: 20, y: 11, grup: 5, kalici: true }, // Kor → Damla'nın orta köprüsü
  ],
  platformlar: [
    { x: 2, y: 21, w: 3, h: 0.5, bx: 2, by: 12, grup: 6, tur: 'asansor' },
    { x: 45, y: 21, w: 3, h: 0.5, bx: 45, by: 12, grup: 7, tur: 'asansor' },
    { x: 8, y: 12, w: 3, h: 0.5, bx: 8, by: 6, grup: 3, tur: 'asansor' },
    { x: 39, y: 12, w: 3, h: 0.5, bx: 39, by: 6, grup: 4, tur: 'asansor' },
  ],
  kopruler: [
    { x: 34, y: 12, uz: 2, yon: 1, grup: 5 },
  ],
  cozum: [
    { k: git(3.5) },                              // Kor alt asansöre biner
    { d: git(41.5) },                             // Damla düğmeye gider
    { k: plat(0, 12) },                           // Kor yükselir; Damla düğmeyi basılı tutar
    { k: git(5.0) },                              // Kor orta sahanlığa geçer, Damla hâlâ basıyor
    { d: git(46.5) },                             // Damla alt asansöre biner
    { k: git(6.5), d: plat(1, 12) },              // Kor düğmeyi tutar → Damla yükselir
    { d: git(43.5) },                             // Damla asansörden iner
    { k: git(20.5) },                             // Kor, Damla'nın orta köprüsünü açar
    { k: git(9.5) },                              // Kor zirve asansörüne biner
    { k: plat(2, 6), d: git(30.5) },              // Damla köprüden geçip düğmeyi tutar → Kor yükselir
    { k: git(6.6) },                              // Kor asansörden iner (düğmeye basmadan bekler)
    { d: git(40.5) },                             // Damla zirve asansörüne biner
    { k: git(5.5), d: plat(3, 6) },               // Kor düğmeyi tutar → Damla yükselir
    { d: git(43.5) },                             // Damla asansörden iner
    { k: git(3.4) },                              // Kor kapıya
    { d: git(47.5) },                             // Damla kapıya
  ],
  hedefler: { donusSayisi: 4, bagimlilikDerinligi: 5, isbirligiAni: 1 },
};

const TEST4 = aynala(TEST3, 'test4', 'İkiz Koridor · Ters', 'Aynı ikiz koridor, ters çapraz: önce sağdaki asansör, sonra soldaki.');
TEST4.tema = 'magara';

/** 5. bölüm: sandık-plaka köprüsü; asansörler karşılıklı açılır, zirve kolu aşağıdan çalışır */
const TEST5: Senaryo = {
  id: 'test5', ad: 'Sandık Köprüsü', tema: 'magara', zorluk: 'zor',
  ipucu: 'Tahta sandık iki kişi ağırlığındadır; plakaya bırak, köprü açık kalsın.',
  gen: 50, yuk: 24,
  katlar: [{ ad: 'zehir çukuru', y: 20, h: 1 }, { ad: 'orta köprü', y: 11, h: 1 }, { ad: 'zirve salonu', y: 5, h: 1 }],
  katilar: [
    { x: 1, y: 21, w: 48, h: 2 },
    { x: 1, y: 12, w: 4, h: 1 }, { x: 8, y: 12, w: 14, h: 1 }, { x: 27, y: 12, w: 15, h: 1 }, { x: 45, y: 12, w: 4, h: 1 },
    { x: 1, y: 6, w: 7, h: 1 }, { x: 11, y: 6, w: 28, h: 1 }, { x: 42, y: 6, w: 7, h: 1 },
  ],
  sivilar: [
    { x: 22, y: 21, w: 5, h: 2, tur: 'Z' }, // orta köprünün altındaki zehir (zemine gömülü)
  ],
  baslangic: { kor: [3, 20], damla: [46, 20] },
  kapilar: { kor: [2, 5], damla: [47, 5] },
  elmaslar: [
    { x: 5, y: 20, tur: 'r' }, { x: 14, y: 20, tur: 'r' },
    { x: 35, y: 20, tur: 'b' }, { x: 44, y: 20, tur: 'b' },
    { x: 11, y: 5, tur: 'r' }, { x: 36, y: 5, tur: 'b' },
  ],
  mesaleler: [{ x: 1, y: 5 }, { x: 48, y: 5 }],
  plakalar: [{ x: 37, y: 20, grup: 3 }],
  kutular: [{ x: 38, y: 20, tur: 'B' }],
  // Bütün asansörler düğmeyle; yalnız köprü sandıkla kalıcı açılır.
  dugmeler: [
    { x: 48, y: 20, grup: 1 },  // Damla → Kor'un alt asansörü
    { x: 33, y: 11, grup: 2 },  // Kor → Damla'nın alt asansörü
    { x: 35, y: 11, grup: 4 },  // Damla → Kor'un zirve asansörü
    { x: 5, y: 5, grup: 5 },    // Kor → Damla'nın zirve asansörü
  ],
  platformlar: [
    { x: 5, y: 21, w: 3, h: 0.5, bx: 5, by: 12, grup: 1, tur: 'asansor' },
    { x: 42, y: 21, w: 3, h: 0.5, bx: 42, by: 12, grup: 2, tur: 'asansor' },
    { x: 8, y: 12, w: 3, h: 0.5, bx: 8, by: 6, grup: 4, tur: 'asansor' },
    { x: 39, y: 12, w: 3, h: 0.5, bx: 39, by: 6, grup: 5, tur: 'asansor' },
  ],
  kopruler: [
    { x: 22, y: 12, uz: 5, yon: 1, grup: 3 },
  ],
  cozum: [
    { k: git(14.5), d: git(40.5) },       // Kor uzak elması alır; Damla sandığın sağına
    { k: git(6.5), d: bas(14, -1) },      // Kor asansöre; Damla sandığı plakaya iter → orta köprü açılır
    { d: atla(35.5) },                    // Damla sandığın üstünden atlayıp elması alır
    { d: git(35.4) },
    { d: atla(40.5) },                    // geri atlar
    { d: git(48.4) },                     // Damla düğmeye gider
    { k: plat(0, 12) },                   // Kor yükselir; Damla düğmeyi basılı tutar
    { k: git(9.5) },                      // Kor sahanlığa geçer, Damla hâlâ basıyor
    { d: git(43.5) },                     // Damla asansöre biner
    { k: git(33.5), d: plat(1, 12) },     // Kor köprüyü geçip düğmeyi tutar → Damla yükselir
    { d: git(40.5) },                     // Damla asansörden iner
    { k: git(9.5) },                      // Kor zirve asansörüne döner
    { k: plat(2, 6), d: git(35.5) },      // Damla düğmeyi tutar → Kor yükselir
    { k: git(11.5) },                     // Kor zirve elmasını alır
    { k: git(6.6) },                      // asansörün üstünden geri geçer, düğmeye basmadan bekler
    { d: git(40.5) },                     // Damla zirve asansörüne biner
    { k: git(5.5), d: plat(3, 6) },       // Kor düğmeyi tutar → Damla yükselir
    { d: git(36.5) },                     // Damla zirve elmasını alır
    { d: git(43.5) },                     // Damla asansörden iner
    { k: git(2.5), d: git(47.5) },        // kapılar
  ],
  hedefler: { donusSayisi: 5, bagimlilikDerinligi: 5, isbirligiAni: 2 },
};

const TEST6 = aynala(TEST5, 'test6', 'Sandık Köprüsü · Ters', 'Plaka sağda, sandık solda; asansör sırası da ters işler.');
TEST6.tema = 'tapinak';

/** 7. bölüm: zehir gölünde tek feribot, iki kıyıdaki butonlarla iki yönlü çalışır */
const TEST7: Senaryo = {
  id: 'test7', ad: 'Zehir Feribotu', tema: 'karanlik', karanlik: true, zorluk: 'zor',
  ipucu: 'Tek sal iki kıyıdan yönetilir; karşıya geçen butonu bırakınca sal geri döner.',
  gen: 50, yuk: 24,
  katlar: [{ ad: 'zehir gölü', y: 20, h: 1 }, { ad: 'iskele katı', y: 11, h: 1 }, { ad: 'zirve kapıları', y: 5, h: 1 }],
  katilar: [
    { x: 1, y: 21, w: 48, h: 2 },
    { x: 33, y: 12, w: 5, h: 1 }, { x: 41, y: 12, w: 4, h: 1 },
    { x: 1, y: 6, w: 34, h: 1 }, { x: 38, y: 6, w: 4, h: 1 }, { x: 45, y: 6, w: 4, h: 1 },
  ],
  sivilar: [
    { x: 14, y: 21, w: 23, h: 2, tur: 'Z' },
  ],
  baslangic: { kor: [3, 20], damla: [11, 20] },
  kapilar: { kor: [2, 5], damla: [47, 5] },
  elmaslar: [
    { x: 6, y: 20, tur: 'r' }, { x: 43, y: 20, tur: 'b' },
    { x: 36, y: 11, tur: 'r' }, { x: 43, y: 11, tur: 'b' },
    { x: 8, y: 5, tur: 'r' }, { x: 46, y: 5, tur: 'b' },
  ],
  mesaleler: [{ x: 1, y: 5 }, { x: 48, y: 5 }],
  dugmeler: [
    { x: 9, y: 20, grup: 1 },   // sol iskele butonu → sal sağa
    { x: 39, y: 20, grup: 1 },  // sağ iskele butonu → aynı sal sağa
    { x: 42, y: 20, grup: 3 },  // Damla → Kor'un orta asansörü
    { x: 44, y: 11, grup: 4 },  // Kor → Damla'nın orta asansörü
    { x: 34, y: 11, grup: 5 },  // Damla → Kor'un zirve asansörü
    { x: 33, y: 5, grup: 6 },   // Kor → Damla'nın zirve asansörü
  ],
  platformlar: [
    { x: 14, y: 20, w: 4, h: 0.5, bx: 33, by: 20, grup: 1, tur: 'gecit' },
    { x: 38, y: 21, w: 3, h: 0.5, bx: 38, by: 12, grup: 3, tur: 'asansor' },
    { x: 45, y: 21, w: 3, h: 0.5, bx: 45, by: 12, grup: 4, tur: 'asansor' },
    { x: 35, y: 12, w: 3, h: 0.5, bx: 35, by: 6, grup: 5, tur: 'asansor' },
    { x: 42, y: 12, w: 3, h: 0.5, bx: 42, by: 6, grup: 6, tur: 'asansor' },
  ],
  cozum: [
    { k: dur(1), d: git(12.5) },           // Damla iskele ucuna
    { k: git(9.5), d: atla(16) },          // Kor butona; Damla sala atlar
    { k: dur(600), d: bin(0, 33) },        // Kor basılı tutar; sal Damla'yı taşır
    { k: dur(600), d: git(39.5) },         // Damla sağ butona çıkar
    { k: git(6.5), d: git(41.5) },         // Kor bırakır; Damla butondan çekilir → sal döner
    { k: git(12.5), d: dur(1) },           // Kor iskele ucuna yaklaşır
    { k: bin(0, 14), d: dur(1) },          // Kor salın dönmesini bekler
    { k: atla(16), d: dur(1) },            // Kor sala atlar
    { k: bin(0, 33), d: git(39.5) },       // Damla sağ butonu basar; sal Kor'u taşır
    { k: git(39.5), d: dur(600) },         // Kor sağ iskeleye çıkar; Damla basılı tutar
    { k: plat(1, 12), d: git(42.5) },      // Damla düğmeyi tutar → Kor yükselir
    { k: git(43.4) },                      // Kor iner, düğmeye basmadan bekler
    { d: git(46.5) },                      // Damla 2. asansöre biner
    { k: git(44.5), d: plat(2, 12) },      // Kor düğmeyi tutar → Damla yükselir
    { d: git(43.5) },                      // Damla iner
    { k: git(41.4) },                      // Kor açık şaftın kıyısına
    { k: atla(37.2) },                     // şaftı atlar
    { k: git(36.5) },                      // zirve asansörüne biner
    { d: git(41.4) },
    { d: atla(37.2) },                     // Damla da şaftı atlar
    { k: plat(3, 6), d: git(34.5) },       // Damla düğmeyi tutar → Kor yükselir
    { k: git(34.4) },                      // Kor iner, düğmeye basmadan bekler
    { d: git(37.6) },
    { d: atla(41.8) },                     // Damla şaftı geri atlar
    { d: git(43.5) },                      // 2. zirve asansörüne biner
    { k: git(33.5), d: plat(4, 6) },       // Kor düğmeyi tutar → Damla yükselir
    { d: git(46.4) },                      // Damla iner
    { k: git(2.5), d: git(47.5) },         // kapılar
  ],
  hedefler: { donusSayisi: 4, bagimlilikDerinligi: 5, isbirligiAni: 3 },
};

const TEST8 = aynala(TEST7, 'test8', 'Zehir Feribotu · Ters', 'Göl aynı, kıyılar ters: bu kez soldan sağa değil, sağdan sola geçilir.');
TEST8.tema = 'kuru';

/** ── çapraz kule şablonu ─────────────────────────────────────────────────
 * İki kule, üç kat: her katta bir çift asansör ve karşılıklı kollar.
 * Aynı şablon farklı açıklık, kat yüksekliği ve sıvıyla çoğaltılır.
 */
interface KuleAyari {
  id: string; ad: string; tema: Tema; zorluk: Zorluk; ipucu: string;
  karanlik?: boolean;
  gen: number; yuk: number;
  zG: number; zM: number; zT: number;
  xL0: number; xR0: number; xL1: number; xR1: number;
  xA: number; xB: number; xC: number; xD: number;
  siviTur: 'L' | 'S' | 'Z';
  /** 'duz': Kor sol / Damla sağ · 'ters': Kor sağ / Damla sol (rota yönü değişir) */
  rol?: 'duz' | 'ters';
  /** orta kattaki kolu basma plakası + sandıkla değiştir */
  ortaPlaka?: boolean;
  /** yolu kapatmayan ek salonlar, sütunlar ve sıvı gölleri (harita siluetini çeşitlendirir) */
  ekKatilar?: KatiBlok[];
  ekSivilar?: SiviBlok[];
  /** isteğe bağlı başlangıç/kapı konumları (varsayılan: çapraz köşeler) */
  bas?: { kor: [number, number]; damla: [number, number] };
  kapi?: { kor: [number, number]; damla: [number, number] };
  /** alt salonun ortasındaki havuzu kapat (karakterler alt koridoru boydan boya geçiyorsa) */
  siviYok?: boolean;
  elmaslar: ElmasTohum[];
}

function kuleKur(a: KuleAyari): Senaryo {
  const { gen, yuk, zG, zM, zT, xL0, xR0, xL1, xR1 } = a;
  // K'nın 1. asansörden 2. asansöre yürüyüşü xB'nin üstünden geçmemeli;
  // yoksa grup 2, Damla asansörde değilken erken açılır. Kolu sağa kaydır.
  const xKolB = a.ortaPlaka ? a.xB : a.xB + 4;
  // katmanlar: asansör sütunlarında boşluk bırakılır (karakter katın içine gömülmesin)
  const kat = (z: number, g1: number, g2: number): KatiBlok[] => {
    const out: KatiBlok[] = [];
    let x = 1;
    for (const g of [g1, g2].sort((p, q) => p - q)) {
      if (g - 1 >= x) out.push({ x, y: z, w: g - x, h: 1 });
      x = g + 3;
    }
    if (x <= gen - 2) out.push({ x, y: z, w: gen - 1 - x, h: 1 });
    return out;
  };
  const orta = Math.floor(gen / 2) - 2;
  const korKapi = a.kapi?.kor[0] ?? gen - 3;
  const damlaKapi = a.kapi?.damla[0] ?? 2;
  const e = a.elmaslar.map((m) => m.x);
  return {
    id: a.id, ad: a.ad, tema: a.tema, zorluk: a.zorluk, ipucu: a.ipucu,
    ...(a.karanlik ? { karanlik: true } : {}),
    gen, yuk,
    katlar: [
      { ad: 'alt salon', y: zG - 1, h: 1 },
      { ad: 'orta seki', y: zM - 1, h: 1 },
      { ad: 'zirve geçidi', y: zT - 1, h: 1 },
    ],
    katilar: [
      { x: 1, y: zG, w: gen - 2, h: Math.max(3, yuk - zG - 1) }, // alt salon: havuz + taban
      ...kat(zM, xL0, xR0),
      ...kat(zT, xL1, xR1),
      ...(a.ekKatilar ?? []),
    ],
    sivilar: [...(a.siviYok ? [] : [{ x: orta, y: zG, w: 5, h: 2, tur: a.siviTur }]), ...(a.ekSivilar ?? [])],
    baslangic: a.bas ?? { kor: [3, zG - 1], damla: [gen - 4, zG - 1] },
    kapilar: a.kapi ?? { kor: [gen - 3, zT - 1], damla: [2, zT - 1] },
    elmaslar: a.elmaslar,
    mesaleler: [{ x: 1, y: zT - 1 }, { x: gen - 2, y: zT - 1 }],
    // Bütün asansörler düğmeyle çalışır: biri basılı tutmadan öbürü yükselemez; bırakınca asansör evine döner.
    dugmeler: [
      { x: a.xA, y: zG - 1, grup: 1 },                                       // Damla → Kor'un 1. asansörü
      ...(a.ortaPlaka ? [] : [{ x: xKolB, y: zM - 1, grup: 2 }]),            // Kor → Damla'nın 1. asansörü
      { x: a.xC, y: zM - 1, grup: 3 },                                       // Damla → Kor'un 2. asansörü
      { x: a.xD, y: zT - 1, grup: 4 },                                       // Kor → Damla'nın 2. asansörü
    ],
    ...(a.ortaPlaka ? {
      plakalar: [{ x: a.xB + 3, y: zM - 1, grup: 2 }],
      kutular: [{ x: a.xB + 2, y: zM - 1, tur: 'B' as const }],
    } : {}),
    platformlar: [
      { x: xL0, y: zG, w: 3, h: 0.5, bx: xL0, by: zM, grup: 1, tur: 'asansor' },
      { x: xR0, y: zG, w: 3, h: 0.5, bx: xR0, by: zM, grup: 2, tur: 'asansor' },
      { x: xL1, y: zM, w: 3, h: 0.5, bx: xL1, by: zT, grup: 3, tur: 'asansor' },
      { x: xR1, y: zM, w: 3, h: 0.5, bx: xR1, by: zT, grup: 4, tur: 'asansor' },
    ],
    // elmas sırası: [Kor alt, Damla alt, Kor orta, Damla orta, Kor zirve, Damla zirve]
    cozum: [
      { k: git(e[0] + 0.5), d: git(e[1] + 0.5) },           // alt elmaslar
      { k: git(xL0 + 1.5), d: git(a.xA + 0.5) },            // Kor 1. asansöre; Damla düğmeye
      { k: plat(0, zM) },                                   // Kor yükselir; Damla düğmeyi basılı tutar
      { k: git(xL1 + 1.5) },                                // Kor sahanlığa geçer, Damla hâlâ basıyor
      { d: git(xR0 + 1.5) },                                // Damla kendi asansörüne biner
      ...(a.ortaPlaka
        ? [
          { k: git(a.xB + 0.5) } as Adim,                   // Kor sandığın soluna geçer
          { k: bas(22, 1), d: plat(1, zM) } as Adim,        // sandık plakaya; Damla yükselir
          { d: git(e[3] + 0.5) } as Adim,                   // Damla orta elmasını alır
          { k: git(xL1 + 1.5) } as Adim,                    // Kor 2. asansöre biner
        ]
        : [
          { k: git(xKolB + 0.5), d: plat(1, zM) } as Adim,  // Kor düğmeyi tutar → Damla yükselir
          { d: git(e[3] + 0.5) } as Adim,                   // Damla iner, orta elmasını alır
          { k: git(e[2] + 0.5) } as Adim,                   // Kor orta elmasını alır
          { k: git(xL1 + 1.5) } as Adim,                    // Kor 2. asansöre biner
        ]),
      { k: plat(2, zT), d: git(a.xC + 0.5) },               // Damla düğmeyi tutar → Kor yükselir
      { k: git(e[4] + 0.5) },                               // Kor zirve elmasını alır
      { k: git(xL1 + 3.4) },                                // asansörün sağına geçer, düğmeye basmadan bekler
      { d: git(xR1 + 1.5) },                                // Damla 2. asansöre biner
      { k: git(a.xD + 0.5), d: plat(3, zT) },               // Kor düğmeyi tutar → Damla yükselir
      { d: git(e[5] + 0.5) },                               // Damla zirve elmasını alır
      { d: git(xL1 + 3.4) },                                // Damla açık şaftın kıyısına yürür
      { d: atla(xL1 - 0.8) },                               // şaftı atlar
      { k: git(xR1 - 0.4) },                                // Kor düğmeyi bırakır, öbür şaftın kıyısına
      { k: atla(xR1 + 3.8) },                               // şaftı atlar
      { k: git(korKapi + 0.5), d: git(damlaKapi + 0.5) },   // çapraz kapılar
    ],
    hedefler: { donusSayisi: 4, bagimlilikDerinligi: 4, isbirligiAni: 2 },
  };
}

const TEST9 = kuleKur({
  id: 'test9', ad: 'Çapraz Kule', tema: 'tapinak', zorluk: 'orta',
  ipucu: 'İki kule de birbirinin kolunu çeker; kendi asansörünü bekleme, partnerini bekle.',
  gen: 50, yuk: 24, zG: 21, zM: 12, zT: 6,
  xL0: 6, xR0: 43, xL1: 11, xR1: 36, xA: 47, xB: 10, xC: 41, xD: 15, siviTur: 'L', ekKatilar: [{ x: 24, y: 7, w: 4, h: 5 }],
  elmaslar: [
    { x: 10, y: 20, tur: 'r' }, { x: 38, y: 20, tur: 'b' },
    { x: 20, y: 11, tur: 'r' }, { x: 30, y: 11, tur: 'b' },
    { x: 8, y: 5, tur: 'r' }, { x: 42, y: 5, tur: 'b' },
  ],
});
const TEST10 = kuleKur({
  id: 'test10', ad: 'Makas Kulesi', tema: 'karanlik', karanlik: true, zorluk: 'orta',
  ipucu: 'İkinci kuleler çaprazda: Kor sağa, Damla sola geçmeden zirve açılmaz.',
  gen: 52, yuk: 24, zG: 21, zM: 12, zT: 6,
  xL0: 8, xR0: 43, xL1: 13, xR1: 36, xA: 46, xB: 12, xC: 40, xD: 17, siviTur: 'S', ekKatilar: [{ x: 24, y: 7, w: 4, h: 5 }],
  elmaslar: [
    { x: 10, y: 20, tur: 'r' }, { x: 42, y: 20, tur: 'b' },
    { x: 22, y: 11, tur: 'r' }, { x: 30, y: 11, tur: 'b' },
    { x: 8, y: 5, tur: 'r' }, { x: 44, y: 5, tur: 'b' },
  ],
});

const TEST11 = kuleKur({
  id: 'test11', ad: 'Üç Basamak', tema: 'magara', zorluk: 'orta',
  ipucu: 'Yükseklik arttıkça kollar da yer değiştirir; asansörlerde acele etme.',
  gen: 54, yuk: 24, zG: 21, zM: 13, zT: 6,
  xL0: 5, xR0: 47, xL1: 9, xR1: 42, xA: 51, xB: 9, xC: 45, xD: 13, siviTur: 'S', ekKatilar: [{ x: 27, y: 7, w: 4, h: 6 }],
  elmaslar: [
    { x: 8, y: 20, tur: 'r' }, { x: 40, y: 20, tur: 'b' },
    { x: 22, y: 12, tur: 'r' }, { x: 33, y: 12, tur: 'b' },
    { x: 6, y: 5, tur: 'r' }, { x: 47, y: 5, tur: 'b' },
  ],
});
const TEST12: Senaryo = {
  id: 'test12', ad: 'İkiz Geçit', tema: 'orman', zorluk: 'orta',
  ipucu: 'Orta duvar iki koridoru ayırır; köprüyü partnerin açar, asansörleri sırayla bekle.',
  gen: 54, yuk: 24,
  katlar: [{ ad: 'alt salon', y: 20, h: 1 }, { ad: 'ikiz koridor', y: 11, h: 1 }, { ad: 'zirve geçidi', y: 5, h: 1 }],
  katilar: [
    { x: 1, y: 21, w: 52, h: 3 },
    { x: 1, y: 12, w: 1, h: 1 }, { x: 5, y: 12, w: 31, h: 1 }, { x: 40, y: 12, w: 10, h: 1 }, { x: 52, y: 12, w: 1, h: 1 },
    { x: 26, y: 7, w: 2, h: 5 },
    { x: 1, y: 6, w: 8, h: 1 }, { x: 12, y: 6, w: 31, h: 1 }, { x: 43, y: 6, w: 9, h: 1 },
  ],
  sivilar: [
    { x: 10, y: 21, w: 3, h: 2, tur: 'L' },
    { x: 41, y: 21, w: 3, h: 2, tur: 'S' },
  ],
  baslangic: { kor: [5, 20], damla: [47, 20] },
  kapilar: { kor: [2, 5], damla: [51, 5] },
  elmaslar: [
    { x: 6, y: 20, tur: 'r' }, { x: 45, y: 20, tur: 'b' },
    { x: 20, y: 11, tur: 'r' }, { x: 31, y: 11, tur: 'b' },
    { x: 4, y: 5, tur: 'r' }, { x: 49, y: 5, tur: 'b' },
  ],
  mesaleler: [{ x: 1, y: 5 }, { x: 50, y: 5 }],
  dugmeler: [
    { x: 44, y: 20, grup: 6 }, { x: 7, y: 11, grup: 7 }, { x: 34, y: 11, grup: 3 }, { x: 6, y: 5, grup: 4 },
  ],
  kollar: [{ x: 22, y: 11, grup: 5, kalici: true }],
  platformlar: [
    { x: 2, y: 21, w: 3, h: 0.5, bx: 2, by: 12, grup: 6, tur: 'asansor' },
    { x: 49, y: 21, w: 3, h: 0.5, bx: 49, by: 12, grup: 7, tur: 'asansor' },
    { x: 8, y: 12, w: 3, h: 0.5, bx: 8, by: 6, grup: 3, tur: 'asansor' },
    { x: 43, y: 12, w: 3, h: 0.5, bx: 43, by: 6, grup: 4, tur: 'asansor' },
  ],
  kopruler: [
    { x: 36, y: 12, uz: 4, yon: 1, grup: 5 },
  ],
  cozum: [
    { k: git(6.5) },                   // Kor ilk elması alır
    { k: git(3.5) },                   // alt asansöre biner
    { d: git(44.5) },                  // Damla düğmeyi tutar
    { k: plat(0, 12) },
    { k: git(5.0) },
    { d: git(50.5) },                  // Damla alt asansöre biner
    { k: git(7.5), d: plat(1, 12) },   // Kor düğmeyi tutar → Damla yükselir
    { d: git(47.5) },                  // Damla iner
    { k: git(22.5) },                  // Kor köprü kolunu çeker
    { k: git(9.5) },                   // Kor zirve asansörüne biner
    { d: git(31.5) },                  // Damla köprüden geçip elmasını alır
    { k: plat(2, 6), d: git(34.5) },   // Damla düğmeyi tutar → Kor yükselir
    { k: git(7.6) },                   // Kor iner, düğmeye basmadan bekler
    { d: git(44.5) },                  // Damla zirve asansörüne biner
    { k: git(6.5), d: plat(3, 6) },    // Kor düğmeyi tutar → Damla yükselir
    { d: git(47.5) },                  // Damla iner
    { k: git(3.4) },
    { d: git(51.5) },
  ],
  hedefler: { donusSayisi: 4, bagimlilikDerinligi: 5, isbirligiAni: 1 },
};

const TEST13 = kuleKur({
  id: 'test13', ad: 'Zehir Merdiveni', tema: 'karanlik', karanlik: true, zorluk: 'zor',
  ipucu: 'Zehir her iki karaktere de ölümcül; alt salonda kıyıya yaklaşma.',
  gen: 50, yuk: 26, zG: 23, zM: 13, zT: 6,
  xL0: 7, xR0: 42, xL1: 12, xR1: 37, xA: 48, xB: 11, xC: 40, xD: 16, siviTur: 'Z', ekKatilar: [{ x: 23, y: 7, w: 4, h: 6 }],
  elmaslar: [
    { x: 10, y: 22, tur: 'r' }, { x: 39, y: 22, tur: 'b' },
    { x: 21, y: 12, tur: 'r' }, { x: 30, y: 12, tur: 'b' },
    { x: 8, y: 5, tur: 'r' }, { x: 41, y: 5, tur: 'b' },
  ],
});
const TEST14: Senaryo = {
  id: 'test14', ad: 'Zehir Geçidi', tema: 'tapinak', zorluk: 'zor',
  ipucu: 'Geniş zehir gölünü tek sal geçer; kıyıdaki butonu bırakınca sal geri döner.',
  gen: 54, yuk: 24,
  katlar: [{ ad: 'zehir gölü', y: 20, h: 1 }, { ad: 'iskele katı', y: 11, h: 1 }, { ad: 'zirve kapıları', y: 5, h: 1 }],
  katilar: [
    { x: 1, y: 21, w: 52, h: 3 },
    { x: 35, y: 12, w: 13, h: 1 },
    { x: 1, y: 6, w: 36, h: 1 }, { x: 40, y: 6, w: 4, h: 1 }, { x: 47, y: 6, w: 5, h: 1 },
  ],
  sivilar: [
    { x: 14, y: 21, w: 25, h: 2, tur: 'Z' },
  ],
  baslangic: { kor: [3, 20], damla: [11, 20] },
  kapilar: { kor: [2, 5], damla: [51, 5] },
  elmaslar: [
    { x: 6, y: 20, tur: 'r' }, { x: 42, y: 20, tur: 'b' },
    { x: 39, y: 11, tur: 'r' }, { x: 43, y: 11, tur: 'b' },
    { x: 8, y: 5, tur: 'r' }, { x: 48, y: 5, tur: 'b' },
  ],
  mesaleler: [{ x: 1, y: 5 }, { x: 50, y: 5 }],
  dugmeler: [
    { x: 9, y: 20, grup: 1 }, { x: 41, y: 20, grup: 1 },
    { x: 44, y: 20, grup: 3 }, { x: 46, y: 11, grup: 4 }, { x: 36, y: 11, grup: 5 }, { x: 35, y: 5, grup: 6 },
  ],
  platformlar: [
    { x: 14, y: 20, w: 4, h: 0.5, bx: 35, by: 20, grup: 1, tur: 'gecit' },
    { x: 40, y: 21, w: 3, h: 0.5, bx: 40, by: 12, grup: 3, tur: 'asansor' },
    { x: 47, y: 21, w: 3, h: 0.5, bx: 47, by: 12, grup: 4, tur: 'asansor' },
    { x: 37, y: 12, w: 3, h: 0.5, bx: 37, by: 6, grup: 5, tur: 'asansor' },
    { x: 44, y: 12, w: 3, h: 0.5, bx: 44, by: 6, grup: 6, tur: 'asansor' },
  ],
  cozum: [
    { k: dur(1), d: git(12.5) },
    { k: git(9.5), d: atla(16) },
    { k: dur(600), d: bin(0, 35) },
    { k: dur(600), d: git(41.5) },
    { k: git(6.5), d: git(43.5) },
    { k: git(12.5), d: dur(1) },
    { k: bin(0, 14), d: dur(1) },
    { k: atla(16), d: dur(1) },
    { k: bin(0, 35), d: git(41.5) },
    { k: git(41.5), d: dur(600) },
    { k: plat(1, 12), d: git(44.5) },
    { k: git(44.5) },
    { d: git(48.5) },
    { k: git(46.5), d: plat(2, 12) },
    { d: git(45.4) },
    { k: git(43.4) },
    { k: atla(39.2) },
    { k: git(38.5) },
    { d: git(43.4) },
    { d: atla(39.2) },
    { k: plat(3, 6), d: git(36.5) },
    { k: git(36.4) },
    { d: git(39.6) },
    { d: atla(43.8) },
    { d: git(45.5) },
    { k: git(35.5), d: plat(4, 6) },
    { d: git(48.5) },
    { k: git(2.5), d: git(51.5) },
  ],
  hedefler: { donusSayisi: 4, bagimlilikDerinligi: 5, isbirligiAni: 3 },
};

const TEST15 = kuleKur({
  id: 'test15', ad: 'Sandık Sekisi', tema: 'orman', zorluk: 'zor',
  ipucu: 'Orta kattaki kol yok: sandığı plakaya itmeden partnerin yükselemez.',
  gen: 52, yuk: 24, zG: 21, zM: 13, zT: 6,
  xL0: 6, xR0: 45, xL1: 10, xR1: 40, xA: 49, xB: 10, xC: 43, xD: 14, siviTur: 'L', ekKatilar: [{ x: 25, y: 7, w: 4, h: 6 }],
  ortaPlaka: true,
  elmaslar: [
    { x: 8, y: 20, tur: 'r' }, { x: 42, y: 20, tur: 'b' },
    { x: 9, y: 12, tur: 'r' }, { x: 34, y: 12, tur: 'b' },
    { x: 7, y: 5, tur: 'r' }, { x: 44, y: 5, tur: 'b' },
  ],
});
const TEST16 = kuleKur({
  id: 'test16', ad: 'Sandık Geçidi', tema: 'kuru', zorluk: 'zor',
  ipucu: 'Sandık bu kez çapraz kattaki plakaya itilecek; köprü inmeden ikinci kule açılmaz.',
  gen: 54, yuk: 26, zG: 22, zM: 13, zT: 6,
  xL0: 8, xR0: 46, xL1: 14, xR1: 40, xA: 49, xB: 17, xC: 43, xD: 18, siviTur: 'S', ekKatilar: [{ x: 27, y: 7, w: 5, h: 6 }],
  ortaPlaka: true,
  elmaslar: [
    { x: 9, y: 21, tur: 'r' }, { x: 45, y: 21, tur: 'b' },
    { x: 12, y: 12, tur: 'r' }, { x: 33, y: 12, tur: 'b' },
    { x: 7, y: 5, tur: 'r' }, { x: 47, y: 5, tur: 'b' },
  ],
});

const TEST17 = kuleKur({
  id: 'test17', ad: 'Yükselen Koridor', tema: 'magara', zorluk: 'zor',
  ipucu: 'Orta kat daha yüksek: her asansör sırasında partnerinin kolunu bekle.',
  gen: 54, yuk: 24, zG: 21, zM: 14, zT: 7,
  xL0: 8, xR0: 46, xL1: 13, xR1: 41, xA: 51, xB: 12, xC: 44, xD: 17, siviTur: 'S', ekKatilar: [{ x: 26, y: 8, w: 4, h: 6 }],
  elmaslar: [
    { x: 6, y: 20, tur: 'r' }, { x: 40, y: 20, tur: 'b' },
    { x: 20, y: 13, tur: 'r' }, { x: 30, y: 13, tur: 'b' },
    { x: 10, y: 6, tur: 'r' }, { x: 45, y: 6, tur: 'b' },
  ],
});
const TEST18: Senaryo = {
  id: 'test18', ad: 'Uzun İkizler', tema: 'tapinak', zorluk: 'zor',
  ipucu: 'Daha uzun ikiz koridor: orta köprü açılmadan karşı asansöre yetişemezsin.',
  gen: 56, yuk: 24,
  katlar: [{ ad: 'alt salon', y: 20, h: 1 }, { ad: 'ikiz koridor', y: 11, h: 1 }, { ad: 'zirve geçidi', y: 5, h: 1 }],
  katilar: [
    { x: 1, y: 21, w: 54, h: 3 },
    { x: 1, y: 12, w: 1, h: 1 }, { x: 5, y: 12, w: 29, h: 1 }, { x: 40, y: 12, w: 12, h: 1 }, { x: 54, y: 12, w: 1, h: 1 },
    { x: 28, y: 7, w: 2, h: 5 },
    { x: 1, y: 6, w: 8, h: 1 }, { x: 12, y: 6, w: 33, h: 1 }, { x: 45, y: 6, w: 9, h: 1 },
  ],
  sivilar: [
    { x: 10, y: 21, w: 3, h: 2, tur: 'L' },
    { x: 43, y: 21, w: 3, h: 2, tur: 'S' },
  ],
  baslangic: { kor: [5, 20], damla: [49, 20] },
  kapilar: { kor: [2, 5], damla: [53, 5] },
  elmaslar: [
    { x: 6, y: 20, tur: 'r' }, { x: 47, y: 20, tur: 'b' },
    { x: 20, y: 11, tur: 'r' }, { x: 31, y: 11, tur: 'b' },
    { x: 4, y: 5, tur: 'r' }, { x: 51, y: 5, tur: 'b' },
  ],
  mesaleler: [{ x: 1, y: 5 }, { x: 52, y: 5 }],
  dugmeler: [
    { x: 46, y: 20, grup: 6 }, { x: 7, y: 11, grup: 7 }, { x: 41, y: 11, grup: 3 }, { x: 6, y: 5, grup: 4 },
  ],
  kollar: [{ x: 22, y: 11, grup: 5, kalici: true }],
  platformlar: [
    { x: 2, y: 21, w: 3, h: 0.5, bx: 2, by: 12, grup: 6, tur: 'asansor' },
    { x: 51, y: 21, w: 3, h: 0.5, bx: 51, by: 12, grup: 7, tur: 'asansor' },
    { x: 8, y: 12, w: 3, h: 0.5, bx: 8, by: 6, grup: 3, tur: 'asansor' },
    { x: 45, y: 12, w: 3, h: 0.5, bx: 45, by: 6, grup: 4, tur: 'asansor' },
  ],
  kopruler: [
    { x: 34, y: 12, uz: 6, yon: 1, grup: 5 },
  ],
  cozum: [
    { k: git(6.5) },
    { k: git(3.5) },
    { d: git(46.5) },
    { k: plat(0, 12) },
    { k: git(5.0) },
    { d: git(52.5) },
    { k: git(7.5), d: plat(1, 12) },
    { d: git(49.5) },
    { k: git(22.5) },
    { k: git(9.5) },
    { d: git(31.5) },                  // Damla köprüden geçip elmasını alır
    { k: plat(2, 6), d: git(41.5) },   // geri dönüp düğmeyi tutar → Kor yükselir
    { k: git(7.6) },
    { d: git(46.5) },
    { k: git(6.5), d: plat(3, 6) },
    { d: git(49.5) },
    { k: git(3.4) },
    { d: git(53.5) },
  ],
  hedefler: { donusSayisi: 4, bagimlilikDerinligi: 5, isbirligiAni: 1 },
};

const TEST19 = kuleKur({
  id: 'test19', ad: 'Son Tırmanış', tema: 'karanlik', karanlik: true, zorluk: 'cokZor',
  ipucu: 'Zehir her iki tarafı da tutar; dört kol da sırayla çekilecek.',
  gen: 56, yuk: 26, zG: 23, zM: 13, zT: 7,
  xL0: 8, xR0: 48, xL1: 13, xR1: 42, xA: 53, xB: 12, xC: 46, xD: 17, siviTur: 'Z', ekKatilar: [{ x: 26, y: 8, w: 5, h: 5 }],
  elmaslar: [
    { x: 11, y: 22, tur: 'r' }, { x: 44, y: 22, tur: 'b' },
    { x: 22, y: 12, tur: 'r' }, { x: 33, y: 12, tur: 'b' },
    { x: 9, y: 6, tur: 'r' }, { x: 46, y: 6, tur: 'b' },
  ],
});
const TEST20: Senaryo = {
  id: 'test20', ad: 'Son Feribot', tema: 'orman', karanlik: true, zorluk: 'cokZor',
  ipucu: 'Son sınav iki kıyılı bir göldür: salı sırayla kullan, kıyıdaki butonu bırakma.',
  gen: 58, yuk: 24,
  katlar: [{ ad: 'zehir gölü', y: 20, h: 1 }, { ad: 'iskele katı', y: 11, h: 1 }, { ad: 'zirve kapıları', y: 5, h: 1 }],
  katilar: [
    { x: 1, y: 21, w: 56, h: 3 },
    { x: 37, y: 12, w: 6, h: 1 }, { x: 46, y: 12, w: 5, h: 1 },
    { x: 1, y: 6, w: 38, h: 1 }, { x: 42, y: 6, w: 6, h: 1 }, { x: 51, y: 6, w: 5, h: 1 },
  ],
  sivilar: [
    { x: 15, y: 21, w: 27, h: 2, tur: 'Z' },
  ],
  baslangic: { kor: [3, 20], damla: [11, 20] },
  kapilar: { kor: [2, 5], damla: [55, 5] },
  elmaslar: [
    { x: 6, y: 20, tur: 'r' }, { x: 47, y: 20, tur: 'b' },
    { x: 41, y: 11, tur: 'r' }, { x: 46, y: 11, tur: 'b' },
    { x: 8, y: 5, tur: 'r' }, { x: 53, y: 5, tur: 'b' },
  ],
  mesaleler: [{ x: 1, y: 5 }, { x: 54, y: 5 }],
  dugmeler: [
    { x: 9, y: 20, grup: 1 }, { x: 45, y: 20, grup: 1 },
    { x: 48, y: 20, grup: 3 }, { x: 49, y: 11, grup: 4 }, { x: 38, y: 11, grup: 5 }, { x: 37, y: 5, grup: 6 },
  ],
  platformlar: [
    { x: 15, y: 20, w: 4, h: 0.5, bx: 38, by: 20, grup: 1, tur: 'gecit' },
    { x: 43, y: 21, w: 3, h: 0.5, bx: 43, by: 12, grup: 3, tur: 'asansor' },
    { x: 51, y: 21, w: 3, h: 0.5, bx: 51, by: 12, grup: 4, tur: 'asansor' },
    { x: 39, y: 12, w: 3, h: 0.5, bx: 39, by: 6, grup: 5, tur: 'asansor' },
    { x: 48, y: 12, w: 3, h: 0.5, bx: 48, by: 6, grup: 6, tur: 'asansor' },
  ],
  cozum: [
    { k: dur(1), d: git(13.5) },
    { k: git(9.5), d: atla(17) },
    { k: dur(600), d: bin(0, 38) },
    { k: dur(600), d: git(45.5) },
    { k: git(6.5), d: git(47.5) },
    { k: git(13.5), d: dur(1) },
    { k: bin(0, 15), d: dur(1) },
    { k: atla(17), d: dur(1) },
    { k: bin(0, 38), d: git(45.5) },
    { k: git(45.5), d: dur(600) },
    { k: plat(1, 12), d: git(48.5) },
    { k: git(47.5) },
    { d: git(52.5) },
    { k: git(49.5), d: plat(2, 12) },
    { d: git(48.4) },
    { k: git(46.4) },
    { k: atla(42.2) },
    { k: git(40.5) },
    { d: git(46.4) },
    { d: atla(42.2) },
    { k: plat(3, 6), d: git(38.5) },
    { k: git(38.4) },
    { d: git(42.6) },
    { d: atla(46.8) },
    { d: git(49.5) },
    { k: git(37.5), d: plat(4, 6) },
    { d: git(52.5) },
    { k: git(2.5), d: git(55.5) },
  ],
  hedefler: { donusSayisi: 4, bagimlilikDerinligi: 5, isbirligiAni: 3 },
};

export const TEST_SENARYOLARI: Senaryo[] = [TEST1, TEST2, TEST3, TEST4, TEST5, TEST6, TEST7, TEST8, TEST9, TEST10, TEST11, TEST12, TEST13, TEST14, TEST15, TEST16, TEST17, TEST18, TEST19, TEST20];
