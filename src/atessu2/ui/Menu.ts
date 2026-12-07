/**
 * Açılış menüsü: dünya haritası (bölge ve duraklar), çanta (envanter), simya tezgâhı, ayarlar.
 * Yalnız menü açıkken çalışır (oyun döngüsünü etkilemez). Veri: harita.ts, simya.ts; kayıt main.ts'de.
 * Tasarım: kart tabanlı koyu kabuk; harita SVG'si harita.ts'te çizilir, burada yalnız yerleşim ve metin var.
 */
import { BOLUMLER } from '../levels';
import { TEST_BILGI, TEST_BOLUMLERI } from '../testBolumleri';
import { bolumBolgesi, haritaCiz, haritaDuzeni, type HaritaDurak } from '../harita';
import { HaritaSahne, type HaritaDurum } from '../render/HaritaSahne';
import { MALZEMELER, IKSIR_SIMGE, MALZEME_SIMGE, damit, damitilabilir, tezgahTarifleri, type Canta } from '../simya';

export interface MenuKayit { acik: number; sonuc: Record<string, { sure: number; elmas: number }>; canta: Canta }
export interface MenuOlay { oyna(i: number): void; oynaTest(i: number): void; kaydet(): void }

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const sureYaz = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const simgeSVG = (id: string, sinif = 'simge') => `<svg class="${sinif}" aria-hidden="true"><use href="#${id}" /></svg>`;

export class Menu {
  private secili = 0;
  /** sekme değişince ana girişe haber verir (çevrimiçi lobi tazelemesi) */
  onSekme: ((ad: string) => void) | null = null;

  private harita: HaritaSahne | null = null;
  private haritaHazir = false;
  private haritaYedek = false;
  private svg: SVGSVGElement | null = null;

  constructor(private readonly k: MenuKayit, private readonly o: MenuOlay) {
    document.querySelectorAll<HTMLButtonElement>('.sekmeler [data-sekme]').forEach((b) => b.addEventListener('click', () => this.sekmeAc(b.dataset.sekme!)));
    ($('db-oyna') as HTMLButtonElement).addEventListener('click', () => this.o.oyna(this.secili));
  }

  /** menüyü açarken: son açık durak seçilir, her şey yeniden çizilir */
  ac(sekme = 'harita', bolum?: number): void {
    this.secili = Math.max(0, Math.min(BOLUMLER.length - 1, bolum ?? Math.min(this.k.acik, BOLUMLER.length) - 1));
    this.sekmeAc(sekme);
  }

