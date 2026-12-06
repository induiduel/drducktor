/**
 * Bölüm parçaları (bulmaca yapı taşları). Her parça: sabit yükseklikte (Y=18) bir ızgara dilimi, kendi düzenekleri ve
 * KENDİ ÇÖZÜM BETİĞİ. Parçalar soldan sağa yan yana dizilir; her parça zemin satırı 14'te (ayak) girer ve çıkar.
 * Bu yüzden derlenen bölüm baştan çözülebilir ve sınamada betikle kanıtlanır. Yeni parça eklerken:
 *   1) ızgarayı `bos(w)` ile başlat, yalnız kendi sütunlarına yaz (0..w-1);
 *   2) giriş (x=0) ve çıkış (x=w-1) sütununda satır 14 boş, satır 15 kaya olsun;
 *   3) betik iki karakteri girişten çıkışa (o+w-0.4 civarına) taşısın;
 *   4) `npx tsx scripts/atessu2-bolum-denetle.ts` ile denetle.
 * Izgara karakterleri: levels.ts başındaki açıklama.
 */
import type { PlatformTanim } from '../levels';
import type { Adim } from '../senaryo';

export const Y = 18;
/** zemin: karakterlerin durduğu satır */
export const ZEMIN = 14;

export type Izgara = string[][];
export interface Ekler {
  platformlar?: PlatformTanim[];
  plakalar?: { x: number; y: number; grup: number }[];
  kopruler?: { x: number; y: number; uz: number; yon: 1 | -1; grup: number }[];
  halatlar?: { ax: number; ay: number; x: number; y: number; w: number }[];
  makaralar?: { ax: number; ay: number; bx: number; by: number; w: number; menzil: number; ustY: number }[];
  carklar?: { x: number; y: number; gecit: { x: number; y: number; w: number; h: number; bx: number; by: number } }[];
}
/** derleyicinin parçaya verdiği bağlam: o = parçanın sol sütunu, p = bu parçanın ilk platform sırası, grup = parçaya ayrılan düzenek grubu (1–4) */
export interface Baglam { o: number; p: number; grup: number; atis: number }
export interface ParcaSonuc { w: number; g: Izgara; ek?: (b: Baglam) => Ekler; betik: (b: Baglam) => Adim[] }

/** zorluk: 1 kolay · 2 orta · 3 zor · 4 çok zor (tek başına). Etiketler bölge uyumu ve çeşitlilik denetimi içindir. */
export interface ParcaTanim { ad: string; aciklama: string; zorluk: number; etiket: string[]; uret: (arg: number) => ParcaSonuc }

export function bos(w: number): Izgara {
  return [Array(w).fill('#'), ...Array.from({ length: 14 }, () => Array(w).fill('.')), ...Array.from({ length: 3 }, () => Array(w).fill('#'))];
}
const koy = (g: Izgara, x: number, y: number, c: string) => { g[y][x] = c; };
const blok = (g: Izgara, x0: number, x1: number, y0: number, y1: number, c = '#') => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y][x] = c; };

/* ------------------------------------------------------------------ parçalar ------------------------------------------------------------------ */

const giris: ParcaTanim = {
  ad: 'giris', aciklama: 'Başlangıç: Kor ve Damla yan yana.', zorluk: 0, etiket: [],
  uret: () => { const g = bos(4); koy(g, 1, 14, 'K'); koy(g, 2, 14, 'D'); return { w: 4, g, betik: () => [] }; },
};

const kapilar: ParcaTanim = {
  ad: 'kapilar', aciklama: 'Bitiş: iki kapı ve meşaleler.', zorluk: 0, etiket: [],
  uret: () => {
    const g = bos(8); koy(g, 3, 14, 'f'); koy(g, 5, 14, 'd'); koy(g, 1, 11, 't'); koy(g, 6, 11, 't');
    return { w: 8, g, betik: ({ o }) => [{ k: ['git', o + 3.5], d: ['git', o + 5.5] }] };
  },
};

