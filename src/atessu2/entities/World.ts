/**
 * Saf benzetim (Pixi'siz, DOM'suz): sabit adımlı AABB fiziği, düzenekler, kurallar.
 * Bölüm yüklemesi (yukle) bellek ayırır; güncelle() ve yeniden başlatma (sifirla) ayırmaz.
 */
import { Olay, type EventBus } from '../core/EventBus';
import type { BolumTanim } from '../levels';
import { Dugme, Elmas, Govde, Hucre, Kapi, Karakter, Kol, Kutu, Mesale, Platform, TILE, Tur } from './Varliklar';

export const YERCEKIMI = 1900;
export const KOSU = 210;
export const ZIPLAMA = 660;
export const DUSME_EN_COK = 900;
const KOYOTE = 0.09;
const TAMPON = 0.12;
const GRUP_SAYISI = 8;

/** bir oyuncunun bu adımdaki girdisi: eksen -1..1, zıplama basılı mı, basıldı mı (kenar; benzetim tüketir) */
export class Girdi {
  eksen = 0;
  zipla = false;
  ziplaBasildi = false;
}

export class World {
  gen = 0; yuk = 0;
  /** gen × yuk hücre kodu */
  izgara = new Uint8Array(0);
  readonly kor = new Karakter(Tur.Kor);
  readonly damla = new Karakter(Tur.Damla);
  readonly karakterler: Karakter[] = [this.kor, this.damla];
  kutular: Kutu[] = [];
  platformlar: Platform[] = [];
  dugmeler: Dugme[] = [];
  kollar: Kol[] = [];
  elmaslar: Elmas[] = [];
  kapilar: Kapi[] = [];
  mesaleler: Mesale[] = [];
  readonly grupEtkin = new Uint8Array(GRUP_SAYISI);
  readonly girdiler: [Girdi, Girdi] = [new Girdi(), new Girdi()];
  tanim: BolumTanim | null = null;
  sure = 0;
  /** 0 oynanıyor · 1 ölüm (bekleme) · 2 bitti */
  durum = 0;
  private bekleme = 0;
  private bitisSayac = 0;
  korElmas = 0; damlaElmas = 0; korElmasTop = 0; damlaElmasTop = 0;
  private sonSaniye = -1;
  private sonKapida = 0;

  constructor(private readonly bus: EventBus | null = null) {}

  /** bölüm yükle (bellek ayırır; sıcak yol değildir) */
  yukle(t: BolumTanim): void {
    this.tanim = t;
    this.yuk = t.harita.length;
    this.gen = t.harita[0].length;
    this.izgara = new Uint8Array(this.gen * this.yuk);
    this.kutular = []; this.platformlar = []; this.dugmeler = []; this.kollar = []; this.elmaslar = []; this.kapilar = []; this.mesaleler = [];
    for (let y = 0; y < this.yuk; y++) {
      const satir = t.harita[y];
      if (satir.length !== this.gen) throw new Error(`${t.id}: ${y}. satırın uzunluğu ${satir.length}, beklenen ${this.gen}`);
      for (let x = 0; x < this.gen; x++) {
        const c = satir[x];
        const px = x * TILE, py = y * TILE;
        let h = Hucre.Bos;
        switch (c) {
          case '#': h = Hucre.Kaya; break;
          case 'L': h = Hucre.Lav; break;
          case 'S': h = Hucre.Su; break;
          case 'Z': h = Hucre.Zehir; break;
          case 'K': this.kor.ix = px + (TILE - this.kor.w) / 2; this.kor.iy = py + TILE - this.kor.h; break;
          case 'D': this.damla.ix = px + (TILE - this.damla.w) / 2; this.damla.iy = py + TILE - this.damla.h; break;
          case 'r': this.elmaslar.push(new Elmas(px, py, Tur.Kor)); break;
          case 'b': this.elmaslar.push(new Elmas(px, py, Tur.Damla)); break;
          case 'f': this.kapilar.push(new Kapi(px, py, Tur.Kor)); break;
          case 'd': this.kapilar.push(new Kapi(px, py, Tur.Damla)); break;
          case 't': this.mesaleler.push(new Mesale(px, py)); break;
          case 'B': { const k = new Kutu(); k.ix = px + 1; k.iy = py + TILE - k.h; this.kutular.push(k); break; }
          case '1': case '2': case '3': case '4': this.dugmeler.push(new Dugme(px, py, c.charCodeAt(0) - 48)); break;
          case '5': case '6': case '7': case '8': this.kollar.push(new Kol(px, py, c.charCodeAt(0) - 52)); break;
          case '.': break;
          default: throw new Error(`${t.id}: bilinmeyen hücre '${c}' (${x},${y})`);
        }
        this.izgara[y * this.gen + x] = h;
      }
    }
    for (const p of t.platformlar ?? []) {
      const pl = new Platform(p.w * TILE, p.h * TILE, p.grup);
      pl.ax = p.x * TILE; pl.ay = p.y * TILE; pl.bx = p.bx * TILE; pl.by = p.by * TILE;
      pl.salinim = !!p.salinim;
      if (p.hiz) pl.hiz = p.hiz;
      this.platformlar.push(pl);
    }
    this.korElmasTop = this.elmaslar.filter((e) => e.tur === Tur.Kor).length;
    this.damlaElmasTop = this.elmaslar.length - this.korElmasTop;
    this.sifirla();
  }