  private sekmeAc(ad: string): void {
    document.querySelectorAll<HTMLButtonElement>('.sekmeler [data-sekme]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.sekme === ad)));
    for (const p of ['harita', 'canta', 'tezgah', 'canli', 'test', 'ayar']) $('p-' + p).hidden = p !== ad;
    if (ad === 'harita') this.haritaCiz();
    if (ad === 'canta') this.cantaCiz();
    if (ad === 'tezgah') this.tezgahCiz();
    if (ad === 'test') this.testCiz();
    this.onSekme?.(ad);
    this.rozetler();
  }

  private rozetler(): void {
    const c = this.k.canta;
    const iksir = Object.values(c.iksir).reduce((a, b) => a + b, 0);
    const r1 = $('rozet-canta'); r1.hidden = iksir === 0; r1.textContent = String(iksir);
    const n = tezgahTarifleri().filter((t) => damitilabilir(c, t)).length;
    const r2 = $('rozet-tezgah'); r2.hidden = n === 0; r2.textContent = String(n);
  }

  /* ------------------------------ harita ------------------------------ */
  private haritaCiz(): void {
    const durum: HaritaDurum = {
      acik: this.k.acik,
      bitti: new Set(Object.keys(this.k.sonuc)),
      secili: this.secili,
      yildiz: (i) => (this.k.sonuc[BOLUMLER[i].id] ? this.yildiz(i) : undefined),
      bolumAd: (id) => BOLUMLER.find((b) => b.id === id)?.ad ?? id,
      sec: (i) => { this.secili = i; this.haritaCiz(); },
      oyna: (i) => this.o.oyna(i),
    };

    if (this.haritaYedek) { this.svgCiz(durum); return; }
    if (this.harita) {
      this.harita.guncelle(durum);
      this.durakBilgi(haritaDuzeni().duraklar);
      return;
    }
    if (this.haritaHazir) return;

    const kap = $('harita-kap');
    const canvas = $<HTMLCanvasElement>('harita');
    const kat = $('harita-duraklar');
    if (!kap || !canvas || !kat) { this.haritaYedek = true; this.svgCiz(durum); return; }

    this.haritaHazir = true;
    kap.classList.add('harita-pixi');
    const bitir = (): void => {
      const y = document.getElementById('harita-yukleniyor');
      if (y) { y.classList.add('kalkti'); window.setTimeout(() => y.remove(), 400); }
    };
    HaritaSahne.kur(kap, canvas, kat, durum)
      .then((s) => {
        if (this.haritaYedek) { s.yokEt(); return; }
        this.harita = s;
        s.guncelle(durum);
        this.durakBilgi(haritaDuzeni().duraklar);
        bitir();
      })
      .catch((e) => {
        console.error('Harita sahnesi kurulamadı, çizim yedeğine geçiliyor:', e);
        this.haritaYedek = true;
        kap.classList.remove('harita-pixi');
        canvas.remove();
        this.svgCiz(durum);
        bitir();
      });
  }

  /** WebGL yoksa eski SVG haritası: aynı veri, aynı erişilebilirlik. */
  private svgCiz(durum: HaritaDurum): void {
    const kap = $('harita-kap');
    if (!kap) return;
    if (!this.svg) {
      kap.textContent = '';
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg') as SVGSVGElement;
      svg.id = 'harita-svg';
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', 'Dünya haritası');
      svg.style.height = '100%';
      svg.style.display = 'block';
      kap.appendChild(svg);
      this.svg = svg;
      kap.classList.add('harita-yedek');
    }
    const sonuc = haritaCiz(this.svg, {
      acik: durum.acik, bitti: durum.bitti, secili: durum.secili,
      yildiz: durum.yildiz, bolumAd: durum.bolumAd, sec: durum.sec, oyna: durum.oyna,
    });
    const sec = sonuc.seciliDurak;
    if (sec) {
      requestAnimationFrame(() => {
        const oran = kap.clientHeight / 760;
        kap.scrollTo({ left: Math.max(0, sec.x * oran - kap.clientWidth / 2), behavior: 'smooth' });
      });
    }
    this.durakBilgi(sonuc.duraklar);
  }

  /* ------------------------------ test bölümleri ------------------------------ */
  private testCiz(): void {
    const kap = $('test-izgara');
    if (!kap || kap.childElementCount) return;
    const temaAd: Record<string, string> = { orman: 'Orman', magara: 'Mağara', kuru: 'Kuru', tapinak: 'Tapınak', karanlik: 'Karanlık' };
    const zorlukAd: Record<string, string> = { orta: 'Orta', zor: 'Zor', cokZor: 'Çok zor' };
    TEST_BOLUMLERI.forEach((b, i) => {
      const elmas = (b.harita.join('').match(/[rb]/g) ?? []).length;
      const bilgi = TEST_BILGI[i];
      const kart = document.createElement('article');
      kart.className = 'test-kart';
      kart.innerHTML = `
        <span class="test-no">${String(i + 1).padStart(2, '0')}</span>
        <div class="test-metin">
          <b>${b.ad}</b>
          <small>${temaAd[b.tema] ?? b.tema} · ${zorlukAd[bilgi.zorluk] ?? bilgi.zorluk} · ${elmas} elmas</small>
          <p>${b.hikaye || ''}</p>
        </div>
        <button class="dugme dugme-ana test-oyna" type="button"><span>Oyna</span><svg class="simge" aria-hidden="true"><use href="#i-basla" /></svg></button>`;
      kart.querySelector<HTMLButtonElement>('.test-oyna')!.addEventListener('click', () => this.o.oynaTest(i));
      kap.appendChild(kart);
    });
  }

  /** yıldız: bitirme 1, elmasların yarısı 2, hepsi 3 */
  private yildiz(i: number): number {
    const s = this.k.sonuc[BOLUMLER[i].id];
    if (!s) return 0;
    const duz = BOLUMLER[i].harita.join('');
    const top = duz.replace(/[^rbC]/g, '').length + duz.replace(/[^C]/g, '').length;
    return s.elmas >= top ? 3 : s.elmas * 2 >= top ? 2 : 1;
  }

  private durakBilgi(duraklar: HaritaDurak[]): void {
    const i = this.secili;
    const b = BOLUMLER[i];
    if (!b) return;
    const bolge = bolumBolgesi(b.id);
    const sec = duraklar[i];
    $('db-bolge').textContent = bolge ? bolge.ad : '';
    $('db-ad').textContent = `${i + 1}. ${b.ad}`;

    // yıldız göstergesi (yalnız tamamlanmış bölümde)
    const yildizKap = $('db-yildiz');
    yildizKap.textContent = '';
    const y = this.k.sonuc[b.id] ? this.yildiz(i) : 0;
    if (y) {
      for (let k = 0; k < 3; k++) {
        const span = document.createElement('span');
        span.innerHTML = simgeSVG('i-yildiz', 'simge' + (k < y ? ' dolu' : ''));
        yildizKap.appendChild(span.firstElementChild!);
      }
      yildizKap.setAttribute('aria-label', `${y} / 3 yıldız`);
    } else {
      yildizKap.removeAttribute('aria-label');
    }

    $('db-hikaye').textContent = bolge?.aciklama || b.hikaye || '';
    const s = this.k.sonuc[b.id];
    $('db-en').textContent = s ? `En iyi ${sureYaz(s.sure)} · ${s.elmas} elmas` : 'Henüz oynanmadı';
    $('db-en').hidden = false;

    // iksir seçimi: yalnız çantada iksir varsa
    const ik = $('db-iksir'); ik.textContent = '';
    const kap = $('db-iksir-kap');
    const c = this.k.canta;
    const ids = Object.keys(c.iksir);
    kap.hidden = ids.length === 0;
    if (ids.length) {
      const yok = document.createElement('button');
      yok.type = 'button';
      yok.textContent = 'İksirsiz';
      yok.className = c.secili ? '' : 'secik';
      yok.onclick = () => { c.secili = null; this.o.kaydet(); this.durakBilgi(duraklar); };
      ik.appendChild(yok);
      for (const id of ids) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = c.secili === id ? 'secik' : '';
        btn.textContent = `${IKSIR_SIMGE[id] ?? '⚗'} ${tezgahTarifleri().find((t) => t.id === id)?.ad ?? id} ×${c.iksir[id]}`;
        btn.onclick = () => { c.secili = id; this.o.kaydet(); this.durakBilgi(duraklar); };
        ik.appendChild(btn);
      }
    }

    const oyna = $('db-oyna') as HTMLButtonElement;
    const kilitli = i + 1 > this.k.acik;
    oyna.disabled = kilitli;
    oyna.querySelector('span')!.textContent = kilitli ? 'Kilitli' : s ? 'Yeniden oyna' : 'Oyna';
  }

