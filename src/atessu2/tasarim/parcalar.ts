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
import type { EtkilesimTanim, PlatformTanim } from '../levels';
import type { MekanikVeri } from '../mekanik/tanim';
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
  mekanik?: MekanikVeri;
  /** etkileşilebilir ögeler: tüccar, çeşme, tabela */
  etkilesimler?: EtkilesimTanim[];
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
    const g = bos(12); koy(g, 2, 14, 'B'); koy(g, 4, 14, '3'); blok(g, 6, 10, 15, 15, 'Z'); koy(g, 3, 13, 'r'); koy(g, 9, 13, 'b');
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
    const g = bos(12); koy(g, 2, 14, 'T'); koy(g, 5, 15, 'Z'); koy(g, 8, 15, 'S'); koy(g, 9, 15, 'S'); koy(g, 8, 13, 'k'); koy(g, 3, 13, 'r'); koy(g, 10, 13, 'b');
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

/* ---------------------------------------------------------------- ek mekanizma parçaları ---------------------------------------------------------------- */

/** akıntı şeridi: suya/boşluğa değil, yürüyüş yoluna yatay akıntı; sola yürümek zor, sağa kolay */
const akinti: ParcaTanim = {
  ad: 'akinti', aciklama: 'Akıntı şeridi: sağa doğru akar; akıntıyla yürü, elmasları topla.', zorluk: 2, etiket: ['akinti'],
  uret: () => {
    const g = bos(14);
    koy(g, 4, 13, 'r'); koy(g, 9, 13, 'b');
    return {
      w: 14, g,
      ek: ({ o }) => ({ mekanik: { akintilar: [{ x: o + 3, y: 11, w: 8, h: 3, dx: 1.6 }] } }),
      betik: ({ o }) => [{ k: ['git', o + 1], d: ['git', o + 0.6] }, { k: ['git', o + 5.5], d: ['git', o + 5.1] }, { k: ['git', o + 12.6], d: ['git', o + 12.2] }],
    };
  },
};

/** donan su: buz tutunca Kor üstünden geçer; çözülmeden karşıya varılmalı */
const buz: ParcaTanim = {
  ad: 'buz', aciklama: 'Donan akıntı: su buz tutunca Kor üstünden geçer, çözülünce söner. Damla suda yüzer.', zorluk: 2, etiket: ['buz', 'su'],
  uret: () => {
    const g = bos(14);
    for (let x = 5; x <= 9; x++) { koy(g, x, 14, 'S'); koy(g, x, 15, 'S'); }
    koy(g, 7, 13, 'r');
    return {
      w: 14, g,
      ek: ({ o }) => ({ mekanik: { buzlar: [{ x: o + 5, w: 5, periyot: 14, faz: 0.05 }] } }),
      betik: ({ o }) => [{ k: ['git', o + 2.4], d: ['git', o + 1.9] }, { k: ['git', o + 7], d: ['git', o + 6.6] }, { k: ['git', o + 12.6], d: ['git', o + 12.2] }],
    };
  },
};

/** gelgit: su yükselip iner; su inince Kor geçer, Damla yüzerek geçer */
const gelgit: ParcaTanim = {
  ad: 'gelgit', aciklama: 'Gelgit: su yükselince Kor\'u söndürür; su inince geç. Damla yüzerek geçer.', zorluk: 3, etiket: ['gelgit', 'su'],
  uret: () => {
    const g = bos(14);
    koy(g, 7, 13, 'r');
    return {
      w: 14, g,
      ek: ({ o }) => ({ mekanik: { gelgitler: [{ x: o + 4, w: 6, ust: 10, alt: 15.2, periyot: 18, faz: 0.55 }] } }),
      betik: ({ o }) => [
        { k: ['git', o + 2.5], d: ['git', o + 4.6] },
        { k: ['git', o + 8.4], d: ['git', o + 9] },
        { k: ['git', o + 12.6], d: ['git', o + 12.2] },
      ],
    };
  },
};

