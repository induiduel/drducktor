/**
 * Ateş ve Su — sabit adımlı AABB platform fiziği (paket yok; kendi yazımımız).
 *   - Birim: 1 kare. x sağa, y aşağı artar. Adım 1/60 sn; aynı girdiyle aynı sonuç (Math.random yok).
 *   - Önce X sonra Y ekseninde hareket edilir, çakışma eksen eksen çözülür; karakter 0,35 kareye kadar basamağı kendi çıkar.
 *   - Katılar: duvar (#), sıvı havuzlarının tabanı (yüzey karenin 0,3 altında), kapalı geçitler, platformlar, kutular.
 *   - Sıvılar: Kor (ateş) lavdan geçer, sudan söner; Damla (su) sudan geçer, lavda buharlaşır; zehir ikisini de bitirir.
 *   - Düğme üstünde biri (ya da kutu) durdukça, kol son itildiği yönde kaldıkça hedefi etkin: geçit açılır, platform kayar.
 *   - Anahtar: dokunan alır, hedefi kalıcı etkin olur (kilitli geçit açılır, köprü kalkar).
 *   - Tahterevalli ve makara: iki ucu bağlı iki tabla; ağır gelen taraf iner, öbürü kalkar (karakter 1, kutu 1, taş 2); eşitse durur.
 *   - Taş (T): kutudan ağır, yavaş itilir.
 *   - Yay (Y) üstüne düşeni yüksek fırlatır; rüzgâr (F) üstündeki sütunda yukarı iter (süzülme); ışınlayıcı (O, çift) öbürüne taşır;
 *     diken (^) değeni bitirir.
 *   - Düşen tahta: üstünde ~0,6 sn durulunca düşer, dünyanın altına inince yerine döner. Dikenli ezici: alt yüzüne değen biter.
 *   - Merdiven (H): üstünde yukarı/aşağı tutan tırmanır (yerçekimi yok); merdivenin tepesi üstten basılabilir zemindir (aşağı ile inilir).
 *   - Atış (AT): Kor ateş topu atar — sarmaşığı yakar, böceği öldürür; Damla su topu atar — böceği yavaşlatır, testiye su doldurur.
 *     Testi (U) itilebilir bir kutudur; doldukça ağırlaşır (terazide boşken 0,5, doluyken 2 sayılır).
 * Bu modül istemcide (oyun döngüsü) ve sınamada çalışır; `adim` verilen dünyayı yerinde günceller (kopyasını `dunyaKopya` verir).
 */
import type { AtesSuBolum } from './atesSuBolumler';
import { eklentiHedefleri, eklentiKorur, eklentiKur, eklentiYurut } from './atesSuEklenti';
import { canavarAdim, canavarBoy, CANAVARLAR, vur, yeniCanavar, type CanavarDurum } from './atesSuCanavar';

export const ADIM = 1 / 60;
/** ayrı düşme: bu kadar kare yakınken bağ dolar; saniyede dolum oranı */
/** Ayrı düşme bağı (Kor–Damla ipi) ARŞİVDE: mekanik anlamsız bulundu; yeniden tasarlanana dek kapalı. Kod ve bölüm verisi duruyor. */
export const AYRI_BAG_ACIK = false;
/** İp bağı (ayrı düşme bölümlerinde): iki karakter arası en çok bu kadar kare; gerilince yerdeki havadakini tutar */
export const IP_UZUN = 6;
export const BAG_YAKIN = 5;
export const BAG_DOLUM = 0.25;
/** iksir süreleri (kare, 60/sn) */
export const DONUSUM_KARE = 600, PELERIN_KARE = 300;
export const YERCEKIMI = 38;
export const HIZ = 5.5;
export const ZIPLA = 13.2;
export const DUSME_SINIR = 18;
export const KAR_G = 0.7;
export const KAR_Y = 0.9;
export const KUTU = 0.9;
export const SIVI_DERIN = 0.55;
const BASAMAK = 0.6;
const KOYOTE = 6;
/** Yukarı erken bırakılınca yükselme hızının kalan payı */
export const ZIPLA_KES = 0.5;
const KENAR = 0.3;
const TAVAN_KAYMA = 0.25;
const PLATFORM_HIZ = 2.5;
export const YAY = 18.5;
const RUZGAR_BOY = 8;
const RUZGAR_IT = 75;
const RUZGAR_SINIR = -6.5;
const E = 1e-6;
/** Tüy Hafifliği: inişte yerçekimi çarpanı ve en büyük düşüş hızı */
export const TUY_G = 0.45, TUY_SINIR = 6;
/** Kaya Eldiveni ile ağır taş itme oranı (eldivensiz 0,35; sandık 0,7) */
export const ELDIVEN_IT = 0.55;
/** Yaylı Ayakkabı: havadaki ikinci zıplamanın gücü (ZIPLA çarpanı) */
export const CIFT_ZIPLA = 0.85;
/** Buz Kalkanı / Yağmurluk: yasak sıvıya ilk değişte koruma süresi (kare) */
export const KORUMA_KARE = 120;
/** Mıknatıslı Kemer: elmas çekme yarıçapı (kare, merkezden merkeze) */
export const MIKNATIS = 2;
/** Kum Saati: düşen tahtanın ek bekleme süresi (kare) */
export const KUM_SAATI_KARE = 60;
/** Düşen tahta: üstünde bu kadar adım durulunca düşer */
const TAHTA_BEKLE = 36;

/** Girdi bitleri */
export const SOL = 1, SAG = 2, YUKARI = 4, ASAGI = 8, AT = 16;
/** Bütün girdi bitleri */
export const GIRDI_MASKE = 31;
const TIRMAN_HIZ = 3.6;
export const TOP_HIZ = 9;
export const TOP_R = 0.16;
const TOP_OMUR = 80;
const ATIS_ARA = 22;
const YAVAS_SURE = 240;
const YANMA_HIZ = 1 / 45;

export type Kim = 'ates' | 'su';
export type Neden = 'lav' | 'su' | 'zehir' | 'diken' | 'bocek' | 'canavar' | 'bag';
export interface Kutu { x: number; y: number; w: number; h: number }
export interface Karakter { x: number; y: number; vx: number; vy: number; yerde: number; yon: 1 | -1; olu: boolean; kapida: boolean; /** ışınlayıcı bekleme (kare) */ isin?: number; /** merdivende tırmanıyor mu */ tirman?: boolean; /** atış bekleme (kare) */ atis?: number; /** kendi zıplamasıyla yükseliyor (yay/rüzgâr değil) */ zipliyor?: boolean; /** önceki adımda yukarı basılıydı (yeni basışı ayırmak için) */ yb?: boolean }
export interface KutuDurum { x: number; y: number; vy: number; agir?: boolean; /** testi: içindeki su 0 … 1 (yoksa sandık/taş) */ su?: number }
/** Uçan ateş ya da su topu (merkez) */
export interface Top { x: number; y: number; vx: number; kim: Kim; om: number }
export interface Dunya {
  t: number;
  ates: Karakter;
  su: Karakter;
  kutular: KutuDurum[];
  /** platformların şu anki sol üst köşesi */
  platformlar: { x: number; y: number; sayac?: number; vy?: number }[];
  /** kollar: true = sağa itilmiş (etkin) */
  kollar: boolean[];
  /** elmas dizini → alındı mı */
  elmas: boolean[];
  /** şans yoncası alındı mı (bölümde yoksa hep false) */
  yonca: boolean;
  /** ayrı düşme bölümü: Kor ile Damla'nın bağı 1 (dolu) … 0 (koptu: ikisi de düşer). Bölüm `ayri` değilse hep 1 */
  bag: number;
  /** Bağ İksiri içildi: bağ yarı hızda azalır (istemci her karede ayarlar) */
  bagYavas?: boolean;
  /** içilmiş bölüm iksirleri (istemci her karede ayarlar): donusum = yasak sıvıya bir kez 10 sn dayanır,
   *  pelerin = canavar yaklaşınca bir kez 5 sn görünmezlik, arinma = ilk yakalayan canavar dost olur */
  etki?: { donusum?: boolean; pelerin?: boolean; arinma?: boolean };
  /** tek kullanımlık etkiler: kalan kare (yoksa başlamadı, 0 = bitti) */
  donusumKare?: Partial<Record<Kim, number>>;
  pelerinKare?: number;
  arinmaBitti?: boolean;
  /** bu adımlarda tüketilen iksirler (istemci okuyup sunucuya bildirir, sonra boşaltır) */
  tuket?: string[];
  /** Tüy Hafifliği içildi: düşüş yavaşlar (zıplama aynı kalır; istemci her karede ayarlar) */
  tuyHafif?: boolean;
  /** Ateşböceği Feneri teçhizatta: karanlık mağarada ışık alanı büyür (yalnız çizim; `yeniDunya` teçhizat ayarından kurar) */
  fener?: boolean;
  /** Kaya Eldiveni teçhizatta: ağır taş daha hızlı itilir (`yeniDunya` teçhizat ayarından kurar) */
  eldiven?: boolean;
  /** Yaylı Ayakkabı: havadaki ikinci zıplama bu bölümde kullanıldı mı */
  ciftZipla?: Partial<Record<Kim, boolean>>;
  /** Buz Kalkanı / Yağmurluk: koruma kalan kare (yoksa başlamadı, 0 = bitti) */
  korumaKare?: Partial<Record<Kim, number>>;
  /** tahterevalli/makara konumu: -1 (A yukarıda) … 1 (A aşağıda) */
  terazi: number[];
  /** geçit açıklığı: 0 kapalı … 1 açık (parmaklık zamanla kalkar/iner) */
  gecit: number[];
  /** boru söndürdü mü (lav taşa döndü) */
  sondu: boolean[];
  /** devrilen çubuk: 0 dik … 1 yatık (köprü) */
  cubuk: number[];
  /** halat bağlandı mı (köprü) */
  halat: boolean[];
  /** böcekler: konum, yön, ezildi mi */
  bocek: { x: number; yon: 1 | -1; olu?: boolean; /** yavaşlama (kare) */ yavas?: number }[];
  /** uçan toplar */
  toplar: Top[];
  /** canavarlar (ölenler listeden düşer; `n` başlangıç dizini, eşitleme için) */
  canavar: (CanavarDurum & { n: number })[];
  /** sarmaşık yanması: 0 sağlam … 1 yandı (aradayken yanıyor, hâlâ katı) */
  yanik: number[];
  /** anahtar alındı mı */
  anahtar: boolean[];
  /** eklenti durumları (atesSuEklenti): ad → düz JSON */
  ek?: Record<string, unknown>;
  /** ilk ölüm ve nedeni */
  olum: { kim: Kim; neden: Neden } | null;
}

