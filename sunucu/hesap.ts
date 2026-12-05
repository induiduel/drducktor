/**
 * Kalıcı hesaplar, arkadaşlık ve bildirimler — Node'un yerleşik SQLite'ı (data/oyun.db, ek paket yok).
 *
 * - Hesap ilk açılışta kendiliğinden kurulur; oturum jetonu httpOnly çerezde (400 gün, her ziyarette yenilenir) + istemcide saklanır.
 * - Başka cihaza taşıma: "hesap anahtarı" (bir kez gösterilir, yalnız SHA-256 özeti saklanır).
 * - Arkadaş kodu: 6 karakter (karışan harfler yok). İstek → kabul/ret; karşılıklı istek kendiliğinden kabul olur.
 * - Çevrimiçi: son_gorulme son 90 sn içinde (istemci 45 sn'de bir nabız atar, masa bağlantısı da sayılır).
 */
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type express from 'express';
import { DatabaseSync } from 'node:sqlite';
import { erisimJetonuDogrula, jetonUret, oturumIptalDenetimi, yeniUid } from '../src/services/kimlikDogrulama';
import { engelliMi, istekKontrol } from './profilEk';

// OYUN_VERI: sınamalar ayrı, geçici bir veritabanı kullanır (gerçek data/ bozulmaz)
const VERI = path.resolve(process.env.OYUN_VERI || path.join(process.cwd(), 'data'));
fs.mkdirSync(VERI, { recursive: true });
export const db = new DatabaseSync(path.join(VERI, 'oyun.db'));
db.exec(`
  pragma journal_mode = wal;
  pragma foreign_keys = on;
  create table if not exists hesap (
    uid text primary key, kimlik text not null unique, ad text not null, renk text not null default '#e8b04a',
    arkadas_kodu text not null unique, anahtar_ozet text, ayarlar text not null default '{}',
    istek_acik integer not null default 1, olusturma integer not null, son_gorulme integer not null
  );
  create table if not exists arkadas (
    a text not null references hesap(uid) on delete cascade, b text not null references hesap(uid) on delete cascade,
    gonderen text not null, durum text not null check (durum in ('istek','kabul')), zaman integer not null,
    primary key (a, b)
  );
  create index if not exists arkadas_b on arkadas(b);
  create table if not exists bildirim (
    id integer primary key autoincrement, uid text not null references hesap(uid) on delete cascade,
    tur text not null, baslik text not null, mesaj text not null, baglanti text, anahtar text,
    zaman integer not null, okundu integer not null default 0
  );
  create index if not exists bildirim_uid on bildirim(uid, okundu);
  create unique index if not exists bildirim_anahtar on bildirim(uid, anahtar) where anahtar is not null;
  create table if not exists sohbet (
    id text primary key, tur text not null check (tur in ('kisi','grup')), ad text, renk text, ikili text unique,
    kurucu text references hesap(uid) on delete set null, olusturma integer not null, guncel integer not null
  );
  create table if not exists sohbet_uye (
    sohbet_id text not null references sohbet(id) on delete cascade, uid text not null references hesap(uid) on delete cascade,
    okundu integer not null default 0, primary key (sohbet_id, uid)
  );
  create index if not exists sohbet_uye_uid on sohbet_uye(uid);
  create table if not exists sohbet_mesaj (
    id integer primary key autoincrement, sohbet_id text not null references sohbet(id) on delete cascade,
    uid text not null references hesap(uid) on delete cascade, metin text not null, zaman integer not null
  );
  create index if not exists sohbet_mesaj_sohbet on sohbet_mesaj(sohbet_id, zaman desc);
`);

/** Bu zamandan (ms) önce verilmiş oturum jetonları geçersizdir: şifre değişince ya da e-posta kaldırılınca öbür cihazlar çıkar */
try { db.exec('alter table hesap add column oturum_kes integer'); } catch { /* sütun zaten var */ }

