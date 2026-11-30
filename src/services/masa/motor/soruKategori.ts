/** Soru kategorileri ve türleri — hafif modül (istemci bunu içe aktarır; soru metinleri motor/sorular.ts'te, yalnız sunucuda). */
export type Kategori = 'genel' | 'tarih' | 'cografya' | 'bilim' | 'spor' | 'sanat' | 'turkiye';
export interface CoktanSoru { s: string; c: [string, string, string, string]; d: 0 | 1 | 2 | 3; k: Kategori; z: 1 | 2 | 3 }
export interface SayiSoru { s: string; n: number; b: string; k: Kategori; z: 1 | 2 | 3 }
export const KATEGORI_AD: Record<Kategori, string> = {
  genel: 'Genel kültür', tarih: 'Tarih', cografya: 'Coğrafya', bilim: 'Bilim', spor: 'Spor', sanat: 'Sanat ve edebiyat', turkiye: 'Türkiye',
};
export { default as SORU_OZET } from './soruOzet.json';
