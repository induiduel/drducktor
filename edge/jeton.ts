/** Erişim jetonu (sunucu/kimlikDogrulama.ts ile aynı biçim): base64url(JSON{uid,ad,iat}).HMAC-SHA256 — WebCrypto ile. */
import { sql } from './vt.ts';

let anahtar: CryptoKey | null = null;
async function anahtarAl(): Promise<CryptoKey> {
  if (anahtar) return anahtar;
  const [s] = await sql<{ deger: string }>`select deger from gizli_ayar where ad = 'jeton_anahtari'`;
  const ham = Uint8Array.from(atob(s.deger), (c) => c.charCodeAt(0));
  anahtar = await crypto.subtle.importKey('raw', ham, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return anahtar;
}
const b64u = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const metinB64u = (s: string) => b64u(new TextEncoder().encode(s));
async function imzala(govde: string) { return b64u(await crypto.subtle.sign('HMAC', await anahtarAl(), new TextEncoder().encode(govde))); }

export async function jetonUret(uid: string, ad: string) {
  const govde = metinB64u(JSON.stringify({ uid, ad, iat: Date.now() }));
  return `${govde}.${await imzala(govde)}`;
}
export async function jetonDogrula(jeton: string): Promise<{ uid: string; ad: string } | null> {
  const [govde, imza] = String(jeton || '').split('.');
  if (!govde || !imza) return null;
  const beklenen = await imzala(govde);
  if (beklenen.length !== imza.length) return null;
  let fark = 0; for (let i = 0; i < imza.length; i++) fark |= beklenen.charCodeAt(i) ^ imza.charCodeAt(i);
  if (fark) return null;
  try {
    const v = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(govde.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
    return typeof v?.uid === 'string' && /^[a-z0-9]{12,40}$/.test(v.uid) ? v : null;
  } catch { return null; }
}
/** Açık kimlik (Node: sha256('kimlik:'+uid) base64url ilk 12) */
export async function kimlikUret(uid: string) { return b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('kimlik:' + uid))).slice(0, 12); }
/** Gizli Realtime kanal adı: yalnız sahibine verilir (tahmin edilemez) */
export async function kanal(onek: string, deger: string) { return `${onek}_${(await imzala('kanal:' + onek + ':' + deger)).replace(/[^A-Za-z0-9]/g, '').slice(0, 32)}`; }
export const yeniUid = () => 'm' + Array.from(crypto.getRandomValues(new Uint8Array(10)), (x) => x.toString(16).padStart(2, '0')).join('');
export async function ozet(s: string) { return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('anahtar:' + s))), (x) => x.toString(16).padStart(2, '0')).join(''); }
