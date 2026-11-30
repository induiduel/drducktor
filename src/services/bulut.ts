/**
 * Bulut (Supabase) yapılandırması. Yalnız GİZLİ OLMAYAN değerler: proje adresi + yayımlanabilir anahtar (güvenlik RLS'te).
 * VITE_SUPABASE_URL boşsa uygulama yerel Node sunucusunu (/api, WebSocket) kullanır.
 */
export const BULUT_URL = ((import.meta.env.VITE_SUPABASE_URL as string) || '').replace(/\/$/, '');
export const BULUT_ANAHTAR = (import.meta.env.VITE_SUPABASE_ANON_KEY as string) || '';
export const bulutMu = () => !!BULUT_URL && !!BULUT_ANAHTAR;
/** /api/xyz → Edge Function adresi */
export const bulutApi = (yol: string) => `${BULUT_URL}/functions/v1/api${yol.replace(/^\/api/, '')}`;
