/**
 * HaritaDoku — dünya haritasının bütün resimleri burada, Canvas2D ile bir kez pişirilir.
 * Ada zeminleri, uçurumları, bölge yer işaretleri, paralaks silüetleri, sis, madalyonlar ve parçacıklar
 * dünya biriminde çizilir; HaritaSahne bunları dokulu Sprite olarak GPU'da birleştirir.
 *
 * Sanat yönü: kuş bakışı, hafif eğik bir diorama dünyası. Her bölge adına uygun bir doğa biçimiyle
 * (orman, kanyon, mağara çukuru, bataklık, ocak, zirve) ve kendi uçurum derinliğiyle yüzen bir ada olur.
 */
import type { BolgeGorsel } from '../harita';

/* ───────────────────────────── palet ve sabitler ───────────────────────────── */

export interface HaritaPalet {
  /** toprak ana rengi */ ana: string;
  /** uçurum / dip */ koyu: string;
  /** ışık alan yüzey */ acik: string;
  /** bölgeye özel ışıma (medalyon, parçacık, başlık) */ vurgu: string;
  /** ikincil ışıma */ vurgu2: string;
  /** su / lav / buz gibi parlak yüzey */ parlak: string;
  /** gölge tonu */ golge: string;
}

export const BOLGE_PALET: Record<BolgeGorsel, HaritaPalet> = {
  orman: { ana: '#3a6330', koyu: '#122015', acik: '#8fbd52', vurgu: '#b6ef63', vurgu2: '#ffcf6a', parlak: '#3f8f82', golge: '#0d1a10' },
  vadi: { ana: '#8a4c2c', koyu: '#2a120c', acik: '#d99454', vurgu: '#ff9b4a', vurgu2: '#ffd38a', parlak: '#c9b06a', golge: '#1c0c07' },
  magara: { ana: '#303c5c', koyu: '#0c1222', acik: '#758cbb', vurgu: '#74e4ff', vurgu2: '#b388ff', parlak: '#59b6d8', golge: '#080d18' },
  bataklik: { ana: '#33503b', koyu: '#0e1d16', acik: '#7eaa66', vurgu: '#a6e57a', vurgu2: '#e0d478', parlak: '#3f7a63', golge: '#08130d' },
  ocak: { ana: '#54382a', koyu: '#1c0e09', acik: '#b77742', vurgu: '#ff8f36', vurgu2: '#ffd06a', parlak: '#ff5c1a', golge: '#140803' },
  zirve: { ana: '#5d5874', koyu: '#1d1a2c', acik: '#cdc6e0', vurgu: '#f0a8ff', vurgu2: '#8ee6ff', parlak: '#d9f2ff', golge: '#12101c' },
};

/** adanın dünya üzerindeki dikey yerleşimi (HaritaSahne ile ortak) */
export const ADA_UST = 280;
export const ADA_YUK = 400;
export const ADA_ALT = ADA_UST + ADA_YUK;
/** yer işareti sütununun tabanı (adanın üst yüzeyi) */
export const NISAN_TABAN = 348;

/* ───────────────────────────── küçük yardımcılar ───────────────────────────── */

export type Rng = () => number;

/** belirlenimci küçük rastgele: aynı tohum her açılışta aynı haritayı verir */
export function tohum(n: number): Rng {
  let s = n >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export const ara = (r: Rng, a: number, b: number): number => a + (b - a) * r();
export const sec = <T,>(r: Rng, d: T[]): T => d[Math.min(d.length - 1, Math.floor(r() * d.length))];

/** #rrggbb → rgba(...) */
export function rgba(hex: string, a: number): string {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((k) => k + k).join('') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/** renk karıştır: 0 = a, 1 = b */
export function karis(a: string, b: string, t: number): string {
  const oku = (h: string): [number, number, number] => {
    const s = h.replace('#', '');
    const n = parseInt(s.length === 3 ? s.split('').map((k) => k + k).join('') : s, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const [r1, g1, b1] = oku(a), [r2, g2, b2] = oku(b);
  return `rgb(${Math.round(r1 + (r2 - r1) * t)},${Math.round(g1 + (g2 - g1) * t)},${Math.round(b1 + (b2 - b1) * t)})`;
}

/** yüksek çözünürlüklü tuval: mantıksal (w,h) uzayında çiz, cihaz pikselinde sakla */
export function tuval(w: number, h: number, olcek: number, ciz: (c: CanvasRenderingContext2D, w: number, h: number) => void): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.ceil(w * olcek));
  cv.height = Math.max(1, Math.ceil(h * olcek));
  const c = cv.getContext('2d')!;
  c.setTransform(olcek, 0, 0, olcek, 0, 0);
  ciz(c, w, h);
  return cv;
}

/** yumuşatılmış kapalı yol: köşeleri yuvarlar (ada kıyısı, su birikintisi, göl) */
function kapaliYol(c: CanvasRenderingContext2D, noktalar: [number, number][]): void {
  const n = noktalar.length;
  if (n < 3) return;
  const orta = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = orta(noktalar[n - 1], noktalar[0]);
  c.beginPath();
  c.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) {
    const p = noktalar[i], q = noktalar[(i + 1) % n], m = orta(p, q);
    c.quadraticCurveTo(p[0], p[1], m[0], m[1]);
  }
  c.closePath();
}

/** dikdörtgen çevresinde düzensiz ada kıyısı: küçük koylar, burunlar */
function adaNoktalari(w: number, h: number, r: Rng): [number, number][] {
  const nokta: [number, number][] = [];
  const adim = 30;
  const kenar = (x: number, y: number, nx: number, ny: number) => {
    const s = ara(r, -27, 27) + (r() < 0.18 ? ara(r, -18, 18) : 0);
    nokta.push([x + nx * s, y + ny * s]);
  };
  for (let x = 10; x < w - 6; x += adim) kenar(x, 0, 0, 1);
  for (let y = 6; y < h - 10; y += adim) kenar(w, y, -1, 0);
  for (let x = w - 10; x > 6; x -= adim) kenar(x, h, 0, -1);
  for (let y = h - 6; y > 10; y -= adim) kenar(0, y, 1, 0);
  return nokta;
}

function yumusakElips(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, r: Rng, bozulma = 0.16): [number, number][] {
  const n = 28, nokta: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + (r() - 0.5) * bozulma * 2;
    nokta.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]);
  }
  return nokta;
}

/* ───────────────────────────── ada zemini ───────────────────────────── */

export interface AdaGirdi {
  gorsel: BolgeGorsel;
  /** üst yüzey genişliği */ w: number;
  /** üst yüzey yüksekliği */ h: number;
  /** durakların bu dokuya göre yerel konumları (süsler bunların üstüne konmaz) */ duraklar: { x: number; y: number }[];
  tohum: number;
  /** ada kenarındaki eklenti genişliği */ pad?: number;
}

const KENAR_PAY = 74;
const UÇURUM = 58;

/** bölge adası: üst yüzey + uçurum + gölge, bölgeye özel doğa dokusu */
export function adaTuvasi(g: AdaGirdi, olcek: number): HTMLCanvasElement {
  const pad = g.pad ?? KENAR_PAY;
  const w = g.w, h = g.h;
  const cv = tuval(w + pad * 2, h + UÇURUM + pad * 2, olcek, (c) => {
    c.save();
    c.translate(pad, pad);
    const r = tohum(g.tohum);
    const palet = BOLGE_PALET[g.gorsel];
    const nokta = adaNoktalari(w, h, r);
    const yolu = (): void => kapaliYol(c, nokta);

    // düşen ada gölgesi: boşlukta süzülen kütle hissi
    c.save();
    c.translate(0, UÇURUM + 26);
    yolu();
    c.shadowColor = 'rgba(2,5,10,0.62)';
    c.shadowBlur = 44;
    c.shadowOffsetY = 20;
    c.fillStyle = '#05080d';
    c.fill();
    c.restore();

    // uçurum gövdesi (önce aşağı kaydırılmış kütle, sonra üst yüzey üstünü örter)
    c.save();
    c.translate(0, UÇURUM);
    yolu();
    const ucurum = c.createLinearGradient(0, 0, 0, h);
    ucurum.addColorStop(0, karis(palet.koyu, palet.ana, 0.35));
    ucurum.addColorStop(0.35, palet.koyu);
    ucurum.addColorStop(1, karis(palet.koyu, '#000000', 0.55));
    c.fillStyle = ucurum;
    c.fill();
    // uçurumda dikey kaya katmanları (yalnız görünen şeritte)
    c.save();
    c.clip();
    for (let i = 0; i < 64; i++) {
      const x = ara(r, -20, w + 20), y0 = h - 12, uz = UÇURUM + 24;
      c.strokeStyle = rgba(i % 3 ? '#000000' : palet.acik, ara(r, 0.06, 0.18));
      c.lineWidth = ara(r, 1.5, 5);
      c.beginPath();
      c.moveTo(x, y0);
      c.quadraticCurveTo(x + ara(r, -6, 6), y0 + uz * 0.5, x + ara(r, -12, 12), y0 + uz);
      c.stroke();
    }
    // uçurumun üstünde açık yüzey çizgisi: toprak kalınlığı hissi
    const kenarIsik = c.createLinearGradient(0, h - 6, 0, h + 16);
    kenarIsik.addColorStop(0, rgba(palet.acik, 0.42));
    kenarIsik.addColorStop(1, rgba(palet.acik, 0));
    c.fillStyle = kenarIsik;
    c.fillRect(0, h - 6, w, 22);
    for (let i = 0; i < 18; i++) {
      const x = ara(r, 0, w), y = h + ara(r, 2, UÇURUM - 4);
      c.fillStyle = rgba(palet.acik, ara(r, 0.03, 0.08));
      c.beginPath(); c.ellipse(x, y, ara(r, 8, 30), ara(r, 2, 6), 0, 0, 7); c.fill();
    }
    c.restore();
    c.restore();

    // uçurumdan sarkan kökler / buz sarkıtları / kristaller: adaya üçüncü boyut verir
    c.save();
    c.translate(0, UÇURUM);
    yolu();
    c.clip();
    for (let i = 0; i < 14; i++) {
      const x = ara(r, 6, w - 6);
      const y0 = h - 2;
      const uz = ara(r, 5, UÇURUM - 6);
      if (g.gorsel === 'zirve') {
        c.fillStyle = 'rgba(230,246,255,0.55)';
        c.beginPath(); c.moveTo(x - 3, y0); c.lineTo(x + 3, y0); c.lineTo(x, y0 + uz); c.closePath(); c.fill();
      } else if (g.gorsel === 'magara') {
        c.fillStyle = rgba(palet.vurgu, 0.55);
        c.beginPath(); c.moveTo(x - 2.5, y0); c.lineTo(x + 2.5, y0); c.lineTo(x, y0 + uz * 0.8); c.closePath(); c.fill();
      } else if (g.gorsel === 'ocak' || g.gorsel === 'vadi') {
        c.strokeStyle = rgba(palet.koyu, 0.7); c.lineWidth = ara(r, 1, 2.4);
        c.beginPath(); c.moveTo(x, y0); c.quadraticCurveTo(x + ara(r, -5, 5), y0 + uz * 0.5, x + ara(r, -10, 10), y0 + uz); c.stroke();
      } else {
        c.strokeStyle = rgba(karis(palet.acik, palet.koyu, 0.35), 0.7); c.lineWidth = ara(r, 1, 2);
        c.beginPath(); c.moveTo(x, y0); c.quadraticCurveTo(x + ara(r, -7, 7), y0 + uz * 0.55, x + ara(r, -12, 12), y0 + uz * ara(r, 0.8, 1.2)); c.stroke();
        if (r() < 0.6) {
          c.fillStyle = rgba(palet.acik, 0.45);
          c.beginPath(); c.ellipse(x + ara(r, -8, 8), y0 + ara(r, 4, uz), 2.4, 1.3, ara(r, 0, 3), 0, 7); c.fill();
        }
      }
    }
    c.restore();

    // üst yüzey
    c.save();
    yolu();
    const zemin = c.createLinearGradient(0, -20, w * 0.3, h);
    zemin.addColorStop(0, karis(palet.ana, palet.acik, 0.24));
    zemin.addColorStop(0.5, palet.ana);
    zemin.addColorStop(1, karis(palet.ana, palet.koyu, 0.28));
    c.fillStyle = zemin;
    c.fill();
    c.save();
    c.clip();
    zeminDokusu(c, w, h, palet, r, g.duraklar, g.gorsel);
    c.restore();
    // kıyı kenarı: ince ışık + iç gölge (alt kenar uçuruma geçer, orada çizgi olmaz)
    c.save();
    c.beginPath();
    c.rect(-pad, -pad, w + pad * 2, h + pad - 1.6);
    c.clip();
    c.lineWidth = 3.2;
    c.strokeStyle = rgba(palet.acik, 0.66);
    yolu(); c.stroke();
    c.lineWidth = 1.2;
    c.strokeStyle = rgba('#ffffff', 0.16);
    yolu(); c.stroke();
    c.restore();
    c.save();
    yolu();
    c.clip();
    const alt = c.createLinearGradient(0, h - 110, 0, h);
    alt.addColorStop(0, 'rgba(0,0,0,0)');
    alt.addColorStop(1, rgba(palet.golge, 0.55));
    c.fillStyle = alt; c.fillRect(0, h - 110, w, 110);
    const sag = c.createLinearGradient(w - 90, 0, w, 0);
    sag.addColorStop(0, 'rgba(0,0,0,0)');
    sag.addColorStop(1, rgba(palet.golge, 0.38));
    c.fillStyle = sag; c.fillRect(w - 90, 0, 90, h);
    const sol = c.createLinearGradient(90, 0, 0, 0);
    sol.addColorStop(0, 'rgba(0,0,0,0)');
    sol.addColorStop(1, rgba(palet.golge, 0.32));
    c.fillStyle = sol; c.fillRect(0, 0, 90, h);
    const ust = c.createLinearGradient(0, 0, 0, 70);
    ust.addColorStop(0, rgba(palet.acik, 0.18));
    ust.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = ust; c.fillRect(0, 0, w, 70);
    c.restore();
    c.restore();

    c.restore();
  });
  return cv;
}

