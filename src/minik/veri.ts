/**
 * Minik Dâhiler resim verisi. Fotoğraflar public/minik/foto/<ad>.webp (Wikimedia Commons, açık lisans; kaynaklar.json).
 * Sorularda yalnız diski olan fotoğraflar kullanılır (FOTOLU): bir soruda fotoğraf ile emoji karışmaz.
 * Emoji yedeği yalnız veri tasarrufu ya da yükleme hatası içindir.
 */

import { FOTO_VAR } from './fotoListe';

export type FotoKat = 'hayvan' | 'meyve' | 'sebze' | 'tasit' | 'esya' | 'giysi' | 'yuva' | 'yiyecek' | 'dogal';
export interface FotoBilgi { e: string; ad: string; kat: FotoKat }

export const FOTO: Record<string, FotoBilgi> = {
  kedi: { e: '🐈', ad: 'kedi', kat: 'hayvan' }, kopek: { e: '🐕', ad: 'köpek', kat: 'hayvan' }, kus: { e: '🐦', ad: 'kuş', kat: 'hayvan' },
  ari: { e: '🐝', ad: 'arı', kat: 'hayvan' }, at: { e: '🐎', ad: 'at', kat: 'hayvan' }, inek: { e: '🐄', ad: 'inek', kat: 'hayvan' },
  koyun: { e: '🐑', ad: 'koyun', kat: 'hayvan' }, tavuk: { e: '🐔', ad: 'tavuk', kat: 'hayvan' }, balik: { e: '🐟', ad: 'balık', kat: 'hayvan' },
  kelebek: { e: '🦋', ad: 'kelebek', kat: 'hayvan' }, tavsan: { e: '🐇', ad: 'tavşan', kat: 'hayvan' }, aslan: { e: '🦁', ad: 'aslan', kat: 'hayvan' },
  fil: { e: '🐘', ad: 'fil', kat: 'hayvan' }, zurafa: { e: '🦒', ad: 'zürafa', kat: 'hayvan' }, ayi: { e: '🐻', ad: 'ayı', kat: 'hayvan' },
  kurbaga: { e: '🐸', ad: 'kurbağa', kat: 'hayvan' }, ordek: { e: '🦆', ad: 'ördek', kat: 'hayvan' }, penguen: { e: '🐧', ad: 'penguen', kat: 'hayvan' },
  maymun: { e: '🐒', ad: 'maymun', kat: 'hayvan' }, sincap: { e: '🐿️', ad: 'sincap', kat: 'hayvan' }, kaplumbaga: { e: '🐢', ad: 'kaplumbağa', kat: 'hayvan' },
  orumcek: { e: '🕷️', ad: 'örümcek', kat: 'hayvan' }, karinca: { e: '🐜', ad: 'karınca', kat: 'hayvan' }, baykus: { e: '🦉', ad: 'baykuş', kat: 'hayvan' },
  fare: { e: '🐭', ad: 'fare', kat: 'hayvan' }, yunus: { e: '🐬', ad: 'yunus', kat: 'hayvan' }, deve: { e: '🐫', ad: 'deve', kat: 'hayvan' },
  salyangoz: { e: '🐌', ad: 'salyangoz', kat: 'hayvan' }, tilki: { e: '🦊', ad: 'tilki', kat: 'hayvan' },
  elma: { e: '🍎', ad: 'elma', kat: 'meyve' }, armut: { e: '🍐', ad: 'armut', kat: 'meyve' }, muz: { e: '🍌', ad: 'muz', kat: 'meyve' },
  cilek: { e: '🍓', ad: 'çilek', kat: 'meyve' }, uzum: { e: '🍇', ad: 'üzüm', kat: 'meyve' }, karpuz: { e: '🍉', ad: 'karpuz', kat: 'meyve' },
  portakal: { e: '🍊', ad: 'portakal', kat: 'meyve' }, limon: { e: '🍋', ad: 'limon', kat: 'meyve' }, kiraz: { e: '🍒', ad: 'kiraz', kat: 'meyve' },
  ananas: { e: '🍍', ad: 'ananas', kat: 'meyve' }, kavun: { e: '🍈', ad: 'kavun', kat: 'meyve' }, seftali: { e: '🍑', ad: 'şeftali', kat: 'meyve' },
  havuc: { e: '🥕', ad: 'havuç', kat: 'sebze' }, domates: { e: '🍅', ad: 'domates', kat: 'sebze' }, salatalik: { e: '🥒', ad: 'salatalık', kat: 'sebze' },
  misir: { e: '🌽', ad: 'mısır', kat: 'sebze' }, patates: { e: '🥔', ad: 'patates', kat: 'sebze' }, biber: { e: '🫑', ad: 'biber', kat: 'sebze' },
  araba: { e: '🚗', ad: 'araba', kat: 'tasit' }, otobus: { e: '🚌', ad: 'otobüs', kat: 'tasit' }, tren: { e: '🚆', ad: 'tren', kat: 'tasit' },
  ucak: { e: '✈️', ad: 'uçak', kat: 'tasit' }, gemi: { e: '🚢', ad: 'gemi', kat: 'tasit' }, bisiklet: { e: '🚲', ad: 'bisiklet', kat: 'tasit' },
  motosiklet: { e: '🏍️', ad: 'motosiklet', kat: 'tasit' }, kamyon: { e: '🚚', ad: 'kamyon', kat: 'tasit' }, helikopter: { e: '🚁', ad: 'helikopter', kat: 'tasit' },
  traktor: { e: '🚜', ad: 'traktör', kat: 'tasit' }, tekne: { e: '⛵', ad: 'yelkenli', kat: 'tasit' },
  sandalye: { e: '🪑', ad: 'sandalye', kat: 'esya' }, masa: { e: '🟫', ad: 'masa', kat: 'esya' }, yatak: { e: '🛏️', ad: 'yatak', kat: 'esya' },
  lamba: { e: '💡', ad: 'lamba', kat: 'esya' }, saat: { e: '⏰', ad: 'saat', kat: 'esya' }, kasik: { e: '🥄', ad: 'kaşık', kat: 'esya' },
  catal: { e: '🍴', ad: 'çatal', kat: 'esya' }, tabak: { e: '🍽️', ad: 'tabak', kat: 'esya' }, bardak: { e: '🥃', ad: 'bardak', kat: 'esya' },
  caydanlik: { e: '🫖', ad: 'çaydanlık', kat: 'esya' }, makas: { e: '✂️', ad: 'makas', kat: 'esya' }, kalem: { e: '✏️', ad: 'kalem', kat: 'esya' },
  kitap: { e: '📕', ad: 'kitap', kat: 'esya' }, top: { e: '⚽', ad: 'top', kat: 'esya' }, semsiye: { e: '☂️', ad: 'şemsiye', kat: 'esya' },
  discifircasi: { e: '🪥', ad: 'diş fırçası', kat: 'esya' }, tarak: { e: '🪮', ad: 'tarak', kat: 'esya' }, anahtar: { e: '🔑', ad: 'anahtar', kat: 'esya' },
  telefon: { e: '☎️', ad: 'telefon', kat: 'esya' }, buzdolabi: { e: '🧊', ad: 'buzdolabı', kat: 'esya' }, supurge: { e: '🧹', ad: 'süpürge', kat: 'esya' },
  kova: { e: '🪣', ad: 'kova', kat: 'esya' }, gozluk: { e: '👓', ad: 'gözlük', kat: 'esya' }, cekic: { e: '🔨', ad: 'çekiç', kat: 'esya' },
  civi: { e: '📌', ad: 'çivi', kat: 'esya' }, defter: { e: '📓', ad: 'defter', kat: 'esya' }, firca: { e: '🖌️', ad: 'fırça', kat: 'esya' },
  boya: { e: '🎨', ad: 'boya', kat: 'esya' }, tencere: { e: '🍲', ad: 'tencere', kat: 'esya' }, canta: { e: '🎒', ad: 'çanta', kat: 'esya' },
  ayakkabi: { e: '👟', ad: 'ayakkabı', kat: 'giysi' }, sapka: { e: '👒', ad: 'şapka', kat: 'giysi' }, eldiven: { e: '🧤', ad: 'eldiven', kat: 'giysi' },
  corap: { e: '🧦', ad: 'çorap', kat: 'giysi' }, mont: { e: '🧥', ad: 'mont', kat: 'giysi' },
  yuva: { e: '🪺', ad: 'kuş yuvası', kat: 'yuva' }, kovan: { e: '🏺', ad: 'arı kovanı', kat: 'yuva' }, kulube: { e: '🏠', ad: 'köpek kulübesi', kat: 'yuva' },
  ahir: { e: '🛖', ad: 'ahır', kat: 'yuva' }, kumes: { e: '🏚️', ad: 'kümes', kat: 'yuva' }, akvaryum: { e: '🫧', ad: 'akvaryum', kat: 'yuva' },
  orumcekagi: { e: '🕸️', ad: 'örümcek ağı', kat: 'yuva' }, karincayuvasi: { e: '⛰️', ad: 'karınca yuvası', kat: 'yuva' }, magara: { e: '🕳️', ad: 'mağara', kat: 'yuva' },
  ev: { e: '🏡', ad: 'ev', kat: 'yuva' },
  cicek: { e: '🌻', ad: 'çiçek', kat: 'dogal' }, agac: { e: '🌳', ad: 'ağaç', kat: 'dogal' }, ot: { e: '🌿', ad: 'ot', kat: 'dogal' },
  yaprak: { e: '🍃', ad: 'yaprak', kat: 'dogal' }, mantar: { e: '🍄', ad: 'mantar', kat: 'dogal' },
  kemik: { e: '🦴', ad: 'kemik', kat: 'yiyecek' }, peynir: { e: '🧀', ad: 'peynir', kat: 'yiyecek' }, sut: { e: '🥛', ad: 'süt', kat: 'yiyecek' },
  yumurta: { e: '🥚', ad: 'yumurta', kat: 'yiyecek' }, bal: { e: '🍯', ad: 'bal', kat: 'yiyecek' }, ekmek: { e: '🍞', ad: 'ekmek', kat: 'yiyecek' },
  findik: { e: '🌰', ad: 'fındık', kat: 'yiyecek' },
};

