/**
 * Çevrimiçi lobi arayüzü: oda kur/katıl, oyuncular, bölüm seçimi, hazır/başla.
 *
 * Ağ ve kilit adım mantığı `canli/ag.ts` ile `canli/ortak.ts`'te; burada yalnız menü ve durum eşlemesi var.
 * Oda kodu + bağlantı paylaşımı, ping göstergesi ve 5 bölüm × 10 bölümlük seçici burada çizilir.
 */
import { Ag, type OdaDurum } from '../canli/ag';
import { Ortak } from '../canli/ortak';
import type { World } from '../entities/World';
import { bolumBolgesi } from '../harita';
import { BOLUMLER } from '../levels';
import { BOLUM_TARIFLERI } from '../tasarim/bolumTarifleri';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const AD_ANAHTAR = 'atessu2.ad';
const simge = (id: string) => `<svg class="simge" aria-hidden="true"><use href="#${id}" /></svg>`;
const zorlukAd: Record<string, string> = { kolay: 'Kolay', orta: 'Orta', zor: 'Zor', cokZor: 'Çok zor' };
const zorluk = (i: number) => zorlukAd[BOLUM_TARIFLERI[i]?.zorluk ?? 'orta'] ?? 'Orta';

export class Cevrimici {
  readonly ag = new Ag();
  private ortak: Ortak | null = null;
  /** sunucunun iki oyuncu için verdiği ortak girdi gecikmesi (tik) */
  gecikme = 0;
  private pingZaman = 0;
  private otoDenendi = false;

  onBasla: ((bolum: number) => void) | null = null;
  onSifirla: ((bolum: number) => void) | null = null;
  /** oyun sırasında rakip ayrıldı/bağlantı koptu */
  onAyril: ((mesaj: string) => void) | null = null;
  /** karşı oyuncu sekmeden ayrıldı/geri döndü */
  onMola: ((acik: boolean, ad: string) => void) | null = null;

  constructor() {
    const ad = $<HTMLInputElement>('cv-ad');
    ad.value = localStorage.getItem(AD_ANAHTAR) || '';
    $('cv-kur').addEventListener('click', () => this.kur());
    $('cv-katil').addEventListener('click', () => this.katil($<HTMLInputElement>('cv-kod').value));
    $<HTMLInputElement>('cv-kod').addEventListener('keydown', (e) => { if (e.key === 'Enter') this.katil($<HTMLInputElement>('cv-kod').value); });
    $('cv-kopyala').addEventListener('click', () => void this.kopyala());
    $('cv-ayril').addEventListener('click', () => this.ayril());
    $('cv-hazir').addEventListener('click', () => {
      const oda = this.ag.oda;
      if (!oda) return;
      this.ag.hazir(!oda.oyuncular[oda.ben]?.hazir);
    });
    $('cv-basla').addEventListener('click', () => this.ag.basla());

    this.ag.onOda = (o) => { this.odaCiz(o); if (o) { this.oyunBasladi(o.basladi); } };
    this.ag.onBasla = (b, g) => { this.gecikme = g; this.onBasla?.(b); };
    this.ag.onSifirla = (b, g) => { this.gecikme = g; this.onSifirla?.(b); };
    this.ag.onMola = (acik, ad) => this.onMola?.(acik, ad);
    this.ag.onAyrildi = (ad) => {
      if (this.ortak) {
        this.oyunBitir();
        this.uyari(`${ad} ayrıldı. Oyun durdu.`);
        this.onAyril?.(`${ad} ayrıldı.`);
      } else {
        this.uyari(`${ad} odadan ayrıldı.`);
      }
    };
    this.ag.onHata = (m) => this.uyari(m);
    this.ag.onDurum = () => this.odaCiz(this.ag.oda);
    this.ag.onTik = (k, t, b) => this.ortak?.tikAl(k, t, b);
    this.ag.onHash = (k, t, h) => this.ortak?.hashAl(k, t, h);

    this.pingZaman = window.setInterval(() => {
      if (!$('p-canli').hidden) this.pingCiz();
    }, 500);
    this.bolumleriCiz();
  }

