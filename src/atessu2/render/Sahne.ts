/**
 * Sahne: benzetim durumunu (World) Pixi sahne ağacına yansıtır. Kurulum (kur) bellek ayırır; ciz() ayırmaz:
 * konumlar iki fizik adımı arasında ara değerle yerleşir, ekran dışındakiler gizlenir, karanlık bölümde ışıklar
 * ekran boyu bir RenderTexture'a 'erase' karışımıyla oyulur.
 */
import { Container, RenderTexture, Sprite, Texture, TilingSprite, type Application } from 'pixi.js';
import { Hucre, TILE, Tur, type Karakter } from '../entities/Varliklar';
import type { World } from '../entities/World';
import { Camera, GORUS_GEN, GORUS_YUK } from './Camera';
import { RENK } from './Gorseller';
import { Parcaciklar, rastgele } from './Parcacik';
import type { TextureBaker } from './TextureBaker';

interface KarakterGorunum { kap: Container; govde: Sprite; isik: Sprite; uc: Sprite; dil1: Sprite; dil2: Sprite; gozler: Sprite[]; bebekler: Sprite[]; adim: number; kirp: number; olu: boolean; indi: boolean }

export class Sahne {
  readonly kamera = new Camera();
  private readonly kok = new Container();
  private readonly dunya = new Container();
  private readonly arkaIsik = new Container();
  private readonly platKatman = new Container();
  private readonly zemin = new Container();
  private readonly duzenek = new Container();
  private readonly onIsik = new Container();
  private readonly varlik = new Container();
  private gok!: Sprite;
  private sutun!: TilingSprite;
  private yildiz!: Parcaciklar;
  private dalgalar: TilingSprite[] = [];
  private sallanan: Sprite[] = [];
  private susIsik: Sprite[] = [];
  private mantarlar: number[] = [];
  private dalgaHiz = new Float32Array(0);
  private golge!: Sprite;
  private duvar!: TilingSprite;
  private parcacik!: Parcaciklar;

  /** ekran dışı gizlenecek durağan nesneler ve dünya sınırları (x, y, w, h) */
  private statik: Container[] = [];
  private sinir = new Float32Array(0);

  private sivilar: Sprite[] = [];
  private siviVeri = new Float32Array(0); // x, y, tür
  private elmasS: Sprite[] = [];
  private elmasIsik: Sprite[] = [];
  private elmasEfekt = new Uint8Array(0);
  private kapiCerceve: Sprite[] = [];
  private kapiIc: Sprite[] = [];
  private kapiIsik: Sprite[] = [];
  private dugmeBas: Sprite[] = [];
  private kolSap: Sprite[] = [];
  private mesaleAlev: Sprite[] = [];
  private mesaleIsik: Sprite[] = [];
  private platS: Sprite[] = [];
  private platIsaret: Sprite[] = [];
  private kutuS: Sprite[] = [];
  private kar: KarakterGorunum[] = [];

  // karanlık
  private karanlik = false;
  private rt: RenderTexture | null = null;
  private karanlikS: Sprite | null = null;
  private readonly isikKap = new Container();
  private perde: Sprite | null = null;
  private isiklar: Sprite[] = [];
  /** ışık kaynağı: dünya x, y, yarıçap, tür (0 karakter K,1 D, 2 meşale, 3 elmas, 4 kapı, 5 sıvı) */
  private isikVeri = new Float32Array(0);

  private zaman = 0;
  private dpr = 1;

  constructor(private readonly app: Application, private readonly w: World, private readonly baker: TextureBaker) {}

