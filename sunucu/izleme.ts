/**
 * Site izleme (SQLite sunucusu): istek performansı, sistem ölçümleri, ziyaretçi etkinliği.
 * - izlemeAra: her isteğin süresini/durumunu dakikalık kovalara ve yol başına toplar (bellekte, son 60 dk).
 * - /api/izle: istemci işaretçisi (sayfa görüntüleme, sayfa hızı ölçümleri, nabız). Kimliksiz ziyaretçi rastgele `oturum` ile sayılır.
 * - etkinlik tablosu: kalıcı olay günlüğü (14 gün tutulur). Yönetim uçları: /api/yonetim/canli, /performans, /etkinlik.
 * Kişisel veri: IP yazılmaz; tarayıcı yalnız kaba sınıf olarak (masaüstü/telefon/tablet) tutulur.
 */
import type express from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { monitorEventLoopDelay } from 'perf_hooks';
import { adAl, db, hesapAl, istekUid } from './hesap';

db.exec(`
  create table if not exists etkinlik (id integer primary key autoincrement, zaman integer not null, uid text, oturum text, tur text not null, yol text not null default '', ayrinti text not null default '');
  create index if not exists etkinlik_zaman on etkinlik (zaman);
  create index if not exists etkinlik_uid on etkinlik (uid, zaman);
`);

const DK = 60_000, GUN = 86_400_000;
const yolTemiz = (y: unknown) => String(y ?? '').split('?')[0].replace(/[^\w\-/.ğüşıöçĞÜŞİÖÇ]/g, '').slice(0, 120) || '/';
/** /api/masa/ABC123 → /api/masa/:id — yol başına istatistik sayısı patlamasın */
const yolKalip = (y: string) => y.split('/').map((p) => (/\d/.test(p) && p.length >= 4) || p.length > 24 ? ':id' : p).join('/');
const cihaz = (ua: string) => (/iPad|Tablet/i.test(ua) ? 'tablet' : /Mobi|Android|iPhone/i.test(ua) ? 'telefon' : 'masaüstü');

/* ---------------- istek ölçümü ---------------- */
interface Kova { dk: number; n: number; hata: number; istemciHata: number; topMs: number; sureler: number[]; sayfa: number; perfN: number; lcp: number; ttfb: number }
const kovalar: Kova[] = [];
const kova = (z = Date.now()) => {
  const dk = Math.floor(z / DK);
  let k = kovalar[kovalar.length - 1];
  if (!k || k.dk !== dk) { k = { dk, n: 0, hata: 0, istemciHata: 0, topMs: 0, sureler: [], sayfa: 0, perfN: 0, lcp: 0, ttfb: 0 }; kovalar.push(k); while (kovalar.length > 60) kovalar.shift(); }
  return k;
};
interface YolSay { n: number; hata: number; topMs: number; maxMs: number; sureler: number[]; son: number }
const yollar = new Map<string, YolSay>();
const yuzdelik = (d: number[], p: number) => { if (!d.length) return 0; const s = [...d].sort((a, b) => a - b); return Math.round(s[Math.min(s.length - 1, Math.floor(s.length * p))]); };
const sonHatalar: { zaman: number; yol: string; durum: number; ms: number }[] = [];

const gecikme = monitorEventLoopDelay({ resolution: 20 });
gecikme.enable();
let cpuOnce = process.cpuUsage(), cpuZaman = Date.now(), cpuYuzde = 0;
setInterval(() => {
  const c = process.cpuUsage(cpuOnce), z = Date.now();
  cpuYuzde = Math.round(((c.user + c.system) / 1000 / Math.max(1, z - cpuZaman)) * 1000) / 10;
  cpuOnce = process.cpuUsage(); cpuZaman = z;
}, 5000).unref();

