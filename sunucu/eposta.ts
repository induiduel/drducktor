/**
 * E-postayla kayıt ve giriş — şifresiz, 6 haneli tek kullanımlık kod.
 *
 * - POST /api/hesap/eposta/kod      { eposta }       → koda e-posta gönderir (10 dk geçerli, 5 deneme)
 * - POST /api/hesap/eposta/dogrula  { eposta, kod }  → e-posta bir hesaba bağlıysa o hesaba girer;
 *   değilse e-postayı şu anki oturumun hesabına bağlar (oturum yoksa yeni hesap açar).
 * - POST /api/hesap/eposta/kaldir                    → hesaptan e-postayı çıkarır
 *
 * Gönderim Resend HTTP API'siyle (RESEND_API_KEY, EPOSTA_GONDEREN; gizli/.env).
 * Anahtar yoksa (yerel geliştirme) kod sunucu günlüğüne yazılır.
 */
import crypto from 'crypto';
import type express from 'express';
import { jetonUret, yeniUid } from '../src/services/kimlikDogrulama';
import { db, hesapAl, istekUid, gorundu, hesapKurDis, profilGorunum, cerezYazDis, type Hesap } from './hesap';

try { db.exec('alter table hesap add column giris_eposta text'); } catch { /* sütun zaten var */ }
db.exec(`
  create unique index if not exists hesap_giris_eposta on hesap(giris_eposta) where giris_eposta is not null;
  create table if not exists eposta_kod (
    eposta text primary key, kod_ozet text not null, son integer not null, deneme integer not null default 0
  );
  create table if not exists eposta_sinir (
    eposta text primary key, pencere integer not null, istek integer not null default 0, hata integer not null default 0
  );
`);

const KOD_SURE = 10 * 60_000;
const KOD_DENEME = 5;
/** Adres başına, yeni kod istense de sıfırlanmayan günlük sınırlar (veritabanında kalıcı) */
const PENCERE = 24 * 3_600_000;
const GUNLUK_KOD = 8;
const GUNLUK_HATA = 10;

type Sinir = { pencere: number; istek: number; hata: number };
function sinirAl(eposta: string): Sinir {
  const z = Date.now();
  const s = db.prepare('select pencere, istek, hata from eposta_sinir where eposta = ?').get(eposta) as unknown as Sinir | undefined;
  if (s && z - s.pencere < PENCERE) return s;
  db.prepare('insert or replace into eposta_sinir (eposta, pencere, istek, hata) values (?, ?, 0, 0)').run(eposta, z);
  return { pencere: z, istek: 0, hata: 0 };
}
/** IPv6 adresleri /64 önekine indirgenir (bir kullanıcının tüm bloğu tek sayılır) */
const ipAnahtar = (ip: string | undefined) => {
  const a = String(ip || '').replace(/^::ffff:/, '');
  return a.includes(':') ? a.split(':').slice(0, 4).join(':') : a;
};
const EPOSTA_RE = /^[^\s@<>()[\],;:"]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)+$/i;

export const epostaTemiz = (s: unknown) => String(s ?? '').trim().toLowerCase().slice(0, 254);
const kodOzet = (eposta: string, kod: string) => crypto.createHash('sha256').update(`eposta:${eposta}:${kod}`).digest('hex');

async function gonder(eposta: string, kod: string): Promise<boolean> {
  const anahtar = process.env.RESEND_API_KEY;
  if (!anahtar) { console.log(`✉️  [geliştirme] ${eposta} için giriş kodu: ${kod}`); return true; }
  const gonderen = process.env.EPOSTA_GONDEREN || 'Dr. Ducktor <giris@drducktor.com>';
  const metin = `Giriş kodun: ${kod}\n\nKod 10 dakika geçerli. Bu isteği sen yapmadıysan bu e-postayı yok sayabilirsin.`;
  const html = `<div style="font-family:system-ui,sans-serif;font-size:16px;color:#222">
    <p>Giriş kodun:</p>
    <p style="font-size:32px;font-weight:700;letter-spacing:6px;margin:12px 0">${kod}</p>
    <p style="color:#666;font-size:14px">Kod 10 dakika geçerli. Bu isteği sen yapmadıysan bu e-postayı yok sayabilirsin.</p></div>`;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${anahtar}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: gonderen, to: [eposta], subject: `Giriş kodun: ${kod}`, text: metin, html }),
    });
    if (!r.ok) console.error('✉️  Resend hatası', r.status, (await r.text()).slice(0, 300));
    return r.ok;
  } catch (e) { console.error('✉️  Resend ulaşılamadı', e); return false; }
}

