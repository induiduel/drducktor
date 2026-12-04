/**
 * Bulmaca türleri kaydı. Kart bilgileri burada (merkez sayfası motorları yüklemeden çizer);
 * motor + tahta her tür için ayrı parça olarak ilk açılışta yüklenir.
 */
import type { BulmacaModul } from './tipler';

export interface BulmacaKart { id: string; ad: string; kisa: string; simge: string; renk: string; beceri: 'Mantık' | 'Sayısal' | 'Kelime' | 'Uzamsal' }
import { KELIME_OYUNLARI, olcekle } from './tipler';

export const BULMACALAR: BulmacaKart[] = [
  { id: 'kelimebagla', ad: 'Kelime Bağla', kisa: 'Çarktaki harfleri birleştir, çapraz bulmacayı doldur.', simge: '🔤', renk: '#4f7cff', beceri: 'Kelime' },
  { id: 'matematik', ad: 'Matematik Bilmecesi', kisa: 'Harf denklemleri, sayı örüntüleri, işlem kutuları.', simge: '➗', renk: '#f0803c', beceri: 'Sayısal' },
  { id: 'buz', ad: 'Buz Kaydırma', kisa: 'Blokları it, duvara çarpana dek kayar; hedefe oturt.', simge: '🧊', renk: '#2bb3c0', beceri: 'Uzamsal' },
  { id: 'sudoku', ad: 'Sudoku', kisa: '4×4’ten 9×9’a: her satır, sütun ve kutuda rakamlar bir kez.', simge: '🔢', renk: '#7a5cf0', beceri: 'Mantık' },
  { id: 'kelimeavi', ad: 'Kelime Avı', kisa: 'Harf ızgarasında temadaki kelimeleri bul.', simge: '🔍', renk: '#22a06b', beceri: 'Kelime' },
  { id: 'resim', ad: 'Resimli Bulmaca', kisa: 'Satır ve sütun sayılarından gizli resmi boya.', simge: '🖼️', renk: '#e0567a', beceri: 'Mantık' },
  { id: 'lamba', ad: 'Lambalar', kisa: 'Bir lambaya basınca komşuları da değişir; hepsini söndür.', simge: '💡', renk: '#e8b021', beceri: 'Mantık' },
  { id: 'sayiyolu', ad: 'Sayı Yolu', kisa: '1’den sona komşu karelerle kesintisiz bir yol kur.', simge: '🧭', renk: '#3f9e5a', beceri: 'Mantık' },
  { id: 'kaydir', ad: 'Kaydırmalı Sayılar', kisa: 'Taşları boşluğa kaydırıp sıraya diz.', simge: '🧩', renk: '#6a7bd8', beceri: 'Uzamsal' },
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
