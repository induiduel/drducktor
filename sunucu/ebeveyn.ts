/**
 * Ebeveyn denetimi (SQLite) — edge/ebeveynPg.ts ile aynı sözleşme.
 * Çocuk 10 dakikalık 8 karakterli kod üretir (src/services/hesap/ebeveynKod.ts), ebeveyn bu kodla bağlanır. Ayar çocuk başınadır (bağlı ebeveynlerin hepsi düzenler).
 * Süre: istemci görünürken 60 sn'de bir nabız atar; kullanıcı başına 55 sn'de en çok 1 dakika eklenir (gün: İstanbul saati, 14 gün tutulur).
 */
import crypto from 'crypto';
import type express from 'express';
import { bildirimYaz, db, gorundu, hesapAl, istekUid, uidBul } from './hesap';
import { YENI_HESAP_MS, DENEME_GENEL, DENEME_KISI, DENEME_PENCERE_MS, KOD_UZUNLUK, kodTemiz, kodUret } from '../src/services/hesap/ebeveynKod';

db.exec(`
  create table if not exists ebeveyn_bag (
    ebeveyn text not null references hesap(uid) on delete cascade, cocuk text not null references hesap(uid) on delete cascade,
    zaman integer not null, primary key (ebeveyn, cocuk)
  );
  create index if not exists ebeveyn_bag_cocuk on ebeveyn_bag(cocuk);
  create table if not exists ebeveyn_ayar (cocuk text primary key references hesap(uid) on delete cascade, ayar text not null, guncel integer not null);
  create table if not exists ebeveyn_kod (cocuk text primary key references hesap(uid) on delete cascade, kod text not null unique, bitis integer not null);
  create table if not exists ebeveyn_deneme (uid text not null, zaman integer not null);
  create index if not exists ebeveyn_deneme_zaman on ebeveyn_deneme(zaman);
  create index if not exists ebeveyn_deneme_uid on ebeveyn_deneme(uid, zaman);
  create table if not exists oyun_sure (
    uid text not null references hesap(uid) on delete cascade, gun text not null, dk integer not null default 0, son integer not null default 0,
    primary key (uid, gun)
  );
`);

export interface EbeveynAyar { gunlukDk: number; sohbet: boolean; yabanciMasa: boolean; kartOyunlari: boolean; geceKilidi: boolean }
export const AYAR_VARSAYILAN: EbeveynAyar = { gunlukDk: 0, sohbet: true, yabanciMasa: true, kartOyunlari: true, geceKilidi: false };
const DK_SECENEK = [0, 30, 60, 90, 120];
const KOD_MS = 10 * 60_000, NABIZ_MS = 55_000, GUN_MS = 86_400_000;
const EBEVEYN_MAKS = 2, COCUK_MAKS = 10;

const gunFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' });
export const gunAdi = (z = Date.now()) => gunFmt.format(new Date(z));

/** Kısmi ayarı doğrular; geçersiz alan varsa null */
export function ayarDogrula(p: unknown): Partial<EbeveynAyar> | null {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return null;
  const o = p as Record<string, unknown>, s: Partial<EbeveynAyar> = {};
  for (const [k, v] of Object.entries(o)) {
    if (k === 'gunlukDk') { if (typeof v !== 'number' || !DK_SECENEK.includes(v)) return null; s.gunlukDk = v; }
    else if (k === 'sohbet' || k === 'yabanciMasa' || k === 'kartOyunlari' || k === 'geceKilidi') { if (typeof v !== 'boolean') return null; s[k] = v; }
    else return null;
  }
  return s;
}
const ayarOku = (s: string | undefined): EbeveynAyar => { try { return { ...AYAR_VARSAYILAN, ...(s ? JSON.parse(s) : {}) }; } catch { return { ...AYAR_VARSAYILAN }; } };