  /* ------------------------------ çanta ------------------------------ */
  private cantaCiz(): void {
    const c = this.k.canta;
    const m = $('canta-malzeme'); m.textContent = '';
    const ayr = $('canta-ayrinti');
    ayr.textContent = 'Bir yuvaya dokun: ne işe yaradığını gör.';
    ayr.hidden = false;
    const ids = Object.keys(c.malzeme);
    if (!ids.length) m.innerHTML = '<p class="bos">Çanta boş. Sandıkları açın ve bölümleri bitirin.</p>';
    for (const id of ids) {
      const mz = MALZEMELER[id];
      if (!mz) continue;
      const y = this.yuva(MALZEME_SIMGE[id] ?? '◆', c.malzeme[id], mz.ad, mz.nadirlik === 'nadir');
      y.onclick = () => { ayr.textContent = `${mz.ad}: ${mz.aciklama}`; };
      m.appendChild(y);
    }
    const ik = $('canta-iksir'); ik.textContent = '';
    const iksirler = Object.keys(c.iksir);
    if (!iksirler.length) ik.innerHTML = '<p class="bos">Henüz iksir yok. Simya tezgâhında damıtın.</p>';
    for (const id of iksirler) {
      const t = tezgahTarifleri().find((x) => x.id === id);
      const y = this.yuva(IKSIR_SIMGE[id] ?? '⚗', c.iksir[id], t?.ad ?? id, c.secili === id);
      y.onclick = () => {
        c.secili = c.secili === id ? null : id;
        this.o.kaydet();
        this.cantaCiz();
        ayr.textContent = `${t?.ad}: ${t?.aciklama}${c.secili === id ? ' — sıradaki bölümde içilecek.' : ''}`;
      };
      ik.appendChild(y);
    }
  }

