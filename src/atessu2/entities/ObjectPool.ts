/**
 * Sabit boyutlu nesne havuzu: nesneler başta üretilir, sıcak yolda yalnız serbest listeden alınır / geri konur.
 * Serbest liste Int32Array yığınıdır: al/birak bellek ayırmaz.
 */
export class ObjectPool<T> {
  readonly ogeler: T[] = [];
  readonly kullanimda: Uint8Array;
  private readonly serbest: Int32Array;
  private ust: number;

  constructor(readonly kapasite: number, uret: (i: number) => T) {
    for (let i = 0; i < kapasite; i++) this.ogeler.push(uret(i));
    this.kullanimda = new Uint8Array(kapasite);
    this.serbest = new Int32Array(kapasite);
    for (let i = 0; i < kapasite; i++) this.serbest[i] = kapasite - 1 - i;
    this.ust = kapasite;
  }

  /** boş yer yoksa -1 */
  al(): number {
    if (this.ust === 0) return -1;
    const i = this.serbest[--this.ust];
    this.kullanimda[i] = 1;
    return i;
  }

  birak(i: number): void {
    if (!this.kullanimda[i]) return;
    this.kullanimda[i] = 0;
    this.serbest[this.ust++] = i;
  }

  get bos(): number {
    return this.ust;
  }
}
