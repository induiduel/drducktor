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

/** Cihazdaki ilerleme kaydı (her değişimde yazılır; hesapsız oyuncu yeni masa açınca sunucuya kayitTemizle'den geçip işlenir) */
const KAYIT_ANAHTAR = 'atessu-kayit';
export const yerelKayit = (): unknown => { try { return JSON.parse(localStorage.getItem(KAYIT_ANAHTAR) || 'null'); } catch { return null; } };
export function yerelKayitYaz(k: unknown) { try { localStorage.setItem(KAYIT_ANAHTAR, JSON.stringify(k)); } catch { /* yok */ } }

/** Çevrim içi kipe geçiş isteği (tek seferlik): oyun sayfası bir sonraki açılışta paylaşılacak kodlu masa kurar */
const KIP_ANAHTAR = 'atessu-cevrim';
export function cevrimIste() { try { sessionStorage.setItem(KIP_ANAHTAR, '1'); } catch { /* yok */ } }
export const cevrimAl = (): boolean => { try { const v = sessionStorage.getItem(KIP_ANAHTAR) === '1'; sessionStorage.removeItem(KIP_ANAHTAR); return v; } catch { return false; } };
export function sonMasaSil() { try { localStorage.removeItem(MASA_ANAHTAR); } catch { /* yok */ } }