/** körük: aralıklı rüzgâr; rüzgâr eserken atla, durunca bekle */
const koruk: ParcaTanim = {
  ad: 'koruk', aciklama: 'Körük: aralıklı rüzgâr savurur; rüzgâr dinince geç.', zorluk: 2, etiket: ['koruk'],
  uret: () => {
    const g = bos(12);
    koy(g, 8, 13, 'r');
    return {
      w: 12, g,
      ek: ({ o }) => ({ mekanik: { korukler: [{ x: o + 4, y: 10, w: 5, h: 4, dx: -1.8, periyot: 5, faz: 0.5 }] } }),
      betik: ({ o }) => [{ k: ['git', o + 3.2], d: ['git', o + 2.8] }, { k: ['dur', 150], d: ['dur', 120] }, { k: ['git', o + 11.6], d: ['git', o + 11.1] }],
    };
  },
};

/** kükürt kabarcığı: üstündeki karakteri havuza fırlatır; yüksek çıkıntıya çıkarır */
const kukurt: ParcaTanim = {
  ad: 'kukurt', aciklama: 'Kükürt kabarcığı patlayınca seni yukarı fırlatır; havada yön verip çıkıntıya bin.', zorluk: 3, etiket: ['kukurt'],
  uret: () => {
    const g = bos(14);
    blok(g, 9, 13, 8, 8); koy(g, 11, 7, 'r');
    koy(g, 6, 14, '.');
    return {
      w: 14, g,
      ek: ({ o }) => ({ mekanik: { kukurtler: [{ x: o + 6, y: 14, periyot: 4, faz: 0.1, guc: 980 }] } }),
      betik: ({ o }) => [
        { k: ['git', o + 6.2], d: ['git', o + 3.4] },
        { k: ['dur', 60], d: ['git', o + 2] },
        { k: ['git', o + 11.4], d: ['git', o + 4.5] },
        { k: ['git', o + 12.6], d: ['git', o + 12.2] },
      ],
    };
  },
};

/** düşen kaya: aralıklı düşen kaya; altından zamanlamayla geçilir */
const dusenKaya: ParcaTanim = {
  ad: 'dusenKaya', aciklama: 'Kanyondan aralıklı kaya düşer; gölgesini gör, zamanla geç.', zorluk: 3, etiket: ['dusenKaya'],
  uret: () => {
    const g = bos(14);
    koy(g, 8, 13, 'r');
    return {
      w: 14, g,
      ek: ({ o }) => ({ mekanik: { kayalar: [{ x: o + 6, ust: 2, alt: 13, periyot: 3.2, faz: 0 }] } }),
      betik: ({ o }) => [{ k: ['git', o + 4], d: ['git', o + 3.5] }, { k: ['dur', 100], d: ['dur', 80] }, { k: ['git', o + 9], d: ['git', o + 8.5] }, { k: ['dur', 60], d: ['dur', 30] }, { k: ['git', o + 12.6], d: ['git', o + 12.2] }],
    };
  },
};

/** kemik köprü: yalnız birini taşır; ikisi birden binerse kırılır, bağlı geçit açılır */
const kemikKopru: ParcaTanim = {
  ad: 'kemikKopru', aciklama: 'Kemik köprü tek kişilik: tek tek geç. İkiniz birden binerseniz kırılır.', zorluk: 3, etiket: ['kemikKopru'],
  uret: () => {
    const g = bos(14);
    for (let x = 5; x <= 9; x++) koy(g, x, 15, 'Z');
    koy(g, 7, 13, 'r');
    return {
      w: 14, g,
      ek: ({ o }) => ({ mekanik: { kemikler: [{ x: o + 5, y: 15, w: 5, hedef: '' }] } }),
      betik: ({ o }) => [
        { k: ['git', o + 6.5], d: ['git', o + 2.4] },
        { k: ['git', o + 8.4] },
        { k: ['git', o + 12.6], d: ['git', o + 6.6] },
        { d: ['git', o + 9.2] },
        { d: ['git', o + 12.2] },
      ],
    };
  },
};

