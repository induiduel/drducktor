/**
 * Sayı Tahmin — saf kural motoru (2 oyuncu). Kurallar:
 *   - Önce herkes gizli bir sayı seçer: 4 basamaklı, rakamları birbirinden farklı, ilk rakamı 0 değil.
 *   - Sonra sırayla rakibin sayısını tahmin edersiniz. Her tahmine ipucu: +n (doğru rakam doğru yerde), −n (doğru rakam yanlış yerde).
 *   - +4 bulan kazanır. İlk tahmin eden bulursa ikinciye son bir hak verilir: o da bulursa berabere.
 *   - Oyuncu başına en çok `SINIR` tahmin; ikisi de dolarsa berabere. Aynı sayı iki kez tahmin edilemez.
 * Gizlilik: gizli sayılar görünümde yalnız sahibine gösterilir; el bitince açılır.
 * Bot: tutarlı aday eleme. kolay: zaman zaman tutarsız tahmin; orta: tutarlı adaylardan rastgele; zor: en kötü durumu en küçük
 *   bırakan tahmin (adaylar azalınca).
 */
import type { BotZorluk, ElSonuc, Motor, Olay, Rng, SayiGorunum, SayiTahmin } from '../tipler';

export const SINIR = 20;

export interface SayiDurum {
  tur: 'sayi';
  elNo: number;
  /** Tahmin sırası: [ilk, ikinci] */
  oyuncular: [string, string];
  gizli: Record<string, string | null>;
  asama: 'secim' | 'tahmin';
  sira: 0 | 1;
  tahminler: SayiTahmin[];
  /** İlk oyuncu buldu; ikinci son hakkını oynuyor */
  sonHak: boolean;
  sonuc: ElSonuc | null;
  zorluk: BotZorluk;
}

export const gecerliSayi = (s: unknown): s is string => typeof s === 'string' && /^[1-9]\d{3}$/.test(s) && new Set(s).size === 4;

/** [+, −] */
export function ipucu(gizli: string, tahmin: string): [number, number] {
  let a = 0, e = 0;
  for (let i = 0; i < 4; i++) { if (tahmin[i] === gizli[i]) a++; else if (gizli.includes(tahmin[i])) e++; }
  return [a, e];
}

/** Bütün geçerli sayılar (4536) */
export const TUM: string[] = (() => {
  const r: string[] = [];
  for (let n = 1000; n <= 9999; n++) { const s = String(n); if (gecerliSayi(s)) r.push(s); }
  return r;
})();

export function rastgeleSayi(rng: Rng): string { return TUM[Math.floor(rng() * TUM.length)]; }

/** Bu oyuncunun şimdiye dek aldığı ipuçlarıyla tutarlı adaylar */
export function adaylar(tahminler: SayiTahmin[], o: string): string[] {
  const benim = tahminler.filter((t) => t.o === o);
  return TUM.filter((s) => benim.every((t) => { const [a, e] = ipucu(s, t.sayi); return a === t.arti && e === t.eksi; }));
}

/** En kötü durumda kalacak aday sayısını en küçük yapan tahmin (aday listesinden) */
function enIyiTahmin(l: string[]): string {
  let en = Infinity, sec = l[0];
  for (const g of l) {
    const kova = new Map<number, number>();
    let kotu = 0;
    for (const s of l) { const [a, e] = ipucu(s, g); const k = a * 10 + e; const v = (kova.get(k) || 0) + 1; kova.set(k, v); if (v > kotu) kotu = v; }
    if (kotu < en) { en = kotu; sec = g; }
  }
  return sec;
}

export function sayiBotTahmin(d: SayiDurum, bot: string, rng: Rng = Math.random): string {
  const z = d.zorluk ?? 'orta';
  const l = adaylar(d.tahminler, bot);
  // Aynı sayı iki kez denenmez (motor reddeder): rastgele seçim denenmemiş bir sayıya düşene dek yinelenir
  const denenen = new Set(d.tahminler.filter((t) => t.o === bot).map((t) => t.sayi));
  const rastgele = () => { for (let i = 0; i < 200; i++) { const s = rastgeleSayi(rng); if (!denenen.has(s)) return s; } return l.find((x) => !denenen.has(x)) ?? rastgeleSayi(rng); };
  if (!l.length) return rastgele();
  if (z === 'kolay' && l.length > 1 && rng() < 0.4) return rastgele();
  if (z === 'zor' && l.length > 2 && l.length <= 600) return enIyiTahmin(l);
  return l[Math.floor(rng() * l.length)];
}

function sonuclandir(d: SayiDurum, kazanan: string | null, aciklama: (id: string) => string): ElSonuc {
  return {
    neden: kazanan ? 'bitti' : 'berabere', kazananlar: kazanan ? [kazanan] : [],
    satirlar: d.oyuncular.map((id) => ({ id, puan: id === kazanan ? 1 : 0, kalan: 0, kazandi: id === kazanan, cezalar: [], aciklama: aciklama(id) })),
  };
}
const sayisi = (d: SayiDurum, o: string) => d.tahminler.filter((t) => t.o === o).length;