export type Hucre = '#' | ' ' | 'L' | 'W' | 'Z';
/** Teçhizat etkileri (fizik ayarı). Görünümdeki teçhizattan kurulur: iki istemcide aynı. Pusula yalnız haritada. */
export interface TechizatAyar { eldiven: boolean; fener: boolean; ayakkabi: boolean; buzKalkani: boolean; yagmurluk: boolean; miknatis: boolean; kumSaati: boolean }
/** `hazirla` seçenekleri */
export interface HazirlaAyar { techizat?: readonly string[] }
export const techizatAyar = (t: readonly string[] = []): TechizatAyar => ({
  eldiven: t.includes('eldiven'), fener: t.includes('fener'), ayakkabi: t.includes('ayakkabi'), buzKalkani: t.includes('buzKalkani'),
  yagmurluk: t.includes('yagmurluk'), miknatis: t.includes('miknatis'), kumSaati: t.includes('kumSaati'),
});
export interface Hazir {
  bolum: AtesSuBolum;
  /** teçhizat etkileri (betik oynatıcı ve çözücü ayarsız çağırır: hepsi kapalı) */
  tec: TechizatAyar;
  g: number; y: number;
  hucre: Hucre[][];
  elmaslar: { x: number; y: number; renk: Kim }[];
  kapilar: Record<Kim, { x: number; y: number }>;
  baslangic: Record<Kim, { x: number; y: number }>;
  kutuBas: { x: number; y: number; agir?: boolean; testi?: boolean }[];
  /** merdiven kareleri: "i,j" */
  merdiven: Set<string>;
  yaylar: { x: number; y: number }[];
  /** rüzgâr: kaynak kare ve sütunun üst ucu (y0) */
  fanlar: { x: number; y: number; y0: number }[];
  /** ışınlayıcılar: aynı harf (O ya da Q) çift olur */
  portallar: { x: number; y: number; g: string }[];
  dikenler: { x: number; y: number }[];
}

/** Bölüm haritasını çözümler (harf → hücre, nesneler) */
export function hazirla(bolum: AtesSuBolum, ayar: HazirlaAyar = {}): Hazir {
  const y = bolum.harita.length, g = bolum.harita[0].length;
  const hucre: Hucre[][] = [];
  const elmaslar: Hazir['elmaslar'] = [];
  const kapilar = {} as Hazir['kapilar'], baslangic = {} as Hazir['baslangic'];
  const kutuBas: Hazir['kutuBas'] = [];
  const merdiven = new Set<string>();
  const yaylar: Hazir['yaylar'] = [], fanlar: Hazir['fanlar'] = [], portallar: Hazir['portallar'] = [], dikenler: Hazir['dikenler'] = [];
  bolum.harita.forEach((satir, j) => {
    const s: Hucre[] = [];
    for (let i = 0; i < g; i++) {
      const c = satir[i] ?? '#';
      s.push(c === '#' || c === 'L' || c === 'W' || c === 'Z' ? c : ' ');
      if (c === 'r') elmaslar.push({ x: i, y: j, renk: 'ates' });
      if (c === 'b') elmaslar.push({ x: i, y: j, renk: 'su' });
      if (c === 'a') baslangic.ates = { x: i, y: j };
      if (c === 's') baslangic.su = { x: i, y: j };
      if (c === 'A') kapilar.ates = { x: i, y: j };
      if (c === 'S') kapilar.su = { x: i, y: j };
      if (c === 'k') kutuBas.push({ x: i, y: j });
      if (c === 'T') kutuBas.push({ x: i, y: j, agir: true });
      if (c === 'U') kutuBas.push({ x: i, y: j, testi: true });
      if (c === 'H') merdiven.add(`${i},${j}`);
      if (c === 'Y') yaylar.push({ x: i, y: j });
      if (c === 'F') fanlar.push({ x: i, y: j, y0: j });
      if (c === 'O' || c === 'Q') portallar.push({ x: i, y: j, g: c });
      if (c === '^') dikenler.push({ x: i, y: j });
    }
    hucre.push(s);
  });
  for (const f of fanlar) { let u = f.y; while (u > 0 && hucre[u - 1][f.x] !== '#' && f.y - u < RUZGAR_BOY) u--; f.y0 = u; }
  return { bolum, tec: techizatAyar(ayar.techizat), g, y, hucre, elmaslar, kapilar, baslangic, kutuBas, merdiven, yaylar, fanlar, portallar, dikenler };
}

const yeniKarakter = (p: { x: number; y: number }): Karakter => ({ x: p.x + (1 - KAR_G) / 2, y: p.y + 1 - KAR_Y, vx: 0, vy: 0, yerde: 0, yon: 1, olu: false, kapida: false });

export function yeniDunya(h: Hazir): Dunya {
  const d: Dunya = {
    t: 0,
    ates: yeniKarakter(h.baslangic.ates),
    su: yeniKarakter(h.baslangic.su),
    kutular: h.kutuBas.map((k) => ({ x: k.x + (1 - KUTU) / 2, y: k.y + 1 - KUTU, vy: 0, ...(k.agir ? { agir: true } : {}), ...(k.testi ? { su: 0 } : {}) })),
    terazi: (h.bolum.teraziler || []).map((t) => t.bas ?? 0),
    anahtar: (h.bolum.anahtarlar || []).map(() => false),
    gecit: h.bolum.gecitler.map((g) => (g.ters ? 1 : 0)),
    sondu: (h.bolum.borular || []).map(() => false),
    cubuk: (h.bolum.cubuklar || []).map(() => 0),
    halat: (h.bolum.halatlar || []).map(() => false),
    bocek: (h.bolum.bocekler || []).map((b) => ({ x: b.x, yon: 1 as const })),
    toplar: [],
    canavar: (h.bolum.canavarlar || []).filter((c) => CANAVARLAR[c.id]).map((c, n) => {
      const [w, hh] = CANAVARLAR[c.id].boy;
      return { ...yeniCanavar(c.id, c.x + (1 - Math.min(1, w)) / 2, c.y + 1 - hh, c.yon ?? 1), n };
    }),
    yanik: (h.bolum.sarmasiklar || []).map(() => 0),
    platformlar: h.bolum.platformlar.map((p) => ({ x: p.x, y: p.y })),
    kollar: h.bolum.kollar.map((k) => !!k.acik),
    elmas: h.elmaslar.map(() => false),
    yonca: false,
    bag: 1,
    olum: null,
    ...(h.tec.eldiven ? { eldiven: true } : {}),
    ...(h.tec.fener ? { fener: true } : {}),
  };
  eklentiKur(h, d);
  return d;
}

export const dunyaKopya = (d: Dunya): Dunya => ({
  ...d, ates: { ...d.ates }, su: { ...d.su }, kutular: d.kutular.map((k) => ({ ...k })), platformlar: d.platformlar.map((p) => ({ ...p })),
  kollar: d.kollar.slice(), elmas: d.elmas.slice(), terazi: d.terazi.slice(), gecit: d.gecit.slice(), sondu: d.sondu.slice(), cubuk: d.cubuk.slice(), halat: d.halat.slice(), bocek: d.bocek.map((b) => ({ ...b })), toplar: d.toplar.map((t) => ({ ...t })), canavar: d.canavar.map((c) => ({ ...c })), yanik: d.yanik.slice(), anahtar: d.anahtar.slice(), olum: d.olum ? { ...d.olum } : null,
  ...(d.ek ? { ek: structuredClone(d.ek) } : {}),
  ...(d.ciftZipla ? { ciftZipla: { ...d.ciftZipla } } : {}), ...(d.korumaKare ? { korumaKare: { ...d.korumaKare } } : {}),
  ...(d.donusumKare ? { donusumKare: { ...d.donusumKare } } : {}), ...(d.tuket ? { tuket: d.tuket.slice() } : {}), ...(d.etki ? { etki: { ...d.etki } } : {}),
});