  private yuva(simge: string, n: number, ad: string, vurgu: boolean): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'yuva' + (vurgu ? ' vurgu' : '');
    b.innerHTML = '<span class="simge-esya"></span><span class="adet"></span><span class="yad"></span>';
    b.querySelector('.simge-esya')!.textContent = simge;
    b.querySelector('.adet')!.textContent = '×' + n;
    b.querySelector('.yad')!.textContent = ad;
    return b;
  }

  /* ------------------------------ simya tezgâhı ------------------------------ */
  private tezgahCiz(): void {
    const c = this.k.canta;
    const kap = $('tarifler'); kap.textContent = '';
    for (const t of tezgahTarifleri()) {
      const olur = damitilabilir(c, t);
      const kart = document.createElement('div');
      kart.className = 'tarif' + (olur ? ' olur' : '');
      const girdiler = Object.entries(t.girdi).map(([id, n]) => {
        const var_ = c.malzeme[id] || 0;
        return `<span class="girdi${var_ >= n ? ' tamam' : ''}">${MALZEME_SIMGE[id] ?? '◆'} ${MALZEMELER[id]?.ad ?? id} <b>${var_}/${n}</b></span>`;
      }).join('');
      kart.innerHTML = `<div class="t-bas"><span class="t-simge"></span><span class="t-ad"></span><span class="t-var"></span></div><p class="t-acik"></p><div class="t-girdi">${girdiler}</div>`;
      kart.querySelector('.t-simge')!.textContent = IKSIR_SIMGE[t.id] ?? '⚗';
      kart.querySelector('.t-ad')!.textContent = t.ad;
      kart.querySelector('.t-var')!.textContent = c.iksir[t.id] ? `çantada ×${c.iksir[t.id]}` : '';
      kart.querySelector('.t-acik')!.textContent = t.aciklama;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dugme' + (olur ? ' dugme-ana' : '');
      btn.disabled = !olur;
      btn.textContent = olur ? 'Damıt' : 'Malzeme eksik';
      btn.onclick = () => {
        if (!damit(c, t.id)) return;
        this.o.kaydet();
        const kz = $('kazan');
        kz.classList.remove('kaynar');
        void kz.offsetWidth;
        kz.classList.add('kaynar');
        this.tezgahCiz();
        this.rozetler();
      };
      kart.appendChild(btn);
      kap.appendChild(kart);
    }
  }
}