/** Fotoğrafı diskte olan adlar; üreteçler yalnız bunları kullanır */
export const FOTOLU = Object.keys(FOTO).filter((a) => FOTO_VAR.has(a));
export const fotoKat = (k: FotoKat) => FOTOLU.filter((a) => FOTO[a].kat === k);

/** Benzerlik ilişkileri: [a, b] çiftleri (a'nın b'si) */
const ILISKI_HAM: Record<string, { ad: string; ciftler: [string, string][] }> = {
  yuva: { ad: 'nerede yaşar', ciftler: [['kus', 'yuva'], ['ari', 'kovan'], ['kopek', 'kulube'], ['at', 'ahir'], ['tavuk', 'kumes'], ['balik', 'akvaryum'], ['orumcek', 'orumcekagi'], ['karinca', 'karincayuvasi'], ['ayi', 'magara']] },
  yemek: { ad: 'ne yer', ciftler: [['tavsan', 'havuc'], ['maymun', 'muz'], ['ari', 'cicek'], ['inek', 'ot'], ['kopek', 'kemik'], ['fare', 'peynir'], ['kedi', 'sut'], ['sincap', 'findik'], ['ayi', 'bal']] },
  arac: { ad: 'neyle kullanılır', ciftler: [['cekic', 'civi'], ['kalem', 'defter'], ['firca', 'boya'], ['kasik', 'tencere'], ['ayakkabi', 'corap'], ['discifircasi', 'tarak']] },
};

