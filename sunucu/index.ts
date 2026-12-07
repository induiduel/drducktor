/**
 * Oyun platformu sunucusu: statik dosyalar (üretim) / Vite ara katmanı (geliştirme) + REST + WebSocket.
 * Oyun mantığı src/services/masa/ altında; bu dosya yalnız köprüleri kurar.
 */
import dotenv from 'dotenv';
// Gizli değerler gizli/.env'de (git'e girmez); yoksa kökteki .env (eski düzen)
dotenv.config({ path: 'gizli/.env' });
dotenv.config();
import path from 'path';
import http from 'http';
import express from 'express';
import compression from 'compression';
import { masaSunucu } from '../src/services/masa/sunucu';
import { at2Canli } from '../src/services/at2canli/sunucu';
import { depo } from './depo';
import { konuKur, sozlukKur } from '../src/services/masa/motor/kelimeSozluk';
import fs from 'fs';

try { sozlukKur(fs.readFileSync(new URL('../public/sozluk-oyun.txt', import.meta.url), 'utf8')); } catch (e: any) { console.warn('[Sözlük] public/sozluk-oyun.txt okunamadı:', e?.message); }
try { konuKur(JSON.parse(fs.readFileSync(new URL('../public/sozluk-konu.json', import.meta.url), 'utf8'))); } catch (e: any) { console.warn('[Sözlük] public/sozluk-konu.json okunamadı:', e?.message); }
import { ebeveynYollari } from './ebeveyn';
import { yonetimYollari } from './yonetim';
import { izlemeAra, izlemeKur, izlemeYollari } from './izleme';
import { adAl, arkadasMi, bildirimYaz, gorundu, hesapYollari, kimlikUret, uidBul } from './hesap';
import { epostaYollari } from './eposta';
import { profilEkYollari } from './profilEk';

const KOK = process.cwd();
const PORT = Number(process.env.PORT || 5180);
const uretim = process.env.NODE_ENV === 'production';

const app = express();
app.disable('x-powered-by');
app.use(compression());
app.set('trust proxy', 1);
app.use(izlemeAra);
app.use(express.json({ limit: '32kb' }));

/* ---------- hesap, arkadaş, bildirim (sunucu/hesap.ts) ---------- */
// Koruma katmanı (engel, sohbet bayrağı, ebeveyn ayarı) hesap yollarından ÖNCE kurulmalı
yonetimYollari(app, (a, kaydet) => {
  izlemeYollari(a);
  a.post('/api/yonetim/masa/kapat', (req, res) => {
    const kod = String(req.body?.kod || '');
    if (!masaSunucu.yonetimKapat(kod)) return res.status(404).json({ error: 'Masa bulunamadı.' });
    kaydet(res, 'masa_kapat', kod);
    res.json({ ok: true });
  });
});
izlemeKur({ wsSay: () => { const a = masaSunucu.yonetimSay(); const b = at2Canli.say(); return { baglanti: a.baglanti + b.baglanti, oda: a.oda + b.oda }; } });
ebeveynYollari(app);
hesapYollari(app);
epostaYollari(app);
/* ---------- genişletilmiş profil, arkadaş bulma, engel, sıralama (sunucu/profilEk.ts) ---------- */
profilEkYollari(app);
app.get('/api/saglik', (_req, res) => { res.json({ ok: true, vt: 'sqlite', surum: process.env.SUNUCU_SURUM || process.env.npm_package_version || 'dev', commit: process.env.SUNUCU_COMMIT || 'gelistirme' }); });

masaSunucu.registerRoutes(app);

/* ---------- arayüz ---------- */
const sunucu = http.createServer(app);

async function basla() {
  if (uretim) {
    const dist = path.join(KOK, 'dist');
    app.use('/assets', express.static(path.join(dist, 'assets'), { immutable: true, maxAge: '1y' }));
    app.use(express.static(dist, { maxAge: '1h', index: false }));
    // Ateş ve Su 2 kendi sayfası (vite çok sayfalı girişi)
    app.get(/^\/atessu2\/?$/, (_req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(dist, 'atessu2', 'index.html')); });
    app.get(/^(?!\/api\/).*/, (_req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(dist, 'index.html')); });
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({ server: { middlewareMode: true, hmr: { server: sunucu } }, appType: 'spa' });
    app.use(vite.middlewares);
  }
  masaSunucu.initialize(sunucu, {
    rootDir: KOK,
    depo,
    kisiKimlik: kimlikUret,
    kisiAd: adAl,
    uidBul,
    arkadasMi,
    gorundu,
    // Uygulama içi bildirim (nabızla gelir). Web Push / FCM: docs/YOL_HARITASI.md §Bildirim
    notifyStudent: (h, n) => { if (h.uid) bildirimYaz(h.uid, n); },
  });
  at2Canli.initialize(sunucu);
  // HOST=127.0.0.1 (sunucuda): yalnız Caddy erişsin, Node dışarıya açılmasın
  sunucu.listen(PORT, process.env.HOST || '::', () => console.log(`🎲 Sunucu: http://localhost:${PORT}  (${uretim ? 'üretim' : 'geliştirme'})`));
}
void basla();
