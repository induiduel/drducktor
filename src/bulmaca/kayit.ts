/**
 * Bulmaca türleri kaydı. Kart bilgileri burada (merkez sayfası motorları yüklemeden çizer);
 * motor + tahta her tür için ayrı parça olarak ilk açılışta yüklenir.
 */
import type { BulmacaModul } from './tipler';
import { createElement, type ReactElement } from 'react';
import { Calculator, Grid3x3, Image, Lightbulb, Puzzle, Route, Search, Snowflake, Type, type LucideIcon } from 'lucide-react';

/** Kategori tonu (jetonlar.css `data-kat`); `renk` aynı tonun `--a-*` rengidir (ham hex yok) */
export type BulmacaKat = 'okey' | 'acik' | 'kart' | 'parti' | 'zeka' | 'minik';
const KAT_RENK: Record<BulmacaKat, string> = {
  okey: 'var(--a-vurgu)', acik: 'var(--a-camgobegi)', kart: 'var(--a-hata)', parti: 'var(--a-mor)', zeka: 'var(--a-uyari)', minik: 'var(--a-ok)',
};
export interface BulmacaKart { id: string; ad: string; kisa: string; /** Lucide simgesi (boyutu çizen seçer) */ Ikon: LucideIcon; /** Hazır çizilmiş simge (24px; eski kullanım yerleri için) */ simge: ReactElement; kat: BulmacaKat; renk: string; beceri: 'Mantık' | 'Sayısal' | 'Kelime' | 'Uzamsal' }
import { KELIME_OYUNLARI, olcekle } from './tipler';

export const BULMACALAR: BulmacaKart[] = [
  { id: 'kelimebagla', ad: 'Kelime Bağla', kisa: 'Çarktaki harfleri birleştir, çapraz bulmacayı doldur.', Ikon: Type, simge: createElement(Type, { size: 24, 'aria-hidden': true }), kat: 'okey', renk: KAT_RENK.okey, beceri: 'Kelime' },
  { id: 'matematik', ad: 'Matematik Bilmecesi', kisa: 'Harf denklemleri, sayı örüntüleri, işlem kutuları.', Ikon: Calculator, simge: createElement(Calculator, { size: 24, 'aria-hidden': true }), kat: 'zeka', renk: KAT_RENK.zeka, beceri: 'Sayısal' },
  { id: 'buz', ad: 'Buz Kaydırma', kisa: 'Blokları it, duvara çarpana dek kayar; hedefe oturt.', Ikon: Snowflake, simge: createElement(Snowflake, { size: 24, 'aria-hidden': true }), kat: 'acik', renk: KAT_RENK.acik, beceri: 'Uzamsal' },
  { id: 'sudoku', ad: 'Sudoku', kisa: '4×4’ten 9×9’a: her satır, sütun ve kutuda rakamlar bir kez.', Ikon: Grid3x3, simge: createElement(Grid3x3, { size: 24, 'aria-hidden': true }), kat: 'parti', renk: KAT_RENK.parti, beceri: 'Mantık' },
  { id: 'kelimeavi', ad: 'Kelime Avı', kisa: 'Harf ızgarasında temadaki kelimeleri bul.', Ikon: Search, simge: createElement(Search, { size: 24, 'aria-hidden': true }), kat: 'minik', renk: KAT_RENK.minik, beceri: 'Kelime' },
  { id: 'resim', ad: 'Resimli Bulmaca', kisa: 'Satır ve sütun sayılarından gizli resmi boya.', Ikon: Image, simge: createElement(Image, { size: 24, 'aria-hidden': true }), kat: 'kart', renk: KAT_RENK.kart, beceri: 'Mantık' },
  { id: 'lamba', ad: 'Lambalar', kisa: 'Bir lambaya basınca komşuları da değişir; hepsini söndür.', Ikon: Lightbulb, simge: createElement(Lightbulb, { size: 24, 'aria-hidden': true }), kat: 'zeka', renk: KAT_RENK.zeka, beceri: 'Mantık' },
  { id: 'sayiyolu', ad: 'Sayı Yolu', kisa: '1’den sona komşu karelerle kesintisiz bir yol kur.', Ikon: Route, simge: createElement(Route, { size: 24, 'aria-hidden': true }), kat: 'minik', renk: KAT_RENK.minik, beceri: 'Mantık' },
  { id: 'kaydir', ad: 'Kaydırmalı Sayılar', kisa: 'Taşları boşluğa kaydırıp sıraya diz.', Ikon: Puzzle, simge: createElement(Puzzle, { size: 24, 'aria-hidden': true }), kat: 'okey', renk: KAT_RENK.okey, beceri: 'Uzamsal' },
];
/** Kelime oyunları kendi bölümünde (/kelime); bulmacalar /bulmaca */
export const KELIME_KARTLAR = BULMACALAR.filter((b) => KELIME_OYUNLARI.includes(b.id));
export const BULMACA_KARTLAR = BULMACALAR.filter((b) => !KELIME_OYUNLARI.includes(b.id));
export const kokBul = (id: string) => (KELIME_OYUNLARI.includes(id) ? '/kelime' : '/bulmaca');
export const kartBul = (id: string) => BULMACALAR.find((b) => b.id === id);