function zeminDokusu(c: CanvasRenderingContext2D, w: number, h: number, p: HaritaPalet, r: Rng, duraklar: { x: number; y: number }[], gorsel: BolgeGorsel): void {
  const k = Math.max(1, w / 760);
  const yakin = (x: number, y: number, yaricap = 54): boolean =>
    duraklar.some((d) => (d.x - x) * (d.x - x) + (d.y - y) * (d.y - y) < yaricap * yaricap);

  // geniş yumuşak lekeler: boyanmış toprak hissi
  for (let i = 0; i < Math.round(40 * k); i++) {
    const x = ara(r, -40, w + 40), y = ara(r, -20, h + 20), rx = ara(r, 40, 170);
    const g = c.createRadialGradient(x, y, 0, x, y, rx);
    g.addColorStop(0, rgba(sec(r, [p.acik, p.koyu, p.ana, p.vurgu]), ara(r, 0.03, 0.1)));
    g.addColorStop(1, rgba(p.ana, 0));
    c.fillStyle = g;
    c.beginPath(); c.ellipse(x, y, rx, rx * ara(r, 0.4, 0.9), ara(r, 0, 3), 0, 7); c.fill();
  }
  // ince taneler
  for (let i = 0; i < Math.round(2400 * k); i++) {
    const x = ara(r, 0, w), y = ara(r, 0, h);
    c.fillStyle = rgba(r() < 0.5 ? p.acik : p.koyu, ara(r, 0.03, 0.13));
    const s = ara(r, 0.6, 2.2);
    c.fillRect(x, y, s, s);
  }
  // fırça izleri
  for (let i = 0; i < Math.round(130 * k); i++) {
    const x = ara(r, 0, w), y = ara(r, 0, h), u = ara(r, 20, 90);
    c.strokeStyle = rgba(r() < 0.5 ? p.acik : p.koyu, ara(r, 0.025, 0.07));
    c.lineWidth = ara(r, 1, 4);
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + u * 0.5, y + ara(r, -8, 8), x + u, y + ara(r, -4, 4));
    c.stroke();
  }
  // tepe ışığı ve dip gölgesi: adaya hacim verir
  const tepe = c.createRadialGradient(w * 0.3, h * 0.08, 0, w * 0.3, h * 0.08, Math.max(w, h) * 0.5);
  tepe.addColorStop(0, rgba('#fff4d8', 0.11));
  tepe.addColorStop(1, rgba('#fff4d8', 0));
  c.fillStyle = tepe; c.fillRect(0, 0, w, h);
  const dip = c.createRadialGradient(w * 0.74, h * 0.96, 0, w * 0.74, h * 0.96, Math.max(w, h) * 0.55);
  dip.addColorStop(0, rgba(p.koyu, 0.22));
  dip.addColorStop(1, rgba(p.koyu, 0));
  c.fillStyle = dip; c.fillRect(0, 0, w, h);

  // bölgeye özel toprak süsleri
  if (gorsel === 'orman') ormanZemin(c, w, h, p, r, yakin);
  else if (gorsel === 'vadi') vadiZemin(c, w, h, p, r, yakin);
  else if (gorsel === 'magara') magaraZemin(c, w, h, p, r, yakin);
  else if (gorsel === 'bataklik') bataklikZemin(c, w, h, p, r, yakin);
  else if (gorsel === 'ocak') ocakZemin(c, w, h, p, r, yakin);
  else zirveZemin(c, w, h, p, r, yakin);
}

/* ───────────────────────────── bölge zemin süsleri ───────────────────────────── */

function agacTepe(c: CanvasRenderingContext2D, x: number, y: number, yaricap: number, r: Rng, koyu: string, acik: string): void {
  // top-down ağaç: yumru taç, dış loblar, üst-sol ışığı
  c.save();
  c.fillStyle = 'rgba(0,0,0,0.3)';
  c.beginPath(); c.ellipse(x + yaricap * 0.18, y + yaricap * 0.24, yaricap * 0.98, yaricap * 0.72, 0, 0, 7); c.fill();
  // dış loblar: taç kenarını organik yapar
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + r() * 0.28;
    const rr = yaricap * ara(r, 0.24, 0.4);
    const gx = x + Math.cos(a) * yaricap * 0.66, gy = y + Math.sin(a) * yaricap * 0.54;
    c.fillStyle = koyu;
    c.beginPath(); c.arc(gx, gy, rr, 0, 7); c.fill();
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + r();
    const rr = yaricap * ara(r, 0.45, 0.62);
    const gx = x + Math.cos(a) * yaricap * 0.34, gy = y + Math.sin(a) * yaricap * 0.28;
    const g = c.createRadialGradient(gx - rr * 0.32, gy - rr * 0.36, rr * 0.1, gx, gy, rr);
    g.addColorStop(0, acik);
    g.addColorStop(0.62, koyu);
    g.addColorStop(1, rgba(koyu, 0.05));
    c.fillStyle = g;
    c.beginPath(); c.arc(gx, gy, rr, 0, 7); c.fill();
  }
  c.strokeStyle = rgba(acik, 0.4);
  c.lineWidth = 1.2;
  c.beginPath(); c.arc(x - yaricap * 0.18, y - yaricap * 0.22, yaricap * 0.58, Math.PI * 1.02, Math.PI * 1.78); c.stroke();
  c.fillStyle = rgba('#000000', 0.16);
  c.beginPath(); c.arc(x, y, yaricap * 0.16, 0, 7); c.fill();
  c.restore();
}

function kaya(c: CanvasRenderingContext2D, x: number, y: number, boy: number, r: Rng, p: HaritaPalet): void {
  const n = 7, nk: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = boy * ara(r, 0.55, 1) * (0.7 + 0.3 * Math.cos(a * 2));
    nk.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.62]);
  }
  c.save();
  c.fillStyle = 'rgba(0,0,0,0.3)';
  c.beginPath(); c.ellipse(x + boy * 0.12, y + boy * 0.2, boy * 0.9, boy * 0.42, 0, 0, 7); c.fill();
  kapaliYol(c, nk);
  const g = c.createLinearGradient(x - boy, y - boy, x + boy, y + boy);
  g.addColorStop(0, karis(p.acik, '#ffffff', 0.18));
  g.addColorStop(0.45, p.acik);
  g.addColorStop(1, p.koyu);
  c.fillStyle = g;
  c.fill();
  c.strokeStyle = rgba('#000000', 0.25);
  c.lineWidth = 1.1;
  nk.forEach((n0, i) => {
    if (i % 2) return;
    const n1 = nk[(i + 1) % nk.length];
    c.beginPath(); c.moveTo(x, y); c.lineTo((n0[0] + n1[0]) / 2, (n0[1] + n1[1]) / 2); c.stroke();
  });
  c.restore();
}

