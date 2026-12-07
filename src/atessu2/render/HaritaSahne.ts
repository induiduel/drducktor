/**
 * HaritaSahne — Ateş ve Su 2 dünya haritası, PixiJS ile.
 *
 * Kuş bakışı bir diorama: her bölge, uçurumu ve gölgesiyle boşlukta süzen bir ada; adınin doğa biçimine
 * uygun bir yer işareti ada üzerinde yükselir. Kamera seçilen durağa yumuşakça süzülür, sürükleyerek
 * gezilir, tekerlek/iki parmakla yakınlaşılır. Uzak dağlar, bulutlar ve ön plan silüetleri farklı hızda
 * kayarak gerçek bir dünya hissi verir.
 *
 * Menü kapalıyken ticker durur; doku ve sahne yalnız bir kez kurulur. Etkileşim için tuvalin üstünde
 * erişilebilir düğmeler durur (klavye ve ekran okuyucu); görsel iş Pixi'de kalır.
 */
import { Application, CanvasSource, Container, Graphics, Sprite, Text, Texture, TilingSprite } from 'pixi.js';
import { HARITA_BOLGELERI, haritaDuzeni, type BolgeAlan, type HaritaBolge, type HaritaDurak } from '../harita';
import {
  ADA_ALT, ADA_UST, ADA_YUK, BOLGE_PALET, NISAN_TABAN,
  adaTuvasi, bolgeSimgeTuvasi, bulutTuvasi, gokTuvasi, isimaTuvasi, kaideTuvasi, karTuvasi,
  kilitTuvasi, kivilcimTuvasi, kusTuvasi, noktaTuvasi, onayTuvasi, onPlanTuvasi, pusulaTuvasi, seciliHalkaTuvasi,
  unvanTuvasi, uzakDagTuvasi, vinyetTuvasi, yaprakTuvasi, yildizTuvasi, yerIsaretiTuvasi,
} from './HaritaDoku';

export interface HaritaDurum {
  /** kaç durak açık: i + 1 <= acik ise oynanabilir */
  acik: number;
  /** tamamlanmış durakların bölüm kimlikleri */
  bitti: Set<string>;
  /** seçili durağın sırası */
  secili: number;
  yildiz: (i: number) => number | undefined;
  bolumAd: (id: string) => string;
  sec: (i: number) => void;
  oyna: (i: number) => void;
}

interface Parcacik {
  s: Sprite; x: number; y: number; vx: number; vy: number; faz: number; tur: 'isik' | 'yol' | 'kar';
  x0: number; x1: number;
}

interface DurakGorunum {
  kap: Container; bob: Container;
  kaide: Sprite; ic: Graphics; halka: Graphics; secHalka: Sprite;
  yazi: Text; ikon: Sprite; yildiz: Text; isima: Sprite;
  dugme: HTMLButtonElement; faz: number;
}

interface BolgeGorunum {
  alan: BolgeAlan; sis: Container; sisYazi: Text; hedefSis: number; nisan: Sprite; isik: Sprite;
}

const SISE_YA = 0.9;

export class HaritaSahne {
  private readonly app = new Application();
  private readonly kok = new Container();
  private readonly dunya = new Container();
  private readonly adaKat = new Container();
  private readonly nisanKat = new Container();
  private readonly yolKat = new Container();
  private readonly durakKat = new Container();
  private readonly parcacikKat = new Container();
  private readonly onKat = new Container();
  private readonly sisKat = new Container();
  private readonly pencereKat = new Container();
  private readonly baslikKat = new Container();
  private readonly onPencere = new Container();
  private readonly arka = new Container();

  private readonly dokuListesi: Texture[] = [];
  private readonly kaynakListesi: CanvasSource[] = [];
  private readonly duraklar: HaritaDurak[] = [];
  private readonly durakGorunum: DurakGorunum[] = [];
  private readonly bolgeler: BolgeGorunum[] = [];
  private readonly parcaciklar: Parcacik[] = [];
  private readonly kuslar: { s: Sprite; x: number; y: number; hiz: number; faz: number }[] = [];
  private readonly yolIsik: Sprite[] = [];
  private readonly yildizDok: Texture[] = [];
  private readonly gozlemciler: MutationObserver[] = [];
  private readonly temizle: (() => void)[] = [];
  private readonly baslikDokular = new Map<string, { doku: Texture; w: number }>();
  private readonly baslik = new Sprite();
  private readonly baslikSimge = new Sprite();
  private aktifBaslik = '';

  private durum: HaritaDurum;
  private yolNoktalar: { x: number; y: number }[] = [];
  private seciliYol: { x: number; y: number }[] = [];

  private gen = 0;
  private w = 1;
  private h = 1;
  private dpr = 1;
  private olcek = 1.5;

  private camX = 0;
  private camY = 470;
  private hedefX = 0;
  private zoom = 1;
  private taban = 1;
  private zaman = 0;
  private sonSecili = -1;
  /** yolu en son hangi açık-durak sayısıyla çizdik (seçim değişince yolu yeniden kurmayız) */
  private sonYolAcik = -1;
  /** erişilebilir düğmelerin son yazılan ekran konumları: kamera dururken DOM'a hiç yazılmaz */
  private dugmeX = new Float32Array(0);
  private dugmeY = new Float32Array(0);
  private dugmeGorunur = new Uint8Array(0);
  private dugmeCamX = NaN;
  private dugmeCamY = NaN;
  private dugmeZoom = NaN;
  private dugmeW = -1;
  private dugmeH = -1;
  private sisIlk = true;
  private gorunur = true;
  private yok = false;
  private basla = 0;

  // sürükleme / yakınlaştırma
  private basilan = new Map<number, { x: number; y: number }>();
  private surukle: { x: number; camX: number; tasindi: boolean } | null = null;
  private sonTik = { t: 0, i: -1 };
  private tutamaclar: { tip: string; fn: EventListener }[] = [];

  private constructor(
    private readonly kap: HTMLElement,
    private readonly canvas: HTMLCanvasElement,
    private readonly durakKatDOM: HTMLElement,
    durum: HaritaDurum,
  ) {
    this.durum = durum;
    this.dunya.addChild(this.adaKat, this.nisanKat, this.yolKat, this.durakKat, this.parcacikKat, this.sisKat, this.onKat);
    this.kok.addChild(this.arka, this.dunya, this.onPencere, this.pencereKat, this.baslikKat);
  }

  /** WebGL bağlamını açar, bütün dokuları pişirir ve haritayı kurar. */
  static async kur(kap: HTMLElement, canvas: HTMLCanvasElement, durakKat: HTMLElement, durum: HaritaDurum): Promise<HaritaSahne> {
    const s = new HaritaSahne(kap, canvas, durakKat, durum);
    await s.baslat();
    return s;
  }

  private async baslat(): Promise<void> {
    const r = this.kap.getBoundingClientRect();
    this.w = Math.max(160, r.width || 800);
    this.h = Math.max(140, r.height || 500);
    this.dpr = Math.min(2.25, window.devicePixelRatio || 1);
    this.olcek = Math.min(1.5, Math.max(1.2, this.dpr * 0.8));
    await this.app.init({
      canvas: this.canvas,
      width: this.w,
      height: this.h,
      resolution: Math.min(2, this.dpr),
      autoDensity: true,
      antialias: true,
      background: 0x070b14,
      backgroundAlpha: 1,
      preference: ['webgl', 'webgpu'],
      powerPreference: 'high-performance',
      autoStart: false,
      sharedTicker: false,
      preserveDrawingBuffer: false,
    });
    this.app.stage.addChild(this.kok);
    try { await document.fonts.ready; } catch { /* eski tarayıcı */ }
    this.dokulariKur();
    this.sahnedekiKur();
    this.kamerayiKur();
    this.girdiyiBagla();
    this.gorunurluguBagla();
    this.guncelle(this.durum);
    this.app.ticker.add(this.adim);
    this.app.ticker.maxFPS = 60;
    this.gorunurKontrol();
    this.adim();
    this.basla = performance.now();
    // bütün dokuları ve ilk kareyi yükleme ekranı AÇIKKEN hazırla: shader/doku yüklemesi
    // harita göründükten sonra 0.3–0.5 sn'lik donma olarak hissedilmesin.
    try {
      const dokuSistemi = this.app.renderer.texture as unknown as { initSource?: (k: CanvasSource) => void };
      for (const kaynak of this.kaynakListesi) dokuSistemi.initSource?.(kaynak);
      this.app.render();
      this.app.render();
    } catch { /* çizici hazır değilse normal ilk kareye bırak */ }
  }

