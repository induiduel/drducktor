/** Benzetim varlıkları: düz alanlı sınıflar, bölüm yüklenirken bir kez üretilir, yeniden başlatmada yerinde sıfırlanır. */
export const TILE = 32;

export const enum Tur { Kor = 0, Damla = 1 }

/** ızgara hücre kodları. Sıvılar (Lav/Su/Zehir) katı DEĞİLDİR: içine girilir; yüzey hücrenin SIVI_UST altındadır. */
export const enum Hucre { Bos = 0, Kaya = 1, Lav = 2, Su = 3, Zehir = 4, Ates = 5 }
export const SIVI_UST = 7;

/** katı cisim türleri */
export const enum Cisim { Kutu = 0, Tas = 1, Kutuk = 2, Buz = 3 }

export class Govde {
  x = 0; y = 0; w = 0; h = 0;
  vx = 0; vy = 0;
  /** önceki fizik adımındaki konum (çizimde ara değer için) */
  px = 0; py = 0;
  /** başlangıç konumu (yeniden başlatma) */
  ix = 0; iy = 0;
  yerde = false;
  /** üstünde durduğu platform (-1 yok) */
  zeminPlat = -1;
  /** üstünde durduğu cisim (-1 yok) */
  zeminCisim = -1;
  /** batma oranı 0..1 ve hangi sıvıda */
  batma = 0;
  sivi = 0;
  kutle = 1;
  sifirla(): void {
    this.x = this.px = this.ix; this.y = this.py = this.iy;
    this.vx = this.vy = 0; this.yerde = false; this.zeminPlat = -1; this.zeminCisim = -1; this.batma = 0; this.sivi = 0;
  }
}

export class Karakter extends Govde {
  canli = true;
  yon = 1;
  kapida = false;
  koyote = 0;
  tampon = 0;
  /** son inişin sertliği (0..1) — çizimde basıklık için */
  inis = 0;
  havada = 0;
  /** yüzme kulaçı bekleme süresi */
  kulac = 0;
  /** atış: dolum 0..1 (basılı tutulurken artar), bekleme */
  dolum = 0;
  doluyor = false;
  atisBekle = 0;
  /** ölüm nedeni: 0 yok, 1 sıvı, 2 zehir, 3 ateş, 4 canavar, 5 düşme */
  olumNeden = 0;
  /** sıvı koruması kalan süre (sn): hava kabarcığı → su, gölge bulutu → lav */
  koruma = 0;
  /** korumanın geçerli olduğu sıvı hücresi (Hucre.Su / Hucre.Lav); 0 yok */
  korumaSivi = 0;
  /** akıntıda/körükte sürükleniyor (çizim: eğilme ve hız çizgileri) */
  akintida = 0;
  /** fener balığının bulaştırdığı fosfor süresi (sn, yalnız çizim) */
  fosfor = 0;
  /** can: 1 iken tek dokunuşta ölür (klasik kip); >1 iken darbe bir can eksiltir ve karakter geri savrulur */
  can = 1;
  canEnCok = 1;
  /** darbeden sonra kısa dokunulmazlık (sn) */
  yaraKalkan = 0;
  /** son güvenli konum (can yenilemede buraya döner) */
  guvenliX = 0;
  guvenliY = 0;
  guvenliVar = false;
  constructor(readonly tur: Tur) { super(); this.w = 22; this.h = 30; }
  override sifirla(): void {
    super.sifirla(); this.canli = true; this.kapida = false; this.koyote = 0; this.tampon = 0; this.inis = 0; this.havada = 0; this.yon = 1;
    this.kulac = 0; this.dolum = 0; this.doluyor = false; this.atisBekle = 0; this.olumNeden = 0;
    this.koruma = 0; this.korumaSivi = 0; this.akintida = 0; this.fosfor = 0;
    this.yaraKalkan = 0; this.guvenliVar = false;
  }
}

/** itilebilen katı cisim: tahta kutu (yüzer, yanar), taş blok (ağır, batar), kütük (yuvarlanır, yüzer, yanar) */
export class KatiCisim extends Govde {
  aktif = true;
  /** yanma süresi (sn, 0 = yanmıyor); YANMA_SURE'ye varınca kül olur */
  yanma = 0;
  /** buz bloğunun erime süresi (sn, 0 = erimiyor); lav/ateşte artar, buz olunca yok olur */
  erime = 0;
  /** kütük dönüş açısı (rad) */
  aci = 0;
  readonly yuzer: boolean;
  readonly yanar: boolean;
  /** yerdeyken hız sönümü (1/sn): kütük düşük (yuvarlanır) */
  readonly surtunme: number;
  constructor(readonly tur: Cisim) {
    super();
    if (tur === Cisim.Kutuk) { this.w = 44; this.h = 22; this.kutle = 2; this.yuzer = true; this.yanar = true; this.surtunme = 0.9; }
    else if (tur === Cisim.Tas) { this.w = 30; this.h = 30; this.kutle = 4; this.yuzer = false; this.yanar = false; this.surtunme = 14; }
    else if (tur === Cisim.Buz) { this.w = 30; this.h = 30; this.kutle = 1.5; this.yuzer = true; this.yanar = false; this.surtunme = 1.1; }
    else { this.w = 30; this.h = 30; this.kutle = 2; this.yuzer = true; this.yanar = true; this.surtunme = 9; }
  }
  override sifirla(): void { super.sifirla(); this.aktif = true; this.yanma = 0; this.erime = 0; this.aci = 0; }
}
export const YANMA_SURE = 3.2;

/** sürücü: grup (düğme/kol/plaka), salınım, dış (köprü/makara/çark/halat tarafından konumlanır) */
export const enum Surucu { Grup = 0, Salinim = 1, Dis = 2 }
export const enum PlatTur { Tas = 0, Gecit = 1, Kopru = 2, Asili = 3, Makara = 4, Asansor = 5, Mekanik = 6 }