  kur(ekranGen: number, ekranYuk: number, dpr: number): void {
    const b = this.baker, w = this.w;
    this.dpr = dpr;
    this.karanlik = !!w.tanim?.karanlik;
    this.gok = new Sprite(b.al('gok'));
    this.golge = new Sprite(b.al('golge'));
    this.duvar = new TilingSprite({ texture: b.al('duvar'), width: w.gen * TILE, height: w.yuk * TILE });
    this.duvar.alpha = this.karanlik ? 0.85 : 0.8;
    this.arkaIsik.blendMode = 'add';
    this.onIsik.blendMode = 'add';
    this.parcacik = new Parcaciklar(b.al('nokta'), 640);
    this.yildiz = new Parcaciklar(b.al('yildiz'), 64);
    this.sutun = new TilingSprite({ texture: b.al('sutun'), width: ekranGen, height: ekranYuk });
    this.sutun.alpha = this.karanlik ? 0.5 : 0.85;

    this.kok.addChild(this.gok, this.sutun, this.dunya);
    this.dunya.addChild(this.duvar, this.arkaIsik, this.platKatman, this.zemin, this.duzenek, this.varlik, this.onIsik, this.parcacik.kap, this.yildiz.kap);

    const statik: Container[] = [], sinir: number[] = [];
    const ekleStatik = (s: Container, x: number, y: number, gw: number, gh: number) => { statik.push(s); sinir.push(x, y, gw, gh); };

    // döşeme
    const kati = (x: number, y: number) => w.hucre(x, y) !== Hucre.Bos;
    const siviVeri: number[] = [];
    for (let y = 0; y < w.yuk; y++) for (let x = 0; x < w.gen; x++) {
      const h = w.hucre(x, y);
      if (h === Hucre.Bos) continue;
      const m = (kati(x, y - 1) ? 1 : 0) | (kati(x + 1, y) ? 2 : 0) | (kati(x, y + 1) ? 4 : 0) | (kati(x - 1, y) ? 8 : 0);
      let ad: string;
      if (h === Hucre.Kaya) ad = `kaya_${m}_${(x * 7 + y * 13) % 3}`;
      else {
        const tur = h === Hucre.Lav ? 'lav' : h === Hucre.Su ? 'su' : 'zehir';
        // sıvının yanında başka sıvı da "kapalı" sayılır: havuz kenarı yalnız gerçek boşlukta çizilir
        ad = `sivi_${tur}_${m & 10}`;
        siviVeri.push(x * TILE, y * TILE, h);
      }
      const s = new Sprite(b.al(ad));
      s.position.set(x * TILE, y * TILE);
      this.zemin.addChild(s);
      ekleStatik(s, x * TILE, y * TILE, TILE, TILE);
    }
    this.siviVeri = new Float32Array(siviVeri);
    const hizlar: number[] = [];
    for (let y = 0; y < w.yuk; y++) for (let x = 0; x < w.gen; x++) {
      const h = w.hucre(x, y);
      if (h < Hucre.Lav || (x > 0 && w.hucre(x - 1, y) === h)) continue;
      let n = 1; while (w.hucre(x + n, y) === h) n++;
      const tur = h === Hucre.Lav ? 'lav' : h === Hucre.Su ? 'su' : 'zehir';
      const d = new TilingSprite({ texture: b.al('dalga_' + tur), width: n * TILE, height: 14 });
      d.position.set(x * TILE, y * TILE - 1);
      this.zemin.addChild(d); this.dalgalar.push(d);
      hizlar.push(h === Hucre.Lav ? 5 : h === Hucre.Su ? 16 : 9);
      ekleStatik(d, x * TILE, y * TILE - 2, n * TILE, 16);
    }
    this.dalgaHiz = new Float32Array(hizlar);
    for (let i = 0; i < siviVeri.length; i += 3) {
      const g = new Sprite(b.al('isik'));
      g.anchor.set(0.5);
      const h = siviVeri[i + 2];
      g.tint = h === Hucre.Lav ? RENK.lav : h === Hucre.Su ? RENK.su : RENK.zehir;
      g.width = 64; g.height = 36;
      g.position.set(siviVeri[i] + 16, siviVeri[i + 1] + 2);
      this.arkaIsik.addChild(g);
      this.sivilar.push(g);
      ekleStatik(g, siviVeri[i] - 16, siviVeri[i + 1] - 16, 64, 36);
    }

    // süsler: kaya üstlerine kristal/mantar/ot/çakıl, tavanlara sarmaşık/zincir, duvara sancak (belirlenimci)
    let tohumS = (w.gen * 131 + w.yuk * 17) >>> 0;
    const rs = () => { tohumS ^= tohumS << 13; tohumS >>>= 0; tohumS ^= tohumS >> 17; tohumS ^= tohumS << 5; tohumS >>>= 0; return tohumS / 4294967296; };
    const dolu = new Set<number>();
    for (const e of w.elmaslar) dolu.add(e.y / TILE * w.gen + e.x / TILE);
    for (const k of w.kapilar) { dolu.add(k.y / TILE * w.gen + k.x / TILE); dolu.add((k.y / TILE - 1) * w.gen + k.x / TILE); }
    for (const d of w.dugmeler) dolu.add(d.y / TILE * w.gen + d.x / TILE);
    for (const d of w.kollar) dolu.add(d.y / TILE * w.gen + d.x / TILE);
    const isikEkle = (x: number, y: number, r: number, renk: number, a: number) => { const g = new Sprite(b.al('isik')); g.anchor.set(0.5); g.tint = renk; g.width = g.height = r; g.alpha = a; g.position.set(x, y); this.arkaIsik.addChild(g); ekleStatik(g, x - r / 2, y - r / 2, r, r); this.susIsik.push(g); };
    for (let y = 1; y < w.yuk; y++) for (let x = 1; x < w.gen - 1; x++) {
      if (w.hucre(x, y) !== Hucre.Kaya) continue;
      const px = x * TILE, py = y * TILE;
      if (w.hucre(x, y - 1) === Hucre.Bos && !dolu.has((y - 1) * w.gen + x)) {
        const r = rs();
        let ad = '', ox = 16, ay = 1;
        if (r < 0.09) ad = rs() < 0.5 ? 'kristal_kor' : rs() < 0.5 ? 'kristal_damla' : 'kristal_mor';
        else if (r < 0.17) ad = 'mantar';
        else if (r < 0.42) { ad = 'ot'; ox = 12 + rs() * 8; }
        else if (r < 0.58) { ad = 'cakil'; }
        if (ad) {
          const sp = new Sprite(b.al(ad)); sp.anchor.set(0.5, ay); sp.position.set(px + ox, py + 1);
          if (rs() < 0.5) sp.scale.x = -1;
          this.duzenek.addChild(sp); ekleStatik(sp, px - 8, py - 30, 48, 32);
          if (ad.startsWith('kristal')) isikEkle(px + ox, py - 10, 60, ad === 'kristal_kor' ? RENK.kor : ad === 'kristal_damla' ? RENK.damla : 0xb070ff, 0.55);
          if (ad === 'mantar') { isikEkle(px + ox, py - 6, 44, 0x4ae0a0, 0.5); this.mantarlar.push(px + ox, py - 8); }
        }
      }
      if (w.hucre(x, y + 1) === Hucre.Bos && y + 1 < w.yuk - 1) {
        const r = rs();
        if (r < 0.14) { const sp = new Sprite(b.al('sarmasik')); sp.anchor.set(0.5, 0); sp.position.set(px + 8 + rs() * 16, py + TILE - 2); sp.scale.y = 0.6 + rs() * 0.6; this.duzenek.addChild(sp); ekleStatik(sp, px, py, TILE, 80); this.sallanan.push(sp); }
        else if (r < 0.2) { const sp = new Sprite(b.al('zincir')); sp.anchor.set(0.5, 0); sp.position.set(px + 16, py + TILE - 2); sp.scale.y = 0.6 + rs() * 0.8; this.duzenek.addChild(sp); ekleStatik(sp, px, py, TILE, 100); this.sallanan.push(sp); }
      }
    }
    for (let x = 4; x < w.gen - 4; x += 7 + Math.floor(rs() * 5)) {
      // sancak: üstü kaya, altında üç boş hücre
      for (let y = 1; y < w.yuk - 4; y++) {
        if (w.hucre(x, y) === Hucre.Kaya && w.hucre(x, y + 1) === Hucre.Bos && w.hucre(x, y + 2) === Hucre.Bos && w.hucre(x, y + 3) === Hucre.Bos && rs() < 0.5) {
          const sp = new Sprite(b.al('sancak')); sp.anchor.set(0.5, 0); sp.position.set(x * TILE + 16, (y + 1) * TILE); sp.alpha = 0.92;
          this.zemin.addChildAt(sp, 0); ekleStatik(sp, x * TILE, (y + 1) * TILE, TILE, 56); this.sallanan.push(sp);
          break;
        }
      }
    }

    // mekanizmalar
    for (const k of w.kapilar) {
      const ad = k.tur === Tur.Kor ? 'kor' : 'damla';
      const isik = new Sprite(b.al('isik')); isik.anchor.set(0.5); isik.tint = k.tur === Tur.Kor ? RENK.kor : RENK.damla; isik.width = 90; isik.height = 110;
      isik.position.set(k.x + 16, k.y); this.arkaIsik.addChild(isik); this.kapiIsik.push(isik);
      const ic = new Sprite(b.al('kapiic_' + ad)); ic.anchor.set(0.5, 0); ic.position.set(k.x + 16, k.y + 32 - 2 - 46);
      const cer = new Sprite(b.al('kapi_' + ad)); cer.anchor.set(0.5, 68 / 70); cer.position.set(k.x + 16, k.y + 32);
      this.duzenek.addChild(ic, cer);
      this.kapiIc.push(ic); this.kapiCerceve.push(cer);
      ekleStatik(cer, k.x - 4, k.y - 40, 40, 72);
      ekleStatik(ic, k.x - 4, k.y - 40, 40, 72);
      ekleStatik(isik, k.x - 30, k.y - 55, 92, 110);
    }
    for (const d of w.dugmeler) {
      const bas = new Sprite(b.al('dugme_bas')); bas.anchor.set(0.5, 1); bas.tint = RENK.grup[d.grup]; bas.position.set(d.x + 16, d.y + 30);
      const taban = new Sprite(b.al('dugme_taban')); taban.anchor.set(0.5, 1); taban.position.set(d.x + 16, d.y + 32);
      this.duzenek.addChild(bas, taban);
      this.dugmeBas.push(bas);
      ekleStatik(bas, d.x, d.y, TILE, TILE); ekleStatik(taban, d.x, d.y, TILE, TILE);
    }
    for (const k of w.kollar) {
      const sap = new Sprite(b.al('kol_sap')); sap.anchor.set(0.5, 1); sap.tint = RENK.grup[k.grup]; sap.position.set(k.x + 16, k.y + 30);
      const taban = new Sprite(b.al('kol_taban')); taban.anchor.set(0.5, 1); taban.position.set(k.x + 16, k.y + 32);
      this.duzenek.addChild(sap, taban);
      this.kolSap.push(sap);
      ekleStatik(sap, k.x - 8, k.y - 8, 48, 40); ekleStatik(taban, k.x, k.y, TILE, TILE);
    }
    for (const m of w.mesaleler) {
      const isik = new Sprite(b.al('isik')); isik.anchor.set(0.5); isik.tint = RENK.mesale; isik.width = isik.height = 150; isik.alpha = 0.55;
      isik.position.set(m.x + 16, m.y + 12); this.arkaIsik.addChild(isik); this.mesaleIsik.push(isik);
      const sap = new Sprite(b.al('mesale')); sap.anchor.set(0.5, 0); sap.position.set(m.x + 16, m.y + 14);
      const alev = new Sprite(b.al('alev')); alev.anchor.set(0.5, 0.9); alev.tint = RENK.mesale; alev.position.set(m.x + 16, m.y + 17); alev.blendMode = 'add';
      this.duzenek.addChild(sap); this.onIsik.addChild(alev); this.mesaleAlev.push(alev);
      ekleStatik(isik, m.x - 60, m.y - 60, 150, 150); ekleStatik(sap, m.x, m.y, TILE, TILE + 8); ekleStatik(alev, m.x, m.y - 8, TILE, TILE);
    }
    for (const e of w.elmaslar) {
      const isik = new Sprite(b.al('isik')); isik.anchor.set(0.5); isik.tint = e.tur === Tur.Kor ? RENK.kor : RENK.damla; isik.width = isik.height = 46; isik.alpha = 0.6;
      isik.position.set(e.x + 16, e.y + 16); this.arkaIsik.addChild(isik); this.elmasIsik.push(isik);
      const s = new Sprite(b.al(e.tur === Tur.Kor ? 'elmas_kor' : 'elmas_damla')); s.anchor.set(0.5); s.position.set(e.x + 16, e.y + 16);
      this.duzenek.addChild(s); this.elmasS.push(s);
      ekleStatik(s, e.x, e.y - 4, TILE, TILE + 8); ekleStatik(isik, e.x - 8, e.y - 8, 48, 48);
    }
    this.elmasEfekt = new Uint8Array(w.elmaslar.length);
    this.statik = statik;
    this.sinir = new Float32Array(sinir);

    // devingen
    for (const p of w.platformlar) {
      const s = new Sprite(b.al(`plat_${p.w}x${p.h}`)); this.platKatman.addChild(s); this.platS.push(s);
      const im = new Sprite(b.al('isaret')); im.anchor.set(0.5); im.tint = RENK.grup[p.grup]; im.visible = !p.salinim; this.platKatman.addChild(im); this.platIsaret.push(im);
    }
    for (let i = 0; i < w.kutular.length; i++) { const s = new Sprite(b.al('kutu')); this.varlik.addChild(s); this.kutuS.push(s); }
    for (const c of w.karakterler) {
      const isik = new Sprite(b.al('isik')); isik.anchor.set(0.5); isik.tint = c.tur === Tur.Kor ? RENK.kor : RENK.damla; isik.width = isik.height = 120; isik.alpha = 0.7;
      this.arkaIsik.addChild(isik);
      const kor = c.tur === Tur.Kor;
      const kap = new Container();
      const govde = new Sprite(b.al(kor ? 'kor' : 'damla')); govde.anchor.set(17 / 34, 41 / 44);
      kap.addChild(govde);
      const gozler: Sprite[] = [], bebekler: Sprite[] = [];
      for (const gx of [-4.5, 4.5]) {
        const gz = new Sprite(b.al('goz_kor')); gz.anchor.set(0.5); gz.position.set(gx, kor ? -13 : -12);
        const bb = new Sprite(b.al(kor ? 'bebek_kor' : 'bebek_damla')); bb.anchor.set(0.5); bb.position.set(gx + 1, kor ? -12.5 : -11.5);
        kap.addChild(gz, bb); gozler.push(gz); bebekler.push(bb);
      }
      if (!kor) { const p = new Sprite(b.al('parlak')); p.anchor.set(0.5); p.position.set(-7, -18); p.alpha = 0.7; kap.addChild(p); }
      const alevYap = (renk: number) => { const a = new Sprite(b.al('alev')); a.anchor.set(0.5, 1); a.blendMode = 'add'; a.tint = renk; a.visible = kor; this.onIsik.addChild(a); return a; };
      const uc = alevYap(0xffc040), dil1 = alevYap(0xff7a20), dil2 = alevYap(0xff9a30);
      this.varlik.addChild(kap);
      this.kar.push({ kap, govde, isik, uc, dil1, dil2, gozler, bebekler, adim: 0, kirp: 1 + c.tur * 1.7, olu: false, indi: false });
    }

    // karanlık katmanı
    if (this.karanlik) {
      this.perde = new Sprite(Texture.WHITE); this.perde.tint = 0x030208; this.perde.alpha = 0.965;
      this.isikKap.addChild(this.perde);
      const v: number[] = [];
      v.push(0, 0, 175, 0, 0, 0, 175, 1);
      for (const m of w.mesaleler) v.push(m.x + 16, m.y + 12, 150, 2);
      for (const e of w.elmaslar) v.push(e.x + 16, e.y + 16, 46, 3);
      for (const k of w.kapilar) v.push(k.x + 16, k.y + 4, 90, 4);
      for (let i = 0; i < this.siviVeri.length; i += 3) v.push(this.siviVeri[i] + 16, this.siviVeri[i + 1] + 4, 56, 5);
      this.isikVeri = new Float32Array(v);
      for (let i = 0; i < v.length / 4; i++) { const s = new Sprite(b.al('isik')); s.anchor.set(0.5); s.blendMode = 'erase'; this.isikKap.addChild(s); this.isiklar.push(s); }
    }
    this.kok.addChild(this.golge);
    this.app.stage.addChild(this.kok);

    this.boyut(ekranGen, ekranYuk);
    const h = this.hedef(1);
    this.kamera.yerles(h[0], h[1], h[2], w.gen * TILE, w.yuk * TILE);
  }