export function epostaYollari(app: express.Express) {
  const sinir = new Map<string, { n: number; z: number }>();
  const hizSinir = (k: string, n: number, ms: number) => {
    const z = Date.now(), s = sinir.get(k);
    if (!s || z - s.z > ms) {
      if (sinir.size > 20000) for (const [a, v] of sinir) if (z - v.z > 3_600_000) sinir.delete(a);
      sinir.set(k, { n: 1, z }); return true;
    }
    return ++s.n <= n;
  };

  app.post('/api/hesap/eposta/kod', async (req, res) => {
    const eposta = epostaTemiz(req.body?.eposta);
    if (!EPOSTA_RE.test(eposta)) return res.status(400).json({ error: 'E-posta adresi geçersiz.' });
    const sn = sinirAl(eposta);
    if (!hizSinir('ek-ip:' + ipAnahtar(req.ip), 10, 3_600_000) || sn.istek >= GUNLUK_KOD || sn.hata >= GUNLUK_HATA) {
      return res.status(429).json({ error: 'Çok fazla deneme; biraz sonra yeniden dene.' });
    }
    db.prepare('update eposta_sinir set istek = istek + 1 where eposta = ?').run(eposta);
    const kod = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
    db.prepare('insert or replace into eposta_kod (eposta, kod_ozet, son, deneme) values (?, ?, ?, 0)').run(eposta, kodOzet(eposta, kod), Date.now() + KOD_SURE);
    if (!(await gonder(eposta, kod))) return res.status(502).json({ error: 'E-posta gönderilemedi; biraz sonra yeniden dene.' });
    res.json({ ok: true });
  });

  app.post('/api/hesap/eposta/dogrula', (req, res) => {
    const eposta = epostaTemiz(req.body?.eposta);
    const kod = String(req.body?.kod ?? '').replace(/\D/g, '');
    if (!hizSinir('dg-ip:' + ipAnahtar(req.ip), 30, 3_600_000)) return res.status(429).json({ error: 'Çok fazla deneme; biraz sonra yeniden dene.' });
    if (sinirAl(eposta).hata >= GUNLUK_HATA) return res.status(429).json({ error: 'Çok fazla yanlış kod; yarın yeniden dene.' });
    const s = db.prepare('select * from eposta_kod where eposta = ?').get(eposta) as unknown as { kod_ozet: string; son: number; deneme: number } | undefined;
    if (!s || s.son < Date.now() || s.deneme >= KOD_DENEME) return res.status(400).json({ error: 'Kodun süresi doldu; yeni kod iste.' });
    const dogru = crypto.timingSafeEqual(Buffer.from(s.kod_ozet), Buffer.from(kodOzet(eposta, kod)));
    if (!dogru) {
      db.prepare('update eposta_kod set deneme = deneme + 1 where eposta = ?').run(eposta);
      db.prepare('update eposta_sinir set hata = hata + 1 where eposta = ?').run(eposta);
      return res.status(400).json({ error: KOD_DENEME - s.deneme - 1 > 0 ? 'Kod yanlış.' : 'Kod yanlış; yeni kod iste.' });
    }
    db.prepare('delete from eposta_kod where eposta = ?').run(eposta);
    db.prepare('delete from eposta_sinir where eposta = ?').run(eposta);

    let h = db.prepare('select * from hesap where giris_eposta = ?').get(eposta) as unknown as Hesap | undefined;
    let yeni = false;
    if (!h) {
      const mevcut = istekUid(req);
      const kimHesap = mevcut ? hesapAl(mevcut) : undefined;
      h = kimHesap && !kimHesap.giris_eposta ? kimHesap : hesapKurDis(yeniUid(), String(req.body?.ad || ''));
      db.prepare("update hesap set giris_eposta = ?, eposta = case when coalesce(eposta, '') = '' then ? else eposta end where uid = ?").run(eposta, eposta, h.uid);
      h = hesapAl(h.uid)!;
      yeni = true;
    }
    gorundu(h.uid);
    const jeton = jetonUret(h.uid, h.ad);
    cerezYazDis(req, res, jeton);
    res.json({ jeton, profil: profilGorunum(h), yeni });
  });

  app.post('/api/hesap/eposta/kaldir', (req, res) => {
    const uid = istekUid(req);
    if (!uid) return res.status(401).json({ error: 'Oturum yok.' });
    db.prepare('update hesap set giris_eposta = null where uid = ?').run(uid);
    res.json({ profil: profilGorunum(hesapAl(uid)!) });
  });
}
