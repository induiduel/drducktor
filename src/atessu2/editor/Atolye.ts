/**
 * Ateş ve Su 2 — Bölüm Atölyesi.
 * Kendi bölümünü ızgara üzerinde boya: zemin, sıvı, karakter, elmas, düzenek ve bütün mekanizmalar.
 * Harita büyütülür, nesneler yerleştirilir, JSON olarak paylaşılır, oyunun gerçek motorunda test edilir.
 * Veri doğrudan `BolumTanim` biçimindedir; test `World` ile aynı kuralları çalıştırır.
 */
import type { BolumTanim, EtkilesimTanim, PlatformTanim, Tema } from '../levels';
import type { MekanikVeri } from '../mekanik/tanim';
import { World } from '../entities/World';
import { EventBus } from '../core/EventBus';
import { Hucre, TILE, Tur } from '../entities/Varliklar';
import { erisilebilir, eriselir } from '../erisim';

/* ============================== tipler ============================== */

type FircaTuru = 'boya' | 'nesne' | 'sec';

interface Firca {
  id: string;
  ad: string;
  grup: string;
  simge: string;
  renk?: string;
  ch?: string;
  tur: FircaTuru;
  ipucu?: string;
  kur?: (e: Atolye, x: number, y: number) => void;
}

interface Secim {
  tur: string;
  nesne: Record<string, unknown>;
  dizi: Record<string, unknown>[];
  etiket: string;
}

interface NesneKaydi {
  tur: string;
  etiket: string;
  renk: string;
  nesne: Record<string, unknown>;
  dizi: Record<string, unknown>[];
  bx: number;
  by: number;
  bw: number;
  bh: number;
  gorunur: boolean;
}

interface AtolyeKayit {
  testEdildi?: boolean;
  onayli?: boolean;
  guncelleme?: number;
  sonSure?: number;
  sonElmas?: number;
}

interface OzelBolum extends BolumTanim {
  atolye?: AtolyeKayit;
}

interface AtolyeAyari {
  oyna: (b: OzelBolum) => void;
  disari: () => void;
}

const DEPO = 'atessu2.atolye.v1';
/** serbest tuval üst sınırı: fırça dışarı çizdikçe harita bu sınıra kadar büyür */
const MAKS_GEN = 600;
const MAKS_YUK = 200;
const TEMA_ADI: Record<Tema, string> = { orman: 'Orman', magara: 'Mağara', kuru: 'Kuru', tapinak: 'Tapınak', karanlik: 'Karanlık' };
const TEMA_RENK: Record<Tema, string> = { orman: '#2f6b45', magara: '#4b3f6b', kuru: '#7a4a2a', tapinak: '#6b5a2f', karanlik: '#1d1a2c' };
const TILE_RENK: Record<string, string> = {
  '#': '#3a2c26', '.': 'transparent', x: 'transparent', L: '#c8441c', S: '#1f6fa8', Z: '#4f8d35', F: '#ff7a2f',
  K: '#ff8f3c', D: '#58c9ff', r: '#ffb257', b: '#7fdcff', f: '#d97a2c', d: '#58b6df',
  t: '#ffcf6b', u: '#6a5a48', B: '#9a6a3d', T: '#7c7c7c', k: '#8a5a32', C: '#c9974a',
  V: '#9aa7a8', M: '#9c5bcf', N: '#cf5b96', '1': '#e0b34a', '2': '#e0b34a', '3': '#e0b34a', '4': '#e0b34a',
  '5': '#a98bd8', '6': '#a98bd8', '7': '#a98bd8', '8': '#a98bd8',
};

/* ============================== fırçalar ============================== */

const FIRCALAR: Firca[] = [
  /* zemin */
  { id: 'kaya', ad: 'Kaya', grup: 'Zemin', simge: '█', ch: '#', tur: 'boya' },
  { id: 'bos', ad: 'Boşluk', grup: 'Zemin', simge: '·', ch: '.', tur: 'boya' },
  { id: 'sinir', ad: 'Sınır duvarı', grup: 'Sınır', simge: '◼', renk: '#6b4a38', ch: '#', tur: 'boya', ipucu: 'Oynanabilir alanın dış sınırını fırçayla çiz. Karakterler bu duvardan geçemez.' },
  { id: 'dis', ad: 'Dış (görünmez)', grup: 'Sınır', simge: '▢', renk: '#6b5a4a', ch: 'x', tur: 'boya', ipucu: 'Katı ama görünmez dış alan. Oynanabilir alanın dışını bununla doldur; harita dört köşe görünmez.' },
  { id: 'lav', ad: 'Lav', grup: 'Sıvı', simge: '≈', ch: 'L', tur: 'boya' },
  { id: 'su', ad: 'Su', grup: 'Sıvı', simge: '💧', ch: 'S', tur: 'boya' },
  { id: 'zehir', ad: 'Zehir', grup: 'Sıvı', simge: '☠', ch: 'Z', tur: 'boya' },
  { id: 'ates', ad: 'Ateş perdesi', grup: 'Sıvı', simge: '🔥', ch: 'F', tur: 'boya' },

  /* başlangıç ve kapılar */
  { id: 'kor', ad: 'Kor (başlangıç)', grup: 'Karakter', simge: 'K', ch: 'K', tur: 'boya', ipucu: 'Tek tane olmalı.' },
  { id: 'damla', ad: 'Damla (başlangıç)', grup: 'Karakter', simge: 'D', ch: 'D', tur: 'boya', ipucu: 'Tek tane olmalı.' },
  { id: 'korKapi', ad: 'Kor kapısı', grup: 'Karakter', simge: '🚪', ch: 'f', tur: 'boya', ipucu: 'Kor bu kapıya gelince bölüm biter.' },
  { id: 'damlaKapi', ad: 'Damla kapısı', grup: 'Karakter', simge: '🚪', ch: 'd', tur: 'boya', ipucu: 'Damla bu kapıya gelince bölüm biter.' },

  /* toplanabilir */
  { id: 'korElmas', ad: 'Ateş elması', grup: 'Toplama', simge: '◆', ch: 'r', tur: 'boya' },
  { id: 'damlaElmas', ad: 'Su elması', grup: 'Toplama', simge: '◆', ch: 'b', tur: 'boya' },
  { id: 'sandik', ad: 'Sandık', grup: 'Toplama', simge: '🎁', ch: 'C', tur: 'boya', ipucu: 'İki elmas verir; sıvıdan uzak dursun.' },

  /* cisimler */
  { id: 'kutu', ad: 'Tahta kutu', grup: 'Cisim', simge: '▣', ch: 'B', tur: 'boya', ipucu: 'Yüzer, yanar, itilebilir.' },
  { id: 'tasBlok', ad: 'Taş blok', grup: 'Cisim', simge: '■', ch: 'T', tur: 'boya', ipucu: 'Ağırdır, batar.' },
  { id: 'kutuk', ad: 'Kütük', grup: 'Cisim', simge: '▬', ch: 'k', tur: 'boya', ipucu: 'Yuvarlanır, yüzer.' },
  { id: 'buzBlok', ad: 'Buz bloğu', grup: 'Cisim', simge: '▧', ch: 'I', tur: 'boya', ipucu: 'Kayar, suda yüzer, lavda erir.' },

  /* hücre düzenekleri */
  { id: 'mesale', ad: 'Meşale', grup: 'Düzenek', simge: '🕯', ch: 't', tur: 'boya' },
  { id: 'sonukMesale', ad: 'Sönük meşale', grup: 'Düzenek', simge: '🕯', ch: 'u', tur: 'boya' },
  { id: 'baca', ad: 'Buhar bacası', grup: 'Düzenek', simge: '♨', ch: 'V', tur: 'boya', ipucu: '6 kare yukarı akım.' },
  { id: 'canavar1', ad: 'Canavar (ateş)', grup: 'Düzenek', simge: '👹', ch: 'M', tur: 'boya', ipucu: 'Kor ateş topuyla arındırır.' },
  { id: 'canavar2', ad: 'Canavar (su)', grup: 'Düzenek', simge: '👹', ch: 'N', tur: 'boya', ipucu: 'Damla su balonuyla arındırır.' },
  ...(['1', '2', '3', '4'] as const).map((c) => ({ id: 'dugme' + c, ad: `Düğme ${c}`, grup: 'Düğme', simge: c, ch: c, tur: 'boya' as const, ipucu: `Grup ${c} düzeneğini çalıştırır.` })),
  ...(['5', '6', '7', '8'] as const).map((c) => ({ id: 'kol' + c, ad: `Kol ${c}`, grup: 'Düğme', simge: c, ch: c, tur: 'boya' as const, ipucu: `Grup ${Number(c) - 4} düzeneğini açar.` })),

  /* elle yerleştirilen düzenekler */
  { id: 'platform', ad: 'Platform', grup: 'Platform', simge: '▬', renk: '#8d7a5a', tur: 'nesne', kur: (e, x, y) => e.ekle('platformlar', { x, y, w: 3, h: 1, bx: x, by: y, grup: 1 }) },
  { id: 'asansor', ad: 'Asansör', grup: 'Platform', simge: '↕', renk: '#c9a54a', tur: 'nesne', ipucu: 'Kol/düğme grubuyla yukarı iner.', kur: (e, x, y) => e.ekle('platformlar', { x, y, w: 3, h: 1, bx: x, by: Math.max(0, y - 4), grup: 2, tur: 'asansor', hiz: 70 }) },
  { id: 'gecit', ad: 'Geçit', grup: 'Platform', simge: '⇄', renk: '#d08a3a', tur: 'nesne', kur: (e, x, y) => e.ekle('platformlar', { x, y, w: 3, h: 1, bx: x, by: Math.max(0, y - 4), grup: 1, tur: 'gecit' }) },
  { id: 'salinim', ad: 'Salınımlı platform', grup: 'Platform', simge: '↔', renk: '#b07a4a', tur: 'nesne', ipucu: 'Kendi kendine gider gelir.', kur: (e, x, y) => e.ekle('platformlar', { x, y, w: 3, h: 1, bx: Math.min(e.gen - 4, x + 5), by: y, grup: 0, salinim: true, hiz: 64 }) },
  { id: 'plaka', ad: 'Basma plakası', grup: 'Platform', simge: '◉', renk: '#5ccf8b', tur: 'nesne', ipucu: 'Kütle ≥ 2 basınca grubu çalıştırır.', kur: (e, x, y) => e.ekle('plakalar', { x, y, grup: 1 }) },
  { id: 'kopru', ad: 'Kalkan köprü', grup: 'Platform', simge: '═', renk: '#cf8a4a', tur: 'nesne', kur: (e, x, y) => e.ekle('kopruler', { x, y, uz: 4, yon: 1, grup: 3 }) },
  { id: 'halat', ad: 'Asılı halat', grup: 'Platform', simge: '┆', renk: '#c7a05a', tur: 'nesne', ipucu: 'Ateş topu halatı yakar, platform düşer.', kur: (e, x, y) => e.ekle('halatlar', { ax: x + 1, ay: Math.max(0, y - 6), x, y, w: 3 }) },
  { id: 'makara', ad: 'Makara', grup: 'Platform', simge: '⚖', renk: '#8ab0c9', tur: 'nesne', ipucu: 'İki kefe: ağır taraf iner.', kur: (e, x, y) => e.ekle('makaralar', { ax: x, ay: Math.max(0, y - 6), bx: Math.min(e.gen - 3, x + 6), by: Math.max(0, y - 6), w: 3, menzil: 6, ustY: Math.max(0, y - 6) }) },
  { id: 'cark', ad: 'Çark', grup: 'Platform', simge: '✳', renk: '#d0b060', tur: 'nesne', ipucu: 'İtildikçe sarılır, geçidi kaldırır.', kur: (e, x, y) => e.ekle('carklar', { x, y, gecit: { x: Math.min(e.gen - 4, x + 3), y, w: 3, h: 1, bx: Math.min(e.gen - 4, x + 3), by: Math.max(0, y - 4) } }) },

  /* mekanizmalar */
  { id: 'akinti', ad: 'Akıntı', grup: 'Mekanik', simge: '→', renk: '#4aa3c9', tur: 'nesne', kur: (e, x, y) => e.ekle('mekanik.akintilar', { x, y, w: 4, h: 3, dx: 3 }) },
  { id: 'gelgit', ad: 'Gelgit', grup: 'Mekanik', simge: '↕', renk: '#3f8fbf', tur: 'nesne', ipucu: 'Su yükselip iner; Kor söner.', kur: (e, x, y) => e.ekle('mekanik.gelgitler', { x, w: 4, ust: Math.max(0, y - 3), alt: y + 1, periyot: 8, faz: 0 }) },
  { id: 'buz', ad: 'Donan su', grup: 'Mekanik', simge: '❄', renk: '#8ed8f0', tur: 'nesne', ipucu: 'Su dönüşümlü donar; Kor üstünden geçer.', kur: (e, x, y) => e.ekle('mekanik.buzlar', { x, w: 3, periyot: 7, faz: 0 }) },
  { id: 'guverte', ad: 'Eğik güverte', grup: 'Mekanik', simge: '⌁', renk: '#b08a5a', tur: 'nesne', kur: (e, x, y) => e.ekle('mekanik.guverteler', { x, y, w: 4, h: 1, yon: 1 }) },
  { id: 'koruk', ad: 'Körük', grup: 'Mekanik', simge: '≋', renk: '#a8c9a0', tur: 'nesne', kur: (e, x, y) => e.ekle('mekanik.korukler', { x, y, w: 5, h: 3, dx: 4, periyot: 5, faz: 0 }) },
  { id: 'kukurt', ad: 'Kükürt kabarcığı', grup: 'Mekanik', simge: '✹', renk: '#d6c94a', tur: 'nesne', ipucu: 'Patlayınca yukarı fırlatır.', kur: (e, x, y) => e.ekle('mekanik.kukurtler', { x, y, periyot: 5, faz: 0, guc: 620 }) },
  { id: 'dusenKaya', ad: 'Düşen kaya', grup: 'Mekanik', simge: '●', renk: '#9a8a7a', tur: 'nesne', kur: (e, x, y) => e.ekle('mekanik.kayalar', { x, ust: Math.max(0, y - 5), alt: y + 1, periyot: 4, faz: 0 }) },
  { id: 'kemik', ad: 'Kemik köprü', grup: 'Mekanik', simge: '☠', renk: '#d8d0b8', tur: 'nesne', ipucu: 'İki kişi binerse kırılır; hedefi açar.', kur: (e, x, y) => e.ekle('mekanik.kemikler', { x, y, w: 5, hedef: '1' }) },
  { id: 'fener', ad: 'Fener balığı', grup: 'Mekanik', simge: '🐟', renk: '#ffe08a', tur: 'nesne', ipucu: 'Karanlıkta yol gösterir.', kur: (e, x, y) => e.ekle('mekanik.fenerler', { x, y, min: x, max: Math.min(e.gen - 1, x + 6), periyot: 8, faz: 0 }) },
  { id: 'kabarcik', ad: 'Hava kabarcığı', grup: 'Mekanik', simge: '○', renk: '#9fe8ff', tur: 'nesne', ipucu: 'Kor’u kısa süre suda korur.', kur: (e, x, y) => e.ekle('mekanik.kabarciklar', { x, y }) },
  { id: 'bulut', ad: 'Gölge bulutu', grup: 'Mekanik', simge: '☁', renk: '#8f7ad0', tur: 'nesne', ipucu: 'Damla’yı kısa süre lavda korur.', kur: (e, x, y) => e.ekle('mekanik.bulutlar', { x, y }) },
  { id: 'salon', ad: 'Dönen salon', grup: 'Mekanik', simge: '◌', renk: '#b090d8', tur: 'nesne', ipucu: 'Hedef grubu dönüşümlü açar.', kur: (e) => e.ekle('mekanik.salonlar', { hedef: '1', periyot: 6, faz: 0 }) },
  { id: 'surf', ad: 'Lav sörfü', grup: 'Mekanik', simge: '~', renk: '#e06a32', tur: 'nesne', ipucu: 'Damla’yı lavda taşır.', kur: (e, x, y) => e.ekle('mekanik.surfler', { x, y, w: 4, h: 2, dx: 3 }) },
  { id: 'isinlanma', ad: 'Işınlanma çifti', grup: 'Mekanik', simge: '✦', renk: '#a779ff', tur: 'nesne', kur: (e, x, y) => e.ekle('mekanik.isinlanmalar', { ax: x, ay: y, bx: Math.min(e.gen - 1, x + 7), by: y }) },
  { id: 'boru', ad: 'Mağara borusu', grup: 'Mekanik', simge: '↗', renk: '#8ac9a8', tur: 'nesne', kur: (e, x, y) => e.ekle('mekanik.borular', { x, y, yon: 1, guc: 480 }) },
  { id: 'miknatis', ad: 'Mıknatıs', grup: 'Mekanik', simge: 'U', renk: '#c95a5a', tur: 'nesne', ipucu: 'Tahta kutuları çeker.', kur: (e, x, y) => e.ekle('mekanik.miktaraslar', { x, y, yaricap: 5, guc: 220 }) },
  { id: 'sarmasik', ad: 'Sarmaşık', grup: 'Mekanik', simge: '⌇', renk: '#63b45a', tur: 'nesne', ipucu: 'Zamanla büyür, tırmanılır.', kur: (e, x, y) => e.ekle('mekanik.sarmasiklar', { x, y, boy: 5, sure: 5, faz: 0 }) },
  { id: 'vagon', ad: 'Vagon', grup: 'Mekanik', simge: '▤', renk: '#b58a5a', tur: 'nesne', ipucu: 'İki durak arasında gider gelir.', kur: (e, x, y) => e.ekle('mekanik.vagonlar', { x, y, w: 3, bx: Math.min(e.gen - 4, x + 7), by: y, periyot: 7, faz: 0 }) },
  { id: 'kirilgan', ad: 'Kırılgan bulut', grup: 'Mekanik', simge: '☁', renk: '#c9b8ff', tur: 'nesne', ipucu: 'Üstünde oyalanınca dağılır.', kur: (e, x, y) => e.ekle('mekanik.kirilganBulutlar', { x, y, w: 3, sure: 1.4, yenilen: 3 }) },

  /* klasik Ateş ve Su ek paketi */
  { id: 'diken', ad: 'Diken', grup: 'Mekanik', simge: '▲', renk: '#d8dee8', tur: 'nesne', ipucu: 'Değen ölür; grup verilirse düğmeyle çıkar.', kur: (e, x, y) => e.ekle('mekanik.dikenler', { x, y, genislik: 1, yukseklik: 1, yon: 'yukari', grup: 0 }) },
  { id: 'testere', ad: 'Testere', grup: 'Mekanik', simge: '✸', renk: '#c0c8d4', tur: 'nesne', ipucu: 'Gidip gelen döner bıçak; değen ölür.', kur: (e, x, y) => e.ekle('mekanik.testereler', { x, y, yon: 'yatay', menzil: 3, periyot: 4, faz: 0, yaricap: 15 }) },
  { id: 'yay', ad: 'Sıçrama yayı', grup: 'Mekanik', simge: '⌃', renk: '#6ac9a8', tur: 'nesne', ipucu: 'Üstüne basanı yukarı fırlatır.', kur: (e, x, y) => e.ekle('mekanik.yaylar', { x, y, guc: 760 }) },
  { id: 'bant', ad: 'Taşıma bandı', grup: 'Mekanik', simge: '⇉', renk: '#9a8a5a', tur: 'nesne', ipucu: 'Üstündekileri kaydırır; dx negatifse ters.', kur: (e, x, y) => e.ekle('mekanik.bantlar', { x, y, genislik: 3, dx: 2, grup: 0 }) },
  { id: 'vantilator', ad: 'Vantilatör', grup: 'Mekanik', simge: '☼', renk: '#9ad8ff', tur: 'nesne', ipucu: 'Sürekli üfler; grup ile açılır.', kur: (e, x, y) => e.ekle('mekanik.vantilatorler', { x, y, genislik: 2, yukseklik: 4, yon: 'yukari', guc: 2600, grup: 0 }) },
  { id: 'musluk', ad: 'Musluk', grup: 'Mekanik', simge: '🚰', renk: '#7a8a92', tur: 'nesne', ipucu: 'Grubu açınca havuzu doldurur, kapanınca boşalır.', kur: (e, x, y) => e.ekle('mekanik.musluklar', { x, y, genislik: 2, tur: 'S', grup: 1 }) },
  { id: 'taskin', ad: 'Yükselen sıvı', grup: 'Mekanik', simge: '⇡', renk: '#ff6a30', tur: 'nesne', ipucu: 'Sıvı yükselir; kaç ya da yüz.', kur: (e, x, y) => e.ekle('mekanik.taskinlar', { tur: 'L', x: 0, genislik: e.gen, ust: Math.max(1, y - 8), alt: y, sure: 14, faz: 0, dongu: true }) },
  { id: 'isik', ad: 'Işık ve ayna', grup: 'Mekanik', simge: '✦', renk: '#ffe9a0', tur: 'nesne', ipucu: 'Huzmeyi aynalarla alıcıya yönlendir; hedef açılır.', kur: (e, x, y) => e.ekle('mekanik.isiklar', { x, y, yon: 'sag', hedef: 'grup:1', alici: { x: Math.min(e.gen - 1, x + 6), y: Math.max(0, y - 4) }, aynalar: [] }) },

  /* etkileşim */
  { id: 'tuccar', ad: 'Tüccar', grup: 'Etkileşim', simge: '🧪', renk: '#d8b45a', tur: 'nesne', kur: (e, x, y) => e.ekle('etkilesimler', { x: x + 0.5, y: y + 1, tur: 'tuccar', ad: 'Tüccar', metin: 'Malzemeni iksire çevireyim mi?' }) },
  { id: 'cesme', ad: 'Can çeşmesi', grup: 'Etkileşim', simge: '⛲', renk: '#5ac9a0', tur: 'nesne', kur: (e, x, y) => e.ekle('etkilesimler', { x: x + 0.5, y: y + 1, tur: 'cesme', ad: 'Çeşme', metin: '' }) },
  { id: 'tabela', ad: 'Tabela', grup: 'Etkileşim', simge: '▭', renk: '#b8a070', tur: 'nesne', kur: (e, x, y) => e.ekle('etkilesimler', { x: x + 0.5, y: y + 1, tur: 'tabela', ad: 'Tabela', metin: 'Buraya bir ipucu yaz.' }) },
];