  boyut(gen: number, yuk: number): void {
    this.kamera.boyut(gen, yuk);
    this.gok.width = gen; this.gok.height = yuk;
    this.sutun.width = gen; this.sutun.height = yuk;
    this.golge.width = gen; this.golge.height = yuk;
    if (this.karanlik) {
      this.rt?.destroy(true);
      this.rt = RenderTexture.create({ width: gen, height: yuk, resolution: this.dpr });
      if (!this.karanlikS) { this.karanlikS = new Sprite(this.rt); this.kok.addChildAt(this.karanlikS, this.kok.getChildIndex(this.golge)); }
      else this.karanlikS.texture = this.rt;
      this.perde!.width = gen; this.perde!.height = yuk;
    }
  }

  private readonly hedefSonuc: [number, number, number] = [0, 0, 1];
  /** kamera hedefi: iki karakterin orta noktası ve ikisini sığdıran zum (bellek ayırmaz: sabit dizi döner) */
  private hedef(alfa: number): [number, number, number] {
    const k = this.w.kor, d = this.w.damla;
    const kx = k.px + (k.x - k.px) * alfa + k.w / 2, ky = k.py + (k.y - k.py) * alfa + k.h / 2;
    const dx = d.px + (d.x - d.px) * alfa + d.w / 2, dy = d.py + (d.y - d.py) * alfa + d.h / 2;
    const gen = Math.abs(kx - dx) + 300, yuk = Math.abs(ky - dy) + 220;
    const enAz = Math.min(1, Math.max(GORUS_GEN / (this.w.gen * TILE), GORUS_YUK / (this.w.yuk * TILE)));
    let z = Math.min(1, GORUS_GEN / gen, GORUS_YUK / yuk);
    if (z < enAz) z = enAz;
    const r = this.hedefSonuc;
    r[0] = (kx + dx) / 2; r[1] = (ky + dy) / 2 - 20; r[2] = z;
    return r;
  }