  /** bölümü baştan başlat (bellek ayırmaz) */
  sifirla(): void {
    this.kor.sifirla(); this.damla.sifirla();
    for (let i = 0; i < this.kutular.length; i++) this.kutular[i].sifirla();
    for (let i = 0; i < this.platformlar.length; i++) this.platformlar[i].sifirla();
    for (let i = 0; i < this.dugmeler.length; i++) { this.dugmeler[i].basili = false; this.dugmeler[i].basim = 0; }
    for (let i = 0; i < this.kollar.length; i++) { this.kollar[i].acik = false; this.kollar[i].aci = -1; }
    for (let i = 0; i < this.elmaslar.length; i++) { this.elmaslar[i].alindi = false; this.elmaslar[i].sonum = 1; }
    for (let i = 0; i < this.kapilar.length; i++) { this.kapilar[i].dolu = false; this.kapilar[i].acilma = 0; }
    this.grupEtkin.fill(0);
    for (let i = 0; i < 2; i++) { const g = this.girdiler[i]; g.eksen = 0; g.zipla = false; g.ziplaBasildi = false; }
    this.sure = 0; this.durum = 0; this.bekleme = 0; this.bitisSayac = 0;
    this.korElmas = 0; this.damlaElmas = 0; this.sonSaniye = -1; this.sonKapida = 0;
    this.bus?.emit(Olay.ElmasToplam, this.korElmasTop, this.damlaElmasTop);
    this.bus?.emit(Olay.Elmas, 0, 0);
    this.bus?.emit(Olay.Sure, 0);
    this.bus?.emit(Olay.Kapida, 0, 0);
  }

  hucre(x: number, y: number): number {
    if (x < 0 || x >= this.gen || y < 0 || y >= this.yuk) return Hucre.Kaya;
    return this.izgara[y * this.gen + x];
  }

  /* ---------------- çarpışma ---------------- */