/** kanyon masası: katmanlı yan yüzü ve kırık üst düzlemiyle zeminden yükselen yassı kaya kütlesi */
function mesa(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, r: Rng, p: HaritaPalet): void {
  const nk = yumusakElips(c, x, y, rx, ry, r, 0.16);
  const der = Math.max(9, ry * 0.5); // yan yüz yüksekliği
  const yanNk = nk.map(([px, py]) => [px, py + der] as [number, number]);
  c.save();
  // zemine yayılan yumuşak gölge (sağ-alt): kütleyi oturtur, havada yüzdürmez
  const gol = c.createRadialGradient(x + rx * 0.22, y + ry * 0.55 + der * 0.7, 0, x + rx * 0.22, y + ry * 0.55 + der * 0.7, rx * 1.2);
  gol.addColorStop(0, rgba(p.koyu, 0.4));
  gol.addColorStop(0.6, rgba(p.koyu, 0.16));
  gol.addColorStop(1, rgba(p.koyu, 0));
  c.fillStyle = gol;
  c.beginPath(); c.ellipse(x + rx * 0.22, y + ry * 0.62 + der, rx * 1.2, ry * 1.02, 0, 0, 7); c.fill();

  // yan gövde: üstte aydınlık, altta koyu; katman ve erozyon olukları
  kapaliYol(c, yanNk);
  const yan = c.createLinearGradient(0, y - ry * 0.2, 0, y + ry + der);
  yan.addColorStop(0, karis(p.ana, p.koyu, 0.28));
  yan.addColorStop(0.55, karis(p.ana, p.koyu, 0.72));
  yan.addColorStop(1, karis(p.koyu, '#000000', 0.2));
  c.fillStyle = yan; c.fill();
  c.save();
  kapaliYol(c, yanNk); c.clip();
  for (let i = 0; i < 4; i++) {
    const ly = y + ry * 0.2 + ((i + 1) * der) / 4.2;
    c.strokeStyle = rgba(karis(p.acik, p.ana, 0.5), 0.16);
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(x - rx * 0.95, ly);
    for (let k = 1; k <= 6; k++) {
      const lx = x - rx * 0.95 + (k * rx * 1.9) / 6;
      c.lineTo(lx, ly + Math.sin(k * 1.7 + i * 2.1) * 1.7);
    }
    c.stroke();
  }
  for (let i = 0; i < 8; i++) {
    const kx = x + ara(r, -rx * 0.85, rx * 0.85);
    c.strokeStyle = rgba('#000000', ara(r, 0.12, 0.24));
    c.lineWidth = ara(r, 0.9, 2.4);
    c.beginPath(); c.moveTo(kx, y);
    c.quadraticCurveTo(kx + ara(r, -4, 4), y + der * 0.6, kx + ara(r, -7, 7), y + ry + der); c.stroke();
  }
  c.restore();

  // üst yüzey: zemine yakın, üst-soldan ışık alan taş düzlemi
  c.save();
  kapaliYol(c, nk);
  const ust = c.createLinearGradient(x - rx, y - ry, x + rx * 0.7, y + ry);
  ust.addColorStop(0, karis(p.acik, '#ffd9a0', 0.2));
  ust.addColorStop(0.5, karis(p.acik, p.ana, 0.28));
  ust.addColorStop(1, karis(p.ana, p.koyu, 0.18));
  c.fillStyle = ust; c.fill();
  c.save();
  c.clip();
  // kırık üst düzlem: ana çatlaklar, dallar ve taş benekleri
  for (let i = 0; i < 3; i++) {
    let sx = x + ara(r, -rx * 0.55, rx * 0.55), sy = y + ara(r, -ry * 0.5, ry * 0.2);
    c.strokeStyle = rgba(p.koyu, ara(r, 0.28, 0.45));
    c.lineWidth = ara(r, 0.9, 1.6);
    c.beginPath(); c.moveTo(sx, sy);
    for (let k = 0; k < 3; k++) {
      sx += ara(r, -14, 14); sy += ara(r, 4, 12);
      c.lineTo(sx, sy);
      if (r() < 0.55) {
        c.moveTo(sx, sy);
        c.lineTo(sx + ara(r, -12, 12), sy + ara(r, 4, 10));
        c.moveTo(sx, sy);
      }
    }
    c.stroke();
  }
  for (let i = 0; i < 16; i++) {
    c.fillStyle = rgba(r() < 0.5 ? p.koyu : '#ffe0b0', ara(r, 0.1, 0.3));
    c.beginPath(); c.arc(x + ara(r, -rx * 0.85, rx * 0.85), y + ara(r, -ry * 0.8, ry * 0.8), ara(r, 0.6, 2.1), 0, 7); c.fill();
  }
  c.restore();
  // koyu kenar hacim verir; üst-solda ince ışık yayı
  c.strokeStyle = rgba(karis(p.koyu, p.ana, 0.3), 0.85);
  c.lineWidth = 1.8;
  kapaliYol(c, nk); c.stroke();
  c.strokeStyle = rgba('#ffe6b8', 0.42);
  c.lineWidth = 1.1;
  c.beginPath(); c.ellipse(x, y, rx * 0.97, ry * 0.97, 0, Math.PI * 1.02, Math.PI * 1.62); c.stroke();
  c.restore();

  // taban molozu: masa ayaklarında ufalanmış kaya parçaları
  for (let i = 0; i < 8; i++) {
    const a = ara(r, Math.PI * 0.08, Math.PI * 0.92);
    const px = x + Math.cos(a) * rx * ara(r, 0.78, 1.06);
    const py = y + Math.sin(a) * ry * ara(r, 0.55, 0.95) + der;
    kaya(c, px, py, ara(r, 2.4, 5.6), r, p);
  }
  c.restore();
}

function cimDemeti(c: CanvasRenderingContext2D, x: number, y: number, boy: number, r: Rng, p: HaritaPalet): void {
  c.save();
  c.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + ara(r, -0.7, 0.7);
    c.strokeStyle = rgba(sec(r, [p.acik, p.ana, p.vurgu]), ara(r, 0.35, 0.7));
    c.lineWidth = ara(r, 0.8, 1.7);
    c.beginPath();
    c.moveTo(x + ara(r, -3, 3), y);
    c.quadraticCurveTo(x + Math.cos(a) * boy * 0.5, y + Math.sin(a) * boy * 0.7, x + Math.cos(a) * boy, y + Math.sin(a) * boy);
    c.stroke();
  }
  c.restore();
}

function ormanZemin(c: CanvasRenderingContext2D, w: number, h: number, p: HaritaPalet, r: Rng, yakin: (x: number, y: number, rr?: number) => boolean): void {
  const k = Math.max(1, w / 760);
  // orman tabanı: yosun ve toprak yamaları
  for (let i = 0; i < Math.round(14 * k); i++) {
    const x = ara(r, 0, w), y = ara(r, 20, h), rr = ara(r, 30, 100);
    const g = c.createRadialGradient(x, y, 0, x, y, rr);
    g.addColorStop(0, `rgba(70,52,30,${ara(r, 0.1, 0.22)})`);
    g.addColorStop(1, 'rgba(70,52,30,0)');
    c.fillStyle = g;
    c.beginPath(); c.ellipse(x, y, rr, rr * ara(r, 0.45, 0.8), ara(r, 0, 3), 0, 7); c.fill();
  }
  for (let i = 0; i < Math.round(30 * k); i++) {
    const x = ara(r, 10, w - 10), y = ara(r, 40, h - 30);
    if (yakin(x, y, 62)) continue;
    agacTepe(c, x, y, ara(r, 11, 27), r, karis(p.koyu, p.ana, 0.45), karis(p.acik, p.vurgu2, 0.16));
  }
  for (let i = 0; i < Math.round(16 * k); i++) {
    const x = ara(r, 10, w - 10), y = ara(r, 30, h - 20);
    if (yakin(x, y, 46)) continue;
    c.fillStyle = rgba(p.ana, 0.5);
    c.beginPath(); c.arc(x, y, ara(r, 3, 8), 0, 7); c.fill();
  }
  for (let i = 0; i < Math.round(18 * k); i++) {
    const x = ara(r, 10, w - 10), y = ara(r, 30, h - 20);
    if (yakin(x, y, 40)) continue;
    cimDemeti(c, x, y, ara(r, 8, 18), r, p);
  }
  // orman gölcükleri
  for (let i = 0; i < 3; i++) {
    const x = ara(r, w * 0.15, w * 0.85), y = ara(r, h * 0.5, h * 0.85);
    if (yakin(x, y, 92)) continue;
    const nk = yumusakElips(c, x, y, ara(r, 26, 48), ara(r, 14, 26), r);
    kapaliYol(c, nk);
    const g = c.createLinearGradient(x, y - 20, x, y + 24);
    g.addColorStop(0, rgba(p.parlak, 0.82));
    g.addColorStop(0.6, rgba(p.parlak, 0.42));
    g.addColorStop(1, rgba(p.koyu, 0.8));
    c.fillStyle = g; c.fill();
    c.strokeStyle = rgba(p.acik, 0.4); c.lineWidth = 1.4; c.stroke();
    c.strokeStyle = 'rgba(230,255,255,0.5)'; c.lineWidth = 1.2;
    c.beginPath(); c.ellipse(x - 6, y - 4, ara(r, 8, 16), 2.2, -0.2, 0, 7); c.stroke();
  }
  // ateş böcekleri (küçük ışıklar)
  for (let i = 0; i < Math.round(32 * k); i++) {
    const x = ara(r, 0, w), y = ara(r, 30, h - 15);
    const g = c.createRadialGradient(x, y, 0, x, y, ara(r, 3, 8));
    g.addColorStop(0, rgba(p.vurgu2, 0.95));
    g.addColorStop(1, rgba(p.vurgu2, 0));
    c.fillStyle = g; c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill();
  }
  // sonbahar yaprakları ve orman çiçekleri
  for (let i = 0; i < Math.round(70 * k); i++) {
    const x = ara(r, 0, w), y = ara(r, 20, h);
    c.save(); c.translate(x, y); c.rotate(ara(r, 0, 3));
    c.fillStyle = rgba(sec(r, ['#c8a03a', '#d87a30', '#8fbd52', '#b6ef63']), ara(r, 0.2, 0.5));
    c.beginPath(); c.ellipse(0, 0, ara(r, 1.4, 3.2), ara(r, 0.7, 1.5), 0, 0, 7); c.fill();
    c.restore();
  }
  for (let i = 0; i < Math.round(18 * k); i++) {
    const x = ara(r, 12, w - 12), y = ara(r, 26, h - 12);
    if (yakin(x, y, 40)) continue;
    c.fillStyle = 'rgba(240,225,190,0.85)';
    c.fillRect(x - 1.2, y - 1, 2.4, 5);
    const g = c.createRadialGradient(x, y - 3, 0, x, y - 3, 7);
    g.addColorStop(0, 'rgba(255,150,110,0.9)'); g.addColorStop(1, 'rgba(180,40,40,0.7)');
    c.fillStyle = g;
    c.beginPath(); c.ellipse(x, y - 3, 4, 2.6, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,240,220,0.8)';
    c.beginPath(); c.arc(x - 1.2, y - 3.4, 0.6, 0, 7); c.arc(x + 1.3, y - 2.8, 0.5, 0, 7); c.fill();
  }
  for (let i = 0; i < Math.round(34 * k); i++) {
    const x = ara(r, 10, w - 10), y = ara(r, 24, h - 12);
    if (yakin(x, y, 34)) continue;
    const renk = sec(r, ['#d8e07a', '#e0b0d8', '#f0d890', '#9fd8e0']);
    for (let p2 = 0; p2 < 4; p2++) {
      const a = (p2 / 4) * Math.PI * 2;
      c.fillStyle = rgba(renk, 0.75);
      c.beginPath(); c.arc(x + Math.cos(a) * 1.8, y + Math.sin(a) * 1.8, 1.2, 0, 7); c.fill();
    }
    c.fillStyle = 'rgba(255,250,220,0.9)';
    c.beginPath(); c.arc(x, y, 1, 0, 7); c.fill();
  }
  for (let i = 0; i < Math.round(11 * k); i++) {
    const x = ara(r, 16, w - 16), y = ara(r, 34, h - 26);
    if (yakin(x, y, 64)) continue;
    kaya(c, x, y, ara(r, 7, 17), r, { ...p, acik: karis(p.acik, '#5a7a4a', 0.5) });
  }
  // devrilmiş kütük
  for (let i = 0; i < 2; i++) {
    const x = ara(r, w * 0.2, w * 0.8), y = ara(r, h * 0.55, h * 0.8);
    if (yakin(x, y, 70)) continue;
    c.save(); c.translate(x, y); c.rotate(ara(r, -0.5, 0.5));
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(4, 4, 34, 9, 0, 0, 7); c.fill();
    c.fillStyle = karis(p.koyu, '#5a3a20', 0.5); c.beginPath(); c.roundRect(-34, -8, 68, 15, 7); c.fill();
    c.fillStyle = karis(p.acik, '#c89a60', 0.4); c.beginPath(); c.ellipse(-34, 0, 5, 8, 0, 0, 7); c.fill();
    c.strokeStyle = rgba(p.koyu, 0.5); c.lineWidth = 1;
    for (let k = -20; k < 24; k += 9) { c.beginPath(); c.moveTo(k, -7); c.lineTo(k + 3, 6); c.stroke(); }
    c.restore();
  }
}

