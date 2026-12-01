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
export const SOZLUK = (): Set<string> => (onbellek ??= topla());

/** Harf → o harfle başlayan sözlük kelimeleri (bot için) */
let harfOnbellek: Map<string, string[]> | null = null;
export function harfleBaslayan(h: string): string[] {
  if (!harfOnbellek) {
    harfOnbellek = new Map();
    for (const w of SOZLUK()) { const l = harfOnbellek.get(w[0]) ?? []; l.push(w); harfOnbellek.set(w[0], l); }
  }
  return harfOnbellek.get(h) ?? [];
}
