/**
 * Kelime Zinciri sözlüğü: sık kullanılan Türkçe kelimeler (özellikle az kelimeyle başlayan harfler için) +
 * projedeki öbür kelime listeleri (Tabu, Çiz Bil, Yabancı, İsim Şehir). Sözlükteki kelime hemen kabul edilir;
 * sözlükte olmayan kelime masadaki öbür oyuncuların oyuna sunulur.
 */
import { CIZ_KELIMELER } from './cizKelime';
import { ILLER, ULKELER } from './isimListeler';
import { TABU_KARTLAR } from './tabuKelime';
import { YABANCI_PAKETLER } from './yabanciKelime';

const EK = `
acı acil aç açık ada adak adam adım adres affet ağaç ağıl ağız ağrı ahır ahize ahşap ahtapot akıl akım akın akrep akşam aktör alan alay alet alev alın alıştırma alkış altın ambar amca anahtar ana anı anıt ani anne anlam arı arka arkadaş armut arşiv asker aslan aşk aşçı at ateş avcı avlu ayak ayna aynı ayı ayran azık
bacak badem bahar bahçe bakır bakkal balık balkon bal bal bando banka bardak barınak baş başak bayrak bebek bekçi belge benzin beyin bilet bilgi bina biber birlik bisiklet bitki boğa boya boyun böcek börek bulut burun buz büyü
cadde cami can canavar cebir cennet cep cetvel ceviz cevap ceza cilt cimri cins ciğer cuma cumhuriyet cüce cüzdan cımbız
çadır çakıl çakmak çam çamur çanta çarşı çatal çatı çay çekiç çene çerez çiçek çiftçi çile çilek çini çivi çizgi çocuk çorba çorap çöl çöp çukur çuval
dağ dal dalga damla dans dede defne defter değirmen deniz dere ders devlet dizi doğa doktor dolap domates dost duvar düdük dükkan dünya düğme düğün
ebe ecza ekim ekmek eldiven elma emek emir enerji erik erkek eşek eşya etek ev evlat eylem ezgi
fare fasulye fener fidan fikir film fincan fırça fırın fırtına fil fiyat fotoğraf futbol
gazete gece gelin gemi genç gerdan gezi gök göl gölge gömlek göz güneş güvercin güz
hafta hala hamam hamur hane harita hasta hava havlu hayal hayvan hediye hırka hız hikaye horoz hurma huzur
ılgın ılık ırk ırmak ısı ısırgan ışık ızgara ıslak ıssız ıhlamur ıspanak ıstakoz ıtır ıvır ızbandut
iğne ilaç ilçe ilk ilkbahar imza incir inek insan ip ipek iplik irmik iskele işçi iz izci izin
jaguar jale jambon jandarma jant jeton jilet jimnastik jip jöle judo jüri jet jeneratör jeoloji
kabak kadın kafes kağıt kalem kale kalp kapı kar karınca kartal kaşık kavun kaya kazak kedi kelebek kemik kepçe kiraz kitap koyun kova köprü köy kule kum kurt kuş kutu
lahana lale lamba lastik leylek limon lira liman lise lokanta lokum lüks lüle lavaş levrek leğen
makas mantar manav masa matematik maymun mektup melek mendil merdiven meyve mısır mide mum mutfak müzik
nane nar nehir nesne nine ninni not nöbet numara nişan nokta nazar nem nefes nohut nüfus
ocak oda odun ok okul okyanus olta onur orak orman ordu otobüs oyun oyuncak ozan otel ot
öğretmen ödev ödül öğle ölçü önlük ördek örgü örümcek öykü özgür özlem öğrenci ömür
pamuk pancar papatya para park pasta patates pazar peynir pencere perde pide pilot pirinç portakal postacı
radyo raf rakam rapor reçel renk resim rehber rüya rüzgar ressam robot roman ruh ruj rota
saat sabah saç sahil sakal salata saray sarı sebze sepet sevgi sinema soğan sokak su sünger
şahin şair şal şapka şarkı şeftali şehir şeker şemsiye şimşek şişe şoför şelale şövalye şubat
tabak tahta takvim tarla taş tavuk tavşan tebeşir tekne telefon tencere terzi tilki top tren tuz
uçak uçurtma ufuk uğur ulus umut un usta uyku uzay uzman uydu uygarlık ucuz
ücret üniforma ünlü üzüm ütü ülke üye üstat ümit ürün üfürük
vagon vali vapur varlık vatan vazo vergi vida vişne vücut veda vadi vaha
yağmur yaka yaprak yara yastık yatak yayla yazar yelken yemek yeşil yıldız yol yorgan yumurta yüzük
zafer zaman zambak zarf zehir zeki zemin zeytin zil zincir zurna zürafa zümrüt zerdali
`;