/** üç sıvı çukuru: arg 0 lav/su/zehir, 1 lav/su/2 zehir (daha uzun zıplama) */
const sivilar: ParcaTanim = {
  ad: 'sivilar', aciklama: 'Lav, su ve zehir çukurları: atlanır; elmaslar kıyıdan uzakta.', zorluk: 1, etiket: ['lav', 'su', 'zehir'],
  uret: (arg) => {
    const g = bos(12); koy(g, 2, 15, 'L'); koy(g, 5, 15, 'S'); koy(g, 8, 15, 'Z'); if (arg >= 1) koy(g, 9, 15, 'Z'); koy(g, 4, 13, 'r'); koy(g, 7, 13, 'b');
    return { w: 12, g, betik: ({ o }) => [{ k: ['git', o + 1], d: ['git', o + 0.6] }, { k: ['atla', o + 3.5], d: ['atla', o + 3.4] }, { k: ['atla', o + 6.6], d: ['atla', o + 6.5] }, { k: ['atla', o + 10.8], d: ['atla', o + 10.6] }, { k: ['git', o + 11.6], d: ['git', o + 11] }] };
  },
};

/** ateş perdesi + sönük meşale + kaidede sandık: Damla balonla perdeyi söndürür */
const perde: ParcaTanim = {
  ad: 'perde', aciklama: 'Ateş perdesi (Damla su balonuyla söndürür), sönük meşale, kaidede sandık.', zorluk: 2, etiket: ['perde', 'atis', 'sandik', 'mesale'],
  uret: () => {
    const g = bos(12); blok(g, 4, 8, 10, 10); blok(g, 6, 6, 11, 14, 'F'); koy(g, 10, 11, 'u'); koy(g, 1, 11, 't'); blok(g, 9, 9, 13, 14); koy(g, 9, 12, 'C');
    return { w: 12, g, betik: ({ o }) => [{ k: ['git', o + 0.6], d: ['git', o + 1.3] }, { d: ['at', 1, 10] }, { d: ['dur', 30] }, { k: ['git', o + 7.6], d: ['git', o + 8.0] }, { k: ['atla', o + 9.4] }, { d: ['atla', o + 9.5] }, { k: ['atla', o + 11.4], d: ['atla', o + 11.8] }] };
  },
};

/** kutuyu plakaya it → geçit açılır */
const plaka: ParcaTanim = {
  ad: 'plaka', aciklama: 'Tahta kutuyu basma plakasına it; geçit kalkar.', zorluk: 2, etiket: ['kutu', 'plaka', 'gecit'],
  uret: () => {
    const g = bos(12); koy(g, 3, 14, 'B');
    return {
      w: 12, g,
      ek: ({ o, grup }) => ({ plakalar: [{ x: o + 7, y: 14, grup }], platformlar: [{ x: o + 10, y: 11, w: 1, h: 4, bx: o + 10, by: 7, grup, tur: 'gecit' }] }),
      betik: ({ o }) => [{ k: ['git', o + 1.3], d: ['git', o + 0.4] }, { k: ['git', o + 6.69] }, { k: ['dur', 80], d: ['git', o + 5.6] }, { k: ['atla', o + 9.3] }, { d: ['atla', o + 9] }, { k: ['git', o + 11.6], d: ['git', o + 11] }],
    };
  },
};

/** salınan asansörle çıkıntıya çık, kolu çek → geçit */
const asansor: ParcaTanim = {
  ad: 'asansor', aciklama: 'Hiç durmayan asansörle yüksek çıkıntıya bin, kolu çek; geçit açılır.', zorluk: 2, etiket: ['asansor', 'kol', 'gecit'],
  uret: () => {
    const g = bos(16); blok(g, 6, 15, 10, 14); koy(g, 9, 9, '6');
    return {
      w: 16, g,
      ek: ({ o }) => ({ platformlar: [{ x: o + 4, y: 14.5, w: 2, h: 0.5, bx: o + 4, by: 10, grup: 0, salinim: true, hiz: 80 }, { x: o + 12, y: 6, w: 1, h: 4, bx: o + 12, by: 2, grup: 2, tur: 'gecit' }] }),
      betik: ({ o, p }) => [{ k: ['git', o + 3.4], d: ['git', o + 2.6] }, { k: ['plat', p, 14.5], d: ['plat', p, 14.5] }, { k: ['atla', o + 5.3], d: ['atla', o + 4.7] }, { k: ['plat', p, 10], d: ['plat', p, 10] }, { k: ['git', o + 7.5], d: ['git', o + 6.8] }, { k: ['git', o + 11], d: ['git', o + 10.4] }, { k: ['dur', 100] }, { k: ['git', o + 15.4], d: ['git', o + 14.8] }, { k: ['git', o + 16.8], d: ['git', o + 16.3] }],
    };
  },
};