function vadiZemin(c: CanvasRenderingContext2D, w: number, h: number, p: HaritaPalet, r: Rng, yakin: (x: number, y: number, rr?: number) => boolean): void {
  const k = Math.max(1, w / 760);
  // çatlak toprak
  for (let i = 0; i < Math.round(23 * k); i++) {
    let x = ara(r, 0, w), y = ara(r, 20, h);
    c.strokeStyle = rgba(p.koyu, ara(r, 0.3, 0.55));
    c.lineWidth = ara(r, 0.9, 2.6);
    c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < 5; k++) {
      x += ara(r, -16, 16); y += ara(r, 6, 18);
      c.lineTo(x, y);
      if (r() < 0.4) {
        c.stroke();
        c.beginPath();
        const bx = x, by = y;
        c.moveTo(bx, by);
        c.lineTo(bx + ara(r, -18, 18), by + ara(r, 4, 14));
        c.stroke();
        c.beginPath(); c.moveTo(x, y);
      }
    }
    c.stroke();
  }
  // büyük kanyon masaları: adanın kimliğini taşıyan kaya kütleleri
  for (let i = 0; i < Math.round(7 * k); i++) {
    const ust = r() < 0.5;
    const x = ara(r, 40, w - 40);
    const y = ust ? ara(r, 26, 94) : ara(r, 306, 370);
    if (yakin(x, y, 116)) continue;
    mesa(c, x, y, ara(r, 34, 88), ara(r, 18, 42), r, p);
  }
  // kaya platoları
  for (let i = 0; i < Math.round(9 * k); i++) {
    const x = ara(r, 16, w - 16), y = ara(r, 40, h - 30);
    if (yakin(x, y, 66)) continue;
    kaya(c, x, y, ara(r, 10, 26), r, p);
  }
  // kuru çalılar
  for (let i = 0; i < Math.round(23 * k); i++) {
    const x = ara(r, 8, w - 8), y = ara(r, 30, h - 16);
    if (yakin(x, y, 40)) continue;
    c.save();
    c.strokeStyle = rgba(karis(p.koyu, '#8a5a2a', 0.4), 0.55);
    c.lineWidth = 1;
    for (let k = 0; k < 5; k++) {
      c.beginPath(); c.moveTo(x, y);
      c.quadraticCurveTo(x + ara(r, -8, 8), y - 8, x + ara(r, -15, 15), y - ara(r, 6, 18)); c.stroke();
    }
    c.restore();
  }
  // buhar bacaları
  for (let i = 0; i < Math.round(5 * k); i++) {
    const x = ara(r, w * 0.12, w * 0.88), y = ara(r, h * 0.46, h * 0.8);
    if (yakin(x, y, 78)) continue;
    c.fillStyle = rgba(p.koyu, 0.5);
    c.beginPath(); c.ellipse(x, y, ara(r, 12, 22), ara(r, 6, 10), 0, 0, 7); c.fill();
    c.strokeStyle = rgba(p.acik, 0.55); c.lineWidth = 2;
    c.beginPath(); c.ellipse(x, y, ara(r, 10, 18), ara(r, 5, 8), 0, 0, 7); c.stroke();
    const g = c.createRadialGradient(x, y - 18, 0, x, y - 18, 34);
    g.addColorStop(0, 'rgba(255,245,225,0.5)');
    g.addColorStop(1, 'rgba(255,245,225,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y - 18, 34, 0, 7); c.fill();
  }
  // kükürt gölü
  for (let i = 0; i < Math.max(2, Math.round(2 * k)); i++) {
    const x = ara(r, w * 0.2, w * 0.8), y = ara(r, h * 0.55, h * 0.85);
    if (yakin(x, y, 90)) continue;
    const nk = yumusakElips(c, x, y, ara(r, 26, 44), ara(r, 12, 20), r);
    kapaliYol(c, nk);
    const g = c.createRadialGradient(x, y, 2, x, y, 44);
    g.addColorStop(0, rgba(p.parlak, 0.9));
    g.addColorStop(0.7, rgba(karis(p.parlak, p.ana, 0.5), 0.7));
    g.addColorStop(1, rgba(p.ana, 0.2));
    c.fillStyle = g; c.fill();
    c.strokeStyle = rgba(p.vurgu2, 0.5); c.lineWidth = 1.4; c.stroke();
  }
  // kum dalgaları
  for (let i = 0; i < Math.round(27 * k); i++) {
    const x = ara(r, 0, w), y = ara(r, 20, h - 10), u = ara(r, 20, 70);
    c.strokeStyle = rgba(p.acik, ara(r, 0.05, 0.13));
    c.lineWidth = ara(r, 1, 2.2);
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + u * 0.5, y - 5, x + u, y); c.stroke();
  }
}

function magaraZemin(c: CanvasRenderingContext2D, w: number, h: number, p: HaritaPalet, r: Rng, yakin: (x: number, y: number, rr?: number) => boolean): void {
  const k = Math.max(1, w / 760);
  // yarık ve çatlaklar
  for (let i = 0; i < Math.round(18 * k); i++) {
    let x = ara(r, 0, w), y = ara(r, 20, h);
    c.strokeStyle = 'rgba(0,0,0,0.5)';
    c.lineWidth = ara(r, 1, 3.4);
    c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < 6; k++) { x += ara(r, -18, 18); y += ara(r, 5, 20); c.lineTo(x, y); }
    c.stroke();
    c.strokeStyle = rgba(p.vurgu, 0.16); c.lineWidth = 0.9; c.stroke();
  }
  // kristal kümeleri
  for (let i = 0; i < Math.round(20 * k); i++) {
    const x = ara(r, 10, w - 10), y = ara(r, 30, h - 20);
    if (yakin(x, y, 48)) continue;
    kristal(c, x, y, ara(r, 6, 15), r, p);
  }
  // taş daire / yıkık sütunlar
  for (let i = 0; i < Math.round(4 * k); i++) {
    const x = ara(r, w * 0.15, w * 0.85), y = ara(r, h * 0.55, h * 0.82);
    if (yakin(x, y, 80)) continue;
    c.save();
    c.strokeStyle = rgba(p.acik, 0.22); c.lineWidth = 3;
    c.beginPath(); c.ellipse(x, y, 30, 18, 0, 0, 7); c.stroke();
    c.strokeStyle = rgba(p.koyu, 0.45); c.lineWidth = 8;
    c.beginPath(); c.ellipse(x, y + 2, 30, 18, 0, Math.PI * 0.1, Math.PI * 0.9); c.stroke();
    c.restore();
  }
  // ışıyan sporlar
  for (let i = 0; i < Math.round(36 * k); i++) {
    const x = ara(r, 0, w), y = ara(r, 30, h - 15);
    const g = c.createRadialGradient(x, y, 0, x, y, ara(r, 2.5, 6));
    g.addColorStop(0, rgba(r() < 0.7 ? p.vurgu : p.vurgu2, 0.9));
    g.addColorStop(1, rgba(p.vurgu, 0));
    c.fillStyle = g; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill();
  }
  // yer altı suyu birikintileri
  for (let i = 0; i < Math.max(2, Math.round(3 * k)); i++) {
    const x = ara(r, w * 0.15, w * 0.85), y = ara(r, h * 0.6, h * 0.88);
    if (yakin(x, y, 70)) continue;
    const nk = yumusakElips(c, x, y, ara(r, 20, 40), ara(r, 10, 18), r);
    kapaliYol(c, nk);
    const g = c.createLinearGradient(x, y - 12, x, y + 16);
    g.addColorStop(0, rgba(p.vurgu, 0.5));
    g.addColorStop(1, rgba(p.koyu, 0.9));
    c.fillStyle = g; c.fill();
    c.strokeStyle = rgba(p.vurgu, 0.4); c.lineWidth = 1.2; c.stroke();
  }
}

function kristal(c: CanvasRenderingContext2D, x: number, y: number, boy: number, r: Rng, p: HaritaPalet): void {
  const n = 3 + Math.floor(r() * 3);
  c.save();
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + ara(r, -0.9, 0.9);
    const h = boy * ara(r, 0.7, 1.6), gen = boy * ara(r, 0.22, 0.42);
    const ux = x + Math.cos(a) * h * 0.55, uy = y + Math.sin(a) * h * 0.55;
    const g = c.createLinearGradient(x, y, ux, uy);
    g.addColorStop(0, rgba(p.vurgu2, 0.95));
    g.addColorStop(0.5, rgba(p.vurgu, 0.9));
    g.addColorStop(1, rgba(p.parlak, 0.55));
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x - gen, y);
    c.lineTo(ux, uy);
    c.lineTo(x + gen, y);
    c.lineTo(x + gen * 0.35, y + gen * 0.4);
    c.lineTo(x - gen * 0.35, y + gen * 0.4);
    c.closePath();
    c.fill();
    c.strokeStyle = rgba('#ffffff', 0.35); c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(x, y); c.lineTo(ux, uy); c.stroke();
  }
  const g = c.createRadialGradient(x, y - boy, 0, x, y - boy, boy * 2);
  g.addColorStop(0, rgba(p.vurgu, 0.3));
  g.addColorStop(1, rgba(p.vurgu, 0));
  c.fillStyle = g; c.beginPath(); c.arc(x, y - boy, boy * 2, 0, 7); c.fill();
  c.restore();
}

function bataklikZemin(c: CanvasRenderingContext2D, w: number, h: number, p: HaritaPalet, r: Rng, yakin: (x: number, y: number, rr?: number) => boolean): void {
  const k = Math.max(1, w / 760);
  // büyük su birikintileri
  for (let i = 0; i < Math.round(4 * k); i++) {
    const x = ara(r, w * 0.12, w * 0.88), y = ara(r, h * 0.42, h * 0.85);
    if (yakin(x, y, 96)) continue;
    const nk = yumusakElips(c, x, y, ara(r, 40, 84), ara(r, 22, 44), r, 0.26);
    kapaliYol(c, nk);
    const g = c.createRadialGradient(x - 8, y - 8, 2, x, y, 84);
    g.addColorStop(0, rgba(karis(p.parlak, '#b8e0a0', 0.4), 0.9));
    g.addColorStop(0.55, rgba(p.parlak, 0.62));
    g.addColorStop(1, rgba(p.koyu, 0.85));
    c.fillStyle = g; c.fill();
    c.strokeStyle = rgba(p.vurgu, 0.35); c.lineWidth = 1.5; c.stroke();
    // nilüfer yaprakları
    for (let k = 0; k < 5; k++) {
      const lx = x + ara(r, -44, 44), ly = y + ara(r, -22, 22);
      c.fillStyle = rgba(karis(p.vurgu, p.ana, 0.4), ara(r, 0.5, 0.8));
      c.beginPath(); c.arc(lx, ly, ara(r, 3, 7), 0.35, Math.PI * 2 + 0.1); c.lineTo(lx, ly); c.fill();
    }
    c.strokeStyle = 'rgba(240,255,235,0.35)'; c.lineWidth = 1.1;
    c.beginPath(); c.ellipse(x - 10, y - 6, ara(r, 24, 46), 3, -0.15, 0, 7); c.stroke();
  }
  // saz kümeleri
  for (let i = 0; i < Math.round(30 * k); i++) {
    const x = ara(r, 6, w - 6), y = ara(r, 30, h - 14);
    if (yakin(x, y, 40)) continue;
    saz(c, x, y, ara(r, 10, 24), r, p);
  }
  // yosun yamaları
  for (let i = 0; i < Math.round(23 * k); i++) {
    const x = ara(r, 0, w), y = ara(r, 20, h);
    if (yakin(x, y, 36)) continue;
    c.fillStyle = rgba(p.vurgu, ara(r, 0.04, 0.12));
    c.beginPath(); c.ellipse(x, y, ara(r, 10, 30), ara(r, 5, 14), ara(r, 0, 3), 0, 7); c.fill();
  }
  // bataklık sisi (pişmiş yumuşak bulutlar)
  for (let i = 0; i < Math.round(12 * k); i++) {
    const x = ara(r, 0, w), y = ara(r, h * 0.35, h * 0.95), rr = ara(r, 40, 100);
    const g = c.createRadialGradient(x, y, 0, x, y, rr);
    g.addColorStop(0, 'rgba(214,238,210,0.16)');
    g.addColorStop(1, 'rgba(214,238,210,0)');
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y, rr, rr * 0.45, 0, 0, 7); c.fill();
  }
  // devrilmiş ağaç gövdeleri
  for (let i = 0; i < Math.max(2, Math.round(3 * k)); i++) {
    const x = ara(r, w * 0.2, w * 0.8), y = ara(r, h * 0.5, h * 0.85);
    if (yakin(x, y, 66)) continue;
    c.save(); c.translate(x, y); c.rotate(ara(r, -0.6, 0.6));
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(3, 4, 30, 8, 0, 0, 7); c.fill();
    c.strokeStyle = rgba(karis(p.koyu, '#4a3a24', 0.5), 0.9); c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-28, 0); c.quadraticCurveTo(0, -8, 30, 4); c.stroke();
    c.restore();
  }
}