  /** yatay hareket: döşeme, platform ve kutulara göre kırpar; itebilir ise kutuyu iter. Gerçek yer değişimini döndürür. */
  hareketX(g: Govde, dx: number, itebilir: boolean): number {
    if (dx === 0) return 0;
    let nx = g.x + dx;
    const ust = g.y + 0.01, alt = g.y + g.h - 0.01;
    const ty0 = Math.floor(ust / TILE), ty1 = Math.floor(alt / TILE);
    if (dx > 0) {
      const tx = Math.floor((nx + g.w - 0.001) / TILE);
      for (let ty = ty0; ty <= ty1; ty++) if (this.hucre(tx, ty) !== Hucre.Bos) { nx = Math.min(nx, tx * TILE - g.w); break; }
    } else {
      const tx = Math.floor(nx / TILE);
      for (let ty = ty0; ty <= ty1; ty++) if (this.hucre(tx, ty) !== Hucre.Bos) { nx = Math.max(nx, (tx + 1) * TILE); break; }
    }
    for (let i = 0; i < this.platformlar.length; i++) {
      const p = this.platformlar[i];
      if (alt <= p.y || ust >= p.y + p.h) continue;
      if (dx > 0 && g.x + g.w <= p.x + 0.01 && nx + g.w > p.x) nx = p.x - g.w;
      else if (dx < 0 && g.x >= p.x + p.w - 0.01 && nx < p.x + p.w) nx = p.x + p.w;
    }
    for (let i = 0; i < this.kutular.length; i++) {
      const b = this.kutular[i];
      if (b === g) continue;
      if (alt <= b.y || ust >= b.y + b.h) continue;
      if (dx > 0 && g.x + g.w <= b.x + 0.01 && nx + g.w > b.x) {
        if (itebilir) this.hareketX(b, nx + g.w - b.x, false);
        nx = Math.min(nx, b.x - g.w);
      } else if (dx < 0 && g.x >= b.x + b.w - 0.01 && nx < b.x + b.w) {
        if (itebilir) this.hareketX(b, nx - (b.x + b.w), false);
        nx = Math.max(nx, b.x + b.w);
      }
    }
    const d = nx - g.x;
    g.x = nx;
    if (Math.abs(d) < Math.abs(dx) - 0.001) g.vx = 0;
    return d;
  }

  /** dikey hareket: yere değince yerde/zeminPlat ayarlanır */
  hareketY(g: Govde, dy: number): number {
    let ny = g.y + dy;
    const sol = g.x + 0.01, sag = g.x + g.w - 0.01;
    const tx0 = Math.floor(sol / TILE), tx1 = Math.floor(sag / TILE);
    let yer = false;
    let plat = -1;
    if (dy > 0) {
      const ty = Math.floor((ny + g.h - 0.001) / TILE);
      for (let tx = tx0; tx <= tx1; tx++) if (this.hucre(tx, ty) !== Hucre.Bos && ty * TILE - g.h < ny + 0.001) { ny = ty * TILE - g.h; yer = true; break; }
    } else if (dy < 0) {
      const ty = Math.floor(ny / TILE);
      for (let tx = tx0; tx <= tx1; tx++) if (this.hucre(tx, ty) !== Hucre.Bos) { ny = (ty + 1) * TILE; g.vy = 0; break; }
    }
    for (let i = 0; i < this.platformlar.length; i++) {
      const p = this.platformlar[i];
      if (sag <= p.x || sol >= p.x + p.w) continue;
      if (dy >= 0 && g.y + g.h <= p.y + 0.5 && ny + g.h >= p.y - 0.001) { if (ny > p.y - g.h || !yer) { ny = p.y - g.h; yer = true; plat = i; } }
      else if (dy < 0 && g.y >= p.y + p.h - 0.5 && ny < p.y + p.h) { ny = p.y + p.h; g.vy = 0; }
    }
    for (let i = 0; i < this.kutular.length; i++) {
      const b = this.kutular[i];
      if (b === g) continue;
      if (sag <= b.x || sol >= b.x + b.w) continue;
      if (dy >= 0 && g.y + g.h <= b.y + 0.5 && ny + g.h >= b.y - 0.001) { if (ny > b.y - g.h || !yer) { ny = b.y - g.h; yer = true; plat = -1; } }
      else if (dy < 0 && g.y >= b.y + b.h - 0.5 && ny < b.y + b.h) { ny = b.y + b.h; g.vy = 0; }
    }
    const d = ny - g.y;
    g.y = ny;
    if (dy >= 0) {
      g.yerde = yer;
      g.zeminPlat = plat;
      if (yer && g.vy > 0) g.vy = 0;
    }
    return d;
  }

  private cakisir(g: Govde, x: number, y: number, w: number, h: number): boolean {
    return g.x < x + w && g.x + g.w > x && g.y < y + h && g.y + g.h > y;
  }