/** buhar bacası + çark → geçit */
const baca: ParcaTanim = {
  ad: 'baca', aciklama: 'Buhar bacasının akımıyla yükseğe çık, çarkı çevir; geçit kalkar.', zorluk: 2, etiket: ['baca', 'cark', 'gecit'],
  uret: () => {
    const g = bos(16); koy(g, 1, 14, 'V'); blok(g, 2, 13, 10, 14);
    return {
      w: 16, g,
      ek: ({ o }) => ({ carklar: [{ x: o + 6, y: 9, gecit: { x: o + 10, y: 6, w: 1, h: 4, bx: o + 10, by: 2 } }] }),
      betik: ({ o }) => [{ k: ['git', o + 1.5], d: ['git', o + 0.4] }, { k: ['dur', 70] }, { k: ['git', o + 4] }, { d: ['git', o + 1.5] }, { d: ['dur', 70] }, { d: ['git', o + 3.2] }, { k: ['git', o + 6.5] }, { k: ['bas', 125, 1] }, { k: ['git', o + 12.5] }, { d: ['git', o + 13.2] }, { k: ['git', o + 15.4], d: ['git', o + 14.8] }, { k: ['git', o + 16.8], d: ['git', o + 16.3] }],
    };
  },
};

/** lav gölü üstünde halatlı sal (ateş topuyla düşürülür) + makara (zor) */
const halat: ParcaTanim = {
  ad: 'halat', aciklama: 'Kor halatı ateş topuyla yakar, sal lava düşer; kutuyla makara kefesi dengelenir. Uzun ve zor.', zorluk: 3, etiket: ['halat', 'atis', 'makara', 'kutu', 'lav'],
  uret: () => {
    const D = 3, W = 31 + D, g = bos(W);
    const bl = (x0: number, x1: number, y0: number, y1: number, c = '#') => blok(g, x0 + D, x1 + D, y0, y1, c);
    bl(-D, W - 1 - D, 15, 17); bl(4, 9, 15, 15, 'L'); bl(1, 2, 12, 14); bl(12, 12, 12, 14); bl(13, 13, 10, 14); bl(14, 16, 8, 14);
    koy(g, 15 + D, 7, 'B'); bl(23, 30, 8, 8); koy(g, 11 + D, 14, 'r'); koy(g, 21 + D, 14, 'b'); koy(g, 0 + D, 10, 't');
    return {
      w: W, g,
      ek: ({ o }) => ({ halatlar: [{ ax: o + D + 6, ay: 1, x: o + D + 4, y: 10, w: 6 }], makaralar: [{ ax: o + D + 17, ay: 11, bx: o + D + 21, by: 11, w: 2, menzil: 3, ustY: 2 }] }),
      betik: ({ o }) => {
        const r = (v: number) => o + D + v - 4;
        return [{ k: ['git', r(3.7)], d: ['git', r(2.6)] }, { k: ['atla', r(5.6)] }, { d: ['git', r(3.7)] }, { d: ['atla', r(5.3)] }, { k: ['at', 1, 30] }, { k: ['dur', 100] },
          { k: ['git', r(7.5)], d: ['git', r(7.5)] }, { k: ['git', r(14.5)], d: ['git', r(14.8)] }, { k: ['atla', r(16.5)], d: ['atla', r(16.5)] }, { k: ['atla', r(17.5)], d: ['atla', r(17.5)] }, { k: ['atla', r(18.4)], d: ['atla', r(18.3)] },
          { k: ['git', r(20.95)] }, { k: ['dur', 90] }, { k: ['atla', r(25.8)], d: ['git', r(20.3)] }, { k: ['atla', r(28.5)] }, { d: ['git', r(20.55)] }, { d: ['atla', r(25.9)] }, { d: ['atla', r(27.8)] },
          { k: ['git', o + W - 0.6], d: ['git', o + W - 1.2] }, { k: ['git', o + W + 0.8], d: ['git', o + W + 0.3] }];
      },
    };
  },
};

