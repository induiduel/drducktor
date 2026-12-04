/** Arkadaş sohbeti ve grup sohbeti istemcisi. Sunucu: sunucu/hesap.ts, edge/hesapPg.ts (/sohbet/*). */
import { safeJsonFetch } from './api';

export interface Uye { uid: string; ad: string; renk: string }
export interface Mesaj { id: string; uid: string; ad: string; renk: string; metin: string; zaman: number }
export interface SohbetOzet {
  id: string; tur: 'kisi' | 'grup'; ad: string; renk: string; uyeler: Uye[];
  son: { metin: string; zaman: number; uid: string } | null; okunmamis: number;
}
const JSON_BASLIK = { 'Content-Type': 'application/json' };
const gonderPost = <T>(yol: string, govde: unknown) => safeJsonFetch<T>(yol, { method: 'POST', headers: JSON_BASLIK, body: JSON.stringify(govde) });

export const sohbetler = () => safeJsonFetch<{ sohbetler: SohbetOzet[] }>('/api/sohbet');
export const mesajlar = (id: string, once?: number) => safeJsonFetch<{ mesajlar: Mesaj[] }>(`/api/sohbet/${encodeURIComponent(id)}${once ? `?once=${once}` : ''}`);
export const gonder = (g: { id?: string; kime?: string; metin: string }) => gonderPost<{ sohbetId: string; mesaj: Mesaj }>('/api/sohbet/gonder', g);
export const grupKur = (ad: string, uyeler: string[]) => gonderPost<{ id: string }>('/api/sohbet/grup', { ad, uyeler });
export const okundu = (id: string) => gonderPost<{ ok: true }>('/api/sohbet/okundu', { id });
