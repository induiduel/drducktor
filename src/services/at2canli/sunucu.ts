/**
 * Ateş ve Su 2 — çevrimiçi eşli oynama (2 oyuncu, kilit adımlı / lockstep).
 *
 * Neden ayrı kanal: masa çekirdeği sıra tabanlı oyunlar için JSON tur mantığı yürütür. Burada 60 Hz'de yalnız
 * 1 baytlık girdi paketleri taşınır; JSON ayrıştırma sıcak yolda yoktur (gecikme en aza iner).
 *
 * Protokol:
 *  - Denetim (JSON): gir / oda / bolum / hazir / basla / sifirla / ping / ayril
 *  - Tik (ikili): istemci → sunucu  [1][tick u32][bit]   (6 bayt)
 *                 sunucu → istemci  [1][koltuk][tick u32][bit] (7 bayt)
 *  - Sağlama (ikili): [2][hash u32] → [2][koltuk][hash u32]
 *
 * Oda kodu 4 karakterdir (karışabilen harfler hariç). Oda en çok 2 koltuk taşır. Sunucu oyun durumunu bilmez;
 * iki istemci aynı belirlenimci benzetimi yürütür. Bu yüzden bant genişliği ve gecikme en düşüktür.
 */
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const wsModule = require('ws');
const WebSocketServer = wsModule.Server || wsModule.WebSocketServer;

const HARF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const EN_COK_ODA = 500;
const BOS_ODA_MS = 30 * 60_000;
const EN_COK_PAKET = 1024;

export interface At2Oyuncu { ws: any; ad: string; hazir: boolean; son: number; sayac: number; pencere: number; pingMs: number }
export interface At2Oda { kod: string; oyuncular: At2Oyuncu[]; bolum: number; basladi: boolean; guncel: number; mola: number }

const temiz = (s: unknown, n: number) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);

function kodUret(): string {
  let k = '';
  for (let i = 0; i < 4; i++) k += HARF[Math.floor(Math.random() * HARF.length)];
  return k;
}

export class At2Canli {
  private wss: any = null;
  private readonly odalar = new Map<string, At2Oda>();
  private readonly baglar = new Map<any, { oda: At2Oda; oyuncu: At2Oyuncu }>();

  initialize(server: any): void {
    if (!server || this.wss) return;
    this.wss = new WebSocketServer({ noServer: true, maxPayload: EN_COK_PAKET, perMessageDeflate: false });
    server.on('upgrade', (request: any, socket: any, head: any) => {
      const url = new URL(request.url || '', `http://${request.headers.host || 'localhost'}`);
      if (url.pathname !== '/api/at2/ws') return;
      this.wss.handleUpgrade(request, socket, head, (ws: any) => this.baglan(ws));
    });
    setInterval(() => this.supur(), 60_000).unref?.();
    console.log('🔥 [At2] Çevrimiçi eşli kanal /api/at2/ws üzerinde aktif.');
  }

  /** yönetim paneli için: açık oda ve bağlantı sayısı */
  say(): { oda: number; baglanti: number } { return { oda: this.odalar.size, baglanti: this.baglar.size }; }

  private supur(): void {
    const simdi = Date.now();
    for (const [ws, b] of this.baglar) if (simdi - b.oyuncu.son > 120_000) { try { ws.terminate(); } catch { /* yok */ } }
    for (const [kod, o] of [...this.odalar]) if (simdi - o.guncel > BOS_ODA_MS && !o.oyuncular.length) this.odalar.delete(kod);
  }

