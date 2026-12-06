/** Benzetim varlıkları: düz alanlı sınıflar, bölüm yüklenirken bir kez üretilir, yeniden başlatmada yerinde sıfırlanır. */
export const TILE = 32;

export const enum Tur { Kor = 0, Damla = 1 }

/** ızgara hücre kodları */
export const enum Hucre { Bos = 0, Kaya = 1, Lav = 2, Su = 3, Zehir = 4 }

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
  sifirla(): void {
    this.x = this.px = this.ix; this.y = this.py = this.iy;
    this.vx = this.vy = 0; this.yerde = false; this.zeminPlat = -1;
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
  constructor(readonly tur: Tur) { super(); this.w = 22; this.h = 30; }
  override sifirla(): void { super.sifirla(); this.canli = true; this.kapida = false; this.koyote = 0; this.tampon = 0; this.inis = 0; this.havada = 0; this.yon = 1; }
}

export class Kutu extends Govde {
  constructor() { super(); this.w = 30; this.h = 30; }
}

export class Platform {
  x = 0; y = 0; px = 0; py = 0;
  /** etkin değilken (a) ve etkinken (b) sol üst köşe */
  ax = 0; ay = 0; bx = 0; by = 0;
  hiz = 96;
  /** salınım: grup yerine sürekli a↔b gidip gelir */
  salinim = false;
  yonB = true;
  /** salınımda uçlarda bekleme (sn) */
  bekle = 0;
  dx = 0; dy = 0;
  constructor(readonly w: number, readonly h: number, readonly grup: number) {}
  sifirla(): void { this.x = this.px = this.ax; this.y = this.py = this.ay; this.yonB = true; this.bekle = 0; this.dx = this.dy = 0; }
}

export class Dugme {
  basili = false;
  /** 0..1 basılma canlandırması (çizim) */
  basim = 0;
  constructor(readonly x: number, readonly y: number, readonly grup: number) {}
}

export class Kol {
  acik = false;
  /** -1..1 kol açısı canlandırması */
  aci = -1;
  constructor(readonly x: number, readonly y: number, readonly grup: number) {}
}

export class Elmas {
  alindi = false;
  /** alınınca söner (1 → 0) */
  sonum = 0;
  constructor(readonly x: number, readonly y: number, readonly tur: Tur) {}
}

export class Kapi {
  dolu = false;
  acilma = 0;
  constructor(readonly x: number, readonly y: number, readonly tur: Tur) {}
}

export class Mesale {
  constructor(readonly x: number, readonly y: number) {}
}