  /* ───────────────────────────── dokular ───────────────────────────── */

  private doku(cv: HTMLCanvasElement, tekrar = false): Texture {
    // CanvasSource kurulurken tuvali yeniden boyutlandırıp TEMİZLEYEBİLİR (kayan nokta yuvarlaması yüzünden
    // aynı ölçüye atama bile bitmap'i sıfırlar). Bu yüzden pikselleri önce kopyala, kaynak kurulduktan sonra geri yaz.
    const kopya = document.createElement('canvas');
    kopya.width = cv.width; kopya.height = cv.height;
    kopya.getContext('2d')!.drawImage(cv, 0, 0);
    const kaynak = new CanvasSource({
      resource: cv,
      resolution: this.olcek,
      autoGenerateMipmaps: true,
      scaleMode: 'linear',
      addressMode: tekrar ? 'repeat' : 'clamp-to-edge',
    });
    const c = cv.getContext('2d')!;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cv.width, cv.height);
    c.drawImage(kopya, 0, 0, cv.width, cv.height);
    kopya.width = 0; kopya.height = 0;
    this.kaynakListesi.push(kaynak);
    const t = new Texture({ source: kaynak });
    this.dokuListesi.push(t);
    return t;
  }

  private dokulariKur(): void {
    const o = this.olcek;
    this.dokular.gok = this.doku(gokTuvasi(512, 320, o));
    this.dokular.dagUzak = this.doku(uzakDagTuvasi(1024, 360, o, 7, '#232c40', '#4a5a74', true), true);
    this.dokular.dagYakin = this.doku(uzakDagTuvasi(1024, 330, o, 19, '#151a26', '#39445c', true), true);
    this.dokular.bulut = this.doku(bulutTuvasi(1024, 300, o, 33, '#c9d6e6', 24), true);
    this.dokular.bulutAlt = this.doku(bulutTuvasi(1024, 300, o, 71, '#8aa0b8', 22), true);
    this.dokular.sis = this.doku(bulutTuvasi(512, 256, o, 51, '#b6c4cc', 18), true);
    this.dokular.onPlan = this.doku(onPlanTuvasi(1024, 280, o, 13), true);
    this.dokular.kaide = this.doku(kaideTuvasi(o));
    this.dokular.secilen = this.doku(seciliHalkaTuvasi(o));
    this.dokular.isima = this.doku(isimaTuvasi(o));
    this.dokular.kilit = this.doku(kilitTuvasi(o));
    this.dokular.onay = this.doku(onayTuvasi(o));
    this.dokular.yildiz = this.doku(yildizTuvasi(o));
    this.dokular.nokta = this.doku(noktaTuvasi(o));
    this.dokular.yaprak = this.doku(yaprakTuvasi(o));
    this.dokular.kar = this.doku(karTuvasi(o));
    this.dokular.kivilcim = this.doku(kivilcimTuvasi(o));
    this.dokular.kus = this.doku(kusTuvasi(o));
    this.dokular.vinyet = this.doku(vinyetTuvasi(512, 320, o));
    this.dokular.pusula = this.doku(pusulaTuvasi(o));
    for (const g of ['orman', 'vadi', 'magara', 'bataklik', 'ocak', 'zirve'] as const) {
      this.dokular.simge = this.dokular.simge ?? {};
      this.dokular.simge[g] = this.doku(bolgeSimgeTuvasi(g, o));
    }
    // her bölgenin adası, yer işareti ve tabelası
    for (const a of HARITA_BOLGELERI) { this.bolgeDokusu.set(a.id, {}); }
  }

  private readonly dokular: {
    gok?: Texture; dagUzak?: Texture; dagYakin?: Texture; bulut?: Texture; bulutAlt?: Texture;
    sis?: Texture; onPlan?: Texture; kaide?: Texture; secilen?: Texture; isima?: Texture;
    kilit?: Texture; onay?: Texture; yildiz?: Texture; nokta?: Texture; yaprak?: Texture;
    kar?: Texture; kivilcim?: Texture; kus?: Texture; vinyet?: Texture; pusula?: Texture;
    simge?: Record<string, Texture>;
  } = {};

  private readonly bolgeDokusu = new Map<string, { ada?: Texture; nisan?: Texture; unvan?: Texture }>();

  private sahnedeki = {
    gok: null as Sprite | null, dagUzak: null as TilingSprite | null, dagYakin: null as TilingSprite | null,
    bulut: null as TilingSprite | null, bulutAlt: null as TilingSprite | null, onPlan: null as TilingSprite | null,
    vinyet: null as Sprite | null, gunes: null as Sprite | null, ay: null as Sprite | null,
    pusula: null as Sprite | null,
  };

  /* ───────────────────────────── sahne ───────────────────────────── */

  private sahnedekiKatman(): void {
    // ekran uzayı: gökyüzü ve paralaks
    const gok = new Sprite(this.dokular.gok!);
    gok.anchor.set(0, 0);
    this.arka.addChild(gok);
    this.sahnedeki.gok = gok;

    const gunes = new Sprite(this.dokular.isima!);
    gunes.tint = 0xffc786; gunes.anchor.set(0.5); gunes.blendMode = 'add'; gunes.alpha = 0.2;
    this.arka.addChild(gunes);
    this.sahnedeki.gunes = gunes;

    const ay = new Sprite(this.dokular.isima!);
    ay.tint = 0x9fc8ff; ay.anchor.set(0.5); ay.blendMode = 'add'; ay.alpha = 0.14;
    this.arka.addChild(ay);
    this.sahnedeki.ay = ay;

    const dagUzak = new TilingSprite({ texture: this.dokular.dagUzak!, width: this.w, height: 400 });
    const dagYakin = new TilingSprite({ texture: this.dokular.dagYakin!, width: this.w, height: 400 });
    dagUzak.alpha = 0.55; dagYakin.alpha = 0.85;
    this.arka.addChild(dagUzak, dagYakin);
    this.sahnedeki.dagUzak = dagUzak; this.sahnedeki.dagYakin = dagYakin;

    const bulut = new TilingSprite({ texture: this.dokular.bulut!, width: this.w, height: 300 });
    const bulutAlt = new TilingSprite({ texture: this.dokular.bulutAlt!, width: this.w, height: 300 });
    bulut.alpha = 0.32; bulutAlt.alpha = 0.42;
    this.arka.addChild(bulut, bulutAlt);
    this.sahnedeki.bulut = bulut; this.sahnedeki.bulutAlt = bulutAlt;

    const onPlan = new TilingSprite({ texture: this.dokular.onPlan!, width: this.w, height: 260 });
    onPlan.alpha = 0.94;
    this.onPencere.addChild(onPlan);
    this.sahnedeki.onPlan = onPlan;

    const vinyet = new Sprite(this.dokular.vinyet!);
    vinyet.anchor.set(0, 0); vinyet.alpha = 0.95;
    this.pencereKat.addChild(vinyet);
    this.sahnedeki.vinyet = vinyet;

    // ekran uzayı bölge başlığı: kamera bölgeye girince yumuşakça belirir
    this.baslik.anchor.set(0.5, 0);
    this.baslik.alpha = 0;
    this.baslikSimge.anchor.set(0.5);
    this.baslikSimge.alpha = 0;
    this.baslikKat.addChild(this.baslik, this.baslikSimge);

    const pusula = new Sprite(this.dokular.pusula!);
    pusula.anchor.set(0.5);
    pusula.alpha = 0.62;
    this.baslikKat.addChild(pusula);
    this.sahnedeki.pusula = pusula;

    // kuşlar (pencere katmanı)
    for (let i = 0; i < 4; i++) {
      const s = new Sprite(this.dokular.kus!);
      s.anchor.set(0.5); s.alpha = 0.5; s.tint = 0x1a2436;
      this.pencereKat.addChild(s);
      this.kuslar.push({ s, x: Math.random(), y: 0.16 + Math.random() * 0.16, hiz: 0.008 + Math.random() * 0.012, faz: Math.random() * 6 });
    }
  }

  private sahnedekiBoylut(): void {
    const w = this.w, h = this.h;
    if (this.sahnedeki.gok) this.sahnedeki.gok.width = w, this.sahnedeki.gok.height = h;
    if (this.sahnedeki.gunes) this.sahnedeki.gunes.position.set(w * 0.74, h * 0.23), this.sahnedeki.gunes.scale.set(Math.max(w, h) * 0.008, Math.max(w, h) * 0.008);
    if (this.sahnedeki.ay) this.sahnedeki.ay.position.set(w * 0.18, h * 0.18), this.sahnedeki.ay.scale.set(Math.max(w, h) * 0.0032);
    if (this.sahnedeki.dagUzak) {
      this.sahnedeki.dagUzak.width = w; this.sahnedeki.dagUzak.height = h * 0.52;
      this.sahnedeki.dagUzak.position.set(0, h * 0.16);
      this.sahnedeki.dagUzak.tileScale.set(1, 0.95);
    }
    if (this.sahnedeki.dagYakin) {
      this.sahnedeki.dagYakin.width = w; this.sahnedeki.dagYakin.height = h * 0.46;
      this.sahnedeki.dagYakin.position.set(0, h * 0.3);
      this.sahnedeki.dagYakin.tileScale.set(1.15, 1);
    }
    if (this.sahnedeki.bulut) {
      this.sahnedeki.bulut.width = w; this.sahnedeki.bulut.height = h * 0.3;
      this.sahnedeki.bulut.position.set(0, h * 0.1);
      this.sahnedeki.bulut.tileScale.set(1.2, 1);
    }
    if (this.sahnedeki.bulutAlt) {
      this.sahnedeki.bulutAlt.width = w; this.sahnedeki.bulutAlt.height = h * 0.34;
      this.sahnedeki.bulutAlt.position.set(0, h * 0.62);
      this.sahnedeki.bulutAlt.tileScale.set(1.4, 1.1);
    }
    if (this.sahnedeki.onPlan) {
      this.sahnedeki.onPlan.width = w; this.sahnedeki.onPlan.height = h * 0.27;
      this.sahnedeki.onPlan.position.set(0, h * 0.78);
    }
    if (this.sahnedeki.vinyet) {
      this.sahnedeki.vinyet.width = w; this.sahnedeki.vinyet.height = h;
    }
    if (this.sahnedeki.pusula) {
      const k = Math.min(0.92, Math.max(0.62, w / 1100));
      this.sahnedeki.pusula.visible = w > 560;
      this.sahnedeki.pusula.position.set(52, 52);
      this.sahnedeki.pusula.scale.set(k);
    }
  }

  private sahnedekiKur(): void {
    this.w = Math.max(160, this.kap.clientWidth);
    this.h = Math.max(140, this.kap.clientHeight);
    this.app.renderer.resize(this.w, this.h);
    this.sahnedekiKatman();
    this.sahnedekiBoylut();

    const duzen = haritaDuzeni();
    this.gen = duzen.gen;

    for (const alan of duzen.alanlar) this.bolgeKur(alan);
    for (const d of duzen.duraklar) this.durakKur(d);

    this.yolNoktalar = this.yolOrnekle(duzen.duraklar);
    this.duraklariYerlestir();
    this.bolgeleriDokula();
    this.seciliYol = this.yolNoktalar.slice(0, this.kacNokta(this.durum.acik));
    this.yolCiz();
    this.sonYolAcik = this.durum.acik;
    this.parcaciklariKur();
  }

  private bolgeKur(alan: BolgeAlan): void {
    const b = alan.bolge;
    const kalan = alan.x1 - alan.x0;
    const slabX = alan.x0 + 8;
    const slabW = kalan - 16;
    const durakYerel = duzenDuraklari(alan, slabX);
    // dokular (ada + yer işareti + unvan)
    const adaDok = this.doku(adaTuvasi({
      gorsel: b.gorsel, w: slabW, h: ADA_YUK,
      duraklar: durakYerel, tohum: b.id.length * 137 + alan.ilk * 31 + 5,
    }, this.olcek));
    const ada = new Sprite(adaDok);
    const pad = 74;
    ada.anchor.set(0.5, 0);
    ada.position.set(slabX + slabW / 2, ADA_UST - pad);

    // adanın altında asılı kalan yumuşak gölge/sis: boşlukta süzülme hissi
    const altSis = new Sprite(this.dokular.isima!);
    altSis.anchor.set(0.5, 0.5);
    altSis.tint = 0x3a4f62;
    altSis.position.set(alan.x0 + kalan / 2, ADA_ALT + 6);
    altSis.width = slabW * 1.12;
    altSis.height = 240;
    altSis.alpha = 0.26;
    this.adaKat.addChild(altSis);
    this.adaKat.addChild(ada);

    // yer işareti (ada üstünde yükselen billboard)
    const nisanDok = this.doku(yerIsaretiTuvasi(b.gorsel, this.olcek));
    const nisan = new Sprite(nisanDok);
    nisan.anchor.set(0.5, 1);
    nisan.position.set(alan.x0 + kalan / 2, NISAN_TABAN);
    nisan.scale.set(0.8);
    this.nisanKat.addChild(nisan);

    // yer işareti ışıması
    const isik = new Sprite(this.dokular.isima!);
    isik.anchor.set(0.5);
    isik.blendMode = 'add';
    isik.tint = parseInt(BOLGE_PALET[b.gorsel].vurgu.replace('#', ''), 16);
    isik.position.set(alan.x0 + kalan / 2, NISAN_TABAN - 120);
    isik.scale.set(2.1, 2.1);
    isik.alpha = 0.12;
    this.nisanKat.addChild(isik);

    // bölge adı ekran üstünde gösterilir (kamera bölgeye girince belirir)
    const unvan = unvanTuvasi(b.ad, b.tur, BOLGE_PALET[b.gorsel].vurgu, this.olcek);
    const unvanDok = this.doku(unvan.tuval);
    this.baslikDokular.set(b.id, { doku: unvanDok, w: unvan.w });

    // sis (kilitli bölge)
    const sis = new Container();
    sis.position.set(alan.x0 + 4, ADA_UST - 26);
    for (let k = 0; k < 3; k++) {
      const t = new TilingSprite({ texture: this.dokular.sis!, width: slabW + 44, height: ADA_YUK + 52 });
      t.tileScale.set(1.1 + k * 0.18, 1.1 + k * 0.2);
      t.alpha = 0.5 - k * 0.08;
      t.position.set(-12 + k * 6, k * 6);
      sis.addChild(t);
    }
    const sisYazi = new Text({
      text: 'SİSLİ BÖLGE',
      style: {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif', fontSize: 22, fontWeight: '800',
        fill: '#dfe8ee', letterSpacing: 3, stroke: { color: '#0a1018', width: 4 },
      },
    });
    sisYazi.anchor.set(0.5);
    sisYazi.position.set(slabW / 2 + 4, ADA_YUK * 0.46);
    sis.addChild(sisYazi);
    this.sisKat.addChild(sis);

    this.bolgeler.push({ alan, sis, sisYazi, hedefSis: 1, nisan, isik });
    this.bolgeDokusu.set(b.id, { ada: adaDok, nisan: nisanDok, unvan: unvanDok });
  }

  private durakKur(d: HaritaDurak): void {
    const i = this.duraklar.length;
    this.duraklar.push(d);
    const kap = new Container();
    kap.position.set(d.x, d.y);
    const bob = new Container();

    const golge = new Sprite(this.dokular.kaide!);
    golge.anchor.set(0.5, 0.5);
    golge.scale.set(0.86);
    golge.position.set(0, 8);
    golge.alpha = 0.96;
    kap.addChild(golge);
    kap.addChild(bob);

    const isima = new Sprite(this.dokular.isima!);
    isima.anchor.set(0.5); isima.blendMode = 'add'; isima.scale.set(1.1); isima.alpha = 0;
    bob.addChild(isima);

    const ic = new Graphics();
    ic.circle(0, 0, 17).fill({ color: 0x2a1f16 });
    bob.addChild(ic);

    const halka = new Graphics();
    halka.circle(0, 0, 23).stroke({ width: 3, color: 0xffb257, alpha: 0.85 });
    bob.addChild(halka);

    const secHalka = new Sprite(this.dokular.secilen!);
    secHalka.anchor.set(0.5); secHalka.alpha = 0; secHalka.tint = 0xffffff;
    bob.addChild(secHalka);

    const yazi = new Text({
      text: String(i + 1),
      style: { fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif', fontSize: 19, fontWeight: '800', fill: '#fff1dc' },
      resolution: 2,
    });
    yazi.anchor.set(0.5);
    bob.addChild(yazi);

    const ikon = new Sprite(this.dokular.kilit!);
    ikon.anchor.set(0.5); ikon.scale.set(0.82); ikon.visible = false;
    bob.addChild(ikon);

    const yildiz = new Text({
      text: '',
      style: { fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif', fontSize: 14, fontWeight: '800', fill: '#ffd36a', stroke: { color: '#1a0f06', width: 3 } },
      resolution: 2,
    });
    yildiz.anchor.set(0.5); yildiz.position.set(0, -39);
    bob.addChild(yildiz);

    this.durakKat.addChild(kap);

    // erişilebilir düğme (tuvalin üstünde, ekran uzayında konumlanır)
    const dugme = document.createElement('button');
    dugme.type = 'button';
    dugme.className = 'harita-dugme';
    dugme.dataset.durak = String(i);
    dugme.addEventListener('click', () => {
      if (i + 1 > this.durum.acik) return;
      this.durum.sec(i);
    });
    dugme.addEventListener('dblclick', () => {
      if (i + 1 > this.durum.acik) return;
      this.durum.oyna(i);
    });
    dugme.addEventListener('keydown', (e) => {
      const k = e.key;
      if (k === 'Enter' || k === ' ') {
        e.preventDefault();
        if (i + 1 <= this.durum.acik) this.durum.oyna(i);
      } else if (k === 'ArrowRight' || k === 'ArrowLeft') {
        e.preventDefault();
        const hedef = Math.max(0, Math.min(this.duraklar.length - 1, i + (k === 'ArrowRight' ? 1 : -1)));
        this.durum.sec(hedef);
        this.durakGorunum[hedef]?.dugme.focus({ preventScroll: true });
      }
    });
    dugme.addEventListener('focus', () => {
      if (i + 1 <= this.durum.acik) this.durum.sec(i);
    });
    this.durakKatDOM.appendChild(dugme);

    this.durakGorunum.push({ kap, bob, kaide: golge, ic, halka, secHalka, yazi, ikon, yildiz, isima, dugme, faz: i * 1.7 });
  }

  /** layout'tan gelen durakların erişilebilir düğmeleri bu katmana eklenir (constructor parametresi) */

  private duraklariYerlestir(): void {
    // doku atlası hazır; sadece sıralama
    this.durakKat.sortableChildren = false;
  }

  private bolgeleriDokula(): void {
    for (const bg of this.bolgeler) {
      const ilk = bg.alan.bolge.bolumler[0];
      const i = this.duraklar.findIndex((d) => d.bolum === ilk);
      const acik = i >= 0 && i + 1 <= this.durum.acik;
      bg.hedefSis = acik ? 0 : 1;
      if (!acik) {
        bg.sis.visible = true;
        if (bg.sis.alpha < 0.02) bg.sis.alpha = 1;
        bg.sisYazi.alpha = 0.9;
      } else {
        if (this.sisIlk) bg.sis.alpha = 0;
        bg.sisYazi.alpha = 0;
      }
    }
    this.sisIlk = false;
  }

  private yolOrnekle(duraklar: HaritaDurak[]): { x: number; y: number }[] {
    const nokta: { x: number; y: number }[] = [];
    for (let i = 1; i < duraklar.length; i++) {
      const a = duraklar[i - 1], b = duraklar[i], mx = (a.x + b.x) / 2;
      const adim = Math.max(10, Math.round((b.x - a.x) / 9));
      for (let k = i === 1 ? 0 : 1; k <= adim; k++) {
        const t = k / adim, u = 1 - t;
        nokta.push({
          x: u * u * u * a.x + 3 * u * u * t * mx + 3 * u * t * t * mx + t * t * t * b.x,
          y: u * u * u * a.y + 3 * u * u * t * a.y + 3 * u * t * t * b.y + t * t * t * b.y,
        });
      }
    }
    return nokta;
  }

  private yolCiz(): void {
    this.yolKat.removeChildren().forEach((c) => c.destroy());
    this.yolIsik.length = 0;
    if (this.yolNoktalar.length < 2) return;

    const tum = this.yolNoktalar;
    const acik = this.seciliYol;

    const g = new Graphics();
    this.yolKat.addChild(g);
    const yol = (n: { x: number; y: number }[], dy: number): void => {
      if (!n.length) return;
      g.moveTo(n[0].x, n[0].y + dy);
      for (let i = 1; i < n.length; i++) g.lineTo(n[i].x, n[i].y + dy);
    };
    // gölge
    yol(tum, 7);
    g.stroke({ width: 30, color: 0x000000, alpha: 0.42, cap: 'round', join: 'round' });
    // taş yol yatağı (kilitli kısım soluk)
    yol(tum, 0);
    g.stroke({ width: 24, color: 0x221a12, alpha: 0.9, cap: 'round', join: 'round' });
    yol(tum, 0);
    g.stroke({ width: 17, color: 0x433122, alpha: 0.95, cap: 'round', join: 'round' });

    // açılmış kısım: sıcak toprak
    if (acik.length > 1) {
      yol(acik, 0);
      g.stroke({ width: 19, color: 0x5a3f26, alpha: 1, cap: 'round', join: 'round' });
      yol(acik, 0);
      g.stroke({ width: 11, color: 0x8a6338, alpha: 1, cap: 'round', join: 'round' });
    }

    // bölge renkli ışıma (açılmış kısım üstünde ince)
    for (const bg of this.bolgeler) {
      const parca = acik.filter((p) => p.x >= bg.alan.x0 && p.x <= bg.alan.x1);
      if (parca.length < 2) continue;
      yol(parca, 0);
      g.stroke({ width: 22, color: parseInt(BOLGE_PALET[bg.alan.bolge.gorsel].vurgu.replace('#', ''), 16), alpha: 0.12, cap: 'round', join: 'round' });
    }

    // yol taşları: orta çizgi noktaları ve kenar çakılları
    const taslar = new Graphics();
    this.yolKat.addChild(taslar);
    const cizTaslar = (n: { x: number; y: number }[], acikMi: boolean): void => {
      let birikim = 0;
      for (let i = 1; i < n.length; i++) {
        const a = n[i - 1], b = n[i];
        const dx = b.x - a.x, dy = b.y - a.y, uz = Math.hypot(dx, dy);
        birikim += uz;
        if (birikim < (acikMi ? 20 : 34)) continue;
        birikim = 0;
        const nx = -dy / (uz || 1), ny = dx / (uz || 1);
        const yan = (i % 2 ? 1 : -1) * (3 + (i % 4));
        const r = acikMi ? 2.1 : 1.5;
        taslar.circle(b.x + nx * yan, b.y + ny * yan, r).fill({ color: acikMi ? 0xffd89a : 0x8a7a68, alpha: acikMi ? 0.8 : 0.4 });
        if (i % 4 === 0) {
          const yan2 = (i % 3 ? 1 : -1) * 11;
          taslar.circle(b.x + nx * yan2, b.y + ny * yan2, 1.3 + (i % 3) * 0.35).fill({ color: 0x241a12, alpha: 0.8 });
        }
      }
    };
    cizTaslar(tum, false);
    cizTaslar(acik, true);

    this.kopruleriCiz();

    // açılmış yolda gezinen ışıklar
    if (acik.length > 8) {
      for (let i = 0; i < 36; i++) {
        const s = new Sprite(this.dokular.isima!);
        s.anchor.set(0.5); s.blendMode = 'add'; s.tint = 0xffd27a;
        s.scale.set(0.16); s.alpha = 0.8;
        this.yolKat.addChild(s);
        this.yolIsik.push(s);
      }
    }
  }

  /** bölgeler arasındaki boşlukları halatlı ahşap köprülerle bağla (yol havada asılı kalmasın) */
  private kopruleriCiz(): void {
    if (this.duraklar.length < 2) return;
    const g = new Graphics();
    this.yolKat.addChild(g);
    const tum = this.yolNoktalar;
    for (let i = 1; i < this.duraklar.length; i++) {
      const a = this.duraklar[i - 1], b = this.duraklar[i];
      if (a.bolge === b.bolge) continue;
      const x0 = a.x + 34, x1 = b.x - 34;
      const nokta = tum.filter((p) => p.x >= x0 && p.x <= x1);
      if (nokta.length < 4) continue;
      const n = nokta.length;
      // gölge
      g.moveTo(nokta[0].x, nokta[0].y + 9);
      for (let k = 1; k < n; k++) g.lineTo(nokta[k].x, nokta[k].y + 9);
      g.stroke({ width: 38, color: 0x000000, alpha: 0.45, cap: 'round', join: 'round' });
      // halat korkuluklar
      for (const yan of [-16, 16]) {
        g.moveTo(nokta[0].x, nokta[0].y + yan);
        for (let k = 1; k < n; k++) g.lineTo(nokta[k].x, nokta[k].y + yan);
        g.stroke({ width: 2.4, color: 0x3a2a1a, alpha: 0.95, cap: 'round', join: 'round' });
        g.moveTo(nokta[0].x, nokta[0].y + yan - 1);
        for (let k = 1; k < n; k++) g.lineTo(nokta[k].x, nokta[k].y + yan - 1);
        g.stroke({ width: 0.9, color: 0xb08a5a, alpha: 0.5, cap: 'round' });
      }
      // ahşap plakalar
      let birikim = 0;
      for (let k = 1; k < n; k++) {
        const p = nokta[k], q = nokta[k - 1];
        const dx = p.x - q.x, dy = p.y - q.y, uz = Math.hypot(dx, dy);
        birikim += uz;
        if (birikim < 8.5) continue;
        birikim = 0;
        const nx = -dy / (uz || 1), ny = dx / (uz || 1);
        const yari = 15, kal = 3.2;
        const renk = k % 2 ? 0x8a6038 : 0x75502c;
        g.poly([
          p.x - nx * yari - dx / (uz || 1) * kal, p.y - ny * yari - dy / (uz || 1) * kal,
          p.x + nx * yari - dx / (uz || 1) * kal, p.y + ny * yari - dy / (uz || 1) * kal,
          p.x + nx * yari + dx / (uz || 1) * kal, p.y + ny * yari + dy / (uz || 1) * kal,
          p.x - nx * yari + dx / (uz || 1) * kal, p.y - ny * yari + dy / (uz || 1) * kal,
        ]).fill({ color: renk, alpha: 0.98 });
        g.poly([
          p.x - nx * yari, p.y - ny * yari,
          p.x + nx * yari, p.y + ny * yari,
          p.x + nx * yari, p.y + ny * yari + 2.2,
          p.x - nx * yari, p.y - ny * yari + 2.2,
        ]).fill({ color: 0x2a1a0e, alpha: 0.5 });
        if (k % 4 === 0) {
          g.circle(p.x + nx * (yari - 1), p.y + ny * (yari - 1), 1.4).fill({ color: 0x3a2818, alpha: 0.9 });
          g.circle(p.x - nx * (yari - 1), p.y - ny * (yari - 1), 1.4).fill({ color: 0x3a2818, alpha: 0.9 });
        }
      }
      // giriş/çıkış kazıkları
      for (const p of [nokta[0], nokta[n - 1]]) {
        g.circle(p.x, p.y, 3.4).fill({ color: 0x3a2a18, alpha: 0.95 });
        g.circle(p.x, p.y - 1, 1.3).fill({ color: 0xc89a62, alpha: 0.5 });
      }
    }
  }

  /* ───────────────────────────── kamera / giriş ───────────────────────────── */

  private kamerayiKur(): void {
    this.taban = Math.max(this.h / 720, this.w / 1180);
    this.zoom = this.taban;
    const sec = this.duraklar[Math.max(0, Math.min(this.durum.secili, this.duraklar.length - 1))];
    this.camY = 474;
    this.camX = sec ? sec.x - Math.min(420, this.w / this.zoom * 0.3) : 0;
    this.hedefX = sec ? sec.x : 0;
    this.sonSecili = this.durum.secili;
    this.kameraSinirla();
    this.camX = Math.min(Math.max(this.camX, this.minX()), this.maxX());
    this.hedefX = Math.min(Math.max(this.hedefX, this.minX()), this.maxX());
  }

  private minX(): number {
    const yarim = this.w / (2 * this.zoom);
    return yarim - 160;
  }

  private maxX(): number {
    const yarim = this.w / (2 * this.zoom);
    return this.gen + 160 - yarim;
  }

  private kameraSinirla(): void {
    const min = this.minX(), max = this.maxX();
    if (max <= min) { this.camX = this.gen / 2; this.hedefX = this.gen / 2; return; }
    this.camX = Math.min(Math.max(this.camX, min), max);
    this.hedefX = Math.min(Math.max(this.hedefX, min), max);
  }

  private girdiyiBagla(): void {
    const cv = this.canvas;
    const ekran = (e: PointerEvent): { x: number; y: number } => {
      const r = cv.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const ekle = <K extends keyof HTMLElementEventMap>(tip: K, fn: (e: HTMLElementEventMap[K]) => void): void => {
      const sarmal = ((e: Event) => fn(e as HTMLElementEventMap[K])) as EventListener;
      cv.addEventListener(tip, sarmal);
      this.tutamaclar.push({ tip, fn: sarmal });
    };

    ekle('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      cv.setPointerCapture?.(e.pointerId);
      this.basilan.set(e.pointerId, ekran(e));
      if (this.basilan.size === 1) this.surukle = { x: e.clientX, camX: this.camX, tasindi: false };
    });
    ekle('pointermove', (e) => {
      const p = this.basilan.get(e.pointerId);
      if (!p) return;
      const yeni = ekran(e);
      this.basilan.set(e.pointerId, yeni);
      if (this.basilan.size >= 2) {
        // iki parmak: yakınlaştır
        const dizi = [...this.basilan.values()];
        const uzak = Math.hypot(dizi[0].x - dizi[1].x, dizi[0].y - dizi[1].y);
        const orta = { x: (dizi[0].x + dizi[1].x) / 2, y: (dizi[0].y + dizi[1].y) / 2 };
        if (this.ikiParmak) {
          const fark = uzak / Math.max(1, this.ikiParmak.uzak);
          this.yakinlastir(this.ikiParmak.zoom * fark, orta.x, orta.y);
        } else {
          this.ikiParmak = { uzak, zoom: this.zoom };
        }
        this.surukle = null;
        return;
      }
      if (!this.surukle) return;
      const dx = e.clientX - this.surukle.x;
      if (Math.abs(dx) > 4) this.surukle.tasindi = true;
      this.camX = this.surukle.camX - dx / this.zoom;
      this.hedefX = this.camX;
      this.kameraSinirla();
    });
    ekle('pointerup', (e) => {
      const vardi = this.basilan.delete(e.pointerId);
      if (this.basilan.size < 2) this.ikiParmak = null;
      const s = this.surukle;
      this.surukle = null;
      if (!vardi) return;
      if (e.pointerType !== 'mouse' && this.basilan.size === 0 && !s?.tasindi) {
        this.dokun(e);
      } else if (s && !s.tasindi) {
        this.dokun(e);
      }
    });
    const iptal = (): void => { this.basilan.clear(); this.surukle = null; this.ikiParmak = null; };
    ekle('pointercancel', iptal);
    ekle('pointerleave', (e) => { if (e.buttons === 0) iptal(); });

    const tekerlek = (e: WheelEvent): void => {
      if (!this.gorunur) return;
      e.preventDefault();
      const r = cv.getBoundingClientRect();
      const f = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.06 : 0.0014));
      this.yakinlastir(this.zoom * f, e.clientX - r.left, e.clientY - r.top);
    };
    cv.addEventListener('wheel', tekerlek, { passive: false });
    this.tutamaclar.push({ tip: 'wheel', fn: tekerlek as EventListener });

    // pencere yeniden boyutlanınca
    const boyut = (): void => this.boyutlandir();
    const ro = new ResizeObserver(boyut);
    ro.observe(this.kap);
    this.temizle.push(() => ro.disconnect());
  }

  private ikiParmak: { uzak: number; zoom: number } | null = null;

  private dokun(e: PointerEvent): void {
    const r = this.canvas.getBoundingClientRect();
    const sx = e.clientX - r.left, sy = e.clientY - r.top;
    const wx = (sx - this.w / 2) / this.zoom + this.camX;
    const wy = (sy - this.h / 2) / this.zoom + this.camY;
    let en = -1, enUzak = 44;
    for (let i = 0; i < this.duraklar.length; i++) {
      if (i + 1 > this.durum.acik) continue;
      const d = this.duraklar[i];
      const uzak = Math.hypot(d.x - wx, d.y - wy);
      if (uzak < enUzak) { en = i; enUzak = uzak; }
    }
    if (en < 0) return;
    const simdi = performance.now();
    if (this.sonTik.i === en && simdi - this.sonTik.t < 340) {
      this.durum.oyna(en);
      this.sonTik = { t: 0, i: -1 };
    } else {
      this.durum.sec(en);
      this.sonTik = { t: simdi, i: en };
    }
  }

  private yakinlastir(zoom: number, sx: number, sy: number): void {
    const eski = this.zoom;
    this.zoom = Math.min(this.taban * 2.4, Math.max(this.taban * 0.82, zoom));
    if (Math.abs(this.zoom - eski) < 1e-4) return;
    // imlecin altındaki dünya noktası sabit kalsın
    const wx = (sx - this.w / 2) / eski + this.camX;
    this.camX = wx - (sx - this.w / 2) / this.zoom;
    this.hedefX = this.camX;
    this.kameraSinirla();
  }

  private boyutlandir(): void {
    if (this.yok) return;
    const w = Math.max(160, this.kap.clientWidth), h = Math.max(140, this.kap.clientHeight);
    if (Math.abs(w - this.w) < 2 && Math.abs(h - this.h) < 2) return;
    this.w = w; this.h = h;
    this.app.renderer.resize(w, h);
    this.sahnedekiBoylut();
    const eskiTaban = this.taban;
    this.taban = Math.max(h / 720, w / 1180);
    this.zoom = this.zoom * (this.taban / Math.max(0.001, eskiTaban));
    this.zoom = Math.min(this.taban * 2.4, Math.max(this.taban * 0.82, this.zoom));
    this.kameraSinirla();
  }

  /* ───────────────────────────── görünürlük ───────────────────────────── */

  private gorunurluguBagla(): void {
    const menu = this.kap.closest('#menu');
    const panel = this.kap.closest('#p-harita');
    const kontrol = (): void => this.gorunurKontrol();
    const izle = (el: Element | null): void => {
      if (!el) return;
      const o = new MutationObserver(kontrol);
      o.observe(el, { attributes: true, attributeFilter: ['hidden'] });
      this.gozlemciler.push(o);
    };
    izle(menu); izle(panel);
    const vis = (): void => kontrol();
    document.addEventListener('visibilitychange', vis);
    this.temizle.push(() => document.removeEventListener('visibilitychange', vis));
  }

  private gorunurKontrol(): void {
    const menu = this.kap.closest('#menu');
    const panel = this.kap.closest('#p-harita');
    const acik = !document.hidden && (!menu || !menu.hasAttribute('hidden')) && (!panel || !panel.hasAttribute('hidden'));
    this.gorunur = acik;
    if (acik) { if (!this.app.ticker.started) this.app.ticker.start(); }
    else if (this.app.ticker.started) this.app.ticker.stop();
  }

  /* ───────────────────────────── durum ───────────────────────────── */

  guncelle(durum: HaritaDurum): void {
    const onceki = this.sonSecili;
    this.durum = durum;
    if (durum.secili !== onceki) {
      this.sonSecili = durum.secili;
      const d = this.duraklar[durum.secili];
      if (d) this.hedefX = d.x;
    }
    this.durakDurumlari();
    this.bolgeleriDokula();
    this.seciliYol = this.yolNoktalar.slice(0, this.kacNokta(durum.acik));
    if (this.yolNoktalar.length && this.sonYolAcik !== durum.acik) {
      this.sonYolAcik = durum.acik;
      this.yolCiz();
    }
    this.dugmeDurumlari();
    this.canvas.setAttribute('aria-label', `Dünya haritası: ${HARITA_BOLGELERI.length} bölge, ${this.duraklar.length} durak. Sürükleyerek gez, tekerlekle yakınlaş.`);
  }

  private kacNokta(acik: number): number {
    if (acik <= 0 || this.duraklar.length < 2) return 0;
    const sinir = this.duraklar[Math.min(acik - 1, this.duraklar.length - 1)];
    let i = 0;
    while (i < this.yolNoktalar.length && this.yolNoktalar[i].x <= sinir.x + 1) i++;
    return i;
  }

  private durakDurumlari(): void {
    const d = this.durum;
    this.durakGorunum.forEach((g, i) => {
      const durak = this.duraklar[i];
      const kilitli = i + 1 > d.acik;
      const bitti = d.bitti.has(durak.bolum);
      const secili = i === d.secili;
      const palet = BOLGE_PALET[HARITA_BOLGELERI.find((b) => b.id === durak.bolge)?.gorsel ?? 'orman'];
      const vurgu = parseInt(palet.vurgu.replace('#', ''), 16);

      g.ic.clear();
      g.ic.circle(0, 0, 17).fill({ color: kilitli ? 0x1a1612 : bitti ? 0x5a3a16 : secili ? vurgu : 0x2a1f16 });
      g.halka.clear();
      if (kilitli) {
        g.halka.circle(0, 0, 23).stroke({ width: 3, color: 0x6a6158, alpha: 0.75 });
      } else if (secili) {
        g.halka.circle(0, 0, 23).stroke({ width: 3.6, color: 0xffffff, alpha: 1 });
      } else {
        g.halka.circle(0, 0, 23).stroke({ width: 3, color: vurgu, alpha: bitti ? 0.95 : 0.8 });
      }

      g.secHalka.alpha = secili ? 0.9 : 0;
      g.secHalka.tint = vurgu;
      g.isima.alpha = secili ? 0.5 : 0;
      g.isima.tint = vurgu;
      g.kaide.alpha = kilitli ? 0.52 : 0.96;
      g.kaide.tint = kilitli ? 0x8c8c94 : 0xffffff;

      g.yazi.visible = !kilitli && !bitti;
      g.yazi.style.fill = secili ? '#fff7ea' : '#ffeed6';
      g.ikon.visible = kilitli || bitti;
      if (g.ikon.visible) {
        g.ikon.texture = (bitti ? this.dokular.onay : this.dokular.kilit)!;
        g.ikon.tint = bitti ? 0xffd79a : 0x9a9088;
        g.ikon.scale.set(bitti ? 0.86 : 0.72);
      }
      const y = d.yildiz(i);
      g.yildiz.text = bitti && y ? '★'.repeat(y) : '';
      g.yildiz.style.fill = 0xffd36a;

      g.dugme.setAttribute('aria-label', `${i + 1}. ${d.bolumAd(durak.bolum)}${kilitli ? ' (kilitli)' : bitti ? ' (tamamlandı)' : ''}`);
      g.dugme.setAttribute('aria-current', secili ? 'true' : 'false');
      g.dugme.tabIndex = kilitli ? -1 : 0;
      g.dugme.disabled = kilitli;
      g.dugme.title = d.bolumAd(durak.bolum);
    });
  }

  private dugmeDurumlari(): void {
    // konumlar kare döngüsünde güncellenir; ilk kare için hemen hesapla
    this.dugmeKonumlari();
  }

  private dugmeKonumlari(): void {
    const n = this.durakGorunum.length;
    if (this.dugmeX.length !== n) {
      this.dugmeX = new Float32Array(n).fill(NaN);
      this.dugmeY = new Float32Array(n).fill(NaN);
      this.dugmeGorunur = new Uint8Array(n).fill(2); // 2 = henüz yazılmadı
      this.dugmeCamX = NaN;
      this.dugmeCamY = NaN;
      this.dugmeZoom = NaN;
      this.dugmeW = -1;
      this.dugmeH = -1;
    }
    // kamera 0.15 px'ten az oynadıysa düğme katmanı yerinde kalır (süzülme sırasında gereksiz yazım yok)
    if (Math.abs(this.camX - this.dugmeCamX) < 0.15 && Math.abs(this.camY - this.dugmeCamY) < 0.15
      && Math.abs(this.zoom - this.dugmeZoom) < 0.001 && this.w === this.dugmeW && this.h === this.dugmeH) return;
    this.dugmeCamX = this.camX;
    this.dugmeCamY = this.camY;
    this.dugmeZoom = this.zoom;
    this.dugmeW = this.w;
    this.dugmeH = this.h;
    const yarimW = this.w / 2, yarimH = this.h / 2;
    for (let i = 0; i < n; i++) {
      const g = this.durakGorunum[i], d = this.duraklar[i];
      const sx = Math.round((d.x - this.camX) * this.zoom + yarimW);
      const sy = Math.round((d.y - this.camY) * this.zoom + yarimH);
      const gorunur = sx > -50 && sx < this.w + 50 && sy > -50 && sy < this.h + 50;
      const gv = gorunur ? 1 : 0;
      if (gv !== this.dugmeGorunur[i]) {
        g.dugme.style.visibility = gorunur ? 'visible' : 'hidden';
        this.dugmeGorunur[i] = gv;
      }
      if (!gorunur) continue;
      if (sx !== this.dugmeX[i] || sy !== this.dugmeY[i]) {
        g.dugme.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%)`;
        this.dugmeX[i] = sx;
        this.dugmeY[i] = sy;
      }
    }
  }

  /** kamera hangi bölgedeyse o bölgenin adını ekranın üstünde göster */
  private baslikGuncelle(): void {
    let aktif: BolgeGorunum | undefined;
    let en = Infinity;
    for (const b of this.bolgeler) {
      const x0 = b.alan.x0, x1 = b.alan.x1;
      if (this.camX >= x0 - 40 && this.camX <= x1 + 40) { aktif = b; break; }
      const uz = Math.min(Math.abs(this.camX - x0), Math.abs(this.camX - x1));
      if (uz < en) { en = uz; aktif = b; }
    }
    const id = aktif?.alan.bolge.id ?? '';
    if (id !== this.aktifBaslik) {
      this.aktifBaslik = id;
      const d = this.baslikDokular.get(id);
      if (d) {
        this.baslik.texture = d.doku;
        const k = Math.min(1.02, (this.w * 0.64) / d.w);
        this.baslik.scale.set(k);
        this.baslik.alpha = 0;
        this.baslikSimge.texture = this.dokular.simge?.[aktif!.alan.bolge.gorsel] ?? this.baslikSimge.texture;
        this.baslikSimge.tint = parseInt(BOLGE_PALET[aktif!.alan.bolge.gorsel].vurgu.replace('#', ''), 16);
        this.baslikSimge.scale.set(k * 0.82);
        this.baslikSimge.alpha = 0;
      } else {
        this.baslik.alpha = 0;
        this.baslikSimge.alpha = 0;
      }
    }
    if (this.baslik.alpha < 1) {
      const hedef = this.aktifBaslik ? 1 : 0;
      this.baslik.alpha += (hedef - this.baslik.alpha) * 0.1;
      this.baslikSimge.alpha = this.baslik.alpha;
    }
    if (this.aktifBaslik) {
      const d = this.baslikDokular.get(this.aktifBaslik);
      if (d) {
        const k = Math.min(1.02, (this.w * 0.64) / d.w);
        const orta = this.w / 2;
        const icX = orta - (d.w * k) / 2 + 27 * k;
        this.baslik.position.set(orta + 13 * k, 16);
        this.baslikSimge.position.set(icX, 16 + 33 * k);
      }
    }
  }

  /** seçili durağa yumuşak geçiş (menü dışından çağrılabilir) */
  odakla(i: number): void {
    const d = this.duraklar[i];
    if (d) this.hedefX = d.x;
  }

  /* ───────────────────────────── kare ───────────────────────────── */

  private adim = (): void => {
    if (this.yok) return;
    const dt = Math.min(0.05, this.app.ticker.deltaMS / 1000);
    this.zaman += dt;
    const t = this.zaman;

    // kamera süzülmesi
    if (!this.surukle && this.basilan.size === 0) {
      const k = 1 - Math.exp(-dt * 4.6);
      this.camX += (this.hedefX - this.camX) * k;
    }
    this.kameraSinirla();
    const salinim = Math.sin(t * 0.55) * 2.2;
    this.dunya.scale.set(this.zoom);
    this.dunya.position.set(this.w / 2 - this.camX * this.zoom, this.h / 2 - this.camY * this.zoom + salinim);

    // paralaks
    if (this.sahnedeki.dagUzak) this.sahnedeki.dagUzak.tilePosition.x = -this.camX * 0.055;
    if (this.sahnedeki.dagYakin) this.sahnedeki.dagYakin.tilePosition.x = -this.camX * 0.11;
    if (this.sahnedeki.bulut) this.sahnedeki.bulut.tilePosition.set(-this.camX * 0.035 + t * 3, Math.sin(t * 0.1) * 8);
    if (this.sahnedeki.bulutAlt) this.sahnedeki.bulutAlt.tilePosition.set(-this.camX * 0.06 + t * 5, 0);
    if (this.sahnedeki.onPlan) this.sahnedeki.onPlan.tilePosition.x = -this.camX * 1.32;
    if (this.sahnedeki.gunes) this.sahnedeki.gunes.alpha = 0.18 + Math.sin(t * 0.4) * 0.035;
    if (this.sahnedeki.ay) this.sahnedeki.ay.alpha = 0.1 + Math.sin(t * 0.3 + 1) * 0.025;

    // kuşlar
    for (const k of this.kuslar) {
      k.x += k.hiz * dt * 60;
      if (k.x > 1.1) k.x = -0.1;
      k.s.position.set(k.x * this.w, (k.y + Math.sin(t * 0.7 + k.faz) * 0.012) * this.h);
      k.s.scale.set(0.9 + Math.sin(t * 2 + k.faz) * 0.05);
    }

    // duraklar: nabız, dönen halka, süzülme
    for (let i = 0; i < this.durakGorunum.length; i++) {
      const g = this.durakGorunum[i];
      const sec = i === this.durum.secili;
      g.bob.y = Math.sin(t * 1.35 + g.faz) * 2.2;
      if (sec) {
        g.secHalka.rotation += dt * 0.7;
        const p = (t * 0.85) % 1;
        g.isima.alpha = 0.34 + Math.sin(t * 2.4) * 0.1;
        g.isima.scale.set(1.1 + p * 0.75, 1.1 + p * 0.75);
        g.isima.rotation = 0;
      }
    }

    // bölge yer işaretleri: hafif salınım + nabız ışıması
    for (let i = 0; i < this.bolgeler.length; i++) {
      const b = this.bolgeler[i];
      b.nisan.rotation = Math.sin(t * 0.35 + i * 1.3) * 0.008;
      b.isik.alpha = 0.09 + Math.sin(t * 0.9 + i) * 0.03;
      b.isik.scale.set(2.05 + Math.sin(t * 0.8 + i) * 0.12, 2.05 + Math.sin(t * 0.8 + i) * 0.12);
      // sis yumuşak geçiş
      const hedef = b.hedefSis;
      if (Math.abs(b.sis.alpha - hedef) > 0.004) {
        b.sis.alpha += (hedef - b.sis.alpha) * (1 - Math.exp(-dt * 2.4));
        b.sis.visible = true;
      } else if (hedef === 0) {
        b.sis.visible = false;
      }
      if (b.sis.visible) {
        for (const c of b.sis.children) {
          if (c instanceof TilingSprite) c.tilePosition.x += dt * (6 + i);
        }
      }
    }

    // parçacıklar
    this.parcacikGuncelle(dt, t);

    // açılmış yolda gezinen ışık
    if (this.yolIsik.length && this.seciliYol.length > 4) {
      const n = this.seciliYol.length;
      for (let i = 0; i < this.yolIsik.length; i++) {
        const f = (t * 0.045 + i / this.yolIsik.length) % 1;
        const p = this.seciliYol[Math.floor(f * (n - 1))];
        const s = this.yolIsik[i];
        s.position.set(p.x, p.y - 2);
        s.alpha = 0.25 + Math.sin(t * 2 + i) * 0.15;
        s.scale.set(0.12 + Math.sin(t * 2 + i) * 0.03);
      }
    }

    this.baslikGuncelle();
    this.dugmeKonumlari();
  };

  private parcacikGuncelle(dt: number, t: number): void {
    for (const p of this.parcaciklar) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y < ADA_UST - 40) p.y = ADA_ALT + 20;
      if (p.y > ADA_ALT + 30) p.y = ADA_UST - 10;
      if (p.x < p.x0) p.x = p.x1;
      if (p.x > p.x1) p.x = p.x0;
      if (p.tur === 'isik') {
        p.s.x = p.x + Math.sin(t * 0.8 + p.faz) * 12;
        p.s.y = p.y + Math.cos(t * 0.6 + p.faz) * 8;
        p.s.alpha = 0.28 + (Math.sin(t * 2 + p.faz) + 1) * 0.3;
      } else {
        p.s.position.set(p.x, p.y);
        p.s.alpha = p.tur === 'kar' ? 0.6 + Math.sin(t + p.faz) * 0.2 : 0.55;
      }
    }
  }

  /* ───────────────────────────── parçacık kurulumu ───────────────────────────── */

  private parcaciklariKur(): void {
    for (const bg of this.bolgeler) {
      const b = bg.alan.bolge;
      const x0 = bg.alan.x0 + 8, x1 = bg.alan.x1 - 8;
      const sayi = b.gorsel === 'orman' ? 20 : b.gorsel === 'zirve' ? 22 : 14;
      for (let i = 0; i < sayi; i++) {
        const gorsel = b.gorsel;
        const tip: Parcacik['tur'] = gorsel === 'zirve' ? 'kar' : (gorsel === 'orman' || gorsel === 'bataklik' || gorsel === 'magara') && i % 2 === 0 ? 'isik' : 'yol';
        const tex = tip === 'kar' ? this.dokular.kar! : tip === 'isik' ? this.dokular.isima! : gorsel === 'orman' || gorsel === 'bataklik' ? this.dokular.yaprak! : this.dokular.kivilcim!;
        const s = new Sprite(tex);
        s.anchor.set(0.5);
        const palet = BOLGE_PALET[gorsel];
        s.tint = parseInt((gorsel === 'ocak' ? palet.vurgu : gorsel === 'vadi' ? '#e0a070' : gorsel === 'magara' ? '#8ce0ff' : gorsel === 'zirve' ? '#eaf6ff' : palet.vurgu).replace('#', ''), 16);
        if (tip === 'isik') { s.blendMode = 'add'; s.scale.set(0.16); }
        else if (tip === 'kar') s.scale.set(0.14);
        else s.scale.set(gorsel === 'orman' ? 0.34 : 0.2);
        const x = x0 + Math.random() * (x1 - x0);
        const y = ADA_UST + 20 + Math.random() * (ADA_YUK - 30);
        s.position.set(x, y);
        this.parcaciklar.push({
          s, x, y,
          vx: (gorsel === 'vadi' || gorsel === 'ocak') ? (Math.random() - 0.5) * 10 : (Math.random() - 0.5) * 6,
          vy: gorsel === 'zirve' ? 8 + Math.random() * 10 : gorsel === 'ocak' || gorsel === 'vadi' ? -10 - Math.random() * 14 : -3 - Math.random() * 4,
          faz: Math.random() * 6, tur: tip, x0, x1,
        });
        this.parcacikKat.addChild(s);
      }
    }
  }

  /* ───────────────────────────── temizlik ───────────────────────────── */

  yokEt(): void {
    if (this.yok) return;
    this.yok = true;
    for (const o of this.gozlemciler) o.disconnect();
    for (const t of this.tutamaclar) this.canvas.removeEventListener(t.tip, t.fn);
    for (const t of this.temizle) t();
    for (const g of this.durakGorunum) g.dugme.remove();
    this.durakKatDOM.textContent = '';
    try { this.app.ticker.stop(); } catch { /* zaten durmuş */ }
    try { this.app.destroy(false, { children: true, texture: false }); } catch { /* bağlam zaten kapanmış */ }
    for (const t of this.dokuListesi) { try { t.destroy(false); } catch { /* paylaşılan kaynak */ } }
    for (const k of this.kaynakListesi) { try { k.destroy(); } catch { /* çoktan yok */ } }
    this.dokuListesi.length = 0;
    this.kaynakListesi.length = 0;
  }
}

/** bir bölge alanındaki durakların ada dokusuna göre yerel konumları */
function duzenDuraklari(alan: BolgeAlan, slabX: number): { x: number; y: number }[] {
  const duzen = haritaDuzeni();
  return duzen.duraklar
    .filter((d) => d.bolge === alan.bolge.id)
    .map((d) => ({ x: d.x - slabX, y: d.y - ADA_UST }));
}