const normal = (s: string) => s.toLocaleLowerCase('tr-TR').trim();
const temizMi = (w: string) => /^[a-zçğıöşüâîû]{2,}$/.test(w);

function topla(): Set<string> {
  const s = new Set<string>();
  const ekle = (x: string) => { const w = normal(x); if (temizMi(w)) s.add(w); };
  for (const w of EK.split(/\s+/)) if (w) ekle(w);
  for (const kart of TABU_KARTLAR) for (const w of kart) ekle(w);
  for (const w of CIZ_KELIMELER) ekle(w);
  for (const p of YABANCI_PAKETLER) for (const w of p.kelimeler) ekle(w);
  for (const w of [...ILLER, ...ULKELER]) ekle(w);
  return s;
}

let onbellek: Set<string> | null = null;
/** Temel liste (sık kelimeler): botlar bundan seçer */
export const SOZLUK = (): Set<string> => (onbellek ??= topla());

/**
 * Büyük sözlük (sozluk/derle.mjs çıktısı, ~1,4 milyon biçim): yalnız sunucu `sozlukKur(SOZLUK_VERI)` ile yükler.
 * Belleği az tutmak için tek uzun metin + satır başı dizini olarak durur; bakış ikili aramayladır.
 * İstemci bunu yüklemez (görünüm sunucudan gelir), bu yüzden istemcide yalnız temel liste vardır.
 */
/** Veri her 32 satırda bir tam kelime (dayanak) içerir: dayanaklarda ikili arama, sonra en çok 32 satır çözülür */
const BLOK = 32;
let veriMetin = '';
let dayanak: Int32Array | null = null;
let bekleyen: string | null = null;
/** Büyük sözlüğü tanıtır; dizin ilk bakışta kurulur (Edge'de soğuk başlangıcı uzatmasın). Veri açılmaz, bellekte sıkıştırılmış durur. */
export function sozlukKur(veri: string) { bekleyen = veri; }
function dizinKur(veri: string) {
  veriMetin = veri;
  const bas: number[] = [];
  let i = 0, n = 0;
  while (i < veri.length) { if (n % BLOK === 0) bas.push(i); const j = veri.indexOf('\n', i); i = j < 0 ? veri.length : j + 1; n++; }
  dayanak = Int32Array.from(bas);
}
const satirSonu = (i: number) => { const j = veriMetin.indexOf('\n', i); return j < 0 ? veriMetin.length : j; };
function buyuktedir(w: string): boolean {
  if (bekleyen) { dizinKur(bekleyen); bekleyen = null; }
  const d = dayanak;
  if (!d || !d.length) return false;
  const tam = (i: number) => veriMetin.slice(i + 1, satirSonu(i)).replace('~', '');
  let lo = 0, hi = d.length - 1, blok = -1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (tam(d[m]) <= w) { blok = m; lo = m + 1; } else hi = m - 1; }
  if (blok < 0) return false;
  let i = d[blok], onceki = '';
  for (let k = 0; k < BLOK && i < veriMetin.length; k++) {
    const son = satirSonu(i);
    const x = onceki.slice(0, veriMetin.charCodeAt(i) - 48) + veriMetin.slice(i + 1, son).replace('~', '');
    if (x === w) return true;
    if (x > w) return false;
    onceki = x; i = son + 1;
  }
  return false;
}

/** Oyuncuların oylamayla kabul ettiği ve sunucunun yeterince onaylanmış saydığı kelimeler (öğrenen sözlük) */
const ogrenilen = new Set<string>();
/** Oylamada kabul sayısı en az bu kadar ve reddin iki katından çoksa kelime öğrenilir */
export const OGREN_KABUL = 3;
export const ogrenilirMi = (kabul: number, red: number) => kabul >= OGREN_KABUL && kabul >= red * 2;
export function ogrenilenEkle(liste: Iterable<string>) { for (const w of liste) ogrenilen.add(normal(w)); }