export function izlemeAra(req: express.Request, res: express.Response, next: express.NextFunction) {
  if (!req.path.startsWith('/api/') || req.path === '/api/izle' || req.path === '/api/yonetim/canli') return next();
  const bas = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - bas) / 1e6;
    const k = kova();
    k.n++; k.topMs += ms; if (k.sureler.length < 3000) k.sureler.push(ms);
    if (res.statusCode >= 500) k.hata++; else if (res.statusCode >= 400) k.istemciHata++;
    const ad = `${req.method} ${yolKalip(req.path)}`;
    let y = yollar.get(ad);
    if (!y) { if (yollar.size > 400) yollar.clear(); y = { n: 0, hata: 0, topMs: 0, maxMs: 0, sureler: [], son: 0 }; yollar.set(ad, y); }
    y.n++; y.topMs += ms; y.maxMs = Math.max(y.maxMs, ms); y.son = Date.now(); if (res.statusCode >= 500) y.hata++;
    y.sureler.push(ms); if (y.sureler.length > 500) y.sureler.shift();
    if (res.statusCode >= 500) { sonHatalar.unshift({ zaman: Date.now(), yol: ad, durum: res.statusCode, ms: Math.round(ms) }); sonHatalar.length = Math.min(sonHatalar.length, 30); }
    // Giriş yapmış kullanıcının değiştirici istekleri etkinlik akışına düşer
    if (req.method !== 'GET' && !req.path.startsWith('/api/yonetim/') && res.statusCode < 400) {
      const uid = istekUid(req);
      if (uid) etkinlikYaz('islem', { uid, yol: req.path });
    }
  });
  next();
}

/* ---------------- etkinlik akışı ---------------- */
interface Olay { id: number; zaman: number; uid: string | null; ad: string; tur: string; yol: string; ayrinti: string }
const sonOlaylar: Olay[] = [];
const ekle = db.prepare('insert into etkinlik (zaman, uid, oturum, tur, yol, ayrinti) values (?, ?, ?, ?, ?, ?)');
export function etkinlikYaz(tur: string, o: { uid?: string | null; oturum?: string; yol?: string; ayrinti?: string }) {
  const z = Date.now(), yol = yolTemiz(o.yol), ayrinti = String(o.ayrinti ?? '').slice(0, 200);
  const r = ekle.run(z, o.uid ?? null, o.oturum ?? null, tur, yol, ayrinti);
  sonOlaylar.push({ id: Number(r.lastInsertRowid), zaman: z, uid: o.uid ?? null, ad: o.uid ? adAl(o.uid) : '', tur, yol, ayrinti });
  if (sonOlaylar.length > 300) sonOlaylar.shift();
}
setInterval(() => { try { db.prepare('delete from etkinlik where zaman < ?').run(Date.now() - 14 * GUN); } catch { /* sonraki tur */ } }, 3_600_000).unref();

/** Şu an sitede olanlar: oturum → son sayfa ve nabız */
interface Ziyaret { oturum: string; uid: string | null; yol: string; cihaz: string; ilk: number; son: number; sayfa: number }
const ziyaretler = new Map<string, Ziyaret>();
const AKTIF_MS = 2 * DK;
setInterval(() => { const z = Date.now(); for (const [k, v] of ziyaretler) if (z - v.son > 30 * DK) ziyaretler.delete(k); }, DK).unref();

/* ---------------- sistem ---------------- */
/** Hız sınırına takılıp atılan işaretçi sayısı (sunucu açıldığından beri); panelde görünür */
const atilan = { n: 0 };
let wsSay: () => { baglanti: number; oda: number } = () => ({ baglanti: 0, oda: 0 });
export const izlemeKur = (o: { wsSay: typeof wsSay }) => { wsSay = o.wsSay; };
const vtBoyut = () => { try { const d = path.join(process.cwd(), 'data'); return fs.readdirSync(d).filter((f) => f.startsWith('oyun.db')).reduce((t, f) => t + fs.statSync(path.join(d, f)).size, 0); } catch { return 0; } };
function sistem() {
  const m = process.memoryUsage(), ws = wsSay();
  return {
    calisma: Math.round(process.uptime()), node: process.version, cpu: cpuYuzde, yuk: os.loadavg().map((x) => Math.round(x * 100) / 100), cekirdek: os.cpus().length,
    bellek: { rss: m.rss, yigin: m.heapUsed, yiginTop: m.heapTotal, sistemBos: os.freemem(), sistemTop: os.totalmem() },
    dongu: { ort: Math.round(gecikme.mean / 1e4) / 100, p99: Math.round(gecikme.percentile(99) / 1e4) / 100, max: Math.round(gecikme.max / 1e4) / 100 },
    vt: vtBoyut(), ws: ws.baglanti, oda: ws.oda, atilan: atilan.n,
  };
}
setInterval(() => gecikme.reset(), 60_000).unref();

