/**
 * Ateş ve Su — dikey "macera yolu" yerleşimi (harita ekranı). Saf hesap: duraklar hikâye sırasıyla (DURAKLAR) tek bir
 * kıvrımlı yol üzerinde aşağıdan yukarı dizilir; bölgeler yol boyunca bantlardır, diyar başlarında büyük ara başlık durur.
 * `atesSuHarita.ts`'deki x/y koordinatları burada kullanılmaz (eski dünya haritasından kalma); yerleşim yalnız sıradan türer.
 *
 * Koordinatlar: x ∈ [0, YOL_W] (sütun birimi; arayüz yüzdeye çevirir), y piksel ve yukarıdan aşağı (0 = yolun tepesi).
 */
import { BOLGELER, type Bolge, type Durak } from './atesSuHarita';

export const YOL_W = 400;
/** iki ana durak arası dikey mesafe (px) */
export const ADIM = 104;
/** bölge tabelası payı (bandın altında) */
export const TABELA_H = 92;
/** diyar ara başlığı payı (diyarın ilk bandının en altında) */
export const DIYAR_H = 150;
export const ALT_PAY = 70;
export const UST_PAY = 150;
/** sol–orta–sağ salınım (yılan yol) */
const SALINIM = [0, 1, 0, -1];
const GENLIK = 95;

export interface YolDurak { d: Durak; x: number; y: number; /** ana yol sırası; yan bölümde -1 */ i: number }
export interface Diyar { ad: string; alt: string }
export interface YolBant {
  b: Bolge;
  /** bandın tepesi (px, yukarıdan) ve yüksekliği */
  ust: number; h: number;
  diyar: Diyar | null;
  duraklar: YolDurak[];
  /** bandı kesen ana yol parçaları: [ilk, son] ana sıra aralığı (son dahil, kenar komşularıyla) */
  ilk: number; son: number;
}
export interface YolDuzen { W: number; H: number; bantlar: YolBant[]; ana: YolDurak[]; dizin: Map<string, YolDurak> }

/** Bandları ve durak konumlarını hesaplar. `diyarBasi` bölgenin bir diyarı başlatıp başlatmadığını söyler. */
export function yolDuzeni(bolgeler: readonly Bolge[] = BOLGELER, diyarBasi: (b: Bolge, i: number) => Diyar | null = () => null): YolDuzen {
  // önce alttan yukarı (u) say, sonra y = H - u
  type Ham = { b: Bolge; u0: number; u1: number; diyar: Diyar | null; ana: { d: Durak; u: number; i: number }[]; yan: Durak[] };
  const hamlar: Ham[] = [];
  let u = ALT_PAY, n = 0;
  for (const [bi, b] of bolgeler.entries()) {
    const diyar = diyarBasi(b, bi);
    const u0 = u;
    let iu = u0 + (diyar ? DIYAR_H : 0) + TABELA_H + ADIM / 2;
    const ana: Ham['ana'] = [];
    for (const d of b.duraklar) if (d.tur !== 'yan') { ana.push({ d, u: iu, i: n++ }); iu += ADIM; }
    const u1 = Math.max(iu - ADIM / 2, u0 + (diyar ? DIYAR_H : 0) + TABELA_H + ADIM);
    hamlar.push({ b, u0, u1, diyar, ana, yan: b.duraklar.filter((d) => d.tur === 'yan') });
    u = u1;
  }
  const H = u + UST_PAY;
  const xi = (i: number) => YOL_W / 2 + SALINIM[i % SALINIM.length] * GENLIK;
  const ana: YolDurak[] = [];
  const dizin = new Map<string, YolDurak>();
  for (const h of hamlar) for (const a of h.ana) { const yd = { d: a.d, x: xi(a.i), y: H - a.u, i: a.i }; ana.push(yd); dizin.set(a.d.id, yd); }
  const bantlar: YolBant[] = hamlar.map((h) => {
    const ust = H - h.u1 - (h === hamlar[hamlar.length - 1] ? UST_PAY : 0);
    const alt = H - h.u0 + (h === hamlar[0] ? ALT_PAY : 0);
    return { b: h.b, ust: Math.max(0, ust), h: Math.min(H, alt) - Math.max(0, ust), diyar: h.diyar, duraklar: h.ana.map((a) => dizin.get(a.d.id)!), ilk: 0, son: -1 };
  });
  // ilk bandın altı ALT_PAY'i de kapsar (yukarıdaki düzeltme); bantlar boşluksuz dizilir
  // yan bölümler: atasının yanında, yol eğrisinin öbür yakasında küçük dal
  const yanSay = new Map<string, number>();
  for (const [k, h] of hamlar.entries()) {
    for (const d of h.yan) {
      const ata = dizin.get(d.onceki?.find((o) => dizin.has(o)) || '') || bantlar[k].duraklar[0];
      const sonraki = ata ? ana[ata.i + 1] : undefined;
      const k2 = yanSay.get(ata?.d.id || d.id) || 0; yanSay.set(ata?.d.id || d.id, k2 + 1);
      let x: number, y: number;
      if (ata) {
        const mx = sonraki ? (ata.x + sonraki.x) / 2 : ata.x;
        x = mx > YOL_W / 2 ? mx - 125 : mx + 125;
        if (k2 % 2) x = YOL_W - x; // ikinci yan bölüm karşı yakaya
        y = ata.y - ADIM * 0.5 - Math.floor(k2 / 2) * 46;
      } else { x = 60; y = H - h.u0 - TABELA_H; }
      x = Math.min(YOL_W - 40, Math.max(40, x));
      const yd = { d, x, y, i: -1 };
      dizin.set(d.id, yd);
      // yan durak hangi bandın y aralığındaysa orada çizilir
      const bant = bantlar.find((bt) => y >= bt.ust && y < bt.ust + bt.h) || bantlar[k];
      bant.duraklar.push(yd);
    }
  }
  // her bandın çizeceği ana yol aralığı: y aralığına giren duraklar ± bir komşu (eğri kenardan taşar, kesişen parça iki bantta da çizilir)
  for (const bt of bantlar) {
    let ilk = Infinity, son = -1;
    for (const a of ana) if (a.y >= bt.ust - ADIM && a.y <= bt.ust + bt.h + ADIM) { ilk = Math.min(ilk, a.i); son = Math.max(son, a.i); }
    bt.ilk = ilk === Infinity ? 0 : Math.max(0, ilk - 1); bt.son = Math.min(ana.length - 1, son + 1);
  }
  return { W: YOL_W, H, bantlar, ana, dizin };
}

/** Ana yolun parça parça yumuşak eğrisi (Catmull-Rom → Bezier); parça i, i'den i+1'e. Komşular hep küresel diziden. */
export function yolParcalari(ana: readonly { x: number; y: number }[]): string[] {
  const p: string[] = [];
  for (let i = 0; i < ana.length - 1; i++) {
    const p0 = ana[i - 1] || ana[i], p1 = ana[i], p2 = ana[i + 1], p3 = ana[i + 2] || p2;
    p.push(`C${p1.x + (p2.x - p0.x) / 6},${p1.y + (p2.y - p0.y) / 6} ${p2.x - (p3.x - p1.x) / 6},${p2.y - (p3.y - p1.y) / 6} ${p2.x},${p2.y}`);
  }
  return p;
}

/** ana[a]'dan ana[b]'ye (b dahil) yol tanımı */
export function yolDilimi(ana: readonly { x: number; y: number }[], parca: readonly string[], a: number, b: number): string {
  if (b <= a || !ana[a]) return '';
  return `M${ana[a].x},${ana[a].y} ${parca.slice(a, b).join(' ')}`;
}
