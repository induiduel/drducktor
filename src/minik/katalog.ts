/**
 * Minik Dâhiler soru kataloğu: her (tür, zorluk) kovası tohumlardan sırayla üretilir, aynı (görsel ya da mantıksal olarak
 * eş) sorular elenir. Soru kimliği kalıcıdır: `oruntu-2-0037` = Örüntü, zorluk 2, 37. soru. Aynı kod her yerde
 * (sunucu, tarayıcı, sınama) aynı soruyu üretir.
 */
import { MINIK_TURLER, type MinikTur, type Soru, type Zorluk } from './tipler';
import { URETEC, Yeniden, anahtar, type Rng } from './uretec';

export const KOVA_HEDEF = 40;
const DENEME_CARPAN = 8;

export function mulberry(tohum: number): Rng {
  let a = tohum >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function ozet(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Soru imzası: sahne + ezber + şık kümesi (sırasız) + doğru şık */
export const imza = (s: Pick<Soru, 'sahne' | 'ezber' | 'secenek' | 'd' | 'istem'>) =>
  JSON.stringify([s.istem, s.sahne, s.ezber || null, s.secenek.map(anahtar).sort(), anahtar(s.secenek[s.d])]);

export const soruKimlik = (tur: MinikTur, z: Zorluk, no: number) => `${tur}-${z}-${String(no).padStart(4, '0')}`;

const kovalar = new Map<string, Soru[]>();
/** Bir türün üç kovası birlikte kurulur (sıra sabit: 1, 2, 3); eş soru kovalar arasında da elenir */
export function kova(tur: MinikTur, z: Zorluk): Soru[] {
  if (!kovalar.has(`${tur}-1`)) {
    const gorulen = new Set<string>();
    for (const zz of [1, 2, 3, 4] as Zorluk[]) {
      const ad = `${tur}-${zz}`;
      const l: Soru[] = [];
      for (let i = 0; i < KOVA_HEDEF * DENEME_CARPAN && l.length < KOVA_HEDEF; i++) {
        const rng = mulberry(ozet(`minik:${ad}:${i}`));
        try {
          const c = URETEC[tur](rng, zz);
          const im = imza(c);
          if (gorulen.has(im)) continue;
          gorulen.add(im);
          l.push({ ...c, id: soruKimlik(tur, zz, l.length), tur, z: zz });
        } catch (e) { if (!(e instanceof Yeniden)) throw e; }
      }
      kovalar.set(ad, l);
    }
  }
  return kovalar.get(`${tur}-${z}`)!;
}

export const ZORLUKLAR: Zorluk[] = [1, 2, 3, 4];
export const tumSorular = (): Soru[] => MINIK_TURLER.flatMap((t) => ZORLUKLAR.flatMap((z) => kova(t, z)));

const KIMLIK = /^([a-z]+)-([1-4])-(\d{4})$/;
export function soruGetir(id: string): Soru | null {
  const m = KIMLIK.exec(id);
  if (!m || !(MINIK_TURLER as readonly string[]).includes(m[1])) return null;
  return kova(m[1] as MinikTur, Number(m[2]) as Zorluk)[Number(m[3])] || null;
}