/** Konu listeleri (public/sozluk-konu.json): konu → harf → kelimeler. Sunucu yükler; yoksa konu modu yalnız oylamayla işler. */
let konuHarf: Map<string, Map<string, string[]>> | null = null;
let konuSet: Map<string, Set<string>> | null = null;
export function konuKur(veri: Record<string, string[]>) {
  konuHarf = new Map(); konuSet = new Map();
  for (const [k, liste] of Object.entries(veri)) {
    const h = new Map<string, string[]>();
    for (const w of liste) { const l = h.get(w[0]) ?? []; l.push(w); h.set(w[0], l); }
    konuHarf.set(k, h); konuSet.set(k, new Set(liste));
  }
}
/** Kelime bu konuda mı (konu listesi ya da oyuncuların bu konu için onayladıkları) */
export function konuda(konu: string, kelime: string): boolean {
  const w = normal(kelime).replace(/â/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u');
  return !!konuSet?.get(konu)?.has(w) || ogrenilen.has(`${konu}:${w}`);
}
/** Konunun bir harfle (ya da harf yoksa herhangi) başlayan kelimeleri (bot ve harf serbestliği için) */
export function konuHarfleBaslayan(konu: string, h: string | null): string[] {
  const m = konuHarf?.get(konu);
  if (!m) return [];
  return h ? m.get(h) ?? [] : [...m.values()].flat();
}

/** Kelime herhangi bir sözlükte var mı (temel, büyük ya da öğrenilen) */
export function sozluktedir(kelime: string): boolean {
  const w = normal(kelime).replace(/â/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u');
  return SOZLUK().has(w) || SOZLUK().has(normal(kelime)) || ogrenilen.has(w) || buyuktedir(w);
}

/** Harf → o harfle başlayan sözlük kelimeleri (bot için) */
let harfOnbellek: Map<string, string[]> | null = null;
export function harfleBaslayan(h: string): string[] {
  if (!harfOnbellek) {
    harfOnbellek = new Map();
    for (const w of SOZLUK()) { const l = harfOnbellek.get(w[0]) ?? []; l.push(w); harfOnbellek.set(w[0], l); }
  }
  return harfOnbellek.get(h) ?? [];
}

/* ---- Kelime Bulmaca için: önek ve kök bakışı (ızgarada derinlemesine arama) ---- */
let onekTemel: Set<string> | null = null;
/**
 * Büyük sözlükte `w`'den büyük-eşit ilk kelime ve çekimli mi ('~'). Dayanaklarda ikili arama, sonra en çok bir blok çözülür.
 * Sözlük yüklü değilse null.
 */
function ilkBuyukEsit(w: string): { x: string; cekimli: boolean } | null {
  if (bekleyen) { dizinKur(bekleyen); bekleyen = null; }
  const d = dayanak;
  if (!d || !d.length) return null;
  const tam = (i: number) => veriMetin.slice(i + 1, satirSonu(i)).replace('~', '');
  let lo = 0, hi = d.length - 1, blok = 0;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (tam(d[m]) <= w) { blok = m; lo = m + 1; } else hi = m - 1; }
  let i = d[blok], onceki = '';
  for (let k = 0; k <= BLOK && i < veriMetin.length; k++) {
    const son = satirSonu(i);
    const ham = veriMetin.slice(i + 1, son);
    const x = onceki.slice(0, veriMetin.charCodeAt(i) - 48) + ham.replace('~', '');
    if (x >= w) return { x, cekimli: ham.endsWith('~') };
    onceki = x; i = son + 1;
  }
  return null;
}
/** Bu harflerle başlayan bir sözlük kelimesi var mı (temel liste ya da büyük sözlük) */
export function onekVar(p: string): boolean {
  if (!onekTemel) { onekTemel = new Set(); for (const w of SOZLUK()) for (let i = 1; i <= w.length; i++) onekTemel.add(w.slice(0, i)); }
  if (onekTemel.has(p)) return true;
  const r = ilkBuyukEsit(p);
  return !!r && r.x.startsWith(p);
}
/** Kelime yalın (çekimsiz) biçimde sözlükte mi: botlar yalnız bunları söyler */
export function kokSozlukte(w: string): boolean {
  if (SOZLUK().has(w)) return true;
  const r = ilkBuyukEsit(w);
  return !!r && r.x === w && !r.cekimli;
}
