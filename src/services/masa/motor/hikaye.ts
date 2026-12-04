/**
 * Hikâye Zinciri — ortak (co-op) saf kural motoru (2–8 oyuncu, botlarla da).
 * Sırayla herkes hikâyeye bir cümle ekler. Her oyuncunun 2 GİZLİ kelimesi vardır; hikâye bitmeden kendi cümlelerinde
 * doğal biçimde geçirmelidir. Sunucu kelimeyi Türkçe eklerle de tanır (kitap → kitabı, ağaç → ağacın, renk → rengi).
 * Cümle sayısı: kişi başı 4 (2 kişi), 3 (3–4 kişi), 2 (5+ kişi). Sonda herkes en iyi cümleyi oylar (kendi cümlesine değil).
 * Bütün gizli kelimeler yerleştiyse takım kazanır. Puan: takımın yerleştirdiği kelime + en iyi cümle oyu başına 1.
 */
import type { ElSonuc, Motor, Olay } from '../tipler';
import { normal } from './tabu';

export type HikayeHamle = { t: 'yaz'; metin: string } | { t: 'oy'; cumle: number } | { t: 'sureBitti' };
export interface HikayeGorunum {
  tur: 'hikaye';
  asama: 'yaz' | 'oy' | 'bitti';
  sira: string | null;
  oyuncular: string[];
  baslangic: string;
  cumleler: { o: string; metin: string; yerlesen: string[] }[];
  toplamCumle: number;
  /** Bakanın gizli kelimeleri ve yerleşip yerleşmediği */
  benim: { k: string; tamam: boolean }[] | null;
  /** Kişi başı yerleşen kelime adedi (kelimeler gizli) */
  yerlesen: Record<string, number>;
  /** Oyun bitince herkesin kelimeleri */
  kelimeler: Record<string, { k: string; tamam: boolean }[]> | null;
  oyVerenler: string[];
  benimOyum: number | null;
  /** Bitince: cümle başına oy */
  oylar: Record<number, number> | null;
  enIyi: number[];
  bitis: number; sure: number;
  kazandi: boolean | null;
}

const SURE = { yaz: 90_000, oy: 60_000 };
const MAKS = 180;

export const HIKAYE_KELIMELER = [
  'anahtar', 'şemsiye', 'kitap', 'ağaç', 'deniz', 'kedi', 'köpek', 'tren', 'mektup', 'saat', 'ayna', 'harita', 'fener', 'balon', 'kahve',
  'ekmek', 'kapı', 'pencere', 'köprü', 'yıldız', 'bulut', 'yağmur', 'rüzgâr', 'orman', 'nehir', 'gemi', 'bavul',
  'şapka', 'ayakkabı', 'gözlük', 'telefon', 'radyo', 'gitar', 'davul', 'resim', 'fotoğraf', 'pasta', 'çorba', 'limon', 'elma', 'karpuz', 'peynir',
  'tavuk', 'balık', 'kaplumbağa', 'örümcek', 'ejderha', 'robot', 'büyücü', 'korsan', 'aşçı', 'öğretmen', 'doktor', 'postacı', 'bekçi',
  'pazar', 'otobüs', 'bisiklet', 'merdiven', 'bahçe', 'çatı', 'kuyu', 'mağara', 'kale', 'çadır', 'kibrit', 'kutu', 'hazine',
  'sandık', 'para', 'renk', 'şarkı', 'dans', 'rüya', 'gölge', 'güneş', 'bardak', 'yastık', 'battaniye', 'çiçek', 'tohum',
  'lamba', 'fincan', 'çanta', 'pusula', 'şato', 'yelken', 'kulübe', 'tilki',
];
const BASLANGIC = [
  'Kasabaya ilk kar düştüğü sabah, kimse saat kulesinin durduğunu fark etmemişti.',
  'Eski vapur iskeleye yanaştığında güvertede yalnızca bir kişi vardı.',
  'Büyükannemin tavan arasındaki sandık yıllardır kilitliydi.',
  'O gece mahallenin bütün sokak lambaları aynı anda söndü.',
  'Pazar yerinin en köşesinde, kimsenin uğramadığı küçük bir tezgâh vardı.',
  'Uzay istasyonundaki son vardiya sıradan başlamıştı.',
  'Köyün yaşlıları bu dağa çıkılmayacağını hep söylerdi.',
  'Taşınmanın ilk günü, yeni evin duvarından tuhaf bir ses geldi.',
];
const BOT_SABLON = [
  'Tam o sırada köşede unutulmuş bir {k} gözüme çarptı.',
  'Herkes bir anda {k} hakkında konuşmaya başladı.',
  'Kimse {k} meselesinin bu kadar büyüyeceğini tahmin etmemişti.',
  'Yolun sonunda bizi bekleyen tek şey eski bir {k} idi.',
  'Biri fısıldadı: “Cevap {k} ile ilgili olmalı.”',
  'O an aklıma çocukluğumdaki {k} geldi.',
];
const BOT_GENEL = [
  'Bir süre kimse konuşmadı; sadece rüzgârın uğultusu duyuluyordu.',
  'Sonra işler hiç beklenmedik bir yöne döndü.',
  'Hepimiz birbirimize baktık ve aynı şeyi düşündük.',
  'Ama asıl sürpriz henüz gelmemişti.',
];

