/**
 * Çevrimiçi eşli oynama — istemci ağı.
 *
 * Sunucu `/api/at2/ws` üzerinde yalnız 2 koltuklu odaları eşler. Oyun durumu gönderilmez:
 * iki istemci aynı belirlenimci benzetimi yürütür, ağdan yalnız 1 baytlık girdiler geçer.
 * Bu, gecikmeyi ve bant genişliğini en aza indirir (klasik kilit adım / lockstep).
 *
 * Bu sınıf saf taşımadır: oda yaşam döngüsü, ping ve tik olayları. Oyun mantığı `ortak.ts`.
 */
export interface OdaOyuncu { ad: string; hazir: boolean; ping?: number }
export interface OdaDurum { kod: string; bolum: number; basladi: boolean; oyuncular: OdaOyuncu[]; ben: number; sunucu: boolean }
export type AgDurum = 'kapali' | 'baglaniyor' | 'lobide' | 'oyunda' | 'hata';

const BAGLANTI_ZAMAN = 8_000;

export class Ag {
  private ws: WebSocket | null = null;
  private zamanlayici = 0;
  private pingAralik = 0;
  private pingBaslangic = 0;
  private pingSira = 0;
  oda: OdaDurum | null = null;
  ping = 0;
  durum: AgDurum = 'kapali';
  sonHata = '';

  onDurum: ((d: AgDurum) => void) | null = null;
  onOda: ((o: OdaDurum | null) => void) | null = null;
  onBasla: ((bolum: number, gecikme: number) => void) | null = null;
  onSifirla: ((bolum: number, gecikme: number) => void) | null = null;
  onAyrildi: ((ad: string) => void) | null = null;
  onHata: ((mesaj: string) => void) | null = null;
  onMola: ((acik: boolean, ad: string) => void) | null = null;
  onTik: ((koltuk: number, tick: number, bit: number) => void) | null = null;
  onHash: ((koltuk: number, tick: number, hash: number) => void) | null = null;

  get ben(): number { return this.oda?.ben ?? 0; }
  get bagli(): boolean { return this.ws?.readyState === WebSocket.OPEN; }
  get sunucuMu(): boolean { return !!this.oda?.sunucu; }