const FIRCA_HARITA = new Map(FIRCALAR.map((f) => [f.id, f]));

/* ============================== yardımcılar ============================== */

const kopyala = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const hucre = (c: string) => c || '.';
const nesneId = () => Math.random().toString(36).slice(2, 9);

function yeniBolum(): OzelBolum {
  const gen = 48, yuk = 18;
  const g: string[][] = Array.from({ length: yuk }, (_, y) => Array.from({ length: gen }, (_, x) => {
    if (y === yuk - 1) return '#';
    return '.';
  }));
  // başlangıç alanı ve ilk kule
  for (let y = 13; y < yuk - 1; y++) for (let x = 0; x < 7; x++) if (y > 14) g[y][x] = '#';
  g[15][2] = 'K'; g[15][4] = 'D';
  g[15][8] = 'r'; g[15][11] = 'b';
  for (let x = 20; x <= 23; x++) g[12][x] = '#';
  for (let x = 28; x <= 31; x++) g[9][x] = '#';
  g[16][gen - 4] = 'f'; g[16][gen - 2] = 'd';
  g[16][gen - 8] = 'C';
  return {
    id: 'ozel-' + Date.now().toString(36),
    ad: 'Yeni Bölüm',
    tema: 'orman',
    karanlik: false,
    can: 1,
    hikaye: '',
    harita: g.map((r) => r.join('')),
    atolye: { testEdildi: false, onayli: false, guncelleme: Date.now() },
  };
}

function bolumTemizle(b: OzelBolum): BolumTanim {
  const t = kopyala(b);
  delete (t as OzelBolum).atolye;
  t.harita = t.harita.map((s) => s);
  if (t.mekanik) {
    const m = t.mekanik as Record<string, unknown[]>;
    for (const k of Object.keys(m)) if (!Array.isArray(m[k]) || !m[k].length) delete m[k];
    if (!Object.keys(m).length) delete t.mekanik;
  }
  for (const k of ['platformlar', 'plakalar', 'kopruler', 'halatlar', 'makaralar', 'carklar', 'etkilesimler'] as const) {
    const v = (t as unknown as Record<string, unknown[]>)[k];
    if (Array.isArray(v) && !v.length) delete (t as unknown as Record<string, unknown>)[k];
  }
  return t;
}

function mekanikDizi(b: OzelBolum, alan: string): Record<string, unknown>[] {
  const m = (b.mekanik ??= {}) as unknown as Record<string, Record<string, unknown>[]>;
  return (m[alan] ??= []);
}

/* ============================== sınıf ============================== */

export class Atolye {
  private readonly kok: HTMLElement;
  private readonly tuval: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly ayar: AtolyeAyari;
  private bolum: OzelBolum = yeniBolum();
  private kitaplik: OzelBolum[] = [];
  private secimler: Secim[] = [];
  /** alan aracıyla seçilen hücreler: "x,y" anahtarları */
  private hucreSecim = new Set<string>();
  private fircaId = 'kaya';
  private arac: 'boya' | 'silgi' | 'sec' | 'alan' = 'boya';
  /** fırça başına “yeni nesne” varsayılanları */
  private fircaVarsayilan: Record<string, Record<string, unknown>> = {};
  private ornekOnbellek = new Map<string, { yol: string; nesne: Record<string, unknown> }>();
  private pano: { tur: string; nesne: Record<string, unknown> }[] | null = null;
  private panoHucre: { x: number; y: number; ch: string }[] | null = null;
  private sessiz = false;
  private sonYol = '';
  private alanBas: [number, number] | null = null;
  private alanSon: [number, number] | null = null;
  private alanEkle = false;
  private zoom = 1;
  private panX = 24;
  private panY = 24;
  private surukle: 'boya' | 'silgi' | 'kaydir' | 'sec' | 'alan' | null = null;
  private sonHucre: [number, number] | null = null;
  private imlec: [number, number] | null = null;
  private yigin: string[] = [];
  private ileriYigin: string[] = [];
  private testId: string | null = null;
  private testBekliyor = false;
  private kayitli = false;
  private zaman = 0;
  private raf = 0;
  private dogrulamaZaman = 0;
  private kayitZaman = 0;
  private dogrulamaMetni = '';
  private dogrulamaHatalari: string[] = [];
  private dogrulamaUyarilari: string[] = [];
  private baslangicSurukle: { x: number; y: number; panX: number; panY: number } | null = null;
  private toastZaman = 0;

  constructor(ayar: AtolyeAyari) {
    this.ayar = ayar;
    this.kitaplikOku();
    this.kok = this.domKur();
    document.body.appendChild(this.kok);
    this.tuval = this.kok.querySelector('#at-tuval') as HTMLCanvasElement;
    this.ctx = this.tuval.getContext('2d')!;
    this.olaylar();
    this.bolum = this.kitaplik[0] ? kopyala(this.kitaplik[0]) : yeniBolum();
    this.kayitli = !!this.kitaplik[0];
    this.fircalariCiz();
    this.formDoldur();
    this.nesneCiz();
    this.fircaAyariCiz();
    this.listeCiz();
    this.kitaplikCiz();
    this.boyutlandir();
    this.dogrulaCiz();
  }

  /* ------------------------------ dış API ------------------------------ */
  ac(bolum?: OzelBolum): void {
    if (bolum) { this.bolum = kopyala(bolum); this.kayitli = true; }
    this.kok.hidden = false;
    document.body.classList.add('atolye-acik');
    this.formDoldur();
    this.nesneCiz();
    this.fircaAyariCiz();
    this.listeCiz();
    this.kitaplikCiz();
    this.boyutlandir();
    this.sigdir();
    this.dogrulaCiz();
    this.ciz();
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(this.dongu);
  }

  kapat(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.kok.hidden = true;
    document.body.classList.remove('atolye-acik');
    this.ayar.disari();
  }

  /** oyun bittiğinde main.ts çağırır */
  testBitti(basarili: boolean, sure = 0, elmas = 0): void {
    const b = this.kitaplik.find((x) => x.id === this.testId) ?? this.bolum;
    if (basarili) {
      b.atolye = { ...(b.atolye ?? {}), testEdildi: true, guncelleme: Date.now(), sonSure: sure, sonElmas: elmas };
      if (b.id === this.bolum.id) this.bolum.atolye = b.atolye;
      this.kaydet(true);
      this.bildir(`Test başarılı! ${sure.toFixed(1)} sn · ${elmas} elmas. Artık onaylayabilirsin.`, 5200);
    } else {
      this.bildir('Test yarıda kaldı. Bölümü bitirince test onaylanır.', 3600);
    }
    this.testBekliyor = false;
    this.ac(b.id === this.bolum.id ? this.bolum : undefined);
  }

  /* ------------------------------ DOM ------------------------------ */
  private domKur(): HTMLElement {
    const el = document.createElement('section');
    el.id = 'atolye';
    el.className = 'at-katman';
    el.hidden = true;
    el.setAttribute('aria-label', 'Bölüm atölyesi');
    el.innerHTML = `
      <header class="at-bas">
        <div class="at-marka">
          <span class="at-marka-isaret">🛠</span>
          <div><h2>Bölüm Atölyesi</h2><p id="at-durum">Kendi bölümünü çiz, test et, arkadaşlarınla paylaş.</p></div>
        </div>
        <div class="at-ust">
          <label class="at-alan"><span>Bölüm adı</span><input id="at-ad" maxlength="40"></label>
          <label class="at-alan"><span>Tema</span><select id="at-tema">${(Object.keys(TEMA_ADI) as Tema[]).map((t) => `<option value="${t}">${TEMA_ADI[t]}</option>`).join('')}</select></label>
          <label class="at-alan kisa"><span>Can</span><select id="at-can"><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="5">5</option></select></label>
          <label class="at-onay"><input type="checkbox" id="at-karanlik"><span>Karanlık</span></label>
        </div>
        <div class="at-eylem">
          <button class="at-dugme" data-e="yeni">Yeni</button>
          <button class="at-dugme" data-e="kaydet">Kaydet</button>
          <button class="at-dugme at-test" data-e="test">▶ Test et</button>
          <button class="at-dugme at-onay-dugme" data-e="onayla" disabled>✔ Onayla</button>
          <button class="at-dugme" data-e="paylas">Paylaş</button>
          <button class="at-dugme at-kapat" data-e="kapat" aria-label="Kapat">✕</button>
        </div>
      </header>
      <div class="at-govde">
        <aside class="at-palet">
          <div class="at-palet-bas"><h3>Fırçalar</h3><input id="at-ara" type="search" placeholder="Ara…" aria-label="Fırça ara"></div>
          <div id="at-fircalar"></div>
        </aside>
        <main class="at-orta">
          <div class="at-arac">
            <button class="at-kucuk secik" data-tool="boya">Boya</button>
            <button class="at-kucuk" data-tool="silgi">Silgi</button>
            <button class="at-kucuk" data-tool="sec" title="Nesne seç · Shift ile çoklu seç · sürükleyerek alan seç">Nesne</button>
            <button class="at-kucuk" data-tool="alan" title="Hücre alanı seç: doldur, sil, kopyala">Alan</button>
            <span class="at-ayrac"></span>
            <button class="at-kucuk" data-e="tumu" title="Bütün nesneleri seç (Ctrl+A)">Tümü</button>
            <button class="at-kucuk" data-e="secimi-sil" title="Seçilen nesneleri ve hücreleri sil (Delete)">Seçileni sil</button>
            <span class="at-ayrac"></span>
            <button class="at-kucuk" data-e="geri" title="Geri al (Ctrl+Z)">↶</button>
            <button class="at-kucuk" data-e="ileri" title="İleri al (Ctrl+Y)">↷</button>
            <span class="at-ayrac"></span>
            <button class="at-kucuk" data-e="kucult">−</button>
            <span id="at-zoom" class="at-zoom">%100</span>
            <button class="at-kucuk" data-e="buyut">+</button>
            <button class="at-kucuk" data-e="sigdir">Sığdır</button>
            <span class="at-ayrac"></span>
            <label class="at-boyut">G <input id="at-gen" type="number" min="8" max="600" step="1" title="Genişlik. Harita dışına boyarsan kendiliğinden büyür."></label>
            <label class="at-boyut">Y <input id="at-yuk" type="number" min="6" max="200" step="1" title="Yükseklik. Harita dışına boyarsan kendiliğinden büyür."></label>
            <button class="at-kucuk" data-e="boyut">Uygula</button>
          </div>
          <div class="at-tuval-kap"><canvas id="at-tuval" tabindex="0" aria-label="Bölüm ızgarası"></canvas></div>
          <div class="at-altbilgi"><span id="at-imlec"></span><span id="at-dogrulama"></span></div>
        </main>
        <aside class="at-yan">
          <section class="at-kutu"><h3>Fırça ayarları</h3><div id="at-firca-ayari"></div></section>
          <section class="at-kutu"><h3>Toplu araçlar <span id="at-secim-sayi" class="at-rozet">0</span></h3>
            <div class="at-toplu">
              <label class="at-mini">Adet <input id="at-adet" type="number" min="1" max="80" value="3"></label>
              <label class="at-mini">Yön <select id="at-toplu-yon"><option value="h">Yatay</option><option value="v">Dikey</option></select></label>
              <label class="at-mini">Aralık <input id="at-aralik" type="number" min="0" max="20" value="1"></label>
            </div>
            <div class="at-btn-sira">
              <button class="at-kucuk" data-e="toplu-ekle" title="İmlecin olduğu yerden seçili fırçayla çoğalt">İmleçten ekle</button>
              <button class="at-kucuk" data-e="alan-doldur" title="Seçili alanı fırçayla doldur">Alanı doldur</button>
            </div>
            <div class="at-btn-sira">
              <button class="at-kucuk" data-e="secim-kopyala" title="Seçileni kopyala (Ctrl+C)">Kopyala</button>
              <button class="at-kucuk" data-e="secim-yapistir" title="Panodan yapıştır (Ctrl+V)">Yapıştır</button>
              <button class="at-kucuk" data-e="cogalt" title="Seçileni bir kare sağa/aşağı çoğalt">Çoğalt</button>
            </div>
            <div class="at-btn-sira">
              <button class="at-kucuk" data-e="secimi-sil">Seçileni sil</button>
              <button class="at-kucuk" data-e="secimi-temizle">Seçimi temizle</button>
            </div>
          </section>
          <section class="at-kutu"><h3>Sınır</h3>
            <p class="at-bos">Harita dışına boyarsan tuval o yöne doğru kendiliğinden büyür. Görünür sınırı “Sınır duvarı” ile çiz; sonra dışını gizle. Gizlenen dış alan görünmez ama katıdır; harita artık dört köşe görünmez.</p>
            <div class="at-btn-sira">
              <button class="at-kucuk" data-e="sinir-cerceve" title="Haritanın dört kenarını kaya ile çevir">Dış çerçeve</button>
              <button class="at-kucuk" data-e="sinir-alan" title="Seçili alanın yalnız kenarlarını kaya yap">Alanın çevresi</button>
            </div>
            <div class="at-btn-sira">
              <button class="at-kucuk" data-e="sinir-doldur" title="Seçili alanın dışını ya da kapalı duvarın dışını görünmez sınıra çevir">Dışını gizle</button>
            </div>
          </section>
          <section class="at-kutu"><h3>Seçili <span id="at-secili-sayi" class="at-rozet" hidden>0</span></h3><div id="at-nesne"><p class="at-bos">Sol: fırça seç · sürükle: boya · sağ tık: sil · tekerlek: yakınlaş · Alt+sürükle: kaydır.</p></div></section>
          <section class="at-kutu"><h3>Bölümdeki nesneler <span id="at-sayi" class="at-rozet">0</span></h3><div id="at-liste"></div></section>
          <section class="at-kutu at-kitaplik-kutu"><h3>Kitaplık</h3><div id="at-kitaplik"></div></section>
        </aside>
      </div>
      <div id="at-toast" class="at-toast" hidden role="status"></div>
      <div id="at-paylas" class="at-paylas" hidden>
        <div class="at-paylas-kart">
          <header><h3>Bölümü paylaş</h3><button class="at-kucuk" data-e="paylas-kapat">✕</button></header>
          <p>Bu metni kopyala; arkadaşın “İçe al” ile yapıştırıp aynı bölümü oynayabilir.</p>
          <textarea id="at-paylas-metin" spellcheck="false" aria-label="Bölüm JSON'u"></textarea>
          <div class="at-paylas-alt">
            <button class="at-dugme at-test" data-e="kopyala">Kopyala</button>
            <button class="at-dugme" data-e="ice-al">İçe al</button>
          </div>
        </div>
      </div>`;
    return el;
  }

