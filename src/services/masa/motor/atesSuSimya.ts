/**
 * Ateş ve Su — simya malzemeleri, envanter ve hazine sandıkları (hikâye: docs/atessu-hikaye.md).
 *
 * Sandık içeriği SUNUCUDA, motorun rastgele kaynağıyla belirlenir; istemci yalnız bölümü bitirdiğini bildirir.
 * Sandık bir durağın ödülüdür ve (öbür ödüller gibi) yalnız ilk bitirişte açılır.
 * Saf veri + saf yardımcılar; motor (atesSu.ts) ve arayüz ikisi de buradan okur.
 */

export type MalzemeSinif = 'ates' | 'su' | 'oz';
export type Nadirlik = 'sik' | 'nadir';

export interface Malzeme { id: string; ad: string; sinif: MalzemeSinif; nadirlik: Nadirlik; aciklama: string; /** ilk bulunduğu bölge */ bolge: string; /** false: sandıktan çıkmaz (yalnız bölümde bulunur) */ sandiktan?: boolean }

/** Malzeme kataloğu: her bölge en az bir yenisini getirir (hikâyedeki 16 bölgenin hepsi) */
export const MALZEMELER: Record<string, Malzeme> = {
  korTozu: { id: 'korTozu', ad: 'Kor Tozu', sinif: 'ates', nadirlik: 'sik', bolge: 'orman', aciklama: 'Sönmüş kıvılcımlardan kalan sıcak toz.' },
  ciy: { id: 'ciy', ad: 'Çiy Damlası', sinif: 'su', nadirlik: 'sik', bolge: 'orman', aciklama: 'Sabah yapraklarından toplanan berrak su.' },
  catlakToprak: { id: 'catlakToprak', ad: 'Çatlak Toprak', sinif: 'oz', nadirlik: 'sik', bolge: 'vadi', aciklama: 'Kuru Vadi\'nin sert toprağı; taş gibi dayanıklı.' },
  yonca: { id: 'yonca', ad: 'Şans Yoncası', sinif: 'oz', nadirlik: 'nadir', bolge: 'orman', sandiktan: false, aciklama: 'Gizli köşelerde biter. Bulunduğu bölümün sandığını iyileştirir.' },
  yankiKristali: { id: 'yankiKristali', ad: 'Yankı Kristali', sinif: 'oz', nadirlik: 'nadir', bolge: 'magara', aciklama: 'Fısıltıyı bile yankılayan mağara kristali.' },
  buzTuyu: { id: 'buzTuyu', ad: 'Buz Tüyü', sinif: 'su', nadirlik: 'nadir', bolge: 'buz', aciklama: 'Donuk Kuğu\'nun kanadından düşen, hiç erimeyen tüy.' },
  kulTuzu: { id: 'kulTuzu', ad: 'Kül Tuzu', sinif: 'ates', nadirlik: 'sik', bolge: 'col', aciklama: 'Kül Çölü\'nün sıcak, gri kristalleri.' },
  disliYagi: { id: 'disliYagi', ad: 'Dişli Yağı', sinif: 'oz', nadirlik: 'sik', bolge: 'kule', aciklama: 'Saat Kulesi\'nin dişlilerinden süzülen altın sarısı yağ.' },
  bataklikSporu: { id: 'bataklikSporu', ad: 'Bataklık Sporu', sinif: 'oz', nadirlik: 'sik', bolge: 'bataklik', aciklama: 'Mantarların gece saçtığı ışıltılı tozcuklar.' },
  bulutPamugu: { id: 'bulutPamugu', ad: 'Bulut Pamuğu', sinif: 'su', nadirlik: 'sik', bolge: 'bulut', aciklama: 'Avuçta duran küçük bir bulut; tüyden hafif.' },
  gumusDamla: { id: 'gumusDamla', ad: 'Gümüş Damla', sinif: 'su', nadirlik: 'nadir', bolge: 'ayna', aciklama: 'Ayna Tapınağı\'nın eriyen gümüşü; içinde yüzün görünür.' },
  ejderKulu: { id: 'ejderKulu', ad: 'Ejder Külü', sinif: 'ates', nadirlik: 'nadir', bolge: 'volkan', aciklama: 'Volkanın kalbinden; avuçta bile korlanır.' },
  pasPulu: { id: 'pasPulu', ad: 'Pas Pulu', sinif: 'oz', nadirlik: 'sik', bolge: 'kanal', aciklama: 'Pas Timsahı\'nın döktüğü turuncu pul.' },
  bakirTel: { id: 'bakirTel', ad: 'Bakır Tel', sinif: 'oz', nadirlik: 'sik', bolge: 'fabrika', aciklama: 'Fabrikanın kıvrık tel makarasından bir parça.' },
  altinPolen: { id: 'altinPolen', ad: 'Altın Polen', sinif: 'oz', nadirlik: 'nadir', bolge: 'sera', aciklama: 'Seranın en eski çiçeğinin altın tozu.' },
  murekkepOzu: { id: 'murekkepOzu', ad: 'Mürekkep Özü', sinif: 'oz', nadirlik: 'sik', bolge: 'kutuphane', aciklama: 'Eski kitapların sayfalarından damıtılmış gece mavisi.' },
  gokkusagiTasi: { id: 'gokkusagiTasi', ad: 'Gökkuşağı Taşı', sinif: 'oz', nadirlik: 'nadir', bolge: 'maden', aciklama: 'Çevrildikçe rengi değişen maden taşı.' },
  buharSisesi: { id: 'buharSisesi', ad: 'Buhar Şişesi', sinif: 'su', nadirlik: 'sik', bolge: 'tren', aciklama: 'Tren kazanından yakalanmış, şişede dönen buhar.' },
};