function saz(c: CanvasRenderingContext2D, x: number, y: number, boy: number, r: Rng, p: HaritaPalet): void {
  c.save();
  c.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const egim = ara(r, -10, 10);
    c.strokeStyle = rgba(karis(p.acik, p.vurgu2, r() * 0.5), ara(r, 0.4, 0.7));
    c.lineWidth = ara(r, 0.8, 1.5);
    c.beginPath(); c.moveTo(x + ara(r, -3, 3), y);
    c.quadraticCurveTo(x + egim * 0.4, y - boy * 0.6, x + egim, y - boy * ara(r, 0.8, 1.2));
    c.stroke();
    if (r() < 0.45) {
      c.fillStyle = rgba(karis(p.vurgu2, '#7a5a2a', 0.55), 0.85);
      c.beginPath(); c.ellipse(x + egim, y - boy, 1.4, 4.2, 0, 0, 7); c.fill();
    }
  }
  c.restore();
}

function ocakZemin(c: CanvasRenderingContext2D, w: number, h: number, p: HaritaPalet, r: Rng, yakin: (x: number, y: number, rr?: number) => boolean): void {
  const k = Math.max(1, w / 760);
  // lav damarları: karanlık toprakta parlayan çatlaklar
  for (let i = 0; i < Math.round(15 * k); i++) {
    let x = ara(r, 0, w), y = ara(r, 20, h);
    const nokta: [number, number][] = [[x, y]];
    for (let k = 0; k < 7; k++) { x += ara(r, -22, 22); y += ara(r, 5, 18); nokta.push([x, y]); }
    c.save();
    c.strokeStyle = rgba(p.parlak, 0.65); c.lineWidth = ara(r, 1, 2.4);
    c.shadowColor = p.parlak; c.shadowBlur = 10;
    c.beginPath(); c.moveTo(nokta[0][0], nokta[0][1]);
    for (let k = 1; k < nokta.length; k++) c.lineTo(nokta[k][0], nokta[k][1]);
    c.stroke();
    c.strokeStyle = rgba(p.vurgu2, 0.9); c.lineWidth = 0.8; c.stroke();
    c.restore();
  }
  // maden rayları
  for (let i = 0; i < Math.round(2 * k); i++) {
    const y = ara(r, h * 0.58, h * 0.82), x0 = ara(r, 10, w * 0.2), x1 = x0 + ara(r, w * 0.4, w * 0.7);
    if (yakin((x0 + x1) / 2, y, 90)) continue;
    c.save();
    c.strokeStyle = rgba('#2c1a12', 0.9); c.lineWidth = 3;
    c.beginPath(); c.moveTo(x0, y - 4); c.lineTo(x1, y - 4); c.stroke();
    c.beginPath(); c.moveTo(x0, y + 4); c.lineTo(x1, y + 4); c.stroke();
    c.strokeStyle = rgba(p.acik, 0.25); c.lineWidth = 1;
    for (let xx = x0; xx < x1; xx += 12) { c.beginPath(); c.moveTo(xx, y - 7); c.lineTo(xx, y + 7); c.stroke(); }
    c.restore();
  }
  // kömür yığınları ve cevher
  for (let i = 0; i < Math.round(18 * k); i++) {
    const x = ara(r, 10, w - 10), y = ara(r, 30, h - 20);
    if (yakin(x, y, 44)) continue;
    kaya(c, x, y, ara(r, 5, 13), r, { ...p, acik: karis(p.koyu, p.acik, 0.55) });
    if (r() < 0.35) {
      c.fillStyle = rgba(p.parlak, 0.6);
      c.beginPath(); c.arc(x + ara(r, -4, 4), y + ara(r, -4, 4), 1.6, 0, 7); c.fill();
    }
  }
  // bacalar (top-down halkalar + duman gölgesi)
  for (let i = 0; i < Math.round(4 * k); i++) {
    const x = ara(r, w * 0.15, w * 0.85), y = ara(r, h * 0.45, h * 0.8);
    if (yakin(x, y, 80)) continue;
    c.fillStyle = 'rgba(0,0,0,0.45)';
    c.beginPath(); c.ellipse(x, y, ara(r, 10, 18), ara(r, 6, 10), 0, 0, 7); c.fill();
    c.strokeStyle = rgba(karis(p.acik, '#000', 0.4), 0.7); c.lineWidth = 3;
    c.beginPath(); c.ellipse(x, y, ara(r, 9, 15), ara(r, 5, 9), 0, 0, 7); c.stroke();
    const g = c.createRadialGradient(x, y - 12, 0, x, y - 12, 30);
    g.addColorStop(0, 'rgba(120,105,95,0.3)'); g.addColorStop(1, 'rgba(120,105,95,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y - 12, 30, 0, 7); c.fill();
  }
}

function zirveZemin(c: CanvasRenderingContext2D, w: number, h: number, p: HaritaPalet, r: Rng, yakin: (x: number, y: number, rr?: number) => boolean): void {
  const k = Math.max(1, w / 760);
  // kar yamaları
  for (let i = 0; i < Math.round(27 * k); i++) {
    const x = ara(r, 0, w), y = ara(r, 20, h);
    if (yakin(x, y, 40)) continue;
    const rr = ara(r, 16, 58);
    const g = c.createRadialGradient(x, y, 0, x, y, rr);
    g.addColorStop(0, rgba('#f2f8ff', 0.55));
    g.addColorStop(0.65, rgba('#cfe0f0', 0.3));
    g.addColorStop(1, rgba('#cfe0f0', 0));
    c.fillStyle = g;
    c.beginPath(); c.ellipse(x, y, rr, rr * ara(r, 0.4, 0.8), ara(r, 0, 3), 0, 7); c.fill();
  }
  // buz çatlakları
  for (let i = 0; i < Math.round(16 * k); i++) {
    let x = ara(r, 0, w), y = ara(r, 20, h);
    c.strokeStyle = rgba('#bfe9ff', ara(r, 0.12, 0.3)); c.lineWidth = ara(r, 0.8, 2);
    c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += ara(r, -20, 20); y += ara(r, 4, 16); c.lineTo(x, y); }
    c.stroke();
  }
  // kaya sırtları
  for (let i = 0; i < Math.round(11 * k); i++) {
    const x = ara(r, 10, w - 10), y = ara(r, 40, h - 20);
    if (yakin(x, y, 58)) continue;
    kaya(c, x, y, ara(r, 8, 22), r, p);
  }
  // cılız çamlar
  for (let i = 0; i < Math.round(20 * k); i++) {
    const x = ara(r, 8, w - 8), y = ara(r, 30, h - 20);
    if (yakin(x, y, 42)) continue;
    agacTepe(c, x, y, ara(r, 5, 11), r, karis(p.koyu, '#27494a', 0.4), karis('#dfefff', p.vurgu2, 0.25));
  }
  // buzul gölü
  const bx = w * 0.74, by = h * 0.62;
  if (!yakin(bx, by, 110)) {
    const nk = yumusakElips(c, bx, by, 44, 22, r, 0.22);
    kapaliYol(c, nk);
    const g = c.createLinearGradient(bx, by - 20, bx, by + 22);
    g.addColorStop(0, 'rgba(225,248,255,0.9)');
    g.addColorStop(0.7, 'rgba(120,190,225,0.7)');
    g.addColorStop(1, 'rgba(40,80,120,0.9)');
    c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 1.5; c.stroke();
  }
  // kutup ışığı dokunuşu
  for (let i = 0; i < 10; i++) {
    const x = ara(r, 0, w), y = ara(r, 20, h * 0.5);
    const g = c.createRadialGradient(x, y, 0, x, y, ara(r, 40, 110));
    g.addColorStop(0, rgba(p.vurgu, ara(r, 0.04, 0.1)));
    g.addColorStop(1, rgba(p.vurgu, 0));
    c.fillStyle = g; c.beginPath(); c.arc(x, y, 110, 0, 7); c.fill();
  }
}

/* ───────────────────────────── bölge yer işareti (billboard) ───────────────────────────── */