const kesisir = (a: Kutu, b: Kutu) => a.x < b.x + b.w - E && a.x + a.w > b.x + E && a.y < b.y + b.h - E && a.y + a.h > b.y + E;
const karKutu = (k: Karakter): Kutu => ({ x: k.x, y: k.y, w: KAR_G, h: KAR_Y });
const kutuKutu = (k: KutuDurum): Kutu => ({ x: k.x, y: k.y, w: KUTU, h: KUTU });

/** Hedef etkin mi: üstüne basılan düğme ya da etkin kol */
export function etkinler(h: Hazir, d: Dunya): Set<string> {
  const s = new Set<string>();
  const govdeler = [{ r: karKutu(d.ates), a: 1 }, { r: karKutu(d.su), a: 1 }, ...d.kutular.map((k) => ({ r: kutuKutu(k), a: kutuAgirlik(k) }))];
  for (const b of h.bolum.dugmeler) {
    const alan = dugmeAlan(b);
    // ağır düğme: üstündeki toplam ağırlık en az 2 olmalı (dolu testi ya da taş)
    const yuk = govdeler.reduce((n, g) => n + (kesisir(g.r, alan) ? g.a : 0), 0);
    if (yuk >= (b.agir ? 2 : 0.5)) s.add(b.hedef);
  }
  h.bolum.kollar.forEach((k, i) => { if (d.kollar[i]) s.add(k.hedef); });
  (h.bolum.anahtarlar || []).forEach((k, i) => { if (d.anahtar[i]) s.add(k.hedef); });
  // patron yenildi: bölümde patron vardı ve hiçbiri (düşman olarak) kalmadı → 'patron' hedefi etkin
  if ((h.bolum.canavarlar || []).some((c) => CANAVARLAR[c.id]?.patron) && !d.canavar.some((c) => CANAVARLAR[c.id].patron && !c.dost)) s.add('patron');
  eklentiHedefleri(h, d, s); // eklenti düzenekleri (ör. dönen salonun zamanlı hedefi)
  return s;
}

export const TABLA_H = 0.3;
/** Tahterevalli/makara tablaları: [A, B] */
export function tablalar(h: Hazir, d: Dunya, i: number): [Kutu, Kutu] {
  const t = (h.bolum.teraziler || [])[i], o = d.terazi[i];
  return [{ x: t.a.x, y: t.a.y + o * t.genlik, w: t.w, h: TABLA_H }, { x: t.b.x, y: t.b.y - o * t.genlik, w: t.w, h: TABLA_H }];
}

const YUZME = 0.42;
/** Boru bu lav karesini söndürdü mü */
export function sonduMu(h: Hazir, d: Dunya, i: number, j: number): boolean {
  return (h.bolum.borular || []).some((b, n) => d.sondu[n] && j === b.alan.y && i >= b.alan.x && i < b.alan.x + b.alan.w);
}
/** Devrilen çubuğun gövdesi (dik ya da yatık); devrilirken katı değil */
export function cubukKutu(h: Hazir, d: Dunya, n: number): Kutu | null {
  const c = (h.bolum.cubuklar || [])[n], o = d.cubuk[n];
  if (o <= 0) return { x: c.x + 0.35, y: c.y + 1 - c.boy, w: 0.3, h: c.boy };
  if (o >= 1) return { x: c.yon > 0 ? c.x + 0.5 : c.x + 0.5 - c.boy, y: c.y + 0.7, w: c.boy, h: 0.3 };
  return null;
}
/** Halat köprüsü: iki vida arasında, vidanın 0,7 altında */
export function halatKutu(h: Hazir, n: number): Kutu {
  const t = (h.bolum.halatlar || [])[n];
  return { x: Math.min(t.a.x, t.b.x) + 0.5, y: t.a.y + 0.7, w: Math.abs(t.b.x - t.a.x), h: 0.2 };
}
function ekKatilar(h: Hazir, d: Dunya): Kutu[] {
  const l: Kutu[] = [];
  (h.bolum.cubuklar || []).forEach((_, n) => { const k = cubukKutu(h, d, n); if (k) l.push(k); });
  (h.bolum.halatlar || []).forEach((_, n) => { if (d.halat[n]) l.push(halatKutu(h, n)); });
  (h.bolum.sarmasiklar || []).forEach((s, n) => { if ((d.yanik[n] ?? 0) < 1) l.push({ x: s.x, y: s.y, w: s.w, h: s.h }); });
  return l;
}
export const BOCEK_G = 0.6, BOCEK_Y = 0.4;

/** Düğme ve kol gövdesi (yalnız karakterler için katı; kutular eskisi gibi üstlerine oturur).
 *  Zemini katı ('#') olanlar alçak bir basamaktır: karakter üstüne çıkar (BASAMAK/KENAR payıyla kendiliğinden), içinden geçemez.
 *  Düğme basılınca çöker (üst yüzü iner) ama yine katıdır. Tavanı hemen üstte olan (tünel) gövdeler daha alçaktır ki geçiş kapanmasın.
 *  Su/lav/zehir üstündeki düğme ve kol (havuzda yürüyerek basılan) katı değildir. */
export const DUGME_UST = 0.78, DUGME_BASIK = 0.9, KOL_UST = 0.76, TUNEL_UST = 0.9, TUNEL_BASIK = 0.96;
const katiZemin = (h: Hazir, x: number, y: number) => h.hucre[y + 1]?.[x] === '#';
/** üstü ya da yanlarının üstü tavan: karakterin basamağa çıkacak boşluğu yok, gövde alçak olur */
const tunel = (h: Hazir, x: number, y: number) => y <= 0 || [x - 1, x, x + 1].some((i) => h.hucre[y - 1]?.[i] === '#');
/** düğme gövdesinin üst yüzü (karenin tepesinden; çizim de buna bakar) */
export function dugmeUst(h: Hazir, b: { x: number; y: number }, basik: boolean): number | null {
  if (!katiZemin(h, b.x, b.y)) return null;
  return tunel(h, b.x, b.y) ? (basik ? TUNEL_BASIK : TUNEL_UST) : basik ? DUGME_BASIK : DUGME_UST;
}
/** kol tabanının üst yüzü (katı değilse null) */
export const kolUst = (h: Hazir, k: { x: number; y: number }): number | null => (katiZemin(h, k.x, k.y) ? (tunel(h, k.x, k.y) ? TUNEL_UST : KOL_UST) : null);
/** Düğmenin basılma alanı (üstünde/içinde ağırlık arar) */
export const dugmeAlan = (b: { x: number; y: number }): Kutu => ({ x: b.x + 0.1, y: b.y + 0.75, w: 0.8, h: 0.25 });
/** Düğmenin gövdesi (katı değilse null): basik ise çökmüş hâli */
export function dugmeKutu(h: Hazir, b: { x: number; y: number }, basik: boolean): Kutu | null {
  const ust = dugmeUst(h, b, basik);
  return ust === null ? null : { x: b.x + 0.1, y: b.y + ust, w: 0.8, h: 1 - ust };
}
/** Kolun taban gövdesi (katı değilse null) */
export function kolKutu(h: Hazir, k: { x: number; y: number }): Kutu | null {
  const ust = kolUst(h, k);
  return ust === null ? null : { x: k.x + 0.18, y: k.y + ust, w: 0.64, h: 1 - ust };
}
/** Düğmenin üstündeki ağırlık (karakter 1, kutu kutuAgirlik) */
function dugmeYuk(d: Dunya, b: { x: number; y: number }): number {
  const alan = dugmeAlan(b);
  let n = 0;
  for (const k of [d.ates, d.su]) if (kesisir(karKutu(k), alan)) n += 1;
  for (const k of d.kutular) if (kesisir(kutuKutu(k), alan)) n += kutuAgirlik(k);
  return n;
}
export const dugmeBasik = (d: Dunya, b: { x: number; y: number; agir?: boolean }) => dugmeYuk(d, b) >= (b.agir ? 2 : 0.5);
/** Karakterler için düğme ve kol gövdeleri */
export function mekanizmaKatilar(h: Hazir, d: Dunya, yakin?: Kutu): Kutu[] {
  const l: Kutu[] = [];
  for (const b of h.bolum.dugmeler) {
    if (yakin && !kesisir(yakin, { x: b.x, y: b.y, w: 1, h: 1 })) continue; // uzaktaki düğmenin ağırlığını hesaplama
    const k = dugmeKutu(h, b, dugmeBasik(d, b)); if (k) l.push(k);
  }
  for (const k of h.bolum.kollar) { const g = kolKutu(h, k); if (g) l.push(g); }
  return l;
}

