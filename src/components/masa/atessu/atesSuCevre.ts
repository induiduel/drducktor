/**
 * Ateş ve Su çevresi (özgün, kodla çizilir; dış görsel yok): bölüm temasına göre derinlikli arka plan,
 * dokulu kaya duvarlar ve süsler. Durağan katman bir kez ekran dışı tuvale çizilip saklanır (her karede yalnız kopyalanır);
 * canlı katman (ateşböcekleri, düşen yapraklar, damlalar, ışık hüzmeleri) her kare çizilir.
 * Tema: orman (yeşil, ağaç silüetleri, çalı ve çiçek), kuru (çıplak ağaçlar, ay, kökler), magara (sarkıt/dikit, kristal).
 */
import type { Hazir } from '../../../services/masa/motor/atesSuFizik';

export type Tema = 'orman' | 'kuru' | 'magara';
type R = Record<string, string>;

/** Konumdan türeyen sabit rastgele (her çizimde aynı süs aynı yerde) */
const rnd = (a: number, b: number, c = 0) => {
  let n = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

const dolu = (h: Hazir, i: number, j: number) => i < 0 || j < 0 || i >= h.g || j >= h.y || h.hucre[j][i] === '#';

let onbellek: { anahtar: string; tuval: HTMLCanvasElement } | null = null;

export function temaBul(h: Hazir, sira: number): Tema {
  const t = (h.bolum as { tema?: Tema }).tema;
  return t || (['orman', 'magara', 'kuru'] as Tema[])[sira % 3];
}

/** Durağan katman: gök + uzak silüetler + orta katman + arka duvar + dokulu kayalar + süsler */
export function duraganCiz(x: CanvasRenderingContext2D, h: Hazir, r: R, tema: Tema, gen: number, yuk: number, K: number) {
  const anahtar = [h.bolum.ad, tema, gen, yuk, r['--a-gok'], r['--a-kaya']].join('|');
  if (!onbellek || onbellek.anahtar !== anahtar) {
    const t = document.createElement('canvas');
    t.width = gen; t.height = yuk;
    const c = t.getContext('2d');
    if (c) { c.setTransform(K, 0, 0, K, 0, 0); c.lineJoin = 'round'; c.lineCap = 'round'; ciz(c, h, r, tema); }
    onbellek = { anahtar, tuval: t };
  }
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(onbellek.tuval, 0, 0); x.restore();
}

function ciz(x: CanvasRenderingContext2D, h: Hazir, r: R, tema: Tema) {
  const G = h.g, Y = h.y;
  // 1) Gök / mağara derinliği
  const gr = x.createLinearGradient(0, 0, 0, Y);
  gr.addColorStop(0, tema === 'magara' ? r['--a-magara'] : r['--a-gok']);
  gr.addColorStop(1, tema === 'magara' ? r['--a-magara-2'] : r['--a-gok-2']);
  x.fillStyle = gr; x.fillRect(0, 0, G, Y);

  if (tema === 'kuru') { // ay ve hâlesi
    const ay = x.createRadialGradient(18, 3, 0.2, 18, 3, 4);
    ay.addColorStop(0, r['--a-bocek']); ay.addColorStop(0.25, r['--a-bocek']); ay.addColorStop(0.27, 'rgba(255,255,255,0.12)'); ay.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = ay; x.fillRect(13, -2, 10, 10);
  }
  if (tema !== 'magara') { // yıldız tozları
    x.fillStyle = r['--a-bocek'];
    for (let n = 0; n < 40; n++) { x.globalAlpha = 0.15 + rnd(n, 7) * 0.35; x.beginPath(); x.arc(rnd(n, 1) * G, rnd(n, 2) * Y * 0.5, 0.03 + rnd(n, 3) * 0.04, 0, 7); x.fill(); }
    x.globalAlpha = 1;
  }

  // 2) Uzak katman: tepeler / mağara sütunları (soluk)
  x.fillStyle = r['--a-uzak'];
  x.globalAlpha = 0.55;
  x.beginPath(); x.moveTo(0, Y);
  for (let i = 0; i <= G; i += 0.5) x.lineTo(i, Y * 0.55 + Math.sin(i * 0.45) * 1.2 + Math.sin(i * 1.3 + 2) * 0.5);
  x.lineTo(G, Y); x.fill();
  if (tema === 'magara') {
    for (let n = 0; n < 9; n++) { // uzak sarkıt ve dikitler
      const sx = rnd(n, 11) * G, w = 0.6 + rnd(n, 12) * 1.2, l = 2 + rnd(n, 13) * 4;
      x.beginPath(); x.moveTo(sx - w, 0); x.quadraticCurveTo(sx - w * 0.2, l * 0.6, sx, l); x.quadraticCurveTo(sx + w * 0.2, l * 0.6, sx + w, 0); x.fill();
      const dx = rnd(n, 14) * G, dl = 1.5 + rnd(n, 15) * 3;
      x.beginPath(); x.moveTo(dx - w, Y); x.quadraticCurveTo(dx - w * 0.2, Y - dl * 0.6, dx, Y - dl); x.quadraticCurveTo(dx + w * 0.2, Y - dl * 0.6, dx + w, Y); x.fill();
    }
  } else {
    for (let n = 0; n < 14; n++) { // uzak ağaç silüetleri
      const ax = rnd(n, 21) * G, ay = Y * 0.55 + Math.sin(ax * 0.45) * 1.2, b = 1.5 + rnd(n, 22) * 2.2;
      if (tema === 'orman') { x.beginPath(); x.moveTo(ax, ay - b * 1.6); x.lineTo(ax - b * 0.45, ay); x.lineTo(ax + b * 0.45, ay); x.fill(); }
      else agacCiz(x, ax, ay + 0.3, b * 0.9, -Math.PI / 2, 4, 0.12, n);
    }
  }
  x.globalAlpha = 1;

  // 3) Orta katman: daha koyu, daha büyük (derinlik)
  x.fillStyle = tema === 'orman' ? r['--a-yaprak-2'] : r['--a-uzak'];
  x.strokeStyle = r['--a-kurukok'];
  x.globalAlpha = 0.6;
  for (let n = 0; n < 6; n++) {
    const ax = 1 + rnd(n, 31) * (G - 2), boy = 3 + rnd(n, 32) * 3;
    if (tema === 'orman') { // yuvarlak taçlı ağaç
      x.fillStyle = r['--a-kurukok']; x.fillRect(ax - 0.15, Y - boy, 0.3, boy);
      x.fillStyle = r['--a-yaprak-2'];
      for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(ax + (rnd(n, k, 1) - 0.5) * 2, Y - boy - rnd(n, k, 2) * 1.4, 0.8 + rnd(n, k, 3) * 0.6, 0, 7); x.fill(); }
    } else if (tema === 'kuru') agacCiz(x, ax, Y, boy * 0.5, -Math.PI / 2, 5, 0.22, n + 40);
    else { // kristal öbekleri
      x.fillStyle = r['--a-bag-3']; x.globalAlpha = 0.25;
      for (let k = 0; k < 3; k++) { const kx = ax + k * 0.35, kl = 0.6 + rnd(n, k, 4) * 0.9; x.beginPath(); x.moveTo(kx - 0.15, Y - 1); x.lineTo(kx, Y - 1 - kl); x.lineTo(kx + 0.15, Y - 1); x.fill(); }
      x.globalAlpha = 0.6;
    }
  }
  x.globalAlpha = 1;

  // 4) Arka duvar (oynanan alanın arkası): yumuşak taş örgü, temaya göre saydam
  x.globalAlpha = tema === 'magara' ? 0.5 : 0.22;
  for (let j = 0; j < Y; j++) for (let i = 0; i < G; i++) {
    if (dolu(h, i, j)) continue;
    x.fillStyle = rnd(i, j, 5) < 0.5 ? r['--a-magara-2'] : r['--a-magara'];
    x.beginPath(); x.roundRect(i + 0.06, j + 0.06, 0.88, 0.88, 0.18); x.fill();
  }
  x.globalAlpha = 1;
  if (tema === 'orman') { // arka planda sarmaşıklar
    x.strokeStyle = r['--a-yaprak-2']; x.lineWidth = 0.06; x.globalAlpha = 0.6;
    for (let n = 0; n < 7; n++) {
      const sx = rnd(n, 51) * G; let yy = 1;
      x.beginPath(); x.moveTo(sx, yy);
      const l = 3 + rnd(n, 52) * 5;
      for (; yy < l; yy += 0.3) x.lineTo(sx + Math.sin(yy * 1.7 + n) * 0.2, yy);
      x.stroke();
      x.fillStyle = r['--a-yaprak'];
      for (let yk = 1.4; yk < l; yk += 0.6) yaprak(x, sx + Math.sin(yk * 1.7 + n) * 0.2, yk, 0.16, (yk * 3) % 2 ? 0.8 : -0.8);
    }
    x.globalAlpha = 1;
  }

  // 5) Kaya duvarlar: kenar payı yuvarlatılmış taş bloklar, üstte yosun/çimen, gölge ve parıltı
  for (let j = 0; j < Y; j++) for (let i = 0; i < G; i++) {
    if (!dolu(h, i, j)) continue;
    x.fillStyle = r['--a-kaya']; x.fillRect(i, j, 1.01, 1.01);
    // taş öbekleri
    for (let k = 0; k < 3; k++) {
      const tx = i + 0.15 + rnd(i, j, k) * 0.7, ty = j + 0.15 + rnd(j, i, k + 3) * 0.7, tr = 0.12 + rnd(i, j, k + 6) * 0.12;
      x.fillStyle = r['--a-kaya-2']; x.globalAlpha = 0.55; x.beginPath(); x.ellipse(tx, ty, tr * 1.3, tr, 0, 0, 7); x.fill();
      x.fillStyle = r['--a-magara']; x.globalAlpha = 0.25; x.beginPath(); x.ellipse(tx + 0.03, ty + 0.05, tr * 1.3, tr * 0.6, 0, 0, Math.PI); x.fill();
    }
    x.globalAlpha = 1;
    const ust = !dolu(h, i, j - 1), alt = !dolu(h, i, j + 1), sol = !dolu(h, i - 1, j), sag = !dolu(h, i + 1, j);
    x.fillStyle = r['--a-magara']; x.globalAlpha = 0.35;
    if (alt) x.fillRect(i, j + 0.86, 1.01, 0.14);
    if (sol) x.fillRect(i, j, 0.08, 1.01);
    if (sag) x.fillRect(i + 0.92, j, 0.08, 1.01);
    x.globalAlpha = 1;
    if (ust) {
      x.fillStyle = r['--a-kaya-2']; x.fillRect(i, j, 1.01, 0.18);
      if (tema !== 'magara' || rnd(i, j, 9) < 0.5) { // yosun/çimen şeridi, dalgalı alt kenar
        x.fillStyle = tema === 'kuru' ? r['--a-kurukok'] : r['--a-yosun'];
        x.beginPath(); x.moveTo(i, j - 0.02); x.lineTo(i + 1.01, j - 0.02);
        for (let s = 1; s >= 0; s -= 0.2) x.lineTo(i + s, j + 0.14 + rnd(i, j, s * 10) * 0.12);
        x.fill();
      }
    }
  }

  // 6) Süsler: üst yüzeyde çimen, çiçek, mantar, çalı, taş; tavan altında sarkıt ya da sarmaşık
  for (let j = 1; j < Y; j++) for (let i = 0; i < G; i++) {
    if (!dolu(h, i, j)) continue;
    const ustHucre = h.hucre[j - 1][i];
    if (ustHucre === ' ' && !dolu(h, i, j - 1)) {
      const s = rnd(i, j, 21);
      if (tema !== 'magara') cimen(x, i, j, r[tema === 'kuru' ? '--a-kurukok' : '--a-yosun'], i * 31 + j);
      if (tema === 'orman') {
        if (s < 0.18) cicek(x, i + 0.3 + rnd(i, j, 1) * 0.4, j, r['--a-cicek'], r['--a-bag-2']);
        else if (s < 0.28) mantar(x, i + 0.5, j, r['--a-mantar']);
        else if (s < 0.36) cali(x, i + 0.5, j, r['--a-yaprak'], r['--a-yaprak-2']);
      } else if (tema === 'kuru') {
        if (s < 0.14) { x.strokeStyle = r['--a-kurukok']; agacCiz(x, i + 0.5, j, 0.55, -Math.PI / 2 + (rnd(i, j, 2) - 0.5) * 0.3, 3, 0.07, i + j * 24); }
        else if (s < 0.26) cakil(x, i, j, r);
      } else {
        if (s < 0.2) { // dikit
          x.fillStyle = r['--a-kaya-2']; const l = 0.3 + rnd(i, j, 3) * 0.4;
          x.beginPath(); x.moveTo(i + 0.3, j); x.quadraticCurveTo(i + 0.45, j - l * 0.6, i + 0.5, j - l); x.quadraticCurveTo(i + 0.55, j - l * 0.6, i + 0.7, j); x.fill();
        } else if (s < 0.3) kristal(x, i + 0.5, j, r['--a-bag-3']);
        else if (s < 0.38) mantar(x, i + 0.5, j, r['--a-bag-3']);
      }
    }
    // tavan: altı boşsa
    if (j + 1 < Y && !dolu(h, i, j + 1) && h.hucre[j + 1][i] === ' ') {
      const s = rnd(i, j, 41);
      if (tema === 'orman' && s < 0.35) sarmasik(x, i + 0.2 + rnd(i, j, 4) * 0.6, j + 1, 0.6 + rnd(i, j, 5) * 1.4, r);
      else if (tema !== 'orman' && s < 0.5) sarkit(x, i + 0.2 + rnd(i, j, 6) * 0.6, j + 1, 0.25 + rnd(i, j, 7) * 0.55, r);
      else if (tema === 'kuru' && s < 0.7) kok(x, i + 0.5, j + 1, r);
    }
  }
}

