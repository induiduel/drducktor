/**
 * E-postayla kayıt ve giriş — şifresiz, 6 haneli tek kullanımlık kod.
 *
 * - POST /api/hesap/eposta/kod      { eposta }       → koda e-posta gönderir (10 dk geçerli, 5 deneme)
 * - POST /api/hesap/eposta/dogrula  { eposta, kod }  → e-posta bir hesaba bağlıysa o hesaba girer;
 *   değilse e-postayı şu anki oturumun hesabına bağlar (oturum yoksa yeni hesap açar).
 * - POST /api/hesap/eposta/kaldir                    → hesaptan e-postayı çıkarır
 * - POST /api/hesap/sifre          { sifre, eskiSifre? } → oturumdaki hesaba şifre koyar. Hesapta şifre varsa ya son
 *   10 dakikada e-posta koduyla girilmiş olmalı (şifremi unuttum) ya da eski şifre doğru verilmeli
 *   (ele geçirilmiş bir oturum şifreyi değiştirip hesaba el koyamasın).
 * - POST /api/hesap/eposta/giris   { eposta, sifre } → e-posta + şifreyle giriş (kod beklemeden)
 *
 * Gönderim Resend HTTP API'siyle (RESEND_API_KEY, EPOSTA_GONDEREN; gizli/.env).
 * Anahtar yoksa (yerel geliştirme) kod sunucu günlüğüne yazılır.
 */
import crypto from 'crypto';
import type express from 'express';
import { jetonUret, yeniUid } from '../src/services/kimlikDogrulama';
import { db, hesapAl, istekUid, gorundu, hesapKurDis, profilGorunum, cerezYazDis, oturumlariYenile, type Hesap } from './hesap';

try { db.exec('alter table hesap add column giris_eposta text'); } catch { /* sütun zaten var */ }
try { db.exec('alter table hesap add column sifre_ozet text'); } catch { /* sütun zaten var */ }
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
/**
 * Kalıcı (veritabanında, yeniden başlatmada sıfırlanmayan) saatlik sayaçlar:
 * - kod isteği adres başına: yeni kod istemek yanlış deneme sayacını sıfırlamaz
 * - yanlış deneme (adres + IP öneki) başına: başkası bir adrese yanlış kod girerek sahibini kilitleyemez
 */
const PENCERE = 3_600_000;
const SAATLIK_KOD = 5;
const SAATLIK_HATA = 10;
/** Adres genelinde günlük yanlış deneme tavanı (çok IP'li tahmine karşı; aşılınca o adresle e-posta girişi 24 saat durur) */
const GUN = 24 * 3_600_000;
const GUNLUK_HATA = 30;

const sayacOku = (k: string, pencere = PENCERE): number => {
  const s = db.prepare('select pencere, istek from eposta_sinir where eposta = ?').get(k) as unknown as { pencere: number; istek: number } | undefined;
  return s && Date.now() - s.pencere < pencere ? s.istek : 0;
};
const sayacArtir = (k: string, PENCERE_ = PENCERE) => {
  const PENCERE = PENCERE_;
  const z = Date.now();
  db.prepare(`insert into eposta_sinir (eposta, pencere, istek, hata) values (?, ?, 1, 0)
    on conflict(eposta) do update set istek = case when ? - pencere < ? then istek + 1 else 1 end,
      pencere = case when ? - pencere < ? then pencere else ? end`).run(k, z, z, PENCERE, z, PENCERE, z);
};
const sayacSil = (k: string) => { db.prepare('delete from eposta_sinir where eposta = ?').run(k); };
setInterval(() => {
  const z = Date.now();
  db.prepare("delete from eposta_sinir where pencere < ? and eposta not like 'hg:%' and eposta not like 'sg:%'").run(z - PENCERE);
  db.prepare("delete from eposta_sinir where pencere < ? and (eposta like 'hg:%' or eposta like 'sg:%')").run(z - GUN);
  db.prepare('delete from eposta_kod where son < ?').run(z);
}, 10 * 60_000).unref();