  ciz(alfa: number, dt: number): void {
    const w = this.w, kam = this.kamera;
    this.zaman += dt;
    const t = this.zaman;
    const h = this.hedef(alfa);
    kam.izle(dt, h[0], h[1], h[2], w.gen * TILE, w.yuk * TILE);
    const o = kam.olcek, dpr = this.dpr;
    this.dunya.scale.set(o);
    this.dunya.position.set(Math.round((kam.ekranGen / 2 - (kam.x + kam.sx) * o) * dpr) / dpr, Math.round((kam.ekranYuk / 2 - (kam.y + kam.sy) * o) * dpr) / dpr);

    // uzak sütunlar: yarı hızda kayan paralaks
    this.sutun.tileScale.set(o * 0.8);
    this.sutun.tilePosition.set(-(kam.x + kam.sx) * o * 0.4, -(kam.y + kam.sy) * o * 0.4);
    for (let i = 0; i < this.dalgalar.length; i++) { const d = this.dalgalar[i]; d.tilePosition.x += this.dalgaHiz[i] * dt * (i % 2 ? 1 : -1); }
    // havada süzülen toz / kül
    if (rastgele() < dt * 7) this.parcacik.yay(kam.sol + rastgele() * (kam.sag - kam.sol), kam.ust + rastgele() * (kam.alt - kam.ust), (rastgele() - 0.5) * 10, -4 - rastgele() * 8, 3 + rastgele() * 3, 0.25 + rastgele() * 0.25, this.karanlik ? 0x302018 : 0x6a4028, 0);

    for (let i = 0; i < this.sallanan.length; i++) { const sp = this.sallanan[i]; sp.rotation = Math.sin(t * 1.3 + sp.x * 0.07) * 0.05; }
    for (let i = 0; i < this.susIsik.length; i++) { const g = this.susIsik[i]; g.alpha = 0.45 + Math.sin(t * 1.7 + g.x * 0.13) * 0.12; }
    const mn = this.mantarlar;
    for (let i = 0; i < mn.length; i += 2) if (rastgele() < dt * 0.8 && kam.gorunur(mn[i] - 20, mn[i + 1] - 20, 40, 40)) this.parcacik.yay(mn[i] + (rastgele() - 0.5) * 10, mn[i + 1], (rastgele() - 0.5) * 6, -8 - rastgele() * 8, 2.2, 0.35, 0x4ae0a0, -2);
    // ateşböcekleri
    if (rastgele() < dt * 1.2) this.parcacik.yay(kam.sol + rastgele() * (kam.sag - kam.sol), kam.ust + rastgele() * (kam.alt - kam.ust), (rastgele() - 0.5) * 24, (rastgele() - 0.5) * 16, 4 + rastgele() * 3, 0.5, this.karanlik ? 0x80ffb0 : 0xffd070, 0);

    // ekran dışını gizle
    const s = this.sinir, st = this.statik;
    for (let i = 0; i < st.length; i++) { const j = i * 4; st[i].visible = kam.gorunur(s[j], s[j + 1], s[j + 2], s[j + 3]); }

    // sıvı parıltısı ve lav kıvılcımları
    const sv = this.siviVeri;
    for (let i = 0; i < this.sivilar.length; i++) {
      const g = this.sivilar[i];
      if (!g.visible) continue;
      const x = sv[i * 3], tur = sv[i * 3 + 2];
      g.alpha = 0.42 + Math.sin(t * 2.2 + x * 0.05) * 0.12;
      if (tur === Hucre.Lav && rastgele() < dt * 1.6) this.parcacik.yay(x + rastgele() * TILE, sv[i * 3 + 1] + 2, (rastgele() - 0.5) * 20, -40 - rastgele() * 50, 0.9 + rastgele() * 0.6, 0.35 + rastgele() * 0.3, 0xff8a30, -10);
      else if (tur === Hucre.Su && rastgele() < dt * 0.7) this.parcacik.yay(x + rastgele() * TILE, sv[i * 3 + 1] + 6, 0, -14 - rastgele() * 10, 0.6, 0.3, 0x9adfff, -6);
      else if (tur === Hucre.Zehir && rastgele() < dt * 0.9) this.parcacik.yay(x + rastgele() * TILE, sv[i * 3 + 1] + 2, (rastgele() - 0.5) * 8, -18 - rastgele() * 14, 1.2, 0.5, 0x7dff4a, -4);
    }

    // elmaslar
    for (let i = 0; i < w.elmaslar.length; i++) {
      const e = w.elmaslar[i], sp = this.elmasS[i], is = this.elmasIsik[i];
      if (e.alindi && this.elmasEfekt[i] === 0) {
        this.elmasEfekt[i] = 1;
        this.parcacik.patlat(e.x + 16, e.y + 16, 14, 120, e.tur === Tur.Kor ? 0xffb050 : 0x7fd8ff, 0.5, 60, 0.6);
        this.yildiz.patlat(e.x + 16, e.y + 16, 6, 90, 0xffffff, 0.6, 0, 0.5);
      }
      if (e.alindi && e.sonum <= 0) { sp.visible = false; is.visible = false; continue; }
      const b = Math.sin(t * 3 + e.x * 0.1) * 2;
      sp.y = e.y + 16 + b - (1 - e.sonum) * 14;
      const ol = 1.2 * (e.alindi ? 1 + (1 - e.sonum) * 0.8 : 1 + Math.sin(t * 5 + e.x) * 0.04);
      sp.scale.set(ol); sp.alpha = e.alindi ? e.sonum : 1;
      is.alpha = (0.5 + Math.sin(t * 4 + e.x) * 0.15) * (e.alindi ? e.sonum : 1);
      if (!e.alindi && sp.visible && rastgele() < dt * 0.9) this.yildiz.yay(e.x + 10 + rastgele() * 12, e.y + 8 + rastgele() * 14, 0, 0, 0.45, 0.45 + rastgele() * 0.3, 0xffffff, 0);
    }
    // kapılar
    for (let i = 0; i < w.kapilar.length; i++) {
      const k = w.kapilar[i];
      this.kapiIc[i].scale.y = 1 - k.acilma * 0.85;
      this.kapiIsik[i].alpha = 0.35 + k.acilma * 0.5 + Math.sin(t * 2 + i) * 0.05;
    }
    for (let i = 0; i < w.dugmeler.length; i++) { const d = w.dugmeler[i]; this.dugmeBas[i].y = d.y + 30 + d.basim * 3; }
    for (let i = 0; i < w.kollar.length; i++) this.kolSap[i].rotation = w.kollar[i].aci * 0.7;
    for (let i = 0; i < this.mesaleAlev.length; i++) {
      const a = this.mesaleAlev[i];
      if (!a.visible) continue;
      const f = Math.sin(t * 17 + i * 3) * 0.08 + Math.sin(t * 7.3 + i) * 0.06;
      a.scale.set(1 - f * 0.5, 1 + f);
      this.mesaleIsik[i].alpha = 0.5 + f;
      if (rastgele() < dt * 2.5) this.parcacik.yay(a.x + (rastgele() - 0.5) * 4, a.y - 12, (rastgele() - 0.5) * 12, -30 - rastgele() * 25, 0.7, 0.3, 0xffa040, -10);
    }
    // platformlar ve kutular (ara değer)
    for (let i = 0; i < w.platformlar.length; i++) {
      const p = w.platformlar[i];
      const x = p.px + (p.x - p.px) * alfa, y = p.py + (p.y - p.py) * alfa;
      this.platS[i].position.set(x, y);
      this.platIsaret[i].position.set(x + p.w / 2, y + Math.min(p.h / 2, 8));
    }
    for (let i = 0; i < w.kutular.length; i++) {
      const b = w.kutular[i];
      this.kutuS[i].position.set(b.px + (b.x - b.px) * alfa, b.py + (b.y - b.py) * alfa);
    }
    // karakterler
    for (let i = 0; i < 2; i++) this.karakterCiz(w.karakterler[i], this.kar[i], alfa, dt);

    this.parcacik.guncelle(dt);
    this.yildiz.guncelle(dt);

    if (this.karanlik && this.rt) this.karanlikCiz(alfa);
  }