/** Çıplak ağaç: dallanan çizgiler (özyinelemeli) */
function agacCiz(x: CanvasRenderingContext2D, ax: number, ay: number, boy: number, aci: number, derin: number, kalin: number, tohum: number) {
  if (derin <= 0 || boy < 0.08) return;
  const bx = ax + Math.cos(aci) * boy, by = ay + Math.sin(aci) * boy;
  x.lineWidth = kalin; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke();
  const n = 2 + (rnd(tohum, derin) < 0.4 ? 1 : 0);
  for (let k = 0; k < n; k++) agacCiz(x, bx, by, boy * (0.62 + rnd(tohum, derin, k) * 0.15), aci + (k - (n - 1) / 2) * 0.55 + (rnd(tohum, k, derin) - 0.5) * 0.3, derin - 1, kalin * 0.68, tohum * 3 + k + 1);
}

function yaprak(x: CanvasRenderingContext2D, cx: number, cy: number, b: number, aci: number) {
  x.save(); x.translate(cx, cy); x.rotate(aci);
  x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(b * 0.6, -b * 0.5, b * 1.4, 0); x.quadraticCurveTo(b * 0.6, b * 0.5, 0, 0); x.fill();
  x.restore();
}

function cimen(x: CanvasRenderingContext2D, i: number, j: number, renk: string, t: number) {
  x.strokeStyle = renk; x.lineWidth = 0.035;
  for (let k = 0; k < 6; k++) {
    const gx = i + 0.08 + k * 0.16 + rnd(t, k) * 0.06, l = 0.1 + rnd(t, k, 1) * 0.16, e = (rnd(t, k, 2) - 0.5) * 0.12;
    x.beginPath(); x.moveTo(gx, j + 0.02); x.quadraticCurveTo(gx + e * 0.3, j - l * 0.6, gx + e, j - l); x.stroke();
  }
}