const YUKLE: Record<string, () => Promise<BulmacaModul>> = {
  kelimebagla: async () => ({ motor: (await import('./motor/kelimebagla')).kelimebaglaMotor, Tahta: (await import('./tahta/kelimebagla')).default }) as BulmacaModul,
  matematik: async () => ({ motor: (await import('./motor/matematik')).matematikMotor, Tahta: (await import('./tahta/matematik')).default }) as BulmacaModul,
  buz: async () => ({ motor: (await import('./motor/buz')).buzMotor, Tahta: (await import('./tahta/buz')).default }) as BulmacaModul,
  sudoku: async () => ({ motor: (await import('./motor/sudoku')).sudokuMotor, Tahta: (await import('./tahta/sudoku')).default }) as BulmacaModul,
  kelimeavi: async () => ({ motor: (await import('./motor/kelimeavi')).kelimeaviMotor, Tahta: (await import('./tahta/kelimeavi')).default }) as BulmacaModul,
  resim: async () => ({ motor: (await import('./motor/resim')).resimMotor, Tahta: (await import('./tahta/resim')).default }) as BulmacaModul,
  lamba: async () => ({ motor: (await import('./motor/lamba')).lambaMotor, Tahta: (await import('./tahta/lamba')).default }) as BulmacaModul,
  sayiyolu: async () => ({ motor: (await import('./motor/sayiyolu')).sayiyoluMotor, Tahta: (await import('./tahta/sayiyolu')).default }) as BulmacaModul,
  kaydir: async () => ({ motor: (await import('./motor/kaydir')).kaydirMotor, Tahta: (await import('./tahta/kaydir')).default }) as BulmacaModul,
};
const onbellek = new Map<string, Promise<BulmacaModul>>();
export function modulYukle(id: string): Promise<BulmacaModul> | null {
  if (!YUKLE[id]) return null;
  if (!onbellek.has(id)) onbellek.set(id, YUKLE[id]());
  return onbellek.get(id)!;
}

/** Günlük mücadele: tarihe göre tür ve seviye (herkese aynı). Ayın 10, 20 ve 30'u zor gün. */
export function gunlukSecim(gun: string): { id: string; seviye: number; zor: boolean } {
  let h = 0; for (const c of gun) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const g = Number(gun.slice(8, 10));
  const zor = g % 10 === 0;
  const id = BULMACALAR[h % BULMACALAR.length].id;
  // Ay içinde zorluk yavaşça artar; zor günler lise düzeyi
  const seviye = zor ? 61 + (h % 30) : 1 + Math.min(59, Math.floor(((g - 1) / 31) * 60) + (h % 8));
  return { id, seviye: olcekle(id, seviye), zor };
}
