/**
 * Açılış menüsü: dünya haritası (bölge ve duraklar), çanta (envanter), simya tezgâhı, ayarlar.
 * Yalnız menü açıkken çalışır (oyun döngüsünü etkilemez). Veri: harita.ts, simya.ts; kayıt main.ts'de.
 * Tasarım: kart tabanlı koyu kabuk; harita SVG'si harita.ts'te çizilir, burada yalnız yerleşim ve metin var.
 */
import { BOLUMLER } from '../levels';
import { TEST_BILGI, TEST_BOLUMLERI } from '../testBolumleri';
import { HARITA_BOLGELERI, bolumBolgesi, haritaCiz, haritaDuzeni, type HaritaDurak } from '../harita';
import { HaritaSahne, type HaritaDurum } from '../render/HaritaSahne';
import { MALZEMELER, damit, damitilabilir, tezgahTarifleri, type Canta } from '../simya';

export interface MenuKayit { acik: number; sonuc: Record<string, { sure: number; elmas: number }>; canta: Canta }
export interface MenuOlay { oyna(i: number): void; oynaTest(i: number): void; kaydet(): void; atolye(): void }

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const sureYaz = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const simgeSVG = (id: string, sinif = 'simge') => `<svg class="${sinif}" aria-hidden="true"><use href="#${id}" /></svg>`;

/** malzeme ve iksirlerin çizilmiş simgeleri (emoji yerine aynı çizgi dilinde) */
const IKSIR_IKON: Record<string, string> = { tasDeri: 'i-kalkan', tuyHafifligi: 'i-tuy', arinma: 'i-yaprak', cifteSes: 'i-ekho', altinYonca: 'i-yonca' };
const MALZEME_IKON: Record<string, string> = { korTozu: 'i-alev', ciy: 'i-damla', catlakToprak: 'i-toprak', yankiKristali: 'i-kristal', yonca: 'i-yonca' };
const esyaIkon = (id: string, iksir: boolean): string =>
  (iksir ? IKSIR_IKON[id] : MALZEME_IKON[id]) ?? (iksir ? 'i-iksir' : 'i-elmas');

/** alt sayfaların ortak başlıkları (üst başlık yok: başlık kendi ağırlığını taşır) */
const SAYFALAR: Record<string, { ad: string; aciklama: string }> = {
  harita: { ad: 'Harita', aciklama: '5 bölge, 50 durak. Kaldığın yerden devam et.' },
  canta: { ad: 'Çanta', aciklama: 'Topladığın malzemeler ve damıttığın iksirler.' },
  tezgah: { ad: 'Simya', aciklama: 'Malzemeleri iksire dönüştür; bir sonraki bölüme güçlü başla.' },
  canli: { ad: 'Çevrimiçi', aciklama: 'Oda kur ya da kodla katıl; aynı bölümü iki kişi oynayın.' },
  test: { ad: 'Bulmaca odaları', aciklama: 'İki kişilik akıl oyunları. Hepsi açık; ilerlemeye sayılmaz.' },
  ayar: { ad: 'Ayarlar', aciklama: 'Kontroller, görünüm ve nasıl oynanır.' },
};

export class Menu {
  private secili = 0;
  /** sekme değişince ana girişe haber verir (çevrimiçi lobi tazelemesi) */
  onSekme: ((ad: string) => void) | null = null;

  private suAn = 'ana';
  private harita: HaritaSahne | null = null;
  private haritaHazir = false;
  private haritaYedek = false;
  private svg: SVGSVGElement | null = null;

