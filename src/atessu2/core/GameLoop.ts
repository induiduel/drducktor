/**
 * Sabit adımlı döngü: fizik FIXED_DT (1/60 sn) adımlarla ilerler, çizim iki fizik adımı arasına ara değerle (alfa) yerleşir.
 * Uzun karelerde (sekme arka plana gitti vb.) kare süresi KARE_EN_COK ile sınırlanır: "ölüm sarmalı" olmaz.
 * Sıcak yolda bellek ayırmaz: rAF geri çağrısı kurulumda bir kez bağlanır.
 */
export const FIXED_DT = 1 / 60;
export const KARE_EN_COK = 0.05;

export interface DonguHedef {
  /** bir fizik adımı (dt = FIXED_DT) */
  guncelle(dt: number): void;
  /** çizim: alfa 0..1 (son iki fizik durumu arası), kareDt gerçek kare süresi (sn) */
  ciz(alfa: number, kareDt: number): void;
}

export class GameLoop {
  private birikim = 0;
  private onceki = 0;
  private istek = 0;
  private acik = false;
  /** son karenin ana iş parçacığı süresi (ms): fizik + çizim komutları */
  isMs = 0;
  private readonly kareBagli: (t: number) => void;

  constructor(private readonly hedef: DonguHedef) {
    this.kareBagli = this.kare.bind(this);
  }

  baslat(): void {
    if (this.acik) return;
    this.acik = true;
    this.onceki = performance.now();
    this.birikim = 0;
    this.istek = requestAnimationFrame(this.kareBagli);
  }

  get calisiyor(): boolean { return this.acik; }

  durdur(): void {
    this.acik = false;
    cancelAnimationFrame(this.istek);
  }

  private kare(t: number): void {
    if (!this.acik) return;
    this.istek = requestAnimationFrame(this.kareBagli);
    let dt = (t - this.onceki) / 1000;
    this.onceki = t;
    if (dt > KARE_EN_COK) dt = KARE_EN_COK;
    if (dt < 0) dt = 0;
    const bas = performance.now();
    this.birikim += dt;
    while (this.birikim >= FIXED_DT) {
      this.hedef.guncelle(FIXED_DT);
      this.birikim -= FIXED_DT;
    }
    this.hedef.ciz(this.birikim / FIXED_DT, dt);
    this.isMs = performance.now() - bas;
  }
}