/** Çocuğun ayarı; bağlı ebeveyni yoksa null */
export function cocukAyar(uid: string): EbeveynAyar | null {
  if (!db.prepare('select 1 from ebeveyn_bag where cocuk = ?').get(uid)) return null;
  return ayarOku((db.prepare('select ayar from ebeveyn_ayar where cocuk = ?').get(uid) as { ayar: string } | undefined)?.ayar);
}
const bugunDk = (uid: string) => (db.prepare('select dk from oyun_sure where uid = ? and gun = ?').get(uid, gunAdi()) as { dk: number } | undefined)?.dk || 0;
function hafta(uid: string): number[] {
  const z = Date.now(), gunler = Array.from({ length: 7 }, (_, i) => gunAdi(z - (6 - i) * GUN_MS));
  const satir = db.prepare('select gun, dk from oyun_sure where uid = ? and gun >= ?').all(uid, gunler[0]) as { gun: string; dk: number }[];
  return gunler.map((g) => satir.find((s) => s.gun === g)?.dk || 0);
}
const bagliMi = (ebeveyn: string, cocuk: string) => !!db.prepare('select 1 from ebeveyn_bag where ebeveyn = ? and cocuk = ?').get(ebeveyn, cocuk);

export function ebeveynYollari(app: express.Express) {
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

  app.get('/api/ebeveyn', (req, res) => {
    const uid = kim(req, res); if (!uid) return;
    const cocuklar = (db.prepare(`select h.uid, h.kimlik, h.ad, h.renk from ebeveyn_bag b join hesap h on h.uid = b.cocuk where b.ebeveyn = ? order by b.zaman`).all(uid) as { uid: string; kimlik: string; ad: string; renk: string }[])
      .map((c) => ({ kimlik: c.kimlik, ad: c.ad, renk: c.renk, bugunDk: bugunDk(c.uid), hafta: hafta(c.uid), ayar: cocukAyar(c.uid) ?? { ...AYAR_VARSAYILAN } }));
    const ebeveynler = db.prepare(`select h.kimlik, h.ad, h.renk from ebeveyn_bag b join hesap h on h.uid = b.ebeveyn where b.cocuk = ? order by b.zaman`).all(uid);
    res.json({ cocuklar, ebeveynler, benimAyarim: cocukAyar(uid), bugunDk: bugunDk(uid) });
  });

  app.post('/api/ebeveyn/kod', (req, res) => {
    const uid = kim(req, res); if (!uid) return;
    if (!hizSinir('ebkod:' + uid, 10, 600_000)) return res.status(429).json({ error: 'Çok fazla kod ürettin; biraz bekle.' });
    const z = Date.now();
    db.prepare('delete from ebeveyn_kod where bitis < ?').run(z);
    const bitis = z + KOD_MS;
    for (let i = 0; i < 20; i++) {
      const kod = kodUret((n) => crypto.randomBytes(n));
      try {
        db.prepare('insert into ebeveyn_kod (cocuk, kod, bitis) values (?, ?, ?) on conflict (cocuk) do update set kod = excluded.kod, bitis = excluded.bitis').run(uid, kod, bitis);
        return res.json({ kod, bitis });
      } catch { /* kod çakıştı; yeniden dene */ }
    }
    res.status(500).json({ error: 'Kod üretilemedi; yeniden dene.' });
  });

  app.post('/api/ebeveyn/bagla', (req, res) => {
    const uid = kim(req, res); if (!uid) return;
    const kod = kodTemiz(req.body?.kod);
    if (kod.length !== KOD_UZUNLUK) return res.status(400).json({ error: `Kod ${KOD_UZUNLUK} karakter olmalı.` });
    // Deneme önce yazılır, sonra sayılır (yarış yok); doğru kodda silinir. Sınır kullanıcı başınadır:
    // site geneli sayı yalnız uyarı verir, kimseyi kilitlemez. Asıl koruma kodun uzunluğu (31^8).
    const z = Date.now(), pencere = z - DENEME_PENCERE_MS;
    db.prepare('delete from ebeveyn_deneme where zaman < ?').run(pencere);
    const d = db.prepare('insert into ebeveyn_deneme (uid, zaman) values (?, ?)').run(uid, z);
    if ((db.prepare('select count(*) n from ebeveyn_deneme where uid = ? and zaman >= ?').get(uid, pencere) as { n: number }).n > DENEME_KISI)
      return res.status(429).json({ error: 'Çok fazla deneme; 10 dakika sonra yeniden dene.' });
    const genel = (db.prepare('select count(*) n from ebeveyn_deneme where zaman >= ?').get(pencere) as { n: number }).n;
    if (genel >= DENEME_GENEL) {
      // site geneli yoğun tahmin: yeni (24 saatten genç) hesaplar durur, eski hesaplar etkilenmez
      if (genel === DENEME_GENEL) console.warn(`[ebeveyn] son 10 dakikada ${genel} bağlama denemesi: olası kod tahmini.`);
      if (z - (hesapAl(uid)?.olusturma ?? 0) < YENI_HESAP_MS) return res.status(429).json({ error: 'Şu an çok fazla deneme var; biraz sonra yeniden dene.' });
    }
    const s = db.prepare('select cocuk from ebeveyn_kod where kod = ? and bitis > ?').get(kod, z) as { cocuk: string } | undefined;
    if (!s) return res.status(404).json({ error: 'Kod geçersiz ya da süresi dolmuş.' });
    if (s.cocuk === uid) return res.status(400).json({ error: 'Kendine ebeveyn olamazsın.' });
    if (bagliMi(uid, s.cocuk)) return res.status(409).json({ error: 'Bu hesap zaten bağlı.' });
    if ((db.prepare('select count(*) n from ebeveyn_bag where cocuk = ?').get(s.cocuk) as { n: number }).n >= EBEVEYN_MAKS) return res.status(409).json({ error: 'Bu hesaba en çok 2 ebeveyn bağlanabilir.' });
    if ((db.prepare('select count(*) n from ebeveyn_bag where ebeveyn = ?').get(uid) as { n: number }).n >= COCUK_MAKS) return res.status(409).json({ error: 'En çok 10 çocuk hesabı bağlayabilirsin.' });
    db.prepare('insert into ebeveyn_bag (ebeveyn, cocuk, zaman) values (?, ?, ?)').run(uid, s.cocuk, Date.now());
    db.prepare('delete from ebeveyn_deneme where rowid = ?').run(d.lastInsertRowid); // bağ kuruldu: deneme sayılmaz
    db.prepare('delete from ebeveyn_kod where cocuk = ?').run(s.cocuk);
    const ben = hesapAl(uid)!, c = hesapAl(s.cocuk)!;
    bildirimYaz(s.cocuk, { type: 'ebeveyn', title: 'Ebeveyn bağlandı', message: `${ben.ad} artık hesabının ebeveyni.`, deepLinkUrl: '/ayarlar', dedupeKey: `ebeveyn:${ben.kimlik}` });
    res.json({ cocuk: { kimlik: c.kimlik, ad: c.ad, renk: c.renk, bugunDk: bugunDk(c.uid), hafta: hafta(c.uid), ayar: cocukAyar(c.uid) } });
  });

  app.post('/api/ebeveyn/ayar', (req, res) => {
    const uid = kim(req, res); if (!uid) return;
    const c = uidBul(String(req.body?.kimlik || ''));
    if (!c || !bagliMi(uid, c)) return res.status(403).json({ error: 'Bu hesabın ebeveyni değilsin.' });
    const p = ayarDogrula(req.body?.ayar);
    if (!p) return res.status(400).json({ error: 'Ayar geçersiz.' });
    const ayar = { ...(cocukAyar(c) ?? AYAR_VARSAYILAN), ...p };
    db.prepare('insert into ebeveyn_ayar (cocuk, ayar, guncel) values (?, ?, ?) on conflict (cocuk) do update set ayar = excluded.ayar, guncel = excluded.guncel').run(c, JSON.stringify(ayar), Date.now());
    res.json({ ayar });
  });

  app.post('/api/ebeveyn/coz', (req, res) => {
    const uid = kim(req, res); if (!uid) return;
    const o = uidBul(String(req.body?.kimlik || ''));
    if (!o) return res.status(404).json({ error: 'Oyuncu bulunamadı.' });
    const r = db.prepare('delete from ebeveyn_bag where (ebeveyn = ? and cocuk = ?) or (ebeveyn = ? and cocuk = ?)').run(uid, o, o, uid);
    if (!r.changes) return res.status(404).json({ error: 'Böyle bir bağ yok.' });
    res.json({ ok: true });
  });

  app.post('/api/ebeveyn/sure', (req, res) => {
    const uid = kim(req, res); if (!uid) return;
    const z = Date.now(), gun = gunAdi(z);
    db.prepare(`insert into oyun_sure (uid, gun, dk, son) values (?, ?, 1, ?)
      on conflict (uid, gun) do update set dk = dk + 1, son = excluded.son where oyun_sure.son <= ?`).run(uid, gun, z, z - NABIZ_MS);
    if (Math.random() < 0.02) db.prepare('delete from oyun_sure where gun < ?').run(gunAdi(z - 14 * GUN_MS));
    res.json({ bugunDk: bugunDk(uid), ayar: cocukAyar(uid) });
  });
}
