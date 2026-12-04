/**
 * Bulut taşıması: WebSocket ile aynı yüzü (readyState, send, onopen/onmessage/onclose, close) sunan sahte soket.
 * - İstemci iletisi → Edge Function'a HTTP POST (sırayla; yanıt = bu oyuncunun iletileri).
 * - Diğer oyuncuların hamleleri → Supabase Realtime, kişiye özel gizli kanal (`u_…`, adını yalnız sunucu verir).
 * - Çizim akışı → oda kanalı (`o_…`) üzerinden doğrudan istemciden istemciye; geç gelenler için 1 sn'de bir sunucuya toplu kayıt.
 * - Bot/süre vadeleri (`tik`) → vadesi gelince odadaki istemci sunucuyu dürter (sunucusuz ortamda zamanlayıcı yok).
 * Böylece istemci.ts'in geri kalanı (yeniden bağlanma, tahmin, bekleme ekranı) olduğu gibi çalışır.
 */
import type { RealtimeChannel, RealtimeClient } from '@supabase/realtime-js';
import { jetonAl } from '../auth';
import { BULUT_ANAHTAR, BULUT_URL, bulutApi } from '../bulut';
import type { IstemciMesaj, SunucuMesaj } from './tipler';

let rt: Promise<RealtimeClient> | null = null;
/** Realtime istemcisi yalnız bulut kipinde ve ilk gerektiğinde yüklenir (ana paketi büyütmesin) */
const istemciRt = () => (rt ||= import('@supabase/realtime-js').then(({ RealtimeClient: R }) => new R(`${BULUT_URL}/realtime/v1`, { params: { apikey: BULUT_ANAHTAR, eventsPerSecond: 30 } })));

type Yanit = { l?: SunucuMesaj[]; tik?: Record<string, number>; kod?: string | null; odaKanal?: string | null; kanal?: string; s?: number; error?: string };

export class UzakSoket {
  static readonly OPEN = 1;
  readyState = 0;
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;

  private ben = '';
  private ad = '';
  private kod: string | null = null;
  private zincir: Promise<unknown> = Promise.resolve();
  private kisi: RealtimeChannel | null = null;
  private oda: RealtimeChannel | null = null;
  private odaAdi = '';
  private tikZaman: ReturnType<typeof setTimeout> | null = null;
  private akisTampon: unknown[] = [];
  private akisZaman: ReturnType<typeof setTimeout> | null = null;
  private saatFark = 0;
  /** Aynı vade için art arda dürtme olmasın (sunucu ilerletemezse geri çekil) */
  private bosTik = 0;
  /** Yalnız Çiz Bil'de, çizen için doğrudan akış: diğer oyunlarda akış gizli olabilir (Kulaktan Kulağa Çiz: ilet null) → yalnız sunucuya gider */
  private cizer: string | null = null;
  /** Ateş ve Su: gerçek zamanlı akış yalnız oda kanalından (sunucuya toplu kayıt yok); kabul edilen göndericiler */
  private canli: string[] = [];

  constructor() {
    queueMicrotask(() => { this.readyState = 1; this.onopen?.(); });
  }

  send(veri: string) {
    if (this.readyState !== 1) return;
    let m: IstemciMesaj;
    try { m = JSON.parse(veri); } catch { return; }
    if (m.t === 'gir') this.ad = String((m as { ad?: string }).ad || '');
    if (m.t === 'akis') return this.akisGonder((m as { v: unknown }).v);
    this.istek(m);
  }

  close() {
    if (this.readyState === 3) return;
    this.readyState = 3;
    if (this.tikZaman) clearTimeout(this.tikZaman);
    if (this.akisZaman) clearTimeout(this.akisZaman);
    void this.kisi?.unsubscribe(); void this.oda?.unsubscribe();
    this.kisi = this.oda = null;
    queueMicrotask(() => this.onclose?.());
  }

  private ilet(m: SunucuMesaj) {
    if (this.readyState !== 1) return;
    if (m.t === 'durum') { this.kod = m.oda.kod; const o = m.oda.oyun as { tur?: string; asama?: string; cizer?: string } | undefined; this.cizer = o?.tur === 'cizbil' && o.asama === 'ciz' ? o.cizer || null : null; this.canli = o?.tur === 'atessu' ? ((o as { oyuncular?: string[] }).oyuncular || []) : []; }
    if (m.t === 'cikti') { this.kod = null; void this.odaKanal(null); }
    this.onmessage?.({ data: JSON.stringify(m) });
  }