  /** oda kur (kod yok) ya da koda katıl */
  baglan(ad: string, kod?: string): void {
    this.ayril(true);
    this.durumAyarla('baglaniyor');
    this.sonHata = '';
    const protokol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    let ws: WebSocket;
    try { ws = new WebSocket(`${protokol}//${location.host}/api/at2/ws`); } catch { this.durumAyarla('hata'); this.onHata?.('Bağlantı kurulamadı.'); return; }
    ws.binaryType = 'arraybuffer';
    this.ws = ws;
    this.zamanlayici = window.setTimeout(() => {
      if (this.ws === ws && ws.readyState !== WebSocket.OPEN) {
        try { ws.close(); } catch { /* yok */ }
        this.durumAyarla('hata');
        this.sonHata = 'Sunucuya ulaşılamadı.';
        this.onHata?.(this.sonHata);
      }
    }, BAGLANTI_ZAMAN);

    ws.onopen = () => {
      window.clearTimeout(this.zamanlayici);
      this.kontrol({ t: 'gir', ad, kod: kod || undefined });
      this.pingBaslat();
    };
    ws.onmessage = (e) => {
      if (typeof e.data === 'string') this.kontrolMesaji(e.data);
      else this.ikiliMesaj(e.data as ArrayBuffer);
    };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.pingDurdur();
      if (this.durum !== 'hata') {
        this.durumAyarla('kapali');
        this.onAyrildi?.('Bağlantı koptu');
      }
    };
    ws.onerror = () => { /* close izler */ };
  }

  /** oda kurucusu bölüm seçer */
  bolumSec(bolum: number): void { this.kontrol({ t: 'bolum', bolum }); }
  hazir(h: boolean): void { this.kontrol({ t: 'hazir', hazir: h }); }
  basla(): void { this.kontrol({ t: 'basla' }); }
  sifirlaIste(): void { this.kontrol({ t: 'sifirla' }); }
  /** sekme arka planda: iki taraf da beklesin */
  mola(acik: boolean): void { this.kontrol({ t: 'mola', acik }); }
  lobiyeDon(): void { this.kontrol({ t: 'lobi' }); }

  /** tik gönder: [1][tick u32][bit] */
  tikGonder(tick: number, bit: number): void {
    const ws = this.ws;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    const b = new ArrayBuffer(6);
    const v = new DataView(b);
    v.setUint8(0, 1);
    v.setUint32(1, tick >>> 0, true);
    v.setUint8(5, bit);
    ws.send(b);
  }

  /** durum sağlaması gönder: [2][tick u32][hash u32] */
  hashGonder(tick: number, hash: number): void {
    const ws = this.ws;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    const b = new ArrayBuffer(9);
    const v = new DataView(b);
    v.setUint8(0, 2);
    v.setUint32(1, tick >>> 0, true);
    v.setUint32(5, hash >>> 0, true);
    ws.send(b);
  }

  ayril(sessiz = false): void {
    window.clearTimeout(this.zamanlayici);
    this.pingDurdur();
    const ws = this.ws;
    this.ws = null;
    if (ws) {
      try { if (ws.readyState === WebSocket.OPEN && !sessiz) ws.send(JSON.stringify({ t: 'ayril' })); } catch { /* yok */ }
      try { ws.close(); } catch { /* yok */ }
    }
    this.oda = null;
    this.ping = 0;
    if (!sessiz) { this.durumAyarla('kapali'); this.onOda?.(null); }
  }

  private kontrol(m: Record<string, unknown>): void {
    try { this.ws?.send(JSON.stringify(m)); } catch { /* yok */ }
  }

  private durumAyarla(d: AgDurum): void {
    if (this.durum === d) return;
    this.durum = d;
    this.onDurum?.(d);
  }

  private kontrolMesaji(ham: string): void {
    let m: any;
    try { m = JSON.parse(ham); } catch { return; }
    switch (m?.t) {
      case 'oda': {
        const oda = m as OdaDurum;
        this.oda = oda;
        this.durumAyarla(oda.basladi ? 'oyunda' : 'lobide');
        this.onOda?.(oda);
        return;
      }
      case 'basla': {
        this.durumAyarla('oyunda');
        this.onBasla?.(Number(m.bolum) || 0, Number(m.gecikme) || 0);
        return;
      }
      case 'sifirla': {
        this.onSifirla?.(Number(m.bolum) || 0, Number(m.gecikme) || 0);
        return;
      }
      case 'mola': {
        this.onMola?.(!!m.acik, String(m.ad || 'Arkadaşın'));
        return;
      }
      case 'ayrildi': {
        this.onAyrildi?.(String(m.ad || 'Oyuncu'));
        return;
      }
      case 'hata': {
        this.sonHata = String(m.mesaj || 'Bir hata oldu.');
        this.durumAyarla('hata');
        this.onHata?.(this.sonHata);
        return;
      }
      case 'pong': {
        const z = Number(m.z) || 0;
        if (z === this.pingSira) {
          this.ping = Math.max(0, Math.round(performance.now() - this.pingBaslangic));
          // sunucu ortak girdi gecikmesini iki oyuncunun ping'iyle hesaplar
          this.kontrol({ t: 'pingDeger', ms: this.ping });
        }
        return;
      }
      default: return;
    }
  }

  private ikiliMesaj(buf: ArrayBuffer): void {
    if (buf.byteLength < 2) return;
    const v = new DataView(buf);
    const tur = v.getUint8(0);
    if (tur === 1 && buf.byteLength >= 7) {
      const koltuk = v.getUint8(1);
      const tick = v.getUint32(2, true);
      const bit = v.getUint8(6);
      this.onTik?.(koltuk, tick, bit);
    } else if (tur === 2 && buf.byteLength >= 10) {
      const koltuk = v.getUint8(1);
      const tick = v.getUint32(2, true);
      const hash = v.getUint32(6, true);
      this.onHash?.(koltuk, tick, hash);
    }
  }

  private pingBaslat(): void {
    this.pingDurdur();
    const at = () => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      this.pingSira = (this.pingSira + 1) & 0x7fffffff;
      this.pingBaslangic = performance.now();
      this.kontrol({ t: 'ping', z: this.pingSira });
    };
    at();
    this.pingAralik = window.setInterval(at, 2500);
  }

  private pingDurdur(): void {
    if (this.pingAralik) { window.clearInterval(this.pingAralik); this.pingAralik = 0; }
  }
}