  private karakterCiz(c: Karakter, g: KarakterGorunum, alfa: number, dt: number): void {
    const vis = c.canli;
    const kor = c.tur === Tur.Kor;
    g.kap.visible = vis; g.isik.visible = vis; g.uc.visible = g.dil1.visible = g.dil2.visible = vis && kor;
    if (!vis) return;
    // göz kırpma ve bakış
    g.kirp -= dt;
    let goz = 1;
    if (g.kirp < 0.12) goz = Math.abs(g.kirp - 0.06) / 0.06 * 0.9 + 0.1;
    if (g.kirp <= 0) g.kirp = 2.2 + rastgele() * 2.8;
    let by = c.vy * 0.0025; if (by > 1.2) by = 1.2; else if (by < -1.2) by = -1.2;
    const bx = Math.abs(c.vx) > 20 ? 1 : 0.4;
    for (let k = 0; k < 2; k++) { g.gozler[k].scale.y = goz; const bb = g.bebekler[k]; bb.scale.y = goz; bb.x = g.gozler[k].x + bx; bb.y = g.gozler[k].y + 0.5 + by; }
    const x = c.px + (c.x - c.px) * alfa + c.w / 2, y = c.py + (c.y - c.py) * alfa + c.h;
    const hiz = Math.abs(c.vx);
    if (c.yerde && hiz > 20) g.adim += dt * hiz * 0.06; else g.adim *= 0.9;
    let sx = 1, sy = 1;
    if (c.yerde) { const b = Math.sin(g.adim) * 0.05 * Math.min(1, hiz / 120); sy += b; sx -= b * 0.6; }
    else if (c.vy < 0) { sy = 1.1; sx = 0.92; }
    else { sy = 1.04; sx = 0.97; }
    sx += c.inis * 0.22; sy -= c.inis * 0.2;
    const nefes = Math.sin(this.zaman * 2.6 + c.tur) * 0.015;
    if (c.inis > 0.55 && g.olu === false && c.havada === 0 && g.adim >= 0) { if (!g.indi) { g.indi = true; for (let k = 0; k < 10; k++) this.parcacik.yay(x + (rastgele() - 0.5) * 18, y, (rastgele() - 0.5) * 140, -20 - rastgele() * 50, 0.45, 0.55, kor ? 0xffa060 : 0x9ae0ff, 400); } } else if (c.inis < 0.1) g.indi = false;
    const B = 1.18;
    g.kap.scale.set(B * sx * c.yon * (1 + nefes), B * sy * (1 - nefes));
    g.kap.position.set(x, y + 1);
    g.kap.rotation = c.vx * 0.0004;
    g.isik.position.set(x, y - 16);
    g.isik.alpha = 0.55 + Math.sin(this.zaman * 9 + c.tur * 2) * 0.05;
    if (c.tur === Tur.Kor) {
      const f = Math.sin(this.zaman * 19) * 0.12 + Math.sin(this.zaman * 31) * 0.06;
      g.uc.position.set(x - c.vx * 0.012, y - 42 * sy);
      g.uc.scale.set(0.9 - f * 0.4, 1.05 + f);
      g.uc.rotation = -c.vx * 0.0016;
      const f1 = Math.sin(this.zaman * 23 + 1) * 0.15, f2 = Math.sin(this.zaman * 17 + 2) * 0.15;
      g.dil1.position.set(x - 7 * c.yon - c.vx * 0.02, y - 31 * sy); g.dil1.scale.set(0.55, 0.75 + f1); g.dil1.rotation = -0.35 * c.yon - c.vx * 0.002;
      g.dil2.position.set(x + 6 * c.yon - c.vx * 0.02, y - 33 * sy); g.dil2.scale.set(0.5, 0.7 + f2); g.dil2.rotation = 0.3 * c.yon - c.vx * 0.002;
      if (rastgele() < dt * 14) this.parcacik.yay(x + (rastgele() - 0.5) * 12, y - 44, (rastgele() - 0.5) * 20 - c.vx * 0.2, -40 - rastgele() * 30, 0.5, 0.3, 0xffb040, -20);
    } else if (hiz > 60 && c.yerde && rastgele() < dt * 8) {
      this.parcacik.yay(x - c.yon * 8, y - 2, -c.vx * 0.15, -30 - rastgele() * 30, 0.4, 0.3, 0x8fe0ff, 500);
    }
  }

