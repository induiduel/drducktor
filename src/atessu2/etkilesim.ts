/**
 * Etkileşimli ögeler — oyun içi tüccarlar, can çeşmeleri ve tabelalar.
 *
 * Saf mantık (DOM yok, Pixi yok):
 *  - `Etkilesim` ögeleri bölümün `etkilesimler` alanından yüklenir.
 *  - Her adımda karakterin ögeye yakınlığı ve hangi karakterin etkileşebileceği hesaplanır.
 *  - Tüccar dükkânı: malzeme karşılığı iksir alınır/satılır (fiyat tablosu burada).
 *  - Çeşme: yarım canı olan karakterin canını doldurur (bölümde `can` açıksa).
 *  - Tabela: konuşma metni gösterir.
 *
 * Arayüz katmanı (ui/Diyalog.ts) bu durumu okur; World yalnız konum ve "yakın" bilgisini günceller.
 */
import { TILE } from './entities/Varliklar';
import type { EtkilesimTanim, EtkilesimTur } from './levels';
import type { World } from './entities/World';
import type { Canta, Envanter } from './simya';

export interface Etkilesim {
  tur: EtkilesimTur;
  x: number;
  y: number;
  ad: string;
  metin: string;
  satilan: string[];
  /** kullanıldı (çeşme boşaldı) */
  tukendi: boolean;
  /** yeniden dolma sayacı (sn) */
  dolum: number;
}

/** bir ögenin oyuncuya uzaklığında etkileşim yarıçapı (piksel) */
export const ETKILESIM_MENZIL = 42;

export const ETKILESIM_SIMGE: Record<EtkilesimTur, string> = { tuccar: '🛒', cesme: '⛲', tabela: '🪧' };
export const ETKILESIM_AD: Record<EtkilesimTur, string> = { tuccar: 'Tüccar', cesme: 'Can Çeşmesi', tabela: 'Tabela' };

/** tüccarın sattığı iksirlerin malzeme fiyatı */
export const IKSIR_FIYAT: Record<string, Envanter> = {
  tasDeri: { catlakToprak: 3, korTozu: 1 },
  tuyHafifligi: { ciy: 3, yonca: 1 },
  arinma: { yankiKristali: 2, ciy: 1 },
  cifteSes: { yankiKristali: 3, korTozu: 1 },
  altinYonca: { yonca: 3, catlakToprak: 1 },
};

/** bütün iksirler (tüccar varsayılan kataloğu) */
export const TUM_IKSIRLER = Object.keys(IKSIR_FIYAT);

export function etkilesimleriKur(t: { etkilesimler?: EtkilesimTanim[] }): Etkilesim[] {
  return (t.etkilesimler ?? []).map((e) => ({
    tur: e.tur,
    x: e.x * TILE,
    y: e.y * TILE,
    ad: e.ad ?? ETKILESIM_AD[e.tur],
    metin: e.metin ?? '',
    satilan: e.satilan ?? TUM_IKSIRLER,
    tukendi: false,
    dolum: 0,
  }));
}

/** karakterin ögeye yakınlığı (merkez uzaklığı) */
export function yakinMi(e: Etkilesim, w: World): boolean {
  for (let i = 0; i < 2; i++) {
    const c = w.karakterler[i];
    if (!c.canli) continue;
    const dx = c.x + c.w / 2 - e.x, dy = c.y + c.h / 2 - e.y;
    if (dx * dx + dy * dy < ETKILESIM_MENZIL * ETKILESIM_MENZIL) return true;
  }
  return false;
}

/** çeşmeyi kullan: canı eksik olan karakteri doldurur; kimse eksik değilse false */
export function cesmeKullan(e: Etkilesim, w: World): boolean {
  let kullanildi = false;
  for (let i = 0; i < 2; i++) {
    const c = w.karakterler[i];
    if (c.canli && c.can < w.canEnCok) { c.can = w.canEnCok; kullanildi = true; }
  }
  if (kullanildi) { e.tukendi = true; e.dolum = 18; }
  return kullanildi;
}

/** envanterdeki malzeme fiyatı karşılanıyor mu */
export function fiyatUygun(c: Canta, fiyat: Envanter): boolean {
  return Object.entries(fiyat).every(([k, n]) => (c.malzeme[k] ?? 0) >= n);
}

/** tüccardan iksir al: malzeme düşer, iksir çantaya girer. Olmazsa false */
export function iksirAl(c: Canta, id: string, enCok: number): boolean {
  const fiyat = IKSIR_FIYAT[id];
  if (!fiyat || !fiyatUygun(c, fiyat)) return false;
  if ((c.iksir[id] || 0) >= enCok) return false;
  for (const [k, n] of Object.entries(fiyat)) { c.malzeme[k] = (c.malzeme[k] ?? 0) - n; if (c.malzeme[k] <= 0) delete c.malzeme[k]; }
  c.iksir[id] = (c.iksir[id] || 0) + 1;
  return true;
}

/** tüccara iksir sat: iksir düşer, malzeme girer (fiyatın yarısı, en az 1) */
export function iksirSat(c: Canta, id: string): Envanter | null {
  const fiyat = IKSIR_FIYAT[id];
  if (!fiyat || (c.iksir[id] || 0) <= 0) return null;
  c.iksir[id]--;
  if (c.iksir[id] <= 0) delete c.iksir[id];
  if (c.secili === id && !c.iksir[id]) c.secili = null;
  const geri: Envanter = {};
  for (const [k, n] of Object.entries(fiyat)) geri[k] = Math.max(1, Math.floor(n / 2));
  for (const [k, n] of Object.entries(geri)) c.malzeme[k] = (c.malzeme[k] ?? 0) + n;
  return geri;
}

/** çeşme dolum sayacını ilerlet (World.guncelle içinden) */
export function etkilesimGuncelle(liste: Etkilesim[], dt: number): void {
  for (let i = 0; i < liste.length; i++) {
    const e = liste[i];
    if (e.tukendi) { e.dolum -= dt; if (e.dolum <= 0) e.tukendi = false; }
  }
}

/** oyuncunun şu an etkileşebileceği en yakın öge */
export function enYakin(liste: Etkilesim[], w: World): Etkilesim | null {
  let en: Etkilesim | null = null, enUzak = ETKILESIM_MENZIL * ETKILESIM_MENZIL;
  for (const e of liste) {
    for (let i = 0; i < 2; i++) {
      const c = w.karakterler[i];
      if (!c.canli) continue;
      const dx = c.x + c.w / 2 - e.x, dy = c.y + c.h / 2 - e.y;
      const d = dx * dx + dy * dy;
      if (d < enUzak) { enUzak = d; en = e; }
    }
  }
  return en;
}