/** IP anahtarı: IPv4 olduğu gibi; IPv6 tam açılıp /64 önekine indirgenir (bir kullanıcının bloğu tek sayılır) */
export function ipAnahtar(ip: string | undefined): string {
  let a = String(ip || '').trim().replace(/^::ffff:(?=\d+\.)/i, '').replace(/%.*$/, '');
  if (!a.includes(':')) return a;
  if (/\d+\.\d+\.\d+\.\d+$/.test(a)) a = a.replace(/:?(\d+\.\d+\.\d+\.\d+)$/, ':0:0');
  const [sol, sag] = a.split('::');
  const bol = (x?: string) => (x ? x.split(':').filter(Boolean) : []);
  const s1 = bol(sol), s2 = sag === undefined ? [] : bol(sag);
  const gruplar = sag === undefined ? s1 : [...s1, ...Array(Math.max(0, 8 - s1.length - s2.length)).fill('0'), ...s2];
  return gruplar.slice(0, 4).map((g) => (parseInt(g, 16) || 0).toString(16)).join(':') + '::/64';
}
const EPOSTA_RE = /^[^\s@<>()[\],;:"]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)+$/i;

export const epostaTemiz = (s: unknown) => String(s ?? '').trim().toLowerCase().slice(0, 254);
const kodOzet = (eposta: string, kod: string) => crypto.createHash('sha256').update(`eposta:${eposta}:${kod}`).digest('hex');

export const SIFRE_EN_AZ = 8;
/** scrypt, adres başına rastgele tuz: "tuz:özet" (hex) */
const sifreOzetle = (sifre: string) => {
  const tuz = crypto.randomBytes(16);
  return tuz.toString('hex') + ':' + crypto.scryptSync(sifre, tuz, 64).toString('hex');
};
const sifreDogru = (sifre: string, kayit: string | null | undefined) => {
  const [t, o] = String(kayit || '').split(':');
  if (!t || !o) { crypto.scryptSync(sifre, 'bos', 64); return false; } /* süre farkıyla hesap varlığı sızmasın */
  const b = Buffer.from(o, 'hex'), y = crypto.scryptSync(sifre, Buffer.from(t, 'hex'), 64);
  return b.length === y.length && crypto.timingSafeEqual(b, y);
};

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

/**
 * Son e-posta kodu doğrulamasının verdiği şifre izni (hesap → izin özeti + zaman). İzin jetonu yalnız kodu doğrulayan
 * istemciye döner; hesabın başka bir oturumu (çalınmış jeton dahil) bu süre içinde de eski şifre sorulmadan şifre koyamaz.
 */
const KOD_IZNI = 10 * 60_000;
const kodlaGiris = new Map<string, { ozet: string; z: number }>();
const izinOzet = (x: string) => crypto.createHash('sha256').update('sifre-izni:' + x).digest('hex');

export function epostaYollari(app: express.Express) {
  const sinir = new Map<string, { n: number; z: number }>();
  const hizSinir = (k: string, n: number, ms: number) => {
    const z = Date.now(), s = sinir.get(k);
    if (!s || z - s.z > ms) {
      sinir.delete(k);
      if (sinir.size >= 20000) {
        for (const [a, v] of sinir) if (z - v.z > ms) sinir.delete(a);
        for (const a of sinir.keys()) { if (sinir.size < 19000) break; sinir.delete(a); } /* kesin üst sınır: en eskiler atılır */
      }
      sinir.set(k, { n: 1, z }); return true;
    }
    return ++s.n <= n;
  };

  /**
   * Kimlik değişimi yetkisi: kodu bu istemcinin doğruladığı taze izin (sifreIzni) ya da doğru eski şifre.
   * Yoksa yanıtı yazar ve false döner. Şifresi olmayan hesapta yalnız kod izni geçer.
   */
  const yetkiDenetle = (req: express.Request, res: express.Response, uid: string, h: Hesap): boolean => {
    const izin = kodlaGiris.get(uid), verilen = String(req.body?.sifreIzni ?? '');
    if (izin && Date.now() - izin.z < KOD_IZNI && verilen && crypto.timingSafeEqual(Buffer.from(izin.ozet), Buffer.from(izinOzet(verilen)))) return true;
    const hataAnahtari = 'sd:' + uid;
    if (!hizSinir('sd-ip:' + ipAnahtar(req.ip), 30, 3_600_000) || sayacOku(hataAnahtari) >= SAATLIK_HATA) {
      res.status(429).json({ error: 'Çok fazla yanlış deneme; e-posta koduyla gir ya da bir saat sonra yeniden dene.' }); return false;
    }
    if (!h.sifre_ozet || !sifreDogru(String(req.body?.eskiSifre ?? '').slice(0, 128), h.sifre_ozet)) {
      sayacArtir(hataAnahtari);
      res.status(403).json({ error: h.sifre_ozet ? 'Bunun için şifreni gir ya da e-posta koduyla yeniden gir.' : 'Bunun için e-posta koduyla yeniden gir.' }); return false;
    }
    sayacSil(hataAnahtari);
    return true;
  };

  app.post('/api/hesap/eposta/kod', async (req, res) => {
    const eposta = epostaTemiz(req.body?.eposta);
    if (!EPOSTA_RE.test(eposta)) return res.status(400).json({ error: 'E-posta adresi geçersiz.' });
    if (!hizSinir('ek-ip:' + ipAnahtar(req.ip), 10, 3_600_000) || sayacOku('k:' + eposta) >= SAATLIK_KOD || sayacOku('hg:' + eposta, GUN) >= GUNLUK_HATA) {
      return res.status(429).json({ error: 'Çok fazla kod istendi; bir saat sonra yeniden dene.' });
    }
    sayacArtir('k:' + eposta);
    const kod = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
    db.prepare('insert or replace into eposta_kod (eposta, kod_ozet, son, deneme) values (?, ?, ?, 0)').run(eposta, kodOzet(eposta, kod), Date.now() + KOD_SURE);
    if (!(await gonder(eposta, kod))) return res.status(502).json({ error: 'E-posta gönderilemedi; biraz sonra yeniden dene.' });
    res.json({ ok: true });
  });

  app.post('/api/hesap/eposta/dogrula', (req, res) => {
    const eposta = epostaTemiz(req.body?.eposta);
    const kod = String(req.body?.kod ?? '').replace(/\D/g, '');
    if (!hizSinir('dg-ip:' + ipAnahtar(req.ip), 30, 3_600_000)) return res.status(429).json({ error: 'Çok fazla deneme; biraz sonra yeniden dene.' });
    if (!EPOSTA_RE.test(eposta) || kod.length !== 6) return res.status(400).json({ error: 'Kod yanlış.' });
    const hataAnahtari = 'h:' + eposta + '|' + ipAnahtar(req.ip);
    if (sayacOku(hataAnahtari) >= SAATLIK_HATA || sayacOku('hg:' + eposta, GUN) >= GUNLUK_HATA) return res.status(429).json({ error: 'Çok fazla yanlış kod; bir saat sonra yeniden dene.' });
    const s = db.prepare('select * from eposta_kod where eposta = ?').get(eposta) as unknown as { kod_ozet: string; son: number; deneme: number } | undefined;
    if (!s || s.son < Date.now() || s.deneme >= KOD_DENEME) return res.status(400).json({ error: 'Kodun süresi doldu; yeni kod iste.' });
    const dogru = crypto.timingSafeEqual(Buffer.from(s.kod_ozet), Buffer.from(kodOzet(eposta, kod)));
    if (!dogru) {
      db.prepare('update eposta_kod set deneme = deneme + 1 where eposta = ?').run(eposta);
      sayacArtir(hataAnahtari); sayacArtir('hg:' + eposta, GUN);
      return res.status(400).json({ error: KOD_DENEME - s.deneme - 1 > 0 ? 'Kod yanlış.' : 'Kod yanlış; yeni kod iste.' });
    }
    db.prepare('delete from eposta_kod where eposta = ?').run(eposta);
    sayacSil(hataAnahtari); sayacSil('k:' + eposta); sayacSil('hg:' + eposta);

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
    if (kodlaGiris.size > 20000) for (const [u, v] of kodlaGiris) if (Date.now() - v.z > KOD_IZNI) kodlaGiris.delete(u);
    const sifreIzni = crypto.randomBytes(24).toString('base64url');
    kodlaGiris.set(h.uid, { ozet: izinOzet(sifreIzni), z: Date.now() });
    const jeton = jetonUret(h.uid, h.ad);
    cerezYazDis(req, res, jeton);
    res.json({ jeton, profil: profilGorunum(h), yeni, sifreIzni });
  });

  app.post('/api/hesap/sifre', (req, res) => {
    const uid = istekUid(req);
    if (!uid) return res.status(401).json({ error: 'Oturum yok.' });
    const h = hesapAl(uid)!;
    if (!h.giris_eposta) return res.status(400).json({ error: 'Önce e-postanı doğrula.' });
    const sifre = String(req.body?.sifre ?? '');
    if (sifre.length < SIFRE_EN_AZ || sifre.length > 128) return res.status(400).json({ error: `Şifre ${SIFRE_EN_AZ}–128 karakter olsun.` });
    // Şifre varken değiştirmek: yeni kod doğrulaması ya da eski şifre gerekir
    if (h.sifre_ozet && !yetkiDenetle(req, res, uid, h)) return;
    kodlaGiris.delete(uid); // izin tek kullanımlık
    db.prepare('update hesap set sifre_ozet = ? where uid = ?').run(sifreOzetle(sifre), uid);
    // Şifre değişti: öbür cihazlardaki oturumlar kapanır, bu cihaz yeni jetonla sürer
    const jeton = oturumlariYenile(req, res, uid);
    res.json({ jeton, profil: profilGorunum(hesapAl(uid)!) });
  });

  app.post('/api/hesap/eposta/giris', (req, res) => {
    const eposta = epostaTemiz(req.body?.eposta);
    const sifre = String(req.body?.sifre ?? '').slice(0, 128);
    if (!hizSinir('sg-ip:' + ipAnahtar(req.ip), 30, 3_600_000)) return res.status(429).json({ error: 'Çok fazla deneme; biraz sonra yeniden dene.' });
    if (!EPOSTA_RE.test(eposta) || !sifre) return res.status(400).json({ error: 'E-posta ya da şifre yanlış.' });
    const hataAnahtari = 's:' + eposta + '|' + ipAnahtar(req.ip);
    if (sayacOku(hataAnahtari) >= SAATLIK_HATA || sayacOku('sg:' + eposta, GUN) >= GUNLUK_HATA) return res.status(429).json({ error: 'Çok fazla yanlış deneme; kodla gir ya da bir saat sonra yeniden dene.' });
    const h = db.prepare('select * from hesap where giris_eposta = ?').get(eposta) as unknown as Hesap | undefined;
    if (!h || !sifreDogru(sifre, h.sifre_ozet)) {
      /* Ayrı sayaç (sg:): şifre denemeleri kod girişini kilitleyemez, sahibi her zaman kodla girer */
      sayacArtir(hataAnahtari); sayacArtir('sg:' + eposta, GUN);
      return res.status(400).json({ error: 'E-posta ya da şifre yanlış.' });
    }
    sayacSil(hataAnahtari);
    gorundu(h.uid);
    const jeton = jetonUret(h.uid, h.ad);
    cerezYazDis(req, res, jeton);
    res.json({ jeton, profil: profilGorunum(h) });
  });

  app.post('/api/hesap/eposta/kaldir', (req, res) => {
    const uid = istekUid(req);
    if (!uid) return res.status(401).json({ error: 'Oturum yok.' });
    const h = hesapAl(uid)!;
    if (!h.giris_eposta) return res.json({ profil: profilGorunum(h) });
    // Giriş yolunu silmek de kimlik değişimidir: eski şifre ya da taze e-posta kodu izni gerekir
    if (!yetkiDenetle(req, res, uid, h)) return;
    kodlaGiris.delete(uid);
    db.prepare('update hesap set giris_eposta = null, sifre_ozet = null where uid = ?').run(uid);
    const jeton = oturumlariYenile(req, res, uid);
    res.json({ jeton, profil: profilGorunum(hesapAl(uid)!) });
  });
}
