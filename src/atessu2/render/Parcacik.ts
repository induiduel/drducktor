/**
 * Parçacıklar: ObjectPool'dan sprite + Float32Array durum. Yayma ve güncelleme bellek ayırmaz.
 * Toplamsal (add) karışımlı tek kapta: hepsi aynı atlas dokusundan, tek toplu çizim.
 */
import { Container, Sprite, type Texture } from 'pixi.js';
import { ObjectPool } from '../entities/ObjectPool';

const ALAN = 9; // x y vx vy omur toplamOmur boy yercekimi surtunme
export const enum Tip { Kivilcim = 0, Damlacik = 1, Toz = 2, Pirilti = 3 }

let rs = 0x9e3779b9;
/** hızlı belirlenimci rastgele (0..1), bellek ayırmaz */
export function rastgele(): number {
  rs ^= rs << 13; rs >>>= 0; rs ^= rs >> 17; rs ^= rs << 5; rs >>>= 0;
  return rs / 4294967296;
}

export class Parcaciklar {
  readonly kap = new Container();
  private readonly havuz: ObjectPool<Sprite>;
  private readonly veri: Float32Array;
  private readonly etkin: Int32Array;
  private etkinSayi = 0;

  /** duman kipi: normal karışım, parçacık ömrü boyunca büyür, sürüklenirken yavaşlar, saydamlaşır */
  constructor(doku: Texture, kapasite = 384, private readonly duman = false) {
    this.kap.blendMode = duman ? 'normal' : 'add';
    this.havuz = new ObjectPool(kapasite, () => {
      const s = new Sprite(doku);
      s.anchor.set(0.5);
      s.visible = false;
      this.kap.addChild(s);
      return s;
    });
    this.veri = new Float32Array(kapasite * ALAN);
    this.etkin = new Int32Array(kapasite);
  }

  yay(x: number, y: number, vx: number, vy: number, omur: number, boy: number, renk: number, yercekimi: number): void {
    const i = this.havuz.al();
    if (i < 0) return;
    const o = i * ALAN, v = this.veri;
    v[o] = x; v[o + 1] = y; v[o + 2] = vx; v[o + 3] = vy; v[o + 4] = omur; v[o + 5] = omur; v[o + 6] = boy; v[o + 7] = yercekimi; v[o + 8] = 0;
    const s = this.havuz.ogeler[i];
    s.tint = renk; s.visible = true; s.position.set(x, y);
    this.etkin[this.etkinSayi++] = i;
  }

  /** patlama: n parçacık rastgele yönlere */
  patlat(x: number, y: number, n: number, hiz: number, renk: number, boy: number, yercekimi: number, omur = 0.8): void {
    for (let k = 0; k < n; k++) {
      const a = rastgele() * Math.PI * 2, h = hiz * (0.35 + rastgele() * 0.65);
      this.yay(x, y, Math.cos(a) * h, Math.sin(a) * h - hiz * 0.3, omur * (0.6 + rastgele() * 0.6), boy * (0.6 + rastgele() * 0.8), renk, yercekimi);
    }
  }

  guncelle(dt: number): void {
    const v = this.veri;
    for (let k = 0; k < this.etkinSayi; k++) {
      const i = this.etkin[k];
      const o = i * ALAN;
      v[o + 4] -= dt;
      const s = this.havuz.ogeler[i];
      if (v[o + 4] <= 0) {
        s.visible = false;
        this.havuz.birak(i);
        this.etkin[k] = this.etkin[--this.etkinSayi];
        k--;
        continue;
      }
      v[o + 3] += v[o + 7] * dt;
      v[o] += v[o + 2] * dt; v[o + 1] += v[o + 3] * dt;
      const t = v[o + 4] / v[o + 5];
      s.position.set(v[o], v[o + 1]);
      if (this.duman) {
        const sn = 1 - dt * 1.6; v[o + 2] *= sn; v[o + 3] *= sn;
        s.alpha = (t > 0.85 ? (1 - t) / 0.15 : t / 0.85) * 0.6;
        s.scale.set(v[o + 6] * (0.45 + (1 - t) * 1.2));
        s.rotation += dt * 0.6;
      } else {
        s.alpha = t < 0.3 ? t / 0.3 : 1;
        s.scale.set(v[o + 6] * (0.4 + t * 0.6));
      }
    }
  }

  temizle(): void {
    for (let k = 0; k < this.etkinSayi; k++) { const i = this.etkin[k]; this.havuz.ogeler[i].visible = false; this.havuz.birak(i); }
    this.etkinSayi = 0;
  }

  get sayi(): number { return this.etkinSayi; }
}