const CEREZ = 'oturum';
const YIL = 400 * 86_400_000;
const CEVRIMICI_MS = 90_000;
const KOD_HARF = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const RENKLER = ['#e8b04a', '#e4572e', '#2a9d8f', '#5cc8f2', '#ff8fab', '#7fb069', '#9b5de5', '#f4a261'];
const AYAR_MAKS = 4096;

export interface Hesap { uid: string; kimlik: string; ad: string; renk: string; arkadas_kodu: string; anahtar_ozet: string | null; ayarlar: string; istek_acik: number; olusturma: number; son_gorulme: number; giris_eposta?: string | null; sifre_ozet?: string | null; oturum_kes?: number | null }

export const kimlikUret = (uid: string) => crypto.createHash('sha256').update('kimlik:' + uid).digest('base64url').slice(0, 12);
const adTemiz = (s: unknown) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);
const kodUret = () => Array.from({ length: 6 }, () => KOD_HARF[crypto.randomInt(KOD_HARF.length)]).join('');
const ozet = (s: string) => crypto.createHash('sha256').update('anahtar:' + s).digest('hex');
const cift = (x: string, y: string): [string, string] => (x < y ? [x, y] : [y, x]);

const q = {
  uid: db.prepare('select * from hesap where uid = ?'),
  kimlik: db.prepare('select * from hesap where kimlik = ?'),
  kod: db.prepare('select * from hesap where arkadas_kodu = ?'),
  anahtar: db.prepare('select * from hesap where anahtar_ozet = ?'),
  ekle: db.prepare('insert into hesap (uid, kimlik, ad, renk, arkadas_kodu, olusturma, son_gorulme) values (?, ?, ?, ?, ?, ?, ?)'),
  gorulme: db.prepare('update hesap set son_gorulme = ? where uid = ?'),
};

export function hesapAl(uid: string): Hesap | undefined { return q.uid.get(uid) as unknown as Hesap | undefined; }
export function uidBul(kimlik: string): string | null { return ((q.kimlik.get(kimlik) as unknown as Hesap | undefined)?.uid) || null; }
export function adAl(uid: string): string { return hesapAl(uid)?.ad || ''; }

function hesapKur(uid: string, ad: string): Hesap {
  let kod = kodUret();
  for (let i = 0; i < 10 && q.kod.get(kod); i++) kod = kodUret();
  const z = Date.now();
  q.ekle.run(uid, kimlikUret(uid), ad || 'Oyuncu', RENKLER[crypto.randomInt(RENKLER.length)], kod, z, z);
  return hesapAl(uid)!;
}

const sonGorulmeYaz = new Map<string, number>();
export function gorundu(uid: string) {
  const z = Date.now();
  if (z - (sonGorulmeYaz.get(uid) || 0) < 20_000) return;
  sonGorulmeYaz.set(uid, z);
  q.gorulme.run(z, uid);
}

export function arkadasMi(x: string, y: string): boolean {
  const [a, b] = cift(x, y);
  return !!db.prepare(`select 1 from arkadas where a = ? and b = ? and durum = 'kabul'`).get(a, b);
}

export function bildirimYaz(uid: string, n: { type: string; title: string; message: string; deepLinkUrl?: string; dedupeKey?: string }) {
  if (!hesapAl(uid)) return;
  db.prepare(`insert or replace into bildirim (uid, tur, baslik, mesaj, baglanti, anahtar, zaman) values (?, ?, ?, ?, ?, ?, ?)`)
    .run(uid, n.type, n.title.slice(0, 80), n.message.slice(0, 240), n.deepLinkUrl || null, n.dedupeKey || null, Date.now());
  db.prepare(`delete from bildirim where uid = ? and id not in (select id from bildirim where uid = ? order by id desc limit 50)`).run(uid, uid);
}

/* ------------------------------------------------------------------ çerez ------------------------------------------------------------------ */