/** kutuyu düğmeye it → zehir yarığına köprü iner */
const kopru: ParcaTanim = {
  ad: 'kopru', aciklama: 'Kutuyu düğmenin üstüne it; zehirli yarığın üstüne kalkan köprü iner.', zorluk: 2, etiket: ['kutu', 'dugme', 'kopru', 'zehir'],
  uret: () => {
    const g = bos(12); koy(g, 2, 14, 'B'); koy(g, 4, 14, '3'); blok(g, 6, 10, 15, 15, 'Z');
    return {
      w: 12, g,
      ek: ({ o }) => ({ kopruler: [{ x: o + 6, y: 15, uz: 5, yon: 1, grup: 3 }] }),
      betik: ({ o }) => [{ k: ['git', o + 1.2], d: ['git', o + 0.4] }, { k: ['git', o + 3.69] }, { k: ['dur', 90], d: ['git', o + 2.8] }, { k: ['atla', o + 7.2] }, { d: ['atla', o + 6.8] }, { k: ['git', o + 11.6], d: ['git', o + 11] }],
    };
  },
};

/** blok üstünde canavar: Kor ateş topuyla arındırır */
const canavar: ParcaTanim = {
  ad: 'canavar', aciklama: 'Blok üstündeki canavarı ateş topuyla arındır, sonra üstünden geç.', zorluk: 2, etiket: ['canavar', 'atis'],
  uret: () => {
    const g = bos(12); blok(g, 5, 7, 12, 14); koy(g, 6, 11, 'M');
    return { w: 12, g, betik: ({ o, atis }) => [{ k: ['git', o + 1.5], d: ['git', o + 0.6] }, { k: ['at', 1, atis] }, { k: ['dur', 60] }, { k: ['git', o + 3.7] }, { k: ['atla', o + 6.2] }, { d: ['git', o + 3.7] }, { d: ['atla', o + 5.6] }, { k: ['atla', o + 9.5], d: ['atla', o + 9] }, { k: ['git', o + 11.6], d: ['git', o + 11] }] };
  },
};

/** taşı zehir çukuruna it (köprü olur), sudaki kütük */
const tas: ParcaTanim = {
  ad: 'tas', aciklama: 'Ağır taşı zehir çukuruna iterek doldur; sudaki kütük yüzer.', zorluk: 1, etiket: ['tas', 'kutuk', 'zehir', 'su'],
  uret: () => {
    const g = bos(12); koy(g, 2, 14, 'T'); koy(g, 5, 15, 'Z'); koy(g, 8, 15, 'S'); koy(g, 9, 15, 'S'); koy(g, 8, 13, 'k');
    return { w: 12, g, betik: ({ o }) => [{ k: ['git', o + 1.2], d: ['git', o + 0.4] }, { k: ['git', o + 4.75] }, { d: ['git', o + 3.5] }, { k: ['atla', o + 7.1] }, { d: ['atla', o + 7] }, { k: ['atla', o + 11], d: ['atla', o + 10.6] }, { k: ['git', o + 11.6], d: ['git', o + 11] }] };
  },
};

/** basamaklı tepe: arg = basamak yüksekliği (1–3); tepede elmaslar */
const tepe: ParcaTanim = {
  ad: 'tepe', aciklama: 'Basamaklı tepe: çık ve in; tepede iki elmas. arg = basamak yüksekliği (1–3).', zorluk: 1, etiket: ['zipla'],
  uret: (arg) => {
    const h = Math.max(1, Math.min(3, arg || 1)), g = bos(10);
    blok(g, 2, 7, 15 - h, 14); blok(g, 4, 5, 15 - 2 * h, 14 - h); koy(g, 4, 14 - 2 * h, 'r'); koy(g, 5, 14 - 2 * h, 'b');
    return { w: 10, g, betik: ({ o }) => [{ k: ['git', o + 1.2], d: ['git', o + 0.5] }, { k: ['atla', o + 3.2], d: ['atla', o + 2.6] }, { k: ['atla', o + 4.6], d: ['atla', o + 4.3] }, { k: ['atla', o + 6.6], d: ['atla', o + 6.3] }, { k: ['atla', o + 9.2], d: ['atla', o + 8.8] }, { k: ['git', o + 9.6], d: ['git', o + 9.1] }] };
  },
};

export const PARCALAR: Record<string, ParcaTanim> = { giris, kapilar, sivilar, perde, plaka, asansor, baca, halat, kopru, canavar, tas, tepe };