export const sayiMotor: Motor = {
  tur: 'sayi', min: 2, max: 2,

  elBaslat({ oyuncular, elNo, baslayan, ayar }) {
    const a = oyuncular[baslayan % 2].id, b = oyuncular[(baslayan + 1) % 2].id;
    const d: SayiDurum = {
      tur: 'sayi', elNo, oyuncular: [a, b], gizli: { [a]: null, [b]: null }, asama: 'secim', sira: 0,
      tahminler: [], sonHak: false, sonuc: null, zorluk: ayar?.botZorluk ?? 'orta',
    };
    return d;
  },

  uygula(durum, oyuncu, hamle) {
    const d = durum as SayiDurum, h = hamle as { t?: string; sayi?: unknown };
    if (d.sonuc) return { hata: 'El bitti.' };
    const ben = d.oyuncular.indexOf(oyuncu);
    if (ben < 0) return { hata: 'Bu masada oyuncu değilsin.' };
    const rakip = d.oyuncular[1 - ben];
    if (h?.t === 'teslim') {
      return { durum: { ...d, sonuc: sonuclandir(d, rakip, (id) => (id === oyuncu ? 'Teslim oldu' : 'Rakip teslim oldu')) }, olaylar: [{ t: 'teslim', o: oyuncu }, { t: 'elBitti' }] };
    }
    if (h?.t === 'sec') {
      if (d.asama !== 'secim') return { hata: 'Sayılar seçildi.' };
      if (d.gizli[oyuncu]) return { hata: 'Sayını zaten seçtin.' };
      if (!gecerliSayi(h.sayi)) return { hata: '4 farklı rakam; ilk rakam 0 olamaz.' };
      const gizli = { ...d.gizli, [oyuncu]: h.sayi };
      const hazir = d.oyuncular.every((o) => gizli[o]);
      const olaylar: Olay[] = [{ t: 'secti', o: oyuncu }];
      if (hazir) olaylar.push({ t: 'sira', o: d.oyuncular[0] });
      return { durum: { ...d, gizli, asama: hazir ? 'tahmin' : 'secim' }, olaylar };
    }
    if (h?.t !== 'tahmin') return { hata: 'Geçersiz hamle.' };
    if (d.asama !== 'tahmin') return { hata: 'Önce ikiniz de sayı seçmelisiniz.' };
    if (ben !== d.sira) return { hata: 'Sıra sende değil.' };
    if (!gecerliSayi(h.sayi)) return { hata: '4 farklı rakam; ilk rakam 0 olamaz.' };
    if (d.tahminler.some((t) => t.o === oyuncu && t.sayi === h.sayi)) return { hata: `${h.sayi} sayısını zaten denedin.` };
    const [arti, eksi] = ipucu(d.gizli[rakip]!, h.sayi);
    const tahminler = [...d.tahminler, { o: oyuncu, sayi: h.sayi, arti, eksi }];
    const y: SayiDurum = { ...d, tahminler, sira: (1 - ben) as 0 | 1 };
    const olaylar: Olay[] = [{ t: 'tahmin', o: oyuncu, sayi: h.sayi, arti, eksi }];
    const ilk = d.oyuncular[0], ikinci = d.oyuncular[1];
    const kac = (id: string) => `${sayisi(y, id)} tahminde`;
    if (ben === 0 && arti === 4) {
      // İlk oyuncu buldu: ikinciye son hak
      y.sonHak = true;
      olaylar.push({ t: 'sira', o: ikinci });
    } else if (ben === 1 && d.sonHak) {
      y.sonuc = arti === 4
        ? sonuclandir(y, null, (id) => `${kac(id)} buldu: berabere`)
        : sonuclandir(y, ilk, (id) => (id === ilk ? `${kac(id)} buldu` : 'Son hakta bulamadı'));
      olaylar.push({ t: 'elBitti' });
    } else if (ben === 1 && arti === 4) {
      y.sonuc = sonuclandir(y, ikinci, (id) => (id === ikinci ? `${kac(id)} buldu` : 'Bulamadı'));
      olaylar.push({ t: 'elBitti' });
    } else if (ben === 1 && sayisi(y, ikinci) >= SINIR) {
      y.sonuc = sonuclandir(y, null, () => `${SINIR} tahminde bulunamadı`);
      olaylar.push({ t: 'elBitti' });
    } else olaylar.push({ t: 'sira', o: d.oyuncular[1 - ben] });
    return { durum: y, olaylar };
  },

  gorunum(durum, bakan) {
    const d = durum as SayiDurum;
    const g: SayiGorunum = {
      tur: 'sayi', elNo: d.elNo, asama: d.sonuc ? 'bitti' : d.asama,
      sira: d.sonuc || d.asama !== 'tahmin' ? '' : d.oyuncular[d.sira],
      sirali: d.oyuncular,
      secti: Object.fromEntries(d.oyuncular.map((o) => [o, !!d.gizli[o]])),
      benim: bakan && d.oyuncular.includes(bakan) ? d.gizli[bakan] : null,
      acik: d.sonuc ? Object.fromEntries(d.oyuncular.map((o) => [o, d.gizli[o] || ''])) : null,
      tahminler: d.tahminler, sonHak: d.sonHak, sinir: SINIR, bitti: !!d.sonuc,
    };
    return g;
  },

  botHamle(durum, bot, rng) {
    const d = durum as SayiDurum;
    if (d.sonuc || !d.oyuncular.includes(bot)) return null;
    if (d.asama === 'secim') return d.gizli[bot] ? null : { t: 'sec', sayi: rastgeleSayi(rng) };
    if (d.oyuncular[d.sira] !== bot) return null;
    return { t: 'tahmin', sayi: sayiBotTahmin(d, bot, rng) };
  },

  sonuc(durum) { return (durum as SayiDurum).sonuc; },
};