  get gen(): number { return this.bolum.harita[0]?.length ?? 0; }
  get yuk(): number { return this.bolum.harita.length; }
  /** geriye dönük kolaylık: birincil seçim; atama tek seçime indirger */
  private get secim(): Secim | null { return this.secimler[0] ?? null; }
  private set secim(v: Secim | null) { this.secimler = v ? [v] : []; }

  /** fırça yardımcısı: diziye yeni düzenek ekler (mekanik alanları “mekanik.ad” ile) */
  ekle(yol: string, veri: Record<string, unknown>): void {
    const dizi = yol.startsWith('mekanik.')
      ? mekanikDizi(this.bolum, yol.slice(8))
      : (((this.bolum as unknown as Record<string, Record<string, unknown>[]>)[yol] ??= []));
    const f = FIRCA_HARITA.get(this.fircaId);
    const varsayilan = f ? this.fircaVarsayilan[f.id] : undefined;
    if (varsayilan) Object.assign(veri, varsayilan);
    dizi.push(veri);
    this.sonYol = yol;
    if (this.sessiz) return;
    this.secim = { tur: yol, nesne: veri, dizi, etiket: this.etiket(yol) };
    this.kirli(); this.nesneCiz(); this.listeCiz();
    // çizimi bir sonraki karede tazele
    requestAnimationFrame(() => this.ciz());
  }

  private secimEkle(s: Secim, ekle: boolean): void {
    const i = this.secimler.findIndex((x) => x.nesne === s.nesne && x.tur === s.tur);
    if (ekle) {
      if (i >= 0) this.secimler.splice(i, 1);
      else this.secimler.push(s);
    } else this.secimler = [s];
    this.nesneCiz(); this.listeCiz(); this.ciz();
  }

  private secimlerTemizle(): void {
    this.secimler = [];
    this.hucreSecim.clear();
    this.nesneCiz(); this.listeCiz(); this.ciz();
  }