export class Platform {
  x = 0; y = 0; px = 0; py = 0;
  /** etkin değilken (a) ve etkinken (b) sol üst köşe */
  ax = 0; ay = 0; bx = 0; by = 0;
  hiz = 96;
  surucu = Surucu.Grup;
  yonB = true;
  /** salınımda uçlarda bekleme (sn) */
  bekle = 0;
  dx = 0; dy = 0;
  /** dış sürücüde çarpışma geçici kapalı (ör. kalkan köprü dönerken) */
  kapali = false;
  w: number; h: number;
  readonly iw: number; readonly ih: number;
  constructor(w: number, h: number, readonly grup: number, readonly tur: PlatTur) { this.w = this.iw = w; this.h = this.ih = h; }
  sifirla(): void { this.x = this.px = this.ax; this.y = this.py = this.ay; this.yonB = true; this.bekle = 0; this.dx = this.dy = 0; this.kapali = false; this.w = this.iw; this.h = this.ih; }
}

export class Dugme {
  basili = false;
  /** 0..1 basılma canlandırması (çizim) */
  basim = 0;
  /** plaka: en az bu kütle basınca etkin (düğme 1) */
  constructor(readonly x: number, readonly y: number, readonly grup: number, readonly plaka: boolean) {}
  get esik(): number { return this.plaka ? 2 : 1; }
}

/** düzeneklerin katı gövdesi: karakterler ve cisimler içinden geçemez, üstüne basabilir */
export interface Engel {
  x: number; y: number; w: number; h: number;
  tur: 'kol' | 'dugme' | 'kapi';
  /** kapı ise yalnızca kendi karakterine katıdır; diğeri geçebilir (yan yana kapılar) */
  sahip?: Tur;
}

export class Kol {
  acik = false;
  /** -1..1 kol açısı canlandırması */
  aci = -1;
  /** yeniden tetiklenme beklemesi (sn): aynı temasta sürekli aç/kapa yapmaz */
  bekle = 0;
  /** önceki karede kullanım alanında bir karakter var mıydı (kenar sezgisi) */
  temas = false;
  constructor(readonly x: number, readonly y: number, readonly grup: number, readonly kalici = false) {}
}

export class Elmas {
  alindi = false;
  /** alınınca söner (1 → 0) */
  sonum = 0;
  /** sandıkta saklı: sandık açılınca çıkar (çıkış 0..1 yay canlandırması) */
  sakli = false;
  cikis = 1;
  ix: number; iy: number;
  x: number; y: number;
  /** sandıktan fırlayış başlangıcı */
  sx = 0; sy = 0;
  constructor(x: number, y: number, readonly tur: Tur, readonly sandikta: boolean) { this.x = this.ix = x; this.y = this.iy = y; }
}

export class Kapi {
  dolu = false;
  acilma = 0;
  constructor(readonly x: number, readonly y: number, readonly tur: Tur) {}
}

export class Mesale {
  yanik: boolean;
  constructor(readonly x: number, readonly y: number, readonly ilkYanik: boolean) { this.yanik = ilkYanik; }
}

/** ateş topu (0) / su balonu (1) */
export class Mermi {
  aktif = false;
  tur = 0;
  x = 0; y = 0; px = 0; py = 0; vx = 0; vy = 0;
  sekme = 0;
  omur = 0;
  aci = 0;
}

export class Kopru {
  /** 0 aşağı (yatay, geçilir) … 1 yukarı (dikey) */
  kalkik = 1;
  constructor(readonly hx: number, readonly hy: number, readonly uz: number, readonly yon: number, readonly grup: number, readonly plat: number) {}
}

export class Halat {
  kopuk = false;
  yanma = 0;
  /** platform düşerken hız */
  vy = 0;
  constructor(readonly ax: number, readonly ay: number, readonly plat: number) {}
}

export class Makara {
  /** a platformunun aşağı yer değişimi (b ters yönde) */
  s = 0; v = 0;
  constructor(readonly a: number, readonly b: number, readonly ustY: number, readonly menzil: number) {}
}

export class Cark {
  /** 0..1 sarılma */
  p = 0;
  /** sarılma hızı (1/sn): itme torku hızlandırır, geçidin ağırlığı geri çevirir */
  w = 0;
  aci = 0;
  constructor(readonly x: number, readonly y: number, readonly gecitler: number[]) {}
}

export class Baca {
  /** buhar bacası: üstündeki sütunda yukarı akım (yükseklik hücre) */
  faz = 0;
  constructor(readonly x: number, readonly y: number, readonly yukseklik: number) {}
}

export class Sandik {
  acik = false;
  acilma = 0;
  constructor(readonly x: number, public y: number) {}
}

export class Canavar extends Govde {
  aktif = true;
  aritildi = false;
  yon = 1;
  sevinc = 0;
  constructor(readonly tip: number) { super(); this.w = 30; this.h = 28; }
  override sifirla(): void { super.sifirla(); this.aritildi = false; this.yon = 1; this.sevinc = 0; this.aktif = true; }
}

/** havuz: bir satırdaki bitişik aynı tür sıvı hücreleri; yüzey yay benzetimi (8 birimlik sütunlar) */
export class Havuz {
  readonly n: number;
  readonly h: Float32Array;
  readonly v: Float32Array;
  constructor(readonly x0: number, readonly x1: number, readonly yuzey: number, readonly tur: number) {
    this.n = Math.max(2, Math.round((x1 - x0) / 8) + 1);
    this.h = new Float32Array(this.n); this.v = new Float32Array(this.n);
  }
}