  /** menü çevrimiçi sekmesi açılınca */
  ac(): void {
    this.gorunum();
    this.pingCiz();
    if (!this.otoDenendi) {
      this.otoDenendi = true;
      const kod = new URLSearchParams(location.search).get('oda');
      if (kod && !this.ag.oda && this.ag.durum === 'kapali') {
        $<HTMLInputElement>('cv-kod').value = kod.toUpperCase().slice(0, 4);
        window.setTimeout(() => this.katil(kod), 260);
      }
    }
  }

  get oyunda(): boolean { return !!this.ortak; }

  /** bölüm başlarken: kilit adım denetleyicisini kur */
  oyunKur(world: World): void {
    this.ortak = new Ortak(this.ag, this.ag.ben, this.ag.ping, this.gecikme);
    this.ortak.onSenkronBozuldu = () => this.uyari('Senkron bozuldu; oda kurucusu "Baştan başla" ile yenilesin.');
    this.ortak.basla(world);
    this.pingCiz();
  }

  /** dünya adımı: true → benzetim ilerledi */
  adim(world: World): boolean { return this.ortak?.adim(world) ?? false; }

  oyunBitir(): void { this.ortak = null; }

  /** odadan çık (oyun içinden ya da lobiden) */
  ayril(): void {
    this.oyunBitir();
    this.ag.ayril();
    this.uyari('Odadan ayrıldın.');
    this.gorunum();
  }

  /** oyun bitti: lobiye dön (oda korunur) */
  lobiyeDon(): void {
    this.oyunBitir();
    this.ag.lobiyeDon();
    this.gorunum();
  }

  /** oyun içi "baştan başla": yalnız oda kurucusu isteyebilir */
  /** sekme görünürlüğü: karşı tarafa bekle/devam bildir */
  mola(acik: boolean): void {
    if (this.ortak) this.ag.mola(acik);
  }

  yenidenIste(): void {
    if (this.ag.sunucuMu) this.ag.sifirlaIste();
    else this.uyari('Bölümü oda kurucusu baştan başlatır.');
  }

  pingCiz(): void {
    const p = this.ag.ping;
    const el = $('cv-ping');
    el.textContent = this.ag.bagli ? (p > 0 ? `${p} ms` : 'ölçülüyor…') : 'bağlı değil';
    el.classList.toggle('iyi', p > 0 && p <= 70);
    el.classList.toggle('orta', p > 70 && p <= 140);
    el.classList.toggle('kotu', p > 140);
    const h = $('hud-canli');
    if (h.hidden) return;
    h.textContent = p > 0 ? `${p} ms${this.gecikme > 0 ? ` · ${this.gecikme} tik` : ''}` : '…';
    h.title = `Çevrimiçi oda${this.gecikme > 0 ? ` · girdi gecikmesi ${this.gecikme} tik` : ''}`;
  }

  /* ---------------------------------------------------------------- */

  private ad(): string {
    const v = $<HTMLInputElement>('cv-ad').value.trim().slice(0, 20) || 'Oyuncu';
    localStorage.setItem(AD_ANAHTAR, v);
    return v;
  }

  private kur(): void {
    this.uyari('Oda kuruluyor…');
    this.ag.baglan(this.ad());
  }