export const MALZEME_SIRASI = Object.keys(MALZEMELER);
export type Envanter = Record<string, number>;
export const ENVANTER_EN_COK = 99;

export type SandikTuru = 'tahta' | 'gumus' | 'altin';
export const SANDIK_ADI: Record<SandikTuru, string> = { tahta: 'Tahta sandık', gumus: 'Gümüş sandık', altin: 'Altın sandık' };

/** Sandıktan çıkanlar */
export interface Ganimet { para: number; can: number; malzeme: Envanter }

/** Sandık türüne göre içerik aralıkları */
const SANDIK: Record<SandikTuru, { para: [number, number]; malzemeAdet: [number, number]; nadirSans: number; canSans: number }> = {
  tahta: { para: [5, 15], malzemeAdet: [1, 2], nadirSans: 0.05, canSans: 0 },
  gumus: { para: [15, 35], malzemeAdet: [2, 3], nadirSans: 0.3, canSans: 0.15 },
  altin: { para: [40, 80], malzemeAdet: [3, 4], nadirSans: 0.6, canSans: 1 },
};

/** Yonca bulunan bölümde sandık bir kat iyileşir */
export const sandikIyilestir = (t: SandikTuru): SandikTuru => (t === 'tahta' ? 'gumus' : 'altin');

const aralik = (r: () => number, [a, b]: [number, number]) => a + Math.floor(r() * (b - a + 1));

/**
 * Sandığı açar. `bolgeler`: bu ana dek gidilen bölgeler (yalnız onların malzemeleri çıkar).
 * Hiç uygun malzeme yoksa sandık yalnız para verir.
 */
export function sandikAc(tur: SandikTuru, bolgeler: string[], r: () => number): Ganimet {
  const k = SANDIK[tur];
  const uygun = MALZEME_SIRASI.map((id) => MALZEMELER[id]).filter((m) => m.sandiktan !== false && bolgeler.includes(m.bolge));
  const sik = uygun.filter((m) => m.nadirlik === 'sik'), nadir = uygun.filter((m) => m.nadirlik === 'nadir');
  const malzeme: Envanter = {};
  const n = uygun.length ? aralik(r, k.malzemeAdet) : 0;
  for (let i = 0; i < n; i++) {
    const havuz = nadir.length && r() < k.nadirSans ? nadir : sik.length ? sik : nadir;
    const m = havuz[Math.floor(r() * havuz.length)];
    malzeme[m.id] = (malzeme[m.id] || 0) + 1;
  }
  return { para: aralik(r, k.para), can: r() < k.canSans ? 1 : 0, malzeme };
}

/** Envantere ekler (yeni nesne döner; bilinmeyen malzeme yok sayılır, üst sınır ENVANTER_EN_COK) */
export function envantereEkle(e: Envanter, ek: Envanter): Envanter {
  const y = { ...e };
  for (const [id, n] of Object.entries(ek)) if (MALZEMELER[id] && n > 0) y[id] = Math.min(ENVANTER_EN_COK, (y[id] || 0) + n);
  return y;
}

