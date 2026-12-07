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

/** Durağan katman önbelleği: aynı bölüm için en çok iki ölçek (en son kullanılan önde) */
const katmanlar: { tuval: HTMLCanvasElement; K: number; temel: string }[] = [];
let bekleyen = { K: 0, sayac: 0 };
const DOKUNMATIK = typeof window !== 'undefined' && (navigator.maxTouchPoints > 0 || 'ontouchstart' in window);

/** Işıltı (ateşböceği halesi) hazır görseli: her karede onlarca radial gradient üretmek yerine renk başına bir kez çizilir */
const isiltiBellek = new Map<string, HTMLCanvasElement>();
function isilti(renk: string) {
  let t = isiltiBellek.get(renk);
  if (!t) {
    t = document.createElement('canvas'); t.width = t.height = 32;
    const c = t.getContext('2d');
    if (c) { const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, renk); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); }
    isiltiBellek.set(renk, t);
  }
  return t;
}

export function temaBul(h: Hazir, sira: number): Tema {
  const t = (h.bolum as { tema?: Tema }).tema;
  return t || (['orman', 'magara', 'kuru'] as Tema[])[sira % 3];
}

/** Durağan katman: bütün harita (h.g × h.y kare) pxKare piksel/kare çözünürlükle ekran dışı tuvale bir kez çizilir,
 * sonra çağıranın o anki dönüşümü altında dünya birimiyle (0,0 → h.g,h.y) kopyalanır (kamera kaydırma/yakınlaştırma). */
export function duraganCiz(x: CanvasRenderingContext2D, h: Hazir, r: R, tema: Tema, pxKare: number) {
  const k = duraganKatman(h, r, tema, pxKare);
  x.drawImage(k.tuval, 0, 0, h.g, h.y);
}

/** Durağan katmanın kendisi (paylaşılan önbellek): katmanlı çizimde arka plan tuvali bununla bir kez doldurulur,
 * her karede kopyalanmaz. `anahtar` içerik sürümüdür (bölüm/tema/çözünürlük/renk değişince değişir).
 * `pxKare` = dünya karesi başına cihaz pikseli; katman TAM bu ölçekte üretilir ki çizim sırasında 1:1 kopyalanabilsin
 * (ölçekli drawImage mobilde ~7 kat pahalı: bilinear yeniden örnekleme). Bu yüzden 16'lık basamağa yuvarlanmaz. */
export function duraganKatman(h: Hazir, r: R, tema: Tema, pxKare: number): { tuval: HTMLCanvasElement; K: number; anahtar: string } {
  // Piksel tavanı (bellek): dokunmatikte ~3 M (iOS tuval belleği sınırlı; iki katman saklanır), masaüstünde ~4,6 M
  const alanSinir = Math.floor(Math.sqrt((DOKUNMATIK ? 3000000 : 4600000) / (h.g * h.y)));
  const iste = Math.max(1, Math.min(Math.round(pxKare), alanSinir));
  const temel = [h.bolum.ad, tema, h.g, h.y, r['--a-gok'], r['--a-kaya'], r['--a-magara']].join('|');
  if (katmanlar.length && katmanlar[0].temel !== temel) { katmanlar.length = 0; bekleyen = { K: 0, sayac: 0 }; }
  const tam = katmanlar.find((k) => k.K === iste);
  if (tam) { katmanlar.splice(katmanlar.indexOf(tam), 1); katmanlar.unshift(tam); return { tuval: tam.tuval, K: tam.K, anahtar: temel }; }
  // TAKILMA ÖNLEMİ: katmanı baştan üretmek mobilde yüzlerce ms sürer (donma). Ölçek değişince (yakınlaşma 1 ↔ 1,15, uyarlanır
  // çözünürlük adımı) önce eldeki katman ölçekli kopyalanır; aynı ölçek ~0,5 sn (30 kare) istenmeye devam ederse o ölçekte
  // bir kez üretilir ve saklanır. En çok iki ölçek saklanır: iki dinlenme yakınlaşması arasında gidip gelmek yeniden üretmez.
  const elde = katmanlar[0];
  if (elde) {
    if (bekleyen.K !== iste) bekleyen = { K: iste, sayac: 0 };
    if (++bekleyen.sayac < 30) return { tuval: elde.tuval, K: elde.K, anahtar: temel };
  }
  const t = document.createElement('canvas');
  t.width = Math.ceil(h.g * iste); t.height = Math.ceil(h.y * iste);
  const c = t.getContext('2d', { alpha: false });
  if (c) { c.setTransform(t.width / h.g, 0, 0, t.height / h.y, 0, 0); c.lineJoin = 'round'; c.lineCap = 'round'; ciz(c, h, r, tema); }
  katmanlar.unshift({ tuval: t, K: iste, temel });
  if (katmanlar.length > 2) { const at = katmanlar.pop()!; at.tuval.width = at.tuval.height = 0; } // belleği hemen bırak
  bekleyen = { K: 0, sayac: 0 };
  return { tuval: t, K: iste, anahtar: temel };
}