function cicek(x: CanvasRenderingContext2D, cx: number, j: number, renk: string, orta: string) {
  x.strokeStyle = '#3E8A4A'; x.lineWidth = 0.035; x.beginPath(); x.moveTo(cx, j); x.lineTo(cx, j - 0.3); x.stroke();
  x.fillStyle = renk;
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; x.beginPath(); x.arc(cx + Math.cos(a) * 0.07, j - 0.33 + Math.sin(a) * 0.07, 0.055, 0, 7); x.fill(); }
  x.fillStyle = orta; x.beginPath(); x.arc(cx, j - 0.33, 0.04, 0, 7); x.fill();
}

function mantar(x: CanvasRenderingContext2D, cx: number, j: number, renk: string) {
  x.fillStyle = '#EFE3CF'; x.beginPath(); x.roundRect(cx - 0.05, j - 0.2, 0.1, 0.2, 0.03); x.fill();
  x.fillStyle = renk; x.beginPath(); x.ellipse(cx, j - 0.2, 0.17, 0.12, 0, Math.PI, 0); x.fill();
  x.fillStyle = '#FFFFFF'; x.globalAlpha = 0.85;
  x.beginPath(); x.arc(cx - 0.07, j - 0.25, 0.025, 0, 7); x.arc(cx + 0.05, j - 0.28, 0.03, 0, 7); x.fill(); x.globalAlpha = 1;
}

