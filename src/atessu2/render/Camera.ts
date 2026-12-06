/**
 * Kamera: iki karakteri birlikte izler (orta nokta), gerekirse ikisini de sığdıracak kadar uzaklaşır; konum ve zum
 * kare süresinden bağımsız üstel yumuşatmayla değişir. Sarsıntı sönümlenen sinüs gürültüsüdür.
 * gorunur(): ekran dışındakileri gizlemek (frustum culling) için dünya dikdörtgeni sınaması. Bellek ayırmaz.
 */
export const GORUS_GEN = 832; // zum 1'de görünen dünya genişliği (26 hücre)
export const GORUS_YUK = 468; // 16:9

export class Camera {
  x = 0; y = 0; zum = 1;
  /** bir dünya birimine düşen CSS pikseli (zum 1) */
  taban = 1;
  ekranGen = 1; ekranYuk = 1;
  private sarsGuc = 0;
  private sarsT = 0;
  sx = 0; sy = 0;
  /** ekranın altında dokunmatik kumandanın kapladığı yükseklik (CSS px): dünya bu payın üstünde kalacak biçimde yukarı itilir */
  altPay = 0;
  /** görünen dünya dikdörtgeni (culling) */
  sol = 0; ust = 0; sag = 0; alt = 0;

  boyut(ekranGen: number, ekranYuk: number): void {
    this.ekranGen = ekranGen; this.ekranYuk = ekranYuk;
    this.taban = Math.min(ekranGen / GORUS_GEN, ekranYuk / GORUS_YUK);
  }

  /** hedefe anında geç (bölüm başı) */
  yerles(x: number, y: number, zum: number, dunyaGen: number, dunyaYuk: number): void {
    this.x = x; this.y = y; this.zum = zum;
    this.sinirla(dunyaGen, dunyaYuk);
    this.dikdortgen();
  }

  izle(dt: number, hx: number, hy: number, hzum: number, dunyaGen: number, dunyaYuk: number): void {
    const kz = 1 - Math.exp(-dt * 3);
    const kp = 1 - Math.exp(-dt * 6);
    this.zum += (hzum - this.zum) * kz;
    this.x += (hx - this.x) * kp;
    this.y += (hy - this.y) * kp;
    this.sinirla(dunyaGen, dunyaYuk);
    // sarsıntı
    if (this.sarsGuc > 0.05) {
      this.sarsT += dt;
      this.sx = Math.sin(this.sarsT * 71) * this.sarsGuc;
      this.sy = Math.cos(this.sarsT * 53) * this.sarsGuc;
      this.sarsGuc *= Math.exp(-dt * 7);
    } else { this.sarsGuc = 0; this.sx = 0; this.sy = 0; }
    this.dikdortgen();
  }

  sars(guc: number): void { if (guc > this.sarsGuc) this.sarsGuc = guc; }

  /** dünya → ekran (CSS px) ölçeği */
  get olcek(): number { return this.taban * this.zum; }

  private sinirla(dg: number, dy: number): void {
    const yg = this.ekranGen / this.olcek / 2, yy = this.ekranYuk / this.olcek / 2;
    this.x = dg <= yg * 2 ? dg / 2 : Math.min(dg - yg, Math.max(yg, this.x));
    const pay = this.altPay / this.olcek;
    this.y = dy + pay <= yy * 2 ? (dy + pay) / 2 : Math.min(dy + pay - yy, Math.max(yy, this.y));
  }

  private dikdortgen(): void {
    const yg = this.ekranGen / this.olcek / 2, yy = this.ekranYuk / this.olcek / 2;
    this.sol = this.x + this.sx - yg; this.sag = this.x + this.sx + yg;
    this.ust = this.y + this.sy - yy; this.alt = this.y + this.sy + yy;
  }

  gorunur(x: number, y: number, w: number, h: number): boolean {
    return x + w > this.sol && x < this.sag && y + h > this.ust && y < this.alt;
  }

  /** dünya x → ekran x (CSS px) */
  ekranX(x: number): number { return (x - this.x - this.sx) * this.olcek + this.ekranGen / 2; }
  ekranY(y: number): number { return (y - this.y - this.sy) * this.olcek + this.ekranYuk / 2; }
}