  private baglan(ws: any): void {
    ws.binaryType = 'arraybuffer';
    let bag: { oda: At2Oda; oyuncu: At2Oyuncu } | null = null;
    const girZaman = setTimeout(() => { if (!bag) { try { ws.terminate(); } catch { /* yok */ } } }, 15_000);

    ws.on('message', (ham: any, ikili: boolean) => {
      const simdi = Date.now();
      // ── ikili: sıcak yol (yalnız oyun kurulduktan sonra) ──
      if (ikili) {
        if (!bag || !bag.oda.basladi) return;
        const o = bag.oyuncu, oda = bag.oda;
        o.son = simdi;
        if (++o.sayac > 600) { o.sayac = 0; }
        const veri = Buffer.isBuffer(ham) ? ham : Buffer.from(ham as ArrayBuffer);
        if (veri.length < 2) return;
        const tur = veri[0];
        if (tur === 1 && veri.length >= 6) {
          // 6 bayt: [1][tick u32][bit]; karşı tarafa koltuk numarası eklenir (7 bayt)
          const cikti = Buffer.allocUnsafe(7);
          cikti[0] = 1;
          cikti[1] = oda.oyuncular.indexOf(o);
          veri.copy(cikti, 2, 1, 6);
          this.karsi(oda, o, cikti);
        } else if (tur === 2 && veri.length >= 9) {
          const cikti = Buffer.allocUnsafe(10);
          cikti[0] = 2;
          cikti[1] = oda.oyuncular.indexOf(o);
          veri.copy(cikti, 2, 1, 9);
          this.karsi(oda, o, cikti);
        }
        return;
      }

      // ── denetim (JSON) ──
      let m: any;
      try { m = JSON.parse(String(ham)); } catch { return; }
      if (!m || typeof m.t !== 'string') return;

      if (!bag) {
        if (m.t === 'ping') return this.yolla(ws, { t: 'pong', z: Number(m.z) || 0, s: simdi });
        if (m.t !== 'gir') return;
        const ad = temiz(m.ad, 20) || 'Oyuncu';
        let oda: At2Oda | undefined;
        const istenen = String(m.kod || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
        if (istenen) {
          oda = this.odalar.get(istenen);
          if (!oda) return this.yolla(ws, { t: 'hata', mesaj: 'Oda bulunamadı. Kodu kontrol et.', kod: istenen });
          if (oda.oyuncular.length >= 2) return this.yolla(ws, { t: 'hata', mesaj: 'Oda dolu.', kod: istenen });
          if (oda.basladi) return this.yolla(ws, { t: 'hata', mesaj: 'Oyun çoktan başladı.', kod: istenen });
        } else {
          if (this.odalar.size >= EN_COK_ODA) return this.yolla(ws, { t: 'hata', mesaj: 'Şu an çok yoğun; birazdan dene.' });
          let kod = kodUret();
          while (this.odalar.has(kod)) kod = kodUret();
          oda = { kod, oyuncular: [], bolum: 0, basladi: false, guncel: simdi, mola: 0 };
          this.odalar.set(kod, oda);
        }
        const oyuncu: At2Oyuncu = { ws, ad, hazir: false, son: simdi, sayac: 0, pencere: simdi, pingMs: 0 };
        oda.oyuncular.push(oyuncu);
        oda.guncel = simdi;
        bag = { oda, oyuncu };
        this.baglar.set(ws, bag);
        clearTimeout(girZaman);
        this.odaYayin(oda);
        return;
      }

      // denetim hız sınırı: saniyede 20 ileti
      const o = bag.oyuncu, oda = bag.oda;
      o.son = simdi;
      if (simdi - o.pencere > 1000) { o.pencere = simdi; o.sayac = 0; }
      if (++o.sayac > 20) return;
      switch (m.t) {
        case 'ping': return this.yolla(ws, { t: 'pong', z: Number(m.z) || 0, s: simdi });
        case 'pingDeger':
          // istemcinin kendi ölçtüğü gidiş-dönüş süresi: ortak gecikme hesabında kullanılır
          o.pingMs = Math.max(0, Math.min(2000, Number(m.ms) || 0));
          return;
        case 'hazir':
          o.hazir = !!m.hazir;
          oda.guncel = simdi;
          return this.odaYayin(oda);
        case 'bolum': {
          if (oda.oyuncular[0] !== o) return;
          const b = Number(m.bolum);
          if (!Number.isInteger(b) || b < 0 || b > 999) return;
          oda.bolum = b; oda.guncel = simdi;
          return this.odaYayin(oda);
        }
        case 'basla': {
          if (oda.oyuncular[0] !== o) return;
          if (oda.oyuncular.length < 2) return this.yolla(ws, { t: 'hata', mesaj: 'İkinci oyuncu bekleniyor.' });
          oda.basladi = true; oda.guncel = simdi; oda.mola = 0;
          const g = this.gecikme(oda);
          for (const k of oda.oyuncular) this.yolla(k.ws, { t: 'basla', bolum: oda.bolum, gecikme: g });
          return;
        }
        case 'sifirla': {
          if (oda.oyuncular[0] !== o) return;
          oda.guncel = simdi; oda.mola = 0;
          const g = this.gecikme(oda);
          for (const k of oda.oyuncular) this.yolla(k.ws, { t: 'sifirla', bolum: oda.bolum, gecikme: g });
          return;
        }
        case 'mola': {
          // biri sekmeden ayrıldığında iki taraf da bekler (kilit adımda tek taraf ilerlemesin)
          oda.mola = m.acik ? Date.now() : 0;
          oda.guncel = simdi;
          for (const k of oda.oyuncular) if (k !== o) this.yolla(k.ws, { t: 'mola', acik: !!m.acik, ad: o.ad });
          return;
        }
        case 'lobi': {
          if (oda.oyuncular[0] !== o) return;
          oda.basladi = false; oda.guncel = simdi;
          return this.odaYayin(oda);
        }
        case 'ayril': {
          this.ayril(ws);
          return;
        }
        default: return;
      }
    });

    ws.on('close', () => this.ayril(ws));
    ws.on('error', () => { /* close izler */ });
  }

  /**
   * Ortak girdi gecikmesi (tik): A→sunucu + sunucu→B yolunun tamamı kilit adımda beklenir.
   * İki istemcinin ping'i TOPLANIR (tek bir oyuncunun ping'i yolun yalnız yarısıdır) ve emniyet payı eklenir.
   */
  private gecikme(oda: At2Oda): number {
    const ms = oda.oyuncular.map((o) => (o.pingMs > 0 ? o.pingMs : 90));
    const yol = (ms[0] + (ms[1] ?? ms[0])) / 2; // iki tek yönün toplamı ≈ (pingA + pingB) / 2
    const kare = 1000 / 60;
    return Math.max(3, Math.min(14, Math.ceil(yol / kare) + 1));
  }

  private karsi(oda: At2Oda, gonderen: At2Oyuncu, veri: Buffer): void {
    for (const o of oda.oyuncular) if (o !== gonderen) { try { o.ws.send(veri, { binary: true }); } catch { /* kapalı */ } }
  }

  private odaYayin(oda: At2Oda): void {
    const durum = {
      t: 'oda',
      kod: oda.kod,
      bolum: oda.bolum,
      basladi: oda.basladi,
      oyuncular: oda.oyuncular.map((o) => ({ ad: o.ad, hazir: o.hazir, ping: o.pingMs })),
    };
    oda.oyuncular.forEach((o, i) => this.yolla(o.ws, { ...durum, ben: i, sunucu: i === 0 }));
  }

  private yolla(ws: any, veri: unknown): void {
    try { ws.send(JSON.stringify(veri)); } catch { /* kapalı */ }
  }

  private ayril(ws: any): void {
    const bag = this.baglar.get(ws);
    if (!bag) return;
    this.baglar.delete(ws);
    const { oda, oyuncu } = bag;
    const i = oda.oyuncular.indexOf(oyuncu);
    if (i >= 0) oda.oyuncular.splice(i, 1);
    oda.guncel = Date.now();
    for (const o of oda.oyuncular) this.yolla(o.ws, { t: 'ayrildi', ad: oyuncu.ad });
    if (!oda.oyuncular.length) { this.odalar.delete(oda.kod); return; }
    // kalan oyuncu oda kurucusu olur; yarım kalan oyun lobiye döner
    oda.basladi = false;
    oda.mola = 0;
    this.odaYayin(oda);
  }
}

export const at2Canli = new At2Canli();
