/**
 * Ateş ve Su sıvıları (kodla çizilir): lav (parlayan, kabarcıklı, kıvılcımlı), su (saydam, dalgalı, parıltılı),
 * zehir (kabarcıklı, zehirli parıltı). Dalga dünya x'ine bağlıdır: yan yana sıvı hücrelerinde kesintisiz akar.
 * Yarı saydamdır: içine batan karakter arkadan görünür. sondu(i,j) doğruysa lav soğuyup kaya olmuştur.
 * Birim = 1 kare; her kare çizilir, bu yüzden hafif tutulur (yalnız sıvı hücreleri dolaşılır).
 */
import type { Hazir } from '../../../services/masa/motor/atesSuFizik';

type R = Record<string, string>;
type Tur = 'L' | 'W' | 'Z';

const rnd = (a: number, b: number, c = 0) => {
  let n = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

const YUZEY = 0.3;

/** Kalite: düşük kademede (dokunmatik) derin hücrelerin süsleri ve derinlik damarları çizilmez; yalnız gövde + yüzey */
export const siviKalite = { dusuk: false };
/** İçinde sıvı olan satırlar bölüm başına bir kez bulunur: sıvısız satırlar her karede taranmaz */
const satirBellek = new WeakMap<Hazir, number[]>();
function siviSatirlari(h: Hazir) {
  let l = satirBellek.get(h);
  if (!l) {
    l = [];
    for (let j = 0; j < h.y; j++) if (h.hucre[j].some((c) => c === 'L' || c === 'W' || c === 'Z')) l.push(j);
    satirBellek.set(h, l);
  }
  return l;
}
const ADIM = 0.125;

/** Dalga yüksekliği (dünya x'ine bağlı → komşu hücrelerde kesintisiz) */
function dalga(t: Tur, wx: number, s: number): number {
  if (t === 'W') return Math.sin(wx * 2.6 + s * 2.2) * 0.035 + Math.sin(wx * 5.3 - s * 3.1) * 0.018;
  if (t === 'L') return Math.sin(wx * 1.7 + s * 0.9) * 0.03 + Math.sin(wx * 3.9 - s * 1.3) * 0.015;
  return Math.sin(wx * 2.1 + s * 1.4) * 0.03 + Math.sin(wx * 4.4 - s * 1.9) * 0.014;
}

const renkAl = (t: Tur, r: R) => (t === 'L' ? r['--a-lav'] : t === 'W' ? r['--a-su'] : r['--a-zehir']);

export function siviCiz(x: CanvasRenderingContext2D, h: Hazir, r: R, zaman: number, sondu: (i: number, j: number) => boolean): void {
  const s = zaman / 1000;
  const sivi = (i: number, j: number): Tur | null => {
    if (i < 0 || j < 0 || i >= h.g || j >= h.y) return null;
    const c = h.hucre[j][i];
    return c === 'L' || c === 'W' || c === 'Z' ? c : null;
  };
  x.save();
  for (const j of siviSatirlari(h)) {
    let i = 0;
    while (i < h.g) {
      const t = sivi(i, j);
      if (!t) { i++; continue; }
      if (t === 'L' && sondu(i, j)) { sogukKaya(x, i, j, r, s); i++; continue; }
      // aynı türden, sönmemiş, aynı "üstü açık/kapalı" durumundaki ardışık hücreler tek parça
      const ustDolu = sivi(i, j - 1) === t && !(t === 'L' && sondu(i, j - 1));
      let b = i + 1;
      while (b < h.g && sivi(b, j) === t && !(t === 'L' && sondu(b, j)) &&
        (sivi(b, j - 1) === t && !(t === 'L' && sondu(b, j - 1))) === ustDolu) b++;
      parca(x, t, i, b, j, ustDolu, r, s);
      i = b;
    }
  }
  x.restore();
}

function parca(x: CanvasRenderingContext2D, t: Tur, a: number, b: number, j: number, ustDolu: boolean, r: R, s: number) {
  const renk = renkAl(t, r);
  const ust = ustDolu ? j : j + YUZEY;
  const yuz = (wx: number) => (ustDolu ? j : j + YUZEY + dalga(t, wx, s));

  // gövde: yukarıda açık, dibe doğru koyulaşan
  const g = x.createLinearGradient(0, ust - 0.05, 0, j + 1);
  g.addColorStop(0, renk);
  g.addColorStop(1, r['--a-magara']);
  x.beginPath();
  x.moveTo(a, j + 1.001);
  for (let wx = a; wx < b; wx += ADIM) x.lineTo(wx, yuz(wx));
  x.lineTo(b, yuz(b));
  x.lineTo(b, j + 1.001);
  x.closePath();
  x.fillStyle = g;
  x.globalAlpha = t === 'W' ? 0.72 : t === 'L' ? 0.9 : 0.8;
  x.fill();
  // ikinci ton katmanı (derinlikte hareketli damarlar)
  if (!siviKalite.dusuk) {
  x.globalAlpha = t === 'W' ? 0.18 : 0.22;
  x.fillStyle = t === 'L' ? r['--a-bag-2'] : '#FFFFFF';
  for (let wx = a; wx < b; wx += 0.5) {
    const k = Math.floor(wx * 2);
    const vy = j + 0.55 + Math.sin(s * 0.8 + k * 1.3) * 0.12;
    const vx = wx + 0.25 + Math.sin(s * 0.6 + k) * 0.12;
    x.beginPath(); x.ellipse(vx, vy, 0.18, t === 'L' ? 0.05 : 0.025, Math.sin(k) * 0.3, 0, 7); x.fill();
  }
  }

  if (!ustDolu) {
    // ışıltı / parlama
    if (t !== 'W') {
      x.globalAlpha = 0.28 + 0.1 * Math.sin(s * 2 + a);
      const p = x.createLinearGradient(0, j - 0.5, 0, j + YUZEY);
      p.addColorStop(0, 'rgba(0,0,0,0)');
      p.addColorStop(1, renk);
      x.fillStyle = p;
      x.fillRect(a, j - 0.5, b - a, 0.5 + YUZEY);
    }
    // yüzey çizgisi: açık parlak kenar
    x.globalAlpha = t === 'W' ? 0.85 : 0.9;
    x.strokeStyle = t === 'L' ? r['--a-bag-2'] : '#FFFFFF';
    x.lineWidth = t === 'W' ? 0.045 : 0.06;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(a, yuz(a));
    for (let wx = a + ADIM; wx < b; wx += ADIM) x.lineTo(wx, yuz(wx));
    x.lineTo(b, yuz(b));
    x.stroke();
    if (t === 'W') { // ikinci ince parıltı ve kostik pırıltılar
      x.globalAlpha = 0.35; x.lineWidth = 0.025;
      x.beginPath();
      for (let wx = a; wx <= b; wx += ADIM) {
        const yy = yuz(wx) + 0.09 + Math.sin(wx * 7 + s * 4) * 0.015;
        if (wx === a) x.moveTo(wx, yy); else x.lineTo(wx, yy);
      }
      x.stroke();
    }
  }

  // hücre başına süs parçacıkları (düşük kademede yalnız yüzey hücrelerinde)
  if (!(siviKalite.dusuk && ustDolu)) for (let i = a; i < b; i++) {
    if (t === 'W') suSus(x, i, j, ustDolu, s, yuz);
    else if (t === 'L') lavSus(x, i, j, ustDolu, r, s, yuz);
    else zehirSus(x, i, j, ustDolu, r, s, yuz);
  }
  x.globalAlpha = 1;
}

function suSus(x: CanvasRenderingContext2D, i: number, j: number, ustDolu: boolean, s: number, yuz: (wx: number) => number) {
  x.fillStyle = '#FFFFFF';
  for (let k = 0; k < 3; k++) { // kostik pırıltı
    const f = Math.sin(s * (1.5 + rnd(i, j, k) * 2) + rnd(i, k, j) * 9);
    if (f < 0.55) continue;
    const px = i + 0.1 + rnd(i, j, k + 3) * 0.8, py = j + 0.45 + rnd(j, i, k + 5) * 0.45;
    x.globalAlpha = (f - 0.55) * 1.6;
    x.beginPath(); x.ellipse(px, py, 0.06, 0.012, 0, 0, 7); x.fill();
  }
  if (!ustDolu) { // yüzeyde yıldız parıltı
    const f = (s * 0.7 + rnd(i, j, 9) * 5) % 5;
    if (f < 0.5) {
      const px = i + 0.2 + rnd(i, j, Math.floor(s * 0.7 / 5)) * 0.6, py = yuz(px) - 0.01;
      const b = Math.sin((f / 0.5) * Math.PI) * 0.07;
      x.globalAlpha = 0.9;
      x.beginPath(); x.moveTo(px - b, py); x.lineTo(px, py - b * 0.25); x.lineTo(px + b, py); x.lineTo(px, py + b * 0.25); x.closePath(); x.fill();
      x.beginPath(); x.moveTo(px, py - b); x.lineTo(px + b * 0.25, py); x.lineTo(px, py + b); x.lineTo(px - b * 0.25, py); x.closePath(); x.fill();
    }
  }
}

function lavSus(x: CanvasRenderingContext2D, i: number, j: number, ustDolu: boolean, r: R, s: number, yuz: (wx: number) => number) {
  // yükselen kabarcıklar
  for (let k = 0; k < 2; k++) {
    const per = 1.6 + rnd(i, j, k) * 1.6, f = ((s + rnd(i, k, j) * per) % per) / per;
    const px = i + 0.2 + rnd(i, j, k + 7) * 0.6;
    const tavan = ustDolu ? j : yuz(px);
    const py = j + 0.95 - f * (j + 0.95 - tavan);
    x.globalAlpha = 0.75;
    x.fillStyle = r['--a-bag-2'];
    x.beginPath(); x.arc(px, py, 0.035 + f * 0.04, 0, 7); x.fill();
  }
  if (ustDolu) return;
  // yüzeyde patlayan kabarcık
  const per = 2.2 + rnd(i, j, 4), f = ((s + rnd(i, j, 5) * per) % per) / per;
  const px = i + 0.25 + rnd(i, j, Math.floor((s + rnd(i, j, 5) * per) / per)) * 0.5, py = yuz(px);
  if (f < 0.35) {
    const b = f / 0.35;
    x.globalAlpha = 0.9 * (1 - b * 0.5); x.fillStyle = r['--a-lav'];
    x.beginPath(); x.arc(px, py, 0.05 + b * 0.09, Math.PI, 0); x.fill();
    x.globalAlpha = 0.6 * (1 - b); x.strokeStyle = r['--a-bag-2']; x.lineWidth = 0.02;
    x.beginPath(); x.arc(px, py, 0.05 + b * 0.09, Math.PI, 0); x.stroke();
  } else if (f < 0.75) { // kıvılcımlar uçar
    const b = (f - 0.35) / 0.4;
    for (let k = 0; k < 3; k++) {
      const vx = (k - 1) * 0.35 + (rnd(i, j, k + 11) - 0.5) * 0.2;
      const ex = px + vx * b, ey = py - b * 0.75 + b * b * 0.55;
      x.globalAlpha = 1 - b; x.fillStyle = k === 1 ? r['--a-bag-2'] : r['--a-kor'];
      x.beginPath(); x.arc(ex, ey, 0.03 * (1 - b * 0.5), 0, 7); x.fill();
    }
  }
  // yavaşça yükselen kor
  const per2 = 3 + rnd(i, j, 13) * 2, f2 = ((s + rnd(i, j, 14) * per2) % per2) / per2;
  x.globalAlpha = 0.8 * (1 - f2);
  x.fillStyle = r['--a-kor'];
  x.beginPath(); x.arc(i + 0.5 + Math.sin(s * 3 + i) * 0.15, j + YUZEY - f2 * 1.4, 0.025, 0, 7); x.fill();
}

function zehirSus(x: CanvasRenderingContext2D, i: number, j: number, ustDolu: boolean, r: R, s: number, yuz: (wx: number) => number) {
  for (let k = 0; k < 3; k++) { // kabarcıklar, sallanarak yükselir
    const per = 1.4 + rnd(i, j, k) * 1.4, f = ((s + rnd(i, k, j) * per) % per) / per;
    const px = i + 0.15 + rnd(i, j, k + 7) * 0.7 + Math.sin(f * 9 + k) * 0.04;
    const tavan = ustDolu ? j : yuz(px);
    const py = j + 0.95 - f * (j + 0.95 - tavan);
    const b = 0.025 + rnd(i, j, k + 2) * 0.035;
    x.globalAlpha = 0.6; x.strokeStyle = '#FFFFFF'; x.lineWidth = 0.015;
    x.beginPath(); x.arc(px, py, b, 0, 7); x.stroke();
    x.globalAlpha = 0.35; x.fillStyle = r['--a-bag-4'];
    x.beginPath(); x.arc(px, py, b, 0, 7); x.fill();
  }
  if (ustDolu) return;
  // yüzeydeki köpük halkası ve zehirli buhar
  const per = 1.8 + rnd(i, j, 4), f = ((s + rnd(i, j, 5) * per) % per) / per;
  const px = i + 0.3 + rnd(i, j, Math.floor((s + rnd(i, j, 5) * per) / per)) * 0.4, py = yuz(px);
  if (f < 0.4) {
    x.globalAlpha = 0.8 * (1 - f / 0.4); x.fillStyle = r['--a-bag-4'];
    x.beginPath(); x.arc(px, py, 0.04 + f * 0.2, Math.PI, 0); x.fill();
  }
  const f2 = ((s * 0.4 + rnd(i, j, 8)) % 1);
  x.globalAlpha = 0.18 * Math.sin(f2 * Math.PI); x.fillStyle = r['--a-zehir'];
  x.beginPath(); x.ellipse(i + 0.5 + Math.sin(s + i) * 0.2, j + YUZEY - f2 * 0.9, 0.18 + f2 * 0.2, 0.08 + f2 * 0.08, 0, 0, 7); x.fill();
}

/** Sönmüş lav: koyu kaya, soluk parlayan çatlaklar */
function sogukKaya(x: CanvasRenderingContext2D, i: number, j: number, r: R, s: number) {
  const ust = j + YUZEY;
  x.globalAlpha = 1;
  x.fillStyle = r['--a-magara'];
  x.beginPath(); x.roundRect(i - 0.005, ust, 1.01, 1 - YUZEY + 0.001, [0.08, 0.08, 0, 0]); x.fill();
  x.fillStyle = r['--a-kaya']; x.globalAlpha = 0.35;
  x.beginPath();
  x.moveTo(i, ust + 0.04);
  for (let k = 0; k <= 4; k++) x.lineTo(i + k * 0.25, ust + 0.02 + rnd(i, j, k) * 0.06);
  x.lineTo(i + 1, ust + 0.2); x.lineTo(i, ust + 0.2); x.fill();
  // kabuk lekeleri
  x.fillStyle = '#000000'; x.globalAlpha = 0.25;
  for (let k = 0; k < 3; k++) { x.beginPath(); x.ellipse(i + 0.2 + rnd(i, j, k + 20) * 0.6, ust + 0.25 + rnd(j, i, k + 21) * 0.35, 0.09, 0.05, 0, 0, 7); x.fill(); }
  // çatlaklar, nabız gibi soluk parıltı
  const p = 0.3 + 0.25 * Math.sin(s * 1.5 + i * 1.7 + j);
  x.strokeStyle = r['--a-lav']; x.lineCap = 'round';
  for (const [lw, al] of [[0.07, p * 0.35], [0.025, p + 0.15]] as const) {
    x.lineWidth = lw; x.globalAlpha = al;
    x.beginPath();
    let cx = i + 0.1 + rnd(i, j, 30) * 0.3, cy = ust + 0.12;
    x.moveTo(cx, cy);
    for (let k = 0; k < 4; k++) { cx += 0.12 + rnd(i, j, 31 + k) * 0.12; cy += (rnd(j, i, 35 + k) - 0.35) * 0.18; x.lineTo(cx, Math.min(j + 0.95, Math.max(ust + 0.06, cy))); }
    const bx = i + 0.4 + rnd(i, j, 40) * 0.2;
    x.moveTo(bx, ust + 0.3); x.lineTo(bx + 0.08, ust + 0.48); x.lineTo(bx - 0.02, j + 0.9);
    x.stroke();
  }
  x.globalAlpha = 1;
}