/** Bir kutunun çakıştığı katılar (kendisi hariç). `kar`: karakter (düğme/kol gövdeleri de katı); `yoksay`: o an kayan taşıyıcı */
function katilar(h: Hazir, d: Dunya, r: Kutu, etkin: Set<string>, haricKutu: number, kutularDahil: boolean, kar = false, yoksay?: Kutu): Kutu[] {
  // Yalnız r ile kesişenler eklenir (önce hepsini kurup sonra süzmek yerine; sıra ve sonuç aynı, ayırma çok daha az)
  const l: Kutu[] = [];
  const ekle = (s: Kutu) => { if (kesisir(r, s) && !(yoksay && ayni(s, yoksay))) l.push(s); };
  const x0 = Math.max(0, Math.floor(r.x)), x1 = Math.min(h.g - 1, Math.floor(r.x + r.w - E));
  const y0 = Math.max(0, Math.floor(r.y)), y1 = Math.min(h.y - 1, Math.floor(r.y + r.h - E));
  if (r.x < 0) ekle({ x: -1, y: r.y, w: 1, h: r.h });
  if (r.x + r.w > h.g) ekle({ x: h.g, y: r.y, w: 1, h: r.h });
  if (r.y < 0) ekle({ x: r.x, y: -1, w: r.w, h: 1 });
  if (r.y + r.h > h.y) ekle({ x: r.x, y: h.y, w: r.w, h: 1 });
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
    const c = h.hucre[j][i];
    if (c === '#') ekle({ x: i, y: j, w: 1, h: 1 });
    else if (c !== ' ') {
      if (sonduMu(h, d, i, j)) ekle({ x: i, y: j + 0.3, w: 1, h: 0.7 });
      else if (haricKutu >= 0 && !agirMi(d.kutular[haricKutu])) ekle({ x: i, y: j + YUZME, w: 1, h: 1 - YUZME }); // sandık yüzer
      else ekle({ x: i, y: j + SIVI_DERIN, w: 1, h: 1 - SIVI_DERIN });
    }
  }
  for (const s of ekKatilar(h, d)) ekle(s);
  h.bolum.gecitler.forEach((k, i) => { const kalan = k.h * (1 - (d.gecit[i] ?? 0)); if (kalan > 0.02) ekle({ x: k.x, y: k.y, w: k.w, h: kalan }); });
  h.bolum.platformlar.forEach((p, i) => { if (d.platformlar[i].vy === undefined) ekle({ x: d.platformlar[i].x, y: d.platformlar[i].y, w: p.w, h: p.h }); });
  (h.bolum.teraziler || []).forEach((_, i) => { for (const s of tablalar(h, d, i)) ekle(s); });
  if (kutularDahil) d.kutular.forEach((k, i) => { if (i !== haricKutu) ekle(kutuKutu(k)); });
  if (kar) for (const s of mekanizmaKatilar(h, d, r)) ekle(s);
  return l;
}
const ayni = (a: Kutu, b: Kutu) => Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9 && Math.abs(a.w - b.w) < 1e-9 && Math.abs(a.h - b.h) < 1e-9;

/** Kutuyu bir eksende taşır; önündeki katıya çarpınca durur. Döner: gerçekten gidilen yol.
 *  Yalnız yol üstündeki katılar sayılır: başta zaten içinde olunan katı yok sayılır (eskiden hareket yönüne "ışınlıyordu":
 *  ince tavanın üstüne çıkma, duvarın öbür yanına geçme). İçeride kalan gövdeyi `ayristir` en yakın boş yere çıkarır. */
function tasi(h: Hazir, d: Dunya, r: Kutu, dx: number, dy: number, etkin: Set<string>, haric: number, kutular: boolean, kar = false, yoksay?: Kutu): number {
  const bas: Kutu = { ...r };
  const onunde = (s: Kutu) => !kesisir(bas, s);
  if (dx) {
    const x0 = r.x;
    r.x += dx;
    for (const s of katilar(h, d, r, etkin, haric, kutular, kar, yoksay)) if (onunde(s)) r.x = dx > 0 ? Math.max(x0, Math.min(r.x, s.x - r.w)) : Math.min(x0, Math.max(r.x, s.x + s.w));
    return r.x - x0;
  }
  const y0 = r.y;
  r.y += dy;
  for (const s of katilar(h, d, r, etkin, haric, kutular, kar, yoksay)) if (onunde(s)) r.y = dy > 0 ? Math.max(y0, Math.min(r.y, s.y - r.h)) : Math.min(y0, Math.max(r.y, s.y + s.h));
  return r.y - y0;
}

/** Ayrıştırma: gövde bir katının içindeyse en yakın boş yere çıkarır (önce tek eksenli en kısa çıkış, sonra yakın tarama).
 *  Döner: çıkarıldı mı (boş yer bulunamazsa gövde yerinde kalır). Belirlenimci. */
function ayristir(h: Hazir, d: Dunya, r: Kutu, etkin: Set<string>, haric: number, kar: boolean): boolean {
  // Karakter ile kutu üst üste gelebilir (itilen kutu karakterin içinden geçer — bulmacalar buna dayanır):
  // karakter kutunun üstüne sığıyorsa oraya çıkar (eski davranış), sığmıyorsa kutu yok sayılır. Duvar ve öbür katılar her zaman çözülür.
  const kutularda = !kar;
  let oynadi = false;
  if (kar) {
    const kutu = d.kutular.map(kutuKutu).filter((k) => kesisir(r, k));
    if (kutu.length) {
      const ust = Math.min(...kutu.map((k) => k.y)) - r.h;
      if (ust < r.y && !katilar(h, d, { ...r, y: ust }, etkin, haric, true, kar).length) { r.y = ust; oynadi = true; }
    }
  }
  const ic = katilar(h, d, r, etkin, haric, kutularda, kar);
  if (!ic.length) return oynadi;
  const bos = (x: number, y: number) => !katilar(h, d, { ...r, x, y }, etkin, haric, kutularda, kar).length;
  const aday: [number, number][] = [];
  for (const s of ic) aday.push([0, s.y - r.h - r.y], [s.x - r.w - r.x, 0], [s.x + s.w - r.x, 0], [0, s.y + s.h - r.y]);
  // en kısa çıkış; eşitlikte (1e-6 içinde) sıra: yukarı, sol, sağ, aşağı (kararlı sıralama)
  const boy = (a: [number, number]) => Math.round((Math.abs(a[0]) + Math.abs(a[1])) * 1e6);
  aday.sort((a, b) => boy(a) - boy(b));
  for (const [ax, ay] of aday) if (bos(r.x + ax, r.y + ay)) { r.x += ax; r.y += ay; return true; }
  // iç içe birden çok katı: halka halka yakın tarama (yukarı öncelikli)
  for (let m = 1; m <= 40; m++) {
    const a = m * 0.05;
    for (const [ax, ay] of [[0, -a], [-a, 0], [a, 0], [0, a], [-a, -a], [a, -a], [-a, a], [a, a]] as [number, number][]) {
      if (bos(r.x + ax, r.y + ay)) { r.x += ax; r.y += ay; return true; }
    }
  }
  return false;
}

/** Eklentiler için: karakteri katılara çarparak yatay kaydırır (akıntı, eğik güverte…). Döner: gerçekten gidilen yol */
export function karakterKaydir(h: Hazir, d: Dunya, k: Karakter, dx: number): number {
  if (k.olu || !dx) return 0;
  const r = karKutu(k), x0 = r.x;
  tasi(h, d, r, dx, 0, etkinler(h, d), -1, true, true);
  k.x = r.x;
  return r.x - x0;
}

const ustunde = (g: Kutu, z: Kutu) => Math.abs(g.y + g.h - z.y) < 0.05 && g.x < z.x + z.w - 0.05 && g.x + g.w > z.x + 0.05;

function platformlariYurut(h: Hazir, d: Dunya, etkin: Set<string>) {
  h.bolum.platformlar.forEach((p, i) => {
    const cur = d.platformlar[i];
    if (p.dus) {
      if (cur.vy !== undefined) {
        cur.vy = Math.min(DUSME_SINIR, cur.vy + YERCEKIMI * ADIM); cur.y += cur.vy * ADIM;
        if (cur.y > h.y + 3) {
          // yerine döner; orası doluysa (altında karakter/kutu duruyor) boşalana dek aşağıda bekler: kimsenin içine doğmaz
          const yer: Kutu = { x: p.x, y: p.y, w: p.w, h: p.h };
          if ([d.ates, d.su].some((k) => !k.olu && kesisir(karKutu(k), yer)) || d.kutular.some((k) => kesisir(kutuKutu(k), yer))) { cur.vy = 0; cur.y = h.y + 3; return; }
          cur.x = p.x; cur.y = p.y; delete cur.vy; cur.sayac = 0;
        }
        return;
      }
      const z: Kutu = { x: cur.x, y: cur.y, w: p.w, h: p.h };
      const yuklu = [d.ates, d.su].some((k) => ustunde(karKutu(k), z)) || d.kutular.some((k) => ustunde(kutuKutu(k), z));
      cur.sayac = yuklu || cur.sayac ? (cur.sayac || 0) + 1 : 0;
      // titreme payı: 36 adım sonra düşer (Kum Saati ile 1 sn daha geç)
      if ((cur.sayac || 0) > TAHTA_BEKLE + (h.tec.kumSaati ? KUM_SAATI_KARE : 0)) cur.vy = 0;
      return;
    }
    let hx = p.x, hy = p.y;
    if (p.oto) {
      // uçlarda kısa mola: binmek ve inmek kolay olsun
      const yar = p.oto * 60, f = (d.t % (2 * yar)) / yar, k = Math.min(1, Math.max(0, (f <= 1 ? f : 2 - f) * 1.5 - 0.25));
      hx = p.x + p.dx * k; hy = p.y + p.dy * k;
    } else if (etkin.has(p.hedef || '')) { hx = p.x + p.dx; hy = p.y + p.dy; }
    const adim = p.oto ? 1 : PLATFORM_HIZ * ADIM;
    const mx = Math.max(-adim, Math.min(adim, hx - cur.x)), my = Math.max(-adim, Math.min(adim, hy - cur.y));
    if (!mx && !my) return;
    const once: Kutu = { x: cur.x, y: cur.y, w: p.w, h: p.h };
    cur.x += mx; cur.y += my;
    // sıkışmaz: taşıdığı ya da ittiği gövde duvara dayanıyorsa bu adım kımıldamaz (gövdeyi ezmez, duvara gömmez)
    if (!tasiyiciYurut(h, d, [{ once, mx, my }], etkin)) { cur.x -= mx; cur.y -= my; }
  });
}

