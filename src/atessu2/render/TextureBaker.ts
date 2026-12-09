/**
 * TextureBaker: gradyan, parıltı (glow) ve gölgeli bütün görseller oyun başlamadan Canvas2D ile, tam cihaz
 * çözünürlüğünde (dünya birimi × ölçek) bir ya da birkaç atlas tuvaline pişirilir. Sahnede bunlar aynı kaynaktan
 * kesilmiş dokulu Sprite'lar olur: Pixi hepsini tek (ya da birkaç) toplu çizimde gönderir.
 * Canvas2D yalnız burada, kurulumda kullanılır; oyun çizimi tamamen GPU'dadır.
 */
import { CanvasSource, Rectangle, Texture } from 'pixi.js';

export type Cizici = (c: CanvasRenderingContext2D, w: number, h: number) => void;

interface Bekleyen { ad: string; w: number; h: number; ciz: Cizici; pw: number; ph: number; x: number; y: number; sayfa: number }

/**
 * Kaynağı yok eder ve tuvalini 0×0 yapar: mobil Safari/Chrome tuval belleğini çöp toplayıcıyı beklemeden hemen geri verir.
 * Bırakılmazsa döndürme/tam ekranda sahne yeniden kurulunca eski atlaslar birikir, tuval bellek sınırı aşılır ve
 * yeni tuvaller sessizce BOŞ çizilir (mobilde Kor ile Damla görünmez olur).
 */
export function tuvalBirak(k: CanvasSource): void {
  const t = k.resource as HTMLCanvasElement | undefined;
  k.destroy();
  if (t && 'width' in t) { t.width = 0; t.height = 0; }
}

/**
 * Piksel oranı (dpr) ve çerçeve ölçüsünden dokuların örnekleme oranını verir.
 * Mobil tuval belleği sınırlıdır: atlas gereğinden büyük pişerse (tam ekranda ölçek sıçrar) tarayıcı
 * sessizce boş tuval döndürür ve KARAKTERLER GÖRÜNMEZ OLUR. Bu yüzden mobilde tavan düşük tutulur.
 */
export function orneklemeOrani(cerceveGen: number, cerceveYuk: number, dpr: number, dokunmatik: boolean): number {
  // zum 1'de görünen dünya genişliği 832 birim (Camera.GORUS_GEN)
  const taban = Math.min(cerceveGen / 832, cerceveYuk / 468);
  // 2× üstörnekleme (eskisi 1,5×): ayrıntılı dokular yakınlaşmada da keskin kalır. Mobil tavanı bellek için ayrı tutulur.
  if (dokunmatik) return Math.min(4, Math.max(1.5, taban * dpr * 2.25));
  return Math.min(7, Math.max(3, taban * dpr * 3)); // 7: en geniş doku (512 birim) 4096 px atlasa sığar
}



const PAY = 3; // cihaz pikseli: süzgeç taşmasına karşı aralık

export class TextureBaker {
  private readonly bekleyen: Bekleyen[] = [];
  private readonly kaynaklar: CanvasSource[] = [];
  readonly dokular = new Map<string, Texture>();

  /** olcek: bir dünya birimine düşen cihaz pikseli (zum 1'de, tam DPR) */
  /** ikiKuvveti: yalnız WebGL1'de gerekir (NPOT mipmap yok); WebGL2/WebGPU'da sayfa gerektiği kadar uzun olur, boşa bellek harcanmaz */
  constructor(readonly olcek: number, private readonly enBuyuk = 4096, private readonly ikiKuvveti = false) {}

  ekle(ad: string, w: number, h: number, ciz: Cizici): void {
    this.bekleyen.push({ ad, w, h, ciz, pw: Math.ceil(w * this.olcek), ph: Math.ceil(h * this.olcek), x: 0, y: 0, sayfa: 0 });
  }

  /** atlasa girmeyen, kendi kaynağı olan (döşenebilir / tekrar eden) doku */
  tekil(ad: string, w: number, h: number, ciz: Cizici, tekrar = false): Texture {
    const pw = Math.max(1, Math.round(w * this.olcek)), ph = Math.max(1, Math.round(h * this.olcek));
    const tuval = document.createElement('canvas');
    tuval.width = pw; tuval.height = ph;
    const c = tuval.getContext('2d')!;
    c.setTransform(pw / w, 0, 0, ph / h, 0, 0);
    ciz(c, w, h);
    const kaynak = new CanvasSource({ resource: tuval, resolution: pw / w, autoGenerateMipmaps: true, scaleMode: 'linear', addressMode: tekrar ? 'repeat' : 'clamp-to-edge' });
    this.kaynaklar.push(kaynak);
    const t = new Texture({ source: kaynak });
    this.dokular.set(ad, t);
    return t;
  }

  /** bekleyenleri raf yöntemiyle atlas sayfalarına yerleştirip pişirir */
  pisir(): void {
    const sirali = this.bekleyen.slice().sort((a, b) => b.ph - a.ph);
    const gen = this.enBuyuk;
    let sayfa = 0, x = PAY, y = PAY, rafYuk = 0;
    const sayfaYuk: number[] = [0];
    for (const b of sirali) {
      if (b.pw + 2 * PAY > gen) throw new Error(`doku atlasa sığmıyor: ${b.ad}`);
      if (x + b.pw + PAY > gen) { x = PAY; y += rafYuk + PAY; rafYuk = 0; }
      if (y + b.ph + PAY > gen) { sayfa++; sayfaYuk.push(0); x = PAY; y = PAY; rafYuk = 0; }
      b.x = x; b.y = y; b.sayfa = sayfa;
      x += b.pw + PAY;
      rafYuk = Math.max(rafYuk, b.ph);
      sayfaYuk[sayfa] = Math.max(sayfaYuk[sayfa], y + b.ph + PAY);
    }
    for (let s = 0; s <= sayfa; s++) {
      const tuval = document.createElement('canvas');
      tuval.width = gen;
      // WebGL1: yükseklik 2'nin kuvvetine (mipmap güvenliği); değilse 64'ün katına (2100 px için 4096 açmak 30 MB israftır)
      let yk = 256;
      if (this.ikiKuvveti) while (yk < sayfaYuk[s]) yk *= 2;
      else yk = Math.max(64, Math.ceil(sayfaYuk[s] / 64) * 64);
      tuval.height = Math.min(gen, yk);
      const c = tuval.getContext('2d')!;
      for (const b of sirali) {
        if (b.sayfa !== s) continue;
        c.save();
        c.beginPath(); c.rect(b.x - 1, b.y - 1, b.pw + 2, b.ph + 2); c.clip();
        c.setTransform(this.olcek, 0, 0, this.olcek, b.x, b.y);
        b.ciz(c, b.w, b.h);
        c.restore();
      }
      const kaynak = new CanvasSource({ resource: tuval, resolution: this.olcek, autoGenerateMipmaps: true, scaleMode: 'linear' });
      this.kaynaklar.push(kaynak);
      for (const b of sirali) {
        if (b.sayfa !== s) continue;
        this.dokular.set(b.ad, new Texture({ source: kaynak, frame: new Rectangle(b.x / this.olcek, b.y / this.olcek, b.w, b.h) }));
      }
    }
    this.bekleyen.length = 0;
  }

  al(ad: string): Texture {
    const t = this.dokular.get(ad);
    if (!t) throw new Error(`doku yok: ${ad}`);
    return t;
  }

  yokEt(): void {
    for (const t of this.dokular.values()) t.destroy(false);
    for (const k of this.kaynaklar) tuvalBirak(k);
    this.dokular.clear();
    this.kaynaklar.length = 0;
  }
}
