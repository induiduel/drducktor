/**
 * İstemci kimliği: sunucudaki kalıcı hesap (sunucu/hesap.ts). Oturum httpOnly çerezde + jeton localStorage'da
 * (WebSocket `gir` mesajı ve mobil paket için). Masa modülü Firebase benzeri küçük yüzeyi bekler; o korunur.
 */
import { BULUT_ANAHTAR, bulutApi, bulutMu } from './bulut';

const JETON_KEY = 'oyun_jeton';
const AD_KEY = 'medsoru_masa_ad';

export interface Profil {
  kimlik: string; ad: string; renk: string; arkadasKodu: string; istekAcik: boolean; anahtarVar: boolean; eposta?: string | null; sifreVar?: boolean; olusturma: number;
  ayarlar: Record<string, unknown>;
}
export interface Kullanici { uid: string; displayName: string; getIdToken: () => Promise<string> }
type Dinleyici = (k: Kullanici | null) => void;

let kullanici: Kullanici | null = null;
let profil: Profil | null = null;
let hazirSoz: Promise<void> | null = null;
const dinleyiciler = new Set<Dinleyici>();
const profilDinleyici = new Set<() => void>();

const oku = (k: string) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
const yaz = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* yok */ } };

function coz(jeton: string): { uid: string; ad: string } | null {
  try {
    const g = jeton.split('.')[0].replace(/-/g, '+').replace(/_/g, '/');
    const v = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(g), (c) => c.charCodeAt(0))));
    return typeof v?.uid === 'string' ? v : null;
  } catch { return null; }
}

function jetonKur(jeton: string) {
  const v = coz(jeton);
  if (!v) { kullanici = null; return; }
  yaz(JETON_KEY, jeton);
  kullanici = { uid: v.uid, displayName: profil?.ad || v.ad || 'Oyuncu', getIdToken: async () => jeton };
}

/** Sunucudan gelen oturum yanıtını uygular (oturum, geri yükleme, profil güncelleme) */
export function oturumUygula(d: { jeton?: string; profil?: Profil }) {
  if (d.profil) { profil = d.profil; yaz(AD_KEY, d.profil.ad); }
  if (d.jeton) jetonKur(d.jeton);
  else if (kullanici && profil) kullanici = { ...kullanici, displayName: profil.ad };
  profilDinleyici.forEach((f) => f());
  dinleyiciler.forEach((f) => f(kullanici));
}

async function oturumAc(): Promise<void> {
  const eski = oku(JETON_KEY);
  try {
    const r = await fetch(bulutMu() ? bulutApi('/api/hesap/oturum') : '/api/hesap/oturum', {
      method: 'POST', credentials: bulutMu() ? 'omit' : 'include', headers: { 'Content-Type': 'application/json', ...(bulutMu() ? { apikey: BULUT_ANAHTAR } : {}) },
      body: JSON.stringify({ jeton: eski || undefined, ad: oku(AD_KEY) || undefined }),
    });
    const d = await r.json();
    if (r.ok && d?.jeton) { oturumUygula(d); return; }
  } catch { /* çevrimdışı: eldeki jetonla sür */ }
  if (eski) jetonKur(eski);
}

export const auth = {
  get currentUser() { return kullanici; },
  authStateReady(): Promise<void> {
    if (!hazirSoz) { jetonKur(oku(JETON_KEY)); hazirSoz = oturumAc(); }
    return hazirSoz;
  },
  onAuthStateChanged(fn: Dinleyici) { dinleyiciler.add(fn); return () => { dinleyiciler.delete(fn); }; },
};

export const profilOku = () => profil;
export const profilAbone = (f: () => void) => { profilDinleyici.add(f); return () => { profilDinleyici.delete(f); }; };

export async function jetonAl(): Promise<string> {
  await auth.authStateReady();
  return (await kullanici?.getIdToken()) || '';
}

export function getRememberedStudentInfo(): { name: string } { return { name: profil?.ad || oku(AD_KEY) }; }