/** dönen salon: iki geçit dönüşümlü açılır; ikinci karakter de hedefe bağlı */
const donenSalon: ParcaTanim = {
  ad: 'donenSalon', aciklama: 'Dönen salon: iki geçit sırayla açılır; iki karakter geçişleri paylaşır.', zorluk: 3, etiket: ['donenSalon', 'gecit'],
  uret: () => {
    const g = bos(14);
    return {
      w: 14, g,
      ek: ({ o, p }) => ({
        platformlar: [{ x: o + 5, y: 10, w: 1, h: 4, bx: o + 5, by: 6, grup: 2, tur: 'gecit' }, { x: o + 9, y: 10, w: 1, h: 4, bx: o + 9, by: 6, grup: 3, tur: 'gecit' }],
        mekanik: { salonlar: [{ hedef: 'grup:2', periyot: 6, faz: 0 }, { hedef: 'grup:3', periyot: 6, faz: 0.5 }] },
      }),
      betik: ({ o }) => [{ k: ['git', o + 3], d: ['git', o + 2.4] }, { k: ['dur', 190], d: ['dur', 190] }, { k: ['atla', o + 6], d: ['atla', o + 6.4] }, { k: ['atla', o + 8], d: ['atla', o + 8.4] }, { k: ['git', o + 12.6], d: ['git', o + 12.2] }],
    };
  },
};

/** lav sörfü: akan lavın üstünde tahta; Damla lavda yanmaz */
const lavSurfu: ParcaTanim = {
  ad: 'lavSurfu', aciklama: 'Lav sörfü: akan lavın üstünde obsidyen tahta sürükler; Damla lavda yanmaz.', zorluk: 3, etiket: ['lavSurfu', 'lav'],
  uret: () => {
    const g = bos(16);
    for (let x = 4; x <= 11; x++) { koy(g, x, 15, 'L'); koy(g, x, 16, 'L'); }
    koy(g, 7, 13, 'b');
    return {
      w: 16, g,
      ek: ({ o }) => ({ mekanik: { surfler: [{ x: o + 4, y: 13, w: 8, h: 3, dx: 1.7 }] } }),
      betik: ({ o }) => [{ k: ['git', o + 2.5], d: ['git', o + 2.2] }, { k: ['git', o + 13.6], d: ['git', o + 13.6] }],
    };
  },
};

/** ışınlanma: iki çember arasında anında geçiş; ikisi de erişir */
const isinlanma: ParcaTanim = {
  ad: 'isinlanma', aciklama: 'Işınlanma çemberleri: girip öbür çıkıştan çık; yarığı aş.', zorluk: 3, etiket: ['isinlanma'],
  uret: () => {
    const g = bos(16);
    for (let x = 7; x <= 9; x++) { koy(g, x, 15, 'Z'); koy(g, x, 16, 'Z'); }
    return {
      w: 16, g,
      ek: ({ o }) => ({ mekanik: { isinlanmalar: [{ ax: o + 5, ay: 14, bx: o + 11, by: 14 }] } }),
      betik: ({ o }) => [{ k: ['git', o + 4.6], d: ['git', o + 4.3] }, { k: ['dur', 30], d: ['dur', 30] }, { k: ['git', o + 13.6], d: ['git', o + 13.2] }],
    };
  },
};

/** boru: üstüne basanı fırlatır; yüksekteki çıkıntıya çıkarır */
const boru: ParcaTanim = {
  ad: 'boru', aciklama: 'Mağara borusu: üstüne basınca seni ileri/yukarı fırlatır; çıkıntıya bin.', zorluk: 2, etiket: ['boru'],
  uret: () => {
    const g = bos(16); blok(g, 9, 14, 11, 11); koy(g, 12, 10, 'r');
    return {
      w: 16, g,
      ek: ({ o }) => ({ mekanik: { borular: [{ x: o + 4, y: 14, yon: 1, guc: 470 }] } }),
      betik: ({ o }) => [{ k: ['git', o + 4], d: ['git', o + 2] }, { k: ['dur', 60], d: ['git', o + 4.4] }, { k: ['git', o + 15.6], d: ['git', o + 15.2] }],
    };
  },
};