/** Hareketli katılar (platform ya da bir terazinin iki tablası) `once`dan (mx, my) kadar kaydı: üstündekileri taşır, çarptıklarını iter.
 *  Gövdeler çarpışmalı taşınır (duvara, tavana, katıya girmez). Binen birinin kalkması ya da itilen birinin kaçması engellenirse
 *  hiçbir gövde kımıldamaz ve false döner: çağıran taşıyıcıyı geri alır (kapı gibi bekler; ezme ve gömme yok). */
function tasiyiciYurut(h: Hazir, d: Dunya, hareket: { once: Kutu; mx: number; my: number }[], etkin: Set<string>): boolean {
  const govde = [d.ates, d.su].map((k) => ({ k, r: karKutu(k), kar: true, i: -1 }));
  const kutuR = d.kutular.map((k, i) => ({ k, r: kutuKutu(k), kar: false, i }));
  const hepsi = [...govde, ...kutuR];
  const yedek = hepsi.map((g) => [g.k.x, g.k.y]);
  let tamam = true;
  for (const { once, mx, my } of hareket) {
    const sonra: Kutu = { x: once.x + mx, y: once.y + my, w: once.w, h: once.h };
    const binenler = hepsi.filter((g) => !(g.kar && (g.k as Karakter).olu) && ustunde(g.r, once));
    for (const g of hepsi) {
      if (g.kar && (g.k as Karakter).olu) continue;
      const git = (dx: number, dy: number) => {
        // karakter kutulara da çarpar; kutu karakterlere değil (eskisi gibi)
        if (dx) tasi(h, d, g.r, dx, 0, etkin, g.i, true, g.kar, sonra);
        if (dy) { const y0 = g.r.y; tasi(h, d, g.r, 0, dy, etkin, g.i, true, g.kar, sonra); return Math.abs(g.r.y - y0 - dy) < 1e-6; }
        return true;
      };
      if (binenler.includes(g)) {
        // Binen: taşıyıcıyla birlikte taşınır; yanlara çarparsa kayamaz ama düşmez, kalkarken tavana dayanırsa taşıyıcı durur
        if (mx) git(mx, 0);
        const dy = sonra.y - g.r.h - g.r.y;
        if (!git(0, dy) && dy < 0) tamam = false;
      } else if (kesisir(g.r, sonra)) {
        let ok: boolean;
        if (my < 0 || (!mx && g.r.y + g.r.h / 2 < sonra.y + sonra.h / 2)) ok = git(0, sonra.y - g.r.h - g.r.y);
        else if (my > 0) ok = git(0, sonra.y + sonra.h - g.r.y);
        else { const hx = mx > 0 ? sonra.x + sonra.w - g.r.x : sonra.x - g.r.w - g.r.x; const x0 = g.r.x; git(hx, 0); ok = Math.abs(g.r.x - x0 - hx) < 1e-6; }
        if (!ok && my) {
          // dikine itilemiyorsa (altı/üstü dolu) kenardan taşan gövde yana, kısa yoldan dışarı itilir
          const y0 = g.r.y;
          for (const hx of [sonra.x - g.r.w - g.r.x, sonra.x + sonra.w - g.r.x].sort((p, q) => Math.abs(p) - Math.abs(q))) {
            const x0 = g.r.x; g.r.y = y0; git(hx, 0);
            if (Math.abs(g.r.x - x0 - hx) < 1e-6) { ok = true; break; }
            g.r.x = x0;
          }
        }
        if (!ok) tamam = false;
      }
      g.k.x = g.r.x; g.k.y = g.r.y;
    }
    if (!tamam) break;
  }
  if (!tamam) hepsi.forEach((g, n) => { g.k.x = yedek[n][0]; g.k.y = yedek[n][1]; });
  return tamam;
}

/** Terazi hızı (kare/sn, tepe değeri) ve uçlardaki en düşük oran: ortada hızlanır, uçlara yaklaşınca yumuşakça yavaşlayıp oturur.
 *  Hız yalnız konuma bağlıdır (durum tutmaz) → belirlenimci; ağır olan iner, eşitlikte yerinde kalır. */
/** Terazide sayılan ağırlık: taş 2, sandık 1, testi boşken 0,5 doluyken 2 */
export const kutuAgirlik = (k: KutuDurum) => (k.su !== undefined ? 0.5 + 1.5 * k.su : k.agir ? 2 : 1);
/** Ağır sayılır mı (yavaş itilir, batar) */
const agirMi = (k: KutuDurum | undefined) => !!k && (k.agir || (k.su ?? 0) >= 1);
const TERAZI_HIZ = 2.1;
const TERAZI_UC = 0.3;
function terazileriYurut(h: Hazir, d: Dunya, etkin: Set<string>) {
  (h.bolum.teraziler || []).forEach((t, i) => {
    const [a, b] = tablalar(h, d, i);
    const agirlik = (z: Kutu) => [d.ates, d.su].filter((k) => !k.olu && ustunde(karKutu(k), z)).length
      + d.kutular.reduce((n, k) => n + (ustunde(kutuKutu(k), z) ? kutuAgirlik(k) : 0), 0);
    const yon = Math.sign(agirlik(a) - agirlik(b));
    if (!yon) return;
    const u = d.terazi[i], egri = 1 - u * u; // 1 ortada, 0 uçlarda
    const hiz = TERAZI_HIZ * (TERAZI_UC + (1 - TERAZI_UC) * egri * (2 - egri));
    const o = Math.max(-1, Math.min(1, u + (yon * hiz * ADIM) / t.genlik));
    const dy = (o - d.terazi[i]) * t.genlik;
    if (!dy) return;
    const u0 = d.terazi[i];
    d.terazi[i] = o;
    // iki tabla birlikte kayar; biri sıkıştırırsa ikisi de bu adım durur
    if (!tasiyiciYurut(h, d, [{ once: a, mx: 0, my: dy }, { once: b, mx: 0, my: -dy }], etkin)) d.terazi[i] = u0;
  });
}

