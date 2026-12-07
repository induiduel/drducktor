/**
 * Sahne: benzetim durumunu (World) Pixi sahne ağacına yansıtır. Kurulum (kur) bellek ayırır; ciz() ayırmaz:
 * konumlar iki fizik adımı arasında ara değerle yerleşir, ekran dışındakiler gizlenir, karanlık bölümde ışıklar
 * ekran boyu bir RenderTexture'a 'erase' karışımıyla oyulur.
 */
import { Container, RenderTexture, Sprite, Texture, TilingSprite, type Application } from 'pixi.js';
import { Hucre, PlatTur, SIVI_UST, Surucu, TILE, Tur, type Karakter } from '../entities/Varliklar';
import type { World } from '../entities/World';
import { Camera, GORUS_GEN, GORUS_YUK } from './Camera';
import { Arazi } from './Arazi';
import { Cevre } from './Cevre';
import { DuzenekGorunum } from './Duzenekler';
import { MekanikGorunum } from './MekanikGorunum';
import { KARAKTER_DONGU, KARAKTER_KARE, KAR_AYAK, KAR_KUTU } from './EskiGorseller';
import { RENK } from './Gorseller';
import { Parcaciklar, rastgele } from './Parcacik';
import type { TextureBaker } from './TextureBaker';

interface KarakterGorunum { kap: Container; govde: Sprite; isik: Sprite; kareler: Texture[]; faz: number; adim: number; olu: boolean; indi: boolean }

