/**
 * Sayı Sırası — ortak (co-op) saf kural motoru (2–8 oyuncu, botlarla da).
 * Seviye N'de herkese 1–100 arası N gizli sayı dağıtılır (deste 100 kart, tekrar yok). Sıra YOKTUR: herkes istediği an
 * elindeki EN KÜÇÜK sayıyı masaya bırakır. Masaya bırakılan sayıdan küçük bir sayı hâlâ birinin elindeyse takım bir can
 * kaybeder ve o küçük sayıların hepsi atılır. Bütün eller boşalınca seviye geçilir.
 * Yıldız (ortak): biri önerir, herkes onaylarsa herkes en küçük sayısını açık atar (can yakmadan bilgi verir).
 * Ödül: 2., 5., 8. seviyeyi geçince +1 yıldız; 3., 6., 9. seviyeyi geçince +1 can (en çok 5 can, 3 yıldız).
 * Seviye sayısı: 2 kişi 12, 3 kişi 10, 4+ kişi 8. Can sıfırlanırsa takım kaybeder; son seviye geçilirse kazanır.
 * Bot zamanlaması: son bırakılan sayıdan kendi sayısına uzaklık × ~0.33 sn bekler (küçük sayılar çabuk, büyükler sabırla).
 */
import type { ElSonuc, Motor, Olay } from '../tipler';

export type SessizHamle = { t: 'oyna' } | { t: 'yildiz' } | { t: 'yildizRed' } | { t: 'sureBitti' };
export interface SessizGorunum {
  tur: 'sessizsira';
  asama: 'oyna' | 'ara' | 'bitti';
  sira: null;
  oyuncular: string[];
  seviye: number; sonSeviye: number;
  can: number; yildiz: number;
  /** Bakanın gizli sayıları (küçükten büyüğe); izleyiciye null */
  benim: number[] | null;
  /** Kişi başı elde kalan sayı adedi */
  kalan: Record<string, number>;
  /** Bu seviyede masaya bırakılanlar (sırayla) */
  masa: { o: string; k: number }[];
  /** Atılan (can ya da yıldızla) sayılar: açık */
  atilan: { o: string; k: number; neden: 'hata' | 'yildiz' }[];
  /** Yıldız önerisini onaylayanlar; öneri yoksa null */
  yildizOneri: string[] | null;
  son: { metin: string; hata: boolean } | null;
  bitis: number;
  kazandi: boolean | null;
}

const ARA = 4_000;
const MAKS_CAN = 5, MAKS_YILDIZ = 3;
const BOT_MS = 330;

export interface SessizDurum {
  tur: 'sessizsira';
  oyuncular: string[];
  botlar: string[];
  seviye: number; sonSeviye: number;
  can: number; yildiz: number;
  eller: Record<string, number[]>;
  masa: { o: string; k: number }[];
  atilan: { o: string; k: number; neden: 'hata' | 'yildiz' }[];
  yildizOneri: string[] | null;
  asama: 'oyna' | 'ara' | 'bitti';
  /** Son bırakma (ya da seviye başı) anı: bot zamanlaması buradan sayar */
  sonZ: number;
  bitis: number;
  son: { metin: string; hata: boolean } | null;
  kazandi: boolean | null;
  sonuc: ElSonuc | null;
}

const kopya = (d: SessizDurum): SessizDurum => JSON.parse(JSON.stringify(d));
export const sonSeviyeBul = (n: number) => (n <= 2 ? 12 : n === 3 ? 10 : 8);

function dagit(d: SessizDurum, rng: () => number) {
  const deste = Array.from({ length: 100 }, (_, i) => i + 1);
  for (let i = deste.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [deste[i], deste[j]] = [deste[j], deste[i]]; }
  let p = 0;
  for (const o of d.oyuncular) d.eller[o] = deste.slice(p, (p += d.seviye)).sort((a, b) => a - b);
  d.masa = []; d.atilan = []; d.yildizOneri = null;
}

function bitir(d: SessizDurum, kazandi: boolean): Olay[] {
  d.asama = 'bitti'; d.kazandi = kazandi;
  const gecilen = kazandi ? d.sonSeviye : d.seviye - 1;
  d.sonuc = {
    neden: 'bitti', kazananlar: kazandi ? [...d.oyuncular] : [],
    satirlar: d.oyuncular.map((o) => ({ id: o, puan: gecilen * 10, kalan: d.eller[o]?.length || 0, kazandi, cezalar: [], aciklama: `${gecilen}/${d.sonSeviye} seviye` })),
  };
  return [{ t: 'elBitti', kazandi }];
}

