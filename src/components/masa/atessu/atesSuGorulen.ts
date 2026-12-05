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
/** `ben`: masayı yazan kimlik (sunucunun verdiği oyuncu kimliği). Başka kimlikle açılan oyun sayfası bu masaya dönmez. */
export interface SonMasa { kod: string; durak: string; bitti: number; zaman: number; ben?: string }
const MASA_ANAHTAR = 'atessu-son-masa';
/** Kayıtlı son masa; `ben` verilirse yalnız o kimliğin kaydı döner (kimliksiz eski kayıt ve başka kimliğin kaydı yok sayılır) */
export const sonMasaAl = (ben: string): SonMasa | null => { const m = sonMasa(); return m && ben && m.ben === ben ? m : null; };
export const sonMasa = (): SonMasa | null => { try { return JSON.parse(localStorage.getItem(MASA_ANAHTAR) || 'null'); } catch { return null; } };
/** Yalnız aynı masa ya da daha ileri bir ilerleme yazılır: yeni açılan boş masa önceki ilerlemenin izini silmez */
export function sonMasaYaz(m: SonMasa) {
  const e = sonMasa();
  // daha ileri bir masa yalnız aynı kimliğinse korunur (başka kişinin kaydı yeni kimliğin kaydını engellemez)
  if (e && e.ben === m.ben && e.kod !== m.kod && e.bitti > m.bitti) return;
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

/**
 * Arkadaş kayıtları: her arkadaşla ayrı macera (cihazda). Arkadaş masası (`atessuOrtak`) hesabın kişisel ilerlemesine dokunmaz;
 * kalınan yer burada arkadaşın adıyla saklanır. "Devam" önce aynı masaya oturmayı dener, masa kapanmışsa bu kayıtla yeni masa kurar.
 */
export interface ArkadasKayit { anahtar: string; ad: string; kod: string; durak: string; bitti: number; zaman: number; kayit: unknown }
const ARKADAS_ANAHTAR = 'atessu-arkadaslar';
export const arkadasAnahtar = (ad: string) => ad.trim().toLocaleLowerCase('tr');
export const arkadaslar = (): ArkadasKayit[] => {
  try { const v = JSON.parse(localStorage.getItem(ARKADAS_ANAHTAR) || '[]'); return Array.isArray(v) ? v.sort((a, b) => b.zaman - a.zaman) : []; } catch { return []; }
};
export function arkadasYaz(k: ArkadasKayit) {
  try {
    const l = arkadaslar().filter((x) => x.anahtar !== k.anahtar && x.kod !== k.kod);
    localStorage.setItem(ARKADAS_ANAHTAR, JSON.stringify([k, ...l].slice(0, 12)));
  } catch { /* yok */ }
}
export function arkadasSil(anahtar: string) {
  try { localStorage.setItem(ARKADAS_ANAHTAR, JSON.stringify(arkadaslar().filter((x) => x.anahtar !== anahtar))); } catch { /* yok */ }
}

/** Açılış menüsünden gelindi: oyunun kendi ana menüsü ikinci kez gösterilmez (tek seferlik) */
const DOGRUDAN_ANAHTAR = 'atessu-dogrudan';
export function dogrudanIste() { try { sessionStorage.setItem(DOGRUDAN_ANAHTAR, '1'); } catch { /* yok */ } }
export const dogrudanAl = (): boolean => { try { const v = sessionStorage.getItem(DOGRUDAN_ANAHTAR) === '1'; sessionStorage.removeItem(DOGRUDAN_ANAHTAR); return v; } catch { return false; } };