function karakterYurut(h: Hazir, d: Dunya, k: Karakter, giris: number, etkin: Set<string>) {
  if (k.olu) return;
  const yon = (giris & SAG ? 1 : 0) - (giris & SOL ? 1 : 0);
  if (yon) k.yon = yon as 1 | -1;
  const yeniBasis = !!(giris & YUKARI) && !k.yb;
  k.yb = !!(giris & YUKARI);
  // Merdiven: üstündeyken yukarı/aşağı tutan tırmanır; tepedeyken aşağı tutan iner
  const merd = merdivende(h, k), tepede = merdivenAltta(h, k);
  if (!merd && !(tepede && giris & ASAGI)) k.tirman = false;
  else if ((merd && giris & YUKARI) || ((merd || tepede) && giris & ASAGI)) k.tirman = true;
  if (k.tirman) {
    k.vx = yon * HIZ * 0.6;
    k.vy = giris & YUKARI ? -TIRMAN_HIZ : giris & ASAGI ? TIRMAN_HIZ : 0;
    k.yerde = 0;
  } else {
    k.vx = yon * HIZ;
    if (giris & YUKARI && k.yerde > 0 && k.vy >= 0) { k.vy = -ZIPLA; k.yerde = 0; k.zipliyor = true; }
    else if (yeniBasis && h.tec.ayakkabi && k.yerde <= 0) { // Yaylı Ayakkabı: havada yeni basışla bölüm başına bir ikinci zıplama
      const kim: Kim = k === d.ates ? 'ates' : 'su', cz = (d.ciftZipla ||= {});
      if (!cz[kim]) { cz[kim] = true; k.vy = -ZIPLA * CIFT_ZIPLA; k.zipliyor = true; }
    }
    // Değişken zıplama: yukarı erken bırakılırsa yükseliş kısalır (tam basılı tutunca en yüksek zıplama aynı — bölümler bozulmaz)
    if (k.zipliyor && k.vy < 0 && !(giris & YUKARI)) { k.vy *= ZIPLA_KES; k.zipliyor = false; }
    if (k.vy >= 0) k.zipliyor = false;
    // Tüy Hafifliği: inişte yerçekimi ve en büyük düşüş hızı azalır (çıkış aynı: bölüm tasarımı bozulmaz)
    const tuy = d.tuyHafif && k.vy > 0;
    k.vy = Math.min(tuy ? TUY_SINIR : DUSME_SINIR, k.vy + YERCEKIMI * (tuy ? TUY_G : 1) * ADIM);
  }
  for (const f of h.fanlar) {
    const ox = k.x + KAR_G / 2;
    if (ox > f.x + 0.05 && ox < f.x + 0.95 && k.y + KAR_Y > f.y0 && k.y < f.y + 1) { k.vy = Math.max(RUZGAR_SINIR, k.vy - RUZGAR_IT * ADIM); k.yerde = 0; }
  }

  const r = karKutu(k);
  // bir katının içinde kaldıysa (kapanan çubuk, gerilen halat, doğan tahta, eski kayıt…) en yakın boş yere çık
  if (ayristir(h, d, r, etkin, -1, true)) { k.x = r.x; k.y = r.y; }
  const dx = k.vx * ADIM;
  if (dx) {
    const x0 = r.x;
    tasi(h, d, r, dx, 0, etkin, -1, true, true);
    // Basamak (yerde 0,6) ya da kenar yardımı (havada 0,3): biraz yukarı kalkıp yeniden dene — köşeye takılıp kaymasın
    const basamakla = (ddx: number) => {
      const dene = { ...r, x: x0 };
      const yuk = tasi(h, d, dene, 0, -(k.yerde > 0 ? BASAMAK : KENAR), etkin, -1, true, true);
      tasi(h, d, dene, ddx, 0, etkin, -1, true, true);
      if (Math.abs(dene.x - r.x) > E && dene.x !== x0) { tasi(h, d, dene, 0, -yuk, etkin, -1, true, true); r.x = dene.x; r.y = dene.y; }
    };
    if (Math.abs(r.x - x0 - dx) > E) {
      // Önündeki kutuyu it (yalnız yerdeyken ve kutu tam önündeyse)
      const on: Kutu = { x: dx > 0 ? r.x + r.w : r.x - 0.02, y: r.y + 0.05, w: 0.02, h: r.h - 0.1 };
      const ki = d.kutular.findIndex((b) => kesisir(kutuKutu(b), { ...on, x: dx > 0 ? on.x : on.x }));
      if (ki >= 0 && k.yerde > 0) {
        const kr = kutuKutu(d.kutular[ki]);
        const yavas = agirMi(d.kutular[ki]) ? (d.eldiven ? ELDIVEN_IT : 0.35) : 0.7;
        tasi(h, d, kr, (x0 + dx - r.x) * yavas, 0, etkin, ki, true);
        d.kutular[ki].x = kr.x;
        r.x = x0; tasi(h, d, r, dx * yavas, 0, etkin, -1, true, true);
        // kutuyu iterken alçak bir basamağa (düğme/kol gövdesi) dayandıysa üstüne çıkar
        if (Math.abs(r.x - x0 - dx * yavas) > E) basamakla(dx * yavas);
      } else basamakla(dx);
    }
  }
  const oncekiVy = k.vy;
  const altOnce = r.y + r.h;
  let gidilen = tasi(h, d, r, 0, k.vy * ADIM, etkin, -1, true, true);
  // Merdiven tepesi üstten basılabilir zemin (tırmanmıyorken)
  if (!k.tirman && oncekiVy >= 0 && !(giris & ASAGI)) {
    const ci = Math.floor(r.x + r.w / 2);
    for (let j = Math.floor(altOnce + E); j <= Math.floor(r.y + r.h - E); j++) {
      if (merdivenTepe(h, ci, j) && altOnce <= j + E && r.y + r.h > j) { r.y = j - r.h; gidilen = r.y - (altOnce - r.h); break; }
    }
  }
  if (oncekiVy < 0 && Math.abs(gidilen - k.vy * ADIM) > E) {
    // Tavan köşesi: başın ucu sürttüyse yana kaydırıp zıplamayı sürdür
    for (const kay of [TAVAN_KAYMA, -TAVAN_KAYMA]) {
      const dene = { ...r, y: r.y - gidilen };
      const gx = tasi(h, d, dene, kay, 0, etkin, -1, true, true);
      if (Math.abs(dene.x - r.x - gx) > E) continue;
      const gy = tasi(h, d, dene, 0, k.vy * ADIM, etkin, -1, true, true);
      if (Math.abs(gy - k.vy * ADIM) < E) { r.x = dene.x; r.y = dene.y; gidilen = gy; break; }
    }
  }
  if (Math.abs(gidilen - k.vy * ADIM) > E) {
    if (oncekiVy > 0) k.yerde = KOYOTE;
    k.vy = 0;
  } else if (k.tirman) k.yerde = 0;
  else if (k.yerde > 0) k.yerde--;
  if (k.tirman && k.vy === 0 && oncekiVy > 0) k.tirman = false; // merdivenin dibine indi
  k.x = r.x; k.y = r.y;
  // Yay: inerken ayak yay yüzeyine değerse fırlat
  for (const y of h.yaylar) {
    const ox = k.x + KAR_G / 2, alt = k.y + KAR_Y;
    if (oncekiVy >= 0 && ox > y.x + 0.05 && ox < y.x + 0.95 && alt > y.y + 0.55 && alt <= y.y + 1.001) { k.vy = -YAY; k.yerde = 0; }
  }
  // Işınlayıcı: çiftin öbürüne geç (bekleme dolunca yeniden çalışır)
  const portalAlan = (p: { x: number; y: number }) => ({ x: p.x + 0.3, y: p.y + 0.2, w: 0.4, h: 0.7 });
  if (k.isin) { if (!h.portallar.some((p) => kesisir(karKutu(k), portalAlan(p)))) k.isin--; } // varış ışınlayıcısından inene dek bekler
  else {
    h.portallar.forEach((p) => {
      if (k.isin || !kesisir(karKutu(k), portalAlan(p))) return;
      const q = h.portallar.find((o) => o !== p && o.g === p.g);
      if (!q) return;
      k.x = q.x + (1 - KAR_G) / 2; k.y = q.y + 1 - KAR_Y; k.isin = 20;
    });
  }
}

/**
 * İp: Kor ile Damla arası IP_UZUN'u aşınca ip gerilir. Yerde (ya da merdivende) duran çapadır, havadaki ona doğru çekilir:
 * biri düşerse öbürü onu tutar, ip boyunca sallanır. İkisi de yerde ya da havadaysa ikisi yarı yarıya çekilir.
 * Çekiş katılardan geçmez (tasi); dışa doğru hız sönür.
 */
function ipYurut(h: Hazir, d: Dunya, etkin: Set<string>) {
  const a = d.ates, b = d.su;
  if (a.olu || b.olu) return;
  const ax = a.x + KAR_G / 2, ay = a.y + KAR_Y / 2, bx = b.x + KAR_G / 2, by = b.y + KAR_Y / 2;
  const u = Math.hypot(bx - ax, by - ay);
  if (u <= IP_UZUN) return;
  const nx = (bx - ax) / u, ny = (by - ay) / u, fazla = u - IP_UZUN;
  const sabit = (k: Karakter) => k.yerde > 0 || !!k.tirman;
  const sa = sabit(a), sb = sabit(b);
  const pa = sa === sb ? 0.5 : sa ? 0 : 1; // a'nın çekilme payı
  const cek = (k: Karakter, pay: number, yx: number, yy: number) => {
    if (!pay) return;
    const r = karKutu(k);
    const gx = tasi(h, d, r, yx * fazla * pay, 0, etkin, -1, true, true);
    // duvar yatay çekişi kestiyse kalan pay yukarı aktarılır: asılı karakter duvar boyunca tırmanır, ip uzamaz
    const kalan = Math.abs(yx * fazla * pay - gx);
    tasi(h, d, r, 0, yy * fazla * pay - (kalan > E && yy < 0.7 && k.yerde <= 0 && !k.tirman ? kalan : 0), etkin, -1, true, true);
    k.x = r.x; k.y = r.y;
    const dis = -(k.vx * yx + k.vy * yy); // ipten uzaklaşan hız sönür (yukarı zıplama ipe doğruysa korunur)
    if (dis > 0) { k.vx += dis * yx; k.vy += dis * yy; }
  };
  cek(a, pa, nx, ny);
  cek(b, 1 - pa, -nx, -ny);
}

const mKey = (i: number, j: number) => `${i},${j}`;
/** Karakterin gövdesi (orta sütunu) bir merdiven karesiyle örtüşüyor mu */
export function merdivende(h: Hazir, k: Karakter): boolean {
  if (!h.merdiven.size) return false;
  const ci = Math.floor(k.x + KAR_G / 2);
  for (let j = Math.floor(k.y); j <= Math.floor(k.y + KAR_Y - E); j++) if (h.merdiven.has(mKey(ci, j))) return true;
  return false;
}
/** Ayağının hemen altında merdiven var mı (tepede duruyor) */
const merdivenAltta = (h: Hazir, k: Karakter) => h.merdiven.size > 0 && h.merdiven.has(mKey(Math.floor(k.x + KAR_G / 2), Math.floor(k.y + KAR_Y + 0.05)));
/** (i, j) merdivenin en üst karesi mi */
export const merdivenTepe = (h: Hazir, i: number, j: number) => h.merdiven.has(mKey(i, j)) && !h.merdiven.has(mKey(i, j - 1));

/** Atış: bekleme dolduysa karakterin baktığı yöne top çıkar */
function atisYap(d: Dunya, kim: Kim, giris: number) {
  const k = d[kim];
  if (k.atis) k.atis--;
  if (k.olu || !(giris & AT) || k.atis) return;
  k.atis = ATIS_ARA;
  d.toplar.push({ x: k.x + KAR_G / 2 + k.yon * 0.4, y: k.y + KAR_Y * 0.45, vx: k.yon * TOP_HIZ, kim, om: TOP_OMUR });
}