/** mıknatıs: kutuyu kendine çeker; kutuyu plakaya çekip geçidi aç */
const miknatis: ParcaTanim = {
  ad: 'miknatis', aciklama: 'Mıknatıs tahta kutuyu çeker; kutuyu plakaya çek, geçit açılsın.', zorluk: 3, etiket: ['miknatis', 'kutu', 'gecit'],
  uret: () => {
    const g = bos(14); koy(g, 2, 14, 'B'); koy(g, 5, 13, 'r'); koy(g, 10, 13, 'b');
    return {
      w: 14, g,
      ek: ({ o, grup }) => ({
        plakalar: [{ x: o + 8, y: 14, grup: grup || 4 }],
        platformlar: [{ x: o + 11, y: 11, w: 1, h: 3, bx: o + 11, by: 7, grup: grup || 4, tur: 'gecit' }],
        mekanik: { miktaraslar: [{ x: o + 5.5, y: 13, yaricap: 4 }] },
      }),
      betik: ({ o }) => [{ k: ['git', o + 1.4], d: ['git', o + 0.6] }, { k: ['git', o + 4], d: ['git', o + 2.4] }, { k: ['dur', 200] }, { k: ['git', o + 12.6], d: ['git', o + 12.2] }],
    };
  },
};

/** büyüyen sarmaşık: bekle, yukarı uzasın; tırmanarak çıkıntıya çık */
const sarmasik: ParcaTanim = {
  ad: 'sarmasik', aciklama: 'Büyüyen sarmaşık: filizlenince tırman, yüksekteki çıkıntıya çık.', zorluk: 2, etiket: ['sarmasik'],
  uret: () => {
    const g = bos(14); blok(g, 10, 13, 8, 8); koy(g, 12, 7, 'r'); koy(g, 3, 13, 'b');
    return {
      w: 14, g,
      ek: ({ o }) => ({ mekanik: { sarmasiklar: [{ x: o + 7, y: 9, boy: 5, sure: 5, faz: 0 }] } }),
      betik: ({ o }) => [{ k: ['git', o + 7.2], d: ['git', o + 2] }, { k: ['dur', 260], d: ['git', o + 4] }, { k: ['git', o + 12.6], d: ['git', o + 12.2] }],
    };
  },
};

/** vagon: raylar üstünde gidip gelir; zemin hizasında köprü olur */
const vagon: ParcaTanim = {
  ad: 'vagon', aciklama: 'Maden vagonu raylarda gidip gelir; üstüne bin, karşıya in.', zorluk: 3, etiket: ['vagon'],
  uret: () => {
    const g = bos(22);
    // ray aralığı poison; vagon zemin hizasında (row 15 üstü) gezinir
    for (let x = 8; x <= 15; x++) koy(g, x, 15, 'Z');
    koy(g, 11, 13, 'r');
    return {
      w: 22, g,
      ek: ({ o }) => ({ mekanik: { vagonlar: [{ x: o + 7, y: 15, w: 3, bx: o + 13, by: 15, periyot: 12, faz: 0 }] } }),
      betik: ({ o }) => [
        { k: ['bin', -1, o + 7], d: ['bin', -1, o + 7] },
        { k: ['git', o + 9], d: ['git', o + 8.7] },
        { k: ['bin', -1, o + 13], d: ['bin', -1, o + 13] },
        { k: ['git', o + 18.6], d: ['git', o + 18.2] },
      ],
    };
  },
};

/** kırılgan bulut: üstünde beklersen dağılır; hızlı geç */
const kirilganBulut: ParcaTanim = {
  ad: 'kirilganBulut', aciklama: 'Kırılgan bulut: üstünde oyalanırsan dağılır; hızlı geç.', zorluk: 2, etiket: ['kirilganBulut'],
  uret: () => {
    const g = bos(14); blok(g, 5, 9, 15, 17, 'Z');
    return {
      w: 14, g,
      ek: ({ o }) => ({ mekanik: { kirilganBulutlar: [{ x: o + 5, y: 13, w: 5, sure: 1.6, yenilen: 4 }] } }),
      betik: ({ o }) => [{ k: ['git', o + 4], d: ['git', o + 2.5] }, { k: ['atla', o + 7.5], d: ['atla', o + 7.2] }, { k: ['git', o + 12.6], d: ['git', o + 12.2] }],
    };
  },
};