function cali(x: CanvasRenderingContext2D, cx: number, j: number, a: string, b: string) {
  x.fillStyle = b; x.beginPath(); x.arc(cx - 0.18, j - 0.12, 0.17, 0, 7); x.arc(cx + 0.18, j - 0.12, 0.17, 0, 7); x.fill();
  x.fillStyle = a; x.beginPath(); x.arc(cx, j - 0.2, 0.22, 0, 7); x.fill();
  x.fillStyle = '#FFFFFF'; x.globalAlpha = 0.18; x.beginPath(); x.arc(cx - 0.06, j - 0.28, 0.08, 0, 7); x.fill(); x.globalAlpha = 1;
}

function cakil(x: CanvasRenderingContext2D, i: number, j: number, r: R) {
  x.fillStyle = r['--a-kaya-2'];
  x.beginPath(); x.ellipse(i + 0.35, j - 0.06, 0.13, 0.08, 0, 0, 7); x.ellipse(i + 0.58, j - 0.05, 0.09, 0.06, 0, 0, 7); x.fill();
}

function kristal(x: CanvasRenderingContext2D, cx: number, j: number, renk: string) {
  x.fillStyle = renk;
  for (const [o, l] of [[-0.12, 0.3], [0, 0.45], [0.12, 0.25]]) {
    x.globalAlpha = 0.9; x.beginPath(); x.moveTo(cx + o - 0.06, j); x.lineTo(cx + o, j - l); x.lineTo(cx + o + 0.06, j); x.fill();
    x.fillStyle = '#FFFFFF'; x.globalAlpha = 0.5; x.beginPath(); x.moveTo(cx + o - 0.02, j - 0.04); x.lineTo(cx + o, j - l + 0.04); x.lineTo(cx + o + 0.005, j - 0.04); x.fill();
    x.fillStyle = renk;
  }
  x.globalAlpha = 1;
}