/** Yalnız iki ucunun da fotoğrafı olan çiftler */
export const ILISKI = Object.fromEntries(Object.entries(ILISKI_HAM).map(([k, v]) => [k, { ...v, ciftler: v.ciftler.filter(([a, b]) => FOTO_VAR.has(a) && FOTO_VAR.has(b)) }]));

/** Gölge/hafıza/sayma emojileri: gölgeleri birbirine benzeyen öbekler */
export const EMOJI_OBEK: string[][] = [
  ['🐈', '🐕', '🐇', '🐎', '🐄', '🐖', '🐑', '🐐', '🦓', '🦌', '🐫', '🦒'],
  ['🐓', '🦆', '🦉', '🐧', '🦩', '🦚', '🦜', '🕊️', '🦅', '🐦'],
  ['🐟', '🐬', '🐳', '🦈', '🐙', '🦀', '🦞', '🐠', '🦑'],
  ['🐝', '🐞', '🦋', '🐌', '🐜', '🕷️', '🦗', '🐛'],
  ['🐢', '🐊', '🦖', '🦕', '🦎', '🐍', '🐉'],
  ['🍎', '🍐', '🍊', '🍋', '🍑', '🍒', '🍓', '🍇', '🍌', '🍍', '🥕', '🌽'],
  ['🚗', '🚌', '🚚', '🚜', '🚲', '🛴', '🏍️', '🚂', '🚁', '✈️', '⛵', '🚀'],
  ['✂️', '🔑', '🔨', '🪓', '🔧', '🪛', '🥄', '🍴', '🖌️', '✏️', '📎', '🪥'],
  ['☂️', '👓', '👟', '👒', '🎩', '🧤', '🧦', '👕', '👖', '🧢', '👗', '🧣'],
  ['🌻', '🌳', '🌵', '🌴', '🍄', '⭐', '🌙', '☁️', '⚡', '❄️', '🔥', '💧'],
  ['⚽', '🏀', '🎈', '🪁', '🔔', '💡', '⏰', '☕', '🪑', '🎸', '🎺', '🥁'],
];
export const TUM_EMOJI = EMOJI_OBEK.flat();