/** eğik güverte: kayar zemin; yukarı koş, aşağı süzül */
const egikGuverte: ParcaTanim = {
  ad: 'egikGuverte', aciklama: 'Eğik güverte: zemin seni aşağı kaydırır; zıplayarak yukarı tırman.', zorluk: 2, etiket: ['egikGuverte'],
  uret: () => {
    const g = bos(12); blok(g, 4, 8, 12, 12); koy(g, 6, 11, 'r');
    return {
      w: 12, g,
      ek: ({ o }) => ({ mekanik: { guverteler: [{ x: o + 4, y: 12, w: 5, h: 1, yon: -1 }] } }),
      betik: ({ o }) => [{ k: ['git', o + 3], d: ['git', o + 2.5] }, { k: ['atla', o + 6], d: ['atla', o + 5.6] }, { k: ['atla', o + 7], d: ['atla', o + 6.6] }, { k: ['git', o + 11.6], d: ['git', o + 11.1] }],
    };
  },
};

/** fener balığı: karanlıkta dolaşan ışık; yolu aydınlatır */
const fenerBaligi: ParcaTanim = {
  ad: 'fenerBaligi', aciklama: 'Fener balığı karanlıkta dolaşıp yolu aydınlatır; elmasları topla.', zorluk: 1, etiket: ['fenerBaligi'],
  uret: () => {
    const g = bos(12); koy(g, 5, 13, 'r'); koy(g, 8, 13, 'b');
    return {
      w: 12, g,
      ek: ({ o }) => ({ mekanik: { fenerler: [{ x: o + 4, y: 11, min: o + 3, max: o + 9, periyot: 8, faz: 0 }] } }),
      betik: ({ o }) => [{ k: ['git', o + 1], d: ['git', o + 0.6] }, { k: ['git', o + 6], d: ['git', o + 5.5] }, { k: ['git', o + 10.6], d: ['git', o + 10.1] }],
    };
  },
};

/** hava kabarcığı: Kor'a suya dayanıklılık; su havuzundan geçer */
const havaKabarcigi: ParcaTanim = {
  ad: 'havaKabarcigi', aciklama: 'Hava kabarcığı Kor\'u sarar: kısa süre suya dayanır, havuzu geç.', zorluk: 3, etiket: ['havaKabarcigi', 'su'],
  uret: () => {
    const g = bos(14);
    for (let x = 6; x <= 10; x++) { koy(g, x, 14, 'S'); koy(g, x, 15, 'S'); }
    koy(g, 8, 13, 'r');
    return {
      w: 14, g,
      ek: ({ o }) => ({ mekanik: { kabarciklar: [{ x: o + 4, y: 13 }] } }),
      betik: ({ o }) => [{ k: ['git', o + 4], d: ['git', o + 2] }, { k: ['dur', 30], d: ['git', o + 3] }, { k: ['git', o + 12.6], d: ['git', o + 12.2] }],
    };
  },
};

/** gölge bulutu: Damla'ya lava dayanıklılık; lav havuzundan geçer */
const golgeBulutu: ParcaTanim = {
  ad: 'golgeBulutu', aciklama: 'Gölge bulutu Damla\'yı serinletir: kısa süre lava dayanır, gölü geç.', zorluk: 3, etiket: ['golgeBulutu', 'lav'],
  uret: () => {
    const g = bos(14);
    for (let x = 6; x <= 10; x++) { koy(g, x, 14, 'L'); koy(g, x, 15, 'L'); }
    koy(g, 8, 13, 'b');
    return {
      w: 14, g,
      ek: ({ o }) => ({ mekanik: { bulutlar: [{ x: o + 4, y: 13 }] } }),
      betik: ({ o }) => [{ k: ['git', o + 2], d: ['git', o + 4] }, { k: ['git', o + 5], d: ['dur', 30] }, { k: ['git', o + 12.6], d: ['git', o + 12.2] }],
    };
  },
};

/** alt parçaları yan yana birleştirir: uzun ve çok düzenekli bulmacalar tek parça olarak yazılır.
 *  Her alt parçanın çözüm betiği kendi sütun kaydırmasıyla (o) eklenir; platform sıraları korunur. */