/* ------------------------------------------------------------------ simya tezgâhı ------------------------------------------------------------------ */

/** Tarifin ürünü: `can` doğrudan ortak cana eklenir; `iksir` hazır iksir olarak saklanır (etkileri sonraki adımda bölüme bağlanır) */
export interface Tarif {
  id: string;
  ad: string;
  aciklama: string;
  girdi: Envanter;
  cikti: { can: number } | { iksir: string };
}

export const TARIFLER: Record<string, Tarif> = {
  ruhKivilcimi: { id: 'ruhKivilcimi', ad: 'Ruh Kıvılcımı', aciklama: 'Kor\'un özünü tazeler: +1 can.', girdi: { korTozu: 3, ciy: 1 }, cikti: { can: 1 } },
  ruhDamlasi: { id: 'ruhDamlasi', ad: 'Ruh Damlası', aciklama: 'Damla\'nın özünü tazeler: +1 can.', girdi: { ciy: 3, korTozu: 1 }, cikti: { can: 1 } },
  bagIksiri: { id: 'bagIksiri', ad: 'Bağ İksiri', aciklama: 'Ayrı düşünce bağ yarı hızda azalır (bir bölüm).', girdi: { korTozu: 1, ciy: 1, yonca: 1 }, cikti: { iksir: 'bagIksiri' } },
  tasDeri: { id: 'tasDeri', ad: 'Taş Deri', aciklama: 'Bir tuzak darbesini emer.', girdi: { catlakToprak: 2, yankiKristali: 1 }, cikti: { iksir: 'tasDeri' } },
  tuyHafifligi: { id: 'tuyHafifligi', ad: 'Tüy Hafifliği', aciklama: 'Bir bölüm boyunca ikiniz de tüy gibi yavaş düşersiniz; derin kuyulara korkmadan inin.', girdi: { ciy: 2, catlakToprak: 1, korTozu: 1 }, cikti: { iksir: 'tuyHafifligi' } },
  arinma: { id: 'arinma', ad: 'Arınma İksiri', aciklama: 'Bölümde sizi ilk yakalayan canavar korkusunu unutur ve dost olur.', girdi: { ciy: 2, yankiKristali: 1, catlakToprak: 1 }, cikti: { iksir: 'arinma' } },
  golgePelerini: { id: 'golgePelerini', ad: 'Gölge Pelerini', aciklama: 'Bir canavar yaklaşınca 5 sn görünmez olursunuz.', girdi: { yankiKristali: 1, catlakToprak: 1, ciy: 1 }, cikti: { iksir: 'golgePelerini' } },
  donusum: { id: 'donusum', ad: 'Dönüşüm Taşı', aciklama: 'Yasak sıvıya ilk değişinizde 10 sn dayanırsınız: Kor suya, Damla lava.', girdi: { korTozu: 2, ciy: 2, yankiKristali: 2 }, cikti: { iksir: 'donusum' } },
  cifteSes: { id: 'cifteSes', ad: 'Çift Ses Fişeği', aciklama: 'Bölüm boyunca bütün elmaslar parlar, yerleri uzaktan görünür.', girdi: { yankiKristali: 2, catlakToprak: 1 }, cikti: { iksir: 'cifteSes' } },
  altinYonca: { id: 'altinYonca', ad: 'Altın Yonca', aciklama: 'İçince sıradaki sandık kesin altın olur.', girdi: { yonca: 2, korTozu: 1, ciy: 1 }, cikti: { iksir: 'altinYonca' } },
  sesFisegi: { id: 'sesFisegi', ad: 'Yankı Fişeği', aciklama: 'Işıltı bölüm boyunca durmadan yol gösterir.', girdi: { yankiKristali: 1, korTozu: 2 }, cikti: { iksir: 'sesFisegi' } },
};
export const TARIF_SIRASI = Object.keys(TARIFLER);
/** Can kipi kapalıyken can iksiri yerine verilen para */
export const CAN_YERINE_PARA = 25;
export const IKSIR_EN_COK = 9;
/** Bölümden önce içilebilen (hazırlanan) iksirler */
export const BOLUM_IKSIRLERI = ['tasDeri', 'sesFisegi', 'bagIksiri', 'tuyHafifligi', 'arinma', 'golgePelerini', 'donusum', 'cifteSes'];
/** Harita iksirleri: içilince bölüm yerine sıradaki sandığı etkiler */
export const HARITA_IKSIRLERI = ['altinYonca'];