/** Her bölgenin adına uygun, ada üzerinde yükselen büyük yer işareti. Tabanı (w/2, h) hizasındadır. */
export function yerIsaretiTuvasi(gorsel: BolgeGorsel, olcek: number): HTMLCanvasElement {
  const W = 320, H = 300;
  const p = BOLGE_PALET[gorsel];
  return tuval(W, H, olcek, (c) => {
    const r = tohum(gorsel.length * 97 + 13);
    c.save();
    c.translate(W / 2, H);
    // taban gölgesi
    c.fillStyle = 'rgba(0,0,0,0.32)';
    c.beginPath(); c.ellipse(0, 4, 78, 19, 0, 0, 7); c.fill();

    if (gorsel === 'orman') {
      // dev ağaç: kökler, gövde, yosunlu taç, oyuk ışığı
      c.fillStyle = '#2a1a10';
      for (let i = 0; i < 5; i++) {
        const a = Math.PI + (i / 4) * Math.PI;
        c.beginPath(); c.moveTo(-12 + i * 6, -20);
        c.quadraticCurveTo(Math.cos(a) * 42, -8, Math.cos(a) * 72, 2);
        c.quadraticCurveTo(Math.cos(a) * 40, 2, -6 + i * 6, -14); c.fill();
      }
      const govde = c.createLinearGradient(-30, 0, 40, 0);
      govde.addColorStop(0, '#2a1a10'); govde.addColorStop(0.45, '#5a3a20'); govde.addColorStop(1, '#241209');
      c.fillStyle = govde;
      c.beginPath();
      c.moveTo(-18, -4); c.quadraticCurveTo(-28, -80, -18, -150);
      c.lineTo(20, -150); c.quadraticCurveTo(30, -78, 18, -4); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 2;
      for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-12 + i * 6, -18); c.quadraticCurveTo(-14 + i * 6, -80, -8 + i * 5, -140); c.stroke(); }
      // taç
      const tac = [[-12, -158, 56], [42, -164, 46], [-52, -160, 44], [16, -198, 42], [-28, -198, 38], [0, -226, 34]];
      for (const [x, y, rr] of tac) {
        const g = c.createRadialGradient(x - rr * 0.3, y - rr * 0.4, rr * 0.1, x, y, rr);
        g.addColorStop(0, '#a8d860'); g.addColorStop(0.55, '#4f8a34'); g.addColorStop(1, '#1d3c1c');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill();
      }
      for (let i = 0; i < 13; i++) {
        const a = r() * Math.PI * 2, rr = 34 + r() * 44;
        c.fillStyle = 'rgba(160,220,90,0.45)';
        c.beginPath(); c.arc(Math.cos(a) * rr, -178 + Math.sin(a) * rr * 0.5, 6 + r() * 10, 0, 7); c.fill();
      }
      // oyuk: sıcak ışık
      c.fillStyle = '#1a0d06';
      c.beginPath(); c.moveTo(-14, -46); c.quadraticCurveTo(-18, -86, 0, -96); c.quadraticCurveTo(18, -86, 14, -46); c.closePath(); c.fill();
      const ic = c.createRadialGradient(0, -66, 0, 0, -66, 24);
      ic.addColorStop(0, 'rgba(255,210,120,0.95)'); ic.addColorStop(0.5, 'rgba(255,140,50,0.5)'); ic.addColorStop(1, 'rgba(255,120,30,0)');
      c.fillStyle = ic; c.beginPath(); c.arc(0, -66, 24, 0, 7); c.fill();
      // sarkan sarmaşık
      c.strokeStyle = 'rgba(90,150,60,0.75)'; c.lineWidth = 1.6;
      for (let i = 0; i < 7; i++) { const x = -60 + i * 20; c.beginPath(); c.moveTo(x, -196 + r() * 20); c.quadraticCurveTo(x + 8, -160, x + (r() - 0.5) * 14, -128 - r() * 30); c.stroke(); }
      for (let i = 0; i < 20; i++) {
        const x = -70 + r() * 140, y = -215 + r() * 110;
        c.fillStyle = `rgba(255,225,120,${0.3 + r() * 0.6})`;
        c.beginPath(); c.arc(x, y, 0.8 + r() * 1.4, 0, 7); c.fill();
      }
    } else if (gorsel === 'vadi') {
      // kızıl kaya kemeri
      const g1 = c.createLinearGradient(-70, 0, 70, 0);
      g1.addColorStop(0, '#5a2616'); g1.addColorStop(0.4, '#b4663a'); g1.addColorStop(0.72, '#d9945a'); g1.addColorStop(1, '#51200f');
      c.fillStyle = g1;
      c.beginPath(); c.moveTo(-78, 0); c.lineTo(-64, -150); c.quadraticCurveTo(-56, -196, -18, -198); c.lineTo(-26, -120); c.quadraticCurveTo(-34, -80, -24, 0); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(78, 0); c.lineTo(62, -146); c.quadraticCurveTo(54, -194, 16, -198); c.lineTo(24, -118); c.quadraticCurveTo(34, -78, 26, 0); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(-20, -198); c.quadraticCurveTo(0, -236, 18, -198); c.lineTo(14, -176); c.quadraticCurveTo(0, -204, -16, -176); c.closePath(); c.fill();
      // taş katmanları
      c.strokeStyle = 'rgba(60,20,10,0.35)'; c.lineWidth = 2;
      for (let y = -180; y < -10; y += 22) { c.beginPath(); c.moveTo(-70, y); c.lineTo(-24, y + 6); c.stroke(); c.beginPath(); c.moveTo(24, y + 6); c.lineTo(70, y); c.stroke(); }
      // buhar bacaları
      for (let i = 0; i < 3; i++) {
        const x = -40 + i * 40;
        c.strokeStyle = 'rgba(255,235,210,0.45)'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x - 12, -40, x + 14, -70, x - 4, -110); c.stroke();
        c.strokeStyle = 'rgba(255,235,210,0.2)'; c.lineWidth = 7; c.stroke();
      }
      c.fillStyle = 'rgba(0,0,0,0.25)';
      c.beginPath(); c.ellipse(0, 0, 84, 14, 0, 0, 7); c.fill();
    } else if (gorsel === 'magara') {
      // kristal mağara ağzı
      c.fillStyle = '#141a2e';
      c.beginPath(); c.moveTo(-92, 0); c.quadraticCurveTo(-74, -122, 0, -142); c.quadraticCurveTo(74, -122, 92, 0); c.closePath(); c.fill();
      const g = c.createRadialGradient(0, -58, 4, 0, -58, 62);
      g.addColorStop(0, 'rgba(116,228,255,0.9)'); g.addColorStop(0.5, 'rgba(80,140,220,0.35)'); g.addColorStop(1, 'rgba(10,16,30,0)');
      c.fillStyle = g;
      c.beginPath(); c.moveTo(-40, 0); c.quadraticCurveTo(-34, -92, 0, -102); c.quadraticCurveTo(34, -92, 40, 0); c.closePath(); c.fill();
      c.fillStyle = '#05070d';
      c.beginPath(); c.moveTo(-30, 0); c.quadraticCurveTo(-24, -76, 0, -86); c.quadraticCurveTo(24, -76, 30, 0); c.closePath(); c.fill();
      for (let i = 0; i < 11; i++) {
        const a = Math.PI + (i / 10) * Math.PI;
        const x = Math.cos(a) * 82, y = -18 + Math.sin(a) * 86;
        kristal(c, x, y, 10 + r() * 12, r, { ...p, vurgu2: i % 2 ? '#b388ff' : '#74e4ff' });
      }
      for (let i = 0; i < 16; i++) {
        const x = -70 + r() * 140, y = -120 + r() * 110;
        c.fillStyle = `rgba(140,230,255,${0.25 + r() * 0.5})`;
        c.beginPath(); c.arc(x, y, 0.7 + r() * 1.4, 0, 7); c.fill();
      }
    } else if (gorsel === 'bataklik') {
      // eğri söğüt ve fener
      c.strokeStyle = '#2a2016'; c.lineWidth = 15; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-6, 0); c.quadraticCurveTo(-24, -80, 12, -150); c.stroke();
      c.lineWidth = 6;
      for (let i = 0; i < 6; i++) {
        const x = 10 + (r() - 0.5) * 16, y = -120 - i * 6;
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 34 + i * 3, y - 26, x + 56 + i * 4, y - 16 - r() * 30); c.stroke();
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - 30 - i * 3, y - 30, x - 52 - i * 4, y - 12 - r() * 30); c.stroke();
      }
      // sarkan yosun
      c.strokeStyle = 'rgba(120,160,90,0.55)'; c.lineWidth = 1.3;
      for (let i = 0; i < 16; i++) { const x = -46 + r() * 108; c.beginPath(); c.moveTo(x, -150 + r() * 30); c.quadraticCurveTo(x + 4, -110, x + (r() - 0.5) * 10, -72 - r() * 30); c.stroke(); }
      // fener
      const fx = -44, fy = -92;
      c.strokeStyle = '#241a12'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(-8, -146); c.quadraticCurveTo(-34, -138, fx, fy); c.stroke();
      const fg = c.createRadialGradient(fx, fy, 0, fx, fy, 62);
      fg.addColorStop(0, 'rgba(255,225,140,0.85)'); fg.addColorStop(0.35, 'rgba(255,190,80,0.35)'); fg.addColorStop(1, 'rgba(255,180,60,0)');
      c.fillStyle = fg; c.beginPath(); c.arc(fx, fy, 62, 0, 7); c.fill();
      c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(fx, fy, 4.5, 0, 7); c.fill();
      // taban suyu
      const sg = c.createLinearGradient(0, -10, 0, 10);
      sg.addColorStop(0, 'rgba(120,180,140,0.5)'); sg.addColorStop(1, 'rgba(20,50,34,0.8)');
      c.fillStyle = sg; c.beginPath(); c.ellipse(0, 0, 92, 15, 0, 0, 7); c.fill();
      c.strokeStyle = 'rgba(200,235,190,0.4)'; c.lineWidth = 1.5;
      c.beginPath(); c.ellipse(0, 0, 92, 15, 0, 0, 7); c.stroke();
    } else if (gorsel === 'ocak') {
      // taş ocak kulesi, bacası ve örs
      const g = c.createLinearGradient(-56, 0, 56, 0);
      g.addColorStop(0, '#241510'); g.addColorStop(0.45, '#6a4630'); g.addColorStop(0.7, '#8a5a38'); g.addColorStop(1, '#1d100a');
      c.fillStyle = g;
      c.beginPath(); c.moveTo(-58, 0); c.lineTo(-46, -110); c.lineTo(-28, -124); c.lineTo(-28, -176); c.lineTo(28, -176); c.lineTo(28, -124); c.lineTo(46, -110); c.lineTo(58, 0); c.closePath(); c.fill();
      // bacadan duman
      for (let i = 0; i < 5; i++) {
        const y = -190 - i * 22, rr = 12 + i * 8;
        const dg = c.createRadialGradient(6 + i * 5, y, 0, 6 + i * 5, y, rr);
        dg.addColorStop(0, `rgba(120,108,100,${0.3 - i * 0.045})`); dg.addColorStop(1, 'rgba(120,108,100,0)');
        c.fillStyle = dg; c.beginPath(); c.arc(6 + i * 5, y, rr, 0, 7); c.fill();
      }
      // ocak ağzı / lav
      const lg = c.createRadialGradient(0, -30, 2, 0, -30, 34);
      lg.addColorStop(0, '#fff2b0'); lg.addColorStop(0.3, '#ff9a30'); lg.addColorStop(0.75, '#d43a0a'); lg.addColorStop(1, 'rgba(90,20,0,0)');
      c.fillStyle = lg;
      c.beginPath(); c.moveTo(-26, 0); c.quadraticCurveTo(-22, -56, 0, -64); c.quadraticCurveTo(22, -56, 26, 0); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,190,90,0.5)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(-26, 0); c.quadraticCurveTo(-22, -56, 0, -64); c.quadraticCurveTo(22, -56, 26, 0); c.stroke();
      // örs ve çekiç
      c.fillStyle = '#1a1412';
      c.beginPath(); c.roundRect(-74, -20, 26, 10, 3); c.fill();
      c.fillRect(-68, -10, 6, 10); c.fillRect(-60, -10, 6, 10);
      c.save(); c.translate(-84, -34); c.rotate(-0.5);
      c.fillStyle = '#3a2a20'; c.fillRect(0, -2, 26, 5); c.fillRect(20, -10, 11, 14); c.restore();
      // kıvılcımlar
      for (let i = 0; i < 16; i++) {
        c.fillStyle = `rgba(255,${160 + Math.floor(r() * 80)},70,${0.3 + r() * 0.6})`;
        c.beginPath(); c.arc(-40 + r() * 90, -30 - r() * 80, 0.7 + r() * 1.5, 0, 7); c.fill();
      }
    } else {
      // zirve: karlı dağ ve profesörün kulesi
      c.fillStyle = '#3a3650';
      c.beginPath(); c.moveTo(-100, 0); c.lineTo(-42, -150); c.lineTo(-8, -102); c.lineTo(20, -178); c.lineTo(70, -96); c.lineTo(100, 0); c.closePath(); c.fill();
      const kar = c.createLinearGradient(0, -178, 0, -70);
      kar.addColorStop(0, '#f4fbff'); kar.addColorStop(1, 'rgba(210,230,250,0)');
      c.fillStyle = kar;
      c.beginPath(); c.moveTo(-42, -150); c.lineTo(-8, -102); c.lineTo(4, -120); c.lineTo(20, -178); c.lineTo(34, -140); c.lineTo(20, -120); c.lineTo(-6, -92); c.lineTo(-30, -122); c.closePath(); c.fill();
      // kule
      c.fillStyle = '#4a4260';
      c.beginPath(); c.roundRect(38, -150, 34, 92, 3); c.fill();
      c.fillStyle = '#2c2640';
      c.beginPath(); c.moveTo(32, -150); c.lineTo(55, -186); c.lineTo(78, -150); c.closePath(); c.fill();
      c.fillStyle = '#ffd980';
      c.beginPath(); c.roundRect(50, -130, 10, 13, 2); c.fill();
      const kg = c.createRadialGradient(55, -124, 0, 55, -124, 34);
      kg.addColorStop(0, 'rgba(255,220,140,0.5)'); kg.addColorStop(1, 'rgba(255,220,140,0)');
      c.fillStyle = kg; c.beginPath(); c.arc(55, -124, 34, 0, 7); c.fill();
      // bayrak
      c.strokeStyle = '#8a8090'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(55, -186); c.lineTo(55, -220); c.stroke();
      c.fillStyle = '#e0a0d0';
      c.beginPath(); c.moveTo(55, -218); c.quadraticCurveTo(76, -212, 88, -220); c.lineTo(86, -204); c.quadraticCurveTo(74, -198, 55, -204); c.closePath(); c.fill();
      // aurora
      for (let i = 0; i < 3; i++) {
        c.strokeStyle = `rgba(240,168,255,${0.18 - i * 0.04})`; c.lineWidth = 10 + i * 8;
        c.beginPath(); c.moveTo(-110, -190 + i * 14); c.bezierCurveTo(-30, -250 + i * 20, 40, -200 + i * 10, 110, -240 + i * 18); c.stroke();
      }
      for (let i = 0; i < 20; i++) {
        c.fillStyle = `rgba(220,245,255,${0.3 + r() * 0.5})`;
        c.beginPath(); c.arc(-90 + r() * 190, -220 + r() * 160, 0.6 + r() * 1.4, 0, 7); c.fill();
      }
    }
    c.restore();
  });
}