function ciz(x: CanvasRenderingContext2D, h: Hazir, r: R, tema: Tema) {
  const G = h.g, Y = h.y;
  // 1) Gök / mağara derinliği
  const gr = x.createLinearGradient(0, 0, 0, Y);
  gr.addColorStop(0, tema === 'magara' ? r['--a-magara'] : r['--a-gok']);
  gr.addColorStop(1, tema === 'magara' ? r['--a-magara-2'] : r['--a-gok-2']);
  x.fillStyle = gr; x.fillRect(0, 0, G, Y);

  if (tema !== 'magara') { // yıldız tozları
    x.fillStyle = r['--a-bocek'];
    for (let n = 0; n < 40; n++) { x.globalAlpha = 0.15 + rnd(n, 7) * 0.35; x.beginPath(); x.arc(rnd(n, 1) * G, rnd(n, 2) * Y * 0.5, 0.03 + rnd(n, 3) * 0.04, 0, 7); x.fill(); }
    x.globalAlpha = 1;
  }

  // 2) Uzak katmanlar: iki sıra sırt (en uzak en soluk), üstünde silüetler
  for (const [kat, al, taban, gen, faz] of [[0, 0.3, 0.42, 1.6, 0], [1, 0.5, 0.58, 1.1, 3]] as const) {
    x.fillStyle = r['--a-uzak']; x.globalAlpha = al;
    const sirt = (i: number) => Y * taban + Math.sin(i * 0.31 + faz) * gen + Math.sin(i * 0.93 + faz * 2) * gen * 0.4 + Math.sin(i * 2.1 + faz) * 0.12;
    x.beginPath(); x.moveTo(0, Y);
    for (let i = 0; i <= G; i += 0.25) x.lineTo(i, sirt(i));
    x.lineTo(G, Y); x.fill();
    const adet = Math.round(G * (kat ? 0.6 : 0.9));
    for (let n = 0; n < adet; n++) {
      const ax = rnd(n, 21, kat) * G, ay = sirt(ax) + 0.15, b = (kat ? 1.4 : 0.9) + rnd(n, 22, kat) * (kat ? 1.6 : 1);
      if (tema === 'orman') { // katmanlı çam
        for (let k = 0; k < 3; k++) { const w = b * (0.5 - k * 0.12), yy = ay - k * b * 0.45; x.beginPath(); x.moveTo(ax, yy - b * 0.75); x.lineTo(ax - w, yy); x.lineTo(ax + w, yy); x.fill(); }
      } else if (tema === 'kuru') { x.strokeStyle = r['--a-uzak']; agacCiz(x, ax, ay, b * 0.55, -Math.PI / 2, 4, 0.1 + kat * 0.04, n + kat * 99); }
      else { // mağarada sütun/sarkıt silüeti
        const w = 0.4 + rnd(n, 12, kat) * 0.8, l = 1.5 + rnd(n, 13, kat) * (Y * 0.3);
        x.beginPath(); x.moveTo(ax - w, 0); x.quadraticCurveTo(ax - w * 0.2, l * 0.6, ax, l); x.quadraticCurveTo(ax + w * 0.2, l * 0.6, ax + w, 0); x.fill();
      }
    }
  }
  // sis bandı (derinlik)
  const sis = x.createLinearGradient(0, Y * 0.45, 0, Y * 0.8);
  sis.addColorStop(0, 'rgba(255,255,255,0)'); sis.addColorStop(0.5, 'rgba(255,255,255,0.06)'); sis.addColorStop(1, 'rgba(255,255,255,0)');
  x.globalAlpha = 1; x.fillStyle = sis; x.fillRect(0, Y * 0.45, G, Y * 0.35);

  // 3) Orta katman: daha koyu, daha büyük (derinlik)
  x.strokeStyle = r['--a-kurukok'];
  x.globalAlpha = 0.45;
  const ortaAdet = Math.max(4, Math.round(G / 4));
  for (let n = 0; n < ortaAdet; n++) {
    const ax = 1 + rnd(n, 31) * (G - 2), boy = 2.5 + rnd(n, 32) * 2.5;
    if (tema === 'orman') { // yuvarlak taçlı ağaç, gövde dallı
      x.fillStyle = r['--a-kurukok'];
      x.beginPath(); x.moveTo(ax - 0.22, Y); x.quadraticCurveTo(ax - 0.1, Y - boy * 0.5, ax - 0.1, Y - boy); x.lineTo(ax + 0.1, Y - boy); x.quadraticCurveTo(ax + 0.1, Y - boy * 0.5, ax + 0.22, Y); x.fill();
      x.fillStyle = r['--a-yaprak-2'];
      for (let k = 0; k < 7; k++) { x.beginPath(); x.arc(ax + (rnd(n, k, 1) - 0.5) * 2.2, Y - boy - rnd(n, k, 2) * 1.5, 0.7 + rnd(n, k, 3) * 0.6, 0, 7); x.fill(); }
      x.fillStyle = r['--a-yaprak']; x.globalAlpha = 0.25;
      for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(ax - 0.3 + (rnd(n, k, 5) - 0.5) * 1.2, Y - boy - 0.6 - rnd(n, k, 6), 0.45, 0, 7); x.fill(); }
      x.globalAlpha = 0.45;
    } else if (tema === 'kuru') agacCiz(x, ax, Y, boy * 0.5, -Math.PI / 2, 5, 0.22, n + 40);
    else { // kristal öbekleri
      x.fillStyle = r['--a-bag-3']; x.globalAlpha = 0.25;
      for (let k = 0; k < 3; k++) { const kx = ax + k * 0.35, kl = 0.6 + rnd(n, k, 4) * 0.9; x.beginPath(); x.moveTo(kx - 0.15, Y - 1); x.lineTo(kx, Y - 1 - kl); x.lineTo(kx + 0.15, Y - 1); x.fill(); }
      x.globalAlpha = 0.45;
    }
  }
  x.globalAlpha = 1;

  // 4) Arka duvar (oynanan alanın arkası): yumuşak taş örgü, temaya göre saydam
  x.globalAlpha = tema === 'magara' ? 0.45 : 0.1;
  for (let j = 0; j < Y; j++) for (let i = 0; i < G; i++) {
    if (dolu(h, i, j)) continue;
    x.fillStyle = rnd(i, j, 5) < 0.5 ? r['--a-magara-2'] : r['--a-magara'];
    x.beginPath(); x.roundRect(i + 0.06, j + 0.06, 0.88, 0.88, 0.18); x.fill();
  }
  x.globalAlpha = 1;
  if (tema === 'kuru') { // ay ve hâlesi
    const mx = G * 0.75, my = Math.min(3, Y * 0.2);
    const ay = x.createRadialGradient(mx, my, 0.2, mx, my, 4);
    ay.addColorStop(0, r['--a-bocek']); ay.addColorStop(0.25, r['--a-bocek']); ay.addColorStop(0.27, 'rgba(255,255,255,0.12)'); ay.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = ay; x.fillRect(mx - 5, my - 5, 10, 10);
    x.fillStyle = r['--a-uzak']; x.globalAlpha = 0.12; x.beginPath(); x.arc(mx - 0.25, my - 0.1, 0.1, 0, 7); x.arc(mx + 0.2, my + 0.25, 0.06, 0, 7); x.fill(); x.globalAlpha = 1;
  }
  if (tema === 'orman') { // arka planda sarmaşıklar
    x.strokeStyle = r['--a-yaprak-2']; x.lineWidth = 0.06; x.globalAlpha = 0.6;
    for (let n = 0; n < Math.round(G / 3.5); n++) {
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

  // 5) Kaya duvarlar: hücre başına iki-üç taş blok (harç çizgisi), eğimli kenar (pah), çatlak, benek; açık yüzlerde ışık/gölge
  for (let j = 0; j < Y; j++) for (let i = 0; i < G; i++) if (dolu(h, i, j)) kayaHucre(x, h, r, tema, i, j);

  // 5b) Sıvı havuzlarının yatağı: yüzeyin altı koyu havuz, tabanı kaya (arka plan aralardan görünmesin)
  for (let j = 0; j < Y; j++) for (let i = 0; i < G; i++) {
    const c = h.hucre[j][i];
    if (c !== 'L' && c !== 'W' && c !== 'Z') continue;
    x.fillStyle = r['--a-magara']; x.fillRect(i - 0.01, j + 0.25, 1.02, 0.76);
    x.fillStyle = r['--a-kaya']; x.fillRect(i - 0.01, j + 0.82, 1.02, 0.19);
    x.fillStyle = r['--a-kaya-2']; x.globalAlpha = 0.5; x.fillRect(i - 0.01, j + 0.82, 1.02, 0.05); x.globalAlpha = 1;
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

function kayaHucre(x: CanvasRenderingContext2D, h: Hazir, r: R, tema: Tema, i: number, j: number) {
  const ust = !dolu(h, i, j - 1), alt = !dolu(h, i, j + 1), sol = !dolu(h, i - 1, j), sag = !dolu(h, i + 1, j);
  const ic = !ust && !alt && !sol && !sag;
  x.fillStyle = r['--a-kaya']; x.fillRect(i, j, 1.01, 1.01);
  // derin iç kısım koyulaşır (kalın duvarlar düz renk görünmesin)
  if (ic) { x.fillStyle = r['--a-magara']; x.globalAlpha = 0.22; x.fillRect(i, j, 1.01, 1.01); x.globalAlpha = 1; }
  // taş bloklar: sıra kaydırmalı tuğla düzeni, her blok pahlı
  const kay = (j % 2) * 0.5;
  for (let sira = 0; sira < 2; sira++) {
    const y0 = j + sira * 0.5;
    for (let b = -1; b < 2; b++) {
      const x0 = i + b * 0.5 + (sira ? kay : 0.5 - kay) * 0.5 + 0.25 * sira, x1 = x0 + 0.5;
      const a0 = Math.max(i, x0), a1 = Math.min(i + 1, x1);
      if (a1 - a0 < 0.02) continue;
      const tn = rnd(Math.floor(x0 * 2), j * 2 + sira, 3);
      const p = 0.025;
      x.fillStyle = tn < 0.5 ? r['--a-kaya'] : r['--a-kaya-2']; x.globalAlpha = tn < 0.5 ? 1 : 0.45;
      x.beginPath(); x.roundRect(a0 + p, y0 + p, a1 - a0 - p * 2, 0.5 - p * 2, 0.07); x.fill();
      // pah: üst-sol açık, alt-sağ koyu
      x.globalAlpha = 0.22; x.fillStyle = '#FFFFFF'; x.fillRect(a0 + 0.05, y0 + p + 0.005, a1 - a0 - 0.1, 0.035);
      x.globalAlpha = 0.28; x.fillStyle = r['--a-magara']; x.fillRect(a0 + 0.05, y0 + 0.5 - p - 0.045, a1 - a0 - 0.1, 0.04);
      // benekler
      x.globalAlpha = 0.3;
      for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(a0 + 0.06 + rnd(i, j, sira * 9 + b * 3 + k) * (a1 - a0 - 0.12), y0 + 0.1 + rnd(j, i, sira * 9 + b * 3 + k) * 0.3, 0.012 + rnd(i, k, j) * 0.015, 0, 7); x.fill(); }
    }
  }
  x.globalAlpha = 1;
  // harç çizgileri
  x.strokeStyle = r['--a-magara']; x.globalAlpha = 0.35; x.lineWidth = 0.022;
  x.beginPath(); x.moveTo(i, j + 0.5); x.lineTo(i + 1, j + 0.5); x.stroke();
  // çatlak
  if (rnd(i, j, 77) < 0.22) {
    x.globalAlpha = 0.5; x.lineWidth = 0.018;
    let cx = i + 0.2 + rnd(i, j, 78) * 0.6, cy = j + 0.08 + rnd(i, j, 79) * 0.2;
    x.beginPath(); x.moveTo(cx, cy);
    for (let k = 0; k < 3; k++) { cx += (rnd(i, j, 80 + k) - 0.5) * 0.22; cy += 0.08 + rnd(j, i, 83 + k) * 0.1; x.lineTo(cx, cy); }
    x.stroke();
    x.strokeStyle = '#FFFFFF'; x.globalAlpha = 0.12; x.translate(0.015, 0.012); x.stroke(); x.translate(-0.015, -0.012);
  }
  x.globalAlpha = 1;
  // açık yüzler: yumuşak gölge (alt, yanlar), ışık (üst)
  if (alt) { const g = x.createLinearGradient(0, j + 0.7, 0, j + 1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, r['--a-magara']); x.globalAlpha = 0.6; x.fillStyle = g; x.fillRect(i, j + 0.7, 1.01, 0.31); }
  x.fillStyle = r['--a-magara']; x.globalAlpha = 0.3;
  if (sol) x.fillRect(i, j, 0.06, 1.01);
  if (sag) x.fillRect(i + 0.94, j, 0.06, 1.01);
  x.globalAlpha = 1;
  if (ust) {
    x.fillStyle = r['--a-kaya-2']; x.fillRect(i, j, 1.01, 0.16);
    x.fillStyle = '#FFFFFF'; x.globalAlpha = 0.25; x.fillRect(i, j + 0.005, 1.01, 0.035); x.globalAlpha = 1;
    if (tema !== 'magara' || rnd(i, j, 9) < 0.5) { // yosun/çimen şeridi, dalgalı alt kenar, uçta damla saçak
      x.fillStyle = tema === 'kuru' ? r['--a-kurukok'] : r['--a-yosun'];
      x.beginPath(); x.moveTo(i, j - 0.02); x.lineTo(i + 1.01, j - 0.02);
      for (let k = 10; k >= 0; k--) x.lineTo(i + k / 10, j + 0.12 + rnd(i * 11 + k, j, 4) * 0.1 + (k % 3 === 0 ? 0.06 : 0));
      x.fill();
      x.fillStyle = '#FFFFFF'; x.globalAlpha = 0.18; x.fillRect(i, j - 0.02, 1.01, 0.04); x.globalAlpha = 1;
      if (sol || sag) { x.fillStyle = tema === 'kuru' ? r['--a-kurukok'] : r['--a-yosun']; const ex = sol ? i + 0.04 : i + 0.96; x.beginPath(); x.ellipse(ex, j + 0.22, 0.05, 0.16, 0, 0, 7); x.fill(); }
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
  x.strokeStyle = '#3E8A4A'; x.lineWidth = 0.035; x.beginPath(); x.moveTo(cx, j); x.quadraticCurveTo(cx - 0.04, j - 0.15, cx, j - 0.3); x.stroke();
  x.fillStyle = '#3E8A4A'; yaprak(x, cx - 0.01, j - 0.1, 0.09, -2.6); yaprak(x, cx + 0.01, j - 0.16, 0.08, -0.5);
  x.fillStyle = renk;
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; x.beginPath(); x.arc(cx + Math.cos(a) * 0.07, j - 0.33 + Math.sin(a) * 0.07, 0.055, 0, 7); x.fill(); }
  x.fillStyle = orta; x.beginPath(); x.arc(cx, j - 0.33, 0.04, 0, 7); x.fill();
  x.fillStyle = '#FFFFFF'; x.globalAlpha = 0.6; x.beginPath(); x.arc(cx - 0.012, j - 0.342, 0.012, 0, 7); x.fill(); x.globalAlpha = 1;
}

function mantar(x: CanvasRenderingContext2D, cx: number, j: number, renk: string) {
  x.fillStyle = '#EFE3CF'; x.beginPath(); x.roundRect(cx - 0.05, j - 0.2, 0.1, 0.2, 0.03); x.fill();
  x.fillStyle = '#000000'; x.globalAlpha = 0.18; x.beginPath(); x.ellipse(cx, j, 0.16, 0.03, 0, 0, 7); x.fill(); x.globalAlpha = 1;
  x.fillStyle = renk; x.beginPath(); x.ellipse(cx, j - 0.2, 0.17, 0.12, 0, Math.PI, 0); x.fill();
  x.fillStyle = '#000000'; x.globalAlpha = 0.15; x.fillRect(cx - 0.17, j - 0.215, 0.34, 0.02); x.globalAlpha = 1;
  x.fillStyle = '#FFFFFF'; x.globalAlpha = 0.85;
  x.beginPath(); x.arc(cx - 0.07, j - 0.25, 0.025, 0, 7); x.arc(cx + 0.05, j - 0.28, 0.03, 0, 7); x.fill(); x.globalAlpha = 1;
}

function cali(x: CanvasRenderingContext2D, cx: number, j: number, a: string, b: string) {
  x.fillStyle = b; x.beginPath(); x.arc(cx - 0.18, j - 0.12, 0.17, 0, 7); x.arc(cx + 0.18, j - 0.12, 0.17, 0, 7); x.fill();
  x.fillStyle = a; x.beginPath(); x.arc(cx, j - 0.2, 0.22, 0, 7); x.fill();
  x.fillStyle = '#FFFFFF'; x.globalAlpha = 0.18; x.beginPath(); x.arc(cx - 0.06, j - 0.28, 0.08, 0, 7); x.fill(); x.globalAlpha = 1;
  x.fillStyle = '#D8394A'; // küçük meyveler
  for (const [o, y] of [[-0.12, 0.15], [0.1, 0.22], [0.2, 0.1]]) { x.beginPath(); x.arc(cx + o, j - y, 0.03, 0, 7); x.fill(); }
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
/** Kalite: düşük kademede (dokunmatik) ateşböceklerinin üçte biri çizilir */
export const cevreKalite = { dusuk: false };
/** Canlı katmanın haritaya bağlı, karelerce değişmeyen kısmı bölüm başına önbellekte:
 *  hüzme parçalarının kayada kesildiği yerler (0,1 kare adımlı kaymaya göre) ve damla tavanları. */
type HuzmeParca = { y0: number; y: number };
const canliBellek = new WeakMap<Hazir, { huzme: Map<number, HuzmeParca | null>; tavan: Map<number, number> }>();
function canliOnbellek(h: Hazir) {
  let b = canliBellek.get(h);
  if (!b) { b = { huzme: new Map(), tavan: new Map() }; canliBellek.set(h, b); }
  return b;
}

/** Işık hüzmeleri: eğik ışınlar boşlukta ilerler, ilk kayada kesilir (kaya gölge yapar).
 *  Özgün çizim her hüzme için createLinearGradient + gradyanlı stroke kullanıyordu; gradyanlı stroke mobilde en pahalı
 *  Canvas2D yollarından biri (ölçüm: 27 hüzme ≈ 5,6 ms'e karşı düz renkli dilimli çizim ≈ 1,4 ms). Aynı görüntü, ışının
 *  kendi boyu 6 eşit dilime bölünüp her dilim kendi sabit saydamlığıyla çizilerek elde edilir: dilim başına saydamlık
 *  farkı ≈ 0,013 — göze görünmez, animasyon (kayma) birebir korunur ve kare başına ayrılan katman/bellek yoktur. */
const HUZME_DILIM = 6;
function huzmeCiz(x: CanvasRenderingContext2D, h: Hazir, r: R, tema: Tema, s: number, ob: ReturnType<typeof canliOnbellek>) {
  const G = h.g, Y = h.y, egim = 3.3 / Y;
  x.save(); x.lineCap = 'butt'; x.lineWidth = 0.17;
  for (let n = 0, sayi = Math.max(3, Math.round(G / 8)); n < sayi; n++) {
    const kayma = Math.sin(s * 0.2 + n) * 0.6, bx = 3 + n * 7.3 + kayma;
    const q = Math.round(kayma * 10); // kesim noktaları 0,1 kare adımlı kaymayla önbellekten (görünür fark yok)
    for (let k = 0; k < 9; k++) {
      const x0 = bx + k * 0.16 + k * 0.02;
      const anah = ((n * 16 + k) * 64 + q + 32) * 2 + (tema === 'orman' ? 1 : 0);
      let pr = ob.huzme.get(anah);
      if (pr === undefined) {
        const xq = 3 + n * 7.3 + q / 10 + k * 0.16 + k * 0.02;
        let y = 0;
        while (y < Y && h.hucre[Math.floor(y)]?.[Math.floor(xq + y * egim)] === '#') y += 0.1; // tavandan içeri gir
        const y0 = y;
        while (y < Y) { const c = h.hucre[Math.floor(y)]?.[Math.floor(xq + y * egim)]; if (c === undefined || c === '#') break; y += 0.1; }
        pr = y - y0 < 0.2 ? null : { y0, y };
        ob.huzme.set(anah, pr);
      }
      if (!pr) continue;
      const a0 = (tema === 'orman' ? 0.08 : 0.06) * (1 - Math.abs(k - 4) / 6);
      const boy = pr.y - pr.y0, dil = boy / HUZME_DILIM;
      for (let d = 0; d < HUZME_DILIM; d++) {
        const ya = pr.y0 + d * dil, yb = ya + dil, aa = a0 * (1 - d / HUZME_DILIM);
        x.strokeStyle = `rgba(255,250,200,${aa.toFixed(4)})`;
        x.beginPath(); x.moveTo(x0 + ya * egim, ya); x.lineTo(x0 + yb * egim, yb); x.stroke();
      }
    }
  }
  x.restore();
}

export function canliCiz(x: CanvasRenderingContext2D, h: Hazir, r: R, tema: Tema, zaman: number) {
  const G = h.g, Y = h.y, s = zaman / 1000, ob = canliOnbellek(h);
  if (tema !== 'magara') huzmeCiz(x, h, r, tema, s, ob);
  // ateşböcekleri / mağarada parıltılar
  for (let n = 0, son = Math.round(G * 0.6), adimN = cevreKalite.dusuk ? 3 : 1; n < son; n += adimN) {
    const px = (rnd(n, 61) * G + Math.sin(s * (0.3 + rnd(n, 62) * 0.4) + n) * 1.2 + G) % G;
    const py = 1.5 + rnd(n, 63) * (Y - 3) + Math.cos(s * (0.4 + rnd(n, 64) * 0.3) + n * 2) * 0.8;
    const p = 0.4 + 0.6 * Math.max(0, Math.sin(s * 2 + n * 1.7));
    const renk = tema === 'magara' ? r['--a-bag-3'] : r['--a-bocek'];
    x.globalAlpha = 0.5 * p; x.drawImage(isilti(renk), px - 0.35, py - 0.35, 0.7, 0.7);
    x.globalAlpha = 0.9 * p; x.fillStyle = renk; x.beginPath(); x.arc(px, py, 0.04, 0, 7); x.fill();
  }
  x.globalAlpha = 1;
  if (tema === 'orman' || tema === 'kuru') { // süzülen yapraklar
    for (let n = 0, son = Math.round(G / 3); n < son; n++) {
      const per = 9 + rnd(n, 71) * 6, f = ((s + rnd(n, 72) * per) % per) / per;
      const px = rnd(n, 73) * G + Math.sin(f * 12 + n) * 0.8, py = -0.5 + f * (Y + 1);
      x.fillStyle = tema === 'orman' ? r['--a-yaprak'] : r['--a-ahsap'];
      x.globalAlpha = 0.75 * Math.min(1, f * 6, (1 - f) * 6); yaprak(x, px, py, 0.14, f * 9 + n); x.globalAlpha = 1;
    }
  } else { // tavandan damlayan su
    for (let n = 0, son = Math.round(G / 4); n < son; n++) {
      const per = 2.5 + rnd(n, 81) * 3, f = ((s + rnd(n, 82) * per) % per) / per;
      const px = Math.floor(rnd(n, 83) * (G - 2)) + 1.5;
      let tavan = ob.tavan.get(n);
      if (tavan === undefined) { tavan = 0; while (tavan < Y - 1 && dolu(h, Math.floor(px), tavan)) tavan++; ob.tavan.set(n, tavan); }
      x.fillStyle = r['--a-su']; x.globalAlpha = 0.7;
      x.beginPath(); x.ellipse(px, tavan + 0.1 + f * f * 6, 0.035, 0.06, 0, 0, 7); x.fill(); x.globalAlpha = 1;
    }
  }
}
