/** Ateş ve Su — cihazda bir kez görülen ara sahneler (localStorage; harita ve ödül anları ortak kullanır) */
const SAHNE_ANAHTAR = 'atessu-sahneler';
export const gorulenler = (): string[] => { try { return JSON.parse(localStorage.getItem(SAHNE_ANAHTAR) || '[]'); } catch { return []; } };
export function sahneGoruldu(id: string) {
  try { const g = gorulenler(); if (!g.includes(id)) localStorage.setItem(SAHNE_ANAHTAR, JSON.stringify([...g, id])); } catch { /* yok */ }
  kalinanYaz(id, 0);
}

/** Yarıda kalan sahne: kalınan kare (sayfa kapanır/yenilenirse sahne bir sonraki açılışta buradan sürer) */
const YER_ANAHTAR = 'atessu-sahne-yer';
const yerler = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem(YER_ANAHTAR) || '{}'); } catch { return {}; } };
export const kalinanAdim = (id: string): number => yerler()[id] || 0;
export function kalinanYaz(id: string, adim: number) {
  try { const y = yerler(); if (adim > 0) y[id] = adim; else delete y[id]; localStorage.setItem(YER_ANAHTAR, JSON.stringify(y)); } catch { /* yok */ }
}

/** Son oynanan masa ve ilerleme özeti (misafirde yeni masada "kaldığın yere dön" önerisi için; ilerleme sunucudadır) */
export interface SonMasa { kod: string; durak: string; bitti: number; zaman: number }
const MASA_ANAHTAR = 'atessu-son-masa';
export const sonMasa = (): SonMasa | null => { try { return JSON.parse(localStorage.getItem(MASA_ANAHTAR) || 'null'); } catch { return null; } };
/** Yalnız aynı masa ya da daha ileri bir ilerleme yazılır: yeni açılan boş masa önceki ilerlemenin izini silmez */
export function sonMasaYaz(m: SonMasa) {
  const e = sonMasa();
  if (e && e.kod !== m.kod && e.bitti > m.bitti) return;
  try { localStorage.setItem(MASA_ANAHTAR, JSON.stringify(m)); } catch { /* yok */ }
}
