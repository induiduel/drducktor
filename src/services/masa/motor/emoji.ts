/**
 * Emoji Bilmece — saf kural motoru (2–10 oyuncu, botlarla da).
 *  - Sunucu bir emoji dizisi gösterir (film/dizi, şarkı, atasözü ya da deyim). Herkes aynı anda yazarak tahmin eder.
 *  - Eşleşme esnektir: büyük/küçük harf, noktalama, boşluk ve Türkçe harfler (ş/s, ı/i…) önemsenmez; 5+ harfli cevapta
 *    tek harf hatası (eksik, fazla ya da yanlış harf) kabul edilir. İki harf uzaktaki tahmine yalnız tahmin edene "çok yakın!" denir.
 *  - Doğru bilen: 60 + kalan süreye göre en çok 120; ilk bilen +30. Bildikten sonra tahmin yazılamaz.
 *  - Süre ilerledikçe cevabın harfleri açılır (%35, %55, %75'te); her açılan ipucu kazanılabilecek puanı düşürür (kalan süre zaten azalır).
 *  - Herkes bilince ya da süre bitince cevap açılır (5 sn), sonra sonraki bilmece. En çok puan kazanır.
 * Bilmeceler motor/emojiBilmece.ts (yalnız sunucu). Durum düz JSON; `uygula` girdiyi değiştirmez.
 */
import type { ElSonuc, Motor, Olay, Rng } from '../tipler';
import { EMOJI_BILMECELER, EMOJI_KATEGORI_AD } from './emojiBilmece';

export type EmojiHamle = { t: 'tahmin'; metin: string } | { t: 'sureBitti' };

export interface EmojiTahmin { o: string; metin: string }
export interface EmojiGorunum {
  tur: 'emoji';
  asama: 'soru' | 'acik' | 'bitti';
  /** Görünümde zorunlu ortak alan */
  sira: string | null;
  no: number;
  toplam: number;
  emoji: string;
  kategori: string;
  /** Cevap kalıbı: açılmamış harf '_' (boşluk ve noktalama olduğu gibi); açılışta tam cevap */
  ipucu: string;
  cevap: string | null;
  bitis: number;
  sure: number;
  /** Bilenler sırasıyla ve kazançları */
  bilenler: { o: string; puan: number }[];
  /** Herkese açık yanlış tahminler (son 30; "çok yakın" olanlar yalnız sahibine görünür) */
  tahminler: EmojiTahmin[];
  puan: Record<string, number>;
  oyuncular: string[];
  bildim: boolean;
}

export interface EmojiDurum {
  tur: 'emoji';
  elNo: number;
  oyuncular: string[];
  botlar: string[];
  toplam: number;
  no: number;
  sure: number;
  botGuc: 'kolay' | 'orta' | 'zor';
  asama: 'soru' | 'acik' | 'bitti';
  bilmece: number;
  kullanilan: number[];
  /** Cevaptaki harflerin açılma sırası (harf dizinleri) */
  acilis: number[];
  /** Açılan ipucu kademesi (0–3) */
  kademe: number;
  basZ: number;
  bitis: number;
  bilenler: { o: string; puan: number; z: number }[];
  tahminler: (EmojiTahmin & { yakin?: boolean })[];
  puan: Record<string, number>;
  bildi: Record<string, number>;
  sonuc: ElSonuc | null;
}

const SORU_SURE = 45_000;
const ACIK_SURE = 5_000;
const IPUCU_ESIK = [0.35, 0.55, 0.75];
const kopya = (d: EmojiDurum): EmojiDurum => JSON.parse(JSON.stringify(d));

