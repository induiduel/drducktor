/**
 * Yönetim paneli (SQLite) — edge/yonetimPg.ts ile aynı sözleşme.
 * Yönetici: genel kimliği YONETICI_KIMLIKLERI ya da doğrulanmış giriş e-postası YONETICI_EPOSTALARI (virgüllü, gizli/.env) içinde olan hesap.
 * Site bayrakları: site_bayrak tablosu KAPALI_BAYRAKLAR ortam değişkenini ezer.
 * Ayrıca sohbet/arkadaş yollarına koruma katmanı (engelli hesap, kapalı sohbet bayrağı, ebeveyn ayarı) — hesapYollari'ndan ÖNCE kurulmalı.
 */
import type express from 'express';
import { bildirimYaz, db, gorundu, hesapAl, istekUid, uidBul } from './hesap';
import { cocukAyar, gunAdi } from './ebeveyn';

db.exec(`
  create table if not exists hesap_engel (uid text primary key references hesap(uid) on delete cascade, zaman integer not null);
  create table if not exists site_bayrak (ad text primary key, acik integer not null, guncel integer not null);
  create table if not exists yonetim_kayit (id integer primary key autoincrement, kimlik text not null, eylem text not null, ayrinti text not null, zaman integer not null);
`);

export const BAYRAKLAR: { ad: string; aciklama: string }[] = [
  { ad: 'oyun_masa', aciklama: 'Çok oyunculu oyun masaları (kurma ve katılma).' },
  { ad: 'sohbet', aciklama: 'Arkadaş sohbeti ve gruplar; kapalıyken mesaj gönderilemez.' },
  { ad: 'bulmaca', aciklama: 'Bulmaca ve kelime oyunları bölümü.' },
  { ad: 'minik', aciklama: 'Minikler (küçük çocuk) bölümü.' },
  { ad: 'kayit', aciklama: 'Yeni hesap açılması.' },
  { ad: 'bakim', aciklama: 'Site normal çalışıyor; kapatılırsa site bakım moduna geçer.' },
];
const GUN_MS = 86_400_000;
const liste = (s: string | undefined) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
/** Yönetici: kimliği YONETICI_KIMLIKLERI'nde ya da DOĞRULANMIŞ giriş e-postası (giris_eposta) YONETICI_EPOSTALARI'nda olan hesap.
 *  Profildeki serbest eposta alanı sayılmaz (doğrulanmamıştır). */
export const yoneticiMi = (kimlik: string) => {
  if (liste(process.env.YONETICI_KIMLIKLERI).includes(kimlik)) return true;
  const epostalar = liste(process.env.YONETICI_EPOSTALARI).map((e) => e.toLowerCase());
  if (!epostalar.length) return false;
  const r = db.prepare('select giris_eposta from hesap where kimlik = ?').get(kimlik) as { giris_eposta?: string | null } | undefined;
  return !!r?.giris_eposta && epostalar.includes(r.giris_eposta.toLowerCase());
};
export const engelliMi = (uid: string) => !!db.prepare('select 1 from hesap_engel where uid = ?').get(uid);

export function bayrakDurum() {
  const envKapali = liste(process.env.KAPALI_BAYRAKLAR);
  const vt = new Map((db.prepare('select ad, acik from site_bayrak').all() as { ad: string; acik: number }[]).map((r) => [r.ad, !!r.acik]));
  return BAYRAKLAR.map((b) => ({ ...b, acik: vt.has(b.ad) ? vt.get(b.ad)! : !envKapali.includes(b.ad) }));
}
export const bayrakAcik = (ad: string) => bayrakDurum().find((b) => b.ad === ad)?.acik ?? true;
/** İstanbul gününün başlangıcı (ms); Türkiye 2016'dan beri sabit UTC+3 */
const gunBasi = (gun: string) => Date.parse(`${gun}T00:00:00+03:00`);
const say = (sorgu: string, ...p: (string | number)[]) => (db.prepare(sorgu).get(...p) as { n: number }).n;