  private karanlikCiz(alfa: number): void {
    const kam = this.kamera, v = this.isikVeri, o = kam.olcek;
    for (let i = 0; i < this.isiklar.length; i++) {
      const s = this.isiklar[i];
      const j = i * 4;
      let x = v[j], y = v[j + 1], r = v[j + 2];
      const tur = v[j + 3];
      if (tur < 2) {
        const c = tur === 0 ? this.w.kor : this.w.damla;
        x = c.px + (c.x - c.px) * alfa + c.w / 2; y = c.py + (c.y - c.py) * alfa + c.h / 2;
        if (!c.canli) r = 40;
      } else if (tur === 2) r *= 1 + Math.sin(this.zaman * 13 + i) * 0.04;
      else if (tur === 3) { const e = this.w.elmaslar[i - 2 - this.w.mesaleler.length]; if (e && e.alindi) r *= e.sonum; }
      if (!kam.gorunur(x - r, y - r, r * 2, r * 2) || r < 1) { s.visible = false; continue; }
      s.visible = true;
      s.position.set(kam.ekranX(x), kam.ekranY(y));
      s.width = s.height = r * 2 * o;
    }
    this.app.renderer.render({ container: this.isikKap, target: this.rt!, clear: true });
  }

  /** olay yolundan (main.ts) çağrılır */
  olumEfekti(tur: number): void {
    const c = tur === Tur.Kor ? this.w.kor : this.w.damla;
    const x = c.x + c.w / 2, y = c.y + c.h / 2;
    this.parcacik.patlat(x, y, 36, 220, tur === Tur.Kor ? 0xff7a2a : 0x5ac0ff, 0.8, 500, 0.9);
    this.parcacik.patlat(x, y, 14, 90, 0x6a6a6a, 1.2, -40, 1.2);
    this.kamera.sars(7);
    this.yildiz.patlat(x, y, 8, 140, tur === Tur.Kor ? 0xffd080 : 0xc0f0ff, 0.6, 0, 0.5);
  }

