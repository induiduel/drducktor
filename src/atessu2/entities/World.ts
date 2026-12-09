/**
 * Saf benzetim (Pixi'siz, DOM'suz). Sabit adımlı; yukle() bellek ayırır, guncelle() ve sifirla() ayırmaz.
 *
 * Fizik katmanları:
 *  - Katı: AABB çarpışma (döşeme, platform, katı cisimler). Cisimlerin kütlesi, sürtünmesi var; kütük yuvarlanır,
 *    taş ağırdır (yavaş itilir), tahta yüzer ve yanar.
 *  - Sıvı: lav/su/zehir hücreleri katı değildir; gövdenin batma oranı hesaplanır. Kaldırma kuvveti (yoğunluk farkı),
 *    sıvı sürtünmesi, yüzme kulaçı; yüzey her havuzda yay benzetimiyle dalgalanır (giren/çıkan gövde ve mermi dalga yapar).
 *    Su balonu lavı geçici olarak obsidyene soğutur.
 *  - Gaz: buhar bacası üstündeki sütunda yukarı akım; gövdeleri, mermileri kaldırır. (Görsel buhar/duman: çizim katmanı.)
 *  - Atış: ateş topu (sekerek, tahtayı/halatı tutuşturur, meşale yakar) ve su balonu (patlar, söndürür, lavı soğutur):
 *    yerçekimi + hızın karesiyle hava sürtünmesi, eğik atış; basılı tutunca güç dolar.
 *  - Düzenekler: düğme, basma plakası (kütle eşiği), kol, asansör, geçit, kalkan köprü, halata asılı platform,
 *    makara (iki kefe arasındaki ağırlık farkı), çark (sarıldıkça geçidi kaldırır), sandık, ateş perdesi, canavar.
 */
import { Olay, type EventBus } from '../core/EventBus';
import type { BolumTanim } from '../levels';
import {
  Baca, Canavar, Cark, Cisim, Dugme, Elmas, Govde, Halat, Havuz, Hucre, Kapi, Karakter, KatiCisim, Kol, Kopru, Makara,
  Mermi, Mesale, PlatTur, Platform, Sandik, SIVI_UST, Surucu, TILE, Tur, YANMA_SURE, type Engel,
} from './Varliklar';
import { mekanikHedefleri, mekanikleriKur, type KuruluMekanik, type MekanikBaglam } from '../mekanik/index';
import { etkilesimGuncelle, etkilesimleriKur } from '../etkilesim';

export const YERCEKIMI = 1900;
export const KOSU = 210;
export const ZIPLAMA = 660;
export const DUSME_EN_COK = 900;
const KOYOTE = 0.09;
const TAMPON = 0.12;
const GRUP_SAYISI = 9; // 0 = serbest/tetikleyicisiz, 1–8 = düzenek grupları
export const MERMI_G = 1100;
export const MERMI_SURTUNME = 0.0009;
const MERMI_R = 6;
export const OBSIDYEN_SURE = 7;
const BACA_GUC = 3300;

/** bir oyuncunun bu adımdaki girdisi: eksen -1..1, zıplama, atış (basılı tut → güç, bırak → at) */
export class Girdi {
  eksen = 0;
  zipla = false;
  ziplaBasildi = false;
  at = false;
}

/**
 * Dinamik sıvı bölgesi — ızgaraya yazılmayan, mekanizmaların (musluk, taşkın) yönettiği sıvı.
 * `y` yüzeydir; fizik batma oranını bu bölgeden de hesaplar, çizim ayrı katmanda yapılır.
 */
export interface EkSivi { x: number; y: number; w: number; h: number; tur: number }

/** makara kefelerinin kendi kütlesi (karakter = 1) ve ipin en yüksek hızı */
const MAKARA_KEFE = 1.2, MAKARA_HIZ = 170;
const sivimi = (h: number) => h === Hucre.Lav || h === Hucre.Su || h === Hucre.Zehir;

export class World {
  gen = 0; yuk = 0;
  izgara = new Uint8Array(0);
  private izgaraIlk = new Uint8Array(0);
  /** obsidyen süreleri (hücre başına, sn): > 0 iken lav hücresi katıdır */
  soguk = new Float32Array(0);
  /** mekanizmaların yönettiği dinamik sıvı bölgeleri (musluk, taşkın); ızgaradan bağımsız */
  ekSiviler: EkSivi[] = [];
  readonly kor = new Karakter(Tur.Kor);
  readonly damla = new Karakter(Tur.Damla);
  readonly karakterler: Karakter[] = [this.kor, this.damla];
  cisimler: KatiCisim[] = [];
  platformlar: Platform[] = [];
  dugmeler: Dugme[] = [];
  kollar: Kol[] = [];
  /** kolların, düğmelerin ve kapıların katı gövdeleri (fizik) */
  engeller: Engel[] = [];
  elmaslar: Elmas[] = [];
  kapilar: Kapi[] = [];
  mesaleler: Mesale[] = [];
  kopruler: Kopru[] = [];
  halatlar: Halat[] = [];
  makaralar: Makara[] = [];
  carklar: Cark[] = [];
  bacalar: Baca[] = [];
  sandiklar: Sandik[] = [];
  canavarlar: Canavar[] = [];
  havuzlar: Havuz[] = [];
  readonly mermiler: Mermi[] = [];
  readonly grupEtkin = new Uint8Array(GRUP_SAYISI);
  /** yüklenen bölümün ek mekanizmaları (akıntı, buz, gelgit…) ve durumları */
  mekanik: KuruluMekanik[] = [];
  private mekanikBaglam: MekanikBaglam | null = null;
  /** mekanizmaların bu adımda etkinleştirdiği hedefler (ör. 'grup:2') */
  readonly mekanikHedef = new Set<string>();
  /** etkileşimli ögeler (tüccar, çeşme, tabela) */
  etkilesimler: import('../etkilesim').Etkilesim[] = [];
  /** bu bölümde karakterlerin canı (1 = klasik) */
  canEnCok = 1;
  readonly girdiler: [Girdi, Girdi] = [new Girdi(), new Girdi()];
  tanim: BolumTanim | null = null;
  /** bölümden önce içilen simya iksiri (simya.ts: tasDeri, tuyHafifligi, arinma, cifteSes, altinYonca) */
  iksir: string | null = null;
  /** Taş Deri: kalan emilecek darbe ve darbeden sonraki dokunulmazlık süresi */
  kalkan = 0; kalkanSure = 0;
  sure = 0;
  /** 0 oynanıyor · 1 ölüm (bekleme) · 2 bitti */
  durum = 0;
  private bekleme = 0;
  private bitisSayac = 0;
  korElmas = 0; damlaElmas = 0; korElmasTop = 0; damlaElmasTop = 0;
  private sonSaniye = -1;
  private sonKapida = 0;

  constructor(private readonly bus: EventBus | null = null) {
    for (let i = 0; i < 8; i++) this.mermiler.push(new Mermi());
  }

  /* ================= yükleme ================= */