  /* ---------------- adım ---------------- */

  guncelle(dt: number): void {
    const kc = this.karakterler;
    for (let i = 0; i < 2; i++) { kc[i].px = kc[i].x; kc[i].py = kc[i].y; }
    for (let i = 0; i < this.kutular.length; i++) { const b = this.kutular[i]; b.px = b.x; b.py = b.y; }
    for (let i = 0; i < this.platformlar.length; i++) { const p = this.platformlar[i]; p.px = p.x; p.py = p.y; }

    if (this.durum === 1) {
      this.bekleme -= dt;
      if (this.bekleme <= 0) { this.sifirla(); this.bus?.emit(Olay.Yeniden); }
      return;
    }
    if (this.durum === 2) return;

    this.sure += dt;
    const sn = Math.floor(this.sure);
    if (sn !== this.sonSaniye) { this.sonSaniye = sn; this.bus?.emit(Olay.Sure, sn); }

    this.dugmeGuncelle(dt);
    this.kolGuncelle(dt);
    for (let i = 0; i < this.platformlar.length; i++) this.platformGuncelle(i, dt);
    for (let i = 0; i < 2; i++) this.karakterGuncelle(kc[i], this.girdiler[i], dt);
    for (let i = 0; i < this.kutular.length; i++) this.kutuGuncelle(this.kutular[i], dt);
    this.tehlike();
    if (this.durum !== 0) return;
    this.elmasGuncelle(dt);
    this.kapiGuncelle(dt);
  }

  private karakterGuncelle(c: Karakter, g: Girdi, dt: number): void {
    if (!c.canli) { g.ziplaBasildi = false; return; }
    const hedef = g.eksen * KOSU;
    const ivme = c.yerde ? 2800 : 1700;
    if (c.vx < hedef) c.vx = Math.min(hedef, c.vx + ivme * dt);
    else if (c.vx > hedef) c.vx = Math.max(hedef, c.vx - ivme * dt);
    if (g.eksen > 0.1) c.yon = 1; else if (g.eksen < -0.1) c.yon = -1;

    c.koyote = c.yerde ? KOYOTE : c.koyote - dt;
    if (g.ziplaBasildi) { c.tampon = TAMPON; g.ziplaBasildi = false; } else c.tampon -= dt;
    if (c.tampon > 0 && c.koyote > 0) {
      c.vy = -ZIPLAMA; c.tampon = 0; c.koyote = 0; c.yerde = false; c.zeminPlat = -1;
      this.bus?.emit(Olay.Zipla, c.tur);
    }
    // değişken zıplama: tuş bırakılınca yükseliş kısalır
    if (c.vy < 0 && !g.zipla) c.vy += YERCEKIMI * 1.4 * dt;
    c.vy += YERCEKIMI * dt;
    if (c.vy > DUSME_EN_COK) c.vy = DUSME_EN_COK;

    const oncekiYerde = c.yerde;
    const dusus = c.vy;
    this.hareketX(c, c.vx * dt, true);
    this.hareketY(c, c.vy * dt);
    if (c.yerde && !oncekiYerde) c.inis = Math.min(1, dusus / DUSME_EN_COK + 0.2);
    c.inis = Math.max(0, c.inis - dt * 4);
    c.havada = c.yerde ? 0 : c.havada + dt;
    // dünya sınırı
    if (c.x < 0) c.x = 0;
    if (c.x + c.w > this.gen * TILE) c.x = this.gen * TILE - c.w;
  }

  private kutuGuncelle(b: Kutu, dt: number): void {
    b.vy += YERCEKIMI * dt;
    if (b.vy > DUSME_EN_COK) b.vy = DUSME_EN_COK;
    this.hareketY(b, b.vy * dt);
  }

