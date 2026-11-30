import { jetonAl } from './auth';
import { BULUT_ANAHTAR, bulutApi, bulutMu } from './bulut';

/** Uzak API kökü (mobil paket / ayrı sunucu için): VITE_API_URL ya da localStorage 'api_url'. */
export function getCustomApiUrl(_yol: string): string | null {
  try { const u = localStorage.getItem('api_url'); if (u) return u; } catch { /* yok */ }
  return (import.meta.env.VITE_API_URL as string) || null;
}

export async function safeJsonFetch<T = any>(input: string, init?: RequestInit): Promise<{ ok: boolean; status: number; data?: T; error?: string }> {
  const bulut = bulutMu() && input.startsWith('/api/');
  const kok = !bulut && input.startsWith('/') ? getCustomApiUrl(input) : null;
  const url = bulut ? bulutApi(input) : kok ? `${kok.replace(/\/$/, '')}${input}` : input;
  const ctrl = new AbortController();
  const zaman = setTimeout(() => ctrl.abort(), 15000);
  try {
    const headers = new Headers(init?.headers);
    const j = await jetonAl();
    if (j) headers.set(bulut ? 'x-jeton' : 'Authorization', bulut ? j : `Bearer ${j}`);
    if (bulut) headers.set('apikey', BULUT_ANAHTAR);
    const r = await fetch(url, { credentials: bulut ? 'omit' : 'include', ...init, headers, signal: init?.signal || ctrl.signal });
    let data: any;
    try { data = await r.json(); } catch { data = undefined; }
    return { ok: r.ok, status: r.status, data, error: r.ok ? undefined : data?.error || r.statusText };
  } catch (e: any) {
    return { ok: false, status: 0, error: e?.name === 'AbortError' ? 'Zaman aşımı' : 'Bağlantı yok' };
  } finally { clearTimeout(zaman); }
}