/* ───────────────────────────── paralaks silüetleri ───────────────────────────── */

/** geniş, yatayda tekrar eden uzak dağ sırası */
export function uzakDagTuvasi(w: number, h: number, olcek: number, tohumD: number, koyu: string, acik: string, kar: boolean): HTMLCanvasElement {
  return tuval(w, h, olcek, (c) => {
    const r = tohum(tohumD);
    const periyot = Math.PI * 2;
    const yukseklik = (x: number): number => {
      const t = (x / w) * periyot;
      return h * (0.52 + 0.16 * Math.sin(t * 2 + 1.1) + 0.1 * Math.sin(t * 5 + 0.4) + 0.05 * Math.sin(t * 9 + 2.2));
    };
    const ciz = (kaydir: number, olcekY: number, renk: string): void => {
      c.fillStyle = renk;
      c.beginPath();
      c.moveTo(kaydir, h);
      for (let x = 0; x <= w; x += 6) c.lineTo(kaydir + x, h - (h - yukseklik(x)) * olcekY);
      c.lineTo(kaydir + w, h);
      c.closePath();
      c.fill();
    };
    ciz(-w, 1, koyu);
    ciz(0, 1, koyu);
    ciz(w, 1, koyu);
    // arka sıra daha açık
    c.globalAlpha = 0.55;
    ciz(-w, 0.78, acik);
    ciz(0, 0.78, acik);
    ciz(w, 0.78, acik);
    c.globalAlpha = 1;
    // zirvelerde kar / ışık
    for (let i = 0; i < 30; i++) {
      const x = (i / 30) * w + r() * 14;
      const y = h - (h - yukseklik(x)) * 0.84;
      const rh = h * ara(r, 0.04, 0.12);
      c.fillStyle = kar ? 'rgba(245,250,255,0.6)' : rgba(acik, 0.3);
      c.beginPath(); c.moveTo(x - 12, y); c.lineTo(x, y - rh); c.lineTo(x + 12, y); c.closePath(); c.fill();
    }
    // atmosferik pus
    const g = c.createLinearGradient(0, h * 0.4, 0, h);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(20,30,50,0.28)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
}

/** gökyüzü: gece mavisi → şafak sıcaklığı */
export function gokTuvasi(w: number, h: number, olcek: number): HTMLCanvasElement {
  return tuval(w, h, olcek, (c, ww, hh) => {
    const g = c.createLinearGradient(0, 0, 0, hh);
    g.addColorStop(0, '#070c18');
    g.addColorStop(0.36, '#14233c');
    g.addColorStop(0.58, '#3c4058');
    g.addColorStop(0.7, '#8a6350');
    g.addColorStop(0.79, '#3a2f38');
    g.addColorStop(0.9, '#121420');
    g.addColorStop(1, '#070a12');
    c.fillStyle = g; c.fillRect(0, 0, ww, hh);
    // yıldızlar
    const r = tohum(41);
    for (let i = 0; i < 220; i++) {
      const x = r() * ww, y = r() * hh * 0.55;
      const a = 0.15 + r() * 0.7;
      c.fillStyle = `rgba(220,235,255,${a})`;
      c.beginPath(); c.arc(x, y, r() < 0.9 ? 0.6 : 1.4, 0, 7); c.fill();
    }
    // şafak parıltısı
    const s = c.createRadialGradient(ww * 0.72, hh * 0.72, 0, ww * 0.72, hh * 0.72, hh * 0.6);
    s.addColorStop(0, 'rgba(255,200,120,0.35)');
    s.addColorStop(0.5, 'rgba(255,150,90,0.12)');
    s.addColorStop(1, 'rgba(255,150,90,0)');
    c.fillStyle = s; c.fillRect(0, 0, ww, hh);
  });
}

/** yumuşak bulut/sis dokusu (yatayda tekrar eder) */
export function bulutTuvasi(w: number, h: number, olcek: number, tohumD: number, renk: string, yogunluk: number): HTMLCanvasElement {
  return tuval(w, h, olcek, (c) => {
    const r = tohum(tohumD);
    for (let i = 0; i < yogunluk; i++) {
      const x = r() * w, y = h * (0.25 + r() * 0.55), rx = 50 + r() * 160, ry = 16 + r() * 34;
      for (const k of [-w, 0, w]) {
        const g = c.createRadialGradient(x + k, y, 0, x + k, y, rx);
        g.addColorStop(0, rgba(renk, 0.28 + r() * 0.22));
        g.addColorStop(0.6, rgba(renk, 0.12));
        g.addColorStop(1, rgba(renk, 0));
        c.fillStyle = g;
        c.beginPath(); c.ellipse(x + k, y, rx, ry, 0, 0, 7); c.fill();
      }
    }
  });
}

/** ön plan silüeti: koyu kayalar ve eğreltiler (ekranın altını çerçeveler) */
export function onPlanTuvasi(w: number, h: number, olcek: number, tohumD: number): HTMLCanvasElement {
  return tuval(w, h, olcek, (c) => {
    const r = tohum(tohumD);
    const zemin = (x: number): number => h * (0.55 + 0.08 * Math.sin((x / w) * Math.PI * 4 + 0.5) + 0.04 * Math.sin((x / w) * Math.PI * 9));
    const ciz = (kaydir: number, renk: string, olcekY: number): void => {
      c.fillStyle = renk;
      c.beginPath(); c.moveTo(kaydir, h);
      for (let x = 0; x <= w; x += 8) c.lineTo(kaydir + x, zemin(x) + (h - zemin(x)) * (1 - olcekY));
      c.lineTo(kaydir + w, h); c.closePath(); c.fill();
    };
    ciz(-w, 'rgba(4,7,10,0.92)', 1);
    ciz(0, 'rgba(4,7,10,0.92)', 1);
    ciz(w, 'rgba(4,7,10,0.92)', 1);
    // ön plan bitkileri
    for (let i = 0; i < 26; i++) {
      const x = (i / 26) * w + r() * 20, y = zemin(x) + 12;
      c.save(); c.translate(x, y);
      c.strokeStyle = 'rgba(3,6,9,0.96)'; c.lineCap = 'round'; c.lineWidth = 3;
      for (let k = 0; k < 6; k++) {
        const a = -Math.PI / 2 + (k - 2.5) * 0.35, uz = 26 + r() * 46;
        c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(Math.cos(a) * uz * 0.5, Math.sin(a) * uz * 0.7, Math.cos(a) * uz, Math.sin(a) * uz); c.stroke();
      }
      c.restore();
    }
  });
}

/* ───────────────────────────── madalyon ve simgeler ───────────────────────────── */

/** taş kaide: hafif 3B silindir (durakların altı) */
export function kaideTuvasi(olcek: number): HTMLCanvasElement {
  return tuval(96, 84, olcek, (c) => {
    const x = 48, y = 46;
    c.fillStyle = 'rgba(0,0,0,0.38)';
    c.beginPath(); c.ellipse(x + 2, y + 18, 38, 14, 0, 0, 7); c.fill();
    // yan gövde
    const yan = c.createLinearGradient(0, y - 6, 0, y + 24);
    yan.addColorStop(0, '#4a4038'); yan.addColorStop(1, '#15100c');
    c.fillStyle = yan;
    c.beginPath(); c.ellipse(x, y + 8, 34, 20, 0, 0, 7); c.fill();
    c.fillRect(x - 34, y - 3, 68, 12);
    // üst yüzey
    const ust = c.createRadialGradient(x - 10, y - 12, 2, x, y - 2, 44);
    ust.addColorStop(0, '#8a7a68'); ust.addColorStop(0.55, '#4a4038'); ust.addColorStop(1, '#241c16');
    c.fillStyle = ust;
    c.beginPath(); c.ellipse(x, y - 3, 34, 19, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,226,180,0.35)'; c.lineWidth = 1.6;
    c.beginPath(); c.ellipse(x, y - 3, 34, 19, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
    // çatlaklar
    c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(x - 22, y + 2); c.lineTo(x - 12, y + 8); c.lineTo(x - 16, y + 14); c.stroke();
    c.beginPath(); c.moveTo(x + 14, y - 10); c.lineTo(x + 20, y - 2); c.stroke();
  });
}

/** seçili durağın dönen kesikli halkası (beyaz; sprite tint ile renklenir) */
export function seciliHalkaTuvasi(olcek: number): HTMLCanvasElement {
  return tuval(96, 96, olcek, (c) => {
    const x = 48, y = 48;
    c.strokeStyle = '#ffffff';
    c.lineWidth = 2.6;
    c.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      c.beginPath(); c.arc(x, y, 35, a, a + 0.22); c.stroke();
    }
    c.globalAlpha = 0.55;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      c.beginPath(); c.arc(x, y, 40, a, a + 0.07); c.stroke();
    }
  });
}

/** yumuşak ışıma (seçili durak, fener, lav) */
export function isimaTuvasi(olcek: number): HTMLCanvasElement {
  return tuval(128, 128, olcek, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,0.55)');
    g.addColorStop(0.6, 'rgba(255,255,255,0.14)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  });
}

/** kilit simgesi (beyaz çizgi; tint ile renklendirilir) */
export function kilitTuvasi(olcek: number): HTMLCanvasElement {
  return tuval(40, 40, olcek, (c) => {
    c.strokeStyle = '#ffffff'; c.fillStyle = '#ffffff'; c.lineWidth = 3.4; c.lineJoin = 'round';
    c.beginPath(); c.roundRect(10, 18, 20, 15, 3); c.fill();
    c.strokeStyle = '#ffffff'; c.lineWidth = 3.4;
    c.beginPath(); c.moveTo(14.5, 18); c.lineTo(14.5, 13); c.arc(20, 13, 5.5, Math.PI, 0); c.lineTo(25.5, 18); c.stroke();
    c.fillStyle = 'rgba(20,14,10,0.75)';
    c.beginPath(); c.arc(20, 24.5, 2, 0, 7); c.fill();
    c.fillRect(19, 24, 2, 4);
  });
}

/** onay işareti */
export function onayTuvasi(olcek: number): HTMLCanvasElement {
  return tuval(40, 40, olcek, (c) => {
    c.strokeStyle = '#ffffff'; c.lineWidth = 4.4; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(9, 21); c.lineTo(17, 29); c.lineTo(32, 11); c.stroke();
  });
}

/** yıldız (tint ile altın) */
export function yildizTuvasi(olcek: number): HTMLCanvasElement {
  return tuval(24, 24, olcek, (c) => {
    const nk: [number, number][] = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const rr = i % 2 ? 4.4 : 10.4;
      nk.push([12 + Math.cos(a) * rr, 12 + Math.sin(a) * rr]);
    }
    c.fillStyle = '#ffffff';
    kapaliYol(c, nk); c.fill();
  });
}

/** bölge simgesi (başlıkta; beyaz, tint ile renklendirilir) */
export function bolgeSimgeTuvasi(gorsel: BolgeGorsel, olcek: number): HTMLCanvasElement {
  return tuval(32, 32, olcek, (c) => {
    c.strokeStyle = '#ffffff'; c.fillStyle = '#ffffff'; c.lineWidth = 2.2; c.lineCap = 'round'; c.lineJoin = 'round';
    if (gorsel === 'orman') {
      c.beginPath(); c.moveTo(16, 27); c.lineTo(16, 15); c.stroke();
      c.beginPath(); c.moveTo(16, 6); c.lineTo(7, 18); c.lineTo(12, 18); c.lineTo(5, 25); c.lineTo(27, 25); c.lineTo(20, 18); c.lineTo(25, 18); c.closePath(); c.fill();
    } else if (gorsel === 'vadi') {
      c.beginPath(); c.moveTo(3, 26); c.lineTo(12, 11); c.lineTo(17, 18); c.lineTo(22, 8); c.lineTo(29, 26); c.closePath(); c.stroke();
      c.beginPath(); c.moveTo(8, 26); c.lineTo(11, 20); c.stroke();
    } else if (gorsel === 'magara') {
      c.beginPath(); c.moveTo(5, 27); c.lineTo(5, 14); c.quadraticCurveTo(16, 1, 27, 14); c.lineTo(27, 27); c.stroke();
      c.beginPath(); c.moveTo(11, 27); c.lineTo(11, 18); c.quadraticCurveTo(16, 12, 21, 18); c.lineTo(21, 27); c.stroke();
    } else if (gorsel === 'bataklik') {
      c.beginPath(); c.moveTo(9, 27); c.quadraticCurveTo(10, 17, 16, 14); c.stroke();
      c.beginPath(); c.moveTo(16, 14); c.quadraticCurveTo(23, 12, 25, 18); c.stroke();
      c.beginPath(); c.moveTo(16, 14); c.quadraticCurveTo(19, 8, 25, 7); c.stroke();
      c.beginPath(); c.moveTo(5, 27); c.quadraticCurveTo(16, 22, 27, 27); c.stroke();
    } else if (gorsel === 'ocak') {
      c.beginPath(); c.moveTo(6, 26); c.lineTo(8, 12); c.lineTo(13, 12); c.lineTo(13, 6); c.lineTo(19, 6); c.lineTo(19, 12); c.lineTo(24, 12); c.lineTo(26, 26); c.closePath(); c.stroke();
      c.beginPath(); c.moveTo(12, 27); c.quadraticCurveTo(16, 19, 20, 27); c.stroke();
    } else {
      c.beginPath(); c.moveTo(3, 26); c.lineTo(12, 9); c.lineTo(17, 16); c.lineTo(22, 5); c.lineTo(29, 26); c.closePath(); c.stroke();
      c.beginPath(); c.moveTo(22, 5); c.lineTo(18, 13); c.lineTo(23, 16); c.lineTo(20, 20); c.lineTo(26, 26); c.stroke();
    }
  });
}

/** bölge adı tabelası: koyu zemin, ince altın çizgi, aralıklı büyük harf */
export function unvanTuvasi(ad: string, tur: string, vurgu: string, olcek: number): { tuval: HTMLCanvasElement; w: number; h: number } {
  const olcu = document.createElement('canvas').getContext('2d')!;
  const yazi = '800 25px "Plus Jakarta Sans", system-ui, sans-serif';
  const altYazi = '700 12px "Plus Jakarta Sans", system-ui, sans-serif';
  olcu.font = yazi;
  const harfAra = 2.4;
  let gw = 0;
  for (const h of ad.toLocaleUpperCase('tr-TR')) gw += olcu.measureText(h).width + harfAra;
  olcu.font = altYazi;
  const tw = olcu.measureText(tur).width + 10;
  const w = Math.max(gw, tw) + 64, h = 66;
  const cv = tuval(w + 20, h + 16, olcek, (c) => {
    c.save();
    c.translate(10, 8);
    // gölge
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.beginPath(); c.roundRect(4, 5, w, h, 12); c.fill();
    // gövde
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(22,16,12,0.94)');
    g.addColorStop(1, 'rgba(10,7,5,0.92)');
    c.fillStyle = g;
    c.beginPath(); c.roundRect(0, 0, w, h, 10); c.fill();
    c.strokeStyle = rgba(vurgu, 0.55); c.lineWidth = 1.4; c.stroke();
    // üst ışık
    const ust = c.createLinearGradient(0, 0, 0, 20);
    ust.addColorStop(0, rgba(vurgu, 0.18)); ust.addColorStop(1, rgba(vurgu, 0));
    c.fillStyle = ust; c.beginPath(); c.roundRect(0, 0, w, 20, 10); c.fill();
    // yan elmaslar
    for (const x of [18, w - 18]) {
      c.fillStyle = rgba(vurgu, 0.85);
      c.beginPath(); c.moveTo(x, h / 2 - 5); c.lineTo(x + 5, h / 2); c.lineTo(x, h / 2 + 5); c.lineTo(x - 5, h / 2); c.closePath(); c.fill();
    }
    // ad
    c.font = yazi; c.textBaseline = 'middle';
    c.fillStyle = '#fff1d8';
    c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 6;
    let x = (w - gw) / 2 + harfAra / 2;
    for (const ch of ad.toLocaleUpperCase('tr-TR')) {
      c.fillText(ch, x, 25);
      x += c.measureText(ch).width + harfAra;
    }
    c.shadowBlur = 0;
    // alt etiket
    c.font = altYazi; c.textAlign = 'center';
    c.fillStyle = rgba(vurgu, 0.85);
    c.fillText(tur.toLocaleUpperCase('tr-TR'), w / 2, 49);
    c.restore();
  });
  return { tuval: cv, w: w + 20, h: h + 16 };
}

/** pusula gülü: haritanın sağ üstünde ince bir yön işareti */
export function pusulaTuvasi(olcek: number): HTMLCanvasElement {
  return tuval(112, 112, olcek, (c) => {
    const x = 56, y = 56;
    c.save();
    c.translate(x, y);
    c.strokeStyle = 'rgba(255,226,180,0.5)'; c.lineWidth = 1.2;
    c.beginPath(); c.arc(0, 0, 44, 0, 7); c.stroke();
    c.strokeStyle = 'rgba(255,226,180,0.22)'; c.lineWidth = 0.8;
    c.beginPath(); c.arc(0, 0, 36, 0, 7); c.stroke();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r1 = i % 4 === 0 ? 36 : 40;
      c.strokeStyle = i % 4 === 0 ? 'rgba(255,226,180,0.6)' : 'rgba(255,226,180,0.25)';
      c.lineWidth = i % 4 === 0 ? 1.4 : 0.8;
      c.beginPath(); c.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); c.lineTo(Math.cos(a) * 44, Math.sin(a) * 44); c.stroke();
    }
    // dört uçlu yıldız
    c.fillStyle = 'rgba(255,236,200,0.82)';
    c.beginPath(); c.moveTo(0, -42); c.lineTo(7, -7); c.lineTo(42, 0); c.lineTo(7, 7); c.lineTo(0, 42); c.lineTo(-7, 7); c.lineTo(-42, 0); c.lineTo(-7, -7); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,150,80,0.95)';
    c.beginPath(); c.moveTo(0, -42); c.lineTo(6, -6); c.lineTo(0, 0); c.lineTo(-6, -6); c.closePath(); c.fill();
    c.fillStyle = 'rgba(30,22,18,0.9)';
    c.beginPath(); c.arc(0, 0, 3.2, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,236,200,0.9)';
    c.beginPath(); c.arc(0, 0, 1.6, 0, 7); c.fill();
    c.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = 'rgba(255,226,180,0.9)';
    c.fillText('K', 0, -47);
    c.restore();
  });
}