function cerezOku(req: express.Request): string {
  const c = String(req.headers.cookie || '');
  for (const p of c.split(';')) { const [k, ...v] = p.trim().split('='); if (k === CEREZ) return decodeURIComponent(v.join('=')); }
  return '';
}
function cerezYaz(req: express.Request, res: express.Response, jeton: string) {
  const guvenli = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.append('Set-Cookie', `${CEREZ}=${encodeURIComponent(jeton)}; Path=/; Max-Age=${YIL / 1000}; HttpOnly; SameSite=Lax${guvenli ? '; Secure' : ''}`);
}

oturumIptalDenetimi((uid, iat) => { const h = hesapAl(uid); return !!h?.oturum_kes && iat < h.oturum_kes; });

/** Hesabın bütün oturumlarını kapatır ve bu isteği yapan cihaza yeni jeton verir (çerez yazılır, jeton döner) */
export function oturumlariYenile(req: express.Request, res: express.Response, uid: string): string {
  const z = Date.now();
  db.prepare('update hesap set oturum_kes = ? where uid = ?').run(z, uid);
  const h = hesapAl(uid)!;
  const jeton = jetonUret(h.uid, h.ad); // iat ≥ oturum_kes: bu jeton geçerli kalır
  cerezYaz(req, res, jeton);
  return jeton;
}

/** Başlıktaki Bearer jeton ya da oturum çerezi → uid (hesap kaydı varsa) */
export function istekUid(req: express.Request): string | null {
  const h = String(req.headers.authorization || '');
  const j = (h.startsWith('Bearer ') ? h.slice(7) : '') || cerezOku(req);
  const uid = erisimJetonuDogrula(j)?.uid;
  return uid && hesapAl(uid) ? uid : null;
}

/* ------------------------------------------------------------------ görünümler ------------------------------------------------------------------ */

const cevrimici = (h: Hesap) => Date.now() - h.son_gorulme < CEVRIMICI_MS;
const profil = (h: Hesap) => ({
  kimlik: h.kimlik, ad: h.ad, renk: h.renk, arkadasKodu: h.arkadas_kodu, istekAcik: !!h.istek_acik,
  anahtarVar: !!h.anahtar_ozet, eposta: h.giris_eposta || null, sifreVar: !!h.sifre_ozet, olusturma: h.olusturma, ayarlar: (() => { try { return JSON.parse(h.ayarlar); } catch { return {}; } })(),
});
export const profilGorunum = profil;
export const hesapKurDis = (uid: string, ad: unknown) => hesapKur(uid, adTemiz(ad));
export const cerezYazDis = cerezYaz;
const kisi = (h: Hesap) => ({ kimlik: h.kimlik, ad: h.ad, renk: h.renk, cevrimici: cevrimici(h), sonGorulme: h.son_gorulme });

function arkadasListesi(uid: string) {
  const satirlar = db.prepare(`select * from arkadas where a = ? or b = ? order by zaman desc`).all(uid, uid) as unknown as { a: string; b: string; gonderen: string; durum: string; zaman: number }[];
  const arkadaslar: ReturnType<typeof kisi>[] = [], gelen: ReturnType<typeof kisi>[] = [], giden: ReturnType<typeof kisi>[] = [];
  for (const s of satirlar) {
    const o = hesapAl(s.a === uid ? s.b : s.a);
    if (!o) continue;
    if (s.durum === 'kabul') arkadaslar.push(kisi(o));
    else (s.gonderen === uid ? giden : gelen).push(kisi(o));
  }
  arkadaslar.sort((x, y) => Number(y.cevrimici) - Number(x.cevrimici) || x.ad.localeCompare(y.ad, 'tr'));
  return { arkadaslar, gelen, giden };
}

/* ------------------------------------------------------------------ yollar ------------------------------------------------------------------ */

