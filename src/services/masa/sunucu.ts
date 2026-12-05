/**
 * Taş Masası Node sunucusu (yerel geliştirme ve kendi sunucunda barındırma): /api/masa/ws (WebSocket) + /api/masa/* (REST).
 * Bütün oda kuralları ve akışı `cekirdek.ts`'te (Supabase Edge Function da aynı çekirdeği kullanır); burası yalnız taşıma:
 * WebSocket bağlantıları, kimlik doğrulama, gerçek zamanlayıcılar, SQLite deposu ve REST yolları.
 */
import { createRequire } from 'module';
import type express from 'express';
import { verifiedUid } from '../adminAuth';
import { erisimJetonuDogrula } from '../kimlikDogrulama';
import { bayrakAcik } from '../yonetim16/siteAyar';
import { GUN, MasaCekirdek, TURLER, type Bag, type Deps, type Oda } from './cekirdek';
import { OYUN_ADI, type IstemciMesaj, type OdaOzet } from './tipler';

const require = createRequire(import.meta.url);
const wsModule = require('ws');
const WebSocketServer = wsModule.Server || wsModule.WebSocketServer;
const temiz = (s: unknown, n: number) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);

class MasaSunucu extends MasaCekirdek {
  protected wss: any = null;
  protected override bayrakAcik(ad: string) { return bayrakAcik(ad); }