function birlestir(liste: { ad: string; arg?: number }[]): ParcaSonuc {
  const altlar = liste.map((x) => { const t = PARCALAR[x.ad]; if (!t) throw new Error('bilinmeyen alt parça ' + x.ad); return t.uret(x.arg ?? 0); });
  const W = altlar.reduce((a, p) => a + p.w, 0);
  const g = bos(W);
  let off = 0;
  for (const p of altlar) { for (let y = 0; y < Y; y++) for (let x = 0; x < p.w; x++) g[y][off + x] = p.g[y][x]; off += p.w; }
  return {
    w: W, g,
    ek: (b) => {
      const out: Ekler = {};
      let o2 = b.o, p2 = b.p;
      for (const p of altlar) {
        const e = p.ek?.({ ...b, o: o2, p: p2 });
        if (e) for (const k of Object.keys(e) as (keyof Ekler)[]) {
          const v = e[k];
          if (!v) continue;
          if (k === 'mekanik') {
            const hedef = (out.mekanik ??= {}) as Record<string, unknown[]>;
            for (const [alan, veri] of Object.entries(v as Record<string, unknown[]>)) { if (Array.isArray(veri)) (hedef[alan] ??= []).push(...veri); }
          } else {
            ((out[k] as unknown[] | undefined) ?? (out[k] = [] as never));
            (out[k] as unknown[]).push(...(v as unknown[]));
          }
        }
        // eklenen platform sayısı: alt parçanın kendi ek platformlarını say
        const platSay = e?.platformlar?.length ?? 0;
        p2 += platSay;
        o2 += p.w;
      }
      return out;
    },
    betik: (b) => {
      const adimlar: Adim[] = [];
      let o2 = b.o, p2 = b.p;
      for (const p of altlar) {
        adimlar.push(...p.betik({ ...b, o: o2, p: p2 }));
        const e = p.ek?.({ ...b, o: o2, p: p2 });
        p2 += e?.platformlar?.length ?? 0;
        o2 += p.w;
      }
      return adimlar;
    },
  };
}

/** iki karakter dayanışması: biri plakada beklerken öbürü geçitli koridordan geçer, sonra yer değiştirirler.
 *  Arg: 0 → önce Kor bekler; 1 → önce Damla bekler. İki geçit ve iki plaka vardır; tek başına geçilemez. */
const ikiliPlaka: ParcaTanim = {
  ad: 'ikiliPlaka', aciklama: 'Dayanışma: biri plakada beklerken öbürü geçer, sonra yer değiştirirler.', zorluk: 4, etiket: ['plaka', 'gecit', 'dayanisma'],
  uret: (arg) => {
    const W = 22, g = bos(W);
    // iki ayrı geçit: x=6 (grup 1) ve x=14 (grup 4)
    return {
      w: W, g,
      ek: ({ o }) => ({
        plakalar: [{ x: o + 3, y: 14, grup: 1 }, { x: o + 17, y: 14, grup: 4 }],
        platformlar: [
          { x: o + 8, y: 11, w: 1, h: 3, bx: o + 8, by: 7, grup: 1, tur: 'gecit' },
          { x: o + 13, y: 11, w: 1, h: 3, bx: o + 13, by: 7, grup: 4, tur: 'gecit' },
        ],
      }),
      betik: ({ o }) => {
        const bekleyenKor = arg === 0;
        const ilk = bekleyenKor ? 'k' : 'd', ikinci = bekleyenKor ? 'd' : 'k';
        const adimlar: Adim[] = [];
        // ilk karakter plakaya gider
        adimlar.push({ [ilk]: ['git', o + 3], [ikinci]: ['git', o + 1.4] } as Adim);
        // ikinci karakter ilk geçitten geçer
        adimlar.push({ [ikinci]: ['git', o + 9.4] } as Adim);
        // ilk karakter plakadan ayrılır, o da geçer (ikinci artık öbür plakaya gider)
        adimlar.push({ [ilk]: ['git', o + 9.4], [ikinci]: ['git', o + 17] } as Adim);
        // ikinci plakada bekler, ilk ikinci geçitten geçer
        adimlar.push({ [ilk]: ['git', o + 14.4] } as Adim);
        adimlar.push({ [ikinci]: ['git', o + 20.6], [ilk]: ['git', o + 20.2] } as Adim);
        return adimlar;
      },
    };
  },
};