export function yonetimYollari(app: express.Express) {
  const sinir = new Map<string, { n: number; z: number }>();
  const hizSinir = (anahtar: string, n: number, ms: number) => {
    const z = Date.now(), s = sinir.get(anahtar);
    if (!s || z - s.z > ms) { sinir.set(anahtar, { n: 1, z }); if (sinir.size > 20000) sinir.clear(); return true; }
    return ++s.n <= n;
  };

  /* ----------- koruma katmanı (hesapYollari'ndaki yollardan önce çalışır) ----------- */
  const koru = (sohbetMi: boolean) => (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const uid = istekUid(req);
    if (!uid) return next();
    if (engelliMi(uid)) return res.status(403).json({ error: 'Hesabın kısıtlandı.' });
    if (sohbetMi && req.path === '/api/sohbet/gonder' && !bayrakAcik('sohbet')) return res.status(503).json({ error: 'Sohbet şu an kapalı.' });
    if (sohbetMi && cocukAyar(uid)?.sohbet === false) return res.status(403).json({ error: 'Ebeveyn ayarı: sohbet kapalı.' });
    next();
  };
  app.post('/api/sohbet/gonder', koru(true));
  app.post('/api/sohbet/grup', koru(true));
  app.post('/api/arkadas/ekle', koru(false));

  app.get('/api/bayraklar', (_req, res) => { res.json({ kapali: bayrakDurum().filter((b) => !b.acik).map((b) => b.ad) }); });

  app.get('/api/yonetim/ben', (req, res) => {
    const uid = istekUid(req);
    if (!uid) return res.status(401).json({ error: 'Oturum yok.' });
    res.json({ yonetici: yoneticiMi(hesapAl(uid)!.kimlik) });
  });

  /* ----------- yalnız yönetici ----------- */
  app.use('/api/yonetim', (req, res, next) => {
    const uid = istekUid(req);
    if (!uid) return res.status(401).json({ error: 'Oturum yok.' });
    const h = hesapAl(uid)!;
    if (!yoneticiMi(h.kimlik)) return res.status(403).json({ error: 'Bu alan yalnız yöneticilere açık.' });
    gorundu(uid);
    res.locals.yonetici = { uid, kimlik: h.kimlik };
    next();
  });
  const kaydet = (res: express.Response, eylem: string, ayrinti: string) =>
    db.prepare('insert into yonetim_kayit (kimlik, eylem, ayrinti, zaman) values (?, ?, ?, ?)').run(res.locals.yonetici.kimlik, eylem, ayrinti.slice(0, 500), Date.now());

  app.get('/api/yonetim/ozet', (_req, res) => {
    const z = Date.now(), bugun = gunAdi(z), bas = gunBasi(bugun);
    const son7 = Array.from({ length: 7 }, (_, i) => {
      const gun = gunAdi(z - (6 - i) * GUN_MS), a = gunBasi(gun), b = a + GUN_MS;
      return { gun, kayit: say('select count(*) n from hesap where olusturma >= ? and olusturma < ?', a, b), mesaj: say('select count(*) n from sohbet_mesaj where zaman >= ? and zaman < ?', a, b) };
    });
    res.json({
      kullanici: say('select count(*) n from hesap'),
      cevrimici: say('select count(*) n from hesap where son_gorulme >= ?', z - 5 * 60_000),
      yeniBugun: say('select count(*) n from hesap where olusturma >= ?', bas),
      aktifMasa: say(`select count(*) n from masa_oda where asama <> 'bitti'`),
      mesajBugun: say('select count(*) n from sohbet_mesaj where zaman >= ?', bas),
      son7,
    });
  });

  app.get('/api/yonetim/kullanicilar', (req, res) => {
    const ara = String(req.query.ara ?? '').trim().slice(0, 40);
    const sayfa = Math.max(0, Math.floor(Number(req.query.sayfa)) || 0);
    const kos = ara ? `where h.ad like ? escape '\\' or h.kimlik = ?` : '';
    const p = ara ? [`%${ara.replace(/[\\%_]/g, (c) => '\\' + c)}%`, ara] : [];
    const toplam = say(`select count(*) n from hesap h ${kos}`, ...p);
    const ogeler = (db.prepare(`select h.kimlik, h.ad, h.renk, h.olusturma, h.son_gorulme, e.uid is not null engelli from hesap h left join hesap_engel e on e.uid = h.uid
      ${kos} order by h.son_gorulme desc limit 20 offset ?`).all(...p, sayfa * 20) as { kimlik: string; ad: string; renk: string; olusturma: number; son_gorulme: number; engelli: number }[])
      .map((h) => ({ kimlik: h.kimlik, ad: h.ad, renk: h.renk, olusturma: h.olusturma, sonGorulme: h.son_gorulme, engelli: !!h.engelli }));
    res.json({ ogeler, toplam });
  });

  app.post('/api/yonetim/engelle', (req, res) => {
    const kimlik = String(req.body?.kimlik || ''), engelli = req.body?.engelli;
    if (typeof engelli !== 'boolean') return res.status(400).json({ error: 'engelli alanı true/false olmalı.' });
    const uid = uidBul(kimlik);
    if (!uid) return res.status(404).json({ error: 'Oyuncu bulunamadı.' });
    if (uid === res.locals.yonetici.uid) return res.status(400).json({ error: 'Kendini kısıtlayamazsın.' });
    if (engelli) db.prepare('insert or ignore into hesap_engel (uid, zaman) values (?, ?)').run(uid, Date.now());
    else db.prepare('delete from hesap_engel where uid = ?').run(uid);
    kaydet(res, engelli ? 'engelle' : 'engel_kaldir', kimlik);
    res.json({ ok: true });
  });

  app.get('/api/yonetim/masalar', (_req, res) => {
    const satir = db.prepare(`select kod, veri, asama, guncel from masa_oda where asama <> 'bitti' order by guncel desc limit 50`).all() as { kod: string; veri: string; asama: string; guncel: number }[];
    res.json({
      ogeler: satir.map((s) => {
        let v: { tur?: string; oyuncular?: { ad?: string }[] } = {};
        try { v = JSON.parse(s.veri); } catch { /* bozuk kayıt */ }
        return { kod: s.kod, tur: v.tur || '', asama: s.asama, oyuncular: (v.oyuncular || []).map((o) => String(o.ad || '')), guncel: s.guncel };
      }),
    });
  });

  app.get('/api/yonetim/bayraklar', (_req, res) => { res.json({ bayraklar: bayrakDurum() }); });

  app.post('/api/yonetim/bayrak', (req, res) => {
    const ad = String(req.body?.ad || ''), acik = req.body?.acik;
    if (!BAYRAKLAR.some((b) => b.ad === ad)) return res.status(400).json({ error: 'Bilinmeyen bayrak.' });
    if (typeof acik !== 'boolean') return res.status(400).json({ error: 'acik alanı true/false olmalı.' });
    db.prepare('insert into site_bayrak (ad, acik, guncel) values (?, ?, ?) on conflict (ad) do update set acik = excluded.acik, guncel = excluded.guncel').run(ad, acik ? 1 : 0, Date.now());
    kaydet(res, 'bayrak', `${ad}=${acik ? 'açık' : 'kapalı'}`);
    res.json({ ok: true });
  });

  app.post('/api/yonetim/duyuru', (req, res) => {
    const baslik = String(req.body?.baslik ?? '').replace(/[\u0000-\u001f<>]/g, '').trim();
    const mesaj = String(req.body?.mesaj ?? '').replace(/[\u0000-\u0009\u000b-\u001f<>]/g, '').trim();
    if (baslik.length < 1 || baslik.length > 60) return res.status(400).json({ error: 'Başlık 1–60 harf olmalı.' });
    if (mesaj.length < 1 || mesaj.length > 300) return res.status(400).json({ error: 'Mesaj 1–300 harf olmalı.' });
    if (!hizSinir('duyuru:' + res.locals.yonetici.uid, 5, 3_600_000)) return res.status(429).json({ error: 'Saatte en çok 5 duyuru gönderilebilir.' });
    const uidler = (db.prepare('select uid from hesap where son_gorulme >= ? order by son_gorulme desc limit 5000').all(Date.now() - 30 * GUN_MS) as { uid: string }[]).map((r) => r.uid);
    db.exec('begin');
    try { for (const u of uidler) bildirimYaz(u, { type: 'duyuru', title: baslik, message: mesaj }); db.exec('commit'); }
    catch (e) { db.exec('rollback'); throw e; }
    kaydet(res, 'duyuru', `${baslik} (${uidler.length} kişi)`);
    res.json({ gonderilen: uidler.length });
  });

  app.get('/api/yonetim/kayit', (_req, res) => {
    res.json({ ogeler: db.prepare('select id, kimlik, eylem, ayrinti, zaman from yonetim_kayit order by id desc limit 50').all() });
  });
}