  initialize(server: any, d: Deps) {
    if (!server || this.wss) return;
    this.d = d;
    this.wss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 });
    server.on('upgrade', (request: any, socket: any, head: any) => {
      const url = new URL(request.url || '', `http://${request.headers.host || 'localhost'}`);
      if (url.pathname !== '/api/masa/ws') return;
      this.wss.handleUpgrade(request, socket, head, (ws: any) => this.baglan(ws));
    });
    this.yukle();
    // Süpürge: sessiz bağlantılar, terk edilmiş odalar (LLM değil; yalnız RAM temizliği)
    setInterval(() => this.supur(), 60_000).unref?.();
    console.log('🀄 [Masa] WebSocket sunucusu /api/masa/ws üzerinde aktif.');
  }


  protected yukle() {
    try {
      const odalar = this.d.depo.odalariOku() as Oda[];
      for (const o of odalar) if (o?.kod && TURLER.includes(o.tur) && !this.odalar.has(o.kod)) this.odalar.set(o.kod, o);
      if (odalar.length) console.log(`[Masa] ${odalar.length} oda geri yüklendi.`);
    } catch (e: any) { console.warn('[Masa] yükleme:', e?.message); }
  }


  protected baglan(ws: any) {
    let b: Bag | null = null;
    const ilk = { sayac: 0, ileti: 0 };
    // Doğrulanmamış soket 15 sn içinde `gir` yapmazsa kapatılır (boşta bekleyen bağlantı yığılmasın)
    const girSure = setTimeout(() => { if (!b) { try { ws.terminate(); } catch { /* kapalı */ } } }, 15_000);
    ws.on('close', () => clearTimeout(girSure));
    ws.on('message', (ham: any) => {
      let m: IstemciMesaj;
      try { m = JSON.parse(ham.toString()); } catch { return; }
      if (!m || typeof m !== 'object' || typeof (m as any).t !== 'string') return;
      const simdi = Date.now();
      if (!b) {
        // Doğrulama öncesi ileti sınırı (ping dahil): 20 ileti, aşılırsa soket kapanır
        if (++ilk.ileti > 20) { try { ws.terminate(); } catch { /* kapalı */ } return; }
        if (m.t === 'ping') return this.yolla({ ws }, { t: 'pong', z: Number(m.z) || 0, s: simdi });
        if (m.t !== 'gir') return this.hata({ ws }, 'Bağlantı henüz doğrulanmadı; birazdan yeniden dene.', 'kimlik-bekle');
        if (++ilk.sayac > 5) return ws.close();
        if (!this.bayrakAcik('oyun_masa')) return this.hata({ ws }, 'Oyun şu an kapalı.', 'kapali');
        const uid = this.kimlikCoz(String(m.jeton || ''));
        if (!uid) return this.hata({ ws }, 'Oturumun doğrulanamadı. Sayfayı yenileyip yeniden dene.', 'kimlik');
        const ad = temiz(m.ad, 24) || this.d.kisiAd(uid) || 'Oyuncu';
        b = { ws, uid, id: this.d.kisiKimlik(uid), ad, kod: null, son: simdi, sayac: 0, pencere: simdi };
        clearTimeout(girSure);
        this.tum.add(b);
        this.d.gorundu?.(uid);
        return this.yolla(b, { t: 'girdi', ben: b.id, ad });
      }
      b.son = simdi;
      if (simdi - b.pencere > 1000) { b.pencere = simdi; b.sayac = 0; }
      if (++b.sayac > 40) return ws.close();
      try { this.isle(b, m); }
      catch (e: any) { console.warn('[Masa] mesaj hatası:', m.t, e?.message); this.hata(b, 'Beklenmeyen bir hata oldu.'); }
    });
    ws.on('close', () => { if (b) { this.tum.delete(b); this.kopar(b); } });
    ws.on('error', () => { /* close izler */ });
  }

  protected kimlikCoz(jeton: string): string | null {
    if (process.env.MEDS_MASA_TEST === '1' && /^test:[a-z0-9]{1,16}$/i.test(jeton)) return `masa-test-${jeton.slice(5).toLowerCase()}`;
    try { return erisimJetonuDogrula(jeton)?.uid || null; } catch { return null; }
  }


  /** Yönetim paneli: bir odayı zorla kapatır (oyuncular masadan çıkarılır). */
  yonetimKapat(kod: string): boolean { if (!this.odalar.has(kod)) return false; this.odaSil(kod); return true; }
  /** Yönetim paneli: anlık WebSocket bağlantısı ve açık oda sayısı. */
  yonetimSay() { return { baglanti: this.tum.size, oda: this.odalar.size }; }

  protected supur() {
    const simdi = Date.now();
    for (const b of this.tum) if (simdi - b.son > 90_000) { try { b.ws.terminate(); } catch { /* yok */ } }
    for (const oda of [...this.odalar.values()]) {
      if (this.baglar.get(oda.kod)?.size) continue;
      const bos = simdi - oda.guncel;
      if ((oda.asama === 'lobi' && bos > 30 * 60_000) || (oda.asama === 'bitti' && bos > 10 * 60_000) || bos > 14 * GUN) this.odaSil(oda.kod);
    }
  }


  /* ------------------------------------------------------------ REST ------------------------------------------------------------ */

  registerRoutes(app: express.Express) {
    const kim = (req: express.Request, res: express.Response): string | null => {
      const uid = verifiedUid(req);
      if (!uid) { res.status(401).json({ error: 'Giriş gerekli.' }); return null; }
      if (!this.bayrakAcik('oyun_masa')) { res.status(403).json({ error: 'Oyun şu an kapalı.' }); return null; }
      return uid;
    };

    app.get('/api/masa/odalarim', (req, res) => {
      const uid = kim(req, res); if (!uid) return;
      const ben = this.d.kisiKimlik(uid);
      const ogeler: OdaOzet[] = [...this.odalar.values()]
        .filter((o) => o.asama !== 'bitti' && o.oyuncular.some((k) => k.id === ben))
        .sort((a, b) => b.guncel - a.guncel).slice(0, 20)
        .map((o) => ({ kod: o.kod, tur: o.tur, asama: o.asama, durdu: o.durdu, oyuncular: o.oyuncular.filter((k) => k.id !== ben).map((k) => k.ad), elNo: o.elNo, guncel: o.guncel, kurucuBen: o.kurucu === ben }));
      res.json({ ogeler });
    });

    app.get('/api/masa/gecmis', (req, res) => {
      const uid = kim(req, res); if (!uid) return;
      res.json({ maclar: this.d.depo.gecmis(uid, Math.max(0, Number(req.query.sayfa) || 0)), ben: this.d.kisiKimlik(uid) });
    });
    app.get('/api/masa/gecmis/:id', (req, res) => {
      const uid = kim(req, res); if (!uid) return;
      const m = this.d.depo.macDetay(uid, String(req.params.id));
      if (!m) return res.status(404).json({ error: 'Maç bulunamadı.' });
      res.json({ ...m, ben: this.d.kisiKimlik(uid) });
    });
    app.get('/api/masa/gecmis/:id/el/:no', (req, res) => {
      const uid = kim(req, res); if (!uid) return;
      const a = this.d.depo.elAdimlari(uid, String(req.params.id), Number(req.params.no));
      if (!a) return res.status(404).json({ error: 'El bulunamadı.' });
      res.json({ adimlar: a });
    });
    app.get('/api/masa/istatistik', (req, res) => {
      const uid = kim(req, res); if (!uid) return;
      try { res.json(this.d.depo.istatistik(uid)); }
      catch (e: any) { console.warn('[Masa] istatistik:', e?.message); res.status(500).json({ error: 'İstatistik okunamadı.' }); }
    });

    const davetSon = new Map<string, number>();
    app.post('/api/masa/davet', async (req, res) => {
      const uid = kim(req, res); if (!uid) return;
      const kod = String(req.body?.kod || '').toUpperCase();
      const oda = this.odalar.get(kod);
      const ben = this.d.kisiKimlik(uid);
      if (!oda || !oda.oyuncular.some((k) => k.id === ben)) return res.status(404).json({ error: 'Masa bulunamadı.' });
      const hedef = this.d.uidBul(String(req.body?.kimlik || ''));
      if (!hedef || hedef === uid) return res.status(404).json({ error: 'Kişi bulunamadı.' });
      const anahtar = `${uid}:${hedef}`;
      if (Date.now() - (davetSon.get(anahtar) || 0) < 15_000) return res.status(429).json({ error: 'Az önce davet ettin; biraz bekle.' });
      if (!this.d.arkadasMi(uid, hedef)) return res.status(403).json({ error: 'Yalnız arkadaşlarını davet edebilirsin.' });
      davetSon.set(anahtar, Date.now());
      if (davetSon.size > 5000) davetSon.clear();
      const ad = oda.oyuncular.find((k) => k.id === ben)?.ad || 'Arkadaşın';
      this.d.notifyStudent({ uid: hedef }, {
        type: 'davet', title: `${OYUN_ADI[oda.tur]} daveti`, message: `${ad} seni ${OYUN_ADI[oda.tur]} masasına çağırıyor (kod ${kod}).`,
        deepLinkUrl: `/?masa=${kod}`, dedupeKey: `masa:${ben}:${kod}:${this.d.kisiKimlik(hedef)}`,
      });
      res.json({ ok: true });
    });
  }

}

export const masaSunucu = new MasaSunucu();
