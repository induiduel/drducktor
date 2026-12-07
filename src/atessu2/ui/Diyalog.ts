/**
 * Oyun içi diyalog ve tüccar arayüzü.
 *
 * - Konuşma kutusu (diyalog): alt ortada; konuşan adı, portre noktası, metin ve ilerleme düğmesi.
 * - Tüccar dükkânı: malzeme karşılığı iksir al/sat; çanta ve fiyatlar canlı güncellenir.
 * - Çeşme: tek düğme, canı doldurur.
 *
 * Bileşen saf DOM'dur; oyun mantığı `etkilesim.ts` ve `simya.ts`tedir. Arayüz yalnız çağırır.
 */
import { IKSIR_FIYAT, fiyatUygun, iksirAl, iksirSat, type Etkilesim } from '../etkilesim';
import { TARIFLER } from '../../services/masa/motor/atesSuSimya';
import { IKSIR_EN_COK, IKSIR_SIMGE, MALZEME_SIMGE, MALZEMELER, tezgahTarifleri, type Canta, type Envanter } from '../simya';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const malzemeYaz = (g: Envanter): string => Object.entries(g).map(([id, n]) => `${MALZEME_SIMGE[id] ?? '◆'}${MALZEMELER[id]?.ad ?? id}×${n}`).join(' · ') || 'yok';

export interface DiyalogEylem {
  /** konuşma/etkileşim başladığında oyun durur */
  basla?: () => void;
  /** kapandığında oyun sürer */
  bitir?: () => void;
  /** çantaya yazıldı (kayıt) */
  kaydet?: () => void;
  bildir?: (metin: string, ms: number) => void;
}

export class Diyalog {
  private readonly kok = $('diyalog');
  private readonly ad = $('diyalog-ad');
  private readonly metin = $('diyalog-metin');
  private readonly icerik = $('diyalog-icerik');
  private readonly ilerle = $<HTMLButtonElement>('diyalog-ilerle');
  private readonly kapat = $<HTMLButtonElement>('diyalog-kapat');
  private acik = false;
  /** açıkken oyunun duraklatıldığını main bilir */
  onKapan: (() => void) | null = null;

  constructor(private readonly canta: () => Canta, private readonly eylem: DiyalogEylem) {
    this.kapat.addEventListener('click', () => this.gizle());
    this.ilerle.addEventListener('click', () => this.gizle());
    window.addEventListener('keydown', (e) => {
      if (!this.acik) return;
      if (e.key === 'Escape' || e.key === 'e' || e.key === 'E' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.gizle(); }
    });
  }

  get gorunur(): boolean { return this.acik; }

  private ac(baslik: string, govde: string): void {
    if (!this.acik) this.eylem.basla?.();
    this.acik = true;
    this.ad.textContent = baslik;
    this.metin.textContent = govde;
    this.icerik.textContent = '';
    this.ilerle.hidden = false;
    this.kok.hidden = false;
    document.body.classList.add('diyalog-acik');
  }

  gizle(): void {
    if (!this.acik) return;
    this.acik = false;
    this.kok.hidden = true;
    document.body.classList.remove('diyalog-acik');
    this.eylem.bitir?.();
    this.onKapan?.();
  }

  /** tabela metni */
  tabela(ad: string, metin: string): void {
    this.ac('🪧 ' + ad, metin);
  }

  /** can çeşmesi onayı */
  cesme(e: Etkilesim, doldur: () => boolean): void {
    this.ac('⛲ ' + e.ad, e.tukendi ? 'Çeşme az önce boşaldı; birazdan yeniden dolar.' : 'Serin sular canını tazeler. İçmek ister misin?');
    this.icerik.textContent = '';
    this.ilerle.hidden = true;
    const d = document.createElement('div');
    d.className = 'diyalog-dugme';
    const b = document.createElement('button');
    b.className = 'dugme dugme-ana';
    b.textContent = e.tukendi ? 'Tamam' : 'Canı tazele';
    b.disabled = e.tukendi;
    b.addEventListener('click', () => {
      if (doldur()) { this.metin.textContent = 'Canın tazelendi!'; b.textContent = 'Tamam'; b.disabled = true; }
      else { this.metin.textContent = 'Canın zaten dolu.'; b.textContent = 'Tamam'; b.disabled = true; }
    });
    d.appendChild(b);
    this.icerik.appendChild(d);
  }