  private katil(kod: string): void {
    const k = String(kod || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    if (k.length !== 4) { this.uyari('Oda kodu 4 karakter olmalı.'); return; }
    $<HTMLInputElement>('cv-kod').value = k;
    this.uyari('Odaya bağlanılıyor…');
    this.ag.baglan(this.ad(), k);
  }

  private async kopyala(): Promise<void> {
    const kod = this.ag.oda?.kod;
    if (!kod) return;
    const bag = `${location.origin}${location.pathname}?oda=${kod}`;
    try { await navigator.clipboard.writeText(bag); this.uyari('Bağlantı kopyalandı. Arkadaşına gönder.'); }
    catch { this.uyari(`Şu bağlantıyı paylaş: ${bag}`); }
  }

  private uyari(m: string): void {
    const el = $('cv-oda').hidden ? $('cv-giris-durum') : $('cv-oda-durum');
    el.textContent = m;
  }

  private gorunum(): void {
    const oda = this.ag.oda;
    $('cv-giris').hidden = !!oda;
    $('cv-oda').hidden = !oda;
    this.odaCiz(oda);
  }

  private oyunBasladi(basladi: boolean): void {
    if (!basladi) this.oyunBitir();
  }

  private odaCiz(oda: OdaDurum | null): void {
    $('cv-giris').hidden = !!oda;
    $('cv-oda').hidden = !oda;
    if (!oda) return;
    $('cv-oda-kod').textContent = oda.kod;
    const oyuncular = $('cv-oyuncular');
    const ikon = ['i-alev', 'i-damla'];
    const rol = ['Kor', 'Damla'];
    let html = '';
    for (let i = 0; i < 2; i++) {
      const o = oda.oyuncular[i];
      const ben = i === oda.ben;
      const ik = `<span class="canli-rol ${i === 0 ? 'kor' : 'damla'}">${simge(ikon[i])}</span>`;
      if (o) {
        html += `<div class="canli-oyuncu${ben ? ' ben' : ''}">${ik}<div class="canli-oyuncu-yazi"><b>${this.kacis(o.ad)}</b><small>${rol[i]}${ben ? ' · sen' : ''}${o.ping ? ` · ${o.ping} ms` : ''}</small></div><span class="canli-hazir ${o.hazir ? 'evet' : ''}">${o.hazir ? 'Hazır' : 'Bekliyor'}</span></div>`;
      } else {
        html += `<div class="canli-oyuncu bos">${ik}<div class="canli-oyuncu-yazi"><b>Bekleniyor…</b><small>${rol[i]} · oda koduyla katıl</small></div></div>`;
      }
    }
    oyuncular.innerHTML = html;

    const secili = Math.max(0, Math.min(BOLUMLER.length - 1, oda.bolum || 0));
    const b = BOLUMLER[secili] ?? BOLUMLER[0];
    const benim = oda.oyuncular[oda.ben];
    const hazir = $('cv-hazir') as HTMLButtonElement;
    hazir.textContent = benim?.hazir ? 'Hazır değilim' : 'Hazırım';
    hazir.disabled = oda.oyuncular.length < 2;
    const basla = $('cv-basla') as HTMLButtonElement;
    const herkesHazir = oda.oyuncular.length === 2 && oda.oyuncular.every((x) => x.hazir);
    basla.disabled = !oda.sunucu || !herkesHazir;
    basla.title = oda.sunucu ? (herkesHazir ? '' : 'İki oyuncu da hazır olunca başlar') : 'Oyunu oda kurucusu başlatır';
    $('cv-bolum-bilgi').textContent = b
      ? `${oda.sunucu ? 'Bölüm seç' : 'Oda kurucusunun seçimi'} · ${secili + 1}. ${b.ad} (${zorluk(secili)})`
      : 'Bölüm seç';
    this.secimBoyat(secili);
    if (!oda.sunucu) basla.hidden = true; else basla.hidden = false;
  }

  private kacis(s: string): string {
    return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
  }

  private secimBoyat(secili: number): void {
    document.querySelectorAll<HTMLButtonElement>('#cv-bolumler [data-bolum]').forEach((b) => {
      b.classList.toggle('secili', Number(b.dataset.bolum) === secili);
    });
  }

  private bolumleriCiz(): void {
    const kap = $('cv-bolumler');
    const gruplar = new Map<string, { ad: string; liste: number[] }>();
    BOLUMLER.forEach((b, i) => {
      const bolge = bolumBolgesi(b.id);
      const id = bolge?.id ?? 'diger';
      if (!gruplar.has(id)) gruplar.set(id, { ad: bolge?.ad ?? 'Bölümler', liste: [] });
      gruplar.get(id)!.liste.push(i);
    });
    let html = '';
    for (const [, g] of gruplar) {
      html += `<div class="cv-grup"><p class="cv-grup-ad"><span>${this.kacis(g.ad)}</span><i>${g.liste.length} bölüm</i></p><div class="cv-grup-dugme">`;
      for (const i of g.liste) {
        const b = BOLUMLER[i];
        html += `<button class="cv-bolum" data-bolum="${i}" title="${this.kacis(b.ad)} · ${zorluk(i)}"><b>${i + 1}</b><span>${this.kacis(b.ad)}</span></button>`;
      }
      html += '</div></div>';
    }
    kap.innerHTML = html;
    kap.addEventListener('click', (e) => {
      const t = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-bolum]');
      if (!t) return;
      const oda = this.ag.oda;
      if (!oda) return;
      if (!oda.sunucu) { this.uyari('Bölümü oda kurucusu seçer.'); return; }
      this.ag.bolumSec(Number(t.dataset.bolum));
    });
  }
}
