/**
 * Bölüm derleyici: kısa bir tarif (parça listesi) → tam BolumTanim + betikli çözüm.
 * Yapay zekâ ajanının yazdığı şey yalnız `BolumTarifi`dir (5–10 satır); ızgara, düzenekler ve çözüm parçalardan gelir.
 *
 *   { id: 'orman3', ad: 'Kökler', tema: 'orman', zorluk: 'orta', parcalar: ['sivilar', 'plaka', 'tepe:2'] }
 *
 * Parça yazımı: 'ad' ya da 'ad:arg' (arg sayı). Giriş ve kapılar kendiliğinden eklenir.
 */
import type { BolumTanim, Tema } from '../levels';
import type { Adim } from '../senaryo';
import { PARCALAR, Y, type Baglam, type Ekler } from './parcalar';

export type Zorluk = 'kolay' | 'orta' | 'zor' | 'cokZor';
export interface BolumTarifi {
  id: string;
  ad: string;
  tema: Tema;
  zorluk: Zorluk;
  parcalar: string[];
  karanlik?: boolean;
  /** bölge girişinde gösterilen hikâye bölümün değil bölgenin işidir; buradaki kısa ipucu yalnız bölüm başında, isteğe bağlı */
  ipucu?: string;
  /** canavar parçasındaki atış dolumu (kare) */
  atis?: number;
}

export interface Derlenmis { bolum: BolumTanim; cozum: Adim[]; puan: number }

/** düzenek grupları: plaka parçaları 1 ve 4'ü sırayla kullanır (asansör kolu 2, köprü düğmesi 3 sabittir) */
const PLAKA_GRUP = [1, 4];

export function parcaCoz(s: string): { ad: string; arg: number } {
  const [ad, a] = s.split(':');
  if (!PARCALAR[ad]) throw new Error(`bilinmeyen parça '${ad}' (var olanlar: ${Object.keys(PARCALAR).join(', ')})`);
  return { ad, arg: a ? Number(a) : 0 };
}

/** zorluk puanı: parça zorluklarının toplamı + uzunluk payı (denetleyici bunu beyan edilen zorlukla karşılaştırır) */
export function zorlukPuani(parcalar: string[]): number {
  let p = 0;
  for (const s of parcalar) { const { ad, arg } = parcaCoz(s); p += PARCALAR[ad].zorluk + (ad === 'tepe' ? Math.max(0, arg - 1) * 0.5 : 0); }
  return p;
}
/** beyan edilen zorluğun kabul edilen puan aralığı */
export const ZORLUK_ARALIK: Record<Zorluk, [number, number]> = { kolay: [0, 4], orta: [4, 9], zor: [9, 14], cokZor: [14, 99] };

export function derle(t: BolumTarifi): Derlenmis {
  const adlar = ['giris', ...t.parcalar, 'kapilar'];
  const parcalar = adlar.map((s) => { const { ad, arg } = parcaCoz(s); return PARCALAR[ad].uret(arg); });
  const W = parcalar.reduce((a, p) => a + p.w, 0) + 2;
  const g: string[][] = Array.from({ length: Y }, () => Array(W).fill('#'));
  const ek: Required<Ekler> = { platformlar: [], plakalar: [], kopruler: [], halatlar: [], makaralar: [], carklar: [] };
  const cozum: Adim[] = [];
  let o = 1, plakaSira = 0;
  for (let i = 0; i < parcalar.length; i++) {
    const p = parcalar[i];
    for (let y = 0; y < Y; y++) for (let x = 0; x < p.w; x++) g[y][o + x] = p.g[y][x];
    const b: Baglam = { o, p: ek.platformlar.length, grup: adlar[i].startsWith('plaka') ? PLAKA_GRUP[plakaSira++ % 2] : 0, atis: t.atis ?? 37 };
    const e = p.ek?.(b);
    if (e) for (const k of Object.keys(ek) as (keyof Ekler)[]) if (e[k]) (ek[k] as unknown[]).push(...(e[k] as unknown[]));
    cozum.push(...p.betik(b));
    o += p.w;
  }
  const bolum: BolumTanim = {
    id: t.id, ad: t.ad, tema: t.tema, karanlik: t.karanlik, hikaye: t.ipucu ?? '',
    harita: g.map((r) => r.join('')),
    ...Object.fromEntries(Object.entries(ek).filter(([, v]) => v.length)),
  };
  return { bolum, cozum, puan: zorlukPuani(t.parcalar) };
}