  /** tüccar dükkânı */
  tuccar(e: Etkilesim): void {
    this.ac('🛒 ' + e.ad, e.metin || 'Malzemelerini iksire çevir. Bol şans, yolcu!');
    this.ilerle.hidden = true;
    this.dukkanCiz(e);
  }

  private dukkanCiz(e: Etkilesim): void {
    const c = this.canta();
    this.icerik.textContent = '';
    // malzeme çubuğu
    const mal = document.createElement('p');
    mal.className = 'dukkan-malzeme';
    mal.innerHTML = `<b>Çantan:</b> ${malzemeYaz(c.malzeme)}`;
    this.icerik.appendChild(mal);

    const satilan = tezgahTarifleri().filter((t) => e.satilan.includes(t.id));
    const liste = document.createElement('div');
    liste.className = 'dukkan-liste';
    if (!satilan.length) { const p = document.createElement('p'); p.className = 'ayrinti'; p.textContent = 'Tüccarın rafı boş.'; liste.appendChild(p); }
    for (const t of satilan) {
      const fiyat = IKSIR_FIYAT[t.id];
      const sahip = c.iksir[t.id] ?? 0;
      const alinabilir = fiyatUygun(c, fiyat) && sahip < IKSIR_EN_COK;
      const satilabilir = sahip > 0;
      const kart = document.createElement('div');
      kart.className = 'dukkan-kart';
      const Bilgi = document.createElement('div');
      Bilgi.className = 'dukkan-bilgi';
      Bilgi.innerHTML = `<span class="dukkan-simge">${IKSIR_SIMGE[t.id] ?? '⚗️'}</span>
        <div><b>${t.ad}</b><small>${TARIFLER[t.id]?.aciklama ?? ''}</small>
        <em class="dukkan-fiyat">${malzemeYaz(fiyat)}</em></div>`;
      const dugmeler = document.createElement('div');
      dugmeler.className = 'dukkan-dugme';
      const al = document.createElement('button');
      al.className = 'dugme dugme-kucuk';
      al.textContent = `Al · ${sahip}/${IKSIR_EN_COK}`;
      al.disabled = !alinabilir;
      al.addEventListener('click', () => {
        if (iksirAl(c, t.id, IKSIR_EN_COK)) { this.eylem.kaydet?.(); this.eylem.bildir?.(`${t.ad} alındı`, 1200); this.dukkanCiz(e); }
      });
      const sat = document.createElement('button');
      sat.className = 'dugme dugme-kucuk dugme-sade';
      sat.textContent = 'Sat';
      sat.disabled = !satilabilir;
      sat.addEventListener('click', () => {
        const geri = iksirSat(c, t.id);
        if (geri) { this.eylem.kaydet?.(); this.eylem.bildir?.(`${t.ad} satıldı: ${malzemeYaz(geri)}`, 1400); this.dukkanCiz(e); }
      });
      dugmeler.append(al, sat);
      kart.append(Bilgi, dugmeler);
      liste.appendChild(kart);
    }
    this.icerik.appendChild(liste);
  }

  /** kısa konuşma balonu (diyalog kutusu olmadan, HUD üstünde) */
  fisilti(metin: string, ms = 2200): void {
    const b = $('fisilti');
    b.textContent = metin; b.hidden = false;
    b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
    clearTimeout(this.fisiltiZaman);
    this.fisiltiZaman = window.setTimeout(() => { b.hidden = true; }, ms);
  }
  private fisiltiZaman = 0;
}