/** kule tırmanışı: asansör + sarmaşık + boru ile üç kat; iki karakter sırayla yol açar */
const kule: ParcaTanim = {
  ad: 'kule', aciklama: 'Üç katlı kule: asansörle çık, sarmaşıkla tırman, boruyla fırla; biri yolu açar.', zorluk: 4, etiket: ['asansor', 'sarmasik', 'boru', 'gecit'],
  uret: () => birlestir([{ ad: 'asansor' }, { ad: 'sarmasik' }, { ad: 'boru' }]),
};

/** bataklık geçidi: kırılgan bulut + gelgit + akıntı; hızlı ve zamanlamalı */
const bataklik: ParcaTanim = {
  ad: 'bataklik', aciklama: 'Bataklık: kırılgan bulut, gelgit ve akıntı; hızlı geç, zamanı kolla.', zorluk: 4, etiket: ['kirilganBulut', 'gelgit', 'akinti'],
  uret: () => birlestir([{ ad: 'kirilganBulut' }, { ad: 'gelgit' }, { ad: 'akinti' }]),
};

/** ocak: vagon + düşen kaya + mıknatıs; maden ocağında üç tehlike */
const ocak: ParcaTanim = {
  ad: 'ocak', aciklama: 'Maden ocağı: vagon, düşen kaya ve mıknatıs; sırayla geç.', zorluk: 4, etiket: ['vagon', 'dusenKaya', 'miknatis'],
  uret: () => birlestir([{ ad: 'vagon' }, { ad: 'dusenKaya' }, { ad: 'miknatis' }]),
};

/** büyü salonu: dönen salon + ışınlanma + kemik köprü; iki karakterin işbirliği */
const buyuSalonu: ParcaTanim = {
  ad: 'buyuSalonu', aciklama: 'Büyü salonu: dönen geçitler, ışınlanma ve kemik köprü; ikisi birlikte çözer.', zorluk: 4, etiket: ['donenSalon', 'isinlanma', 'kemikKopru'],
  uret: () => birlestir([{ ad: 'donenSalon' }, { ad: 'isinlanma' }, { ad: 'kemikKopru' }]),
};

/** lav gölü: lav sörfü + gölge bulutu + hava kabarcığı; iki karakterin korunması */
const lavGolu: ParcaTanim = {
  ad: 'lavGolu', aciklama: 'Lav gölü: sörf tahtası, gölge bulutu ve hava kabarcığı; her karakter korunmalı.', zorluk: 4, etiket: ['lavSurfu', 'golgeBulutu', 'havaKabarcigi'],
  uret: () => birlestir([{ ad: 'golgeBulutu' }, { ad: 'lavSurfu' }, { ad: 'havaKabarcigi' }]),
};

/** fırtına: körük + kükürt + eğik güverte; rüzgâr ve patlamalarla boğuş */
const firtina: ParcaTanim = {
  ad: 'firtina', aciklama: 'Fırtına: körük, kükürt kabarcığı ve eğik güverte; savrulmadan geç.', zorluk: 4, etiket: ['koruk', 'kukurt', 'egikGuverte'],
  uret: () => birlestir([{ ad: 'koruk' }, { ad: 'kukurt' }, { ad: 'egikGuverte' }]),
};

/** buzul: buz + eğik güverte + körük; donma zamanlaması ve rüzgâr */
const buzul: ParcaTanim = {
  ad: 'buzul', aciklama: 'Buzul: donan su, eğik güverte ve körük; donma anını kolla.', zorluk: 3, etiket: ['buz', 'egikGuverte', 'koruk'],
  uret: () => birlestir([{ ad: 'buz' }, { ad: 'egikGuverte' }, { ad: 'koruk' }]),
};

export const PARCALAR: Record<string, ParcaTanim> = {
  giris, kapilar, sivilar, perde, plaka, asansor, baca, halat, kopru, canavar, tas, tepe,
  akinti, buz, gelgit, koruk, kukurt, dusenKaya, kemikKopru, donenSalon, lavSurfu,
  isinlanma, boru, miknatis, sarmasik, vagon, kirilganBulut, egikGuverte, fenerBaligi,
  havaKabarcigi, golgeBulutu,
  ikiliPlaka, kule, bataklik, ocak, buyuSalonu, lavGolu, firtina, buzul,
};