export interface HikayeDurum {
  tur: 'hikaye';
  oyuncular: string[];
  sira0: number;
  baslangic: string;
  toplamCumle: number;
  cumleler: { o: string; metin: string; yerlesen: string[] }[];
  kelimeler: Record<string, string[]>;
  tamam: Record<string, string[]>;
  asama: 'yaz' | 'oy' | 'bitti';
  basZ: number; bitis: number;
  oylar: Record<string, number>;
  kazandi: boolean | null;
  sonuc: ElSonuc | null;
}

const kopya = (d: HikayeDurum): HikayeDurum => JSON.parse(JSON.stringify(d));
const sirada = (d: HikayeDurum) => d.oyuncular[(d.sira0 + d.cumleler.length) % d.oyuncular.length];
export const cumleSayisiBul = (n: number) => n * (n <= 2 ? 4 : n <= 4 ? 3 : 2);

/** Ünsüz yumuşaması: p→b, ç→c, t→d, k→g/ğ (normal() ç ve ğ'yi zaten c ve g'ye katlar) */
const YUMUSA: Record<string, string> = { p: 'b', c: 'c', t: 'd', k: 'g' };

/**
 * Türkçe ekli eşleşme: cümledeki bir sözcük gizli kelimeyle (ya da yumuşamış köküyle) başlıyorsa ve ek 8 harfi geçmiyorsa
 * kelime geçmiş sayılır. "ağacın", "kitabımı", "rengiyle", "kediler". Listede 4 harften kısa kelime yoktur (yanlış eşleşmesin).
 */
export function kelimeGecti(metin: string, kelime: string): boolean {
  const k = normal(kelime).replace(/\s/g, '');
  if (!k) return false;
  const kokler = [k];
  const son = k[k.length - 1];
  if (YUMUSA[son] && k.length >= 3) kokler.push(k.slice(0, -1) + YUMUSA[son]);
  return normal(metin).split(' ').some((s) => kokler.some((kok) => s.startsWith(kok) && s.length - kok.length <= 8));
}

function oylamaAc(d: HikayeDurum, simdi: number): Olay[] {
  d.asama = 'oy'; d.basZ = simdi; d.bitis = simdi + SURE.oy;
  return [{ t: 'oylama' }];
}

function bitir(d: HikayeDurum): Olay[] {
  d.asama = 'bitti';
  const toplam = d.oyuncular.reduce((t, o) => t + d.kelimeler[o].length, 0);
  const yerlesen = d.oyuncular.reduce((t, o) => t + d.tamam[o].length, 0);
  d.kazandi = yerlesen === toplam;
  const oySayi: Record<string, number> = {};
  for (const c of Object.values(d.oylar)) { const o = d.cumleler[c]?.o; if (o) oySayi[o] = (oySayi[o] || 0) + 1; }
  d.sonuc = {
    neden: 'bitti', kazananlar: d.kazandi ? [...d.oyuncular] : [],
    satirlar: d.oyuncular.map((o) => ({ id: o, puan: yerlesen + (oySayi[o] || 0), kalan: d.kelimeler[o].length - d.tamam[o].length, kazandi: !!d.kazandi, cezalar: [], aciklama: `${yerlesen}/${toplam} kelime · ${oySayi[o] || 0} oy` })),
  };
  return [{ t: 'elBitti', kazandi: d.kazandi }];
}