  private olaylar(): void {
    const q = <T extends HTMLElement = HTMLElement>(s: string) => this.kok.querySelector(s) as T;
    q('#at-ara').addEventListener('input', () => this.fircalariCiz());
    q('#at-ad').addEventListener('input', (e) => { this.bolum.ad = (e.target as HTMLInputElement).value || 'Adsız Bölüm'; this.kirli(); });
    q('#at-tema').addEventListener('change', (e) => { this.bolum.tema = (e.target as HTMLSelectElement).value as Tema; this.kirli(); });
    q('#at-can').addEventListener('change', (e) => { this.bolum.can = Number((e.target as HTMLSelectElement).value); this.kirli(); });
    q('#at-karanlik').addEventListener('change', (e) => { this.bolum.karanlik = (e.target as HTMLInputElement).checked; this.kirli(); });
    q('#at-fircalar').addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-f]');
      if (!b) return;
      this.fircaId = b.dataset.f!;
      if (this.arac !== 'boya') this.aracSec('boya');
      this.fircalariCiz();
      this.fircaAyariCiz();
    });
    this.kok.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-e]');
      if (b) { void this.eylem(b.dataset.e!); return; }
      const t = (e.target as HTMLElement).closest<HTMLElement>('[data-tool]');
      if (t) { this.aracSec(t.dataset.tool as 'boya' | 'silgi' | 'sec' | 'alan'); return; }
      const n = (e.target as HTMLElement).closest<HTMLElement>('[data-nesne]');
      if (n) { this.nesneSec(n.dataset.nesne!, Number(n.dataset.i)); return; }
      const k = (e.target as HTMLElement).closest<HTMLElement>('[data-kitap]');
      if (k) { this.kitapAc(k.dataset.kitap!); return; }
      const sil = (e.target as HTMLElement).closest<HTMLElement>('[data-kitap-sil]');
      if (sil) { this.kitapSil(sil.dataset.kitapSil!); return; }
    });
    this.tuval.addEventListener('pointerdown', (e) => this.tuvalBas(e));
    this.tuval.addEventListener('pointermove', (e) => this.tuvalHareket(e));
    this.tuval.addEventListener('pointerup', (e) => this.tuvalBitir(e));
    this.tuval.addEventListener('pointercancel', (e) => this.tuvalBitir(e));
    this.tuval.addEventListener('pointerleave', () => { if (!this.surukle) { this.imlec = null; this.ciz(); } });
    this.tuval.addEventListener('contextmenu', (e) => e.preventDefault());
    this.tuval.addEventListener('wheel', (e) => this.tekerlek(e), { passive: false });
    this.kok.addEventListener('keydown', (e) => this.tus(e));
    new ResizeObserver(() => { if (!this.kok.hidden) { this.boyutlandir(); this.ciz(); } }).observe(this.kok.querySelector('.at-tuval-kap')!);
  }

  private tus(e: KeyboardEvent): void {
    const h = e.target as HTMLElement;
    if (h instanceof HTMLInputElement || h instanceof HTMLTextAreaElement || h instanceof HTMLSelectElement) return;
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && e.key.toLowerCase() === 'z') { e.preventDefault(); void this.eylem(e.shiftKey ? 'ileri' : 'geri'); return; }
    if (ctrl && e.key.toLowerCase() === 'y') { e.preventDefault(); void this.eylem('ileri'); return; }
    if (ctrl && e.key.toLowerCase() === 's') { e.preventDefault(); void this.eylem('kaydet'); return; }
    if (ctrl && e.key.toLowerCase() === 'a') { e.preventDefault(); void this.eylem('tumu'); return; }
    if (ctrl && e.key.toLowerCase() === 'c') { e.preventDefault(); this.secimiKopyala(); return; }
    if (ctrl && e.key.toLowerCase() === 'v') { e.preventDefault(); this.yapistir(); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { if (this.secim || this.hucreSecim.size) { e.preventDefault(); this.secimiSil(); } return; }
    if (e.key === 'Escape') { if (this.secim || this.hucreSecim.size) this.secimlerTemizle(); else this.kapat(); return; }
    if (e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); this.aracSec(this.arac === 'sec' ? 'boya' : 'sec'); return; }
    const yon = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (yon && this.secim) {
      e.preventDefault();
      this.yigin.push(JSON.stringify(this.bolum));
      const gorulen = new Set<object>();
      for (const s of this.secimler) {
        if (gorulen.has(s.nesne)) continue;
        gorulen.add(s.nesne);
        this.nesneKaydir(s.nesne, yon[0], yon[1]);
      }
      this.kirli(); this.nesneCiz(); this.ciz();
    }
  }

  private async eylem(ad: string): Promise<void> {
    switch (ad) {
      case 'yeni': this.yeni(); break;
      case 'kaydet': this.kaydet(); break;
      case 'test': this.testEt(); break;
      case 'onayla': this.onayla(); break;
      case 'paylas': this.paylasAc(); break;
      case 'paylas-kapat': (this.kok.querySelector('#at-paylas') as HTMLElement).hidden = true; break;
      case 'kopyala': await this.kopyala(); break;
      case 'ice-al': this.iceAl(); break;
      case 'geri': this.geri(); break;
      case 'ileri': this.ileriAl(); break;
      case 'kucult': this.yakinlastir(1 / 1.15); break;
      case 'buyut': this.yakinlastir(1.15); break;
      case 'sigdir': this.sigdir(); break;
      case 'boyut': this.boyutUygula(); break;
      case 'tumu': this.tumunuSec(); break;
      case 'secimi-sil': this.secimiSil(); break;
      case 'secimi-temizle': this.secimlerTemizle(); break;
      case 'secim-kopyala': this.secimiKopyala(); break;
      case 'secim-yapistir': this.yapistir(); break;
      case 'cogalt': this.cogalt(); break;
      case 'toplu-ekle': this.topluEkle(); break;
      case 'alan-doldur': this.alanDoldur(); break;
      case 'sinir-cerceve': this.sinirCerceve(); break;
      case 'sinir-alan': this.sinirAlan(); break;
      case 'sinir-doldur': this.sinirDoldur(); break;
      case 'kapat': this.kapat(); break;
    }
  }

  /* ------------------------------ kitap ------------------------------ */
  private kitaplikOku(): void {
    try {
      const v = JSON.parse(localStorage.getItem(DEPO) || '');
      if (Array.isArray(v?.bolumler)) this.kitaplik = v.bolumler.filter((b: OzelBolum) => b && Array.isArray(b.harita));
    } catch { /* ilk açılış */ }
  }

  private kitaplikYaz(): void {
    try { localStorage.setItem(DEPO, JSON.stringify({ surum: 1, bolumler: this.kitaplik })); } catch { /* gizli kip */ }
  }

  private yeni(): void {
    if (!confirm('Yeni bölüm açılsın mı? Kaydedilmemiş değişiklikler kaybolur.')) return;
    this.bolum = yeniBolum();
    this.secim = null;
    this.kayitli = false;
    this.yigin = []; this.ileriYigin = [];
    this.formDoldur(); this.nesneCiz(); this.listeCiz(); this.boyutlandir(); this.sigdir(); this.ciz();
    this.bildir('Yeni bölüm hazır. Başlangıç ve kapılar yerleştirildi.', 2600);
  }

  private kaydet(sessiz = false): void {
    this.bolum.atolye = { ...(this.bolum.atolye ?? {}), guncelleme: Date.now() };
    const i = this.kitaplik.findIndex((b) => b.id === this.bolum.id);
    if (i >= 0) this.kitaplik[i] = kopyala(this.bolum);
    else this.kitaplik.unshift(kopyala(this.bolum));
    this.kayitli = true;
    this.kitaplikYaz();
    this.kitaplikCiz();
    if (!sessiz) this.bildir('Kaydedildi. Kitaplıktan yeniden açabilirsin.', 2200);
  }

  private kitapAc(id: string): void {
    const b = this.kitaplik.find((x) => x.id === id);
    if (!b) return;
    if (b.id !== this.bolum.id && !confirm(`“${b.ad}” açılsın mı? Kaydedilmemiş değişiklikler kaybolur.`)) return;
    this.bolum = kopyala(b);
    this.secim = null;
    this.kayitli = true;
    this.yigin = []; this.ileriYigin = [];
    this.formDoldur(); this.nesneCiz(); this.listeCiz(); this.sigdir(); this.ciz();
    this.bildir(`“${b.ad}” açıldı.`, 1600);
  }

  private kitapSil(id: string): void {
    const b = this.kitaplik.find((x) => x.id === id);
    if (!b || !confirm(`“${b.ad}” silinsin mi?`)) return;
    this.kitaplik = this.kitaplik.filter((x) => x.id !== id);
    this.kitaplikYaz();
    this.kitaplikCiz();
    if (id === this.bolum.id) { this.bolum = yeniBolum(); this.formDoldur(); this.nesneCiz(); this.listeCiz(); this.ciz(); }
    this.bildir('Bölüm silindi.', 1600);
  }

  private kitaplikCiz(): void {
    const kap = this.kok.querySelector('#at-kitaplik') as HTMLElement;
    if (!this.kitaplik.length) { kap.innerHTML = '<p class="at-bos">Henüz kayıtlı bölüm yok. “Kaydet” ile başla.</p>'; return; }
    kap.innerHTML = '';
    for (const b of this.kitaplik.slice().sort((a, c) => (c.atolye?.guncelleme ?? 0) - (a.atolye?.guncelleme ?? 0))) {
      const d = document.createElement('div');
      d.className = 'at-kitap' + (b.id === this.bolum.id ? ' secik' : '');
      const durum = b.atolye?.onayli ? '<b class="at-rozet ok">Onaylı</b>' : b.atolye?.testEdildi ? '<b class="at-rozet">Test edildi</b>' : '';
      d.innerHTML = `<button class="at-kitap-ad" data-kitap="${b.id}"><span></span><small>${b.harita[0]?.length ?? 0}×${b.harita.length} · ${TEMA_ADI[b.tema] ?? b.tema}</small></button>${durum}<button class="at-kitap-sil" data-kitap-sil="${b.id}" aria-label="Sil">✕</button>`;
      d.querySelector('.at-kitap-ad span')!.textContent = b.ad;
      kap.appendChild(d);
    }
  }

  /* ------------------------------ form ------------------------------ */
  private formDoldur(): void {
    const $ = <T extends HTMLElement = HTMLElement>(s: string) => this.kok.querySelector(s) as T;
    ($('#at-ad') as HTMLInputElement).value = this.bolum.ad;
    ($('#at-tema') as HTMLSelectElement).value = this.bolum.tema;
    ($('#at-can') as HTMLSelectElement).value = String(this.bolum.can ?? 1);
    ($('#at-karanlik') as HTMLInputElement).checked = !!this.bolum.karanlik;
    ($('#at-gen') as HTMLInputElement).value = String(this.gen);
    ($('#at-yuk') as HTMLInputElement).value = String(this.yuk);
    this.onayDugme();
  }

  private onayDugme(): void {
    const b = (this.kok.querySelector('[data-e="onayla"]') as HTMLButtonElement);
    b.disabled = !this.bolum.atolye?.testEdildi || !!this.bolum.atolye?.onayli;
    b.textContent = this.bolum.atolye?.onayli ? '✔ Onaylı' : '✔ Onayla';
    const d = this.kok.querySelector('#at-durum') as HTMLElement;
    if (d) {
      const a = this.bolum.atolye;
      d.textContent = a?.onayli ? 'Onaylı bölüm — paylaşmaya hazır.' : a?.testEdildi ? 'Test başarılı — şimdi onayla.' : 'Kendi bölümünü çiz, test et, arkadaşlarınla paylaş.';
      d.classList.toggle('at-durum-iyi', !!a?.onayli);
    }
  }

  private kirli(): void {
    // içerik değiştiyse eski test/onay geçersizdir; yeniden test edilmeden onaylanamaz
    const a = this.bolum.atolye;
    if (a?.testEdildi || a?.onayli) this.bolum.atolye = { ...a, testEdildi: false, onayli: false };
    if (this.kayitli) { clearTimeout(this.kayitZaman); this.kayitZaman = window.setTimeout(() => this.kaydet(true), 350); }
    this.onayDugme();
    clearTimeout(this.dogrulamaZaman);
    this.dogrulamaZaman = window.setTimeout(() => this.dogrulaCiz(), 220);
  }

  /* ------------------------------ palet ------------------------------ */
  private fircalariCiz(): void {
    const ara = ((this.kok.querySelector('#at-ara') as HTMLInputElement).value || '').toLocaleLowerCase('tr');
    const kap = this.kok.querySelector('#at-fircalar') as HTMLElement;
    kap.innerHTML = '';
    let sonGrup = '';
    for (const f of FIRCALAR) {
      if (ara && !(f.ad + ' ' + f.grup + ' ' + (f.ipucu ?? '')).toLocaleLowerCase('tr').includes(ara)) continue;
      if (f.grup !== sonGrup) {
        sonGrup = f.grup;
        const h = document.createElement('p');
        h.className = 'at-grup';
        h.textContent = f.grup;
        kap.appendChild(h);
      }
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'at-firca' + (this.fircaId === f.id ? ' secik' : '');
      b.dataset.f = f.id;
      b.title = f.ad + (f.ipucu ? ' — ' + f.ipucu : '');
      b.innerHTML = `<span class="at-firca-simge" style="${f.renk ? `color:${f.renk}` : ''}">${f.simge}</span><span class="at-firca-ad">${f.ad}</span>`;
      kap.appendChild(b);
    }
    if (!kap.children.length) kap.innerHTML = '<p class="at-bos">Eşleşen fırça yok.</p>';
  }

  private aracSec(a: 'boya' | 'silgi' | 'sec' | 'alan'): void {
    this.arac = a;
    this.kok.querySelectorAll<HTMLElement>('[data-tool]').forEach((b) => b.classList.toggle('secik', b.dataset.tool === a));
    this.tuval.style.cursor = a === 'sec' ? 'default' : 'crosshair';
  }

  /* ------------------------------ çizim ------------------------------ */
  private boyutlandir(): void {
    const kap = this.kok.querySelector('.at-tuval-kap') as HTMLElement;
    const r = kap.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.tuval.width = Math.max(2, Math.floor(r.width * dpr));
    this.tuval.height = Math.max(2, Math.floor(r.height * dpr));
    this.tuval.style.width = r.width + 'px';
    this.tuval.style.height = r.height + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private hucreBoyu(): number { return Math.max(2, Math.min(46, 26 * this.zoom)); }

  private dunyaX(ekranX: number, cs: number): number { return Math.floor((ekranX - this.panX) / cs); }
  private dunyaY(ekranY: number, cs: number): number { return Math.floor((ekranY - this.panY) / cs); }

  private sigdir(): void {
    const kap = this.kok.querySelector('.at-tuval-kap') as HTMLElement;
    const r = kap.getBoundingClientRect();
    if (!r.width || !r.height) return;
    this.zoom = Math.max(0.05, Math.min(1.6, Math.min((r.width - 48) / (this.gen * 26), (r.height - 48) / (this.yuk * 26))));
    const cs = this.hucreBoyu();
    this.panX = Math.max(8, (r.width - this.gen * cs) / 2);
    this.panY = Math.max(8, (r.height - this.yuk * cs) / 2);
    this.ciz();
  }

  private yakinlastir(k: number): void {
    const kap = this.kok.querySelector('.at-tuval-kap') as HTMLElement;
    const r = kap.getBoundingClientRect();
    const mx = r.width / 2, my = r.height / 2;
    const eski = this.hucreBoyu();
    this.zoom = Math.max(0.05, Math.min(3.2, this.zoom * k));
    const yeni = this.hucreBoyu();
    this.panX = mx - (mx - this.panX) * (yeni / eski);
    this.panY = my - (my - this.panY) * (yeni / eski);
    this.ciz();
  }

  private tekerlek(e: WheelEvent): void {
    e.preventDefault();
    const r = this.tuval.getBoundingClientRect();
    const mx = e.clientX - r.left, my = e.clientY - r.top;
    const eski = this.hucreBoyu();
    const k = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    this.zoom = Math.max(0.05, Math.min(3.2, this.zoom * k));
    const yeni = this.hucreBoyu();
    this.panX = mx - (mx - this.panX) * (yeni / eski);
    this.panY = my - (my - this.panY) * (yeni / eski);
    this.ciz();
  }

  private dongu = (t: number): void => {
    if (this.kok.hidden) return;
    this.zaman = t;
    this.ciz();
    this.raf = requestAnimationFrame(this.dongu);
  };

  private ciz(): void {
    const r = this.tuval.getBoundingClientRect();
    const G = this.tuval.width / (window.devicePixelRatio || 1), Y = this.tuval.height / (window.devicePixelRatio || 1);
    if (!G || !Y) return;
    const cs = this.hucreBoyu();
    const ctx = this.ctx;
    ctx.save();
    ctx.clearRect(0, 0, G, Y);
    const arka = ctx.createLinearGradient(0, 0, 0, Y);
    arka.addColorStop(0, '#0d0908');
    arka.addColorStop(1, '#080605');
    ctx.fillStyle = arka;
    ctx.fillRect(0, 0, G, Y);
    // tema dokusu
    ctx.globalAlpha = 0.10;
    ctx.fillStyle = TEMA_RENK[this.bolum.tema] ?? '#2f6b45';
    ctx.fillRect(0, 0, G, Y);
    ctx.globalAlpha = 1;

    // ızgara sınırı
    const x0 = Math.max(0, this.dunyaX(0, cs) - 1);
    const x1 = Math.min(this.gen - 1, this.dunyaX(G, cs) + 1);
    const y0 = Math.max(0, this.dunyaY(0, cs) - 1);
    const y1 = Math.min(this.yuk - 1, this.dunyaY(Y, cs) + 1);
    const sal = Math.sin(this.zaman / 480) * 0.5 + 0.5;

    for (let y = y0; y <= y1; y++) {
      const satir = this.bolum.harita[y] ?? '';
      for (let x = x0; x <= x1; x++) {
        const c = satir[x] ?? '.';
        if (c === 'x') continue; // dış: oyun motorunda görünmez
        ctx.fillStyle = '#120d0b';
        ctx.fillRect(this.panX + x * cs, this.panY + y * cs, cs, cs);
        this.hucreCiz(ctx, c, x, y, cs, sal);
      }
    }

    // nesneler
    for (const n of this.nesneler()) if (n.gorunur) this.nesneCizTuval(ctx, n, cs);

    // ızgara çizgileri: yalnız görünür (dış olmayan) hücrelerde
    if (cs >= 12) {
      ctx.strokeStyle = 'rgba(255, 235, 220, 0.055)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      const gorunur = (x: number, y: number) => {
        if (x < 0 || y < 0 || x >= this.gen || y >= this.yuk) return false;
        return (this.bolum.harita[y]?.[x] ?? '.') !== 'x';
      };
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          if (!gorunur(x, y)) continue;
          const px = this.panX + x * cs + 0.5, py = this.panY + y * cs + 0.5;
          ctx.moveTo(px, py); ctx.lineTo(px + cs, py);
          ctx.moveTo(px, py); ctx.lineTo(px, py + cs);
          if (!gorunur(x + 1, y)) { ctx.moveTo(px + cs, py); ctx.lineTo(px + cs, py + cs); }
          if (!gorunur(x, y + 1)) { ctx.moveTo(px, py + cs); ctx.lineTo(px + cs, py + cs); }
        }
      }
      ctx.stroke();
    }

    // seçim: hücre alanı
    if (this.hucreSecim.size) {
      ctx.fillStyle = 'rgba(255, 178, 87, 0.16)';
      ctx.strokeStyle = '#ffb257';
      ctx.lineWidth = 1.5;
      for (const anahtar of this.hucreSecim) {
        const [x, y] = anahtar.split(',').map(Number);
        ctx.fillRect(this.panX + x * cs, this.panY + y * cs, cs, cs);
        ctx.strokeRect(this.panX + x * cs + 1, this.panY + y * cs + 1, cs - 2, cs - 2);
      }
    }
    // seçim: nesneler
    if (this.secimler.length) {
      const secili = new Set(this.secimler.map((s) => s.nesne));
      ctx.strokeStyle = '#ffb257';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      for (const n of this.nesneler()) {
        if (!secili.has(n.nesne) || !n.gorunur) continue;
        ctx.strokeRect(this.panX + n.bx * cs, this.panY + n.by * cs, Math.max(cs, n.bw * cs), Math.max(cs, n.bh * cs));
      }
      ctx.setLineDash([]);
      const tek = this.secimler.length === 1 ? this.secim : null;
      if (tek?.tur === 'hucre') {
        const x = Number(tek.nesne.x), y = Number(tek.nesne.y);
        ctx.strokeRect(this.panX + x * cs + 1, this.panY + y * cs + 1, cs - 2, cs - 2);
      }
    }
    // sürükleyerek alan seçimi
    if (this.alanBas && this.alanSon) {
      const [x0, y0] = this.alanBas, [x1, y1] = this.alanSon;
      const bx = Math.min(x0, x1), by = Math.min(y0, y1);
      const bw = Math.abs(x1 - x0) + 1, bh = Math.abs(y1 - y0) + 1;
      ctx.fillStyle = 'rgba(88, 201, 255, 0.14)';
      ctx.strokeStyle = '#58c9ff';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.fillRect(this.panX + bx * cs, this.panY + by * cs, bw * cs, bh * cs);
      ctx.strokeRect(this.panX + bx * cs, this.panY + by * cs, bw * cs, bh * cs);
      ctx.setLineDash([]);
    }

    // imleç
    if (this.imlec) {
      const [x, y] = this.imlec;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(this.panX + x * cs + 1, this.panY + y * cs + 1, cs - 2, cs - 2);
    }

    // harita sınırı yalnız görünür alanın çevresinde, hücre ızgarasından gelir
    ctx.restore();
    const z = this.kok.querySelector('#at-zoom');
    if (z) z.textContent = '%' + Math.round(this.zoom * 100);
  }

  private hucreCiz(ctx: CanvasRenderingContext2D, c: string, x: number, y: number, cs: number, sal: number): void {
    const px = this.panX + x * cs, py = this.panY + y * cs;
    const h = Math.max(4, cs * 0.14);
    if (c === '.' || c === 'x') return;
    if (c === 'L' || c === 'S' || c === 'Z') {
      const renk = c === 'L' ? ['#e05a24', '#8f2d10'] : c === 'S' ? ['#3fa9e0', '#174c78'] : ['#6cad45', '#2e5a24'];
      const g = ctx.createLinearGradient(px, py, px, py + cs);
      g.addColorStop(0, renk[0]); g.addColorStop(1, renk[1]);
      ctx.fillStyle = g; ctx.fillRect(px, py, cs, cs);
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= 4; i++) {
        const xx = px + (i / 4) * cs;
        const yy = py + cs * 0.28 + Math.sin(sal * Math.PI * 2 + i + x) * cs * 0.05;
        if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
      }
      ctx.stroke();
      return;
    }
    if (c === 'F') {
      ctx.fillStyle = 'rgba(255, 110, 40, 0.22)'; ctx.fillRect(px, py, cs, cs);
      ctx.fillStyle = '#ff7a2f';
      for (let i = 0; i < 3; i++) {
        const bx = px + cs * (0.25 + i * 0.25), by = py + cs * (0.78 - (i % 2) * 0.16);
        ctx.beginPath(); ctx.moveTo(bx, by - cs * 0.42); ctx.quadraticCurveTo(bx + cs * 0.16, by - cs * 0.12, bx, by); ctx.quadraticCurveTo(bx - cs * 0.16, by - cs * 0.12, bx, by - cs * 0.42); ctx.fill();
      }
      return;
    }
    if (c === '#') {
      ctx.fillStyle = '#2c211c'; ctx.fillRect(px, py, cs, cs);
      ctx.fillStyle = '#4c382d'; ctx.fillRect(px, py, cs, h);
      ctx.fillStyle = 'rgba(0,0,0,0.20)'; ctx.fillRect(px, py + cs - h, cs, h);
      if (cs > 18) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(px + cs * 0.2, py + cs * 0.45, cs * 0.25, cs * 0.12); }
      return;
    }
    const renk = TILE_RENK[c];
    if (c === 'K' || c === 'D') {
      ctx.save();
      ctx.translate(px + cs / 2, py + cs / 2);
      ctx.fillStyle = c === 'K' ? '#ff8f3c' : '#58c9ff';
      ctx.shadowColor = c === 'K' ? 'rgba(255,120,40,.8)' : 'rgba(60,180,255,.8)';
      ctx.shadowBlur = cs * 0.35;
      if (c === 'K') { ctx.beginPath(); ctx.arc(0, 0, cs * 0.3, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.beginPath(); ctx.moveTo(0, -cs * 0.34); ctx.bezierCurveTo(cs * 0.28, -cs * 0.02, cs * 0.2, cs * 0.3, 0, cs * 0.34); ctx.bezierCurveTo(-cs * 0.2, cs * 0.3, -cs * 0.28, -cs * 0.02, 0, -cs * 0.34); ctx.fill(); }
      ctx.restore();
      return;
    }
    if (c === 'r' || c === 'b') {
      ctx.save(); ctx.translate(px + cs / 2, py + cs / 2);
      ctx.fillStyle = c === 'r' ? '#ffb257' : '#7fdcff';
      ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = cs * 0.4;
      ctx.beginPath(); ctx.moveTo(0, -cs * 0.32); ctx.lineTo(cs * 0.24, 0); ctx.lineTo(0, cs * 0.32); ctx.lineTo(-cs * 0.24, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
      return;
    }
    if (c === 'f' || c === 'd') {
      const col = c === 'f' ? '#d97a2c' : '#58b6df';
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(px + cs * 0.14, py, cs * 0.72, cs);
      ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.5, cs * 0.08); ctx.strokeRect(px + cs * 0.14, py + 1, cs * 0.72, cs - 2);
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px + cs * 0.7, py + cs * 0.52, cs * 0.07, 0, Math.PI * 2); ctx.fill();
      return;
    }
    if (c === 'C') {
      ctx.fillStyle = '#5a3a1f'; ctx.fillRect(px + cs * 0.12, py + cs * 0.28, cs * 0.76, cs * 0.6);
      ctx.fillStyle = '#c9974a'; ctx.fillRect(px + cs * 0.12, py + cs * 0.28, cs * 0.76, cs * 0.18);
      ctx.fillStyle = '#ffd88a'; ctx.fillRect(px + cs * 0.44, py + cs * 0.52, cs * 0.12, cs * 0.16);
      return;
    }
    if (c === 'B' || c === 'T' || c === 'k' || c === 'I') {
      const col = c === 'B' ? ['#a9733f', '#6f4624'] : c === 'T' ? ['#8d8d8d', '#575757'] : c === 'I' ? ['#a8e4f4', '#5aa8c8'] : ['#8a5a32', '#55351c'];
      ctx.fillStyle = col[0]; ctx.fillRect(px + cs * 0.1, py + cs * (c === 'k' ? 0.62 : 0.18), cs * 0.8, cs * (c === 'k' ? 0.26 : 0.66));
      ctx.fillStyle = col[1]; ctx.fillRect(px + cs * 0.1, py + cs * (c === 'k' ? 0.82 : 0.76), cs * 0.8, cs * 0.08);
      return;
    }
    if (c === 'V') {
      ctx.fillStyle = '#5c6a6a'; ctx.fillRect(px + cs * 0.2, py + cs * 0.65, cs * 0.6, cs * 0.22);
      ctx.strokeStyle = 'rgba(200,240,240,0.6)'; ctx.lineWidth = Math.max(1, cs * 0.06);
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(px + cs * (0.32 + i * 0.18), py + cs * 0.58); ctx.quadraticCurveTo(px + cs * (0.4 + i * 0.18), py + cs * 0.34, px + cs * (0.32 + i * 0.18), py + cs * 0.12); ctx.stroke(); }
      return;
    }
    if (c === 'M' || c === 'N') {
      ctx.fillStyle = c === 'M' ? '#8d4ac0' : '#c04a86';
      ctx.beginPath(); ctx.arc(px + cs / 2, py + cs * 0.55, cs * 0.28, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(px + cs * 0.4, py + cs * 0.5, cs * 0.05, 0, Math.PI * 2); ctx.arc(px + cs * 0.6, py + cs * 0.5, cs * 0.05, 0, Math.PI * 2); ctx.fill();
      return;
    }
    if (c === 't' || c === 'u') {
      ctx.fillStyle = '#6a5236'; ctx.fillRect(px + cs * 0.45, py + cs * 0.5, cs * 0.1, cs * 0.35);
      ctx.fillStyle = c === 't' ? '#ffcf6b' : '#5a5048';
      ctx.beginPath(); ctx.ellipse(px + cs * 0.5, py + cs * 0.42, cs * 0.12, cs * 0.18, 0, 0, Math.PI * 2); ctx.fill();
      return;
    }
    if ('12345678'.includes(c)) {
      const kol = Number(c) >= 5;
      ctx.fillStyle = kol ? '#4c3b62' : '#4a3b22';
      ctx.fillRect(px + cs * 0.22, py + cs * 0.55, cs * 0.56, cs * 0.26);
      ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(px + cs * 0.22, py + cs * 0.55, cs * 0.56, cs * 0.06);
      ctx.fillStyle = '#e0c9a0'; ctx.font = `700 ${Math.max(8, cs * 0.34)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(c, px + cs / 2, py + cs * 0.68);
      return;
    }
    if (renk) {
      ctx.fillStyle = renk; ctx.globalAlpha = 0.7; ctx.fillRect(px + cs * 0.2, py + cs * 0.2, cs * 0.6, cs * 0.6); ctx.globalAlpha = 1;
    }
  }

  private nesneCizTuval(ctx: CanvasRenderingContext2D, n: NesneKaydi, cs: number): void {
    const x = this.panX + n.bx * cs, y = this.panY + n.by * cs;
    const w = Math.max(cs, n.bw * cs), h = Math.max(cs * 0.5, n.bh * cs);
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = n.renk;
    ctx.fillRect(x, y, w, h);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = n.renk;
    ctx.lineWidth = Math.max(1.5, cs * 0.06);
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    // çizgi düzenekleri
    if (n.tur === 'halatlar') {
      const n2 = n.nesne as Record<string, number>;
      ctx.beginPath(); ctx.moveTo(this.panX + (n2.ax ?? 0) * cs + cs / 2, this.panY + (n2.ay ?? 0) * cs); ctx.lineTo(x + w / 2, y); ctx.stroke();
    }
    if (n.tur === 'makaralar') {
      const n2 = n.nesne as Record<string, number>;
      ctx.beginPath(); ctx.arc(this.panX + (n2.ax ?? 0) * cs + cs / 2, this.panY + (n2.ay ?? 0) * cs - cs * 0.3, cs * 0.22, 0, Math.PI * 2); ctx.stroke();
    }
    if (n.tur === 'isinlanmalar') {
      const n2 = n.nesne as Record<string, number>;
      ctx.beginPath(); ctx.arc(this.panX + (n2.ax ?? 0) * cs + cs / 2, this.panY + (n2.ay ?? 0) * cs + cs / 2, cs * 0.3, 0, Math.PI * 2);
      ctx.moveTo(this.panX + (n2.bx ?? 0) * cs + cs * 0.8, this.panY + (n2.by ?? 0) * cs + cs / 2);
      ctx.arc(this.panX + (n2.bx ?? 0) * cs + cs / 2, this.panY + (n2.by ?? 0) * cs + cs / 2, cs * 0.3, 0, Math.PI * 2); ctx.stroke();
    }
    if (cs >= 16) {
      ctx.fillStyle = '#fff7ec';
      ctx.font = `600 ${Math.max(8, cs * 0.27)}px 'Plus Jakarta Sans', sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (w > cs * 1.3) ctx.fillText(n.etiket, x + w / 2, y + h / 2);
    }
    ctx.restore();
  }

  /* ------------------------------ giriş ------------------------------ */
  private hucreKonum(e: PointerEvent): [number, number] {
    const r = this.tuval.getBoundingClientRect();
    const cs = this.hucreBoyu();
    return [this.dunyaX(e.clientX - r.left, cs), this.dunyaY(e.clientY - r.top, cs)];
  }

  private tuvalBas(e: PointerEvent): void {
    this.tuval.setPointerCapture(e.pointerId);
    this.tuval.focus();
    const [x, y] = this.hucreKonum(e);
    this.alanEkle = e.shiftKey || e.ctrlKey || e.metaKey;
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      this.surukle = 'kaydir';
      this.baslangicSurukle = { x: e.clientX, y: e.clientY, panX: this.panX, panY: this.panY };
      return;
    }
    if (this.arac === 'sec' || this.arac === 'alan') {
      this.surukle = this.arac;
      this.alanBas = [x, y];
      this.alanSon = [x, y];
      this.ciz();
      return;
    }
    this.yigin.push(JSON.stringify(this.bolum));
    if (this.yigin.length > 50) this.yigin.shift();
    this.ileriYigin = [];
    this.surukle = this.arac === 'silgi' || e.button === 2 ? 'silgi' : 'boya';
    this.boya(x, y);
    this.sonHucre = [x, y];
  }

  private tuvalHareket(e: PointerEvent): void {
    const [x, y] = this.hucreKonum(e);
    this.imlec = [x, y];
    const disarida = x < 0 || y < 0 || x >= this.gen || y >= this.yuk;
    const bilgi = this.kok.querySelector('#at-imlec');
    if (bilgi) {
      const c = !disarida ? (this.bolum.harita[y]?.[x] ?? '.') : '—';
      const ad = disarida ? 'dışarıda' : c === '#' ? 'Kaya' : c === 'x' ? 'Dış (görünmez)' : c === '.' ? 'Boşluk' : c === 'L' ? 'Lav' : c === 'S' ? 'Su' : c === 'Z' ? 'Zehir' : c === 'F' ? 'Ateş perdesi' : c;
      bilgi.textContent = disarida ? 'Izgara dışı · boyarsan harita büyür' : `${x}, ${y} · ${ad}`;
    }
    if (this.surukle === 'kaydir' && this.baslangicSurukle) {
      this.panX = this.baslangicSurukle.panX + (e.clientX - this.baslangicSurukle.x);
      this.panY = this.baslangicSurukle.panY + (e.clientY - this.baslangicSurukle.y);
      this.ciz();
      return;
    }
    if (this.surukle === 'sec' || this.surukle === 'alan') {
      this.alanSon = [x, y];
      this.ciz();
      return;
    }
    if (!this.surukle) return;
    if (this.sonHucre && this.sonHucre[0] === x && this.sonHucre[1] === y) return;
    this.sonHucre = [x, y];
    if (this.surukle === 'boya' || this.surukle === 'silgi') this.boya(x, y);
  }

  private tuvalBitir(e: PointerEvent): void {
    try { this.tuval.releasePointerCapture(e.pointerId); } catch { /* zaten bırakıldı */ }
    const [x, y] = this.hucreKonum(e);
    if (this.surukle === 'sec' && this.alanBas) {
      const [bx, by] = this.alanBas;
      if (bx === x && by === y) this.hucreSec(x, y, this.alanEkle);
      else this.alanNesneSec(this.alanEkle);
    } else if (this.surukle === 'alan' && this.alanBas) {
      this.alanHucreSec(this.alanEkle);
    }
    this.surukle = null;
    this.sonHucre = null;
    this.baslangicSurukle = null;
    this.alanBas = null;
    this.alanSon = null;
    this.ciz();
  }

  private boya(x: number, y: number): void {
    if (this.arac === 'silgi' || this.surukle === 'silgi') {
      if (x >= 0 && y >= 0 && x < this.gen && y < this.yuk) this.hucreYaz(x, y, '.');
      return;
    }
    // serbest tuval: harita dışına boya → harita o yöne doğru büyür
    [x, y] = this.haritaBuyutNokta(x, y);
    if (x < 0 || y < 0 || x >= this.gen || y >= this.yuk) return;
    const f = FIRCA_HARITA.get(this.fircaId);
    if (!f) return;
    if (f.tur === 'boya' && f.ch) this.hucreYaz(x, y, f.ch);
    else if (f.tur === 'nesne') {
      f.kur?.(this, x, y);
      const dizi = this.diziBul(this.sonYol);
      const n = dizi?.[dizi.length - 1] as Record<string, unknown> | undefined;
      if (n) this.nesneKaplamaBuyut(n);
      this.kirli(); this.listeCiz(); this.nesneCiz();
    }
  }

  private hucreYaz(x: number, y: number, c: string, sessiz = false): void {
    if (x < 0 || y < 0 || x >= this.gen || y >= this.yuk) {
      // silme işlemi haritayı büyütmez; yalnızca boyama dışarı taşarsa büyüt
      if (c === '.') return;
      [x, y] = this.haritaBuyutNokta(x, y);
    }
    if (x < 0 || y < 0 || x >= this.gen || y >= this.yuk) return;
    if (c === 'K' || c === 'D') {
      const eski = c === 'K' ? 'K' : 'D';
      for (let yy = 0; yy < this.yuk; yy++) this.bolum.harita[yy] = this.bolum.harita[yy].split('').map((k) => (k === eski ? '.' : k)).join('');
    }
    const satir = this.bolum.harita[y].split('');
    satir[x] = c;
    this.bolum.harita[y] = satir.join('');
    if (!sessiz) this.kirli();
  }

  /* ------------------------------ seçim / nesne ------------------------------ */
  private hucreSec(x: number, y: number, ekle = false): void {
    for (const n of this.nesneler()) {
      if (n.gorunur && x >= n.bx && x < n.bx + Math.max(1, n.bw) && y >= n.by && y < n.by + Math.max(1, n.bh)) {
        if (!ekle) this.hucreSecim.clear();
        this.secimEkle({ tur: n.tur, nesne: n.nesne, dizi: n.dizi, etiket: n.etiket }, ekle);
        return;
      }
    }
    if (x < 0 || y < 0 || x >= this.gen || y >= this.yuk) return;
    if (!ekle) this.hucreSecim.clear();
    const c = this.bolum.harita[y][x];
    this.secim = { tur: 'hucre', nesne: { x, y, ch: c }, dizi: [], etiket: 'Hücre' };
    this.nesneCiz(); this.listeCiz(); this.ciz();
  }

  private alanDikdortgen(): [number, number, number, number] {
    const [x0, y0] = this.alanBas ?? [0, 0];
    const [x1, y1] = this.alanSon ?? [x0, y0];
    const bx = Math.max(0, Math.min(x0, x1)), by = Math.max(0, Math.min(y0, y1));
    const ex = Math.min(this.gen - 1, Math.max(x0, x1)), ey = Math.min(this.yuk - 1, Math.max(y0, y1));
    return [bx, by, Math.max(1, ex - bx + 1), Math.max(1, ey - by + 1)];
  }

  private alanDikdortgenBuyut(): [number, number, number, number] {
    const [x0, y0] = this.alanBas ?? [0, 0];
    const [x1, y1] = this.alanSon ?? [x0, y0];
    const [bx, by, ex, ey] = this.haritaAralikBuyut(x0, y0, x1, y1);
    return [bx, by, Math.max(1, ex - bx + 1), Math.max(1, ey - by + 1)];
  }

  private alanHucreSec(ekle: boolean): void {
    const [bx, by, bw, bh] = this.alanDikdortgenBuyut();
    if (!ekle) this.hucreSecim.clear();
    for (let y = by; y < by + bh; y++) for (let x = bx; x < bx + bw; x++) this.hucreSecim.add(x + ',' + y);
    this.secimler = [];
    this.nesneCiz(); this.listeCiz(); this.ciz();
  }

  private alanNesneSec(ekle: boolean): void {
    const [bx, by, bw, bh] = this.alanDikdortgenBuyut();
    const bulunan: Secim[] = [];
    for (const n of this.nesneler()) {
      if (!n.gorunur) continue;
      const nx = n.bx, ny = n.by, nw = Math.max(1, n.bw), nh = Math.max(1, n.bh);
      if (nx < bx + bw && nx + nw > bx && ny < by + bh && ny + nh > by) bulunan.push({ tur: n.tur, nesne: n.nesne, dizi: n.dizi, etiket: n.etiket });
    }
    if (!ekle) this.secimler = [];
    for (const s of bulunan) if (!this.secimler.some((x) => x.nesne === s.nesne && x.tur === s.tur)) this.secimler.push(s);
    this.hucreSecim.clear();
    this.nesneCiz(); this.listeCiz(); this.ciz();
    if (!bulunan.length) this.bildir('Bu alanda nesne yok. Hücre seçmek için “Alan” aracını kullan.', 2200);
  }

  private tumunuSec(): void {
    this.hucreSecim.clear();
    const gorulen = new Set<object>();
    this.secimler = [];
    for (const n of this.nesneler()) {
      if (!n.gorunur || gorulen.has(n.nesne)) continue;
      gorulen.add(n.nesne);
      this.secimler.push({ tur: n.tur, nesne: n.nesne, dizi: n.dizi, etiket: n.etiket });
    }
    this.nesneCiz(); this.listeCiz(); this.ciz();
    this.bildir(`${this.secimler.length} nesne seçildi.`, 1400);
  }

  private nesneSec(tur: string, i: number): void {
    const dizi = this.diziBul(tur);
    const n = dizi?.[i];
    if (!n) return;
    this.hucreSecim.clear();
    this.secim = { tur, nesne: n, dizi, etiket: this.etiket(tur) };
    this.nesneCiz(); this.listeCiz(); this.ciz();
  }

  private diziBul(tur: string): Record<string, unknown>[] | undefined {
    if (tur.startsWith('mekanik.')) return mekanikDizi(this.bolum, tur.slice(8));
    return (this.bolum as unknown as Record<string, Record<string, unknown>[]>)[tur];
  }

  private etiket(tur: string): string {
    const f = FIRCALAR.find((k) => k.id === tur || k.id === tur.replace('mekanik.', '') || k.id === tur.replace(/lar$|ler$/, ''));
    if (f) return f.ad;
    const m: Record<string, string> = {
      platformlar: 'Platform', plakalar: 'Basma plakası', kopruler: 'Kalkan köprü', halatlar: 'Asılı halat', makaralar: 'Makara', carklar: 'Çark',
      'mekanik.akintilar': 'Akıntı', 'mekanik.gelgitler': 'Gelgit', 'mekanik.buzlar': 'Donan su', 'mekanik.guverteler': 'Eğik güverte',
      'mekanik.korukler': 'Körük', 'mekanik.kukurtler': 'Kükürt', 'mekanik.kayalar': 'Düşen kaya', 'mekanik.kemikler': 'Kemik köprü',
      'mekanik.fenerler': 'Fener balığı', 'mekanik.kabarciklar': 'Hava kabarcığı', 'mekanik.bulutlar': 'Gölge bulutu',
      'mekanik.salonlar': 'Dönen salon', 'mekanik.surfler': 'Lav sörfü', 'mekanik.isinlanmalar': 'Işınlanma', 'mekanik.borular': 'Boru',
      'mekanik.miktaraslar': 'Mıknatıs', 'mekanik.sarmasiklar': 'Sarmaşık', 'mekanik.vagonlar': 'Vagon', 'mekanik.kirilganBulutlar': 'Kırılgan bulut',
      'mekanik.dikenler': 'Diken', 'mekanik.testereler': 'Testere', 'mekanik.yaylar': 'Sıçrama yayı', 'mekanik.bantlar': 'Taşıma bandı',
      'mekanik.vantilatorler': 'Vantilatör', 'mekanik.musluklar': 'Musluk', 'mekanik.taskinlar': 'Yükselen sıvı', 'mekanik.isiklar': 'Işık ve ayna',
      etkilesimler: 'Etkileşim',
    };
    return m[tur] ?? tur;
  }

  private nesneler(): NesneKaydi[] {
    const d: NesneKaydi[] = [];
    const ekle = (tur: string, nesne: Record<string, unknown>, bx: number, by: number, bw: number, bh: number, renk: string, gorunur = true) => {
      d.push({ tur, nesne, dizi: this.diziBul(tur)!, etiket: this.etiket(tur), renk, bx, by, bw, bh, gorunur });
    };
    for (const p of this.bolum.platformlar ?? []) ekle('platformlar', p as unknown as Record<string, unknown>, p.x, p.y, p.w, p.h, p.tur === 'asansor' ? '#c9a54a' : p.tur === 'gecit' ? '#d08a3a' : p.salinim ? '#b07a4a' : '#8d7a5a');
    for (const p of this.bolum.plakalar ?? []) ekle('plakalar', p as unknown as Record<string, unknown>, p.x, p.y, 1, 0.5, '#5ccf8b');
    for (const k of this.bolum.kopruler ?? []) ekle('kopruler', k as unknown as Record<string, unknown>, k.x, k.y, k.uz, 0.5, '#cf8a4a');
    for (const h of this.bolum.halatlar ?? []) ekle('halatlar', h as unknown as Record<string, unknown>, h.x, h.y, h.w, 0.5, '#c7a05a');
    for (const m of this.bolum.makaralar ?? []) { ekle('makaralar', m as unknown as Record<string, unknown>, m.ax, m.ay, m.w, 0.5, '#8ab0c9'); ekle('makaralar', m as unknown as Record<string, unknown>, m.bx, m.by, m.w, 0.5, '#8ab0c9'); }
    for (const c of this.bolum.carklar ?? []) { ekle('carklar', c as unknown as Record<string, unknown>, c.x, c.y, 1, 1, '#d0b060'); ekle('carklar', c as unknown as Record<string, unknown>, c.gecit.x, c.gecit.y, c.gecit.w, c.gecit.h, '#d0b060'); }
    const M = (this.bolum.mekanik ?? {}) as Record<string, Record<string, unknown>[]>;
    const alan = (ad: string, renk: string, kutu: (v: Record<string, unknown>) => [number, number, number, number] | null) => {
      for (const v of M[ad] ?? []) { const k = kutu(v); if (k) ekle('mekanik.' + ad, v, k[0], k[1], k[2], k[3], renk, true); else ekle('mekanik.' + ad, v, 0, 0, 0, 0, renk, false); }
    };
    alan('akintilar', '#4aa3c9', (v) => [Number(v.x), Number(v.y), Number(v.w), Number(v.h)]);
    alan('gelgitler', '#3f8fbf', (v) => [Number(v.x), Number(v.ust), Number(v.w), Math.max(1, Number(v.alt) - Number(v.ust))]);
    alan('buzlar', '#8ed8f0', (v) => [Number(v.x), 0, Number(v.w), this.yuk]);
    alan('guverteler', '#b08a5a', (v) => [Number(v.x), Number(v.y), Number(v.w), Number(v.h)]);
    alan('korukler', '#a8c9a0', (v) => [Number(v.x), Number(v.y), Number(v.w), Number(v.h)]);
    alan('kukurtler', '#d6c94a', (v) => [Number(v.x), Number(v.y), 1, 1]);
    alan('kayalar', '#9a8a7a', (v) => [Number(v.x), Number(v.ust), 1, Math.max(1, Number(v.alt) - Number(v.ust))]);
    alan('kemikler', '#d8d0b8', (v) => [Number(v.x), Number(v.y), Number(v.w), 0.5]);
    alan('fenerler', '#ffe08a', (v) => [Number(v.x), Number(v.y), 1, 1]);
    alan('kabarciklar', '#9fe8ff', (v) => [Number(v.x), Number(v.y), 1, 1]);
    alan('bulutlar', '#8f7ad0', (v) => [Number(v.x), Number(v.y), 1, 1]);
    alan('salonlar', '#b090d8', () => null);
    alan('surfler', '#e06a32', (v) => [Number(v.x), Number(v.y), Number(v.w), Number(v.h)]);
    alan('isinlanmalar', '#a779ff', (v) => [Number(v.ax), Number(v.ay), 1, 1]);
    alan('borular', '#8ac9a8', (v) => [Number(v.x), Number(v.y), 1, 1]);
    alan('miktaraslar', '#c95a5a', (v) => [Number(v.x) - Number(v.yaricap), Number(v.y) - Number(v.yaricap), Number(v.yaricap) * 2, Number(v.yaricap) * 2]);
    alan('sarmasiklar', '#63b45a', (v) => [Number(v.x), Number(v.y), 1, Number(v.boy)]);
    alan('vagonlar', '#b58a5a', (v) => [Number(v.x), Number(v.y), Number(v.w), 1]);
    alan('kirilganBulutlar', '#c9b8ff', (v) => [Number(v.x), Number(v.y), Number(v.w), 0.5]);
    alan('dikenler', '#d8dee8', (v) => [Number(v.x), Number(v.y), Number(v.genislik ?? 1), Number(v.yukseklik ?? 1)]);
    alan('testereler', '#c0c8d4', (v) => [Number(v.x), Number(v.y), 1, 1]);
    alan('yaylar', '#6ac9a8', (v) => [Number(v.x), Number(v.y), 1, 1]);
    alan('bantlar', '#9a8a5a', (v) => [Number(v.x), Number(v.y), Number(v.genislik ?? 3), 0.5]);
    alan('vantilatorler', '#9ad8ff', (v) => [Number(v.x), Number(v.y), Number(v.genislik ?? 2), Number(v.yukseklik ?? 4)]);
    alan('musluklar', '#7a8a92', (v) => [Number(v.x), Number(v.y), Number(v.genislik ?? 2), 2]);
    alan('taskinlar', '#ff6a30', (v) => [Number(v.x ?? 0), Number(v.ust), Number(v.genislik ?? this.gen), Math.max(1, Number(v.alt) - Number(v.ust))]);
    alan('isiklar', '#ffe9a0', (v) => [Number(v.x), Number(v.y), 1, 1]);
    for (const e of this.bolum.etkilesimler ?? []) ekle('etkilesimler', e as unknown as Record<string, unknown>, e.x - 0.5, e.y - 1, 1, 1, e.tur === 'tuccar' ? '#d8b45a' : e.tur === 'cesme' ? '#5ac9a0' : '#b8a070');
    return d;
  }

  /* ------------------------------ toplu işlemler ------------------------------ */
  private nesneKaydir(n: Record<string, unknown>, dx: number, dy: number): void {
    for (const k of ['x', 'ax', 'bx', 'min']) if (typeof n[k] === 'number') n[k] = Number(n[k]) + dx;
    for (const k of ['y', 'ay', 'by', 'ust', 'alt']) if (typeof n[k] === 'number') n[k] = Number(n[k]) + dy;
    const g = n.gecit as Record<string, unknown> | undefined;
    if (g && typeof g === 'object') this.nesneKaydir(g, dx, dy);
    const alici = n.alici as Record<string, unknown> | undefined;
    if (alici && typeof alici === 'object') this.nesneKaydir(alici, dx, dy);
    const aynalar = n.aynalar as Record<string, unknown>[] | undefined;
    if (Array.isArray(aynalar)) for (const a of aynalar) this.nesneKaydir(a, dx, dy);
  }

  private secimiKopyala(): void {
    if (this.secimler.length) {
      this.pano = this.secimler.map((s) => ({ tur: s.tur, nesne: kopyala(s.nesne) }));
      this.panoHucre = null;
      this.bildir(`${this.pano.length} nesne kopyalandı. “Yapıştır” ile bırak.`, 2200);
    } else if (this.hucreSecim.size) {
      this.panoHucre = [...this.hucreSecim].map((a) => { const [x, y] = a.split(',').map(Number); return { x, y, ch: this.bolum.harita[y]?.[x] ?? '.' }; });
      this.pano = null;
      this.bildir(`${this.panoHucre.length} hücre kopyalandı.`, 1800);
    } else this.bildir('Önce nesne ya da alan seç.', 1600);
  }

  private yapistir(): void {
    if (!this.pano && !this.panoHucre) { this.bildir('Pano boş. Önce “Kopyala” ya da Ctrl+C.', 1800); return; }
    this.yigin.push(JSON.stringify(this.bolum));
    this.ileriYigin = [];
    if (this.panoHucre) {
      const hedef = this.imlec ? [this.imlec[0], this.imlec[1]] : [1, 1];
      const minX = Math.min(...this.panoHucre.map((h) => h.x)), minY = Math.min(...this.panoHucre.map((h) => h.y));
      const maxX = Math.max(...this.panoHucre.map((h) => h.x)), maxY = Math.max(...this.panoHucre.map((h) => h.y));
      const [ax, ay] = this.haritaAralikBuyut(hedef[0], hedef[1], hedef[0] + maxX - minX, hedef[1] + maxY - minY);
      hedef[0] = ax; hedef[1] = ay;
      for (const h of this.panoHucre) this.hucreYaz(hedef[0] + h.x - minX, hedef[1] + h.y - minY, h.ch, true);
      this.hucreSecim = new Set(this.panoHucre.map((h) => `${hedef[0] + h.x - minX},${hedef[1] + h.y - minY}`));
      this.secimler = [];
      this.kirli(); this.nesneCiz(); this.ciz();
      return;
    }
    if (!this.pano) return;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of this.pano) {
      for (const k of ['x', 'ax', 'bx', 'min']) if (typeof p.nesne[k] === 'number') { minX = Math.min(minX, Number(p.nesne[k])); maxX = Math.max(maxX, Number(p.nesne[k])); }
      for (const k of ['y', 'ay', 'by', 'ust', 'alt']) if (typeof p.nesne[k] === 'number') { minY = Math.min(minY, Number(p.nesne[k])); maxY = Math.max(maxY, Number(p.nesne[k])); }
    }
    const hedef = this.imlec ? [this.imlec[0], this.imlec[1]] : [minX + 1, minY + 1];
    if (Number.isFinite(minX) && Number.isFinite(maxX) && Number.isFinite(minY) && Number.isFinite(maxY)) {
      const [ax, ay] = this.haritaAralikBuyut(hedef[0], hedef[1], hedef[0] + maxX - minX, hedef[1] + maxY - minY);
      hedef[0] = ax; hedef[1] = ay;
    }
    const dx = Number.isFinite(minX) ? hedef[0] - minX : 1;
    const dy = Number.isFinite(minY) ? hedef[1] - minY : 1;
    const yeni: Secim[] = [];
    for (const p of this.pano) {
      const nesne = kopyala(p.nesne);
      this.nesneKaydir(nesne, dx, dy);
      this.nesneKaplamaBuyut(nesne);
      const dizi = this.diziBul(p.tur);
      if (!dizi) continue;
      dizi.push(nesne);
      yeni.push({ tur: p.tur, nesne, dizi, etiket: this.etiket(p.tur) });
    }
    this.secimler = yeni;
    this.hucreSecim.clear();
    this.kirli(); this.nesneCiz(); this.listeCiz(); this.ciz();
    this.bildir(`${yeni.length} nesne yapıştırıldı.`, 1800);
  }

  private cogalt(): void {
    if (!this.secimler.length) { this.bildir('Çoğaltmak için nesne seç.', 1600); return; }
    this.yigin.push(JSON.stringify(this.bolum));
    this.ileriYigin = [];
    const yeni: Secim[] = [];
    const gorulen = new Set<object>();
    for (const s of this.secimler) {
      if (gorulen.has(s.nesne)) continue;
      gorulen.add(s.nesne);
      const nesne = kopyala(s.nesne);
      this.nesneKaydir(nesne, 1, 1);
      this.nesneKaplamaBuyut(nesne);
      const dizi = this.diziBul(s.tur);
      if (!dizi) continue;
      dizi.push(nesne);
      yeni.push({ tur: s.tur, nesne, dizi, etiket: s.etiket });
    }
    this.secimler = yeni;
    this.kirli(); this.nesneCiz(); this.listeCiz(); this.ciz();
    this.bildir(`${yeni.length} nesne çoğaltıldı.`, 1600);
  }

  private secimiSil(): void {
    if (!this.secimler.length && !this.hucreSecim.size) { this.bildir('Silinecek bir şey seç.', 1600); return; }
    this.yigin.push(JSON.stringify(this.bolum));
    this.ileriYigin = [];
    const gorulen = new Set<object>();
    for (const s of this.secimler) {
      if (s.tur === 'hucre' || gorulen.has(s.nesne)) continue;
      gorulen.add(s.nesne);
      const i = s.dizi.indexOf(s.nesne);
      if (i >= 0) s.dizi.splice(i, 1);
    }
    for (const a of this.hucreSecim) { const [x, y] = a.split(',').map(Number); this.hucreYaz(x, y, '.', true); }
    this.secimler = [];
    this.hucreSecim.clear();
    this.kirli(); this.nesneCiz(); this.listeCiz(); this.ciz();
  }

  private topluEkle(): void {
    if (!this.imlec) { this.bildir('Önce tuvale gel; ekleme imlecin olduğu yerden başlar.', 2400); return; }
    const f = FIRCA_HARITA.get(this.fircaId);
    if (!f) return;
    const adet = Math.max(1, Math.min(80, Math.round(Number((this.kok.querySelector('#at-adet') as HTMLInputElement).value) || 1)));
    const aralik = Math.max(0, Math.min(20, Math.round(Number((this.kok.querySelector('#at-aralik') as HTMLInputElement).value) || 0)));
    const yon = (this.kok.querySelector('#at-toplu-yon') as HTMLSelectElement).value;
    const adim = aralik + 1;
    const [x0, y0] = this.imlec;
    this.yigin.push(JSON.stringify(this.bolum));
    this.ileriYigin = [];
    const yeni: Secim[] = [];
    if (f.tur === 'boya' && f.ch) {
      for (let i = 0; i < adet; i++) this.hucreYaz(x0 + (yon === 'h' ? i * adim : 0), y0 + (yon === 'v' ? i * adim : 0), f.ch, true);
    } else if (f.tur === 'nesne') {
      const eskiSessiz = this.sessiz;
      this.sessiz = true;
      for (let i = 0; i < adet; i++) {
        let nx = x0 + (yon === 'h' ? i * adim : 0);
        let ny = y0 + (yon === 'v' ? i * adim : 0);
        [nx, ny] = this.haritaBuyutNokta(nx, ny);
        f.kur?.(this, nx, ny);
        const dizi = this.diziBul(this.sonYol);
        if (dizi?.length) {
          const nesne = dizi[dizi.length - 1] as Record<string, unknown>;
          this.nesneKaplamaBuyut(nesne);
          yeni.push({ tur: this.sonYol, nesne, dizi, etiket: this.etiket(this.sonYol) });
        }
      }
      this.sessiz = eskiSessiz;
      this.secimler = yeni;
    }
    this.kirli(); this.nesneCiz(); this.listeCiz(); this.ciz();
    this.bildir(`${adet} ${f.ad} eklendi.`, 1800);
  }

  private alanDoldur(): void {
    if (!this.hucreSecim.size) { this.bildir('Önce “Alan” aracıyla bir dikdörtgen seç.', 2400); return; }
    const f = FIRCA_HARITA.get(this.fircaId);
    if (!f) return;
    this.yigin.push(JSON.stringify(this.bolum));
    this.ileriYigin = [];
    const hucreler = [...this.hucreSecim].map((a) => a.split(',').map(Number) as [number, number]);
    if (f.tur === 'boya' && f.ch) {
      for (const [x, y] of hucreler) this.hucreYaz(x, y, f.ch, true);
    } else if (f.tur === 'nesne') {
      const eskiSessiz = this.sessiz;
      this.sessiz = true;
      const yeni: Secim[] = [];
      for (const [x, y] of hucreler.slice(0, 500)) {
        f.kur?.(this, x, y);
        const dizi = this.diziBul(this.sonYol);
        if (dizi?.length) {
          const nesne = dizi[dizi.length - 1] as Record<string, unknown>;
          this.nesneKaplamaBuyut(nesne);
          yeni.push({ tur: this.sonYol, nesne, dizi, etiket: this.etiket(this.sonYol) });
        }
      }
      this.sessiz = eskiSessiz;
      this.secimler = yeni;
    }
    this.hucreSecim.clear();
    this.kirli(); this.nesneCiz(); this.listeCiz(); this.ciz();
    this.bildir(`Alan ${f.ad} ile dolduruldu.`, 1800);
  }

  /* ------------------------------ sınır araçları ------------------------------ */
  private sinirCerceve(): void {
    this.yigin.push(JSON.stringify(this.bolum));
    this.ileriYigin = [];
    const G = this.gen, Y = this.yuk;
    let kenardaBaslangic = false;
    for (let y = 0; y < Y; y++) {
      const satir = this.bolum.harita[y].split('');
      if (y === 0 || y === Y - 1) {
        if (/[KDfd]/.test(satir.join(''))) kenardaBaslangic = true;
        this.bolum.harita[y] = '#'.repeat(G);
      } else {
        if ('KDfd'.includes(satir[0]) || 'KDfd'.includes(satir[G - 1])) kenardaBaslangic = true;
        satir[0] = '#'; satir[G - 1] = '#';
        this.bolum.harita[y] = satir.join('');
      }
    }
    this.kirli(); this.ciz();
    this.bildir(kenardaBaslangic ? 'Dış çerçeve çizildi. Kenarda kalan başlangıç/kapılar için içeriye yeni yer aç.' : 'Dış çerçeve kayayla çizildi.', 2600);
  }

  private sinirAlan(): void {
    if (!this.hucreSecim.size) { this.bildir('Önce “Alan” aracıyla çevresini çizeceğin dikdörtgeni seç.', 2400); return; }
    this.yigin.push(JSON.stringify(this.bolum));
    this.ileriYigin = [];
    const [bx, by, bw, bh] = this.alanDikdortgen();
    for (let x = bx; x < bx + bw; x++) { this.hucreYaz(x, by, '#', true); this.hucreYaz(x, by + bh - 1, '#', true); }
    for (let y = by; y < by + bh; y++) { this.hucreYaz(bx, y, '#', true); this.hucreYaz(bx + bw - 1, y, '#', true); }
    this.kirli(); this.ciz();
    this.bildir(`Seçili alanın çevresi çizildi (${bw}×${bh}).`, 2000);
  }

  private sinirDoldur(): void {
    const G = this.gen, Y = this.yuk;
    if (this.hucreSecim.size) {
      // seçili alan oynanabilir bölge kabul edilir; dışı kaya olur
      this.yigin.push(JSON.stringify(this.bolum));
      this.ileriYigin = [];
      const [bx, by, bw, bh] = this.alanDikdortgen();
      for (let y = 0; y < Y; y++) {
        const satir = this.bolum.harita[y].split('');
        for (let x = 0; x < G; x++) if (x < bx || x >= bx + bw || y < by || y >= by + bh) satir[x] = 'x';
        this.bolum.harita[y] = satir.join('');
      }
      this.hucreSecim.clear();
      this.secimler = [];
      this.kirli(); this.nesneCiz(); this.ciz();
      this.bildir('Seçili alanın dışı görünmez sınıra çevrildi.', 2400);
      return;
    }
    // seçim yoksa: harita kenarından başlayıp boşlukları kaya ile doldur (kapalı duvar gerekir)
    const dolu: boolean[] = new Array(G * Y).fill(false);
    const kuyruk: number[] = [];
    const bas = (x: number, y: number) => {
      const i = y * G + x;
      if (dolu[i] || this.bolum.harita[y][x] !== '.') return;
      dolu[i] = true; kuyruk.push(i);
    };
    for (let x = 0; x < G; x++) { bas(x, 0); bas(x, Y - 1); }
    for (let y = 0; y < Y; y++) { bas(0, y); bas(G - 1, y); }
    let n = 0;
    while (kuyruk.length) {
      const i = kuyruk.pop()!; n++;
      const x = i % G, y = (i / G) | 0;
      if (x > 0) bas(x - 1, y);
      if (x + 1 < G) bas(x + 1, y);
      if (y > 0) bas(x, y - 1);
      if (y + 1 < Y) bas(x, y + 1);
    }
    if (!n) { this.bildir('Dışarıda boş alan kalmamış.', 1600); return; }
    let bos = 0;
    for (let y = 0; y < Y; y++) for (let x = 0; x < G; x++) if (this.bolum.harita[y][x] === '.') bos++;
    if (bos > 40 && n > bos * 0.85 && !confirm('Duvarlar kapalı görünmüyor. Bu işlem haritanın neredeyse bütün boş alanını görünmez sınıra çevirecek. Devam edilsin mi?')) return;
    this.yigin.push(JSON.stringify(this.bolum));
    this.ileriYigin = [];
    // dolu dizisindeki işaretleri gerçek ızgaraya uygula
    for (let y = 0; y < Y; y++) {
      const satir = this.bolum.harita[y].split('');
      for (let x = 0; x < G; x++) if (dolu[y * G + x]) satir[x] = 'x';
      this.bolum.harita[y] = satir.join('');
    }
    this.kirli(); this.ciz();
    this.bildir(`${n} dış boşluk görünmez yapıldı. Görünür kenar için sınırı kaya ile çiz.`, 2800);
  }

  /* ------------------------------ fırça varsayılanları ------------------------------ */
  private fircaOrnek(f: Firca): { yol: string; nesne: Record<string, unknown> } | null {
    if (f.tur !== 'nesne' || !f.kur) return null;
    const onbellek = this.ornekOnbellek.get(f.id);
    if (onbellek) return onbellek;
    const yedek = this.bolum;
    const eskiSessiz = this.sessiz;
    const eskiYol = this.sonYol;
    try {
      this.bolum = kopyala(this.bolum);
      this.sessiz = true;
      this.sonYol = '';
      f.kur(this, 4, 4);
      const dizi = this.sonYol ? this.diziBul(this.sonYol) : undefined;
      const nesne = dizi?.[dizi.length - 1];
      if (!this.sonYol || !nesne) return null;
      const sonuc = { yol: this.sonYol, nesne: kopyala(nesne) };
      this.ornekOnbellek.set(f.id, sonuc);
      return sonuc;
    } finally {
      this.bolum = yedek;
      this.sessiz = eskiSessiz;
      this.sonYol = eskiYol;
    }
  }

  private fircaAyariCiz(): void {
    const kap = this.kok.querySelector('#at-firca-ayari') as HTMLElement;
    if (!kap) return;
    const f = FIRCA_HARITA.get(this.fircaId);
    kap.innerHTML = '';
    if (!f) return;
    if (f.tur !== 'nesne') {
      kap.innerHTML = `<p class="at-secim-ad">${f.ad}</p><p class="at-bos">Hücre fırçası. “Toplu araçlar” ile Adet / Aralık kullanarak satır boyunca boya.</p>`;
      return;
    }
    const ornek = this.fircaOrnek(f);
    if (!ornek) { kap.innerHTML = '<p class="at-bos">Bu fırçanın ayarı yok.</p>'; return; }
    const varsayilan = this.fircaVarsayilan[f.id] ?? {};
    const p = document.createElement('p');
    p.className = 'at-secim-ad';
    p.innerHTML = `${f.ad} <small>yeni eklenenler</small>`;
    kap.appendChild(p);
    const kutu = document.createElement('div');
    kutu.className = 'at-ozellikler';
    for (const k of Object.keys(ornek.nesne)) {
      const ornekDeger = ornek.nesne[k];
      if (typeof ornekDeger === 'object') continue;
      const deger = varsayilan[k] ?? ornekDeger;
      const l = document.createElement('label');
      l.className = 'at-ozellik';
      l.innerHTML = `<span>${k}</span>`;
      let inp: HTMLInputElement;
      if (typeof ornekDeger === 'boolean') { inp = document.createElement('input'); inp.type = 'checkbox'; inp.checked = !!deger; }
      else if (typeof ornekDeger === 'number') { inp = document.createElement('input'); inp.type = 'number'; inp.step = '1'; inp.value = String(deger); }
      else { inp = document.createElement('input'); inp.type = 'text'; inp.value = String(deger ?? ''); }
      inp.addEventListener('change', () => {
        const v = typeof ornekDeger === 'boolean' ? inp.checked : typeof ornekDeger === 'number' ? Number(inp.value) : inp.value;
        this.fircaVarsayilan[f.id] = { ...(this.fircaVarsayilan[f.id] ?? {}), [k]: v };
        this.bildir(`“${f.ad}” varsayılanı güncellendi.`, 1400);
      });
      l.appendChild(inp);
      kutu.appendChild(l);
    }
    kap.appendChild(kutu);
    if (Object.keys(varsayilan).length) {
      const sifirla = document.createElement('button');
      sifirla.className = 'at-kucuk';
      sifirla.textContent = 'Varsayılanı sıfırla';
      sifirla.onclick = () => { delete this.fircaVarsayilan[f.id]; this.fircaAyariCiz(); };
      kap.appendChild(sifirla);
    }
  }

  private nesneCiz(): void {
    const kap = this.kok.querySelector('#at-nesne') as HTMLElement;
    const sayi = this.kok.querySelector('#at-secili-sayi') as HTMLElement;
    if (sayi) { sayi.hidden = this.secimler.length < 2; sayi.textContent = String(this.secimler.length); }
    const secimSayi = this.kok.querySelector('#at-secim-sayi') as HTMLElement;
    if (secimSayi) secimSayi.textContent = String(this.secimler.length + this.hucreSecim.size);
    if (!this.secim) { kap.innerHTML = '<p class="at-bos">Sol: fırça seç · sürükle: boya · sağ tık: sil · tekerlek: yakınlaş · Alt+sürükle: kaydır. Harita dışına boyarsan tuval büyür. Çoklu seçim için Shift+tık ya da “Nesne” aracıyla sürükle.</p>'; return; }
    kap.innerHTML = '';
    const n = this.secim.nesne;
    if (this.secim.tur === 'hucre') {
      const x = Number(n.x), y = Number(n.y), ch = String(n.ch);
      const f = FIRCALAR.find((k) => k.ch === ch);
      kap.innerHTML = `<p class="at-secim-ad">${f?.ad ?? 'Hücre'} <small>${x}, ${y}</small></p><p class="at-bos">Bu hücrenin fırçasını değiştirmek için soldan yeni bir fırça seç ve tuvale dokun.</p><div class="at-satir"><button class="at-dugme" data-e="hucre-sil">Hücreyi sil</button></div>`;
      (kap.querySelector('[data-e="hucre-sil"]') as HTMLButtonElement).onclick = () => { this.yigin.push(JSON.stringify(this.bolum)); this.hucreYaz(x, y, '.'); this.secim = null; this.nesneCiz(); this.ciz(); };
      return;
    }
    const cok = this.secimler.length > 1;
    const ayniTur = this.secimler.every((s) => s.tur === this.secim!.tur);
    const bas = document.createElement('p');
    bas.className = 'at-secim-ad';
    bas.innerHTML = cok ? `${this.secimler.length} nesne seçili <small>${ayniTur ? this.secim.etiket : 'farklı türler'}</small>` : `${this.secim.etiket} <small>${this.secim.tur}</small>`;
    kap.appendChild(bas);
    if (cok && !ayniTur) {
      const uyari = document.createElement('p');
      uyari.className = 'at-bos';
      uyari.textContent = 'Farklı türler seçili. Özellikleri düzenlemek için aynı türden nesneler seç; yine de silebilir, kopyalayabilir veya taşıyabilirsin.';
      kap.appendChild(uyari);
    }
    const alanlar = Object.keys(n).filter((k) => k !== 'gecit' && typeof n[k] !== 'object');
    const cizAlan = (host: HTMLElement, anahtar: string, deger: unknown, nesne: Record<string, unknown>, coklu: boolean) => {
      const l = document.createElement('label');
      l.className = 'at-ozellik';
      l.innerHTML = `<span>${anahtar}</span>`;
      let inp: HTMLInputElement | HTMLSelectElement;
      if (typeof deger === 'boolean') {
        inp = document.createElement('input'); inp.type = 'checkbox'; (inp as HTMLInputElement).checked = deger;
      } else if (typeof deger === 'number') {
        inp = document.createElement('input'); inp.type = 'number'; inp.step = '1'; inp.value = String(deger);
      } else {
        inp = document.createElement('input'); inp.type = 'text'; inp.value = String(deger ?? '');
      }
      if (coklu) inp.title = 'Değişiklik aynı türden bütün seçili nesnelere uygulanır.';
      inp.addEventListener('change', () => {
        this.yigin.push(JSON.stringify(this.bolum));
        this.ileriYigin = [];
        let yeni: unknown;
        if (typeof deger === 'boolean') yeni = (inp as HTMLInputElement).checked;
        else if (typeof deger === 'number') yeni = Number(inp.value);
        else yeni = inp.value;
        nesne[anahtar] = yeni;
        if (coklu) for (const s of this.secimler) if (s.tur === this.secim!.tur && s.nesne !== nesne && anahtar in s.nesne) s.nesne[anahtar] = yeni;
        this.kirli(); this.listeCiz(); this.ciz();
      });
      l.appendChild(inp);
      host.appendChild(l);
    };
    const kutu = document.createElement('div');
    kutu.className = 'at-ozellikler';
    for (const k of alanlar) cizAlan(kutu, k, n[k], n, cok && ayniTur);
    if (n.gecit && typeof n.gecit === 'object') {
      const alt = document.createElement('div');
      alt.className = 'at-alt-ozellik';
      alt.innerHTML = '<p class="at-grup">Geçit</p>';
      const g = n.gecit as Record<string, unknown>;
      for (const k of Object.keys(g)) cizAlan(alt, k, g[k], g, false);
      kutu.appendChild(alt);
    }
    kap.appendChild(kutu);
    const islem = document.createElement('div');
    islem.className = 'at-btn-sira';
    const sil = document.createElement('button');
    sil.className = 'at-dugme at-sil';
    sil.textContent = cok ? 'Seçilenleri sil' : 'Nesneyi sil';
    sil.onclick = () => this.secimiSil();
    islem.appendChild(sil);
    if (cok) {
      const kopya = document.createElement('button');
      kopya.className = 'at-kucuk';
      kopya.textContent = 'Çoğalt';
      kopya.onclick = () => this.cogalt();
      islem.appendChild(kopya);
    }
    kap.appendChild(islem);
  }

  private listeCiz(): void {
    const kap = this.kok.querySelector('#at-liste') as HTMLElement;
    const gorulen = new Set<object>();
    const liste = this.nesneler().filter((n) => {
      if (!n.gorunur) return true;
      if (gorulen.has(n.nesne)) return false;
      gorulen.add(n.nesne);
      return true;
    });
    (this.kok.querySelector('#at-sayi') as HTMLElement).textContent = String(liste.length);
    if (!liste.length) { kap.innerHTML = '<p class="at-bos">Henüz düzenek yok. Soldaki “Düzenek / Platform / Mekanik” fırçalarıyla ekle.</p>'; return; }
    kap.innerHTML = '';
    const secili = new Set(this.secimler.map((s) => s.nesne));
    liste.forEach((n) => {
      const b = document.createElement('button');
      b.className = 'at-liste-satir' + (secili.has(n.nesne) ? ' secik' : '');
      b.dataset.nesne = n.tur; b.dataset.i = String(n.dizi.indexOf(n.nesne));
      b.innerHTML = `<span class="at-liste-nokta" style="background:${n.renk}"></span><span>${n.etiket}</span><small>${n.gorunur ? `${n.bx}, ${n.by}` : 'genel'}</small>`;
      kap.appendChild(b);
    });
  }

  /* ------------------------------ serbest tuval ------------------------------ */
  /** Haritayı sol/üst/alt/sağ yönünde büyütür; eski içerik ve nesneler kaydırılır. */
  private haritaYenidenBoyutla(G: number, Y: number, sol: number, ust: number): void {
    const eskiG = this.gen, eskiY = this.yuk;
    if (G === eskiG && Y === eskiY) return;
    const yeni: string[] = [];
    for (let y = 0; y < Y; y++) {
      const satir = new Array<string>(G).fill('.');
      const eski = this.bolum.harita[y - ust] ?? '';
      for (let x = 0; x < eskiG; x++) {
        const c = eski[x] ?? '.';
        if (c !== '.') satir[sol + x] = c;
      }
      yeni.push(satir.join(''));
    }
    const cs = this.hucreBoyu();
    if (sol) this.panX -= sol * cs;
    if (ust) this.panY -= ust * cs;
    this.bolum.harita = yeni;
    if (sol || ust) {
      if (this.imlec) this.imlec = [this.imlec[0] + sol, this.imlec[1] + ust];
      if (this.sonHucre) this.sonHucre = [this.sonHucre[0] + sol, this.sonHucre[1] + ust];
      if (this.alanBas) this.alanBas = [this.alanBas[0] + sol, this.alanBas[1] + ust];
      if (this.alanSon) this.alanSon = [this.alanSon[0] + sol, this.alanSon[1] + ust];
      if (this.hucreSecim.size) {
        this.hucreSecim = new Set([...this.hucreSecim].map((a) => {
          const [x, y] = a.split(',').map(Number);
          return `${x + sol},${y + ust}`;
        }));
      }
      const diziler: (Record<string, unknown>[] | undefined)[] = [
        this.bolum.platformlar as unknown as Record<string, unknown>[],
        this.bolum.plakalar as unknown as Record<string, unknown>[],
        this.bolum.kopruler as unknown as Record<string, unknown>[],
        this.bolum.halatlar as unknown as Record<string, unknown>[],
        this.bolum.makaralar as unknown as Record<string, unknown>[],
        this.bolum.carklar as unknown as Record<string, unknown>[],
        this.bolum.etkilesimler as unknown as Record<string, unknown>[],
      ];
      const M = (this.bolum.mekanik ?? {}) as Record<string, Record<string, unknown>[]>;
      diziler.push(...Object.values(M));
      for (const dizi of diziler) for (const n of dizi ?? []) this.nesneKaydir(n, sol, ust);
    }
    const gi = this.kok.querySelector('#at-gen') as HTMLInputElement | null;
    const yi = this.kok.querySelector('#at-yuk') as HTMLInputElement | null;
    if (gi) gi.value = String(G);
    if (yi) yi.value = String(Y);
  }

  /** Verilen hücre dışarıdaysa haritayı gerektiği kadar büyütüp yeni koordinatını döndürür. */
  private haritaBuyutNokta(x: number, y: number): [number, number] {
    if (x >= 0 && y >= 0 && x < this.gen && y < this.yuk) return [x, y];
    const sol = x < 0 ? -x : 0;
    const ust = y < 0 ? -y : 0;
    const sag = x >= this.gen ? x - this.gen + 1 : 0;
    const alt = y >= this.yuk ? y - this.yuk + 1 : 0;
    const G = Math.min(MAKS_GEN, this.gen + sol + sag);
    const Y = Math.min(MAKS_YUK, this.yuk + ust + alt);
    if (G === this.gen && Y === this.yuk) return [x, y];
    this.haritaYenidenBoyutla(G, Y, sol, ust);
    return [x + sol, y + ust];
  }

  /** Dikdörtgen seçim haritanın dışına taşıyorsa haritayı büyütür; düzeltilmiş sınırları döndürür. */
  private haritaAralikBuyut(x0: number, y0: number, x1: number, y1: number): [number, number, number, number] {
    const minX = Math.min(x0, x1), maxX = Math.max(x0, x1);
    const minY = Math.min(y0, y1), maxY = Math.max(y0, y1);
    const sol = minX < 0 ? -minX : 0;
    const ust = minY < 0 ? -minY : 0;
    const sag = maxX >= this.gen ? maxX - this.gen + 1 : 0;
    const alt = maxY >= this.yuk ? maxY - this.yuk + 1 : 0;
    if (!sol && !ust && !sag && !alt) return [minX, minY, maxX, maxY];
    const G = Math.min(MAKS_GEN, this.gen + sol + sag);
    const Y = Math.min(MAKS_YUK, this.yuk + ust + alt);
    if (G === this.gen && Y === this.yuk) return [minX, minY, maxX, maxY];
    this.haritaYenidenBoyutla(G, Y, sol, ust);
    return [minX + sol, minY + ust, maxX + sol, maxY + ust];
  }

  /** Yeni yerleştirilen nesnenin genişliği haritanın dışına taşıyorsa sağa/aşağı büyüt. */
  private nesneKaplamaBuyut(n: Record<string, unknown>): void {
    let maxX = -Infinity, maxY = -Infinity;
    const xs = ['x', 'ax', 'bx'].filter((k) => typeof n[k] === 'number').map((k) => Number(n[k]));
    const ys = ['y', 'ay', 'by', 'ust', 'alt'].filter((k) => typeof n[k] === 'number').map((k) => Number(n[k]));
    for (const x of xs) maxX = Math.max(maxX, x);
    for (const y of ys) maxY = Math.max(maxY, y);
    const w = [n.w, n.uz].find((v) => typeof v === 'number');
    const h = [n.h, n.boy].find((v) => typeof v === 'number');
    if (typeof w === 'number' && xs.length) maxX = Math.max(maxX, Math.max(...xs) + w - 1);
    if (typeof h === 'number' && ys.length) maxY = Math.max(maxY, Math.max(...ys) + h - 1);
    if (typeof n.yaricap === 'number') {
      for (const x of xs) maxX = Math.max(maxX, x + Number(n.yaricap));
      for (const y of ys) maxY = Math.max(maxY, y + Number(n.yaricap));
    }
    if (Number.isFinite(maxX) && Number.isFinite(maxY)) this.haritaBuyutNokta(maxX, maxY);
  }

  /* ------------------------------ boyut / geri ------------------------------ */
  private boyutUygula(): void {
    const gen = Math.max(8, Math.min(MAKS_GEN, Math.round(Number((this.kok.querySelector('#at-gen') as HTMLInputElement).value) || this.gen)));
    const yuk = Math.max(6, Math.min(MAKS_YUK, Math.round(Number((this.kok.querySelector('#at-yuk') as HTMLInputElement).value) || this.yuk)));
    if (gen === this.gen && yuk === this.yuk) return;
    this.yigin.push(JSON.stringify(this.bolum));
    this.ileriYigin = [];
    const eski = this.bolum.harita;
    const yeni: string[] = [];
    for (let y = 0; y < yuk; y++) {
      const satir = (eski[y] ?? '').split('');
      while (satir.length < gen) satir.push(y === yuk - 1 ? '#' : '.');
      yeni.push(satir.slice(0, gen).join(''));
    }
    // yeni alt satır zemin olsun; eski zemin korunur
    if (yuk > eski.length) for (let y = eski.length; y < yuk; y++) {
      if (y === yuk - 1) yeni[y] = '#'.repeat(gen);
      else if (/^#+$/.test(eski[eski.length - 1] ?? '')) yeni[y] = '.'.repeat(gen);
    }
    this.bolum.harita = yeni;
    // düzenekleri harita sınırına kırp
    this.sinirla();
    this.formDoldur(); this.kirli(); this.listeCiz(); this.sigdir();
    this.bildir(`Harita ${gen}×${yuk} yapıldı.`, 1800);
  }

  private sinirla(): void {
    const G = this.gen, Y = this.yuk;
    const kirp = (dizi?: { x?: number; y?: number }[]) => { if (dizi) for (const n of dizi) { n.x = Math.max(0, Math.min(G - 1, Number(n.x ?? 0))); n.y = Math.max(0, Math.min(Y - 1, Number(n.y ?? 0))); } };
    kirp(this.bolum.plakalar); kirp(this.bolum.kopruler); kirp(this.bolum.halatlar); kirp(this.bolum.carklar as unknown as { x?: number; y?: number }[]);
    for (const p of this.bolum.platformlar ?? []) { p.x = Math.max(0, Math.min(G - 1, p.x)); p.y = Math.max(0, Math.min(Y - 1, p.y)); p.bx = Math.max(0, Math.min(G - 1, p.bx)); p.by = Math.max(0, Math.min(Y - 1, p.by)); p.w = Math.max(1, Math.min(G - p.x, p.w)); }
    const M = (this.bolum.mekanik ?? {}) as Record<string, { x?: number; y?: number }[]>;
    for (const dizi of Object.values(M)) kirp(dizi);
  }

  private geri(): void {
    const s = this.yigin.pop();
    if (!s) { this.bildir('Geri alınacak adım yok.', 1200); return; }
    this.ileriYigin.push(JSON.stringify(this.bolum));
    this.bolum = JSON.parse(s) as OzelBolum;
    this.secim = null;
    this.formDoldur(); this.nesneCiz(); this.listeCiz(); this.ciz();
  }

  private ileriAl(): void {
    const s = this.ileriYigin.pop();
    if (!s) { this.bildir('İleri alınacak adım yok.', 1200); return; }
    this.yigin.push(JSON.stringify(this.bolum));
    this.bolum = JSON.parse(s) as OzelBolum;
    this.secim = null;
    this.formDoldur(); this.nesneCiz(); this.listeCiz(); this.ciz();
  }

  /* ------------------------------ doğrulama / test ------------------------------ */
  private dogrula(): { hatalar: string[]; uyarilar: string[] } {
    const hatalar: string[] = [], uyarilar: string[] = [];
    const b = bolumTemizle(this.bolum);
    if (!b.harita.length) return { hatalar: ['Harita boş'], uyarilar };
    const G = b.harita[0].length, Y = b.harita.length;
    if (G < 12 || Y < 6) hatalar.push('Harita çok küçük (en az 12×6).');
    if (b.harita.some((s) => s.length !== G)) hatalar.push('Satır uzunlukları eşit değil.');
    const duz = b.harita.join('');
    const say = (c: string) => duz.split(c).length - 1;
    if (say('K') !== 1) hatalar.push(`Tam 1 Kor başlangıcı olmalı (şu an ${say('K')}).`);
    if (say('D') !== 1) hatalar.push(`Tam 1 Damla başlangıcı olmalı (şu an ${say('D')}).`);
    if (say('f') < 1) hatalar.push('Kor kapısı yok.');
    if (say('d') < 1) hatalar.push('Damla kapısı yok.');
    if (!/[rbC]/.test(duz)) uyarilar.push('Hiç elmas/sandık yok; bölüm boş görünebilir.');
    if (say('1') + say('2') + say('3') + say('4') + say('5') + say('6') + say('7') + say('8') === 0 && ((b.platformlar ?? []).some((p) => !p.salinim)) && !(b.mekanik?.salonlar ?? []).length) {
      uyarilar.push('Grup kontrollü platform var ama düğme/kol yok.');
    }
    if (hatalar.length) return { hatalar, uyarilar };
    let w: World;
    try { w = new World(new EventBus()); w.yukle(b); } catch (e) { return { hatalar: [(e as Error).message], uyarilar }; }
    const h = (x: number, y: number) => (x < 0 || y < 0 || x >= w.gen || y >= w.yuk ? Hucre.Kaya : w.izgara[y * w.gen + x]);
    const sivi = (v: number) => v === Hucre.Lav || v === Hucre.Su || v === Hucre.Zehir;
    let k: Uint8Array, d: Uint8Array;
    try {
      k = erisilebilir(w, Tur.Kor); d = erisilebilir(w, Tur.Damla);
    } catch (e) { return { hatalar: ['Erişim hesabı başarısız: ' + (e as Error).message], uyarilar }; }
    for (const e of w.elmaslar) {
      if (e.sandikta) continue;
      const x = Math.floor(e.ix / TILE), y = Math.floor(e.iy / TILE);
      if (h(x, y + 1) !== Hucre.Kaya) hatalar.push(`Elmas (${x},${y}) havada.`);
      if (!eriselir(e.tur === Tur.Kor ? k : d, w.gen, x, y)) hatalar.push(`Elmas (${x},${y}) erişilemez.`);
      if (hatalar.length > 8) break;
    }
    for (const s of w.sandiklar) {
      const x = Math.floor(s.x / TILE), y = Math.floor(s.y / TILE);
      if ([-2, -1, 0, 1, 2].some((dx) => sivi(h(x + dx, y + 1)) || sivi(h(x + dx, y + 2)))) hatalar.push(`Sandık (${x},${y}) sıvıya çok yakın.`);
      if (!eriselir(k, w.gen, x, y) && !eriselir(d, w.gen, x, y)) hatalar.push(`Sandık (${x},${y}) erişilemez.`);
    }
    for (const kap of w.kapilar) {
      const x = Math.floor(kap.x / TILE), y = Math.floor(kap.y / TILE);
      if (!eriselir(kap.tur === Tur.Kor ? k : d, w.gen, x, y)) hatalar.push(`${kap.tur === Tur.Kor ? 'Kor' : 'Damla'} kapısı (${x},${y}) erişilemez.`);
    }
    if (!eriselir(k, w.gen, Math.floor(w.kor.ix / TILE), Math.floor(w.kor.iy / TILE))) hatalar.push('Kor başlangıcı geçersiz.');
    if (!eriselir(d, w.gen, Math.floor(w.damla.ix / TILE), Math.floor(w.damla.iy / TILE))) hatalar.push('Damla başlangıcı geçersiz.');
    return { hatalar: hatalar.slice(0, 8), uyarilar };
  }

  private dogrulaCiz(): void {
    const { hatalar, uyarilar } = this.dogrula();
    this.dogrulamaHatalari = hatalar;
    this.dogrulamaUyarilari = uyarilar;
    this.dogrulamaMetni = hatalar.length ? `${hatalar.length} engel` : uyarilar.length ? 'Hazır (uyarı var)' : 'Hazır';
    const el = this.kok.querySelector('#at-dogrulama') as HTMLElement;
    el.textContent = this.dogrulamaMetni;
    el.className = hatalar.length ? 'at-hata' : uyarilar.length ? 'at-uyari' : 'at-iyi';
    el.title = [...hatalar, ...uyarilar].join('\n');
  }

  private testEt(): void {
    const { hatalar, uyarilar } = this.dogrula();
    this.dogrulamaHatalari = hatalar; this.dogrulamaUyarilari = uyarilar;
    this.dogrulaCiz();
    if (hatalar.length) { this.bildir('Önce engelleri çöz: ' + hatalar.join(' '), 5200); return; }
    const b = this.bolum;
    b.atolye = { ...(b.atolye ?? {}), testEdildi: false, onayli: b.atolye?.onayli ?? false, guncelleme: Date.now() };
    this.testId = b.id;
    this.testBekliyor = true;
    this.kok.hidden = true;
    document.body.classList.remove('atolye-acik');
    cancelAnimationFrame(this.raf); this.raf = 0;
    this.ayar.oyna(kopyala(b));
    if (uyarilar.length) this.bildir('Test başladı. Uyarı: ' + uyarilar.join(' '), 3000);
  }

  private onayla(): void {
    if (!this.bolum.atolye?.testEdildi) { this.bildir('Onaylamak için önce “Test et” ile bölümü bitir.', 3200); return; }
    this.bolum.atolye = { ...(this.bolum.atolye ?? {}), onayli: true, guncelleme: Date.now() };
    this.kaydet(true);
    this.onayDugme();
    this.kitaplikCiz();
    this.bildir('Bölüm onaylandı! Arkadaşlarınla paylaşabilirsin.', 3200);
  }

  /* ------------------------------ paylaşım ------------------------------ */
  private paylasAc(): void {
    const k = this.kok.querySelector('#at-paylas') as HTMLElement;
    const t = this.kok.querySelector('#at-paylas-metin') as HTMLTextAreaElement;
    t.value = JSON.stringify(bolumTemizle(this.bolum), null, 2);
    k.hidden = false;
    t.focus(); t.select();
  }

  private async kopyala(): Promise<void> {
    const t = this.kok.querySelector('#at-paylas-metin') as HTMLTextAreaElement;
    try { await navigator.clipboard.writeText(t.value); this.bildir('Kopyalandı. Arkadaşına gönderebilirsin.', 2400); }
    catch { t.select(); document.execCommand('copy'); this.bildir('Kopyalandı.', 1600); }
  }

  private iceAl(): void {
    const t = this.kok.querySelector('#at-paylas-metin') as HTMLTextAreaElement;
    try {
      const v = JSON.parse(t.value) as OzelBolum;
      if (!v || !Array.isArray(v.harita) || !v.harita.length || typeof v.harita[0] !== 'string') throw new Error('Geçerli bir bölüm değil.');
      const b: OzelBolum = {
        ...v,
        id: v.id || 'ozel-' + Date.now().toString(36),
        ad: v.ad || 'İçe alınan bölüm',
        tema: (v.tema || 'orman') as Tema,
        can: v.can || 1,
        atolye: { ...(v.atolye ?? {}), testEdildi: false, onayli: false, guncelleme: Date.now() },
      };
      // aynı kimlik varsa yeni kimlik ver
      if (this.kitaplik.some((x) => x.id === b.id)) b.id = 'ozel-' + Date.now().toString(36);
      this.bolum = b; this.kayitli = false; this.secim = null; this.yigin = []; this.ileriYigin = [];
      (this.kok.querySelector('#at-paylas') as HTMLElement).hidden = true;
      this.formDoldur(); this.nesneCiz(); this.listeCiz(); this.sigdir(); this.ciz();
      this.bildir(`“${b.ad}” içe alındı. “Kaydet” ile kitaplığa ekle.`, 3000);
    } catch (e) {
      this.bildir('JSON okunamadı: ' + (e as Error).message, 3600);
    }
  }

  /* ------------------------------ bildirim ------------------------------ */
  private bildir(metin: string, ms: number): void {
    const t = this.kok.querySelector('#at-toast') as HTMLElement;
    t.textContent = metin; t.hidden = false;
    clearTimeout(this.toastZaman);
    this.toastZaman = window.setTimeout(() => { t.hidden = true; }, ms);
  }
}