  tozEfekti(tur: number): void {
    const c = tur === Tur.Kor ? this.w.kor : this.w.damla;
    for (let k = 0; k < 6; k++) this.parcacik.yay(c.x + c.w / 2 + (rastgele() - 0.5) * 16, c.y + c.h, (rastgele() - 0.5) * 80, -10 - rastgele() * 30, 0.35, 0.45, c.tur === Tur.Kor ? 0xffa060 : 0x9ae0ff, 200);
  }

  bitisEfekti(): void {
    for (let i = 0; i < this.w.kapilar.length; i++) { const k = this.w.kapilar[i]; this.parcacik.patlat(k.x + 16, k.y, 30, 160, k.tur === Tur.Kor ? 0xffc060 : 0x8fe8ff, 0.7, 120, 1.1); this.yildiz.patlat(k.x + 16, k.y, 10, 120, 0xffffff, 0.7, 60, 0.9); }
  }

  yenidenBasla(): void {
    this.elmasEfekt.fill(0);
    for (let i = 0; i < this.elmasS.length; i++) { this.elmasS[i].visible = true; this.elmasIsik[i].visible = true; }
  }

  get parcacikSayisi(): number { return this.parcacik.sayi; }

  yokEt(): void {
    this.app.stage.removeChild(this.kok);
    this.kok.destroy({ children: true });
    this.isikKap.destroy({ children: true });
    this.rt?.destroy(true);
  }
}