function cumleEkle(d: HikayeDurum, o: string, metin: string, simdi: number): Olay[] {
  const yeni = d.kelimeler[o].filter((k) => !d.tamam[o].includes(k) && kelimeGecti(metin, k));
  d.tamam[o].push(...yeni);
  d.cumleler.push({ o, metin, yerlesen: yeni });
  const olaylar: Olay[] = [{ t: 'cumle', o, yeni: yeni.length }];
  if (d.cumleler.length >= d.toplamCumle) return [...olaylar, ...oylamaAc(d, simdi)];
  d.basZ = simdi; d.bitis = simdi + SURE.yaz;
  return [...olaylar, { t: 'sira', o: sirada(d) }];
}

/** Oylanabilir cümleler: süre dolmuş boş cümleler hariç */
const oylanir = (d: HikayeDurum, i: number, o: string) => !!d.cumleler[i] && d.cumleler[i].metin !== '' && d.cumleler[i].o !== o;

export const hikayeMotor: Motor = {
  tur: 'hikaye',
  min: 2,
  max: 8,

  elBaslat({ oyuncular, baslayan, rng }) {
    const ids = oyuncular.map((o) => o.id);
    const havuz = [...HIKAYE_KELIMELER];
    const kelimeler: Record<string, string[]> = {};
    for (const o of ids) kelimeler[o] = [0, 1].map(() => havuz.splice(Math.floor(rng() * havuz.length), 1)[0]);
    const simdi = Date.now();
    return {
      tur: 'hikaye', oyuncular: ids, sira0: Math.max(0, baslayan) % ids.length, baslangic: BASLANGIC[Math.floor(rng() * BASLANGIC.length)],
      toplamCumle: cumleSayisiBul(ids.length), cumleler: [], kelimeler, tamam: Object.fromEntries(ids.map((o) => [o, []])),
      asama: 'yaz', basZ: simdi, bitis: simdi + SURE.yaz, oylar: {}, kazandi: null, sonuc: null,
    } satisfies HikayeDurum;
  },

  uygula(durum, oyuncu, hamle) {
    const d0 = durum as HikayeDurum;
    const h = hamle as HikayeHamle & { z?: number };
    if (!h || typeof h !== 'object') return { hata: 'Geçersiz hamle.' };
    if (d0.asama === 'bitti') return { hata: 'Hikâye bitti.' };
    const simdi = typeof h.z === 'number' ? h.z : Date.now();
    const d = kopya(d0);
    switch (h.t) {
      case 'sureBitti': {
        if (simdi < d.bitis - 250) return { hata: 'Süre bitmedi.' };
        if (d.asama === 'yaz') return { durum: d, olaylar: cumleEkle(d, sirada(d), '', simdi) };
        return { durum: d, olaylar: bitir(d) };
      }
      case 'yaz': {
        if (d.asama !== 'yaz' || sirada(d) !== oyuncu) return { hata: 'Sıra sende değil.' };
        if (simdi > d.bitis + 500) return { hata: 'Süre doldu.' };
        const metin = String(h.metin || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, MAKS);
        if (normal(metin).split(' ').filter(Boolean).length < 3) return { hata: 'En az üç sözcüklük bir cümle yaz.' };
        return { durum: d, olaylar: cumleEkle(d, oyuncu, metin, simdi) };
      }
      case 'oy': {
        if (d.asama !== 'oy') return { hata: 'Oylama zamanı değil.' };
        if (simdi > d.bitis + 500) return { hata: 'Süre doldu.' };
        if (!d.oyuncular.includes(oyuncu)) return { hata: 'İzleyiciler oy veremez.' };
        const i = Number(h.cumle);
        if (!Number.isInteger(i) || !oylanir(d, i, oyuncu)) return { hata: 'Kendi cümlen dışında bir cümle seç.' };
        d.oylar[oyuncu] = i;
        const olaylar: Olay[] = [{ t: 'oyVerdi', o: oyuncu }];
        // Oy verebilecek herkes (başkasının cümlesi olan) oy verince biter
        const verebilir = d.oyuncular.filter((o) => d.cumleler.some((_, j) => oylanir(d, j, o)));
        if (verebilir.every((o) => d.oylar[o] != null)) olaylar.push(...bitir(d));
        return { durum: d, olaylar };
      }
      default: return { hata: 'Bilinmeyen hamle.' };
    }
  },

  gorunum(durum, bakan): HikayeGorunum {
    const d = durum as HikayeDurum;
    const bitti = d.asama === 'bitti';
    const liste = (o: string) => d.kelimeler[o].map((k) => ({ k, tamam: d.tamam[o].includes(k) }));
    const oylar: Record<number, number> = {};
    for (const c of Object.values(d.oylar)) oylar[c] = (oylar[c] || 0) + 1;
    const enCok = Math.max(0, ...Object.values(oylar));
    return {
      tur: 'hikaye', asama: d.asama, sira: d.asama === 'yaz' ? sirada(d) : null, oyuncular: d.oyuncular, baslangic: d.baslangic,
      // Yerleşen kelimeler kimin olduğunu ele vermesin diye yalnız sahibine ve oyun bitince gösterilir
      cumleler: d.cumleler.map((c) => ({ ...c, yerlesen: bitti || c.o === bakan ? c.yerlesen : [] })),
      toplamCumle: d.toplamCumle,
      benim: bakan && d.oyuncular.includes(bakan) ? liste(bakan) : null,
      yerlesen: Object.fromEntries(d.oyuncular.map((o) => [o, d.tamam[o].length])),
      kelimeler: bitti ? Object.fromEntries(d.oyuncular.map((o) => [o, liste(o)])) : null,
      oyVerenler: Object.keys(d.oylar), benimOyum: bakan != null ? d.oylar[bakan] ?? null : null,
      oylar: bitti ? oylar : null, enIyi: bitti && enCok > 0 ? Object.keys(oylar).map(Number).filter((i) => oylar[i] === enCok) : [],
      bitis: d.bitis, sure: (d.asama === 'oy' ? SURE.oy : SURE.yaz) / 1000, kazandi: d.kazandi,
    };
  },

  botHamle(durum, bot, rng) {
    const d = durum as HikayeDurum;
    if (!d.oyuncular.includes(bot) || Date.now() < d.basZ + 3000 + (bot.charCodeAt(bot.length - 1) % 7) * 400) return null;
    if (d.asama === 'yaz' && sirada(d) === bot) {
      const kalan = d.kelimeler[bot].filter((k) => !d.tamam[bot].includes(k));
      const benimSiram = d.cumleler.filter((c) => c.o === bot).length;
      const sablon = (l: string[]) => l[(d.cumleler.length + benimSiram) % l.length];
      if (kalan.length) {
        // İki kelime kalmış ve son sırasıysa ikisini birden yerleştir
        const sonSira = d.cumleler.length + d.oyuncular.length >= d.toplamCumle;
        if (sonSira && kalan.length >= 2) return { t: 'yaz', metin: `Elimizde yalnızca bir ${kalan[0]} ve bir ${kalan[1]} kalmıştı, ama bu bize yetecekti.` };
        return { t: 'yaz', metin: sablon(BOT_SABLON).replace('{k}', kalan[0]) };
      }
      return { t: 'yaz', metin: sablon(BOT_GENEL) };
    }
    if (d.asama === 'oy' && d.oylar[bot] == null) {
      const l = d.cumleler.map((_, i) => i).filter((i) => oylanir(d, i, bot));
      return l.length ? { t: 'oy', cumle: l[Math.floor(rng() * l.length)] } : null;
    }
    return null;
  },
  botZamani(durum) {
    const d = durum as HikayeDurum;
    if (d.asama === 'bitti') return null;
    const simdi = Date.now();
    const l = d.oyuncular.map((o) => d.basZ + 3000 + (o.charCodeAt(o.length - 1) % 7) * 400).filter((z) => z > simdi);
    return l.length ? Math.min(...l) : null;
  },
  sonuc(durum) { return (durum as HikayeDurum).sonuc; },
  sureSonu(durum) { const d = durum as HikayeDurum; return d.asama === 'bitti' ? null : d.bitis; },
  saatKaydir(durum, ms) { const d = kopya(durum as HikayeDurum); d.bitis += ms; d.basZ += ms; return d; },
};