export function hesapYollari(app: express.Express) {
  const sinir = new Map<string, { n: number; z: number }>();
  const hizSinir = (anahtar: string, n: number, ms: number) => {
    const z = Date.now(), s = sinir.get(anahtar);
    if (!s || z - s.z > ms) { sinir.set(anahtar, { n: 1, z }); if (sinir.size > 20000) sinir.clear(); return true; }
    return ++s.n <= n;
  };
  const kim = (req: express.Request, res: express.Response) => {
    const uid = istekUid(req);
    if (!uid) { res.status(401).json({ error: 'Oturum yok.' }); return null; }
    gorundu(uid);
    return uid;
  };

  /** Oturum aç / sürdür: çerez ya da gövdedeki jeton geçerliyse aynı hesap, değilse yeni hesap */
  app.post('/api/hesap/oturum', (req, res) => {
    const eskiJeton = cerezOku(req) || String(req.body?.jeton || '');
    let uid = erisimJetonuDogrula(eskiJeton)?.uid || null;
    let h = uid ? hesapAl(uid) : undefined;
    if (!h) {
      if (!hizSinir('kur:' + req.ip, Number(process.env.HESAP_KUR_SINIR) || 20, 3_600_000)) return res.status(429).json({ error: 'Çok fazla yeni hesap; biraz bekle.' });
      uid = yeniUid();
      h = hesapKur(uid, adTemiz(req.body?.ad));
    }
    gorundu(h.uid);
    const jeton = jetonUret(h.uid, h.ad);
    cerezYaz(req, res, jeton);
    res.json({ jeton, profil: profil(h) });
  });

  app.get('/api/hesap', (req, res) => { const uid = kim(req, res); if (uid) res.json({ profil: profil(hesapAl(uid)!) }); });

  app.patch('/api/hesap', (req, res) => {
    const uid = kim(req, res); if (!uid) return;
    const b = req.body || {};
    if (b.ad !== undefined) { const ad = adTemiz(b.ad); if (ad.length < 2) return res.status(400).json({ error: 'Ad en az 2 harf olmalı.' }); db.prepare('update hesap set ad = ? where uid = ?').run(ad, uid); }
    if (b.renk !== undefined) { if (!/^#[0-9a-f]{6}$/i.test(String(b.renk))) return res.status(400).json({ error: 'Renk geçersiz.' }); db.prepare('update hesap set renk = ? where uid = ?').run(b.renk, uid); }
    if (b.istekAcik !== undefined) db.prepare('update hesap set istek_acik = ? where uid = ?').run(b.istekAcik ? 1 : 0, uid);
    if (b.ayarlar !== undefined) {
      const s = JSON.stringify(b.ayarlar ?? {});
      if (typeof b.ayarlar !== 'object' || Array.isArray(b.ayarlar) || s.length > AYAR_MAKS) return res.status(400).json({ error: 'Ayarlar geçersiz.' });
      db.prepare('update hesap set ayarlar = ? where uid = ?').run(s, uid);
    }
    const h = hesapAl(uid)!;
    const jeton = jetonUret(h.uid, h.ad);
    cerezYaz(req, res, jeton);
    res.json({ profil: profil(h), jeton });
  });

  /** Hesap anahtarı üret (eskisi geçersiz olur). Yalnız bu yanıtta görünür. */
  app.post('/api/hesap/anahtar', (req, res) => {
    const uid = kim(req, res); if (!uid) return;
    const ham = Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => KOD_HARF[crypto.randomInt(KOD_HARF.length)]).join('')).join('-');
    db.prepare('update hesap set anahtar_ozet = ? where uid = ?').run(ozet(ham), uid);
    res.json({ anahtar: ham });
  });

  /** Başka cihazda hesap anahtarıyla giriş */
  app.post('/api/hesap/geri-yukle', (req, res) => {
    if (!hizSinir('geri:' + req.ip, 10, 600_000)) return res.status(429).json({ error: 'Çok fazla deneme; 10 dakika sonra yeniden dene.' });
    const ham = String(req.body?.anahtar || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/(.{4})(?=.)/g, '$1-');
    const h = q.anahtar.get(ozet(ham)) as unknown as Hesap | undefined;
    if (!h) return res.status(404).json({ error: 'Anahtar tanınmadı.' });
    gorundu(h.uid);
    const jeton = jetonUret(h.uid, h.ad);
    cerezYaz(req, res, jeton);
    res.json({ jeton, profil: profil(h) });
  });

  app.post('/api/hesap/cikis', (_req, res) => {
    res.append('Set-Cookie', `${CEREZ}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`);
    res.json({ ok: true });
  });

  /** Nabız: çevrimiçi işareti + okunmamış bildirimler + bekleyen istek sayısı */
  app.get('/api/hesap/nabiz', (req, res) => {
    const uid = kim(req, res); if (!uid) return;
    const bildirimler = db.prepare(`select id, tur, baslik, mesaj, baglanti, zaman from bildirim where uid = ? and okundu = 0 order by id desc limit 20`).all(uid);
    const istek = (db.prepare(`select count(*) n from arkadas where (a = ? or b = ?) and durum = 'istek' and gonderen != ?`).get(uid, uid, uid) as unknown as { n: number }).n;
    const cevrimiciArkadas = arkadasListesi(uid).arkadaslar.filter((a) => a.cevrimici).length;
    res.json({ bildirimler, istek, cevrimiciArkadas, sohbetOkunmamis: sohbetOkunmamis(uid) });
  });

  app.post('/api/bildirim/okundu', (req, res) => {
    const uid = kim(req, res); if (!uid) return;
    const idler = Array.isArray(req.body?.idler) ? req.body.idler.map(Number).filter(Number.isFinite).slice(0, 50) : null;
    if (idler?.length) db.prepare(`update bildirim set okundu = 1 where uid = ? and id in (${idler.map(() => '?').join(',')})`).run(uid, ...idler);
    else db.prepare('update bildirim set okundu = 1 where uid = ?').run(uid);
    res.json({ ok: true });
  });

  /* ----------- arkadaşlar ----------- */
  app.get('/api/arkadas', (req, res) => {
    const uid = kim(req, res); if (!uid) return;
    res.json({ ...arkadasListesi(uid), kodum: hesapAl(uid)!.arkadas_kodu });
  });

  app.post('/api/arkadas/ekle', (req, res) => {
    const uid = kim(req, res); if (!uid) return;
    if (!hizSinir('ekle:' + uid, 30, 3_600_000)) return res.status(429).json({ error: 'Çok fazla istek gönderdin; biraz bekle.' });
    const kod = String(req.body?.kod || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const hedef = (kod ? q.kod.get(kod) : req.body?.kimlik ? q.kimlik.get(String(req.body.kimlik)) : undefined) as unknown as Hesap | undefined;
    if (!hedef) return res.status(404).json({ error: 'Bu koda ait oyuncu yok.' });
    if (hedef.uid === uid) return res.status(400).json({ error: 'Kendi kodun bu.' });
    const [a, b] = cift(uid, hedef.uid);
    const var_ = db.prepare('select * from arkadas where a = ? and b = ?').get(a, b) as unknown as { gonderen: string; durum: string } | undefined;
    const ben = hesapAl(uid)!;
    if (var_?.durum === 'kabul') return res.json({ ok: true, durum: 'kabul', mesaj: `${hedef.ad} zaten arkadaşın.` });
    if (var_ && var_.gonderen !== uid) {
      db.prepare(`update arkadas set durum = 'kabul', zaman = ? where a = ? and b = ?`).run(Date.now(), a, b);
      bildirimYaz(hedef.uid, { type: 'arkadas', title: 'Yeni arkadaş', message: `${ben.ad} isteğini kabul etti.`, deepLinkUrl: '/arkadaslar' });
      return res.json({ ok: true, durum: 'kabul', mesaj: `${hedef.ad} ile artık arkadaşsınız.` });
    }
    if (var_) return res.json({ ok: true, durum: 'istek', mesaj: 'İstek zaten gönderildi.' });
    const izin = istekKontrol(uid, hedef.uid);
    if (izin) return res.status(403).json({ error: izin });
    db.prepare(`insert into arkadas (a, b, gonderen, durum, zaman) values (?, ?, ?, 'istek', ?)`).run(a, b, uid, Date.now());
    bildirimYaz(hedef.uid, { type: 'arkadas', title: 'Arkadaşlık isteği', message: `${ben.ad} seni arkadaş olarak eklemek istiyor.`, deepLinkUrl: '/arkadaslar', dedupeKey: `istek:${uid}` });
    res.json({ ok: true, durum: 'istek', mesaj: `${hedef.ad} adlı oyuncuya istek gönderildi.` });
  });

  app.post('/api/arkadas/yanit', (req, res) => {
    const uid = kim(req, res); if (!uid) return;
    const o = uidBul(String(req.body?.kimlik || ''));
    if (!o) return res.status(404).json({ error: 'Oyuncu bulunamadı.' });
    const [a, b] = cift(uid, o);
    const s = db.prepare('select * from arkadas where a = ? and b = ?').get(a, b) as unknown as { gonderen: string; durum: string } | undefined;
    if (!s || s.durum !== 'istek' || s.gonderen === uid) return res.status(404).json({ error: 'Bekleyen istek yok.' });
    if (req.body?.kabul) {
      db.prepare(`update arkadas set durum = 'kabul', zaman = ? where a = ? and b = ?`).run(Date.now(), a, b);
      bildirimYaz(o, { type: 'arkadas', title: 'Yeni arkadaş', message: `${hesapAl(uid)!.ad} isteğini kabul etti.`, deepLinkUrl: '/arkadaslar' });
    } else db.prepare('delete from arkadas where a = ? and b = ?').run(a, b);
    res.json({ ok: true, ...arkadasListesi(uid) });
  });

  app.post('/api/arkadas/sil', (req, res) => {
    const uid = kim(req, res); if (!uid) return;
    const o = uidBul(String(req.body?.kimlik || ''));
    if (o) { const [a, b] = cift(uid, o); db.prepare('delete from arkadas where a = ? and b = ?').run(a, b); }
    res.json({ ok: true, ...arkadasListesi(uid) });
  });

  /* ----------- sohbet (oyun dışı, arkadaşlar ve gruplar) ----------- */
  app.get('/api/sohbet', (req, res) => { const uid = kim(req, res); if (uid) res.json({ sohbetler: sohbetListesi(uid) }); });

  app.get('/api/sohbet/:id', (req, res) => {
    const uid = kim(req, res); if (!uid) return;
    const id = String(req.params.id);
    if (!uyeMi(id, uid)) return res.status(403).json({ error: 'Bu sohbete erişimin yok.' });
    const once = Number(req.query.once) || Number.MAX_SAFE_INTEGER;
    const satir = db.prepare(`select m.id, m.metin, m.zaman, h.kimlik, h.ad, h.renk from sohbet_mesaj m join hesap h on h.uid = m.uid
      where m.sohbet_id = ? and m.zaman < ? order by m.zaman desc, m.id desc limit 50`).all(id, once) as unknown as MesajSatir[];
    res.json({ mesajlar: satir.reverse().map(mesajGorunum) });
  });

  app.post('/api/sohbet/gonder', (req, res) => {
    const uid = kim(req, res); if (!uid) return;
    if (!hizSinir('sohbet:' + uid, 30, 60_000)) return res.status(429).json({ error: 'Çok hızlı yazıyorsun; biraz bekle.' });
    const metin = metinTemiz(req.body?.metin);
    if (!metin) return res.status(400).json({ error: 'Mesaj boş ya da çok uzun (en çok 1000 harf).' });
    let id = req.body?.id ? String(req.body.id) : '';
    if (id) {
      if (!uyeMi(id, uid)) return res.status(403).json({ error: 'Bu sohbete erişimin yok.' });
      const engel = kisiSohbetEngeli(id, uid);
      if (engel) return res.status(403).json({ error: engel });
    }
    else {
      const o = uidBul(String(req.body?.kime || ''));
      if (!o || o === uid) return res.status(404).json({ error: 'Oyuncu bulunamadı.' });
      if (!arkadasMi(uid, o) || engelliMi(uid, o)) return res.status(403).json({ error: 'Yalnız arkadaşlarınla sohbet edebilirsin.' });
      id = kisiSohbeti(uid, o);
    }
    const z = Date.now();
    const r = db.prepare('insert into sohbet_mesaj (sohbet_id, uid, metin, zaman) values (?, ?, ?, ?)').run(id, uid, metin, z);
    db.prepare('update sohbet set guncel = ? where id = ?').run(z, id);
    db.prepare('update sohbet_uye set okundu = ? where sohbet_id = ? and uid = ?').run(z, id, uid);
    const h = hesapAl(uid)!;
    res.json({ sohbetId: id, mesaj: mesajGorunum({ id: Number(r.lastInsertRowid), metin, zaman: z, kimlik: h.kimlik, ad: h.ad, renk: h.renk }) });
  });

  app.post('/api/sohbet/grup', (req, res) => {
    const uid = kim(req, res); if (!uid) return;
    if (!hizSinir('grup:' + uid, 20, 3_600_000)) return res.status(429).json({ error: 'Çok fazla grup kurdun; biraz bekle.' });
    const ad = String(req.body?.ad ?? '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!ad) return res.status(400).json({ error: 'Grup adı gerekli.' });
    const liste = Array.isArray(req.body?.uyeler) ? [...new Set(req.body.uyeler.map(String))].slice(0, 31) as string[] : [];
    if (!liste.length || liste.length > 30) return res.status(400).json({ error: 'Gruba 1–30 arkadaş ekle.' });
    const uidler: string[] = [];
    for (const k of liste) { const o = uidBul(k); if (!o || o === uid || !arkadasMi(uid, o)) return res.status(403).json({ error: 'Gruba yalnız arkadaşlarını ekleyebilirsin.' }); uidler.push(o); }
    const id = 'g' + crypto.randomBytes(9).toString('base64url'), z = Date.now();
    db.prepare(`insert into sohbet (id, tur, ad, renk, kurucu, olusturma, guncel) values (?, 'grup', ?, ?, ?, ?, ?)`).run(id, ad, RENKLER[crypto.randomInt(RENKLER.length)], uid, z, z);
    const uye = db.prepare('insert or ignore into sohbet_uye (sohbet_id, uid, okundu) values (?, ?, ?)');
    uye.run(id, uid, z); for (const o of uidler) uye.run(id, o, 0);
    res.json({ id });
  });

  app.post('/api/sohbet/okundu', (req, res) => {
    const uid = kim(req, res); if (!uid) return;
    const id = String(req.body?.id || '');
    if (!uyeMi(id, uid)) return res.status(403).json({ error: 'Bu sohbete erişimin yok.' });
    db.prepare('update sohbet_uye set okundu = ? where sohbet_id = ? and uid = ?').run(Date.now(), id, uid);
    res.json({ ok: true });
  });
}

/* ------------------------------------------------------------------ sohbet yardımcıları ------------------------------------------------------------------ */

interface MesajSatir { id: number; metin: string; zaman: number; kimlik: string; ad: string; renk: string }
const mesajGorunum = (m: MesajSatir) => ({ id: String(m.id), uid: m.kimlik, ad: m.ad, renk: m.renk, metin: m.metin, zaman: Number(m.zaman) });
const metinTemiz = (s: unknown) => { const t = String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim(); return t.length >= 1 && t.length <= 1000 ? t : ''; };
const uyeMi = (id: string, uid: string) => !!db.prepare('select 1 from sohbet_uye where sohbet_id = ? and uid = ?').get(id, uid);
/** Birebir sohbette karşı taraf hâlâ arkadaş mı, engel var mı? Her gönderimde denetlenir (engel/arkadaşlıktan çıkma sonrası yazılamaz). */
function kisiSohbetEngeli(id: string, uid: string): string | null {
  const s = db.prepare('select tur from sohbet where id = ?').get(id) as { tur: string } | undefined;
  if (!s || s.tur !== 'kisi') return null;
  const o = db.prepare('select uid from sohbet_uye where sohbet_id = ? and uid <> ?').get(id, uid) as { uid: string } | undefined;
  if (!o) return null;
  if (engelliMi(uid, o.uid)) return 'Bu oyuncuyla artık mesajlaşamazsın.';
  if (!arkadasMi(uid, o.uid)) return 'Yalnız arkadaşlarınla sohbet edebilirsin.';
  return null;
}

function kisiSohbeti(x: string, y: string): string {
  const [a, b] = cift(x, y), ikili = `${a}:${b}`;
  const var_ = db.prepare('select id from sohbet where ikili = ?').get(ikili) as unknown as { id: string } | undefined;
  if (var_) return var_.id;
  const id = 'k' + crypto.randomBytes(9).toString('base64url'), z = Date.now();
  db.prepare(`insert into sohbet (id, tur, ikili, olusturma, guncel) values (?, 'kisi', ?, ?, ?)`).run(id, ikili, z, z);
  const uye = db.prepare('insert or ignore into sohbet_uye (sohbet_id, uid, okundu) values (?, ?, 0)');
  uye.run(id, a); uye.run(id, b);
  return id;
}

function sohbetOkunmamis(uid: string): number {
  return (db.prepare(`select count(*) n from sohbet_mesaj m join sohbet_uye u on u.sohbet_id = m.sohbet_id
    where u.uid = ? and m.uid != ? and m.zaman > u.okundu`).get(uid, uid) as unknown as { n: number }).n;
}

function sohbetListesi(uid: string) {
  const satir = db.prepare(`select s.*, u.okundu from sohbet s join sohbet_uye u on u.sohbet_id = s.id where u.uid = ? order by s.guncel desc limit 200`).all(uid) as unknown as
    { id: string; tur: 'kisi' | 'grup'; ad: string | null; renk: string | null; okundu: number }[];
  const uyeler = db.prepare('select h.kimlik, h.ad, h.renk, h.uid from sohbet_uye u join hesap h on h.uid = u.uid where u.sohbet_id = ?');
  const son = db.prepare('select m.metin, m.zaman, h.kimlik from sohbet_mesaj m join hesap h on h.uid = m.uid where m.sohbet_id = ? order by m.zaman desc, m.id desc limit 1');
  const okunmamis = db.prepare('select count(*) n from sohbet_mesaj where sohbet_id = ? and uid != ? and zaman > ?');
  return satir.map((s) => {
    const u = uyeler.all(s.id) as unknown as { kimlik: string; ad: string; renk: string; uid: string }[];
    const o = s.tur === 'kisi' ? u.find((x) => x.uid !== uid) : undefined;
    const sm = son.get(s.id) as unknown as { metin: string; zaman: number; kimlik: string } | undefined;
    return {
      id: s.id, tur: s.tur, ad: o?.ad || s.ad || 'Sohbet', renk: o?.renk || s.renk || '#5cc8f2',
      uyeler: u.map((x) => ({ uid: x.kimlik, ad: x.ad, renk: x.renk })),
      son: sm ? { metin: sm.metin, zaman: Number(sm.zaman), uid: sm.kimlik } : null,
      okunmamis: (okunmamis.get(s.id, uid, s.okundu) as unknown as { n: number }).n,
    };
  });
}