const SIVI_RENK = (h: number) => h === Hucre.Lav ? 0xff8a30 : h === Hucre.Su ? 0x8fd8ff : 0x9aff5a;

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
  private readonly siviOn = new Container();
  private readonly siviArka = new Container();
  private readonly ipKatman = new Container();
  private cevre!: Cevre;
  private arazi!: Arazi;
  private duz!: DuzenekGorunum;
  private mek!: MekanikGorunum;
  private duman!: Parcaciklar;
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
  private platIsaret: (Sprite | null)[] = [];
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
    this.golge = new Sprite(b.al('golge'));
    this.duvar = new TilingSprite({ texture: b.al('duvar'), width: w.gen * TILE, height: w.yuk * TILE });
    this.duvar.alpha = this.karanlik ? 0.8 : 0.55;
    this.arkaIsik.blendMode = 'add';
    this.onIsik.blendMode = 'add';
    this.parcacik = new Parcaciklar(b.al('nokta'), 900);
    this.duman = new Parcaciklar(b.al('buhar'), 260, true);
    this.yildiz = new Parcaciklar(b.al('yildiz'), 96);
    this.siviOn.alpha = 1;

    // çevre (gök, paralaks, bitki örtüsü, sis): süs konmayacak hücreler
    const dolu = new Set<number>();
    for (const e of w.elmaslar) dolu.add(Math.floor(e.iy / TILE) * w.gen + Math.floor(e.ix / TILE));
    for (const k of w.kapilar) { dolu.add(k.y / TILE * w.gen + k.x / TILE); dolu.add((k.y / TILE - 1) * w.gen + k.x / TILE); }
    for (const d of w.dugmeler) dolu.add(Math.floor(d.y / TILE) * w.gen + Math.floor(d.x / TILE));
    for (const d of w.kollar) dolu.add(d.y / TILE * w.gen + d.x / TILE);
    for (const d of w.sandiklar) dolu.add(d.y / TILE * w.gen + d.x / TILE);
    for (const d of w.bacalar) for (let k = 0; k <= d.yukseklik; k++) dolu.add((d.y / TILE - k) * w.gen + d.x / TILE);
    for (const d of w.carklar) dolu.add(d.y / TILE * w.gen + d.x / TILE);
    for (const p of w.platformlar) for (let yy = Math.floor(Math.min(p.ay, p.by) / TILE); yy <= Math.floor((Math.max(p.ay, p.by) + p.ih) / TILE); yy++) for (let xx = Math.floor(Math.min(p.ax, p.bx) / TILE); xx <= Math.floor((Math.max(p.ax, p.bx) + p.iw - 1) / TILE); xx++) dolu.add(yy * w.gen + xx);
    for (const kp of w.kopruler) for (let k = -1; k <= kp.uz / TILE; k++) for (let yy = -Math.ceil(kp.uz / TILE); yy <= 0; yy++) dolu.add((kp.hy / TILE + yy) * w.gen + Math.floor(kp.hx / TILE) + k * kp.yon);
    this.cevre = new Cevre(b, {
      tema: w.tanim?.tema ?? 'magara', gen: w.gen, yuk: w.yuk,
      kati: (x, y) => x < 0 || y < 0 || x >= w.gen || y >= w.yuk || w.hucre(x, y) === Hucre.Kaya,
      bos: (x, y) => x >= 0 && y >= 0 && x < w.gen && y < w.yuk && w.hucre(x, y) === Hucre.Bos && !dolu.has(y * w.gen + x),
    });

    this.kok.addChild(this.cevre.arka, this.dunya);
    this.dunya.addChild(this.duvar, this.cevre.dunyaArka, this.arkaIsik, this.siviArka, this.ipKatman, this.platKatman, this.siviOn, this.zemin, this.duzenek, this.cevre.dunyaOn, this.varlik, this.onIsik, this.duman.kap, this.parcacik.kap, this.yildiz.kap);
    this.kok.addChild(this.cevre.on);

    const statik: Container[] = [], sinir: number[] = [];
    const ekleStatik = (s: Container, x: number, y: number, gw: number, gh: number) => { statik.push(s); sinir.push(x, y, gw, gh); };

    // döşeme
    this.arazi = new Arazi(w, Math.min(b.olcek, 2.25));
    this.zemin.addChild(this.arazi.kap);
    const sivi = (h: number) => h === Hucre.Lav || h === Hucre.Su || h === Hucre.Zehir;
    const siviVeri: number[] = [];
    for (let y = 0; y < w.yuk; y++) for (let x = 0; x < w.gen; x++) {
      const h = w.hucre(x, y);
      if (h === Hucre.Bos || h === Hucre.Ates) continue;
      if (h === Hucre.Kaya) continue; // kaya kütlesi Arazi'de tek parça pişirilir
      // sıvı: içine girilen havuz; ön katmanda yarı saydam (batan gövde içinden görünür)
      const tur = h === Hucre.Lav ? 'lav' : h === Hucre.Su ? 'su' : 'zehir';
      const ust = !sivi(w.hucre(x, y - 1));
      const kenar = (w.hucre(x - 1, y) === Hucre.Kaya ? 1 : 0) | (w.hucre(x + 1, y) === Hucre.Kaya ? 2 : 0) | (w.hucre(x, y + 1) === Hucre.Kaya ? 4 : 0);
      const s = new Sprite(b.al(`havuz_${tur}_${ust ? 'ust' : 'ic'}_${kenar}`));
      s.position.set(x * TILE, y * TILE);
      // sıvı kaya kütlesinin ARKASINDA çizilir: çukuru tam doldurur, kenardan taşmaz; su ve zehir daha saydam
      s.alpha = h === Hucre.Lav ? 0.88 : 0.6;
      this.siviOn.addChild(s);
      ekleStatik(s, x * TILE, y * TILE, TILE, TILE);
      // havuz dibi: koyu arka
      const d = new Sprite(Texture.WHITE); d.tint = h === Hucre.Lav ? 0x401004 : h === Hucre.Su ? 0x06142c : 0x0c2408; d.alpha = h === Hucre.Lav ? 0.85 : 0.45;
      d.position.set(x * TILE, y * TILE + (ust ? SIVI_UST : 0)); d.width = TILE; d.height = TILE - (ust ? SIVI_UST : 0);
      this.siviArka.addChild(d); ekleStatik(d, x * TILE, y * TILE, TILE, TILE);
      if (ust) siviVeri.push(x * TILE, y * TILE, h);
    }
    this.siviVeri = new Float32Array(siviVeri);
    const hizlar: number[] = [];
    for (let y = 0; y < w.yuk; y++) for (let x = 0; x < w.gen; x++) {
      const h = w.hucre(x, y);
      if (!sivi(h) || sivi(w.hucre(x, y - 1)) || (x > 0 && w.hucre(x - 1, y) === h)) continue;
      let n = 1; while (w.hucre(x + n, y) === h) n++;
      const tur = h === Hucre.Lav ? 'lav' : h === Hucre.Su ? 'su' : 'zehir';
      const d = new TilingSprite({ texture: b.al('dalga_' + tur), width: n * TILE, height: 14 });
      d.position.set(x * TILE, y * TILE + SIVI_UST - 4);
      d.alpha = h === Hucre.Lav ? 0.95 : 0.75;
      this.siviOn.addChild(d); this.dalgalar.push(d);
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
      g.position.set(siviVeri[i] + 16, siviVeri[i + 1] + SIVI_UST + 2);
      this.arkaIsik.addChild(g);
      this.sivilar.push(g);
      ekleStatik(g, siviVeri[i] - 16, siviVeri[i + 1] - 16, 64, 36);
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
      // basma plakası: geniş, alçak; düğme: küçük
      const bas = new Sprite(b.al('dugme_bas')); bas.anchor.set(0.5, 1); bas.tint = RENK.grup[d.grup]; bas.position.set(d.x + 16, d.y + 30);
      const taban = new Sprite(b.al('dugme_taban')); taban.anchor.set(0.5, 1); taban.position.set(d.x + 16, d.y + 32);
      if (d.plaka) { bas.scale.set(1.45, 0.8); taban.scale.set(1.15, 1); }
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
      // sönük meşale: ateş topuyla yakılınca alev ve ışık belirir
      isik.position.set(m.x + 16, m.y + 12); this.arkaIsik.addChild(isik); this.mesaleIsik.push(isik);
      const sap = new Sprite(b.al('mesale')); sap.anchor.set(0.5, 0); sap.position.set(m.x + 16, m.y + 14);
      const alev = new Sprite(b.al('alev')); alev.anchor.set(0.5, 0.9); alev.tint = RENK.mesale; alev.position.set(m.x + 16, m.y + 17); alev.blendMode = 'add';
      this.duzenek.addChild(sap); this.onIsik.addChild(alev); this.mesaleAlev.push(alev);
      ekleStatik(sap, m.x, m.y, TILE, TILE + 8);
    }
    for (const e of w.elmaslar) {
      const isik = new Sprite(b.al('isik')); isik.anchor.set(0.5); isik.tint = e.tur === Tur.Kor ? RENK.kor : RENK.damla; isik.width = isik.height = 46; isik.alpha = 0.6;
      isik.position.set(e.x + 16, e.y + 16); this.arkaIsik.addChild(isik); this.elmasIsik.push(isik);
      const s = new Sprite(b.al(e.tur === Tur.Kor ? 'elmas_kor' : 'elmas_damla')); s.anchor.set(0.5); s.position.set(e.x + 16, e.y + 16);
      this.varlik.addChild(s); this.elmasS.push(s);
    }
    this.elmasEfekt = new Uint8Array(w.elmaslar.length);
    this.statik = statik;
    this.sinir = new Float32Array(sinir);

    // devingen
    this.duz = new DuzenekGorunum(w, b, { arka: this.ipKatman, govde: this.platKatman, varlik: this.varlik, isik: this.onIsik, sivi: this.siviOn }, this.parcacik, this.duman);
    this.mek = new MekanikGorunum(w, b, this.duzenek, this.siviOn);
    for (const p of w.platformlar) {
      if (p.surucu !== Surucu.Grup || p.tur === PlatTur.Gecit) { this.platIsaret.push(null); continue; }
      const im = new Sprite(b.al('isaret')); im.anchor.set(0.5); im.tint = RENK.grup[p.grup]; this.platKatman.addChild(im); this.platIsaret.push(im);
    }
    for (const c of w.karakterler) {
      const isik = new Sprite(b.al('isik')); isik.anchor.set(0.5); isik.tint = c.tur === Tur.Kor ? RENK.kor : RENK.damla; isik.width = isik.height = 120; isik.alpha = 0.7;
      this.arkaIsik.addChild(isik);
      const ad = c.tur === Tur.Kor ? 'kor' : 'damla';
      const kareler: Texture[] = [];
      for (let i = 0; i < KARAKTER_KARE; i++) kareler.push(b.al(`e_${ad}_${i}`));
      const kap = new Container();
      const govde = new Sprite(kareler[0]); govde.anchor.set(0.5, KAR_AYAK / KAR_KUTU);
      kap.addChild(govde);
      this.varlik.addChild(kap);
      this.kar.push({ kap, govde, isik, kareler, faz: c.tur * 0.37, adim: 0, olu: false, indi: false });
    }

    // karanlık katmanı
    if (this.karanlik) {
      this.perde = new Sprite(Texture.WHITE); this.perde.tint = 0x030208; this.perde.alpha = 0.965;
      this.isikKap.addChild(this.perde);
      const v: number[] = [];
      v.push(0, 0, 175, 0, 0, 0, 175, 1);
      for (const m of w.mesaleler) v.push(m.x + 16, m.y + 12, 150, 2);
      // Çift Ses Fişeği: bütün elmaslar uzaktan görünecek kadar parlar
      for (const e of w.elmaslar) v.push(e.x + 16, e.y + 16, w.iksir === 'cifteSes' ? 110 : 46, 3);
      for (const k of w.kapilar) v.push(k.x + 16, k.y + 4, 90, 4);
      for (let i = 0; i < this.siviVeri.length; i += 3) v.push(this.siviVeri[i] + 16, this.siviVeri[i + 1] + 4, 56, 5);
      this.isikVeri = new Float32Array(v);
      for (let i = 0; i < v.length / 4; i++) { const s = new Sprite(b.al('isik')); s.anchor.set(0.5); s.blendMode = 'erase'; this.isikKap.addChild(s); this.isiklar.push(s); }
    }
    this.kok.addChild(this.golge);
    this.app.stage.addChild(this.kok);
    this.cevre.boyut(ekranGen, ekranYuk);

    this.boyut(ekranGen, ekranYuk);
    const h = this.hedef(1);
    this.kamera.yerles(h[0], h[1], h[2], w.gen * TILE, w.yuk * TILE);
  }

  boyut(gen: number, yuk: number): void {
    this.kamera.boyut(gen, yuk);
    this.cevre?.boyut(gen, yuk);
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
  /** dokunmatik cihazlarda (küçük ekran) karakterler büyük görünsün diye kamera yakınlaştırması */
  yakin = 1;

  private hedef(alfa: number): [number, number, number] {
    const k = this.w.kor, d = this.w.damla;
    const kx = k.px + (k.x - k.px) * alfa + k.w / 2, ky = k.py + (k.y - k.py) * alfa + k.h / 2;
    const dx = d.px + (d.x - d.px) * alfa + d.w / 2, dy = d.py + (d.y - d.py) * alfa + d.h / 2;
    const gen = Math.abs(kx - dx) + 300, yuk = Math.abs(ky - dy) + 220;
    const enAz = Math.min(1, Math.max(GORUS_GEN / (this.w.gen * TILE), GORUS_YUK / (this.w.yuk * TILE)));
    let z = Math.min(1, GORUS_GEN / gen, GORUS_YUK / yuk);
    if (z < enAz) z = enAz;
    z *= this.yakin;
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

    for (let i = 0; i < this.dalgalar.length; i++) { const d = this.dalgalar[i]; d.tilePosition.x += this.dalgaHiz[i] * dt * (i % 2 ? 1 : -1); }
    this.cevre.guncelle(t, dt, kam);
    this.arazi.guncelle(kam);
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
      const sogumus = tur === Hucre.Lav && w.soguk[Math.floor(sv[i * 3 + 1] / TILE) * w.gen + Math.floor(x / TILE)] > 0;
      g.alpha = sogumus ? 0.08 : 0.42 + Math.sin(t * 2.2 + x * 0.05) * 0.12;
      if (sogumus) continue;
      if (tur === Hucre.Lav && rastgele() < dt * 0.9) this.duman.yay(x + rastgele() * TILE, sv[i * 3 + 1] + SIVI_UST, (rastgele() - 0.5) * 8, -20 - rastgele() * 14, 1.6, 0.35, 0x5a3020, -4);
      if (tur === Hucre.Lav && rastgele() < dt * 1.6) this.parcacik.yay(x + rastgele() * TILE, sv[i * 3 + 1] + SIVI_UST, (rastgele() - 0.5) * 20, -40 - rastgele() * 50, 0.9 + rastgele() * 0.6, 0.35 + rastgele() * 0.3, 0xff8a30, -10);
      else if (tur === Hucre.Su && rastgele() < dt * 0.7) this.parcacik.yay(x + rastgele() * TILE, sv[i * 3 + 1] + SIVI_UST + 6, 0, -14 - rastgele() * 10, 0.6, 0.3, 0x9adfff, -6);
      else if (tur === Hucre.Zehir && rastgele() < dt * 0.9) this.parcacik.yay(x + rastgele() * TILE, sv[i * 3 + 1] + SIVI_UST, (rastgele() - 0.5) * 8, -18 - rastgele() * 14, 1.2, 0.5, 0x7dff4a, -4);
    }

    // elmaslar
    for (let i = 0; i < w.elmaslar.length; i++) {
      const e = w.elmaslar[i], sp = this.elmasS[i], is = this.elmasIsik[i];
      if (e.alindi && this.elmasEfekt[i] === 0) {
        this.elmasEfekt[i] = 1;
        this.parcacik.patlat(e.x + 16, e.y + 16, 14, 120, e.tur === Tur.Kor ? 0xffb050 : 0x7fd8ff, 0.5, 60, 0.6);
        this.yildiz.patlat(e.x + 16, e.y + 16, 6, 90, 0xffffff, 0.6, 0, 0.5);
      }
      if ((e.alindi && e.sonum <= 0) || e.sakli) { sp.visible = false; is.visible = false; continue; }
      const gor = kam.gorunur(e.x - 8, e.y - 20, 48, 56);
      sp.visible = is.visible = gor;
      if (!gor) continue;
      sp.x = e.x + 16; is.position.set(e.x + 16, e.y + 16);
      sp.y = e.y + 19 - (e.alindi ? (1 - e.sonum) * 14 : 0);
      if (e.cikis < 1 && rastgele() < 0.6) this.yildiz.yay(sp.x, sp.y, 0, 0, 0.4, 0.4, 0xffe080, 0);
      const ol = 1.2 * (e.alindi ? 1 + (1 - e.sonum) * 0.8 : 1 + Math.sin(t * 5 + e.x) * 0.03);
      sp.scale.set(ol); sp.alpha = e.alindi ? e.sonum : 1;
      is.alpha = (0.5 + Math.sin(t * 4 + e.x) * 0.15) * (e.alindi ? e.sonum : 1);
      if (!e.alindi && rastgele() < dt * 0.9) this.yildiz.yay(e.x + 10 + rastgele() * 12, e.y + 8 + rastgele() * 14, 0, 0, 0.45, 0.45 + rastgele() * 0.3, 0xffffff, 0);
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
      const a = this.mesaleAlev[i], m = w.mesaleler[i], is = this.mesaleIsik[i];
      const gor = m.yanik && kam.gorunur(m.x - 60, m.y - 60, 150, 150);
      a.visible = is.visible = gor;
      if (!gor) continue;
      const f = Math.sin(t * 17 + i * 3) * 0.08 + Math.sin(t * 7.3 + i) * 0.06;
      a.scale.set(1 - f * 0.5, 1 + f);
      this.mesaleIsik[i].alpha = 0.5 + f;
      if (rastgele() < dt * 2.5) this.parcacik.yay(a.x + (rastgele() - 0.5) * 4, a.y - 12, (rastgele() - 0.5) * 12, -30 - rastgele() * 25, 0.7, 0.3, 0xffa040, -10);
    }
    // düzenekler, cisimler, mermiler, canavarlar
    for (let i = 0; i < w.platformlar.length; i++) {
      const im = this.platIsaret[i];
      if (!im) continue;
      const p = w.platformlar[i];
      im.position.set(p.px + (p.x - p.px) * alfa + p.w / 2, p.py + (p.y - p.py) * alfa + Math.min(p.h / 2, 8));
      im.alpha = w.grupEtkin[p.grup] ? 1 : 0.55;
    }
    this.duz.guncelle(alfa, t, dt, kam);
    this.mek.guncelle(alfa, t, dt, kam);
    // karakterler
    for (let i = 0; i < 2; i++) this.karakterCiz(w.karakterler[i], this.kar[i], alfa, dt);

    this.parcacik.guncelle(dt);
    this.duman.guncelle(dt);
    this.yildiz.guncelle(dt);

    if (this.karanlik && this.rt) this.karanlikCiz(alfa);
  }

  private karakterCiz(c: Karakter, g: KarakterGorunum, alfa: number, dt: number): void {
    const vis = c.canli;
    const kor = c.tur === Tur.Kor;
    g.kap.visible = vis; g.isik.visible = vis;
    if (!vis) return;
    // karakter her şeyin önünde çizilir; sıvıya battıkça hafif soluklaşır (içinde olduğu sezilir)
    g.kap.alpha = 1 - Math.min(1, c.batma) * 0.35;
    const x = c.px + (c.x - c.px) * alfa + c.w / 2, y = c.py + (c.y - c.py) * alfa + c.h;
    const hiz = Math.abs(c.vx);
    const yuzuyor = c.batma > 0.35;
    // çizim karesi: koşarken canlandırma hızlanır
    g.faz += dt * (1 + Math.min(1.6, hiz / 130)) / KARAKTER_DONGU;
    g.govde.texture = g.kareler[((g.faz % 1) * KARAKTER_KARE) | 0];
    if (c.yerde && hiz > 20) g.adim += dt * hiz * 0.06; else g.adim *= 0.9;
    let sx = 1, sy = 1, aci = c.vx * 0.0005;
    if (yuzuyor) { const k = Math.sin(this.zaman * 5 + c.tur) * 0.05; sx = 1 + k; sy = 1 - k; aci = Math.sin(this.zaman * 2.4) * 0.08 + c.vx * 0.0008; }
    else if (c.yerde) { const b = Math.sin(g.adim) * 0.06 * Math.min(1, hiz / 120); sy += b; sx -= b * 0.6; aci += Math.sin(g.adim * 0.5) * 0.04 * Math.min(1, hiz / 120); }
    else if (c.vy < 0) { sy = 1.1; sx = 0.92; }
    else { sy = 1.04; sx = 0.97; }
    sx += c.inis * 0.22; sy -= c.inis * 0.2;
    // atış dolarken geriye çekilip toplanır
    if (c.doluyor) { sx += c.dolum * 0.08; sy -= c.dolum * 0.07; aci -= c.yon * c.dolum * 0.12; }
    const nefes = Math.sin(this.zaman * 2.6 + c.tur) * 0.015;
    if (c.inis > 0.55 && c.havada === 0) { if (!g.indi) { g.indi = true; for (let k = 0; k < 12; k++) this.parcacik.yay(x + (rastgele() - 0.5) * 18, y, (rastgele() - 0.5) * 140, -20 - rastgele() * 50, 0.45, 0.55, kor ? 0xffa060 : 0x9ae0ff, 400); for (let k = 0; k < 3; k++) this.duman.yay(x + (rastgele() - 0.5) * 20, y - 3, (rastgele() - 0.5) * 60, -10, 0.7, 0.35, 0x8a7a6a, 0); } } else if (c.inis < 0.1) g.indi = false;
    g.kap.scale.set(sx * c.yon * (1 + nefes), sy * (1 - nefes));
    g.kap.position.set(x, y + 1);
    g.kap.rotation = aci;
    g.isik.position.set(x, y - 18);
    g.isik.alpha = (0.55 + Math.sin(this.zaman * 9 + c.tur * 2) * 0.05) * (yuzuyor && !kor ? 0.7 : 1) + (c.doluyor ? c.dolum * 0.3 : 0);
    if (kor) {
      if (rastgele() < dt * 14) this.parcacik.yay(x + (rastgele() - 0.5) * 12, y - 40, (rastgele() - 0.5) * 20 - c.vx * 0.2, -40 - rastgele() * 30, 0.5, 0.3, 0xffb040, -20);
      if (c.doluyor && rastgele() < dt * 30) this.parcacik.yay(x + c.yon * 12 + (rastgele() - 0.5) * 10, y - 18 + (rastgele() - 0.5) * 10, (rastgele() - 0.5) * 30, -30, 0.3, 0.35 + c.dolum * 0.3, 0xffc050, 0);
      if (yuzuyor && rastgele() < dt * 10) this.parcacik.yay(x + (rastgele() - 0.5) * 16, y - c.h * c.batma, (rastgele() - 0.5) * 30, -60, 0.6, 0.45, 0xffd060, 200);
    } else {
      if (hiz > 60 && c.yerde && rastgele() < dt * 8) this.parcacik.yay(x - c.yon * 8, y - 2, -c.vx * 0.15, -30 - rastgele() * 30, 0.4, 0.3, 0x8fe0ff, 500);
      if (c.doluyor && rastgele() < dt * 24) this.parcacik.yay(x + c.yon * 12 + (rastgele() - 0.5) * 10, y - 18 + (rastgele() - 0.5) * 10, 0, 20, 0.35, 0.3 + c.dolum * 0.25, 0x9ae6ff, 0);
      if (yuzuyor && rastgele() < dt * 6) this.yildiz.yay(x + (rastgele() - 0.5) * 14, y - c.h * c.batma, 0, -20, 0.5, 0.25, 0xd8f6ff, 0);
    }
    // yanlış sıvıda / zehirde: buhar ve kabarcık
    if (c.batma > 0.05 && rastgele() < dt * 12) this.duman.yay(x + (rastgele() - 0.5) * 14, y - c.h * c.batma, (rastgele() - 0.5) * 16, -30, 0.9, 0.35, 0xdde6ee, -10);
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
      } else if (tur === 2) { const m = this.w.mesaleler[i - 2]; r = m && m.yanik ? r * (1 + Math.sin(this.zaman * 13 + i) * 0.04) : 0; }
      else if (tur === 3) { const e = this.w.elmaslar[i - 2 - this.w.mesaleler.length]; if (e) { x = e.x + 16; y = e.y + 16; if (e.alindi) r *= e.sonum; else if (e.sakli) r = 0; } }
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

  /** sıvıya giriş/çıkış: damlacıklar, halka, buhar (yanlış sıvıda) */
  sicrama(x: number, y: number, h: number): void {
    const renk = SIVI_RENK(h);
    for (let k = 0; k < 16; k++) { const a = -Math.PI / 2 + (rastgele() - 0.5) * 1.8, v = 90 + rastgele() * 190; this.parcacik.yay(x + (rastgele() - 0.5) * 14, y, Math.cos(a) * v, Math.sin(a) * v, 0.6 + rastgele() * 0.3, 0.45 + rastgele() * 0.35, renk, 900); }
    this.yildiz.patlat(x, y, 4, 70, 0xffffff, 0.35, 300, 0.4);
    if (h === Hucre.Lav) for (let k = 0; k < 4; k++) this.duman.yay(x + (rastgele() - 0.5) * 20, y - 4, (rastgele() - 0.5) * 30, -40, 1.1, 0.4, 0x6a3a20, -6);
  }

  /** buhar/gaz: yükselip genişleyen, sürüklenen bulutlar */
  buhar(x: number, y: number, guc: number): void {
    const n = 4 + Math.round(guc * 9);
    for (let k = 0; k < n; k++) this.duman.yay(x + (rastgele() - 0.5) * 26, y + (rastgele() - 0.5) * 10, (rastgele() - 0.5) * 50, -50 - rastgele() * 70, 1.2 + rastgele() * 0.9, 0.45 + rastgele() * 0.4 * guc, 0xeef3f8, -20);
    this.parcacik.patlat(x, y, 5, 50, 0xffffff, 0.3, -30, 0.5);
  }

  /** mermi patlaması (tür 0/2 ateş, 1/3 su, 4 kıvılcım, 5 ağır düşüş) */
  patlama(x: number, y: number, tur: number): void {
    if (tur === 0 || tur === 2) {
      this.parcacik.patlat(x, y, 26, 210, 0xffa030, 0.7, 300, 0.6);
      this.parcacik.patlat(x, y, 10, 90, 0xfff0a0, 0.5, 0, 0.35);
      for (let k = 0; k < 4; k++) this.duman.yay(x, y, (rastgele() - 0.5) * 60, -30 - rastgele() * 30, 1, 0.4, 0x3a302a, -10);
      this.kamera.sars(2.5);
    } else if (tur === 1 || tur === 3) {
      for (let k = 0; k < 22; k++) { const a = rastgele() * Math.PI * 2, v = 60 + rastgele() * 200; this.parcacik.yay(x, y, Math.cos(a) * v, Math.sin(a) * v - 80, 0.6, 0.5 + rastgele() * 0.3, rastgele() < 0.5 ? 0x7fd8ff : 0xd8f6ff, 900); }
      this.yildiz.patlat(x, y, 5, 90, 0xffffff, 0.4, 200, 0.4);
    } else if (tur === 4) {
      this.parcacik.patlat(x, y, 12, 140, 0xffe0a0, 0.45, 400, 0.4);
    } else {
      for (let k = 0; k < 10; k++) this.duman.yay(x + (rastgele() - 0.5) * 80, y, (rastgele() - 0.5) * 120, -20 - rastgele() * 30, 0.9, 0.5, 0x8a7a6a, 40);
      this.parcacik.patlat(x, y, 20, 220, 0xffb060, 0.5, 700, 0.6);
      this.kamera.sars(6);
    }
  }

  tutustu(x: number, y: number): void { this.parcacik.patlat(x, y, 18, 150, 0xff9a30, 0.6, -80, 0.6); this.yildiz.patlat(x, y, 4, 80, 0xfff0b0, 0.4, 0, 0.4); }
  sondu(x: number, y: number): void { this.buhar(x, y, 0.8); }
  kul(x: number, y: number): void {
    for (let k = 0; k < 12; k++) this.duman.yay(x + (rastgele() - 0.5) * 30, y + (rastgele() - 0.5) * 20, (rastgele() - 0.5) * 40, -30 - rastgele() * 40, 1.6 + rastgele(), 0.5 + rastgele() * 0.4, 0x2a2420, -8);
    for (let k = 0; k < 18; k++) this.parcacik.yay(x + (rastgele() - 0.5) * 30, y, (rastgele() - 0.5) * 80, -40 - rastgele() * 80, 1 + rastgele(), 0.3, rastgele() < 0.5 ? 0xff7a20 : 0x5a4a40, 120);
  }
  sandik(x: number, y: number): void { this.parcacik.patlat(x, y, 30, 180, 0xffd060, 0.55, 300, 0.8); this.yildiz.patlat(x, y - 10, 10, 120, 0xffffff, 0.6, 60, 0.8); this.kamera.sars(2); }
  aritildi(x: number, y: number): void {
    this.yildiz.patlat(x, y, 14, 140, 0xffd0f0, 0.6, 0, 0.9);
    this.parcacik.patlat(x, y, 24, 160, 0xff9ac8, 0.5, 80, 0.8);
    for (let k = 0; k < 6; k++) this.parcacik.yay(x + (rastgele() - 0.5) * 30, y - 10, (rastgele() - 0.5) * 30, -60 - rastgele() * 40, 1.4, 0.7, 0xff7aa8, -20);
  }
  yandi(x: number, y: number): void { this.parcacik.patlat(x, y, 20, 130, 0xffb040, 0.6, -60, 0.6); this.yildiz.patlat(x, y, 6, 90, 0xfff0c0, 0.5, 0, 0.5); }
  atis(tur: number, x: number, y: number): void {
    if (tur === Tur.Kor) { this.parcacik.patlat(x, y, 10, 90, 0xffb040, 0.45, -50, 0.35); this.duman.yay(x, y, 0, -20, 0.6, 0.3, 0x4a3a30, -10); }
    else this.parcacik.patlat(x, y, 10, 90, 0x9ae6ff, 0.4, 300, 0.35);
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
    this.parcacik.temizle(); this.duman.temizle();
    for (let i = 0; i < this.elmasS.length; i++) { this.elmasS[i].visible = true; this.elmasIsik[i].visible = true; }
  }

  get parcacikSayisi(): number { return this.parcacik.sayi; }

  yokEt(): void {
    this.mek?.yokEt();
    this.cevre.yokEt();
    this.arazi.yokEt();
    this.app.stage.removeChild(this.kok);
    this.kok.destroy({ children: true });
    this.isikKap.destroy({ children: true });
    this.rt?.destroy(true);
  }
}
