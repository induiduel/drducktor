/**
 * Sunucu tarafı kimlik: misafir/üye erişim jetonu (HMAC-SHA256).
 * Biçim: base64url(JSON{uid,ad,iat}).imza — gizli anahtar KIMLIK_GIZLI ortam değişkeni ya da data/gizli.anahtar.
 * Üyelik (e-posta/Google/Apple) eklenince aynı jeton biçimi korunur; yalnız `uid` kaynağı değişir.
 */
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const VERI = path.resolve(process.cwd(), 'data');
function anahtar(): Buffer {
  if (process.env.KIMLIK_GIZLI) return Buffer.from(process.env.KIMLIK_GIZLI);
  const dosya = path.join(VERI, 'gizli.anahtar');
  try { return fs.readFileSync(dosya); } catch { /* ilk çalışma */ }
  fs.mkdirSync(VERI, { recursive: true });
  const k = crypto.randomBytes(48);
  fs.writeFileSync(dosya, k, { mode: 0o600 });
  return k;
}
const GIZLI = anahtar();
const imzala = (govde: string) => crypto.createHmac('sha256', GIZLI).update(govde).digest('base64url');

export interface JetonIcerik { uid: string; ad: string; iat: number }

export function jetonUret(uid: string, ad: string): string {
  const govde = Buffer.from(JSON.stringify({ uid, ad, iat: Date.now() })).toString('base64url');
  return `${govde}.${imzala(govde)}`;
}

export function erisimJetonuDogrula(jeton: string): JetonIcerik | null {
  const [govde, imza] = String(jeton || '').split('.');
  if (!govde || !imza) return null;
  const beklenen = Buffer.from(imzala(govde));
  const gelen = Buffer.from(imza);
  if (beklenen.length !== gelen.length || !crypto.timingSafeEqual(beklenen, gelen)) return null;
  try {
    const v = JSON.parse(Buffer.from(govde, 'base64url').toString('utf8'));
    return typeof v?.uid === 'string' && /^[a-z0-9]{12,40}$/.test(v.uid) ? v : null;
  } catch { return null; }
}

export const yeniUid = () => 'm' + crypto.randomBytes(10).toString('hex');
