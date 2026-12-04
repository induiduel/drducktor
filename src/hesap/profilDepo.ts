/** Genişletilmiş profil, arkadaş arama/engel ve sıralama istemcisi (sunucu/profilEk.ts, edge/profilEkPg.ts). */
import { safeJsonFetch } from '../services/api';
import type { Avatar, Donem, Gizlilik, IstekKim } from '../services/hesap/profilKurallari';

export interface ProfilEk {
  ad: string; soyad: string; kullaniciAdi: string; eposta: string; dogumYili: number | null; avatar: Avatar;
  gizlilik: Gizlilik; istekKim: IstekKim; arkadasKodu: string; cocuk: boolean; ebeveynOnay: boolean;
}
export interface GorunenKisi { kimlik: string; ad: string; kullaniciAdi: string; renk: string; avatar: Avatar; cevrimici: boolean }
export interface AramaSonuc extends GorunenKisi { durum: 'yok' | 'istek' | 'gelen' | 'kabul'; izin: string | null }
export interface Oneri extends GorunenKisi { tur: string; zaman: number; izin: string | null }
export interface SiraSatiri { sira: number; oyunPuani: number; surePuani: number; sureDk: number; toplam: number; ben: boolean; kisi: GorunenKisi }
export interface Siralama { satirlar: SiraSatiri[]; ben: SiraSatiri | null; oyuncuSayisi: number; oyunlar: { tur: string; n: number }[] }

const JSON_BASLIK = { 'Content-Type': 'application/json' };
const gonder = <T,>(yol: string, yontem: string, govde: unknown) => safeJsonFetch<T>(yol, { method: yontem, headers: JSON_BASLIK, body: JSON.stringify(govde) });

export const profilAl = () => safeJsonFetch<{ profil: ProfilEk }>('/api/profil');
export const profilYaz = (p: Partial<Omit<ProfilEk, 'arkadasKodu' | 'cocuk' | 'ebeveynOnay' | 'ad'>>) => gonder<{ profil: ProfilEk; error?: string; alan?: string }>('/api/profil', 'PATCH', p);
export const kadiSor = (k: string) => safeJsonFetch<{ uygun: boolean; kadi: string; error?: string }>(`/api/profil/kadi?k=${encodeURIComponent(k)}`);

export const kisiAra = (q: string) => safeJsonFetch<{ sonuclar: AramaSonuc[] }>(`/api/arkadas/ara?q=${encodeURIComponent(q)}`);
export const oneriler = () => safeJsonFetch<{ oneriler: Oneri[] }>('/api/arkadas/oneri');
export const engelliler = () => safeJsonFetch<{ engelliler: GorunenKisi[] }>('/api/arkadas/engel');
export const engelle = (kimlik: string) => gonder<{ ok: boolean }>('/api/arkadas/engelle', 'POST', { kimlik });
export const engelKaldir = (kimlik: string) => gonder<{ ok: boolean }>('/api/arkadas/engel-kaldir', 'POST', { kimlik });
export const istekGonder = (o: { kimlik?: string; kod?: string }) => gonder<{ mesaj?: string; error?: string }>('/api/arkadas/ekle', 'POST', o);

export const siralamaAl = (donem: Donem, oyun: string, arkadas: boolean) =>
  safeJsonFetch<Siralama>(`/api/siralama?donem=${donem}&oyun=${encodeURIComponent(oyun)}${arkadas ? '&arkadas=1' : ''}`);