  yukle(t: BolumTanim): void {
    this.tanim = t;
    this.yuk = t.harita.length;
    this.gen = t.harita[0].length;
    this.izgara = new Uint8Array(this.gen * this.yuk);
    this.soguk = new Float32Array(this.gen * this.yuk);
    this.cisimler = []; this.platformlar = []; this.dugmeler = []; this.kollar = []; this.engeller = []; this.elmaslar = []; this.kapilar = []; this.mesaleler = [];
    this.kopruler = []; this.halatlar = []; this.makaralar = []; this.carklar = []; this.bacalar = []; this.sandiklar = []; this.canavarlar = []; this.havuzlar = [];
    const cisimEkle = (tur: Cisim, px: number, py: number) => { const k = new KatiCisim(tur); k.ix = px + (TILE - k.w) / 2; k.iy = py + TILE - k.h; this.cisimler.push(k); };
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
          case 'F': h = Hucre.Ates; break;
          case 'K': this.kor.ix = px + (TILE - this.kor.w) / 2; this.kor.iy = py + TILE - this.kor.h; break;
          case 'D': this.damla.ix = px + (TILE - this.damla.w) / 2; this.damla.iy = py + TILE - this.damla.h; break;
          case 'r': this.elmaslar.push(new Elmas(px, py, Tur.Kor, false)); break;
          case 'b': this.elmaslar.push(new Elmas(px, py, Tur.Damla, false)); break;
          case 'f': this.kapilar.push(new Kapi(px, py, Tur.Kor)); break;
          case 'd': this.kapilar.push(new Kapi(px, py, Tur.Damla)); break;
          case 't': this.mesaleler.push(new Mesale(px, py, true)); break;
          case 'u': this.mesaleler.push(new Mesale(px, py, false)); break;
          case 'B': cisimEkle(Cisim.Kutu, px, py); break;
          case 'T': cisimEkle(Cisim.Tas, px, py); break;
          case 'k': cisimEkle(Cisim.Kutuk, px, py); break;
          case 'I': cisimEkle(Cisim.Buz, px, py); break;
          case 'V': this.bacalar.push(new Baca(px, py, 6)); break;
          case 'C': {
            this.sandiklar.push(new Sandik(px, py));
            // sandık elmasları açılınca sandığın iki yanına, aynı zemine düşer
            this.elmaslar.push(new Elmas(px - 10, py, Tur.Kor, true));
            this.elmaslar.push(new Elmas(px + 10, py, Tur.Damla, true));
            break;
          }
          case 'M': case 'N': { const m = new Canavar(c === 'M' ? 0 : 1); m.ix = px + 1; m.iy = py + TILE - m.h; this.canavarlar.push(m); break; }
          case '1': case '2': case '3': case '4': this.dugmeler.push(new Dugme(px, py, c.charCodeAt(0) - 48, false)); break;
          case '5': case '6': case '7': case '8': this.kollar.push(new Kol(px, py, c.charCodeAt(0) - 52)); break;
          case '.':
            break;
          case 'x':
            // dış/boşluk: fiziksel olarak kaya gibi katı, çizimde görünmez
            h = Hucre.Kaya;
            break;
          default: throw new Error(`${t.id}: bilinmeyen hücre '${c}' (${x},${y})`);
        }
        this.izgara[y * this.gen + x] = h;
      }
    }
    this.izgaraIlk = this.izgara.slice();
    for (const p of t.plakalar ?? []) this.dugmeler.push(new Dugme(p.x * TILE, p.y * TILE, p.grup, true));
    for (const d of t.dugmeler ?? []) this.dugmeler.push(new Dugme(d.x * TILE, d.y * TILE, d.grup, false));
    for (const k of t.kollar ?? []) this.kollar.push(new Kol(k.x * TILE, k.y * TILE, k.grup, !!k.kalici));
    // Düzeneklerin katı gövdeleri: görsel tabanlarının ölçüsüyle aynı.
    // Kapılar ve butonlar bilerek katı değildir: karakter kapıya yürüyerek girer,
    // kutu düğme/plakanın üstüne oturabilir. Yalnız kaldırılmış kol tabanı katıdır.
    this.engeller = [
      ...this.kollar.map((k) => ({ x: k.x + 4, y: k.y + TILE - 10, w: TILE - 8, h: 10, tur: 'kol' as const })),
      // Kapı çerçevesi yalnızca kendi sahibine katıdır: partner, arkadaki kendi
      // kapısına giderken diğerinin kapısının içinden geçebilmelidir.
      ...this.kapilar.map((k) => ({ x: k.x + 3, y: k.y - 38, w: TILE - 6, h: 70, tur: 'kapi' as const, sahip: k.tur })),
    ];
    const platEkle = (x: number, y: number, w: number, h: number, grup: number, tur: PlatTur, surucu: Surucu, bx = x, by = y, hiz = 96): number => {
      const pl = new Platform(w, h, grup, tur);
      pl.ax = x; pl.ay = y; pl.bx = bx; pl.by = by; pl.surucu = surucu; pl.hiz = hiz;
      this.platformlar.push(pl);
      return this.platformlar.length - 1;
    };
    for (const p of t.platformlar ?? []) {
      const tur = p.tur === 'gecit' ? PlatTur.Gecit : p.tur === 'asansor' ? PlatTur.Asansor : PlatTur.Tas;
      platEkle(p.x * TILE, p.y * TILE, p.w * TILE, p.h * TILE, p.grup, tur, p.salinim ? Surucu.Salinim : Surucu.Grup, p.bx * TILE, p.by * TILE, p.hiz ?? 96);
    }
    for (const k of t.kopruler ?? []) {
      const i = platEkle(k.x * TILE, k.y * TILE, k.uz * TILE, 10, k.grup, PlatTur.Kopru, Surucu.Dis);
      this.kopruler.push(new Kopru(k.x * TILE + (k.yon > 0 ? 0 : k.uz * TILE), k.y * TILE, k.uz * TILE, k.yon, k.grup, i));
    }
    for (const h of t.halatlar ?? []) {
      const i = platEkle(h.x * TILE, h.y * TILE, h.w * TILE, 12, 0, PlatTur.Asili, Surucu.Dis);
      this.halatlar.push(new Halat(h.ax * TILE + TILE / 2, h.ay * TILE, i));
    }
    for (const m of t.makaralar ?? []) {
      const a = platEkle(m.ax * TILE, m.ay * TILE, m.w * TILE, 12, 0, PlatTur.Makara, Surucu.Dis);
      const b = platEkle(m.bx * TILE, m.by * TILE, m.w * TILE, 12, 0, PlatTur.Makara, Surucu.Dis);
      this.makaralar.push(new Makara(a, b, m.ustY * TILE, m.menzil * TILE));
    }
    for (const c of t.carklar ?? []) {
      const gi = platEkle(c.gecit.x * TILE, c.gecit.y * TILE, c.gecit.w * TILE, c.gecit.h * TILE, 0, PlatTur.Gecit, Surucu.Dis, c.gecit.bx * TILE, c.gecit.by * TILE);
      this.carklar.push(new Cark(c.x * TILE, c.y * TILE, [gi]));
    }
    // havuzlar: satırdaki bitişik aynı tür sıvı hücreleri
    for (let y = 0; y < this.yuk; y++) for (let x = 0; x < this.gen; x++) {
      const h = this.izgara[y * this.gen + x];
      if (!sivimi(h) || (x > 0 && this.izgara[y * this.gen + x - 1] === h)) continue;
      let n = 1; while (x + n < this.gen && this.izgara[y * this.gen + x + n] === h) n++;
      this.havuzlar.push(new Havuz(x * TILE, (x + n) * TILE, y * TILE + SIVI_UST, h));
    }
    // can: bölüm tanımında verilirse (vars. 1 = klasik tek dokunuş)
    this.canEnCok = Math.max(1, Math.min(9, t.can ?? 1));
    this.kor.canEnCok = this.damla.canEnCok = this.canEnCok;
    this.kor.can = this.damla.can = this.canEnCok;
    this.etkilesimler = etkilesimleriKur(t);
    // etkileşim ögelerini güvenli zemine oturt: sıvıya/duvara binmesin
    for (const e of this.etkilesimler) {
      const tx = Math.round(e.x / TILE), ty = Math.round(e.y / TILE);
      const uygun = (x: number) => {
        if (x < 1 || x >= this.gen - 1) return false;
        for (let y = Math.max(1, ty - 3); y <= ty; y++) {
          const h = this.izgara[y * this.gen + x], alt = this.izgara[(y + 1) * this.gen + x];
          if (h === Hucre.Bos && (alt === Hucre.Kaya || alt === Hucre.Ates)) return true;
        }
        return false;
      };
      let sec = -1;
      for (let d = 0; d <= 10 && sec < 0; d++) { if (uygun(tx + d)) sec = tx + d; else if (uygun(tx - d)) sec = tx - d; }
      if (sec < 0) continue;
      e.x = sec * TILE;
      for (let y = Math.max(1, ty - 3); y <= ty; y++) {
        if (this.izgara[y * this.gen + sec] === Hucre.Bos && (this.izgara[(y + 1) * this.gen + sec] === Hucre.Kaya || this.izgara[(y + 1) * this.gen + sec] === Hucre.Ates)) { e.y = (y + 1) * TILE; break; }
      }
    }
    this.elmaslariYerlestir();
    // ek mekanizmalar (mekanik/motor.ts): bölümün verisinden kurulur
    this.mekanikBaglam = { world: this, tanim: t, kare: (v: number) => v * TILE };
    this.mekanik = mekanikleriKur(t, this.mekanikBaglam);
    let k = 0, d = 0;
    for (const e of this.elmaslar) if (e.tur === Tur.Kor) k++; else d++;
    this.korElmasTop = k; this.damlaElmasTop = d;
    this.sifirla();
  }

  /** bölümü baştan başlat (bellek ayırmaz) */
  sifirla(): void {
    this.izgara.set(this.izgaraIlk);
    this.soguk.fill(0);
    this.ekSiviler.length = 0;
    this.kor.sifirla(); this.damla.sifirla();
    this.kor.can = this.damla.can = this.canEnCok;
    for (const e of this.etkilesimler) { e.tukendi = false; e.dolum = 0; }
    for (let i = 0; i < this.cisimler.length; i++) this.cisimler[i].sifirla();
    for (let i = 0; i < this.platformlar.length; i++) this.platformlar[i].sifirla();
    for (let i = 0; i < this.dugmeler.length; i++) { this.dugmeler[i].basili = false; this.dugmeler[i].basim = 0; }
    for (let i = 0; i < this.kollar.length; i++) { this.kollar[i].acik = false; this.kollar[i].aci = -1; this.kollar[i].bekle = 0; this.kollar[i].temas = false; }
    for (let i = 0; i < this.elmaslar.length; i++) { const e = this.elmaslar[i]; e.alindi = false; e.sonum = 1; e.sakli = e.sandikta; e.cikis = e.sandikta ? 0 : 1; e.x = e.ix; e.y = e.iy; }
    for (let i = 0; i < this.kapilar.length; i++) { this.kapilar[i].dolu = false; this.kapilar[i].acilma = 0; }
    for (let i = 0; i < this.mesaleler.length; i++) this.mesaleler[i].yanik = this.mesaleler[i].ilkYanik;
    for (let i = 0; i < this.kopruler.length; i++) this.kopruler[i].kalkik = 1;
    for (let i = 0; i < this.halatlar.length; i++) { const h = this.halatlar[i]; h.kopuk = false; h.yanma = 0; h.vy = 0; }
    for (let i = 0; i < this.makaralar.length; i++) { this.makaralar[i].s = 0; this.makaralar[i].v = 0; }
    for (let i = 0; i < this.carklar.length; i++) { this.carklar[i].p = 0; this.carklar[i].w = 0; this.carklar[i].aci = 0; }
    for (let i = 0; i < this.sandiklar.length; i++) { this.sandiklar[i].acik = false; this.sandiklar[i].acilma = 0; }
    for (let i = 0; i < this.canavarlar.length; i++) this.canavarlar[i].sifirla();
    // Arınma iksiri: bölümün ilk canavarı baştan dosttur
    if (this.iksir === 'arinma' && this.canavarlar.length) this.canavarlar[0].aritildi = true;
    this.kalkan = this.iksir === 'tasDeri' ? 1 : 0; this.kalkanSure = 0;
    for (let i = 0; i < this.mermiler.length; i++) this.mermiler[i].aktif = false;
    for (let i = 0; i < this.havuzlar.length; i++) { this.havuzlar[i].h.fill(0); this.havuzlar[i].v.fill(0); }
    this.grupEtkin.fill(0);
    this.mekanikHedef.clear();
    for (let i = 0; i < this.mekanik.length; i++) this.mekanik[i].m.sifirla(this.mekanik[i].durum, this.mekanikBaglam ?? undefined);
    for (let i = 0; i < 2; i++) { const g = this.girdiler[i]; g.eksen = 0; g.zipla = false; g.ziplaBasildi = false; g.at = false; }
    this.sure = 0; this.durum = 0; this.bekleme = 0; this.bitisSayac = 0;
    this.korElmas = 0; this.damlaElmas = 0; this.sonSaniye = -1; this.sonKapida = 0;
    this.kopruGuncelle(0);
    this.disPlatformlar(0);
    this.bus?.emit(Olay.ElmasToplam, this.korElmasTop, this.damlaElmasTop);
    this.bus?.emit(Olay.Elmas, 0, 0);
    this.bus?.emit(Olay.Sure, 0);
    this.bus?.emit(Olay.Kapida, 0, 0);
  }

  /** mekanizma etkisi (koruma, ışınlanma…) — olay yolundan çizime iletilir */
  etkiYay(tur: string, x = 0, y = 0): void {
    const kod = tur === 'hava' ? 1 : tur === 'bulut' ? 2 : tur === 'buz' ? 3 : tur === 'akinti' ? 4 : 0;
    if (kod) this.bus?.emit(Olay.Etki, kod, x, y);
  }

  hucre(x: number, y: number): number {
    if (x < 0 || x >= this.gen || y < 0 || y >= this.yuk) return Hucre.Kaya;
    return this.izgara[y * this.gen + x];
  }

  /** dış/boşluk hücresi: fiziksel olarak kaya, çizimde görünmez */
  dis(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.gen && y < this.yuk && this.tanim?.harita[y]?.[x] === 'x';
  }

  /** hücre katı mı (kaya ya da obsidyene dönmüş lav) */
  kati(x: number, y: number): boolean {
    if (x < 0 || x >= this.gen || y < 0 || y >= this.yuk) return true;
    const i = y * this.gen + x;
    const h = this.izgara[i];
    return h === Hucre.Kaya || (h === Hucre.Lav && this.soguk[i] > 0);
  }

  /** dünya noktasındaki sıvı (yüzeyin altındaysa) — yoksa 0 */
  siviNokta(x: number, y: number): number {
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    if (tx < 0 || tx >= this.gen || ty < 0 || ty >= this.yuk) return 0;
    const i = ty * this.gen + tx;
    const h = this.izgara[i];
    if (sivimi(h) && !(h === Hucre.Lav && this.soguk[i] > 0) && y >= ty * TILE + SIVI_UST) return h;
    // dinamik sıvı bölgeleri (musluk, taşkın)
    for (let k = 0; k < this.ekSiviler.length; k++) {
      const e = this.ekSiviler[k];
      if (x >= e.x && x < e.x + e.w && y >= e.y && y < e.y + e.h) return e.tur;
    }
    return 0;
  }

  /* ================= mekanizma yardımcıları ================= */

  /** mekanizmanın bölüme kendi platformunu eklemesi (vagon, kırılgan bulut, sarmaşık…) */
  mekanikPlatformEkle(x: number, y: number, w: number, h: number, tur: PlatTur = PlatTur.Tas): number {
    const pl = new Platform(w, h, 0, tur);
    pl.ax = pl.x = pl.px = x; pl.ay = pl.y = pl.py = y;
    pl.surucu = Surucu.Dis; // mekanizma kendisi taşır
    this.platformlar.push(pl);
    return this.platformlar.length - 1;
  }

  /** platformu mekanizmadan taşı (biniciler taşınır, çarpışma çözülür) */
  mekanikPlatformTasi(i: number, nx: number, ny: number): void {
    if (i < 0 || i >= this.platformlar.length) return;
    this.platformTasi(i, nx, ny);
  }

  /** platformun görünür/çarpışır durumunu değiştir */
  mekanikPlatformDurum(i: number, kapali: boolean, w?: number, h?: number): void {
    const p = this.platformlar[i];
    if (!p) return;
    p.kapali = kapali;
    if (w !== undefined) p.w = w;
    if (h !== undefined) p.h = h;
  }

  /* ================= çarpışma ================= */

  private cisimIndeks(g: Govde): number {
    for (let i = 0; i < this.cisimler.length; i++) if (this.cisimler[i] === g) return i;
    return -1;
  }

  /**
   * Yatay hareket + basamak: yerdeki gövde (karakter ya da cisim) önündeki
   * BASAMAK px'e kadar alçak bir çıkıntıya (döşeme ek yeri, hafif yüksek
   * platform/cisim/düzenek kenarı) takılırsa zıplamadan üstüne çıkar.
   */
  hareketX(g: Govde, dx: number, itebilir: boolean): number {
    if (dx === 0) return 0;
    const d = this.hareketXHam(g, dx, itebilir);
    const kalan = dx - d;
    if (!g.yerde || Math.abs(kalan) < 0.01) return d;
    const BASAMAK = 10;
    for (const kalk of [0.5, 1, 2, 3, 4, 6, 8, BASAMAK]) {
      if (!this.govdeBos(g, g.x, g.y - kalk) || !this.govdeBos(g, g.x + kalan, g.y - kalk)) continue;
      const x0 = g.x, y0 = g.y, vy0 = g.vy;
      g.y -= kalk;
      const d2 = this.hareketXHam(g, kalan, itebilir);
      if (Math.abs(d2) < 0.01) { g.y = y0; continue; }
      // yeni zemine otur (yukarı kalkmayı geri al)
      this.hareketY(g, kalk + 0.5);
      if (!g.yerde) { g.x = x0; g.y = y0; g.yerde = true; g.vy = vy0; continue; }
      g.vy = vy0 < 0 ? vy0 : 0;
      return d + d2;
    }
    return d;
  }

  /** yatay hareket; itebilir ise önündeki cismi iter (taş ağır: yavaş). Gerçek yer değişimini döndürür. */
  private hareketXHam(g: Govde, dx: number, itebilir: boolean): number {
    if (dx === 0) return 0;
    let nx = g.x + dx;
    const ust = g.y + 0.01, alt = g.y + g.h - 0.01;
    const ty0 = Math.floor(ust / TILE), ty1 = Math.floor(alt / TILE);
    if (dx > 0) {
      const tx = Math.floor((nx + g.w - 0.001) / TILE);
      for (let ty = ty0; ty <= ty1; ty++) if (this.kati(tx, ty)) { nx = Math.min(nx, tx * TILE - g.w); break; }
    } else {
      const tx = Math.floor(nx / TILE);
      for (let ty = ty0; ty <= ty1; ty++) if (this.kati(tx, ty)) { nx = Math.max(nx, (tx + 1) * TILE); break; }
    }
    for (let i = 0; i < this.platformlar.length; i++) {
      const p = this.platformlar[i];
      if (p.kapali || alt <= p.y || ust >= p.y + p.h) continue;
      if (dx > 0 && g.x + g.w <= p.x + 0.01 && nx + g.w > p.x) nx = p.x - g.w;
      else if (dx < 0 && g.x >= p.x + p.w - 0.01 && nx < p.x + p.w) nx = p.x + p.w;
    }
    // katı düzenek gövdeleri (kol tabanı, düğme, kapı)
    for (let i = 0; i < this.engeller.length; i++) {
      const e = this.engeller[i];
      if (!this.engelCarpar(e, g) || alt <= e.y || ust >= e.y + e.h) continue;
      if (dx > 0 && g.x + g.w <= e.x + 0.01 && nx + g.w > e.x) nx = Math.min(nx, e.x - g.w);
      else if (dx < 0 && g.x >= e.x + e.w - 0.01 && nx < e.x + e.w) nx = Math.max(nx, e.x + e.w);
    }
    for (let i = 0; i < this.cisimler.length; i++) {
      const b = this.cisimler[i];
      if (b === g || !b.aktif) continue;
      if (alt <= b.y || ust >= b.y + b.h) continue;
      const agir = b.kutle >= 4 ? 0.45 : 1;
      if (dx > 0 && g.x + g.w <= b.x + 0.01 && nx + g.w > b.x) {
        if (itebilir) { const m = this.hareketX(b, (nx + g.w - b.x) * agir, false); if (b.tur === Cisim.Kutuk && m > 0) b.vx = Math.max(b.vx, m / (1 / 60)); }
        nx = Math.min(nx, b.x - g.w);
      } else if (dx < 0 && g.x >= b.x + b.w - 0.01 && nx < b.x + b.w) {
        if (itebilir) { const m = this.hareketX(b, (nx - (b.x + b.w)) * agir, false); if (b.tur === Cisim.Kutuk && m < 0) b.vx = Math.min(b.vx, m / (1 / 60)); }
        nx = Math.max(nx, b.x + b.w);
      }
    }
    if (nx < 0) nx = 0;
    if (nx + g.w > this.gen * TILE) nx = this.gen * TILE - g.w;
    const d = nx - g.x;
    g.x = nx;
    if (Math.abs(d) < Math.abs(dx) - 0.001) g.vx = 0;
    return d;
  }

  /**
   * Karakterin yatay hareketi: alçak düzenek tabanlarına (kol/düğme) takılırsa
   * bir basamak gibi üstüne çıkar. Böylece nesneler katıdır ama yolu tıkamaz.
   */
  private karakterYatay(c: Karakter, dx: number): void {
    if (dx === 0) return;
    const d = this.hareketX(c, dx, true);
    if (!c.yerde || Math.abs(d) >= Math.abs(dx) - 0.01) return;
    const yon = dx > 0 ? 1 : -1;
    let engel: Engel | null = null;
    for (const e of this.engeller) {
      if (e.h > 10) continue; // kapı gibi yüksek gövdeler basamak değildir
      if (c.y + c.h <= e.y + 0.5 || c.y >= e.y + e.h - 0.5) continue;
      if (yon > 0 && Math.abs(c.x + c.w - e.x) < 1.2) { engel = e; break; }
      if (yon < 0 && Math.abs(c.x - (e.x + e.w)) < 1.2) { engel = e; break; }
    }
    if (!engel) return;
    const ny = engel.y - c.h;
    if (ny < c.y - 10.5 || ny > c.y + 0.5) return;
    if (!this.govdeBos(c, c.x, ny)) return;
    c.y = ny; c.vy = 0; c.yerde = true;
    this.hareketX(c, dx, true);
  }

  /** gövde verilen konumda hiçbir katı/platform/cisim/düzeneğe girmiyor mu? */
  private govdeBos(g: Govde, x: number, y: number): boolean {
    const sol = x + 0.01, sag = x + g.w - 0.01, ust = y + 0.01, alt = y + g.h - 0.01;
    for (let ty = Math.floor(ust / TILE); ty <= Math.floor(alt / TILE); ty++) {
      for (let tx = Math.floor(sol / TILE); tx <= Math.floor(sag / TILE); tx++) if (this.kati(tx, ty)) return false;
    }
    for (const p of this.platformlar) if (!p.kapali && sag > p.x && sol < p.x + p.w && alt > p.y && ust < p.y + p.h) return false;
    for (const b of this.cisimler) if (b !== g && b.aktif && sag > b.x && sol < b.x + b.w && alt > b.y && ust < b.y + b.h) return false;
    for (const e of this.engeller) if (this.engelCarpar(e, g) && sag > e.x && sol < e.x + e.w && alt > e.y && ust < e.y + e.h) return false;
    return true;
  }

  /** dikey hareket: yere değince yerde / zeminPlat / zeminCisim ayarlanır */
  hareketY(g: Govde, dy: number): number {
    let ny = g.y + dy;
    const sol = g.x + 0.01, sag = g.x + g.w - 0.01;
    const tx0 = Math.floor(sol / TILE), tx1 = Math.floor(sag / TILE);
    let yer = false, plat = -1, cis = -1;
    if (dy > 0) {
      const ty = Math.floor((ny + g.h - 0.001) / TILE);
      for (let tx = tx0; tx <= tx1; tx++) if (this.kati(tx, ty) && ty * TILE - g.h < ny + 0.001) { ny = ty * TILE - g.h; yer = true; break; }
    } else if (dy < 0) {
      const ty = Math.floor(ny / TILE);
      for (let tx = tx0; tx <= tx1; tx++) if (this.kati(tx, ty)) { ny = (ty + 1) * TILE; g.vy = 0; break; }
    }
    for (let i = 0; i < this.platformlar.length; i++) {
      const p = this.platformlar[i];
      if (p.kapali || sag <= p.x || sol >= p.x + p.w) continue;
      if (dy >= 0 && g.y + g.h <= p.y + 2 && ny + g.h >= p.y - 0.001) { if (ny > p.y - g.h || !yer) { ny = p.y - g.h; yer = true; plat = i; cis = -1; } }
      else if (dy < 0 && g.y >= p.y + p.h - 0.5 && ny < p.y + p.h) { ny = p.y + p.h; g.vy = 0; }
    }
    for (let i = 0; i < this.engeller.length; i++) {
      const e = this.engeller[i];
      if (!this.engelCarpar(e, g) || sag <= e.x || sol >= e.x + e.w) continue;
      if (dy >= 0 && g.y + g.h <= e.y + 0.5 && ny + g.h >= e.y - 0.001) { if (ny > e.y - g.h || !yer) { ny = e.y - g.h; yer = true; plat = -1; cis = -1; } }
      else if (dy < 0 && g.y >= e.y + e.h - 0.5 && ny < e.y + e.h) { ny = e.y + e.h; g.vy = 0; }
    }
    for (let i = 0; i < this.cisimler.length; i++) {
      const b = this.cisimler[i];
      if (b === g || !b.aktif) continue;
      if (sag <= b.x || sol >= b.x + b.w) continue;
      if (dy >= 0 && g.y + g.h <= b.y + 0.5 && ny + g.h >= b.y - 0.001) { if (ny > b.y - g.h || !yer) { ny = b.y - g.h; yer = true; plat = -1; cis = i; } }
      else if (dy < 0 && g.y >= b.y + b.h - 0.5 && ny < b.y + b.h) { ny = b.y + b.h; g.vy = 0; }
    }
    const d = ny - g.y;
    g.y = ny;
    if (dy >= 0) {
      g.yerde = yer;
      g.zeminPlat = plat;
      g.zeminCisim = cis;
      if (yer && g.vy > 0) g.vy = 0;
    }
    return d;
  }

  private cakisir(g: Govde, x: number, y: number, w: number, h: number): boolean {
    return g.x < x + w && g.x + g.w > x && g.y < y + h && g.y + g.h > y;
  }

  /** kapı gövdesi yalnızca kendi karakterini durdurur; partneri yanındaki kapıya geçebilir */
  private engelCarpar(e: Engel, g: Govde): boolean {
    if (e.sahip === undefined) return true;
    if (g === this.kor) return e.sahip === Tur.Kor;
    if (g === this.damla) return e.sahip === Tur.Damla;
    return true;
  }

  /** gövdenin sıvıya batma oranını ve sıvı türünü hesaplar */
  private batmaHesapla(g: Govde): void {
    let en = 0, tur = 0;
    const ty0 = Math.floor(g.y / TILE), ty1 = Math.floor((g.y + g.h - 0.01) / TILE);
    const tx0 = Math.floor((g.x + 2) / TILE), tx1 = Math.floor((g.x + g.w - 2) / TILE);
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      if (tx < 0 || tx >= this.gen || ty < 0 || ty >= this.yuk) continue;
      const i = ty * this.gen + tx, h = this.izgara[i];
      if (!sivimi(h) || (h === Hucre.Lav && this.soguk[i] > 0)) continue;
      // yüzey: hücrenin SIVI_UST altı, üstteki hücre de sıvıysa hücre tepesi
      const ust = ty > 0 && this.izgara[i - this.gen] === h ? ty * TILE : ty * TILE + SIVI_UST + this.dalgaYuksek(tx * TILE + TILE / 2, ty * TILE + SIVI_UST);
      const ortak = Math.min(g.y + g.h, ty * TILE + TILE) - Math.max(g.y, ust);
      if (ortak > 0) { const o = ortak / g.h; if (o > en) { en = o; tur = h; } }
    }
    // dinamik sıvı bölgeleri: yüzey e.y, taban e.y + e.h
    for (let k = 0; k < this.ekSiviler.length; k++) {
      const e = this.ekSiviler[k];
      if (g.x + g.w <= e.x || g.x >= e.x + e.w) continue;
      const ortak = Math.min(g.y + g.h, e.y + e.h) - Math.max(g.y, e.y);
      if (ortak > 0) { const o = ortak / g.h; if (o > en) { en = o; tur = e.tur; } }
    }
    const once = g.batma;
    g.batma = en > 1 ? 1 : en; g.sivi = tur;
    // giriş/çıkış sıçraması
    if ((once < 0.05 && g.batma >= 0.05) || (once >= 0.25 && g.batma < 0.05)) {
      const guc = Math.min(1, Math.abs(g.vy) / 600 + 0.15);
      this.dalgaVur(g.x + g.w / 2, g.y + g.h, (g.batma >= 0.05 ? 1 : -0.6) * guc * 9);
      this.bus?.emit(Olay.Sicrama, g.x + g.w / 2, g.y + g.h - (g.batma >= 0.05 ? g.batma * g.h : 0), tur || g.sivi || Hucre.Su);
    }
  }

  /* ================= adım ================= */

  guncelle(dt: number): void {
    const kc = this.karakterler;
    if (this.kalkanSure > 0) this.kalkanSure -= dt;
    for (let i = 0; i < 2; i++) { kc[i].px = kc[i].x; kc[i].py = kc[i].y; }
    for (let i = 0; i < this.cisimler.length; i++) { const b = this.cisimler[i]; b.px = b.x; b.py = b.y; }
    for (let i = 0; i < this.platformlar.length; i++) { const p = this.platformlar[i]; p.px = p.x; p.py = p.y; }
    for (let i = 0; i < this.mermiler.length; i++) { const m = this.mermiler[i]; m.px = m.x; m.py = m.y; }
    for (let i = 0; i < this.canavarlar.length; i++) { const m = this.canavarlar[i]; m.px = m.x; m.py = m.y; }
    this.dalgaGuncelle(dt);

    if (this.durum === 1) {
      this.bekleme -= dt;
      for (let i = 0; i < this.mermiler.length; i++) if (this.mermiler[i].aktif) this.mermiGuncelle(this.mermiler[i], dt);
      if (this.bekleme <= 0) { this.sifirla(); this.bus?.emit(Olay.Yeniden); }
      return;
    }
    if (this.durum === 2) return;

    this.sure += dt;
    const sn = Math.floor(this.sure);
    if (sn !== this.sonSaniye) { this.sonSaniye = sn; this.bus?.emit(Olay.Sure, sn); }

    this.dugmeGuncelle(dt);
    this.kolGuncelle(dt);
    this.kopruGuncelle(dt);
    this.carkGuncelle(dt);
    this.makaraGuncelle(dt);
    this.halatGuncelle(dt);
    this.disPlatformlar(dt);
    for (let i = 0; i < this.platformlar.length; i++) this.platformGuncelle(i, dt);
    for (let i = 0; i < 2; i++) this.karakterGuncelle(kc[i], this.girdiler[i], dt);
    for (let i = 0; i < this.cisimler.length; i++) this.cisimGuncelle(i, dt);
    for (let i = 0; i < this.canavarlar.length; i++) this.canavarGuncelle(this.canavarlar[i], dt);
    for (let i = 0; i < this.mermiler.length; i++) if (this.mermiler[i].aktif) this.mermiGuncelle(this.mermiler[i], dt);
    this.sogukGuncelle(dt);
    etkilesimGuncelle(this.etkilesimler, dt);
    // güvenli konum: yerde ve tehlikeden uzaktaysa kaydet
    for (let i = 0; i < 2; i++) {
      const c = this.karakterler[i];
      if (!c.canli || !c.yerde) continue;
      if (c.batma > 0.01) continue;
      c.guvenliX = c.x; c.guvenliY = c.y; c.guvenliVar = true;
    }
    // ek mekanizmalar: konum düzeltmeleri (akıntı, körük, varlık taşıma) ve zamanlı düzenekler
    if (this.mekanikBaglam) for (let i = 0; i < this.mekanik.length; i++) { const k = this.mekanik[i]; k.m.adim?.(k.durum, this.mekanikBaglam, dt); }
    this.tehlike();
    if (this.durum !== 0) return;
    this.sandikGuncelle(dt);
    this.elmasGuncelle(dt);
    this.kapiGuncelle(dt);
  }

  /* ---------- karakter ---------- */

  private karakterGuncelle(c: Karakter, g: Girdi, dt: number): void {
    if (!c.canli) { g.ziplaBasildi = false; return; }
    this.batmaHesapla(c);
    const yuzuyor = c.batma > 0.35;
    // çarkı çeviren karakter yerinde kalır: itme gücü kola gider
    const hedef = g.eksen * KOSU * (yuzuyor ? 0.62 : 1) * (this.carkta(c) ? 0.05 : 1);
    const ivme = yuzuyor ? 1100 : c.yerde ? 2800 : 1700;
    if (c.vx < hedef) c.vx = Math.min(hedef, c.vx + ivme * dt);
    else if (c.vx > hedef) c.vx = Math.max(hedef, c.vx - ivme * dt);
    if (g.eksen > 0.1) c.yon = 1; else if (g.eksen < -0.1) c.yon = -1;

    c.koyote = c.yerde ? KOYOTE : c.koyote - dt;
    if (g.ziplaBasildi) { c.tampon = TAMPON; g.ziplaBasildi = false; } else c.tampon -= dt;
    c.kulac -= dt;
    if (yuzuyor) {
      // yüzme: kaldırma + sıvı sürtünmesi; zıplama kulaç atar, yüzeye yakınsa sudan fırlar
      c.vy += YERCEKIMI * 0.32 * dt;
      c.vy -= YERCEKIMI * 0.45 * c.batma * dt;
      c.vy *= Math.exp(-3.2 * dt);
      if (c.tampon > 0 && c.kulac <= 0) {
        c.vy = c.batma < 0.75 ? -ZIPLAMA * 0.88 : -300;
        c.kulac = 0.28; c.tampon = 0;
        this.dalgaVur(c.x + c.w / 2, c.y + c.h, 5);
        this.bus?.emit(Olay.Zipla, c.tur);
      }
    } else {
      if (c.tampon > 0 && c.koyote > 0) {
        c.vy = -ZIPLAMA; c.tampon = 0; c.koyote = 0; c.yerde = false; c.zeminPlat = -1;
        this.bus?.emit(Olay.Zipla, c.tur);
      }
      // kısa zıplama (tuş erken bırakılınca) — buhar akımında uygulanmaz
      if (c.vy < 0 && !g.zipla && !this.akimda(c)) c.vy += YERCEKIMI * 1.4 * dt;
      // Tüy Hafifliği: düşerken yerçekimi ve en yüksek düşme hızı azalır
      c.vy += YERCEKIMI * (this.iksir === 'tuyHafifligi' && c.vy > 0 ? 0.5 : 1) * dt;
    }
    this.bacaItisi(c, dt);
    const enCok = this.iksir === 'tuyHafifligi' ? DUSME_EN_COK * 0.45 : DUSME_EN_COK;
    if (c.vy > enCok) c.vy = enCok;

    const oncekiYerde = c.yerde;
    const dusus = c.vy;
    this.karakterYatay(c, c.vx * dt);
    this.hareketY(c, c.vy * dt);
    if (c.yerde && !oncekiYerde) c.inis = Math.min(1, dusus / DUSME_EN_COK + 0.2);
    c.inis = Math.max(0, c.inis - dt * 4);
    c.havada = c.yerde ? 0 : c.havada + dt;

    // atış: basılı tutunca dolar, bırakınca eğik atış
    c.atisBekle -= dt;
    if (g.at) { if (!c.doluyor) { c.doluyor = true; c.dolum = 0.2; } c.dolum = Math.min(1, c.dolum + dt / 0.85); }
    else if (c.doluyor) { c.doluyor = false; if (c.atisBekle <= 0) this.at(c); }
  }

  /** atış başlangıç hızı (eğik atış): güç dolum'a, yön karaktere bağlı */
  atisHizi(c: Karakter, cikti: Float32Array): void {
    const v = 250 + c.dolum * 390, a = 0.9; // ≈ 52°
    cikti[0] = c.yon * Math.cos(a) * v + c.vx * 0.4;
    cikti[1] = -Math.sin(a) * v + Math.min(0, c.vy) * 0.25;
  }
  private readonly hizTmp = new Float32Array(2);

  private at(c: Karakter): void {
    let m: Mermi | null = null;
    for (let i = 0; i < this.mermiler.length; i++) if (!this.mermiler[i].aktif) { m = this.mermiler[i]; break; }
    if (!m) return;
    this.atisHizi(c, this.hizTmp);
    m.aktif = true; m.tur = c.tur; m.sekme = 0; m.omur = 4; m.aci = 0;
    m.x = m.px = c.x + c.w / 2 + c.yon * 8; m.y = m.py = c.y + 6;
    m.vx = this.hizTmp[0]; m.vy = this.hizTmp[1];
    c.atisBekle = 0.35; c.dolum = 0;
    this.bus?.emit(Olay.Atis, c.tur, m.x, m.y);
  }

  private carkta(g: Govde): boolean {
    for (let i = 0; i < this.carklar.length; i++) { const c = this.carklar[i]; if (c.p < 1 && this.cakisir(g, c.x - 6, c.y - 6, TILE + 12, TILE + 6)) return true; }
    return false;
  }

  private akimda(g: Govde): boolean {
    for (let i = 0; i < this.bacalar.length; i++) {
      const b = this.bacalar[i];
      if (g.x + g.w > b.x + 4 && g.x < b.x + TILE - 4 && g.y + g.h > b.y + TILE - b.yukseklik * TILE && g.y < b.y + TILE) return true;
    }
    return false;
  }

  /** buhar bacası sütununda yukarı akım */
  private bacaItisi(g: Govde, dt: number): void {
    for (let i = 0; i < this.bacalar.length; i++) {
      const b = this.bacalar[i];
      const ust = b.y + TILE - b.yukseklik * TILE;
      if (g.x + g.w > b.x + 4 && g.x < b.x + TILE - 4 && g.y + g.h > ust && g.y < b.y + TILE) {
        // tepeye yaklaştıkça zayıflar: gövde sütunun üstünde süzülür
        const k = Math.min(1, (g.y + g.h - ust) / (TILE * 2));
        g.vy -= BACA_GUC * k * dt;
        if (g.vy < -330) g.vy = -330;
      }
    }
  }

  /* ---------- katı cisimler ---------- */

  private cisimGuncelle(i: number, dt: number): void {
    const b = this.cisimler[i];
    if (!b.aktif) return;
    this.batmaHesapla(b);
    // buz bloğu: lavda ya da ateş perdesinde erir; suda erime geri döner
    if (b.tur === Cisim.Buz) {
      if ((b.batma > 0.05 && b.sivi === Hucre.Lav) || this.atesTemas(b)) {
        b.erime += dt;
        if (b.erime >= 1.4) {
          b.aktif = false; b.x = -9999;
          this.bus?.emit(Olay.Buhar, b.px + b.w / 2, b.py + b.h / 2, 0.9);
          this.bus?.emit(Olay.Kul, b.px + b.w / 2, b.py + b.h / 2);
          return;
        }
      } else b.erime = Math.max(0, b.erime - dt * 0.5);
    }
    if (b.batma > 0.02) {
      // kaldırma kuvveti: yüzen (tahta) yoğunluğu 0.55, taş 2.4
      const yogunluk = b.yuzer ? 0.55 : 2.4;
      b.vy += YERCEKIMI * (1 - Math.min(b.batma, 1) / yogunluk) * dt;
      b.vy *= Math.exp(-3.5 * dt);
      b.vx *= Math.exp(-2.5 * dt);
      if (b.sivi === Hucre.Lav && b.yanar && b.yanma === 0) this.tutustur(b);
    } else b.vy += YERCEKIMI * dt;
    this.bacaItisi(b, dt);
    if (b.vy > DUSME_EN_COK) b.vy = DUSME_EN_COK;
    if (b.yerde && b.batma < 0.05) b.vx *= Math.exp(-b.surtunme * dt);
    if (Math.abs(b.vx) > 1) { const m = this.hareketX(b, b.vx * dt, false); if (b.tur === Cisim.Kutuk) b.aci += m / (b.h / 2); }
    else b.vx = 0;
    this.hareketY(b, b.vy * dt);
    // yanma: yayılır, Damla ya da su söndürür, sonunda kül
    if (b.yanma > 0) {
      b.yanma += dt;
      if (b.batma > 0.3 && b.sivi === Hucre.Su) this.sondur(b);
      else if (this.damla.canli && this.cakisir(this.damla, b.x - 2, b.y - 2, b.w + 4, b.h + 4)) this.sondur(b);
      else {
        for (let k = 0; k < this.cisimler.length; k++) {
          const o = this.cisimler[k];
          if (o !== b && o.aktif && o.yanar && o.yanma === 0 && b.yanma > 1 && this.cakisir(o, b.x - 4, b.y - 4, b.w + 8, b.h + 8)) this.tutustur(o);
        }
        if (b.yanma >= YANMA_SURE) { b.aktif = false; b.x = -9999; this.bus?.emit(Olay.Kul, b.px + b.w / 2, b.py + b.h / 2); }
      }
    }
  }

  tutustur(b: KatiCisim): void {
    if (!b.yanar || b.yanma > 0 || !b.aktif) return;
    b.yanma = 0.001;
    this.bus?.emit(Olay.Tutustu, b.x + b.w / 2, b.y + b.h / 2);
  }

  /** gövde ateş perdesi hücresine değiyor mu? */
  private atesTemas(g: Govde): boolean {
    const tx0 = Math.floor((g.x + 2) / TILE), tx1 = Math.floor((g.x + g.w - 2) / TILE);
    const ty0 = Math.floor((g.y + 2) / TILE), ty1 = Math.floor((g.y + g.h - 2) / TILE);
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) if (this.hucre(tx, ty) === Hucre.Ates) return true;
    return false;
  }

  private sondur(b: KatiCisim): void {
    b.yanma = 0;
    this.bus?.emit(Olay.Sondu, b.x + b.w / 2, b.y + b.h / 2);
    this.bus?.emit(Olay.Buhar, b.x + b.w / 2, b.y, 0.6);
  }

  /* ---------- canavarlar ---------- */

  private canavarGuncelle(m: Canavar, dt: number): void {
    if (!m.aktif) return;
    m.vy += YERCEKIMI * dt;
    if (m.vy > DUSME_EN_COK) m.vy = DUSME_EN_COK;
    if (m.aritildi) {
      m.sevinc += dt;
      m.vx *= Math.exp(-6 * dt);
      if (m.yerde && m.sevinc > 0.9) { m.vy = -300; m.sevinc = 0; }
    } else {
      m.vx = m.yon * (m.tip === 0 ? 55 : 80);
      // önünde yer yoksa ya da duvar varsa döner
      const onX = m.yon > 0 ? m.x + m.w + 2 : m.x - 2;
      const altY = m.y + m.h + 4;
      if (m.yerde && !this.kati(Math.floor(onX / TILE), Math.floor(altY / TILE)) && !this.platformUstu(onX, altY)) m.yon = -m.yon;
    }
    const d = this.hareketX(m, m.vx * dt, false);
    if (!m.aritildi && Math.abs(d) < Math.abs(m.vx * dt) - 0.01) m.yon = -m.yon;
    this.hareketY(m, m.vy * dt);
    this.batmaHesapla(m);
    if (m.batma > 0.4) { m.aktif = false; this.bus?.emit(Olay.Buhar, m.x + m.w / 2, m.y, 0.8); }
  }

  private platformUstu(x: number, y: number): boolean {
    for (let i = 0; i < this.platformlar.length; i++) { const p = this.platformlar[i]; if (!p.kapali && x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h + 4) return true; }
    for (let i = 0; i < this.cisimler.length; i++) { const p = this.cisimler[i]; if (p.aktif && x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h + 4) return true; }
    for (let i = 0; i < this.engeller.length; i++) { const e = this.engeller[i]; if (x >= e.x && x <= e.x + e.w && y >= e.y && y <= e.y + e.h + 4) return true; }
    return false;
  }

  /* ---------- mermiler ---------- */

  private mermiGuncelle(m: Mermi, dt: number): void {
    m.omur -= dt;
    if (m.omur <= 0) { this.patlat(m); return; }
    const v = Math.sqrt(m.vx * m.vx + m.vy * m.vy);
    // yerçekimi + hızın karesiyle hava direnci
    m.vx -= MERMI_SURTUNME * v * m.vx * dt;
    m.vy += (MERMI_G - MERMI_SURTUNME * v * m.vy) * dt;
    for (let i = 0; i < this.bacalar.length; i++) {
      const b = this.bacalar[i];
      if (m.x > b.x && m.x < b.x + TILE && m.y > b.y + TILE - b.yukseklik * TILE && m.y < b.y + TILE) m.vy -= BACA_GUC * 0.7 * dt;
    }
    m.aci += (m.vx > 0 ? 1 : -1) * v * dt * 0.05;
    const nx = m.x + m.vx * dt, ny = m.y + m.vy * dt;
    // sıvıya düşme
    const s = this.siviNokta(nx, ny);
    if (s) {
      this.dalgaVur(nx, ny, 6);
      this.bus?.emit(Olay.Sicrama, nx, ny, s);
      if (m.tur === Tur.Damla && s === Hucre.Lav) this.lavSogut(nx, ny);
      else if (m.tur === Tur.Kor && s !== Hucre.Lav) this.bus?.emit(Olay.Buhar, nx, ny, 0.7);
      m.x = nx; m.y = ny; m.aktif = false;
      this.bus?.emit(Olay.Patlama, nx, ny, m.tur + 2);
      return;
    }
    // ateş perdesi: su balonu söndürür
    const ftx = Math.floor(nx / TILE), fty = Math.floor(ny / TILE);
    if (m.tur === Tur.Damla && this.hucre(ftx, fty) === Hucre.Ates) { this.atesSondur(ftx, fty); m.x = nx; m.y = ny; this.patlat(m); return; }
    // döşeme / platform çarpışması: eksen eksen sınanır, ateş topu seker
    let carpX = this.noktaKati(nx, m.y), carpY = this.noktaKati(m.x, ny);
    if (!carpX && !carpY && this.noktaKati(nx, ny)) { carpX = true; carpY = true; }
    if (carpX || carpY) {
      if (m.tur === Tur.Kor && m.sekme < 2 && v > 160) {
        if (carpX) m.vx = -m.vx * 0.5;
        if (carpY) { m.vy = -m.vy * 0.48; m.vx *= 0.8; }
        m.sekme++;
        this.bus?.emit(Olay.Patlama, m.x, m.y, 4);
      } else { this.patlat(m); return; }
    } else { m.x = nx; m.y = ny; }
    // cisimler
    for (let i = 0; i < this.cisimler.length; i++) {
      const b = this.cisimler[i];
      if (!b.aktif || m.x < b.x - MERMI_R || m.x > b.x + b.w + MERMI_R || m.y < b.y - MERMI_R || m.y > b.y + b.h + MERMI_R) continue;
      b.vx += m.vx * 0.12 / b.kutle;
      if (b.tur === Cisim.Buz && m.tur === Tur.Kor) { b.erime = Math.min(1.4, b.erime + 0.7); this.bus?.emit(Olay.Buhar, m.x, m.y, 0.6); }
      else if (m.tur === Tur.Kor) this.tutustur(b); else if (b.yanma > 0) this.sondur(b);
      this.patlat(m); return;
    }
    // halatlar: ateş topu yakar
    if (m.tur === Tur.Kor) for (let i = 0; i < this.halatlar.length; i++) {
      const h = this.halatlar[i];
      if (h.kopuk || h.yanma > 0) continue;
      const p = this.platformlar[h.plat];
      const bx = p.x + p.w / 2, by = p.y;
      if (this.noktaDogru(m.x, m.y, h.ax, h.ay, bx, by) < 8) { h.yanma = 0.001; this.bus?.emit(Olay.Tutustu, m.x, m.y); this.patlat(m); return; }
    }
    // meşaleler: ateş topu sönük meşaleyi yakar
    if (m.tur === Tur.Kor) for (let i = 0; i < this.mesaleler.length; i++) {
      const t = this.mesaleler[i];
      if (t.yanik) continue;
      const dx = m.x - (t.x + 16), dy = m.y - (t.y + 12);
      if (dx * dx + dy * dy < 18 * 18) { t.yanik = true; this.bus?.emit(Olay.Yandi, t.x + 16, t.y + 12); this.patlat(m); return; }
    }
    // canavarlar: her iki mermi de arındırır
    for (let i = 0; i < this.canavarlar.length; i++) {
      const c = this.canavarlar[i];
      if (!c.aktif || c.aritildi) continue;
      if (m.x > c.x - MERMI_R && m.x < c.x + c.w + MERMI_R && m.y > c.y - MERMI_R && m.y < c.y + c.h + MERMI_R) {
        c.aritildi = true; c.vy = -320; c.vx = m.vx * 0.3;
        this.bus?.emit(Olay.Aritildi, c.x + c.w / 2, c.y);
        this.patlat(m); return;
      }
    }
    if (m.y > this.yuk * TILE + 100 || m.x < -100 || m.x > this.gen * TILE + 100) m.aktif = false;
  }

  private noktaKati(x: number, y: number): boolean {
    if (this.kati(Math.floor(x / TILE), Math.floor(y / TILE))) return true;
    for (let i = 0; i < this.platformlar.length; i++) { const p = this.platformlar[i]; if (!p.kapali && x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) return true; }
    for (let i = 0; i < this.engeller.length; i++) { const e = this.engeller[i]; if (x >= e.x && x <= e.x + e.w && y >= e.y && y <= e.y + e.h) return true; }
    return false;
  }

  private noktaDogru(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
    const dx = bx - ax, dy = by - ay;
    const l = dx * dx + dy * dy;
    let t = l > 0 ? ((px - ax) * dx + (py - ay) * dy) / l : 0;
    if (t < 0) t = 0; else if (t > 1) t = 1;
    const qx = ax + dx * t - px, qy = ay + dy * t - py;
    return Math.sqrt(qx * qx + qy * qy);
  }

  private patlat(m: Mermi): void {
    m.aktif = false;
    this.bus?.emit(Olay.Patlama, m.x, m.y, m.tur);
    // patlama yakınındaki tahtayı tutuşturur / söndürür
    for (let i = 0; i < this.cisimler.length; i++) {
      const b = this.cisimler[i];
      if (!b.aktif) continue;
      const dx = b.x + b.w / 2 - m.x, dy = b.y + b.h / 2 - m.y;
      if (dx * dx + dy * dy < 40 * 40) { if (m.tur === Tur.Kor) this.tutustur(b); else if (b.yanma > 0) this.sondur(b); }
    }
    if (m.tur === Tur.Damla) {
      const tx = Math.floor(m.x / TILE), ty = Math.floor(m.y / TILE);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (this.hucre(tx + dx, ty + dy) === Hucre.Ates) this.atesSondur(tx + dx, ty + dy);
    }
  }

  /** su balonu lav yüzeyine değince çevresindeki lav hücreleri obsidyene döner */
  private lavSogut(x: number, y: number): void {
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    for (let dx = -1; dx <= 1; dx++) {
      const cx = tx + dx;
      if (this.hucre(cx, ty) === Hucre.Lav) { this.soguk[ty * this.gen + cx] = OBSIDYEN_SURE; this.bus?.emit(Olay.Buhar, cx * TILE + TILE / 2, ty * TILE + SIVI_UST, 1); }
    }
  }

  private sogukGuncelle(dt: number): void {
    const s = this.soguk;
    for (let i = 0; i < s.length; i++) {
      if (s[i] <= 0) continue;
      s[i] -= dt;
      if (s[i] <= 0) {
        s[i] = 0;
        // eriyen obsidyenin içinde kalan gövdeyi yüzeye çıkar
        const x = (i % this.gen) * TILE, y = Math.floor(i / this.gen) * TILE;
        for (let k = 0; k < 2; k++) { const c = this.karakterler[k]; if (this.cakisir(c, x, y, TILE, TILE)) c.y = Math.min(c.y, y + SIVI_UST - c.h + 2); }
      }
    }
  }

  /** dikey bağlı ateş perdesi sütununu söndürür */
  private atesSondur(tx: number, ty: number): void {
    let y = ty;
    while (this.hucre(tx, y - 1) === Hucre.Ates) y--;
    for (; this.hucre(tx, y) === Hucre.Ates; y++) {
      this.izgara[y * this.gen + tx] = Hucre.Bos;
      this.bus?.emit(Olay.Buhar, tx * TILE + TILE / 2, y * TILE + TILE / 2, 1);
    }
  }

  /* ---------- sıvı yüzeyi (yay benzetimi) ---------- */

  dalgaYuksek(x: number, y: number): number {
    for (let i = 0; i < this.havuzlar.length; i++) {
      const h = this.havuzlar[i];
      if (x < h.x0 || x >= h.x1 || Math.abs(y - h.yuzey) > TILE) continue;
      const k = Math.min(h.n - 1, Math.max(0, Math.round((x - h.x0) / 8)));
      return h.h[k];
    }
    return 0;
  }

  dalgaVur(x: number, y: number, guc: number): void {
    for (let i = 0; i < this.havuzlar.length; i++) {
      const h = this.havuzlar[i];
      if (x < h.x0 - 8 || x > h.x1 + 8 || Math.abs(y - h.yuzey) > TILE * 1.2) continue;
      const k = Math.min(h.n - 1, Math.max(0, Math.round((x - h.x0) / 8)));
      h.v[k] += guc * 14;
      if (k > 0) h.v[k - 1] += guc * 7;
      if (k < h.n - 1) h.v[k + 1] += guc * 7;
    }
  }

  private dalgaGuncelle(dt: number): void {
    for (let i = 0; i < this.havuzlar.length; i++) {
      const p = this.havuzlar[i];
      const sert = p.tur === Hucre.Lav ? 60 : 120, sonum = p.tur === Hucre.Lav ? 4.5 : 2.2, yay = p.tur === Hucre.Lav ? 22 : 55;
      const h = p.h, v = p.v, n = p.n;
      for (let k = 0; k < n; k++) {
        const sol = k > 0 ? h[k - 1] : h[k], sag = k < n - 1 ? h[k + 1] : h[k];
        v[k] += (-sert * h[k] - sonum * v[k] + yay * (sol + sag - 2 * h[k])) * dt;
      }
      for (let k = 0; k < n; k++) { h[k] += v[k] * dt; if (h[k] > 6) h[k] = 6; else if (h[k] < -6) h[k] = -6; }
    }
  }

  /* ---------- düzenekler ---------- */

  /** bir platformu (nx, ny)'ye taşır: üstündekileri taşır, yukarı itilenleri iter, aşağıda biri varsa durur */
  private platformTasi(i: number, nx: number, ny: number): void {
    const p = this.platformlar[i];
    const dx = nx - p.x, dy = ny - p.y;
    p.dx = 0; p.dy = 0;
    if (dx === 0 && dy === 0) return;
    if (dy > 0 && !p.kapali) {
      for (let k = 0; k < 2 + this.cisimler.length; k++) {
        const g: Govde = k < 2 ? this.karakterler[k] : this.cisimler[k - 2];
        if (g.zeminPlat === i && g.yerde) continue;
        if (g.x < p.x + dx + p.w && g.x + g.w > p.x + dx && g.y < p.y + dy + p.h && g.y + g.h > p.y + dy && g.y >= p.y + p.h - 1) return;
      }
    }
    const yukari = dy < 0;
    if (yukari) this.binicileriTasi(i, dx, dy);
    p.x = nx; p.y = ny;
    p.dx = dx; p.dy = dy;
    if (!yukari) this.binicileriTasi(i, dx, dy);
    if (p.kapali) return;
    if (yukari) {
      for (let k = 0; k < 2 + this.cisimler.length; k++) {
        const g: Govde = k < 2 ? this.karakterler[k] : this.cisimler[k - 2];
        if (this.cakisir(g, p.x, p.y, p.w, p.h) && g.y + g.h - p.y < 20) { g.y = p.y - g.h; g.yerde = true; g.zeminPlat = i; if (g.vy > 0) g.vy = 0; }
      }
    }
    if (dx !== 0) {
      for (let k = 0; k < 2 + this.cisimler.length; k++) {
        const g: Govde = k < 2 ? this.karakterler[k] : this.cisimler[k - 2];
        if (g.zeminPlat === i) continue;
        if (this.cakisir(g, p.x, p.y, p.w, p.h)) g.x = dx > 0 ? p.x + p.w : p.x - g.w;
      }
    }
  }

  private platformGuncelle(i: number, dt: number): void {
    const p = this.platformlar[i];
    if (p.surucu === Surucu.Dis) return;
    let hx: number, hy: number;
    if (p.surucu === Surucu.Salinim) {
      if (p.bekle > 0) { p.bekle -= dt; p.dx = p.dy = 0; return; }
      hx = p.yonB ? p.bx : p.ax; hy = p.yonB ? p.by : p.ay;
    } else {
      const etkin = this.grupEtkin[p.grup] === 1;
      hx = etkin ? p.bx : p.ax; hy = etkin ? p.by : p.ay;
    }
    const ex = hx - p.x, ey = hy - p.y;
    const uz = Math.sqrt(ex * ex + ey * ey);
    if (uz < 0.01) {
      p.dx = p.dy = 0;
      if (p.x !== hx || p.y !== hy) this.platformTasi(i, hx, hy);
      if (p.surucu === Surucu.Salinim) { p.yonB = !p.yonB; p.bekle = 0.8; }
      return;
    }
    const adim = Math.min(uz, p.hiz * dt);
    this.platformTasi(i, adim === uz ? hx : p.x + ex / uz * adim, adim === uz ? hy : p.y + ey / uz * adim);
  }

  private binicileriTasi(i: number, dx: number, dy: number): void {
    for (let k = 0; k < 2 + this.cisimler.length; k++) {
      const g: Govde = k < 2 ? this.karakterler[k] : this.cisimler[k - 2];
      if (g.zeminPlat !== i || !g.yerde) continue;
      if (dx !== 0) this.hareketX(g, dx, false);
      g.y += dy;
    }
  }

  /** dış sürücülü platformlar (köprü/makara/çark/halat) hedeflerine taşınır */
  private disPlatformlar(dt: number): void {
    void dt;
    for (let i = 0; i < this.kopruler.length; i++) {
      const k = this.kopruler[i], p = this.platformlar[k.plat];
      // aşağıda: yatay güverte; yukarıda: dikey kapak; arada: çarpışma yok (döner)
      if (k.kalkik < 0.06) { p.kapali = false; p.w = k.uz; p.h = 10; this.platformTasi(k.plat, k.yon > 0 ? k.hx : k.hx - k.uz, k.hy); }
      else if (k.kalkik > 0.94) { p.kapali = false; p.w = 10; p.h = k.uz; this.platformTasi(k.plat, k.yon > 0 ? k.hx : k.hx - 10, k.hy - k.uz + 10); }
      else { p.kapali = true; }
    }
    for (let i = 0; i < this.makaralar.length; i++) {
      const m = this.makaralar[i], a = this.platformlar[m.a], b = this.platformlar[m.b];
      this.platformTasi(m.a, a.ax, a.ay + m.s);
      this.platformTasi(m.b, b.ax, b.ay - m.s);
    }
    for (let i = 0; i < this.carklar.length; i++) {
      const c = this.carklar[i];
      for (let j = 0; j < c.gecitler.length; j++) {
        const p = this.platformlar[c.gecitler[j]];
        this.platformTasi(c.gecitler[j], p.ax + (p.bx - p.ax) * c.p, p.ay + (p.by - p.ay) * c.p);
      }
    }
  }

  private kopruGuncelle(dt: number): void {
    for (let i = 0; i < this.kopruler.length; i++) {
      const k = this.kopruler[i];
      const hedef = this.grupEtkin[k.grup] ? 0 : 1;
      if (dt === 0) { k.kalkik = hedef; continue; }
      const adim = dt * 0.9;
      k.kalkik = k.kalkik < hedef ? Math.min(hedef, k.kalkik + adim) : Math.max(hedef, k.kalkik - adim);
    }
  }

  private yuk2(i: number): number {
    let t = 0;
    for (let k = 0; k < 2; k++) { const c = this.karakterler[k]; if (c.canli && c.yerde && c.zeminPlat === i) t += c.kutle; }
    for (let k = 0; k < this.cisimler.length; k++) { const c = this.cisimler[k]; if (c.aktif && c.yerde && c.zeminPlat === i) t += c.kutle; }
    return t;
  }

  /**
   * Makara (Atwood düzeneği): iki kefe tek ipe bağlı. İvme = g·(mA − mB)/(mA + mB + kefe kütlesi);
   * ipte sürtünme hızı söndürür, uçlarda ip gerilir ve az geri seker. Eşit yükte hareket kendiliğinden durur.
   */
  private makaraGuncelle(dt: number): void {
    for (let i = 0; i < this.makaralar.length; i++) {
      const m = this.makaralar[i];
      const ma = this.yuk2(m.a), mb = this.yuk2(m.b);
      const ivme = (YERCEKIMI * 0.45 * (ma - mb)) / (ma + mb + MAKARA_KEFE);
      m.v += ivme * dt;
      // statik sürtünme: dengede ve yavaşsa kilitlenir; değilse hıza orantılı sönüm
      if (ma === mb && Math.abs(m.v) < 12) m.v = 0;
      else m.v *= Math.max(0, 1 - dt * 1.6);
      if (m.v > MAKARA_HIZ) m.v = MAKARA_HIZ; else if (m.v < -MAKARA_HIZ) m.v = -MAKARA_HIZ;
      m.s += m.v * dt;
      if (m.s > m.menzil) { m.s = m.menzil; m.v = m.v > 40 ? -m.v * 0.18 : 0; }
      else if (m.s < -m.menzil) { m.s = -m.menzil; m.v = m.v < -40 ? -m.v * 0.18 : 0; }
    }
  }

  /**
   * Çark: dönen kütle. İten karakter tork uygular (hız 1/sn² ile artar, en çok 0.55/sn); bırakılınca
   * geçidin ağırlığı çarkı yavaşça geri çevirir. Sarılma uçlarında çark durur.
   */
  private carkGuncelle(dt: number): void {
    for (let i = 0; i < this.carklar.length; i++) {
      const c = this.carklar[i];
      let it = 0;
      for (let k = 0; k < 2; k++) {
        const ch = this.karakterler[k];
        if (ch.canli && this.cakisir(ch, c.x - 6, c.y - 6, TILE + 12, TILE + 6) && Math.abs(this.girdiler[k].eksen) > 0.3) it = 1;
      }
      if (it) c.w = Math.min(0.55, c.w + dt * 1.6);
      else c.w = Math.max(-0.12, c.w - dt * (c.w > 0 ? 2.2 : 0.25));
      const once = c.p;
      c.p = Math.max(0, Math.min(1, c.p + c.w * dt));
      if (c.p === 1 || c.p === 0) c.w = c.p === 1 && it ? 0 : c.p === 0 && c.w < 0 ? 0 : c.w;
      c.aci += (c.p - once) * 14;
    }
  }

  private halatGuncelle(dt: number): void {
    for (let i = 0; i < this.halatlar.length; i++) {
      const h = this.halatlar[i];
      const p = this.platformlar[h.plat];
      if (h.yanma > 0 && !h.kopuk) {
        h.yanma += dt;
        if (h.yanma > 0.9) { h.kopuk = true; this.bus?.emit(Olay.Kul, h.ax, (h.ay + p.y) / 2); }
      }
      if (!h.kopuk) continue;
      // kopan halat: platform düşer, ilk katı zemine oturur
      h.vy = Math.min(DUSME_EN_COK, h.vy + YERCEKIMI * dt);
      let ny = p.y + h.vy * dt;
      const tx0 = Math.floor((p.x + 1) / TILE), tx1 = Math.floor((p.x + p.w - 1) / TILE);
      const ty = Math.floor((ny + p.h) / TILE);
      for (let tx = tx0; tx <= tx1; tx++) if (this.kati(tx, ty) || (this.hucre(tx, ty) >= Hucre.Lav && this.hucre(tx, ty) <= Hucre.Zehir && ny + p.h > ty * TILE + SIVI_UST)) {
        ny = this.kati(tx, ty) ? ty * TILE - p.h : ty * TILE + SIVI_UST - p.h + 4;
        if (h.vy > 200) this.bus?.emit(Olay.Patlama, p.x + p.w / 2, ny + p.h, 5);
        h.vy = 0;
        break;
      }
      if (ny !== p.y) this.platformTasi(h.plat, p.x, ny);
    }
  }

  private dugmeGuncelle(dt: number): void {
    for (let i = 0; i < this.grupEtkin.length; i++) this.grupEtkin[i] = 0;
    for (let i = 0; i < this.dugmeler.length; i++) {
      const d = this.dugmeler[i];
      let yuk = 0;
      const rx = d.x + 3, ry = d.y + TILE - 10, rw = TILE - 6, rh = 12;
      for (let k = 0; k < 2; k++) if (this.karakterler[k].canli && this.cakisir(this.karakterler[k], rx, ry, rw, rh)) yuk += this.karakterler[k].kutle;
      for (let k = 0; k < this.cisimler.length; k++) if (this.cisimler[k].aktif && this.cakisir(this.cisimler[k], rx, ry, rw, rh)) yuk += this.cisimler[k].kutle;
      const bas = yuk >= d.esik;
      if (bas !== d.basili) { d.basili = bas; this.bus?.emit(Olay.Dugme, d.grup, bas ? 1 : 0); }
      // plaka ağırlık oranında çöker (yarı basık görünür)
      const hedef = bas ? 1 : Math.min(0.5, yuk / d.esik * 0.5);
      d.basim += (hedef - d.basim) * Math.min(1, dt * 14);
      if (bas) this.grupEtkin[d.grup] = 1;
    }
    for (let i = 0; i < this.kollar.length; i++) if (this.kollar[i].acik) this.grupEtkin[this.kollar[i].grup] = 1;
    // mekanizmaların zamanlı hedefleri (dönen salon, gelgit, düşen kaya…)
    if (this.mekanikBaglam && this.mekanik.length) {
      this.mekanikHedef.clear();
      mekanikHedefleri(this.mekanik, this.mekanikBaglam, this.grupEtkin);
    }
  }

  private kolGuncelle(dt: number): void {
    for (let i = 0; i < this.kollar.length; i++) {
      const k = this.kollar[i];
      if (k.bekle > 0) k.bekle -= dt;
      let temas = false, baski = false;
      for (let j = 0; j < 2; j++) {
        const c = this.karakterler[j];
        // kullanım alanı kolun kendi hücresi + 2 px apron; uzaktan tetiklenmez
        if (!c.canli || !this.cakisir(c, k.x + 2, k.y + 4, TILE - 4, TILE - 8)) continue;
        temas = true;
        if (Math.abs(c.vx) > 40 || Math.abs(this.girdiler[j].eksen) > 0.3) baski = true;
      }
      // Her kullanımda durumu değiştir (aç → kapa → aç). Kenar sezgisi + bekleme,
      // aynı temasta titremeyi ve her karede aç/kapa olmasını engeller.
      // "Temas" yalnız basınç varken sayılır; karakter kola yaslanıp sonra iterse
      // kenar kaçmaz. Kalıcı kol bir kez açıldıktan sonra kapanmaz (softlock koruması).
      const basili = temas && baski;
      if (basili && !k.temas && k.bekle <= 0 && !(k.kalici && k.acik)) {
        k.acik = !k.acik;
        k.bekle = 0.45;
        this.bus?.emit(Olay.Kol, k.grup, k.acik ? 1 : 0);
      }
      k.temas = basili;
      const hedef = k.acik ? 1 : -1;
      k.aci += (hedef - k.aci) * Math.min(1, dt * 12);
      if (k.acik) this.grupEtkin[k.grup] = 1;
    }
  }

  /* ---------- kurallar ---------- */

  private tehlike(): void {
    for (let i = 0; i < 2; i++) {
      const c = this.karakterler[i];
      if (!c.canli) continue;
      if (c.yaraKalkan > 0) c.yaraKalkan -= 1 / 60;
      if (c.koruma > 0) c.koruma -= 1 / 60;
      if (c.fosfor > 0) c.fosfor -= 1 / 60;
      if (c.akintida > 0) c.akintida = Math.max(0, c.akintida - 1 / 60);
      if (c.batma > 0.12) {
        const s = c.sivi;
        if (c.koruma > 0 && c.korumaSivi === s) continue;
        if (s === Hucre.Zehir) { this.oldur(c, 2); continue; }
        if ((s === Hucre.Lav && c.tur === Tur.Damla) || (s === Hucre.Su && c.tur === Tur.Kor)) { this.oldur(c, 1); continue; }
      }
      if (c.tur === Tur.Damla) {
        const tx0 = Math.floor((c.x + 4) / TILE), tx1 = Math.floor((c.x + c.w - 4) / TILE);
        const ty0 = Math.floor((c.y + 4) / TILE), ty1 = Math.floor((c.y + c.h - 2) / TILE);
        for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) if (this.hucre(tx, ty) === Hucre.Ates) { this.oldur(c, 3); break; }
        if (!c.canli) continue;
      }
      for (let k = 0; k < this.canavarlar.length; k++) {
        const m = this.canavarlar[k];
        if (m.aktif && !m.aritildi && this.cakisir(c, m.x + 4, m.y + 4, m.w - 8, m.h - 6)) { this.oldur(c, 4); break; }
      }
      if (c.canli && c.y > this.yuk * TILE + 64) this.oldur(c, 5);
    }
  }

  oldur(c: Karakter, neden = 1): void {
    if (this.durum !== 0) return;
    if (this.kalkanSure > 0 && neden !== 5) return;
    if (c.yaraKalkan > 0 && neden !== 5) return;
    // ek mekanizma koruması (hava kabarcığı, gölge bulutu, lav sörfü…)
    if (this.mekanikBaglam && neden !== 5) {
      for (let i = 0; i < this.mekanik.length; i++) {
        const k = this.mekanik[i];
        if (k.m.koru?.(k.durum, this.mekanikBaglam, c, neden)) return;
      }
    }
    // Taş Deri: ilk ölümcül darbe emilir, karakter yukarı fırlar ve kısa süre dokunulmaz kalır
    if (this.kalkan > 0 && neden !== 5) {
      this.kalkan--; this.kalkanSure = 1.2;
      c.vy = -ZIPLAMA * 0.9; c.yerde = false; c.zeminPlat = -1;
      this.bus?.emit(Olay.Kalkan, c.x + c.w / 2, c.y + c.h / 2);
      return;
    }
    // can sistemi: birden çok can varsa darbe bir can eksiltir, karakter güvenli noktaya döner
    if (this.canEnCok > 1 && c.can > 1) {
      c.can--;
      c.yaraKalkan = 1.1;
      c.koruma = 0; c.korumaSivi = 0;
      if (c.guvenliVar) { c.x = c.px = c.guvenliX; c.y = c.py = c.guvenliY; }
      c.vx = 0; c.vy = 0; c.yerde = false; c.zeminPlat = -1; c.batma = 0; c.sivi = 0;
      this.bus?.emit(Olay.Yara, c.tur, c.can, this.canEnCok);
      this.bus?.emit(Olay.Buhar, c.x + c.w / 2, c.y + c.h / 2, 0.6);
      return;
    }
    c.canli = false;
    c.olumNeden = neden;
    this.durum = 1;
    this.bekleme = 1.3;
    this.bus?.emit(Olay.Olum, c.tur, neden);
    if (neden === 1 || neden === 3) this.bus?.emit(Olay.Buhar, c.x + c.w / 2, c.y + c.h / 2, 1);
  }

  /**
   * Fizik kuralı: hiçbir elmas havada asılı kalmaz. Haritadaki her serbest elmas katı zemine düşürülür;
   * düştüğü yer sıvının içi ya da kıyısıysa (altı ya da yan altı sıvı) en yakın kuru, kıyıdan uzak zemine kaydırılır.
   */
  private elmaslariYerlestir(): void {
    const G = this.gen, Y = this.yuk, iz = this.izgara;
    const h = (x: number, y: number): number => (x < 0 || y < 0 || x >= G || y >= Y ? Hucre.Kaya : iz[y * G + x]);
    const dus = (x: number, y: number): number => { while (y < Y - 1 && h(x, y + 1) === Hucre.Bos) y++; return y; };
    const uygun = (x: number, y: number): boolean => h(x, y) === Hucre.Bos && h(x, y + 1) === Hucre.Kaya
      && !sivimi(h(x - 1, y + 1)) && !sivimi(h(x + 1, y + 1)) && !sivimi(h(x - 1, y)) && !sivimi(h(x + 1, y));
    // sandıklar da yerçekimine uyar; içindeki elmaslar sandığın zeminine iner
    for (const s of this.sandiklar) {
      const sx = Math.floor(s.x / TILE), sy0 = Math.floor(s.y / TILE), sy = dus(sx, sy0);
      if (sy === sy0) continue;
      for (const e of this.elmaslar) if (e.sandikta && Math.abs(e.ix - s.x) <= 10 && e.iy === s.y) e.y = e.iy = sy * TILE;
      s.y = sy * TILE;
    }
    for (const e of this.elmaslar) {
      if (e.sandikta) continue;
      const cx = Math.floor(e.ix / TILE);
      let cy = dus(cx, Math.floor(e.iy / TILE));
      let nx = cx;
      if (!uygun(cx, cy)) {
        for (let r = 1; r < G; r++) {
          let bulundu = false;
          for (const sx of [cx - r, cx + r]) {
            if (sx < 1 || sx >= G - 1 || h(sx, cy) !== Hucre.Bos) continue;
            const yy = dus(sx, cy);
            if (uygun(sx, yy)) { nx = sx; cy = yy; bulundu = true; break; }
          }
          if (bulundu) break;
        }
      }
      e.x = e.ix = nx * TILE; e.y = e.iy = cy * TILE;
    }
  }

  private sandikGuncelle(dt: number): void {
    for (let i = 0; i < this.sandiklar.length; i++) {
      const s = this.sandiklar[i];
      if (s.acik) { s.acilma = Math.min(1, s.acilma + dt * 2.5); continue; }
      for (let k = 0; k < 2; k++) {
        const c = this.karakterler[k];
        if (c.canli && this.cakisir(c, s.x, s.y + 4, TILE, TILE)) {
          s.acik = true;
          this.bus?.emit(Olay.Sandik, s.x + TILE / 2, s.y + TILE / 2);
          for (let e = 0; e < this.elmaslar.length; e++) {
            const el = this.elmaslar[e];
            if (el.sakli && el.ix > s.x - 20 && el.ix < s.x + 20 + TILE) { el.sakli = false; el.cikis = 0; el.sx = s.x; el.sy = s.y; }
          }
          break;
        }
      }
    }
  }

  private elmasGuncelle(dt: number): void {
    for (let i = 0; i < this.elmaslar.length; i++) {
      const e = this.elmaslar[i];
      if (e.sakli) continue;
      if (e.cikis < 1) {
        // sandıktan yay çizerek fırlar
        e.cikis = Math.min(1, e.cikis + dt * 1.8);
        const t = e.cikis;
        e.x = e.sx + (e.ix - e.sx) * t;
        e.y = e.sy + (e.iy - e.sy) * t - Math.sin(t * Math.PI) * 30;
        continue;
      }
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
      // Kapı katıdır: karakter kapının hemen yanında durur. Bu yüzden bitiş
      // alanı merkez değil, kapı gövdesine değen/çok yaklaşan gövdeyi sayar.
      k.dolu = c.canli && c.yerde && c.x + c.w > k.x - 10 && c.x < k.x + TILE + 10 && c.y + c.h > k.y - 4 && c.y < k.y + TILE;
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

  /** bölümdeki toplanabilir bütün elmaslar (sandıktakiler dahil) */
  get toplamElmas(): number { return this.korElmasTop + this.damlaElmasTop; }

  cisimNo(g: Govde): number { return this.cisimIndeks(g); }
}