  private platformGuncelle(i: number, dt: number): void {
    const p = this.platformlar[i];
    let hx: number, hy: number;
    p.dx = 0; p.dy = 0;
    if (p.salinim) {
      if (p.bekle > 0) { p.bekle -= dt; return; }
      hx = p.yonB ? p.bx : p.ax; hy = p.yonB ? p.by : p.ay;
    } else {
      const etkin = this.grupEtkin[p.grup] === 1;
      hx = etkin ? p.bx : p.ax; hy = etkin ? p.by : p.ay;
    }
    const ex = hx - p.x, ey = hy - p.y;
    const uz = Math.sqrt(ex * ex + ey * ey);
    if (uz < 0.01) {
      p.x = hx; p.y = hy;
      if (p.salinim) { p.yonB = !p.yonB; p.bekle = 0.8; }
      return;
    }
    const adim = Math.min(uz, p.hiz * dt);
    const dx = adim === uz ? ex : ex / uz * adim, dy = adim === uz ? ey : ey / uz * adim;
    // aşağı inerken altta (binici olmayan) bir gövde varsa dur
    if (dy > 0) {
      for (let k = 0; k < 2 + this.kutular.length; k++) {
        const g: Govde = k < 2 ? this.karakterler[k] : this.kutular[k - 2];
        if (g.zeminPlat === i && g.yerde) continue;
        if (g.x < p.x + dx + p.w && g.x + g.w > p.x + dx && g.y < p.y + dy + p.h && g.y + g.h > p.y + dy && g.y >= p.y + p.h - 1) return;
      }
    }
    const yukari = dy < 0;
    if (yukari) this.binicileriTasi(i, dx, dy);
    p.x += dx; p.y += dy;
    p.dx = dx; p.dy = dy;
    if (!yukari) this.binicileriTasi(i, dx, dy);
    // yukarı çıkan platform üstüne gelenleri iter
    if (yukari) {
      for (let k = 0; k < 2 + this.kutular.length; k++) {
        const g: Govde = k < 2 ? this.karakterler[k] : this.kutular[k - 2];
        if (this.cakisir(g, p.x, p.y, p.w, p.h) && g.y + g.h - p.y < 20) { g.y = p.y - g.h; g.yerde = true; g.zeminPlat = i; if (g.vy > 0) g.vy = 0; }
      }
    }
    // yatay itme (kapı gibi yan yana kayan platformlar)
    if (dx !== 0) {
      for (let k = 0; k < 2 + this.kutular.length; k++) {
        const g: Govde = k < 2 ? this.karakterler[k] : this.kutular[k - 2];
        if (g.zeminPlat === i) continue;
        if (this.cakisir(g, p.x, p.y, p.w, p.h)) g.x = dx > 0 ? p.x + p.w : p.x - g.w;
      }
    }
  }

  private binicileriTasi(i: number, dx: number, dy: number): void {
    for (let k = 0; k < 2 + this.kutular.length; k++) {
      const g: Govde = k < 2 ? this.karakterler[k] : this.kutular[k - 2];
      if (g.zeminPlat !== i || !g.yerde) continue;
      if (dx !== 0) this.hareketX(g, dx, false);
      if (dy < 0) { g.y += dy; }
      else if (dy > 0) { g.y += dy; }
    }
  }

  private dugmeGuncelle(dt: number): void {
    for (let i = 0; i < this.grupEtkin.length; i++) this.grupEtkin[i] = 0;
    for (let i = 0; i < this.dugmeler.length; i++) {
      const d = this.dugmeler[i];
      let bas = false;
      const rx = d.x + 3, ry = d.y + TILE - 10, rw = TILE - 6, rh = 12;
      for (let k = 0; k < 2 && !bas; k++) if (this.karakterler[k].canli && this.cakisir(this.karakterler[k], rx, ry, rw, rh)) bas = true;
      for (let k = 0; k < this.kutular.length && !bas; k++) if (this.cakisir(this.kutular[k], rx, ry, rw, rh)) bas = true;
      if (bas !== d.basili) { d.basili = bas; this.bus?.emit(Olay.Dugme, d.grup, bas ? 1 : 0); }
      d.basim += ((bas ? 1 : 0) - d.basim) * Math.min(1, dt * 14);
      if (bas) this.grupEtkin[d.grup] = 1;
    }
    for (let i = 0; i < this.kollar.length; i++) if (this.kollar[i].acik) this.grupEtkin[this.kollar[i].grup] = 1;
  }