/* ───────────────────────────── parçacıklar & kuş ───────────────────────────── */

export function noktaTuvasi(olcek: number): HTMLCanvasElement {
  return tuval(16, 16, olcek, (c) => {
    const g = c.createRadialGradient(8, 8, 0, 8, 8, 8);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.65)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 16, 16);
  });
}

export function yaprakTuvasi(olcek: number): HTMLCanvasElement {
  return tuval(18, 14, olcek, (c) => {
    c.fillStyle = '#ffffff';
    c.beginPath(); c.moveTo(1, 7); c.quadraticCurveTo(8, 0, 17, 6); c.quadraticCurveTo(9, 14, 1, 7); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(3, 7); c.lineTo(15, 6); c.stroke();
  });
}

export function karTuvasi(olcek: number): HTMLCanvasElement {
  return tuval(16, 16, olcek, (c) => {
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 1.2; c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI;
      c.beginPath(); c.moveTo(8 - Math.cos(a) * 6, 8 - Math.sin(a) * 6); c.lineTo(8 + Math.cos(a) * 6, 8 + Math.sin(a) * 6); c.stroke();
    }
    c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.arc(8, 8, 1.6, 0, 7); c.fill();
  });
}

export function kivilcimTuvasi(olcek: number): HTMLCanvasElement {
  return tuval(12, 24, olcek, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 24);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,220,150,0.7)'); g.addColorStop(1, 'rgba(255,150,80,0)');
    c.fillStyle = g;
    c.beginPath(); c.ellipse(6, 12, 2.4, 11, 0, 0, 7); c.fill();
  });
}

/** tek çizgi kuş silüeti */
export function kusTuvasi(olcek: number): HTMLCanvasElement {
  return tuval(28, 14, olcek, (c) => {
    c.strokeStyle = 'rgba(14,20,30,0.9)'; c.lineWidth = 1.8; c.lineCap = 'round';
    c.beginPath(); c.moveTo(1, 10); c.quadraticCurveTo(8, 3, 14, 9); c.quadraticCurveTo(20, 3, 27, 10); c.stroke();
  });
}

/** ekran kenarı vinyeti */
export function vinyetTuvasi(w: number, h: number, olcek: number): HTMLCanvasElement {
  return tuval(w, h, olcek, (c, ww, hh) => {
    const g = c.createRadialGradient(ww * 0.5, hh * 0.48, Math.min(ww, hh) * 0.25, ww * 0.5, hh * 0.5, Math.max(ww, hh) * 0.72);
    g.addColorStop(0, 'rgba(2,4,8,0)');
    g.addColorStop(0.7, 'rgba(2,4,8,0.18)');
    g.addColorStop(1, 'rgba(2,4,8,0.62)');
    c.fillStyle = g; c.fillRect(0, 0, ww, hh);
  });
}