/** Topları yürütür; çarptığı şeye etkisini uygular */
function toplariYurut(h: Hazir, d: Dunya, etkin: Set<string>) {
  const kalan: Top[] = [];
  for (const t of d.toplar) {
    t.x += t.vx * ADIM; t.om--;
    const r: Kutu = { x: t.x - TOP_R, y: t.y - TOP_R, w: TOP_R * 2, h: TOP_R * 2 };
    let bitti = t.om <= 0 || t.x < -1 || t.x > h.g + 1;
    // sarmaşık
    if (!bitti) (h.bolum.sarmasiklar || []).forEach((s, n) => {
      if (bitti || d.yanik[n] >= 1 || !kesisir(r, s)) return;
      bitti = true;
      if (t.kim === 'ates' && !d.yanik[n]) d.yanik[n] = YANMA_HIZ;
    });
    // böcek
    if (!bitti) d.bocek.forEach((b, n) => {
      if (bitti || b.olu || !kesisir(r, { x: b.x, y: bocekY(h, n), w: BOCEK_G, h: BOCEK_Y })) return;
      bitti = true;
      if (t.kim === 'ates') b.olu = true; else b.yavas = YAVAS_SURE;
    });
    // canavar: zayıflığına uyan top can götürür (bölünen ikiye ayrılır)
    if (!bitti) for (let i = 0; i < d.canavar.length; i++) {
      const c = d.canavar[i];
      if (c.dost || !kesisir(r, canavarKutu(c))) continue;
      bitti = true;
      d.canavar.splice(i, 1, ...vur(c, t.kim, tohumRng(d.t + i)).map((y) => ({ ...y, n: c.n })));
      break;
    }
    // kutu / testi
    if (!bitti) for (const b of d.kutular) {
      if (!kesisir(r, kutuKutu(b))) continue;
      bitti = true;
      if (t.kim === 'su' && b.su !== undefined) b.su = b.su + 1 / 3 > 0.99 ? 1 : b.su + 1 / 3; // üç topta dolar
      break;
    }
    // ters sıvı topu söndürür: ateş topu suda, su topu lavda biter
    if (!bitti) {
      const c = h.hucre[Math.floor(t.y)]?.[Math.floor(t.x)];
      if ((c === 'W' && t.kim === 'ates') || (c === 'L' && t.kim === 'su')) bitti = true;
    }
    if (!bitti && katilar(h, d, r, etkin, -1, false).length) bitti = true;
    if (!bitti) kalan.push(t);
  }
  d.toplar = kalan;
  d.yanik.forEach((v, n) => { if (v > 0 && v < 1) d.yanik[n] = Math.min(1, v + YANMA_HIZ); });
}

function kutuYurut(h: Hazir, d: Dunya, i: number, etkin: Set<string>) {
  const b = d.kutular[i];
  b.vy = Math.min(DUSME_SINIR, b.vy + YERCEKIMI * ADIM);
  const r = kutuKutu(b);
  ayristir(h, d, r, etkin, i, false);
  const bas = { ...r };
  let g = tasi(h, d, r, 0, b.vy * ADIM, etkin, i, true);
  // düşen kutu karakterin başına oturur (içinden geçip onu gömmez)
  if (g > 0) for (const k of [d.ates, d.su]) {
    const kr = karKutu(k);
    if (!k.olu && kesisir(r, kr) && !kesisir(bas, kr) && bas.y + bas.h <= kr.y + 1e-6) { r.y = Math.max(bas.y, kr.y - r.h); g = r.y - bas.y; }
  }
  if (Math.abs(g - b.vy * ADIM) > E) b.vy = 0;
  b.x = r.x; b.y = r.y;
}

/** Karakterin altındaki sıvıyla temas: ölüm nedeni ya da null */
export function siviTemas(h: Hazir, kim: Kim, k: Karakter, d?: Dunya): Neden | null {
  const alt = k.y + KAR_Y;
  const j = Math.floor(alt - SIVI_DERIN + 0.02);
  if (j < 0 || j >= h.y || Math.abs(alt - (j + SIVI_DERIN)) > 0.06) return null;
  for (let i = Math.floor(k.x); i <= Math.floor(k.x + KAR_G - E); i++) {
    const c = h.hucre[j]?.[i];
    if (!c || c === '#' || c === ' ') continue;
    if (d && sonduMu(h, d, i, j)) continue;
    const ortak = Math.min(k.x + KAR_G, i + 1) - Math.max(k.x, i);
    if (ortak < 0.2) continue;
    if (c === 'Z') return 'zehir';
    if (c === 'L' && kim === 'su') return 'lav';
    if (c === 'W' && kim === 'ates') return 'su';
  }
  return null;
}