  private kolGuncelle(dt: number): void {
    for (let i = 0; i < this.kollar.length; i++) {
      const k = this.kollar[i];
      for (let j = 0; j < 2; j++) {
        const c = this.karakterler[j];
        if (!c.canli || !this.cakisir(c, k.x + 4, k.y + 6, TILE - 8, TILE - 6)) continue;
        if (c.vx > 40 && !k.acik) { k.acik = true; this.bus?.emit(Olay.Kol, k.grup, 1); }
        else if (c.vx < -40 && k.acik) { k.acik = false; this.bus?.emit(Olay.Kol, k.grup, 0); }
      }
      const hedef = k.acik ? 1 : -1;
      k.aci += (hedef - k.aci) * Math.min(1, dt * 12);
      if (k.acik) this.grupEtkin[k.grup] = 1;
    }
  }

  private tehlike(): void {
    for (let i = 0; i < 2; i++) {
      const c = this.karakterler[i];
      if (!c.canli) continue;
      let ol = false;
      if (c.yerde && c.zeminPlat < 0) {
        const ty = Math.floor((c.y + c.h + 1) / TILE);
        const tx0 = Math.floor((c.x + 5) / TILE), tx1 = Math.floor((c.x + c.w - 5) / TILE);
        for (let tx = tx0; tx <= tx1; tx++) {
          const h = this.hucre(tx, ty);
          if (h === Hucre.Zehir || (h === Hucre.Lav && c.tur === Tur.Damla) || (h === Hucre.Su && c.tur === Tur.Kor)) ol = true;
        }
      }
      if (c.y > this.yuk * TILE + 64) ol = true;
      if (ol) this.oldur(c);
    }
  }

  oldur(c: Karakter): void {
    if (this.durum !== 0) return;
    c.canli = false;
    this.durum = 1;
    this.bekleme = 1.1;
    this.bus?.emit(Olay.Olum, c.tur);
  }

  private elmasGuncelle(dt: number): void {
    for (let i = 0; i < this.elmaslar.length; i++) {
      const e = this.elmaslar[i];
      if (e.alindi) { e.sonum = Math.max(0, e.sonum - dt * 3); continue; }
      const c = e.tur === Tur.Kor ? this.kor : this.damla;
      if (c.canli && this.cakisir(c, e.x + 6, e.y + 6, TILE - 12, TILE - 12)) {
        e.alindi = true;
        if (e.tur === Tur.Kor) this.korElmas++; else this.damlaElmas++;
        this.bus?.emit(Olay.Elmas, this.korElmas, this.damlaElmas);
      }
    }
  }

  private kapiGuncelle(dt: number): void {
    let korK = 0, damlaK = 0;
    for (let i = 0; i < this.kapilar.length; i++) {
      const k = this.kapilar[i];
      const c = k.tur === Tur.Kor ? this.kor : this.damla;
      const mx = c.x + c.w / 2;
      k.dolu = c.canli && c.yerde && mx > k.x + 4 && mx < k.x + TILE - 4 && c.y + c.h > k.y && c.y < k.y + TILE;
      k.acilma += ((k.dolu ? 1 : 0) - k.acilma) * Math.min(1, dt * 6);
      if (k.dolu) { if (k.tur === Tur.Kor) korK = 1; else damlaK = 1; }
    }
    this.kor.kapida = korK === 1; this.damla.kapida = damlaK === 1;
    const kod = korK + damlaK * 2;
    if (kod !== this.sonKapida) { this.sonKapida = kod; this.bus?.emit(Olay.Kapida, korK, damlaK); }
    if (korK && damlaK) {
      this.bitisSayac += dt;
      if (this.bitisSayac > 0.6) { this.durum = 2; this.bus?.emit(Olay.Bitti, this.sure, this.korElmas + this.damlaElmas); }
    } else this.bitisSayac = 0;
  }
}