/** Bütün eller boşsa seviye biter (ödül, son seviye) */
function seviyeDenetle(d: SessizDurum, simdi: number): Olay[] {
  if (d.oyuncular.some((o) => d.eller[o].length)) return [];
  if (d.seviye >= d.sonSeviye) return bitir(d, true);
  const odul: string[] = [];
  if ([2, 5, 8].includes(d.seviye) && d.yildiz < MAKS_YILDIZ) { d.yildiz++; odul.push('+1 yıldız'); }
  if ([3, 6, 9].includes(d.seviye) && d.can < MAKS_CAN) { d.can++; odul.push('+1 can'); }
  const onceki = d.son?.hata ? `${d.son.metin} ` : '';
  d.son = { metin: `${onceki}Seviye ${d.seviye} geçildi!${odul.length ? ` ${odul.join(', ')}` : ''}`, hata: !!onceki };
  d.asama = 'ara'; d.bitis = simdi + ARA;
  return [{ t: 'seviyeGecildi', seviye: d.seviye }];
}

function yildizUygula(d: SessizDurum, simdi: number): Olay[] {
  d.yildiz--; d.yildizOneri = null;
  for (const o of d.oyuncular) { const k = d.eller[o].shift(); if (k != null) d.atilan.push({ o, k, neden: 'yildiz' }); }
  d.son = { metin: 'Yıldız! Herkes en küçük sayısını açtı.', hata: false };
  d.sonZ = simdi;
  return [{ t: 'yildiz' }, ...seviyeDenetle(d, simdi)];
}

/** Botun sayısını bırakacağı an */
function botAni(d: SessizDurum, bot: string): number | null {
  const k = d.eller[bot]?.[0];
  if (k == null) return null;
  const onceki = d.masa.length ? d.masa[d.masa.length - 1].k : d.atilan.length ? Math.max(...d.atilan.map((a) => a.k)) : 0;
  const ara = Math.max(0, k - onceki);
  // Sayıya bağlı küçük sapma: her bot aynı anda davranmasın (tekrar sorulduğunda değişmesin diye rng değil)
  const sapma = ((k * 37 + bot.length * 11) % 9) * 60;
  return d.sonZ + 1200 + ara * BOT_MS + sapma;
}

