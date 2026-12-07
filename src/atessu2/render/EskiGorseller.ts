/**
 * Eski Ateş ve Su'nun elle çizilmiş Canvas2D görselleri (Kor, Damla, canavarlar, sandık) kurulumda kare kare
 * atlasa pişirilir; oyunda yalnız Sprite dokusu değişir (GPU'da toplu çizim). Çizim sözleşmesi eski oyununki:
 * 100 birimlik kutu, orijin ayak ortası, yukarı negatif y, renkler tasarım jetonlarından ('--a-…').
 */
import jetonCss from '../../styles/arayuz/jetonlar.css?raw';
import { KARAKTER_CIZ } from '../../components/masa/atessu/atesSuKarakterCiz';
import { canavarCiz } from '../../components/masa/atessu/atesSuCanavarCiz';
import { sandikCiz } from '../../components/masa/atessu/atesSuEsyaCiz';
import type { CizOpt } from '../../components/masa/atessu/atesSuCizOrtak';
import type { TextureBaker } from './TextureBaker';

/** karakter döngüsü kare sayısı ve süresi (sn) */
export const KARAKTER_KARE = 16;
export const KARAKTER_DONGU = 1.6;
export const CANAVAR_KARE = 12;
export const CANAVAR_DONGU = 1.2;
export const SANDIK_KARE = 7;
/** pişirilen karakter kutusu (dünya birimi) ve ayak noktası */
export const KAR_KUTU = 64;
export const KAR_AYAK = 60;
/** 100 birimlik çizimin dünya ölçeği */
const KAR_OLCEK = 0.56;
const CAN_OLCEK = 0.5;

/** monster id'leri: M → 0, N → 1 */
export const CANAVAR_ID = ['kivilcimBocegi', 'kulAkrebi'] as const;

let jetonlar: Map<string, string> | null = null;
function jetonCoz(): Map<string, string> {
  if (jetonlar) return jetonlar;
  const m = new Map<string, string>();
  const re = /(--[\w-]+)\s*:\s*([^;]+);/g;
  let r: RegExpExecArray | null;
  while ((r = re.exec(jetonCss))) if (!m.has(r[1])) m.set(r[1], r[2].trim());
  // var(--x) başvurularını çöz
  const coz = (v: string, d = 0): string => v.replace(/var\((--[\w-]+)(?:\s*,\s*([^)]+))?\)/g, (_, ad: string, yedek?: string) => {
    const k = m.get(ad);
    return d > 6 ? (yedek ?? '#888') : k ? coz(k, d + 1) : (yedek ?? '#888');
  });
  for (const [k, v] of m) m.set(k, coz(v));
  jetonlar = m;
  return m;
}
const renk = (j: string): string => jetonCoz().get(j) ?? '#888888';

function opt(t: number, ek: Partial<CizOpt> = {}): CizOpt { return { t, renk, yon: 1, ...ek }; }

export function eskiGorselleriEkle(b: TextureBaker): void {
  for (const ad of ['kor', 'damla'] as const) {
    const ciz = KARAKTER_CIZ[ad];
    for (let i = 0; i < KARAKTER_KARE; i++) {
      const t = (i / KARAKTER_KARE) * KARAKTER_DONGU;
      b.ekle(`e_${ad}_${i}`, KAR_KUTU, KAR_KUTU, (c) => { c.translate(KAR_KUTU / 2, KAR_AYAK); c.scale(KAR_OLCEK, KAR_OLCEK); ciz(c, opt(t)); });
    }
  }
  for (let k = 0; k < CANAVAR_ID.length; k++) {
    const id = CANAVAR_ID[k];
    for (let i = 0; i < CANAVAR_KARE; i++) {
      const t = (i / CANAVAR_KARE) * CANAVAR_DONGU;
      b.ekle(`e_can${k}_${i}`, 60, 60, (c) => { c.translate(30, 57); c.scale(CAN_OLCEK, CAN_OLCEK); canavarCiz(c, id, opt(t)); });
      b.ekle(`e_cand${k}_${i}`, 60, 60, (c) => { c.translate(30, 57); c.scale(CAN_OLCEK, CAN_OLCEK); canavarCiz(c, id, opt(t, { dost: true })); });
    }
  }
  for (let i = 0; i < SANDIK_KARE; i++) {
    const a = i / (SANDIK_KARE - 1);
    b.ekle(`e_sandik_${i}`, 48, 48, (c) => { c.translate(24, 45); c.scale(0.4, 0.4); sandikCiz(c, 'altin', opt(0.3, { acik: a })); });
  }
}
