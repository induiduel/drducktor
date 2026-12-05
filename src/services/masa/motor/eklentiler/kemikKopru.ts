/**
 * Ejder kemiği köprüsü — Diyar V (Ejder Mezarlığı): eski kemikler yalnız birini taşır (ADR-0001 eklentisi).
 *   - Köprünün üstünde ikisi birden durursa kemik kırılır (kalıcı): `hedef` etkin olur; bölüm hedefe bağlı (ters olmayan) bir geçidi
 *     köprü olarak koyar, hedef etkinleşince geçit açılır ve köprü düşer. Tek tek geçmek gerekir.
 * Bölümde: `kemikler: [{ x, y, w, hedef }]` (y köprü satırı: geçidin satırı).
 */
import { eklentiKaydet } from '../atesSuEklenti';
import { KAR_G, KAR_Y, type Hazir, type Karakter } from '../atesSuFizik';

export const KEMIK_AD = 'kemikKopru';

export interface Kemik { x: number; y: number; w: number; hedef: string }
export interface KemikBolum { kemikler?: Kemik[] }
/** köprü başına kırıldı mı */
export interface KemikDurum { kirik: boolean[] }

export const kemikler = (h: Hazir) => (h.bolum as KemikBolum).kemikler ?? [];
/** karakter köprünün üstünde (ayakları köprü satırının üst yüzünde) mi */
export const kopruUstunde = (k: Karakter, o: Kemik) => {
  const ox = k.x + KAR_G / 2, ay = k.y + KAR_Y;
  return !k.olu && ox >= o.x - 0.2 && ox <= o.x + o.w + 0.2 && ay >= o.y - 0.15 && ay <= o.y + 0.1;
};

eklentiKaydet<KemikDurum>({
  ad: KEMIK_AD,
  etkin: (h) => kemikler(h).length > 0,
  kur: (h) => ({ kirik: kemikler(h).map(() => false) }),
  adim: (h, d, _giris, s) => {
    kemikler(h).forEach((o, i) => { if (!s.kirik[i] && kopruUstunde(d.ates, o) && kopruUstunde(d.su, o)) s.kirik[i] = true; });
  },
  hedefler: (h, _d, s) => kemikler(h).filter((_, i) => s.kirik[i]).map((o) => o.hedef),
});