  /** İletileri sırayla gönderir (hamle sırası korunur) */
  private istek(m: IstemciMesaj | { t: 'tik' } | { t: 'akisToplu'; v: unknown[] }) {
    const kod = this.kod;
    this.zincir = this.zincir.then(async () => {
      if (this.readyState !== 1) return;
      let y: Yanit | undefined, durum = 0;
      try {
        const jeton = await jetonAl();
        const r = await fetch(bulutApi('/api/masa'), {
          method: 'POST', credentials: 'omit',
          headers: { 'content-type': 'application/json', apikey: BULUT_ANAHTAR, 'x-jeton': jeton },
          body: JSON.stringify({ kod, ad: this.ad, m }),
        });
        durum = r.status;
        y = await r.json().catch(() => undefined);
      } catch { /* ağ */ }
      if (!y || durum >= 500 || durum === 0) { if (m.t !== 'tik' && m.t !== 'akisToplu') this.close(); return; }
      if (durum === 401) { this.ilet({ t: 'hata', mesaj: y.error || 'Oturumun doğrulanamadı.', kod: 'kimlik' } as SunucuMesaj); return; }
      if (typeof y.s === 'number') this.saatFark = y.s - Date.now();
      if (m.t === 'gir' && y.kanal) void this.kisiKanal(y.kanal);
      for (const x of y.l || []) { if (x.t === 'girdi') this.ben = x.ben; this.ilet(x); }
      if ('odaKanal' in y) void this.odaKanal(y.odaKanal || null);
      if (m.t === 'tik') this.bosTik = y.l?.length ? 0 : this.bosTik + 1; else if (y.l?.length) this.bosTik = 0;
      if (y.tik) this.tikPlanla(y.tik);
    });
  }

  private async kisiKanal(ad: string) {
    if (this.kisi) return;
    const c = await istemciRt();
    if (this.readyState !== 1 || this.kisi) return;
    this.kisi = c.channel(ad, { config: { broadcast: { self: false } } })
      .on('broadcast', { event: 'm' }, ({ payload }) => {
        const p = payload as { l?: SunucuMesaj[]; tik?: Record<string, number>; s?: number };
        for (const x of p.l || []) this.ilet(x);
        if (p.l?.length) this.bosTik = 0;
        if (p.tik) this.tikPlanla(p.tik);
      })
      .on('broadcast', { event: 'bildirim' }, () => { try { window.dispatchEvent(new Event('bildirim-yenile')); } catch { /* yok */ } })
      .subscribe((d) => {
        // Kanal yeniden bağlanınca kaçırılmış olabilecek durumu iste (ping, odadaki son görünümü getirmez; akisIste ve katil getirir)
        if (d === 'SUBSCRIBED' && this.kod) this.istek({ t: 'katil', kod: this.kod } as IstemciMesaj);
      });
  }

  private async odaKanal(ad: string | null) {
    if (ad === this.odaAdi) return;
    void this.oda?.unsubscribe(); this.oda = null; this.odaAdi = ad || '';
    if (!ad) return;
    const c = await istemciRt();
    if (this.readyState !== 1 || this.odaAdi !== ad) return;
    this.oda = c.channel(ad, { config: { broadcast: { self: false } } })
      .on('broadcast', { event: 'a' }, ({ payload }) => {
        const p = payload as { o?: string; v?: unknown };
        // Yalnız şu anki çizerden gelen parça kabul edilir (sunucu kaydı ve akisTam her zaman son sözdür)
        if (typeof p?.o === 'string' && p.o !== this.ben && (p.o === this.cizer || this.canli.includes(p.o))) this.ilet({ t: 'akis', o: p.o, v: p.v } as SunucuMesaj);
      })
      .subscribe();
  }

  private akisGonder(v: unknown) {
    if (this.canli.includes(this.ben)) { void this.oda?.send({ type: 'broadcast', event: 'a', payload: { o: this.ben, v } }); return; }
    if (this.cizer && this.cizer === this.ben) void this.oda?.send({ type: 'broadcast', event: 'a', payload: { o: this.ben, v } });
    this.akisTampon.push(v);
    if (!this.akisZaman) this.akisZaman = setTimeout(() => {
      this.akisZaman = null;
      const l = this.akisTampon.splice(0, 200);
      if (l.length) this.istek({ t: 'akisToplu', v: l });
    }, 1000);
  }

  /** Bot/süre vadesi: sunucu saatinde `at` → yerel saatte, odadakilerin hepsi aynı anda dürtmesin diye küçük rastgele gecikme */
  private tikPlanla(t: Record<string, number>) {
    const at = this.kod ? t[this.kod] : undefined;
    if (this.tikZaman) { clearTimeout(this.tikZaman); this.tikZaman = null; }
    if (!at) return;
    const geri = this.bosTik ? Math.min(30_000, 1000 * 2 ** (this.bosTik - 1)) : 0;
    const ms = Math.max(0, at - this.saatFark - Date.now()) + 60 + Math.random() * 220 + geri;
    this.tikZaman = setTimeout(() => { this.tikZaman = null; this.istek({ t: 'tik' }); }, Math.min(ms, 120_000));
  }
}