function sarkit(x: CanvasRenderingContext2D, cx: number, j: number, l: number, r: R) {
  x.fillStyle = r['--a-kaya'];
  x.beginPath(); x.moveTo(cx - 0.14, j - 0.02); x.quadraticCurveTo(cx - 0.04, j + l * 0.5, cx, j + l); x.quadraticCurveTo(cx + 0.04, j + l * 0.5, cx + 0.14, j - 0.02); x.fill();
  x.fillStyle = r['--a-kaya-2']; x.globalAlpha = 0.6;
  x.beginPath(); x.moveTo(cx - 0.08, j); x.quadraticCurveTo(cx - 0.03, j + l * 0.4, cx - 0.01, j + l * 0.8); x.lineTo(cx - 0.02, j); x.fill(); x.globalAlpha = 1;
}

function sarmasik(x: CanvasRenderingContext2D, cx: number, j: number, l: number, r: R) {
  x.strokeStyle = r['--a-yaprak-2']; x.lineWidth = 0.045;
  x.beginPath(); x.moveTo(cx, j);
  for (let y = 0; y <= l; y += 0.1) x.lineTo(cx + Math.sin(y * 4 + cx) * 0.07, j + y);
  x.stroke();
  x.fillStyle = r['--a-yaprak'];
  for (let y = 0.15; y <= l; y += 0.22) yaprak(x, cx + Math.sin(y * 4 + cx) * 0.07, j + y, 0.11, (Math.round(y * 10) % 2 ? 0.6 : Math.PI - 0.6));
}

