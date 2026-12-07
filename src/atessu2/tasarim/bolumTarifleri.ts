/**
 * Bölüm tarifleri — 5 bölge × 10 bölüm = 50 çok oyunculu eğlence bölümü.
 * Her satır bir parça listesidir; ızgara, düzenekler ve betikli çözüm parçalardan derlenir.
 * Yönerge: docs/atessu2-bolum-yonergesi.md · Denetim: npx tsx scripts/atessu2-bolum-denetle.ts
 * Zorluk puanı parçalardan hesaplanır (orta 8–18, zor 18–30, çok zor 30+).
 */
import type { BolumTarifi } from './derle';

const TUCCAR = (ad: string, metin: string) => ({ x: 2.5, y: 14, tur: 'tuccar' as const, ad, metin, satilan: ['tasDeri', 'tuyHafifligi', 'arinma', 'cifteSes', 'altinYonca'] });
const CESME = { x: 5.5, y: 14, tur: 'cesme' as const, ad: 'Yol Çeşmesi', metin: '' };

export const BOLUM_TARIFLERI: BolumTarifi[] = [
  // ── Kıvılcım Ormanı ──
  { id: 'orman1', ad: 'Uyanış', tema: 'orman', zorluk: 'orta', parcalar: ["sivilar","tepe:2","tas","perde","kopru","plaka","akinti","sarmasik"], etkilesimler: [TUCCAR('Orman Tüccarı', 'Yosunlu taşlar, kök köprüleri ve buz tutan dereler. Yolun başındasın; malzemeni iksire çevireyim mi?'), CESME] },
  { id: 'orman2', ad: 'Kök Köprüsü', tema: 'orman', zorluk: 'orta', parcalar: ["tas","kopru","sarmasik","perde","tepe:2","sivilar","ikiliPlaka","baca"] },
  { id: 'orman3', ad: 'Kayıp Sandık', tema: 'orman', zorluk: 'orta', parcalar: ["perde","sarmasik","tepe:2","halat","plaka","akinti","canavar","kopru"] },
  { id: 'orman4', ad: 'Halat Gölü', tema: 'orman', zorluk: 'orta', parcalar: ["halat","tepe:2","tas","buz","akinti","plaka","sivilar","perde","kopru"] },
  { id: 'orman5', ad: 'Akıntı Kıyısı', tema: 'orman', zorluk: 'orta', parcalar: ["akinti","tepe:2","plaka","baca","canavar","sarmasik","halat","tas","kopru"] },
  { id: 'orman6', ad: 'Buz Tutan Dere', tema: 'orman', zorluk: 'zor', parcalar: ["buz","sivilar","kopru","plaka","perde","tepe:2","sarmasik","ikiliPlaka","akinti"], can: 3, etkilesimler: [CESME] },
  { id: 'orman7', ad: 'İkili Geçit', tema: 'orman', zorluk: 'zor', parcalar: ["ikiliPlaka","halat","buz","tepe:2","canavar","kopru","perde","sarmasik","tas","baca"], can: 3 },
  { id: 'orman8', ad: 'Kule Bahçesi', tema: 'orman', zorluk: 'zor', parcalar: ["kule","buz","akinti","tepe:2","perde","plaka","tas","sarmasik","kopru"], can: 3 },
  { id: 'orman9', ad: 'Donmuş Yarık', tema: 'orman', zorluk: 'zor', parcalar: ["buzul","sivilar","ikiliPlaka","tepe:2","halat","canavar","kopru","perde","sarmasik"], can: 3 },
  { id: 'orman10', ad: 'Ormanın Kalbi', tema: 'orman', zorluk: 'zor', parcalar: ["kule","buzul","ikiliPlaka","halat","tepe:2","perde","canavar","tas","kopru","akinti","sarmasik","baca"], can: 3 },

  // ── Kuru Vadi ──
  { id: 'vadi1', ad: 'Buhar Bacası', tema: 'kuru', zorluk: 'orta', parcalar: ["baca","koruk","tepe:2","kukurt","plaka","sivilar","egikGuverte","perde"], etkilesimler: [TUCCAR('Vadi Ustası', 'Buhar bacaları, körükler ve kükürt gölleri. Yolun başındasın; malzemeni iksire çevireyim mi?'), CESME] },
  { id: 'vadi2', ad: 'Kızgın Geçit', tema: 'kuru', zorluk: 'orta', parcalar: ["asansor","perde","tepe:2","koruk","kukurt","baca","plaka","canavar"] },
  { id: 'vadi3', ad: 'Çatlak Toprak', tema: 'kuru', zorluk: 'orta', parcalar: ["plaka","kukurt","sivilar","koruk","egikGuverte","tas","baca","perde"] },
  { id: 'vadi4', ad: 'Eğik Kule', tema: 'kuru', zorluk: 'orta', parcalar: ["egikGuverte","canavar","kopru","koruk","kukurt","tepe:2","halat","baca"] },
  { id: 'vadi5', ad: 'Körük Ocağı', tema: 'kuru', zorluk: 'orta', parcalar: ["koruk","buz","plaka","tepe:2","baca","kukurt","egikGuverte","sivilar"] },
  { id: 'vadi6', ad: 'Fırtına Başı', tema: 'kuru', zorluk: 'orta', parcalar: ["firtina","baca","plaka","tepe:2","perde","canavar","koruk"], etkilesimler: [CESME] },
  { id: 'vadi7', ad: 'İkili Körük', tema: 'kuru', zorluk: 'zor', parcalar: ["firtina","ikiliPlaka","baca","egikGuverte","sivilar","kukurt","tepe:2","perde"], can: 3 },
  { id: 'vadi8', ad: 'Buhar Kulesi', tema: 'kuru', zorluk: 'zor', parcalar: ["kule","koruk","baca","kukurt","tepe:2","plaka","halat","perde"], can: 3 },
  { id: 'vadi9', ad: 'Buzul Fırtınası', tema: 'kuru', zorluk: 'zor', parcalar: ["firtina","buzul","ikiliPlaka","baca","egikGuverte","tepe:2","canavar","kopru"], can: 3 },
  { id: 'vadi10', ad: 'Vadinin Kalbi', tema: 'kuru', zorluk: 'zor', parcalar: ["firtina","buzul","ikiliPlaka","baca","kukurt","perde","tas","tepe:2","koruk","kule","buz","sivilar"], can: 3 },

  // ── Yankı Mağaraları ──
  { id: 'magara1', ad: 'Yankı', tema: 'karanlik', karanlik: true, zorluk: 'orta', parcalar: ["canavar","isinlanma","sivilar","boru","tepe:3","fenerBaligi","tas","perde"], etkilesimler: [TUCCAR('Mağara Fenerci', 'Yankı kristalleri, ışınlanma çemberleri ve derin kuyular. Yolun başındasın; malzemeni iksire çevireyim mi?'), CESME] },
  { id: 'magara2', ad: 'Kristal Yol', tema: 'karanlik', karanlik: true, zorluk: 'orta', parcalar: ["boru","tepe:3","tas","isinlanma","dusenKaya","perde","canavar","plaka"] },
  { id: 'magara3', ad: 'Derinlik', tema: 'karanlik', karanlik: true, zorluk: 'orta', parcalar: ["fenerBaligi","dusenKaya","sivilar","perde","boru","isinlanma","tepe:2","kopru"] },
  { id: 'magara4', ad: 'Işınlanma Salonu', tema: 'karanlik', karanlik: true, zorluk: 'orta', parcalar: ["isinlanma","kemikKopru","tepe:3","tas","canavar","boru","plaka","perde"] },
  { id: 'magara5', ad: 'Karanlık Kuyu', tema: 'karanlik', karanlik: true, zorluk: 'orta', parcalar: ["dusenKaya","baca","canavar","tepe:2","plaka","isinlanma","kemikKopru","sivilar"] },
  { id: 'magara6', ad: 'Büyü Salonu', tema: 'karanlik', karanlik: true, zorluk: 'orta', parcalar: ["buyuSalonu","boru","dusenKaya","tepe:2","canavar","perde","plaka"], etkilesimler: [CESME] },
  { id: 'magara7', ad: 'İkili Işın', tema: 'karanlik', karanlik: true, zorluk: 'zor', parcalar: ["buyuSalonu","ikiliPlaka","isinlanma","boru","kemikKopru","tepe:3","perde","tas"], can: 3 },
  { id: 'magara8', ad: 'Kule Kuyusu', tema: 'karanlik', karanlik: true, zorluk: 'zor', parcalar: ["kule","fenerBaligi","dusenKaya","isinlanma","boru","tepe:2","canavar","perde"], can: 3 },
  { id: 'magara9', ad: 'Donmuş Büyü', tema: 'karanlik', karanlik: true, zorluk: 'zor', parcalar: ["buyuSalonu","buzul","ikiliPlaka","boru","dusenKaya","tepe:2","perde","tas"], can: 3 },
  { id: 'magara10', ad: 'Mağaranın Kalbi', tema: 'karanlik', karanlik: true, zorluk: 'cokZor', parcalar: ["buyuSalonu","kule","ikiliPlaka","isinlanma","kemikKopru","dusenKaya","canavar","perde","tas","boru","buzul","plaka"], can: 3 },

  // ── Sisli Bataklık ──
  { id: 'bataklik1', ad: 'Gelgit Kıyısı', tema: 'karanlik', karanlik: true, zorluk: 'orta', parcalar: ["gelgit","sivilar","tepe:2","kirilganBulut","akinti","plaka","havaKabarcigi","perde"], etkilesimler: [TUCCAR('Bataklık Şifacısı', 'Gelgit havuzları, kırılgan bulutlar ve lav ırmakları. Yolun başındasın; malzemeni iksire çevireyim mi?'), CESME] },
  { id: 'bataklik2', ad: 'Bulut Geçidi', tema: 'karanlik', karanlik: true, zorluk: 'orta', parcalar: ["kirilganBulut","tepe:2","plaka","gelgit","sarmasik","havaKabarcigi","sivilar","canavar"] },
  { id: 'bataklik3', ad: 'Lav Sörfü', tema: 'karanlik', karanlik: true, zorluk: 'orta', parcalar: ["lavSurfu","havaKabarcigi","sivilar","gelgit","kirilganBulut","tepe:2","perde","plaka"] },
  { id: 'bataklik4', ad: 'Gölge Gölü', tema: 'karanlik', karanlik: true, zorluk: 'orta', parcalar: ["golgeBulutu","lavSurfu","tas","tepe:2","buz","plaka","perde"] },
  { id: 'bataklik5', ad: 'Bataklık Kalbi', tema: 'karanlik', karanlik: true, zorluk: 'orta', parcalar: ["bataklik","plaka","halat","perde","canavar","tepe:2","sivilar","sarmasik"] },
  { id: 'bataklik6', ad: 'İkili Gelgit', tema: 'karanlik', karanlik: true, zorluk: 'orta', parcalar: ["bataklik","ikiliPlaka","kirilganBulut","tepe:2","canavar","plaka","perde"], etkilesimler: [CESME] },
  { id: 'bataklik7', ad: 'Lav Gölü', tema: 'karanlik', karanlik: true, zorluk: 'orta', parcalar: ["lavGolu","gelgit","akinti","tepe:2","perde","sarmasik","plaka","tas"] },
  { id: 'bataklik8', ad: 'Sisli Kule', tema: 'karanlik', karanlik: true, zorluk: 'zor', parcalar: ["bataklik","kule","kirilganBulut","havaKabarcigi","tepe:2","plaka","canavar","perde"], can: 3 },
  { id: 'bataklik9', ad: 'Kayıp Ada', tema: 'karanlik', karanlik: true, zorluk: 'zor', parcalar: ["lavGolu","bataklik","ikiliPlaka","tepe:2","perde","tas","canavar"], can: 3 },
  { id: 'bataklik10', ad: 'Bataklığın Sonu', tema: 'karanlik', karanlik: true, zorluk: 'cokZor', parcalar: ["lavGolu","bataklik","kule","ikiliPlaka","golgeBulutu","havaKabarcigi","gelgit","perde","tepe:2","akinti","kirilganBulut","canavar"], can: 3 },

  // ── Demirci Ocağı ──
  { id: 'ocak1', ad: 'Vagon Rayı', tema: 'tapinak', zorluk: 'orta', parcalar: ["vagon","tepe:2","plaka","perde","tas","miknatis","halat","canavar"], etkilesimler: [TUCCAR('Ocak Kâhyası', 'Maden vagonları, mıknatıslar ve dönen salonlar. Yolun başındasın; malzemeni iksire çevireyim mi?'), CESME] },
  { id: 'ocak2', ad: 'Mıknatıs Atölyesi', tema: 'tapinak', zorluk: 'orta', parcalar: ["miknatis","halat","plaka","tepe:2","vagon","perde","sivilar","sarmasik"] },
  { id: 'ocak3', ad: 'Kemik Köprü', tema: 'tapinak', zorluk: 'orta', parcalar: ["kemikKopru","perde","tepe:2","miknatis","vagon","plaka","canavar"] },
  { id: 'ocak4', ad: 'Dönen Salon', tema: 'tapinak', zorluk: 'zor', parcalar: ["donenSalon","vagon","sivilar","tepe:2","kemikKopru","plaka","perde","halat"], can: 3 },
  { id: 'ocak5', ad: 'Madenin Kalbi', tema: 'tapinak', zorluk: 'zor', parcalar: ["ocak","perde","plaka","tepe:2","miknatis","vagon","halat","canavar"], can: 3 },
  { id: 'ocak6', ad: 'İkili Ocak', tema: 'tapinak', zorluk: 'zor', parcalar: ["ocak","ikiliPlaka","donenSalon","tepe:2","vagon","perde","tas","plaka"], can: 3, etkilesimler: [CESME] },
  { id: 'ocak7', ad: 'Kule Ocağı', tema: 'tapinak', zorluk: 'zor', parcalar: ["kule","ocak","kemikKopru","tepe:2","miknatis","perde","canavar","plaka"], can: 3 },
  { id: 'ocak8', ad: 'Fırtınalı Ocak', tema: 'tapinak', zorluk: 'zor', parcalar: ["ocak","firtina","vagon","donenSalon","tepe:2","ikiliPlaka","perde","tas"], can: 3 },
  { id: 'ocak9', ad: 'Buzul Ocağı', tema: 'tapinak', zorluk: 'zor', parcalar: ["ocak","buyuSalonu","buzul","ikiliPlaka","tepe:2","perde","canavar","plaka"], can: 3 },
  { id: 'ocak10', ad: 'Demirci Ustası', tema: 'tapinak', zorluk: 'cokZor', parcalar: ["ocak","buyuSalonu","firtina","kule","ikiliPlaka","vagon","donenSalon","perde","tepe:2","canavar","halat"], can: 3 },

];