const dakikaSeri = () => {
  const simdi = Math.floor(Date.now() / DK), m = new Map(kovalar.map((k) => [k.dk, k]));
  return Array.from({ length: 60 }, (_, i) => {
    const dk = simdi - 59 + i, k = m.get(dk);
    return { dk: dk * DK, n: k?.n ?? 0, hata: k?.hata ?? 0, istemciHata: k?.istemciHata ?? 0, ort: k?.n ? Math.round(k.topMs / k.n) : 0, p95: k ? yuzdelik(k.sureler, 0.95) : 0, sayfa: k?.sayfa ?? 0, lcp: k?.perfN ? Math.round(k.lcp / k.perfN) : 0, ttfb: k?.perfN ? Math.round(k.ttfb / k.perfN) : 0 };
  });
};

export function izlemeYollari(app: express.Express) {
  const sinir = new Map<string, { n: number; z: number }>();
  const genel = { dk: 0, n: 0 };
  /** IPv6 adresleri /64 öbeğine göre gruplanır: tek kişi öbeğindeki sayısız adresle sınırı aşamaz */
  const ipOnek = (ip: string) => (ip.includes(':') && !ip.startsWith('::ffff:') ? ip.split(':').slice(0, 4).join(':') : ip.replace(/^::ffff:/, ''));
  /* ---------- Ateş ve Su FPS raporu (?perf açıkken istemci 15 sn'de bir yollar) ---------- */
  // Yalnız ölçüm sayıları ve oyunun konsol satırları; IP yazılmaz. data/atessu-fps.jsonl, 8 MB'ı aşınca yarısı atılır.
  const fpsSinir = new Map<string, { n: number; z: number }>();
  app.post('/api/atessu-fps', (req, res) => {
    const z = Date.now(), ip = ipOnek(String(req.ip || '')), s = fpsSinir.get(ip);
    if (!s || z - s.z > DK) { if (fpsSinir.size > 5000) fpsSinir.clear(); fpsSinir.set(ip, { n: 1, z }); } else if (++s.n > 12) return res.status(429).end();
    const b = req.body;
    if (!b || typeof b !== 'object' || !Array.isArray(b.kumeler)) return res.status(400).end();
    try {
      const dosya = path.join(process.cwd(), 'data', 'atessu-fps.jsonl');
      try { if (fs.statSync(dosya).size > 8e6) { const satir = fs.readFileSync(dosya, 'utf8').split('\n'); fs.writeFileSync(dosya, satir.slice(Math.floor(satir.length / 2)).join('\n')); } } catch { /* ilk kayıt */ }
      fs.appendFileSync(dosya, JSON.stringify({ zaman: new Date(z).toISOString(), cihaz: cihaz(String(req.headers['user-agent'] || '')), ...b }).slice(0, 60000) + '\n');
    } catch { /* disk */ }
    res.status(204).end();
  });
  /* ---------- herkese açık işaretçi ---------- */
  app.post('/api/izle', (req, res) => {
    const b = req.body || {};
    const oturum = String(b.oturum || '').replace(/[^\w-]/g, '').slice(0, 40);
    if (!oturum) return res.status(204).end();
    // Sınır sunucunun bildiği IP'ye bağlı (yalnız bellekte, kaydedilmez); istemcinin seçtiği oturum sınırı aşamaz
    const z = Date.now(), ip = ipOnek(String(req.ip || '')), s = sinir.get(ip);
    if (!s || z - s.z > DK) { sinir.delete(ip); sinir.set(ip, { n: 1, z }); } else if (++s.n > 120) { atilan.n++; return res.status(429).end(); }
    if (sinir.size > 50000) for (const [k, v] of sinir) { if (z - v.z <= DK && sinir.size <= 40000) break; sinir.delete(k); }
    // Genel tavan: dakikada en çok 1200 işaretçi kalıcı yazıma ulaşır
    if (genel.dk !== Math.floor(z / DK)) { genel.dk = Math.floor(z / DK); genel.n = 0; }
    if (++genel.n > 1200) { atilan.n++; return res.status(429).end(); }
    const uid = istekUid(req), yol = yolTemiz(b.yol), tur = String(b.tur || '');
    let v = ziyaretler.get(oturum);
    if (!v) { if (ziyaretler.size > 20000) return res.status(204).end(); v = { oturum, uid, yol, cihaz: cihaz(String(req.headers['user-agent'] || '')), ilk: z, son: z, sayfa: 0 }; ziyaretler.set(oturum, v); if (tur !== 'sayfa') etkinlikYaz('giris', { uid, oturum, yol }); }
    v.son = z; v.uid = uid || v.uid;
    if (tur === 'sayfa') {
      const ilk = v.sayfa === 0; v.sayfa++; v.yol = yol; kova().sayfa++;
      etkinlikYaz(ilk ? 'giris' : 'sayfa', { uid, oturum, yol, ayrinti: ilk ? v.cihaz : '' });
    } else if (tur === 'perf') {
      const sayi = (x: unknown, ust: number) => { const n = Number(x); return Number.isFinite(n) && n >= 0 && n < ust ? n : null; };
      const lcp = sayi(b.lcp, 120_000), ttfb = sayi(b.ttfb, 120_000);
      if (lcp !== null && ttfb !== null) { const k = kova(); k.perfN++; k.lcp += lcp; k.ttfb += ttfb; }
      const p = { yol, lcp, ttfb, fcp: sayi(b.fcp, 120_000), cls: sayi(b.cls, 10), yukleme: sayi(b.yukleme, 300_000), cihaz: v.cihaz, zaman: z };
      perfOrnek.push(p); if (perfOrnek.length > 500) perfOrnek.shift();
    } else if (tur === 'hata') {
      etkinlikYaz('js_hata', { uid, oturum, yol, ayrinti: String(b.mesaj || '').slice(0, 200) });
    }
    res.status(204).end();
  });
  const perfOrnek: { yol: string; lcp: number | null; ttfb: number | null; fcp: number | null; cls: number | null; yukleme: number | null; cihaz: string; zaman: number }[] = [];

  /* ---------- yönetim (yonetimYollari'ndaki yetki katmanının ARDINDAN kurulmalı) ---------- */
  app.get('/api/yonetim/canli', (req, res) => {
    const son = Math.floor(Number(req.query.son)) || 0, z = Date.now();
    const aktif = [...ziyaretler.values()].filter((v) => z - v.son < AKTIF_MS).sort((a, b) => b.son - a.son);
    const sayfalar = new Map<string, number>();
    for (const v of aktif) sayfalar.set(v.yol, (sayfalar.get(v.yol) || 0) + 1);
    res.json({
      olaylar: sonOlaylar.filter((o) => o.id > son).slice(-100),
      aktif: aktif.slice(0, 100).map((v) => ({ oturum: v.oturum.slice(0, 6), ad: v.uid ? adAl(v.uid) : '', kimlik: v.uid ? hesapAl(v.uid)?.kimlik ?? '' : '', yol: v.yol, cihaz: v.cihaz, sure: z - v.ilk, sayfa: v.sayfa, son: v.son })),
      aktifSay: aktif.length, uyeSay: aktif.filter((v) => v.uid).length,
      sayfalar: [...sayfalar].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([yol, n]) => ({ yol, n })),
      sistem: sistem(), dakika: dakikaSeri().slice(-15),
    });
  });

  app.get('/api/yonetim/performans', (_req, res) => {
    const yolListe = [...yollar].map(([ad, y]) => ({ ad, n: y.n, hata: y.hata, ort: Math.round(y.topMs / y.n), p95: yuzdelik(y.sureler, 0.95), max: Math.round(y.maxMs), son: y.son }))
      .sort((a, b) => b.p95 - a.p95).slice(0, 40);
    const yollarPerf = new Map<string, { n: number; lcp: number[]; ttfb: number[] }>();
    for (const p of perfOrnek) {
      let x = yollarPerf.get(p.yol); if (!x) { x = { n: 0, lcp: [], ttfb: [] }; yollarPerf.set(p.yol, x); }
      x.n++; if (p.lcp !== null) x.lcp.push(p.lcp); if (p.ttfb !== null) x.ttfb.push(p.ttfb);
    }
    const tumu = (k: 'lcp' | 'ttfb' | 'fcp' | 'cls' | 'yukleme') => perfOrnek.map((p) => p[k]).filter((x): x is number => x !== null);
    res.json({
      sistem: sistem(), dakika: dakikaSeri(), yollar: yolListe, hatalar: sonHatalar,
      web: {
        ornek: perfOrnek.length,
        lcp: yuzdelik(tumu('lcp'), 0.75), fcp: yuzdelik(tumu('fcp'), 0.75), ttfb: yuzdelik(tumu('ttfb'), 0.75), yukleme: yuzdelik(tumu('yukleme'), 0.75),
        cls: (() => { const d = tumu('cls').sort((a, b) => a - b); return d.length ? Math.round(d[Math.floor(d.length * 0.75)] * 1000) / 1000 : 0; })(),
        sayfalar: [...yollarPerf].map(([yol, x]) => ({ yol, n: x.n, lcp: yuzdelik(x.lcp, 0.75), ttfb: yuzdelik(x.ttfb, 0.75) })).sort((a, b) => b.n - a.n).slice(0, 15),
      },
    });
  });

  app.get('/api/yonetim/etkinlik', (req, res) => {
    const z = Date.now(), saat = 3_600_000;
    const tur = String(req.query.tur || '').replace(/[^\w]/g, '').slice(0, 20);
    const kimlik = String(req.query.kimlik || '').replace(/[^\w-]/g, '').slice(0, 20);
    const once = Math.floor(Number(req.query.once)) || 0;
    const kos: string[] = [], p: (string | number)[] = [];
    if (tur) { kos.push('e.tur = ?'); p.push(tur); }
    if (kimlik) { kos.push('h.kimlik = ?'); p.push(kimlik); }
    if (once) { kos.push('e.id < ?'); p.push(once); }
    const ogeler = db.prepare(`select e.id, e.zaman, e.tur, e.yol, e.ayrinti, h.ad, h.kimlik from etkinlik e left join hesap h on h.uid = e.uid
      ${kos.length ? 'where ' + kos.join(' and ') : ''} order by e.id desc limit 100`).all(...p);
    const saatlik = (db.prepare(`select cast((zaman - ?) / ? as integer) s, count(*) n, count(distinct coalesce(uid, oturum)) k from etkinlik where zaman >= ? and tur in ('sayfa','giris') group by s`)
      .all(z - 24 * saat, saat, z - 24 * saat) as { s: number; n: number; k: number }[]);
    const seri = Array.from({ length: 24 }, (_, i) => { const r = saatlik.find((x) => x.s === i); return { saat: z - (24 - i) * saat, sayfa: r?.n ?? 0, kisi: r?.k ?? 0 }; });
    const encok = db.prepare(`select yol, count(*) n from etkinlik where zaman >= ? and tur in ('sayfa','giris') group by yol order by n desc limit 12`).all(z - GUN);
    const turler = db.prepare(`select tur, count(*) n from etkinlik where zaman >= ? group by tur order by n desc`).all(z - GUN);
    const tekil = (ms: number) => (db.prepare(`select count(distinct coalesce(uid, oturum)) n from etkinlik where zaman >= ?`).get(z - ms) as { n: number }).n;
    res.json({ ogeler, seri, encok, turler, tekil: { gun: tekil(GUN), hafta: tekil(7 * GUN) } });
  });
}