function kok(x: CanvasRenderingContext2D, cx: number, j: number, r: R) {
  x.strokeStyle = r['--a-kurukok']; x.lineWidth = 0.05;
  x.beginPath(); x.moveTo(cx, j); x.quadraticCurveTo(cx + 0.15, j + 0.25, cx - 0.05, j + 0.5); x.stroke();
  x.lineWidth = 0.03; x.beginPath(); x.moveTo(cx + 0.06, j + 0.15); x.quadraticCurveTo(cx + 0.25, j + 0.25, cx + 0.22, j + 0.4); x.stroke();
}

/** Canlı katman: ateşböcekleri, düşen yaprak/kül, damlalar ve ışık hüzmeleri (zamanla oynar, durum tutmaz) */
export function canliCiz(x: CanvasRenderingContext2D, h: Hazir, r: R, tema: Tema, zaman: number) {
  const G = h.g, Y = h.y, s = zaman / 1000;
  if (tema !== 'magara') { // ışık hüzmeleri
    x.save(); x.globalAlpha = tema === 'orman' ? 0.07 : 0.05; x.fillStyle = r['--a-bocek'];
    for (let n = 0; n < 3; n++) {
      const bx = 3 + n * 7 + Math.sin(s * 0.2 + n) * 0.6;
      x.beginPath(); x.moveTo(bx, 0); x.lineTo(bx + 1.2, 0); x.lineTo(bx + 4.5, Y); x.lineTo(bx + 2.5, Y); x.fill();
    }
    x.restore();
  }
  // ateşböcekleri / mağarada parıltılar
  for (let n = 0; n < 14; n++) {
    const px = (rnd(n, 61) * G + Math.sin(s * (0.3 + rnd(n, 62) * 0.4) + n) * 1.2 + G) % G;
    const py = 1.5 + rnd(n, 63) * (Y - 3) + Math.cos(s * (0.4 + rnd(n, 64) * 0.3) + n * 2) * 0.8;
    const p = 0.4 + 0.6 * Math.max(0, Math.sin(s * 2 + n * 1.7));
    const renk = tema === 'magara' ? r['--a-bag-3'] : r['--a-bocek'];
    const g = x.createRadialGradient(px, py, 0, px, py, 0.35);
    g.addColorStop(0, renk); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.globalAlpha = 0.5 * p; x.fillStyle = g; x.fillRect(px - 0.35, py - 0.35, 0.7, 0.7);
    x.globalAlpha = 0.9 * p; x.fillStyle = renk; x.beginPath(); x.arc(px, py, 0.04, 0, 7); x.fill();
  }
  x.globalAlpha = 1;
  if (tema === 'orman' || tema === 'kuru') { // süzülen yapraklar
    for (let n = 0; n < 8; n++) {
      const per = 9 + rnd(n, 71) * 6, f = ((s + rnd(n, 72) * per) % per) / per;
      const px = rnd(n, 73) * G + Math.sin(f * 12 + n) * 0.8, py = -0.5 + f * (Y + 1);
      x.fillStyle = tema === 'orman' ? r['--a-yaprak'] : r['--a-ahsap'];
      x.globalAlpha = 0.75; yaprak(x, px, py, 0.14, f * 9 + n); x.globalAlpha = 1;
    }
  } else { // tavandan damlayan su
    for (let n = 0; n < 6; n++) {
      const per = 2.5 + rnd(n, 81) * 3, f = ((s + rnd(n, 82) * per) % per) / per;
      const px = Math.floor(rnd(n, 83) * (G - 2)) + 1.5;
      let tavan = 0; while (tavan < Y - 1 && dolu(h, Math.floor(px), tavan)) tavan++;
      x.fillStyle = r['--a-su']; x.globalAlpha = 0.7;
      x.beginPath(); x.ellipse(px, tavan + 0.1 + f * f * 6, 0.035, 0.06, 0, 0, 7); x.fill(); x.globalAlpha = 1;
    }
  }
}