  constructor(private readonly k: MenuKayit, private readonly o: MenuOlay) {
    document.querySelectorAll<HTMLButtonElement>('[data-sekme]').forEach((b) => b.addEventListener('click', () => this.sekmeAc(b.dataset.sekme!)));
    ($('db-oyna') as HTMLButtonElement).addEventListener('click', () => this.o.oyna(this.secili));
    $('sayfa-geri').addEventListener('click', () => this.sekmeAc('ana'));
    $('ana-devam').addEventListener('click', () => this.devam());
    $('ana-canli').addEventListener('click', () => this.sekmeAc('canli'));
    $('ana-atolye').addEventListener('click', () => this.o.atolye());
    $('ana-yardim').addEventListener('click', () => {
      this.sekmeAc('ayar');
      requestAnimationFrame(() => document.querySelector('.ayar-kart.bilgi')?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
    });
    // Esc: alt sayfadayken ana menüye dön (oyun duraklatması menü açıkken çalışmaz)
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || $('menu').hidden) return;
      if (this.suAn === 'ana') return;
      e.preventDefault();
      this.sekmeAc('ana');
    });
  }

  /** menüyü açarken: son açık durak seçilir, her şey yeniden çizilir */
  ac(sekme = 'ana', bolum?: number): void {
    this.secili = Math.max(0, Math.min(BOLUMLER.length - 1, bolum ?? Math.min(this.k.acik, BOLUMLER.length) - 1));
    this.sekmeAc(sekme);
  }

  private sekmeAc(ad: string): void {
    const hedef = ad === 'ana' || SAYFALAR[ad] ? ad : 'ana';
    this.suAn = hedef;
    $('menu').dataset.sayfa = hedef;
    for (const p of ['ana', 'harita', 'canta', 'tezgah', 'canli', 'test', 'ayar']) $('p-' + p).hidden = p !== hedef;
    const sayfa = hedef !== 'ana';
    $('sayfa-bas').hidden = !sayfa;
    if (sayfa) {
      const s = SAYFALAR[hedef];
      $('sayfa-ad').textContent = s.ad;
      $('sayfa-aciklama').textContent = s.aciklama;
      $('sayfa-bas-sag').textContent = this.sayfaSag(hedef);
      requestAnimationFrame(() => $<HTMLElement>('sayfa-ad').focus({ preventScroll: true }));
    }
    if (hedef === 'harita') this.haritaCiz();
    if (hedef === 'canta') this.cantaCiz();
    if (hedef === 'tezgah') this.tezgahCiz();
    if (hedef === 'test') this.testCiz();
    if (hedef === 'ana') this.anaCiz();
    this.onSekme?.(hedef);
    this.rozetler();
  }

  /** ana menüdeki "Devam et": haritayı sıradaki bölümde açar */
  private devam(): void {
    this.secili = this.devamIndeksi();
    this.sekmeAc('harita');
    requestAnimationFrame(() => {
      const b = $<HTMLButtonElement>('db-oyna');
      if (b && !b.disabled) b.focus({ preventScroll: true });
    });
  }

  private devamIndeksi(): number {
    return Math.max(0, Math.min(BOLUMLER.length - 1, Math.min(this.k.acik, BOLUMLER.length) - 1));
  }

  private tamamlanan(): number {
    const idler = new Set(BOLUMLER.map((b) => b.id));
    return Object.keys(this.k.sonuc).filter((id) => idler.has(id)).length;
  }

  private sayfaSag(ad: string): string {
    if (ad === 'harita') return `${this.tamamlanan()} / ${BOLUMLER.length}`;
    if (ad === 'canta') {
      const c = this.k.canta;
      const m = Object.values(c.malzeme).reduce((a, b) => a + b, 0);
      const i = Object.values(c.iksir).reduce((a, b) => a + b, 0);
      return `${m} malzeme · ${i} iksir`;
    }
    if (ad === 'tezgah') return `${tezgahTarifleri().filter((t) => damitilabilir(this.k.canta, t)).length} tarif hazır`;
    if (ad === 'test') return `${TEST_BOLUMLERI.length} oda`;
    return '';
  }

  /** ana menü: ilerleme, sıradaki bölüm ve rozetler */
  private anaCiz(): void {
    const i = this.devamIndeksi();
    const b = BOLUMLER[i];
    const bolge = b ? bolumBolgesi(b.id) : null;
    const tam = this.tamamlanan();
    const hepsi = tam >= BOLUMLER.length;
    $('ana-devam-yazi').textContent = hepsi ? 'Haritayı aç' : 'Devam et';
    $('ana-devam-alt').textContent = hepsi
      ? 'Tüm bölümler tamam'
      : `Bölüm ${i + 1}${bolge ? ` · ${bolge.ad}` : ''}`;
    $('ana-harita-yan').textContent = `${tam} / ${BOLUMLER.length}`;
    $('ana-test-yan').textContent = `${TEST_BOLUMLERI.length} oda`;
    $('ana-harita-alt').textContent = hepsi ? 'Bütün bölgeler tamam' : bolge ? `Sıradaki: ${bolge.ad}` : '5 bölge · 50 durak';
    // bölge şeridi: her bölge bir dilim, tamamlanan pay bölgenin kendi rengiyle dolar
    const bitti = new Set(Object.keys(this.k.sonuc));
    $('ana-bolgeler').innerHTML = HARITA_BOLGELERI.map((bg) => {
      const n = bg.bolumler.filter((id) => bitti.has(id)).length;
      const etkin = bolge?.id === bg.id && !hepsi;
      return `<i class="${etkin ? 'etkin' : ''}" style="--renk:${bg.vurgu};--pay:${(n / bg.bolumler.length) * 100}%" title="${bg.ad}: ${n}/${bg.bolumler.length}"><u></u></i>`;
    }).join('');
  }

  private rozetler(): void {
    const c = this.k.canta;
    const malzeme = Object.values(c.malzeme).reduce((a, b) => a + b, 0);
    const iksir = Object.values(c.iksir).reduce((a, b) => a + b, 0);
    $('ana-canta-yan').textContent = iksir ? `${iksir} iksir` : malzeme ? `${malzeme} malzeme` : 'Boş';
    const n = tezgahTarifleri().filter((t) => damitilabilir(c, t)).length;
    $('ana-tezgah-yan').textContent = n ? `${n} hazır` : 'Tarifler';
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
    const temaAd: Record<string, string> = { orman: 'Orman', magara: 'Mağara', kuru: 'Kuru vadi', tapinak: 'Tapınak', karanlik: 'Karanlık' };
    const zorluklar: { id: string; ad: string; seviye: number }[] = [
      { id: 'orta', ad: 'Orta', seviye: 1 }, { id: 'zor', ad: 'Zor', seviye: 2 }, { id: 'cokZor', ad: 'Çok zor', seviye: 3 },
    ];
    const zor = (id: string) => zorluklar.find((z) => z.id === id) ?? { id, ad: id, seviye: 1 };

    TEST_BOLUMLERI.forEach((b, i) => {
      const elmas = (b.harita.join('').match(/[rb]/g) ?? []).length;
      const bilgi = TEST_BILGI[i];
      const z = zor(bilgi.zorluk);
      // bütün kart tek düğmedir: geniş dokunma hedefi, klavyeyle Enter
      const kart = document.createElement('button');
      kart.type = 'button';
      kart.className = 'test-kart';
      kart.dataset.zorluk = z.id;
      kart.dataset.tema = b.tema;
      kart.setAttribute('aria-label', `${i + 1}. ${b.ad}, ${z.ad}, ${temaAd[b.tema] ?? b.tema}: oyna`);
      kart.innerHTML = `
        <span class="test-ust">
          <span class="test-no">${String(i + 1).padStart(2, '0')}</span>
          <span class="test-zorluk" data-seviye="${z.seviye}"><i></i><i></i><i></i><em>${z.ad}</em></span>
        </span>
        <b class="test-ad"></b>
        <span class="test-ipucu"></span>
        <span class="test-alt">
          <span class="test-tema"><i></i>${temaAd[b.tema] ?? b.tema}</span>
          <span class="test-elmas">${simgeSVG('i-elmas')}${elmas}</span>
          <span class="test-git">Oyna${simgeSVG('i-basla')}</span>
        </span>`;
      kart.querySelector('.test-ad')!.textContent = b.ad;
      kart.querySelector('.test-ipucu')!.textContent = b.hikaye || '';
      kart.addEventListener('click', () => this.o.oynaTest(i));
      kap.appendChild(kart);
    });

    // zorluk süzgeci: tek satır çip; seçim kartları gizler, sıra numaraları değişmez
    const suz = $('test-suzgec');
    const sec = (id: string): void => {
      suz.querySelectorAll<HTMLButtonElement>('button').forEach((d) => d.setAttribute('aria-pressed', String(d.dataset.z === id)));
      kap.querySelectorAll<HTMLElement>('.test-kart').forEach((k) => { k.hidden = id !== 'hepsi' && k.dataset.zorluk !== id; });
      kap.scrollTop = 0;
    };
    const cip = (id: string, ad: string, n: number): void => {
      const d = document.createElement('button');
      d.type = 'button';
      d.className = 'cip';
      d.dataset.z = id;
      d.innerHTML = `<span></span><b>${n}</b>`;
      d.querySelector('span')!.textContent = ad;
      d.addEventListener('click', () => sec(id));
      suz.appendChild(d);
    };
    cip('hepsi', 'Hepsi', TEST_BOLUMLERI.length);
    for (const z of zorluklar) {
      const n = TEST_BILGI.filter((t) => t.zorluk === z.id).length;
      if (n) cip(z.id, z.ad, n);
    }
    sec('hepsi');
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
        const ad = tezgahTarifleri().find((t) => t.id === id)?.ad ?? id;
        btn.innerHTML = `${simgeSVG(esyaIkon(id, true))}<span>${ad} ×${c.iksir[id]}</span>`;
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
    ayr.hidden = !Object.keys(c.malzeme).length && !Object.keys(c.iksir).length;
    const ids = Object.keys(c.malzeme);
    if (!ids.length) m.innerHTML = `<div class="bos">${simgeSVG('i-sandik')}<b>Çanta boş</b><span>Bölümlerdeki sandıkları açın; her bölüm sonu da malzeme verir.</span></div>`;
    for (const id of ids) {
      const mz = MALZEMELER[id];
      if (!mz) continue;
      const y = this.yuva(esyaIkon(id, false), c.malzeme[id], mz.ad, mz.nadirlik === 'nadir');
      y.onclick = () => { ayr.textContent = `${mz.ad}: ${mz.aciklama}`; };
      m.appendChild(y);
    }
    const ik = $('canta-iksir'); ik.textContent = '';
    const iksirler = Object.keys(c.iksir);
    if (!iksirler.length) ik.innerHTML = `<div class="bos">${simgeSVG('i-iksir')}<b>Henüz iksir yok</b><span>Malzeme toplayınca simya tezgâhında damıtabilirsin.</span></div>`;
    for (const id of iksirler) {
      const t = tezgahTarifleri().find((x) => x.id === id);
      const y = this.yuva(esyaIkon(id, true), c.iksir[id], t?.ad ?? id, c.secili === id);
      y.onclick = () => {
        c.secili = c.secili === id ? null : id;
        this.o.kaydet();
        this.cantaCiz();
        ayr.textContent = `${t?.ad}: ${t?.aciklama}${c.secili === id ? ' — sıradaki bölümde içilecek.' : ''}`;
      };
      ik.appendChild(y);
    }
  }

  private yuva(ikon: string, n: number, ad: string, vurgu: boolean): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'yuva' + (vurgu ? ' vurgu' : '');
    b.innerHTML = '<span class="simge-esya"></span><span class="adet"></span><span class="yad"></span>';
    b.querySelector('.simge-esya')!.innerHTML = simgeSVG(ikon);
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
        return `<span class="girdi${var_ >= n ? ' tamam' : ''}">${simgeSVG(esyaIkon(id, false))} ${MALZEMELER[id]?.ad ?? id} <b>${var_}/${n}</b></span>`;
      }).join('');
      kart.innerHTML = `<div class="t-bas"><span class="t-simge"></span><span class="t-ad"></span><span class="t-var"></span></div><p class="t-acik"></p><div class="t-girdi">${girdiler}</div>`;
      kart.querySelector('.t-simge')!.innerHTML = simgeSVG(esyaIkon(t.id, true));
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