/** Karşılaştırma için sadeleştir: küçük harf, Türkçe harfler düz, yalnız harf ve rakam */
export function sadelestir(s: string): string {
  return s.toLocaleLowerCase('tr-TR')
    .replace(/[âà]/g, 'a').replace(/[îı]/g, 'i').replace(/û/g, 'u').replace(/ş/g, 's').replace(/ğ/g, 'g')
    .replace(/ç/g, 'c').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/[^a-z0-9]/g, '');
}
/** Levenshtein uzaklığı, `sinir`ı aşınca erken döner */
export function uzaklik(a: string, b: string, sinir = 3): number {
  if (Math.abs(a.length - b.length) > sinir) return sinir + 1;
  let onceki = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const simdi = [i];
    let enAz = i;
    for (let j = 1; j <= b.length; j++) {
      simdi[j] = Math.min(onceki[j] + 1, simdi[j - 1] + 1, onceki[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      enAz = Math.min(enAz, simdi[j]);
    }
    if (enAz > sinir) return sinir + 1;
    onceki = simdi;
  }
  return onceki[b.length];
}
/** Tahmin cevaba uyuyor mu: 'tam' (tek harf hataya kadar), 'yakin' (iki harf) ya da 'yok' */
export function eslestir(tahmin: string, cevaplar: string[]): 'tam' | 'yakin' | 'yok' {
  const t = sadelestir(tahmin);
  if (!t) return 'yok';
  let sonuc: 'tam' | 'yakin' | 'yok' = 'yok';
  for (const c of cevaplar) {
    const s = sadelestir(c);
    if (t === s) return 'tam';
    const u = uzaklik(t, s, 2);
    if (u <= 1 && s.length >= 5) return 'tam';
    if (u <= 2 && s.length >= 4) sonuc = 'yakin';
  }
  return sonuc;
}

const harfMi = (ch: string) => /[\p{L}\p{N}]/u.test(ch);
const bilmece = (d: EmojiDurum) => EMOJI_BILMECELER[d.bilmece];
/** Şu an açık olan ipucu harfi sayısı */
function acikHarf(d: EmojiDurum): number {
  if (d.asama !== 'soru') return d.acilis.length;
  return Math.floor((d.acilis.length * d.kademe) / 5);
}
/** Sonraki ipucu anı (yoksa null) */
const sonrakiIpucu = (d: EmojiDurum) => (d.kademe < IPUCU_ESIK.length ? d.basZ + IPUCU_ESIK[d.kademe] * d.sure : null);
function kalip(d: EmojiDurum): string {
  const c = [...bilmece(d).c];
  const acik = new Set(d.acilis.slice(0, acikHarf(d)));
  return c.map((ch, i) => (!harfMi(ch) || acik.has(i) ? ch : '_')).join('');
}

function soruAc(d: EmojiDurum, simdi: number, rng: Rng) {
  const bos = EMOJI_BILMECELER.map((_, i) => i).filter((i) => !d.kullanilan.includes(i));
  const havuz = bos.length ? bos : EMOJI_BILMECELER.map((_, i) => i);
  d.bilmece = havuz[Math.floor(rng() * havuz.length) % havuz.length];
  d.kullanilan.push(d.bilmece);
  // Harf açılış sırası: rastgele (ilk harfler biraz önce)
  const harfler = [...bilmece(d).c].map((ch, i) => (harfMi(ch) ? i : -1)).filter((i) => i >= 0);
  d.acilis = harfler.map((i) => ({ i, r: rng() + (i === 0 ? -0.3 : 0) })).sort((a, b) => a.r - b.r).map((x) => x.i);
  d.asama = 'soru'; d.basZ = simdi; d.bitis = simdi + d.sure; d.bilenler = []; d.tahminler = []; d.kademe = 0;
}

function ac(d: EmojiDurum, simdi: number): Olay[] {
  d.asama = 'acik'; d.bitis = simdi + ACIK_SURE;
  return [{ t: 'acildi', cevap: bilmece(d).c, bilen: d.bilenler.length }];
}

function ilerle(d: EmojiDurum, simdi: number, rng: Rng): Olay[] {
  d.no++;
  if (d.no >= d.toplam) {
    d.asama = 'bitti';
    const enCok = Math.max(...d.oyuncular.map((o) => d.puan[o] || 0));
    const kazananlar = enCok > 0 ? d.oyuncular.filter((o) => d.puan[o] === enCok) : [];
    d.sonuc = {
      neden: kazananlar.length ? 'bitti' : 'berabere', kazananlar,
      satirlar: d.oyuncular.map((o) => ({ id: o, puan: d.puan[o] || 0, kalan: 0, kazandi: kazananlar.includes(o), cezalar: [], aciklama: `${d.bildi[o] || 0}/${d.toplam} bilmece` })),
    };
    return [{ t: 'elBitti' }];
  }
  soruAc(d, simdi, rng);
  return [{ t: 'yeniSoru', no: d.no + 1 }];
}

/** Botun bu bilmeceyi bilip bilmeyeceği ve ne zaman (sürenin oranı); bot ve bilmece başına sabit */
function botPlan(d: EmojiDurum, bot: string): number | null {
  let h = (d.no + 1) * 2654435761 + d.bilmece * 97;
  for (const ch of bot) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const r1 = (h >>> 0) % 1000 / 1000, r2 = ((h >>> 10) % 1000) / 1000;
  const oran = d.botGuc === 'zor' ? 0.85 : d.botGuc === 'kolay' ? 0.45 : 0.65;
  if (r1 > oran) return null;
  const bas = d.botGuc === 'zor' ? 0.12 : d.botGuc === 'kolay' ? 0.4 : 0.25;
  return bas + r2 * (0.92 - bas);
}

export const emojiMotor: Motor = {
  tur: 'emoji',
  min: 2,
  max: 10,

  elBaslat({ oyuncular, elNo, rng, ayar }) {
    const ids = oyuncular.map((o) => o.id);
    if (ids.length < 2) throw new Error('Emoji Bilmece en az 2 oyuncuyla oynanır.');
    const d: EmojiDurum = {
      tur: 'emoji', elNo, oyuncular: ids, botlar: oyuncular.filter((o) => o.bot).map((o) => o.id),
      toplam: [10, 15, 20].includes(Number(ayar?.emojiTur)) ? Number(ayar!.emojiTur) : 10, no: 0, sure: SORU_SURE,
      botGuc: (['kolay', 'orta', 'zor'] as const).find((z) => z === ayar?.botZorluk) || 'orta',
      asama: 'soru', bilmece: 0, kullanilan: [], acilis: [], kademe: 0, basZ: 0, bitis: 0, bilenler: [], tahminler: [],
      puan: Object.fromEntries(ids.map((o) => [o, 0])), bildi: {}, sonuc: null,
    };
    soruAc(d, Date.now(), rng);
    return d;
  },

  uygula(durum, oyuncu, hamle, rng) {
    const d0 = durum as EmojiDurum;
    const h = hamle as Partial<EmojiHamle> & { z?: number; metin?: unknown };
    if (!h || typeof h !== 'object' || typeof h.t !== 'string') return { hata: 'Geçersiz hamle.' };
    if (d0.asama === 'bitti') return { hata: 'Oyun bitti.' };
    const simdi = typeof h.z === 'number' ? h.z : Date.now();
    const d = kopya(d0);
    if (h.t === 'sureBitti') {
      const ip = d.asama === 'soru' ? sonrakiIpucu(d) : null;
      if (simdi < d.bitis - 250) {
        if (ip === null || simdi < ip - 250) return { hata: 'Süre bitmedi.' };
        d.kademe++;
        return { durum: d, olaylar: [{ t: 'ipucu', kademe: d.kademe }] };
      }
      return { durum: d, olaylar: d.asama === 'soru' ? ac(d, simdi) : ilerle(d, simdi, rng) };
    }
    if (h.t !== 'tahmin') return { hata: 'Bilinmeyen hamle.' };
    if (d.asama !== 'soru') return { hata: 'Cevap açıklandı; sonraki bilmeceyi bekle.' };
    if (simdi > d.bitis + 500) return { hata: 'Süre doldu.' };
    if (!d.oyuncular.includes(oyuncu)) return { hata: 'İzleyiciler tahmin yazamaz.' };
    if (d.bilenler.some((b) => b.o === oyuncu)) return { hata: 'Bunu bildin; ötekileri bekle.' };
    const metin = String(h.metin ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!sadelestir(metin)) return { hata: 'Bir tahmin yaz.' };
    const b = bilmece(d);
    const e = eslestir(metin, [b.c, ...(b.alt || [])]);
    const olaylar: Olay[] = [];
    if (e === 'tam') {
      const kalan = Math.max(0, Math.min(1, (d.bitis - simdi) / d.sure));
      const ipucuCeza = 10 * d.kademe;
      const puan = Math.max(20, 60 + Math.round(120 * kalan) - ipucuCeza + (d.bilenler.length === 0 ? 30 : 0));
      d.bilenler.push({ o: oyuncu, puan, z: simdi });
      d.puan[oyuncu] = (d.puan[oyuncu] || 0) + puan;
      d.bildi[oyuncu] = (d.bildi[oyuncu] || 0) + 1;
      olaylar.push({ t: 'bildi', o: oyuncu, puan, ilk: d.bilenler.length === 1 });
      if (d.bilenler.length >= d.oyuncular.length) olaylar.push(...ac(d, simdi));
    } else {
      d.tahminler.push({ o: oyuncu, metin, ...(e === 'yakin' ? { yakin: true } : {}) });
      if (d.tahminler.length > 60) d.tahminler.splice(0, d.tahminler.length - 60);
      olaylar.push(e === 'yakin' ? { t: 'yakin', o: oyuncu, kime: oyuncu } : { t: 'tahmin', o: oyuncu });
    }
    return { durum: d, olaylar };
  },

  gorunum(durum, bakan): EmojiGorunum {
    const d = durum as EmojiDurum;
    const b = bilmece(d);
    return {
      tur: 'emoji', asama: d.asama, sira: null, no: Math.min(d.no + 1, d.toplam), toplam: d.toplam,
      emoji: b.e, kategori: EMOJI_KATEGORI_AD[b.k], ipucu: kalip(d), cevap: d.asama === 'soru' ? null : b.c,
      bitis: d.bitis, sure: (d.asama === 'soru' ? d.sure : ACIK_SURE) / 1000,
      bilenler: d.bilenler.map(({ o, puan }) => ({ o, puan })),
      tahminler: d.tahminler.filter((t) => !t.yakin || t.o === bakan || d.asama !== 'soru').slice(-30).map(({ o, metin }) => ({ o, metin })),
      puan: d.puan, oyuncular: d.oyuncular, bildim: !!bakan && d.bilenler.some((x) => x.o === bakan),
    };
  },

  botHamle(durum, bot) {
    const d = durum as EmojiDurum;
    if (d.asama !== 'soru' || !d.oyuncular.includes(bot) || d.bilenler.some((b) => b.o === bot)) return null;
    const p = botPlan(d, bot);
    if (p === null || Date.now() < d.basZ + p * d.sure) return null;
    return { t: 'tahmin', metin: bilmece(d).c };
  },
  botZamani(durum) {
    const d = durum as EmojiDurum;
    if (d.asama !== 'soru') return null;
    const l = d.botlar.filter((o) => !d.bilenler.some((b) => b.o === o)).map((o) => botPlan(d, o)).filter((p): p is number => p !== null)
      .map((p) => d.basZ + p * d.sure).filter((z) => z > Date.now());
    return l.length ? Math.min(...l) : null;
  },
  sonuc(durum) { return (durum as EmojiDurum).sonuc; },
  sureSonu(durum) {
    const d = durum as EmojiDurum;
    if (d.asama === 'bitti') return null;
    const ip = d.asama === 'soru' ? sonrakiIpucu(d) : null;
    return ip !== null && ip < d.bitis ? ip : d.bitis;
  },
  saatKaydir(durum, ms) { const d = kopya(durum as EmojiDurum); d.bitis += ms; d.basZ += ms; return d; },
};