export const yapilabilir = (t: Tarif, e: Envanter) => Object.entries(t.girdi).every(([id, n]) => (e[id] || 0) >= n);

/** Girdileri envanterden düşer (yapılabilir olduğu önceden denetlenmeli) */
export function envanterdenDus(e: Envanter, girdi: Envanter): Envanter {
  const y = { ...e };
  for (const [id, n] of Object.entries(girdi)) { y[id] = (y[id] || 0) - n; if (y[id] <= 0) delete y[id]; }
  return y;
}

/** İksirler (hikâye §4.3). Görsel: şişe biçimi + sıvı rengi (jeton). Yaşam Özü üretilemez, yalnız hikâyede. */
export interface Iksir { id: string; ad: string; tarif: Envanter; etki: string; sise: 'yuvarlak' | 'uzun' | 'kalp' | 'yildiz'; renk: string; uretilir: boolean }
export const IKSIRLER: Iksir[] = [
  { id: 'ruhKivilcimi', ad: 'Ruh Kıvılcımı', tarif: { korTozu: 3, ciy: 1 }, etki: 'Kor\'a +1 can', sise: 'kalp', renk: '--a-kor', uretilir: true },
  { id: 'ruhDamlasi', ad: 'Ruh Damlası', tarif: { ciy: 3, korTozu: 1 }, etki: 'Damla\'ya +1 can', sise: 'kalp', renk: '--a-damla', uretilir: true },
  { id: 'bagIksiri', ad: 'Bağ İksiri', tarif: { korTozu: 1, ciy: 1, yonca: 1 }, etki: 'Ayrı düşme bölümünde bağ yarı hızda azalır', sise: 'yuvarlak', renk: '--a-cicek', uretilir: true },
  { id: 'arinma', ad: 'Arınma İksiri', tarif: { gumusDamla: 1, altinPolen: 1, kulTuzu: 1 }, etki: 'Bir canavarı dost yapar', sise: 'yildiz', renk: '--a-yaprak', uretilir: true },
  { id: 'golgePelerini', ad: 'Gölge Pelerini', tarif: { murekkepOzu: 1, bulutPamugu: 1 }, etki: '5 sn canavarlara görünmez', sise: 'uzun', renk: '--a-magara-2', uretilir: true },
  { id: 'tasDeri', ad: 'Taş Deri', tarif: { catlakToprak: 2, yankiKristali: 1 }, etki: 'Bir tuzak darbesini emer', sise: 'yuvarlak', renk: '--a-kaya', uretilir: true },
  { id: 'tuyHafifligi', ad: 'Tüy Hafifliği', tarif: { ciy: 2, catlakToprak: 1, korTozu: 1 }, etki: 'Bir bölüm boyunca daha yavaş düşüş', sise: 'uzun', renk: '--a-gok', uretilir: true },
  { id: 'cifteSes', ad: 'Çift Ses Fişeği', tarif: { yankiKristali: 1, buharSisesi: 1 }, etki: 'Gizli duvarları gösterir', sise: 'uzun', renk: '--a-mekanizma', uretilir: true },
  { id: 'donusum', ad: 'Dönüşüm Taşı', tarif: { gokkusagiTasi: 1, ejderKulu: 1, gumusDamla: 1 }, etki: 'Kor suya, Damla ateşe 10 sn dayanır', sise: 'yildiz', renk: '--a-isik', uretilir: true },
  { id: 'altinYonca', ad: 'Altın Yonca', tarif: { yonca: 4, altinPolen: 1 }, etki: 'Sonraki sandık kesin nadir', sise: 'yuvarlak', renk: '--a-isik', uretilir: true },
  { id: 'yasamOzu', ad: 'Yaşam Özü', tarif: {}, etki: 'Hikâyenin kalbi; üretilemez', sise: 'kalp', renk: '--a-kar', uretilir: false },
];
// Defterdeki katalog tezgâhtaki gerçek tariflerle aynı kalsın (tek kaynak: TARIFLER)
for (const k of IKSIRLER) { const t = TARIFLER[k.id]; if (t) { k.tarif = t.girdi; k.etki = t.aciklama; } }