export const sessizMotor: Motor = {
  tur: 'sessizsira',
  min: 2,
  max: 8,

  elBaslat({ oyuncular, elNo: _elNo, rng }) {
    const ids = oyuncular.map((o) => o.id);
    const simdi = Date.now();
    const d: SessizDurum = {
      tur: 'sessizsira', oyuncular: ids, botlar: oyuncular.filter((o) => o.bot).map((o) => o.id),
      seviye: 1, sonSeviye: sonSeviyeBul(ids.length), can: Math.min(MAKS_CAN, Math.max(2, ids.length)), yildiz: 1,
      eller: {}, masa: [], atilan: [], yildizOneri: null, asama: 'oyna', sonZ: simdi, bitis: 0, son: null, kazandi: null, sonuc: null,
    };
    dagit(d, rng);
    return d;
  },

  uygula(durum, oyuncu, hamle, rng) {
    const d0 = durum as SessizDurum;
    const h = hamle as SessizHamle & { z?: number };
    if (!h || typeof h !== 'object') return { hata: 'Geçersiz hamle.' };
    if (d0.asama === 'bitti') return { hata: 'Oyun bitti.' };
    const simdi = typeof h.z === 'number' ? h.z : Date.now();
    const d = kopya(d0);
    if (h.t === 'sureBitti') {
      if (d.asama !== 'ara' || simdi < d.bitis - 250) return { hata: 'Süre bitmedi.' };
      d.seviye++; d.asama = 'oyna'; d.sonZ = simdi; d.son = null;
      dagit(d, rng);
      return { durum: d, olaylar: [{ t: 'seviye', seviye: d.seviye }] };
    }
    if (!d.oyuncular.includes(oyuncu)) return { hata: 'Bu masada oyuncu değilsin.' };
    if (d.asama !== 'oyna') return { hata: 'Yeni seviye birazdan başlıyor.' };
    switch (h.t) {
      case 'oyna': {
        const el = d.eller[oyuncu];
        if (!el.length) return { hata: 'Elinde sayı kalmadı.' };
        const k = el.shift()!;
        d.masa.push({ o: oyuncu, k });
        d.sonZ = simdi;
        if (d.yildizOneri) d.yildizOneri = null; // biri oynadıysa öneri düşer
        const olaylar: Olay[] = [{ t: 'birakti', o: oyuncu, k }];
        const kucukler: { o: string; k: number }[] = [];
        for (const o of d.oyuncular) while (d.eller[o].length && d.eller[o][0] < k) kucukler.push({ o, k: d.eller[o].shift()! });
        if (kucukler.length) {
          d.can--;
          for (const x of kucukler) d.atilan.push({ ...x, neden: 'hata' });
          d.son = { metin: `${k} erken bırakıldı! Daha küçük ${kucukler.map((x) => x.k).join(', ')} atıldı, 1 can gitti.`, hata: true };
          olaylar.push({ t: 'hata', o: oyuncu, k, atilan: kucukler });
          if (d.can <= 0) return { durum: d, olaylar: [...olaylar, ...bitir(d, false)] };
        } else d.son = null;
        olaylar.push(...seviyeDenetle(d, simdi));
        return { durum: d, olaylar };
      }
      case 'yildiz': {
        if (d.yildiz <= 0) return { hata: 'Yıldız kalmadı.' };
        if (!d.eller[oyuncu].length && !d.yildizOneri) return { hata: 'Elin boşken yıldız öneremezsin.' };
        const oneri = d.yildizOneri || [];
        if (oneri.includes(oyuncu)) return { hata: 'Zaten onayladın.' };
        oneri.push(oyuncu); d.yildizOneri = oneri;
        // Elinde sayı kalmayanların onayı gerekmez
        if (d.oyuncular.every((o) => oneri.includes(o) || !d.eller[o].length)) return { durum: d, olaylar: yildizUygula(d, simdi) };
        return { durum: d, olaylar: [{ t: 'yildizOneri', o: oyuncu }] };
      }
      case 'yildizRed': {
        if (!d.yildizOneri) return { hata: 'Öneri yok.' };
        d.yildizOneri = null;
        return { durum: d, olaylar: [{ t: 'yildizRed', o: oyuncu }] };
      }
      default: return { hata: 'Bilinmeyen hamle.' };
    }
  },

  gorunum(durum, bakan): SessizGorunum {
    const d = durum as SessizDurum;
    const oyuncu = !!bakan && d.oyuncular.includes(bakan);
    return {
      tur: 'sessizsira', asama: d.asama, sira: null, oyuncular: d.oyuncular, seviye: d.seviye, sonSeviye: d.sonSeviye, can: d.can, yildiz: d.yildiz,
      benim: oyuncu ? [...d.eller[bakan!]] : null,
      kalan: Object.fromEntries(d.oyuncular.map((o) => [o, d.eller[o].length])),
      masa: d.masa, atilan: d.atilan, yildizOneri: d.yildizOneri, son: d.son, bitis: d.bitis, kazandi: d.kazandi,
    };
  },

  botHamle(durum, bot) {
    const d = durum as SessizDurum;
    if (d.asama !== 'oyna' || !d.eller[bot]) return null;
    // Yıldız önerisine katıl: elindeki sayı büyükse (yıldız bilgi kazandırır) hep onaylar
    if (d.yildizOneri && !d.yildizOneri.includes(bot) && d.eller[bot].length) return { t: 'yildiz' };
    const an = botAni(d, bot);
    if (an == null || Date.now() < an) return null;
    return { t: 'oyna' };
  },
  botZamani(durum) {
    const d = durum as SessizDurum;
    if (d.asama !== 'oyna') return null;
    // Bütün koltuklar için (sonradan bota devredilen koltuk da uyansın); geçmiş anlar insanındır, atlanır
    const simdi = Date.now();
    const l = d.oyuncular.map((o) => botAni(d, o)).filter((z): z is number => z != null && z > simdi);
    return l.length ? Math.min(...l) : null;
  },
  sonuc(durum) { return (durum as SessizDurum).sonuc; },
  sureSonu(durum) { const d = durum as SessizDurum; return d.asama === 'ara' ? d.bitis : null; },
  saatKaydir(durum, ms) { const d = kopya(durum as SessizDurum); d.bitis += ms; d.sonZ += ms; return d; },
};
