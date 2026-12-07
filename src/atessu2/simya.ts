/**
 * Ateş ve Su 2 — çanta (envanter), sandık ganimeti ve simya tezgâhı.
 * Malzeme ve tarif kataloğu eski oyunla ortaktır (tek kaynak: services/masa/motor/atesSuSimya.ts);
 * burada yalnız yeni oyunun bölgelerinde bulunanlar ve motorda etkisi olan iksirler kullanılır. Saf mantık: DOM yok.
 */
import {
  MALZEMELER, TARIFLER, envantereEkle, envanterdenDus, sandikAc, yapilabilir,
  type Envanter, type Malzeme, type SandikTuru, type Tarif,
} from '../services/masa/motor/atesSuSimya';
import type { Tema } from './levels';

export type { Envanter, Malzeme, Tarif };
export { MALZEMELER };

/** yeni oyunun temaları → eski oyunun malzeme bölgeleri */
const TEMA_BOLGE: Record<Tema, string> = { orman: 'orman', tapinak: 'vadi', kuru: 'vadi', magara: 'magara', karanlik: 'magara' };

/** motorda karşılığı olan iksirler (World.iksir) ve tezgâhtaki sırası */
export const ETKILI_IKSIRLER = ['tasDeri', 'tuyHafifligi', 'arinma', 'cifteSes', 'altinYonca'] as const;
export const IKSIR_SIMGE: Record<string, string> = { tasDeri: '🪨', tuyHafifligi: '🪶', arinma: '🌿', cifteSes: '✨', altinYonca: '🍀' };
export const MALZEME_SIMGE: Record<string, string> = { korTozu: '🔥', ciy: '💧', catlakToprak: '🟫', yankiKristali: '🔮', yonca: '☘️' };
export const IKSIR_EN_COK = 9;

/** tezgâhta gösterilen tarifler: girdileri bu oyunda bulunabilen, etkisi olan iksirler */
export function tezgahTarifleri(): Tarif[] {
  return ETKILI_IKSIRLER.map((id) => TARIFLER[id]).filter((t): t is Tarif => !!t);
}

export interface Canta { malzeme: Envanter; iksir: Record<string, number>; /** sıradaki bölümde içilecek */ secili: string | null; /** sıradaki sandık altın */ altinSandik: boolean }
export const bosCanta = (): Canta => ({ malzeme: {}, iksir: {}, secili: null, altinSandik: false });

/** küçük belirlenimci üreteç (bölüm kimliği + açılış sayısından) */
export function tohumlu(anahtar: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < anahtar.length; i++) { h ^= anahtar.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}

/** sandık ganimeti: gidilen bölgelerin malzemelerinden; Altın Yonca içildiyse sandık altın olur */
export function sandiktanAl(c: Canta, gidilen: Tema[], r: () => number): Envanter {
  const tur: SandikTuru = c.altinSandik ? 'altin' : r() < 0.25 ? 'gumus' : 'tahta';
  c.altinSandik = false;
  const bolgeler = [...new Set(gidilen.map((t) => TEMA_BOLGE[t]))];
  const g = sandikAc(tur, bolgeler, r).malzeme;
  c.malzeme = envantereEkle(c.malzeme, g);
  return g;
}

/** bölüm bitirme ödülü: temanın sık malzemesinden, toplanan elmasa göre 1–3 adet */
export function bitisOdulu(c: Canta, tema: Tema, elmas: number, toplam: number, r: () => number): Envanter {
  const bolge = TEMA_BOLGE[tema];
  const bolgede = Object.values(MALZEMELER).filter((m) => m.bolge === bolge && m.sandiktan !== false);
  const sik = bolgede.filter((m) => m.nadirlik === 'sik');
  const aday = sik.length ? sik : bolgede;
  const g: Envanter = {};
  const n = 1 + (toplam > 0 && elmas >= toplam ? 2 : elmas * 2 >= toplam ? 1 : 0);
  for (let i = 0; i < n && aday.length; i++) { const m = aday[Math.floor(r() * aday.length)]; g[m.id] = (g[m.id] || 0) + 1; }
  // tam elmasla bitirilen orman bölümünde Şans Yoncası
  if (bolge === 'orman' && toplam > 0 && elmas >= toplam) g.yonca = (g.yonca || 0) + 1;
  c.malzeme = envantereEkle(c.malzeme, g);
  return g;
}

/** tezgâhta damıtır: girdiler düşer, iksir çantaya girer. Olmazsa false */
export function damit(c: Canta, id: string): boolean {
  const t = TARIFLER[id];
  if (!t || !(ETKILI_IKSIRLER as readonly string[]).includes(id) || !yapilabilir(t, c.malzeme) || (c.iksir[id] || 0) >= IKSIR_EN_COK) return false;
  c.malzeme = envanterdenDus(c.malzeme, t.girdi);
  c.iksir[id] = (c.iksir[id] || 0) + 1;
  return true;
}

export const damitilabilir = (c: Canta, t: Tarif) => yapilabilir(t, c.malzeme) && (c.iksir[t.id] || 0) < IKSIR_EN_COK;

/** bölüm başında seçili iksiri içer: Altın Yonca haritayı (sıradaki sandığı) etkiler, öbürleri bölümü */
export function ic(c: Canta): string | null {
  const id = c.secili;
  if (!id || !(c.iksir[id] > 0)) { c.secili = null; return null; }
  c.iksir[id]--; if (c.iksir[id] <= 0) delete c.iksir[id];
  if (!(c.iksir[id] > 0)) c.secili = null;
  if (id === 'altinYonca') { c.altinSandik = true; return null; }
  return id;
}

/** kayıttan okunan çantayı doğrular (bozuk/eski veriyi ayıklar) */
export function cantaDuzelt(v: unknown): Canta {
  const c = bosCanta();
  if (!v || typeof v !== 'object') return c;
  const o = v as Partial<Canta>;
  for (const [k, n] of Object.entries(o.malzeme ?? {})) if (MALZEMELER[k] && Number.isFinite(n) && n > 0) c.malzeme[k] = Math.min(99, Math.floor(n));
  for (const [k, n] of Object.entries(o.iksir ?? {})) if ((ETKILI_IKSIRLER as readonly string[]).includes(k) && Number.isFinite(n) && n > 0) c.iksir[k] = Math.min(IKSIR_EN_COK, Math.floor(n));
  c.secili = typeof o.secili === 'string' && c.iksir[o.secili] ? o.secili : null;
  c.altinSandik = o.altinSandik === true;
  return c;
}
