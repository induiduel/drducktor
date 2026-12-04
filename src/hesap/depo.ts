/**
 * Hesap deposu: profil, nabız (çevrimiçi + bildirim + istek sayısı), ayar eşitleme.
 * Ayarlar: cihaz tercihleri (components/masa/ortak.ts) hesaba yazılır → her cihazda aynı. Sunucu ayarı açılışta tercihe uygulanır.
 */
import { useSyncExternalStore } from 'react';
import { safeJsonFetch } from '../services/api';
import { auth, oturumUygula, profilAbone, profilOku, type Profil } from '../services/auth';
import { masa } from '../services/masa/istemci';
import { tercihOku, tercihYaz } from '../components/masa/ortak';

export interface Bildirim { id: number; tur: string; baslik: string; mesaj: string; baglanti?: string; zaman: number }
interface Nabiz { bildirimler: Bildirim[]; istek: number; cevrimiciArkadas: number; sohbetOkunmamis?: number }

let nabiz: Nabiz = { bildirimler: [], istek: 0, cevrimiciArkadas: 0 };
const aboneler = new Set<() => void>();
const bildir = () => aboneler.forEach((f) => f());

export const useProfil = (): Profil | null => useSyncExternalStore(profilAbone, profilOku, profilOku);
export const useNabiz = (): Nabiz => useSyncExternalStore((f) => { aboneler.add(f); return () => { aboneler.delete(f); }; }, () => nabiz, () => nabiz);

export async function nabizAt() {
  if (document.visibilityState === 'hidden') return;
  const r = await safeJsonFetch<Nabiz>('/api/hesap/nabiz');
  if (r.ok && r.data) { nabiz = r.data; bildir(); }
}

export async function bildirimOkundu(idler?: number[]) {
  nabiz = { ...nabiz, bildirimler: idler ? nabiz.bildirimler.filter((b) => !idler.includes(b.id)) : [] };
  bildir();
  await safeJsonFetch('/api/bildirim/okundu', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idler }) });
}

/** Profil/ayar değişikliği; ad değişince masa bağlantısı yeni adla yenilenir */
export async function profilGuncelle(p: Partial<{ ad: string; renk: string; istekAcik: boolean; ayarlar: Record<string, unknown> }>) {
  const r = await safeJsonFetch<{ profil: Profil; jeton: string; error?: string }>('/api/hesap', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p) });
  if (!r.ok || !r.data) return r.error || 'Kaydedilemedi.';
  oturumUygula(r.data);
  if (p.ad) { masa.adYaz(r.data.profil.ad); if (masa.oku().baglanti === 'hazir' && !masa.oku().oda) { masa.kapat(); masa.baglan(); } }
  return null;
}

/* ---- ayar eşitleme ---- */
let ayarZaman: ReturnType<typeof setTimeout> | null = null;
export function ayarKaydet(ek: Record<string, unknown> = {}) {
  if (ayarZaman) clearTimeout(ayarZaman);
  ayarZaman = setTimeout(() => {
    const p = profilOku();
    void profilGuncelle({ ayarlar: { ...(p?.ayarlar || {}), cihaz: tercihOku(), ...ek } });
  }, 600);
}

let basladi = false;
export function hesapBaslat() {
  if (basladi) return;
  basladi = true;
  void auth.authStateReady().then(() => {
    const cihaz = profilOku()?.ayarlar?.cihaz;
    if (cihaz && typeof cihaz === 'object') tercihYaz(cihaz as Parameters<typeof tercihYaz>[0]);
    void nabizAt();
  });
  setInterval(() => void nabizAt(), 45_000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void nabizAt(); });
}
try { window.addEventListener('bildirim-yenile', () => { void nabizAt(); }); } catch { /* SSR yok */ }