/** Canavarın çarpışma kutusu */
export const canavarKutu = (c: CanavarDurum): Kutu => { const [w, hh] = canavarBoy(c); return { x: c.x, y: c.y, w, h: hh }; };
/** Belirlenimci küçük rastgele kaynak (Math.random yok: aynı girdi aynı sonuç) */
function tohumRng(t: number) { let s = (Math.floor(t) * 2654435761) % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
/** Canavarlar: katı kareler duvar sayılır (sıvı havuzu uçurumdur); hedef en yakın canlı karakter. Zayıf olduğu sıvıya düşen yok olur. */
function canavarlarYurut(h: Hazir, d: Dunya) {
  if (!d.canavar.length) return;
  // katı: duvar ve yarıdan çok kapalı geçit (açılan kapak üstündeki canavar düşer)
  const kapali = h.bolum.gecitler.filter((g, i) => (d.gecit[i] ?? 0) < 0.5);
  const kati = (i: number, j: number) => i < 0 || j < 0 || i >= h.g || j >= h.y || h.hucre[j][i] === '#' || kapali.some((g) => i >= g.x && i < g.x + g.w && j >= g.y && j < g.y + g.h);
  const r = tohumRng(d.t);
  // Gölge Pelerini: bir canavar ilk kez 3 kare yaklaşınca 5 sn görünmez olunur (canavarlar hedef alamaz, değemez)
  if (d.etki?.pelerin && d.pelerinKare === undefined && d.canavar.some((c) => !c.dost && [d.ates, d.su].some((k) => !k.olu && Math.hypot(k.x - c.x, k.y - c.y) < 3))) {
    d.pelerinKare = PELERIN_KARE; (d.tuket ||= []).push('golgePelerini');
  }
  const sag = [d.ates, d.su].filter((k) => !k.olu && !(d.pelerinKare && d.pelerinKare > 0));
  d.canavar = d.canavar.flatMap((c0) => {
    const [w, hh] = canavarBoy(c0), cx = c0.x + w / 2, cy = c0.y + hh / 2;
    const yakin = sag.map((k) => ({ k, m: Math.hypot(k.x + KAR_G / 2 - cx, k.y + KAR_Y / 2 - cy) })).sort((a, b) => a.m - b.m)[0];
    const hedef = yakin ? { x: yakin.k.x + KAR_G / 2, y: yakin.k.y + KAR_Y / 2, vx: yakin.k.vx } : undefined;
    // ses: yakındaki karakter hareket ediyorsa (yarasalar uyanır)
    const ses = yakin && (Math.abs(yakin.k.vx) > 1 || yakin.k.vy < -1) ? hedef : undefined;
    const c = { ...canavarAdim(c0, { kati, hedef, ses }, ADIM, r), n: c0.n };
    const [w2, h2] = canavarBoy(c);
    const sivi = h.hucre[Math.floor(c.y + h2 - 0.05)]?.[Math.floor(c.x + w2 / 2)];
    const zayif = CANAVARLAR[c.id].zayif;
    if (!c.dost && ((sivi === 'W' && (zayif === 'su' || zayif === 'ikisi')) || (sivi === 'L' && (zayif === 'ates' || zayif === 'ikisi')) || sivi === 'Z')) return [];
    return c.y > h.y + 2 ? [] : [c];
  });
}

/** Böcek zemini: başlangıç satırının altı */
export const bocekY = (h: Hazir, n: number) => (h.bolum.bocekler || [])[n].y + 1 - BOCEK_Y;
/** Böcekler aralığında gidip gelir; duvara ya da kenara gelince döner */
function boceklerYurut(h: Hazir, d: Dunya) {
  (h.bolum.bocekler || []).forEach((t, n) => {
    const b = d.bocek[n];
    if (b.olu) return;
    if (b.yavas) b.yavas--;
    b.x += b.yon * (b.yavas ? 0.5 : 1.4) * ADIM;
    if (b.x < t.min) { b.x = t.min; b.yon = 1; }
    if (b.x + BOCEK_G > t.max) { b.x = t.max - BOCEK_G; b.yon = -1; }
  });
}

const GECIT_HIZ = 1 / 40;
/** Geçitler hedefe doğru zamanla açılır/kapanır; inen parmaklık altındaki gövdeye değerse orada bekler */
function gecitleriYurut(h: Hazir, d: Dunya, etkin: Set<string>) {
  const govdeler = [karKutu(d.ates), karKutu(d.su), ...d.kutular.map(kutuKutu)];
  h.bolum.gecitler.forEach((g, i) => {
    const hedef = etkin.has(g.id) !== !!g.ters ? 1 : 0, o = d.gecit[i] ?? 0;
    if (hedef > o) d.gecit[i] = Math.min(1, o + GECIT_HIZ);
    else if (hedef < o) {
      const yeni = Math.max(0, o - GECIT_HIZ);
      const r = { x: g.x, y: g.y, w: g.w, h: g.h * (1 - yeni) };
      if (!govdeler.some((b) => kesisir(b, r))) d.gecit[i] = yeni;
    }
  });
}

/** Tek adım: girdiler (her karakter için bit) uygulanır. `yerel` verilirse ölüm/elmas yalnız o karakterler için denetlenir. */
export function adim(h: Hazir, d: Dunya, giris: Record<Kim, number>, yerel: Kim[] = ['ates', 'su']) {
  if (d.olum) return;
  let etkin = etkinler(h, d);
  gecitleriYurut(h, d, etkin);
  (h.bolum.borular || []).forEach((b, n) => { if (etkin.has(b.hedef)) d.sondu[n] = true; });
  d.cubuk.forEach((o, n) => { if (o > 0 && o < 1) d.cubuk[n] = Math.min(1, o + 1 / 36); });
  boceklerYurut(h, d);
  canavarlarYurut(h, d);
  platformlariYurut(h, d, etkin);
  terazileriYurut(h, d, etkin);
  for (let i = 0; i < d.kutular.length; i++) kutuYurut(h, d, i, etkin);
  karakterYurut(h, d, d.ates, giris.ates, etkin);
  karakterYurut(h, d, d.su, giris.su, etkin);
  atisYap(d, 'ates', giris.ates); atisYap(d, 'su', giris.su);
  toplariYurut(h, d, etkin);
  if (h.bolum.ayri) ipYurut(h, d, etkin);
  // Bağ: ayrı düşme bölümünde ikisi uzaktaysa azalır, yakınsa hızla dolar; biterse ikisi de düşer
  if (AYRI_BAG_ACIK && h.bolum.ayri && !d.olum) {
    const u = Math.hypot(d.ates.x - d.su.x, d.ates.y - d.su.y);
    if (u <= BAG_YAKIN) d.bag = Math.min(1, d.bag + BAG_DOLUM * ADIM);
    else d.bag = Math.max(0, d.bag - (ADIM / h.bolum.ayri.sure) * (d.bagYavas ? 0.5 : 1));
    if (d.bag <= 0 && yerel.length) { d.ates.olu = true; d.su.olu = true; d.olum = { kim: yerel[0], neden: 'bag' }; }
  }
  // Kollar: üstünden geçen karakterin yönüne yatar
  h.bolum.kollar.forEach((kol, i) => {
    const alan = { x: kol.x + 0.2, y: kol.y, w: 0.6, h: 1 };
    for (const k of [d.ates, d.su]) if (kesisir(karKutu(k), alan) && Math.abs(k.vx) > 0.5) d.kollar[i] = k.vx > 0;
  });
  // Çubuk: devrileceği yöne doğru iten karakter devirir
  (h.bolum.cubuklar || []).forEach((c, n) => {
    if (d.cubuk[n] > 0) return;
    const g = cubukKutu(h, d, n)!;
    for (const k of [d.ates, d.su]) {
      const yan = c.yon > 0 ? { x: g.x - 0.06, y: g.y, w: 0.08, h: g.h } : { x: g.x + g.w - 0.02, y: g.y, w: 0.08, h: g.h };
      if (!k.olu && kesisir(karKutu(k), yan) && Math.sign(k.vx) === c.yon) d.cubuk[n] = 1 / 36;
    }
  });
  // Halat: vidaya dokunan halatı öbür vidaya bağlar
  (h.bolum.halatlar || []).forEach((t, n) => {
    if (d.halat[n]) return;
    if ([d.ates, d.su].some((k) => !k.olu && [t.a, t.b].some((v) => kesisir(karKutu(k), { x: v.x + 0.1, y: v.y, w: 0.8, h: 1 })))) d.halat[n] = true;
  });
  (h.bolum.anahtarlar || []).forEach((a, i) => {
    if (d.anahtar[i]) return;
    if ([d.ates, d.su].some((k) => !k.olu && kesisir(karKutu(k), { x: a.x + 0.2, y: a.y + 0.2, w: 0.6, h: 0.6 }))) d.anahtar[i] = true;
  });
  etkin = etkinler(h, d);
  for (const kim of ['ates', 'su'] as Kim[]) {
    const k = d[kim];
    k.kapida = kapidaMi(h, kim, k);
    if (!yerel.includes(kim)) continue;
    h.elmaslar.forEach((e, i) => {
      if (d.elmas[i] || e.renk !== kim) return;
      if (kesisir(karKutu(k), { x: e.x + 0.25, y: e.y + 0.25, w: 0.5, h: 0.5 })) d.elmas[i] = true;
      // Mıknatıslı Kemer: yakındaki elmas çekilir
      else if (h.tec.miknatis && !k.olu && Math.hypot(k.x + KAR_G / 2 - e.x - 0.5, k.y + KAR_Y / 2 - e.y - 0.5) <= MIKNATIS) d.elmas[i] = true;
    });
    const yo = h.bolum.yonca;
    if (yo && !d.yonca && !k.olu && kesisir(karKutu(k), { x: yo.x + 0.2, y: yo.y + 0.2, w: 0.6, h: 0.6 })) d.yonca = true;
    let n = siviTemas(h, kim, k, d);
    // Dönüşüm Taşı: yasak sıvıya ilk değişte 10 sn dayanıklılık başlar (zehir hariç)
    if ((n === 'lav' || n === 'su') && d.etki?.donusum) {
      const dk = (d.donusumKare ||= {});
      if (dk[kim] === undefined) { dk[kim] = DONUSUM_KARE; (d.tuket ||= []).push('donusum'); }
      if (dk[kim]! > 0) n = null;
    }
    // Buz Kalkanı (Kor/su) ve Yağmurluk (Damla/lav): bölümde ilk değişte kısa koruma
    if ((n === 'su' && kim === 'ates' && h.tec.buzKalkani) || (n === 'lav' && kim === 'su' && h.tec.yagmurluk)) {
      const kk = (d.korumaKare ||= {});
      if (kk[kim] === undefined) kk[kim] = KORUMA_KARE;
      if (kk[kim]! > 0) n = null;
    }
    if (n && eklentiKorur(h, d, kim, n)) n = null; // eklenti koruması (ör. hava kabarcığı)
    if (n && !d.olum) { k.olu = true; d.olum = { kim, neden: n }; }
    for (const [i, p] of h.bolum.platformlar.entries()) {
      if (!p.diken || d.olum) continue;
      const q = d.platformlar[i];
      if (kesisir(karKutu(k), { x: q.x + 0.05, y: q.y + p.h - 0.02, w: p.w - 0.1, h: 0.25 })) { k.olu = true; d.olum = { kim, neden: 'diken' }; }
    }
    for (const dk of h.dikenler) if (!d.olum && kesisir(karKutu(k), { x: dk.x + 0.1, y: dk.y + 0.65, w: 0.8, h: 0.35 })) { k.olu = true; d.olum = { kim, neden: 'diken' }; }
    for (const b of d.bocek) {
      if (b.olu || d.olum) continue;
      const by = bocekY(h, d.bocek.indexOf(b));
      const kutu = { x: b.x, y: by, w: BOCEK_G, h: BOCEK_Y };
      if (!kesisir(karKutu(k), kutu)) continue;
      if (k.vy > 0 && k.y + KAR_Y < by + 0.25) { b.olu = true; k.vy = -ZIPLA * 0.6; } // üstüne zıplayan ezer
      else { k.olu = true; d.olum = { kim, neden: 'bocek' }; }
    }
    // canavar: üstüne düşen vurur ve seker; yandan değen yakalanır (dost olan zarar vermez)
    for (let i = 0; i < d.canavar.length && !d.olum && !k.olu; i++) {
      const c = d.canavar[i], ck = canavarKutu(c);
      if (c.dost || !kesisir(karKutu(k), ck)) continue;
      if (k.vy > 0 && k.y + KAR_Y < ck.y + Math.min(0.35, ck.h * 0.5)) {
        k.vy = -ZIPLA * 0.6;
        d.canavar.splice(i, 1, ...vur(c, kim, tohumRng(d.t + i)).map((y) => ({ ...y, n: c.n })));
        // vuruş işlemediyse (zayıf değil) yine de seker; ezilmeyen canavar dokunulmaz kalır
      } else if (d.pelerinKare && d.pelerinKare > 0) { /* görünmez: geçer */ }
      else if (c.vurus > 0.5 && d.etki?.arinma && !d.arinmaBitti) { // Arınma İksiri: yakalayan canavar dost olur
        d.arinmaBitti = true; d.canavar[i] = { ...c, dost: true }; (d.tuket ||= []).push('arinma');
      } else if (c.vurus > 0.5) { k.olu = true; d.olum = { kim, neden: 'canavar' }; }
    }
    if (k.y > h.y + 1 && !d.olum) { k.olu = true; d.olum = { kim, neden: 'zehir' }; }
  }
  // tek kullanımlık etki sayaçları
  if (d.donusumKare) for (const k of ['ates', 'su'] as Kim[]) if (d.donusumKare[k]! > 0) d.donusumKare[k]!--;
  if (d.pelerinKare && d.pelerinKare > 0) d.pelerinKare--;
  if (d.korumaKare) for (const k of ['ates', 'su'] as Kim[]) if (d.korumaKare[k]! > 0) d.korumaKare[k]!--;
  if (!d.olum) eklentiYurut(h, d, giris, yerel);
  d.t++;
}

export function kapidaMi(h: Hazir, kim: Kim, k: Karakter): boolean {
  const p = h.kapilar[kim];
  const ox = k.x + KAR_G / 2;
  return ox > p.x + 0.1 && ox < p.x + 0.9 && k.y + KAR_Y > p.y + 0.5 && k.y < p.y + 1;
}

export const ikisiKapida = (d: Dunya) => d.ates.kapida && d.su.kapida && !d.olum;
