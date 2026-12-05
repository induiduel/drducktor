/**
 * Ateş ve Su — karakter çizimleri (Dr. Ducktor, Kor, Damla, Vak, Kâhin Lili).
 * Sözleşme `atesSuCizOrtak.ts`: 100 birimlik kutu, orijin ayak ortası, yukarı negatif y, animasyon yalnız `o.t`.
 * Yön (aynalama) çağıranın işidir; çiziciler hep sağa bakar.
 */
import { type Cizici, type CizOpt, dikey, elips as elips0, golge, hale, kirp, yol as yol0 } from './atesSuCizOrtak';

/** Ortak yardımcılar dolguyu string tipler; tuval gradyanı da kabul ettiği için burada genişletilir. */
type Dolgu = string | CanvasGradient;
const yol = (x: CanvasRenderingContext2D, d: string, dolgu?: Dolgu, cizgi?: string, kalin = 2) =>
  yol0(x, d, dolgu as string | undefined, cizgi, kalin);
const elips = (x: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, dolgu?: Dolgu, cizgi?: string, kalin = 2, aci = 0) =>
  elips0(x, cx, cy, rx, ry, dolgu as string | undefined, cizgi, kalin, aci);

export const DUCKTOR_IFADELER = ['kibirli', 'kahkaha', 'kizgin', 'uzgun', 'iyi'] as const;
type DucktorIfade = (typeof DUCKTOR_IFADELER)[number];

const PALET = {
  tuy: '#fbf6ea', tuyGolge: '#dcd2bd', tuyKoyu: '#b9ac92',
  turuncu: '#ff9a2e', turuncuKoyu: '#d8661a', gaga: '#ffb03a',
  gumus: '#e4e8ee', gumusKoyu: '#9aa3b0',
  mor: '#4a2c86', morAcik: '#6b46b8', morKoyu: '#2a1756',
  altin: '#f2c14e', altinKoyu: '#a87412', pirinc: '#c9913a',
  kirmizi: '#e0384a', yesil: '#7dff6a', sicakAltin: '#ffd76a',
  hat: '#2b1d14', gozBeyaz: '#ffffff', gozBebek: '#1b1420',
  civciv: '#ffd93d', civcivKoyu: '#e8a91a',
  kurbaga: '#6fae4a', kurbagaAcik: '#a9d77a', kurbagaKoyu: '#3f6e2a', sigil: '#4f8a35',
  sal: '#b5475a', salKoyu: '#7a2638', salAcik: '#e0a35a',
  ahsap: '#8a5a2e', ahsapKoyu: '#5a3818', kristal: '#7ef3ff',
};

const renkVar = (o: CizOpt, j: string, yedek: string) => {
  const r = o.renk?.(j);
  return r && r.trim() ? r.trim() : yedek;
};

type N = [number, number];
const sn = Math.sin;

/** Kalın, çerçeveli uzuv (kol/kanat kolu): S→E→H */
function uzuv(x: CanvasRenderingContext2D, pts: N[], kalin: number, renk: string, hat: string) {
  x.save();
  x.lineCap = 'round'; x.lineJoin = 'round';
  x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) x.lineTo(p[0], p[1]);
  x.strokeStyle = hat; x.lineWidth = kalin + 4.5; x.stroke();
  x.strokeStyle = renk; x.lineWidth = kalin; x.stroke();
  x.restore();
}

function eklem(S: N, a1: number, l1: number, a2: number, l2: number): [N, N, N] {
  const E: N = [S[0] + Math.cos(a1) * l1, S[1] + Math.sin(a1) * l1];
  const H: N = [E[0] + Math.cos(a2) * l2, E[1] + Math.sin(a2) * l2];
  return [S, E, H];
}

/** Göz: beyaz + bebek + parıltı; kapalıysa yay */
function goz(x: CanvasRenderingContext2D, cx: number, cy: number, r: number, bx: number, by: number, kapali: boolean, hat: string) {
  if (kapali) {
    x.save(); x.strokeStyle = hat; x.lineWidth = 1.6; x.lineCap = 'round';
    x.beginPath(); x.arc(cx, cy - r * 0.3, r * 0.9, 0.25 * Math.PI, 0.75 * Math.PI); x.stroke(); x.restore();
    return;
  }
  elips(x, cx, cy, r, r * 1.08, PALET.gozBeyaz, hat, 1.3);
  elips(x, cx + bx, cy + by, r * 0.58, r * 0.62, PALET.gozBebek);
  elips(x, cx + bx - r * 0.2, cy + by - r * 0.25, r * 0.2, r * 0.2, '#fff');
}

// ───────────────────────── Dr. Ducktor ─────────────────────────

const ducktor: Cizici = (x, o) => {
  const t = o.t;
  const ifade: DucktorIfade = (DUCKTOR_IFADELER as readonly string[]).includes(o.ifade ?? '') ? (o.ifade as DucktorIfade) : 'kibirli';
  const P = PALET; const hat = P.hat;
  const nefes = 1 + 0.018 * sn(t * 2.1);
  const kah = ifade === 'kahkaha';
  const sars = kah ? sn(t * 22) * 0.8 : ifade === 'kizgin' ? sn(t * 31) * 0.5 : 0;
  const bas = ifade === 'uzgun' ? 3 : 0; // üzgünken baş öne düşer
  const sway = sn(t * 1.6) * 1.6;
  const iyi = ifade === 'iyi';

  x.save();
  golge(x, 30);

  // ── kuyruk tüyleri
  x.save(); x.translate(-26, -24); x.rotate(-0.35 + sn(t * 2) * 0.05);
  for (let i = 0; i < 3; i++) {
    x.save(); x.rotate(-0.35 + i * 0.3);
    yol(x, 'M0 0 C -6 -3 -14 -2 -18 -7 C -12 -9 -4 -6 2 -3 Z', i === 1 ? P.tuy : P.tuyGolge, hat, 1.8);
    x.restore();
  }
  x.restore();

  // ── geri kol (jest)
  let a1 = 2.35, a2 = 0.75;
  if (ifade === 'kahkaha') { a1 = -2.25 + sn(t * 11) * 0.08; a2 = -1.55 + sn(t * 11) * 0.2; }
  else if (ifade === 'kizgin') { a1 = 2.05; a2 = -0.9 + sn(t * 30) * 0.18; }
  else if (ifade === 'uzgun') { a1 = 1.72; a2 = 1.62; }
  else if (iyi) { a1 = 2.75 + sn(t * 2) * 0.05; a2 = 2.45; }
  const geri = eklem([-14, -55], a1, 15, a2, 13);
  uzuv(x, geri, 9, P.morKoyu, hat);
  const gh = geri[2];
  if (ifade === 'kizgin') elips(x, gh[0], gh[1], 5, 5, P.tuy, hat, 2); // yumruk
  else {
    x.save(); x.translate(gh[0], gh[1]); x.rotate(a2);
    yol(x, 'M-2 -4 C 4 -6 9 -4 11 -1 C 8 0 6 1 9 3 C 6 4 3 4 5 6 C 1 7 -3 5 -3 3 Z', P.tuy, hat, 1.8);
    x.restore();
  }

  // ── bacaklar ve perde ayaklar
  for (const fx of [-9, 8]) {
    yol(x, `M${fx - 1.5} -12 L${fx - 1.5} -2 L${fx + 1.5} -2 L${fx + 1.5} -12 Z`, P.turuncuKoyu, hat, 1.5);
    yol(x, `M${fx - 4} -1.5 C ${fx} -4 ${fx + 6} -4 ${fx + 11} -1 C ${fx + 10} 1.2 ${fx + 8} 0.5 ${fx + 7} 1.4 C ${fx + 5} 0.6 ${fx + 3} 1.5 ${fx + 1} 1 C ${fx - 1} 1.6 ${fx - 4} 1 ${fx - 4} -1.5 Z`,
      P.turuncu, hat, 1.8);
  }

  // ── gövde (nefesle dikey ölçek)
  x.save(); x.translate(0, -8); x.scale(1 / Math.sqrt(nefes), nefes); x.translate(0, 8);
  const govde = 'M2 -68 C 22 -68 31 -48 31 -30 C 31 -14 19 -8 1 -8 C -17 -8 -29 -14 -29 -30 C -29 -48 -18 -68 2 -68 Z';
  const gG = x.createRadialGradient(8, -44, 4, 0, -36, 36);
  gG.addColorStop(0, '#ffffff'); gG.addColorStop(0.6, P.tuy); gG.addColorStop(1, P.tuyGolge);
  yol(x, govde, gG, hat, 2.4);
  // göğüs tüy dokusu
  x.save(); x.strokeStyle = P.tuyKoyu; x.lineWidth = 1; x.globalAlpha = 0.6;
  for (const [cx, cy] of [[8, -46], [13, -40], [6, -36], [11, -30], [8, -22]] as N[]) { x.beginPath(); x.arc(cx, cy, 3, 0.2, Math.PI - 0.2); x.stroke(); }
  x.restore();

  // ── laboratuvar önlüğü (açık ön)
  const coatG = dikey(x, -64, -4, P.morAcik, P.mor, P.morKoyu);
  const sw = sway;
  yol(x, `M-4 -64 C -16 -64 -26 -56 -29 -44 C -32 -30 -33 -16 ${-35 + sw} -4 C -24 ${-1 + sw * 0.3} -10 -2 ${2 + sw * 0.5} -4 C 3 -16 2 -30 4 -42 L 2 -56 Z`, coatG, hat, 2.4);
  yol(x, `M17 -62 C 25 -58 30 -50 31 -40 C 33 -28 33 -16 ${35 + sw} -5 C 30 -3 25 -3 ${18 + sw * 0.5} -4 C 18 -16 17 -30 16 -42 L 15 -56 Z`, coatG, hat, 2.4);
  // önlük kıvrım çizgileri
  x.save(); x.strokeStyle = P.morKoyu; x.lineWidth = 1.2; x.lineCap = 'round';
  x.beginPath(); x.moveTo(-18, -40); x.quadraticCurveTo(-20 + sw * 0.4, -20, -22 + sw, -6); x.stroke();
  x.beginPath(); x.moveTo(26, -38); x.quadraticCurveTo(27, -20, 28 + sw, -6); x.stroke();
  x.restore();
  // yakalar
  yol(x, 'M2 -56 L 4 -42 L -6 -50 L -6 -62 Z', P.morAcik, hat, 1.8);
  yol(x, 'M15 -56 L 16 -44 L 22 -52 L 20 -61 Z', P.morAcik, hat, 1.8);
  // simya mührü (daire + üçgen) sol yakada
  x.save(); x.translate(-2, -53);
  hale(x, 0, 0, 7, P.altin, 0.25 + 0.1 * sn(t * 3));
  elips(x, 0, 0, 3.6, 3.6, undefined, P.altin, 1.2);
  yol(x, 'M0 -3.2 L 2.8 1.8 L -2.8 1.8 Z', undefined, P.altin, 1);
  elips(x, 0, 0.4, 0.8, 0.8, P.altin);
  x.restore();
  // göğüs cebi + kalemler + mini deney tüpü
  yol(x, 'M-17 -42 L -17 -51 L -15 -51 L -15 -42 Z', '#3a86ff', hat, 1.1);
  yol(x, 'M-14 -42 L -13.5 -50 L -11.5 -50 L -12 -42 Z', P.kirmizi, hat, 1.1);
  yol(x, 'M-21 -42 L -21 -50 C -21 -52 -18.5 -52 -18.5 -50 L -18.5 -42 Z', '#e8f6ff', hat, 1.1);
  yol(x, 'M-21 -45 L -21 -42 L -18.5 -42 L -18.5 -45 Z', iyi ? P.sicakAltin : P.yesil);
  yol(x, 'M-23 -43 L -10 -43 L -11 -33 L -22 -33 Z', P.mor, hat, 1.6);
  x.restore(); // nefes

  // ── papyon
  x.save(); x.translate(9, -63); x.rotate(sars * 0.02);
  yol(x, 'M0 0 L -7 -4 L -7 4 Z', P.kirmizi, hat, 1.6);
  yol(x, 'M0 0 L 7 -4 L 7 4 Z', P.kirmizi, hat, 1.6);
  elips(x, 0, 0, 2, 2.2, '#b81f30', hat, 1.2);
  x.restore();

  // ── baş
  x.save(); x.translate(sars * 0.6, bas); x.rotate(ifade === 'uzgun' ? 0.08 : kah ? -0.08 + sn(t * 22) * 0.02 : 0);
  const hx = 4, hy = -80;
  // tepe tüyleri (vahşi, gümüş)
  x.save(); x.translate(hx - 2, hy - 13);
  const tuyler: [number, string][] = [[-1.1, 'M0 0 C -6 -4 -10 -10 -9 -16 C -6 -11 -3 -8 2 -5'], [-0.5, 'M0 0 C -3 -6 -2 -13 2 -17 C 1 -11 3 -7 4 -3'],
    [0.1, 'M0 0 C 2 -7 7 -11 12 -12 C 8 -8 6 -5 4 0'], [0.6, 'M2 0 C 7 -3 12 -3 15 -7 C 13 -2 9 1 4 2'], [-0.8, 'M-2 1 C -9 0 -13 -4 -15 -8 C -10 -6 -6 -4 -1 -3']];
  for (const [i, d] of tuyler.map((v, k) => [k, v[1]] as [number, string])) {
    x.save(); x.rotate(sn(t * 2.5 + i * 1.3) * 0.06);
    yol(x, d + ' Z', i % 2 ? P.gumus : '#f6f8fb', P.gumusKoyu, 1.4);
    x.restore();
  }
  x.restore();
  const hG = x.createRadialGradient(hx + 4, hy - 6, 2, hx, hy, 18);
  hG.addColorStop(0, '#fff'); hG.addColorStop(0.7, P.tuy); hG.addColorStop(1, P.tuyGolge);
  elips(x, hx, hy, 15, 14.5, hG, hat, 2.4);
  // yanak (iyi / kahkaha)
  if (iyi || kah) { x.save(); x.globalAlpha = 0.45; elips(x, hx + 5, hy + 6, 3.5, 2.2, '#ff8aa0'); x.restore(); }
  if (ifade === 'kizgin') {
    // öfke kızarıklığı + kulaktan buhar
    x.save(); x.globalAlpha = 0.35 + 0.1 * sn(t * 8); elips(x, hx + 2, hy + 3, 11, 7, '#ff4a4a'); x.restore();
    for (let i = 0; i < 3; i++) {
      const p = (t * 1.2 + i * 0.33) % 1;
      x.save(); x.globalAlpha = 0.7 * (1 - p);
      elips(x, hx - 14 - p * 8, hy - 2 - p * 10, 2 + p * 3, 2 + p * 3, '#ffffff', '#9aa3b0', 1);
      x.restore();
    }
  }

  // gözlük-gözlük: alın gözlüğü (pirinç) + kayış
  x.save(); x.strokeStyle = '#4a3322'; x.lineWidth = 3.2; x.lineCap = 'round';
  x.beginPath(); x.moveTo(hx - 13.5, hy - 8); x.quadraticCurveTo(hx - 2, hy - 16, hx + 12.5, hy - 12); x.stroke(); x.restore();
  for (const gx of [hx + 1, hx + 10]) {
    const lG = x.createRadialGradient(gx - 1, hy - 15, 0.5, gx, hy - 14, 4.4);
    lG.addColorStop(0, '#d6fbff'); lG.addColorStop(1, '#3a7d8c');
    elips(x, gx, hy - 14, 4.4, 4, P.pirinc, hat, 1.6);
    elips(x, gx, hy - 14, 3.1, 2.8, lG);
    const p = (t * 0.6 + gx * 0.01) % 1; // parıltı
    x.save(); x.globalAlpha = 0.9 * (1 - p); elips(x, gx - 1.2, hy - 15.2, 1, 0.7, '#fff'); x.restore();
  }

  // gözler + kaşlar
  const kapali = kirp(t, 1) || (kah && sn(t * 22) > 0.2);
  const ex1 = hx + 3, ex2 = hx + 11, ey = hy - 1;
  const bak: N = ifade === 'uzgun' ? [0.6, 1.2] : ifade === 'kibirli' ? [1.3, -0.4] : [1, 0];
  if (kah) {
    // kapalı gülen gözler ^ ^
    x.save(); x.strokeStyle = hat; x.lineWidth = 1.7; x.lineCap = 'round';
    for (const exx of [ex1, ex2]) { x.beginPath(); x.moveTo(exx - 2.6, ey + 1); x.lineTo(exx, ey - 1.8); x.lineTo(exx + 2.6, ey + 1); x.stroke(); }
    x.restore();
  } else {
    goz(x, ex1, ey, 3.2, bak[0], bak[1], kapali, hat);
    goz(x, ex2, ey, 3.2, bak[0], bak[1], kapali, hat);
    // kibirli: göz kapakları yarı inik
    if (ifade === 'kibirli' && !kapali) {
      for (const exx of [ex1, ex2]) yol(x, `M${exx - 3.4} ${ey - 0.3} C ${exx - 3} ${ey - 4} ${exx + 3} ${ey - 4} ${exx + 3.4} ${ey - 0.3} Z`, P.tuyGolge, hat, 1);
    }
  }
  // gözlük (altın çerçeve)
  elips(x, ex1, ey, 4.6, 4.6, 'rgba(200,235,255,0.18)', P.altin, 1.5);
  elips(x, ex2, ey, 4.6, 4.6, 'rgba(200,235,255,0.18)', P.altin, 1.5);
  x.save(); x.strokeStyle = P.altin; x.lineWidth = 1.3;
  x.beginPath(); x.moveTo(ex1 + 4.4, ey - 1); x.quadraticCurveTo(hx + 7, ey - 3, ex2 - 4.4, ey - 1); x.stroke();
  x.beginPath(); x.moveTo(ex1 - 4.6, ey); x.lineTo(hx - 10, ey - 2); x.stroke();
  x.restore();
  // kaşlar (gri tüy)
  const kas: Record<DucktorIfade, [number, number, number, number]> = {
    // [iç uç dy, dış uç dy, iç x kayması, kalınlık]
    kibirli: [-1, -3, 0, 2.4], kahkaha: [-4, -3, 0, 2.4], kizgin: [1.5, -3.5, 0.5, 2.8], uzgun: [-4, 0, 0, 2.2], iyi: [-3.2, -2.6, 0, 2],
  };
  const [ki, kd, , kk] = kas[ifade];
  x.save(); x.strokeStyle = '#6f7886'; x.lineWidth = kk; x.lineCap = 'round';
  const kb = ey - 5.8 + (ifade === 'kizgin' ? sn(t * 30) * 0.3 : 0);
  // sol kaş (dış=sol), sağ kaş (iç=sol)
  x.beginPath(); x.moveTo(ex1 - 4, kb + kd); x.quadraticCurveTo(ex1, kb - 1.5 + (kd + ki) / 2, ex1 + 3.5, kb + ki); x.stroke();
  x.beginPath(); x.moveTo(ex2 - 3.5, kb + ki); x.quadraticCurveTo(ex2, kb - 1.5 + (kd + ki) / 2, ex2 + 4, kb + kd); x.stroke();
  x.restore();

  // gaga: uzun, kibirli, ucu yukarı kalkık; kahkahada alt gaga açılır
  const acik = kah ? 0.3 + 0.18 * Math.abs(sn(t * 11)) : ifade === 'kizgin' ? 0.1 + 0.04 * Math.abs(sn(t * 30)) : iyi ? 0.06 : 0;
  x.save(); x.translate(hx + 13, hy + 6); x.rotate(acik);
  yol(x, 'M-1 -1 C 8 -1 17 -1 23 -3 C 21 2 12 5 -1 4 Z', P.turuncuKoyu, hat, 2);
  x.restore();
  if (acik > 0.15) { // ağız içi
    x.save(); x.translate(hx + 13, hy + 6);
    yol(x, `M0 0 L ${20} ${Math.sin(acik) * 18 - 2} L 22 -2 Z`, '#7a1f2a');
    x.restore();
  }
  const ust = ifade === 'uzgun'
    ? 'M-1 -5 C 8 -6 18 -4 26 0 C 20 4 10 4 -1 3 Z'
    : 'M-1 -5 C 8 -7 18 -8 27 -13 C 26 -6 18 1 -1 3 Z';
  const bG = dikey(x, hy - 7, hy + 9, '#ffd27a', P.gaga, P.turuncuKoyu);
  x.save(); x.translate(hx + 13, hy + 6);
  yol(x, ust, bG, hat, 2.2);
  elips(x, 6, -3.5, 1, 0.6, hat); // burun deliği
  x.save(); x.globalAlpha = 0.6; yol(x, 'M3 -4.5 C 10 -6 16 -7 21 -9', undefined, '#fff3d0', 1.2); x.restore();
  x.restore();
  x.restore(); // baş

  // ── ön kol + şişe
  let b1 = 1.25, b2 = 0.05;
  if (kah) { b1 = 0.55; b2 = -0.75; }
  else if (ifade === 'uzgun') { b1 = 1.45; b2 = 1.0; }
  else if (ifade === 'kizgin') { b1 = 1.0; b2 = -0.25 + sn(t * 30) * 0.05; }
  const on = eklem([18, -55], b1, 14, b2, 12);
  const H = on[2];
  // şişe (yuvarlak dipli), elde
  const fx = H[0] + 4, fy = H[1] + 6;
  const sivi = iyi ? P.sicakAltin : renkVar(o, '--a-zehir', P.yesil);
  const egik = ifade === 'uzgun' ? 0.5 : kah ? -0.15 + sn(t * 11) * 0.1 : 0;
  x.save(); x.translate(fx, fy); x.rotate(egik);
  hale(x, 0, 0, 20, sivi, 0.45 + 0.12 * sn(t * 3));
  // boyun
  yol(x, 'M-2.6 -16 L -2.6 -7 L 2.6 -7 L 2.6 -16 Z', 'rgba(220,245,255,0.55)', hat, 1.6);
  elips(x, 0, -16.5, 3.6, 1.3, P.ahsap, hat, 1.2); // mantar tıpa
  // hazne
  elips(x, 0, 0, 9, 9, 'rgba(220,245,255,0.35)', hat, 2);
  x.save(); x.beginPath(); x.arc(0, 0, 8, 0, Math.PI * 2); x.clip();
  const dalga = sn(t * 4) * 1.2;
  const sG = dikey(x, -2, 9, sivi, iyi ? '#e08a1a' : '#2fae4a');
  yol(x, `M-10 ${-1 + dalga} C -4 ${-3 - dalga} 4 ${1 + dalga} 10 ${-1 - dalga} L 10 10 L -10 10 Z`, sG);
  for (let i = 0; i < 5; i++) {
    const p = (t * 0.7 + i * 0.21) % 1;
    x.save(); x.globalAlpha = 1 - p;
    elips(x, sn(i * 4.1 + t * 2) * 4, 7 - p * 9, 0.8 + (i % 2) * 0.6, 0.8 + (i % 2) * 0.6, undefined, '#ffffffcc', 0.8);
    x.restore();
  }
  x.restore();
  elips(x, -3.5, -3.5, 1.8, 3, 'rgba(255,255,255,0.75)', undefined, 0, 0.6);
  // şişeden yükselen kabarcıklar
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.45 + i * 0.33) % 1;
    x.save(); x.globalAlpha = 0.8 * (1 - p);
    elips(x, sn(t * 2 + i * 2) * 3, -19 - p * 16, 1.2 + p * 1.4, 1.2 + p * 1.4, undefined, sivi, 1);
    x.restore();
  }
  x.restore();
  uzuv(x, on, 9, P.mor, hat);
  // kanat ucu şişeyi tutar
  x.save(); x.translate(H[0], H[1]); x.rotate(b2);
  yol(x, 'M-3 -4 C 3 -6 9 -3 9 1 C 6 3 2 5 -3 4 Z', P.tuy, hat, 1.8);
  x.restore();
  // kol ağzı (manşet)
  x.save(); x.translate(on[2][0], on[2][1]); x.rotate(b2);
  yol(x, 'M-5 -5 L -3 -5 L -3 5 L -5 5 Z', P.altin, hat, 1);
  x.restore();

  x.restore();
};

// ───────────────────────── Kor ─────────────────────────

function alevYolu(w: number, h: number, t: number, faz: number) {
  // yuvarlak taban + 5 titreyen uç
  const uclar: N[] = [[0.95, 0.58], [0.5, 0.82], [0.02, 1], [-0.48, 0.8], [-0.92, 0.6]];
  let d = `M${-w} ${-h * 0.32} C ${-w} ${h * 0.02} ${w} ${h * 0.02} ${w} ${-h * 0.32}`;
  let px = w, py = -h * 0.32;
  uclar.forEach(([ux, uy], i) => {
    const tit = sn(t * (7 + i) + faz + i * 1.7) * 0.07 + sn(t * 13 + i) * 0.03;
    const tx = ux * w * 0.95 + sn(t * 5 + i + faz) * w * 0.08;
    const ty = -h * (uy + tit);
    const vx = (px + tx) / 2, vy = Math.max(py, ty) + h * 0.12;
    d += ` Q ${(px + vx) / 2} ${py - h * 0.12} ${vx} ${vy} Q ${tx + (vx - tx) * 0.2} ${ty + h * 0.15} ${tx} ${ty}`;
    px = tx; py = ty;
  });
  d += ` Q ${-w * 1.05} ${-h * 0.45} ${-w} ${-h * 0.32} Z`;
  return d;
}

const kor: Cizici = (x, o) => {
  const t = o.t;
  const kirmizi = renkVar(o, '--a-lav', '#e8382a');
  const turuncu = renkVar(o, '--a-kor', '#ff7a1f');
  const hat = '#5a1408';
  x.save();
  golge(x, 18);
  const z = 1 + 0.03 * sn(t * 6);
  x.save(); x.scale(1 / z, z);
  hale(x, 0, -24, 38, turuncu, 0.35 + 0.08 * sn(t * 9));
  yol(x, alevYolu(22, 60, t, 0), dikey(x, -60, 0, '#ff5a1a', kirmizi, '#b51e14'), hat, 2.4);
  x.save(); x.translate(0, -1); yol(x, alevYolu(17, 50, t, 1.4), dikey(x, -50, 0, '#ffd54a', turuncu, '#ff5a1a')); x.restore();
  x.save(); x.translate(0, -2); yol(x, alevYolu(10, 34, t, 2.9), dikey(x, -34, 0, '#fffbe0', '#ffe066', '#ffb02a')); x.restore();
  x.restore();
  // yüz
  const ey = -24;
  const k = kirp(t, 2);
  goz(x, -7, ey, 5.2, 1.2, 0.6, k, hat);
  goz(x, 7, ey, 5.2, 1.2, 0.6, k, hat);
  x.save(); x.globalAlpha = 0.55; elips(x, -12, -16, 3, 1.8, '#ff3d2a'); elips(x, 12, -16, 3, 1.8, '#ff3d2a'); x.restore();
  // yaramaz sırıtış (yamuk)
  yol(x, 'M-7 -15 C -4 -9 5 -8 9 -16 C 5 -13 -2 -12 -7 -15 Z', '#7a1408', hat, 1.6);
  yol(x, 'M3 -13.4 L 6 -14.4 L 5.4 -12.4 Z', '#fff');
  // kıvılcımlar
  for (let i = 0; i < 6; i++) {
    const p = (t * 0.7 + i * 0.17) % 1;
    const sx = sn(i * 7.3 + t * 2.4) * (8 + p * 14), sy = -40 - p * 34;
    x.save(); x.globalAlpha = 1 - p;
    hale(x, sx, sy, 4, '#ffcc33', 0.8);
    elips(x, sx, sy, 1.1 * (1 - p * 0.5), 1.1 * (1 - p * 0.5), '#fff3b0');
    x.restore();
  }
  x.restore();
};

// ───────────────────────── Damla ─────────────────────────

const damla: Cizici = (x, o) => {
  const t = o.t;
  const mavi = renkVar(o, '--a-damla', '#3aa8ff');
  const hat = '#0d3e74';
  x.save();
  // dalgacık
  for (let i = 0; i < 2; i++) {
    const p = (t * 0.5 + i * 0.5) % 1;
    x.save(); x.globalAlpha = 0.5 * (1 - p);
    elips(x, 0, 0, 16 + p * 18, 3 + p * 3, undefined, mavi, 1.4);
    x.restore();
  }
  golge(x, 18);
  const w = 1 + 0.035 * sn(t * 3.2);
  x.save(); x.scale(w, 1 / w); x.rotate(sn(t * 1.6) * 0.03);
  const d = 'M0 -60 C 5 -48 25 -34 25 -18 C 25 -6 14 0 0 0 C -14 0 -25 -6 -25 -18 C -25 -34 -5 -48 0 -60 Z';
  hale(x, 0, -22, 36, mavi, 0.22);
  const g = x.createRadialGradient(-6, -28, 2, 0, -20, 32);
  g.addColorStop(0, '#d2f2ff'); g.addColorStop(0.45, mavi); g.addColorStop(1, '#1a5fc0');
  x.save(); x.globalAlpha *= 0.9; yol(x, d, g); x.restore();
  yol(x, d, undefined, hat, 2.4);
  // iç yansıma ve parıltı
  x.save(); x.globalAlpha = 0.35; yol(x, 'M-18 -12 C -14 -2 10 -2 18 -10 C 12 -4 -10 -4 -18 -12 Z', '#ffffff'); x.restore();
  elips(x, -11, -30, 3.6, 7.5, 'rgba(255,255,255,0.85)', undefined, 0, 0.45);
  elips(x, -6, -42, 1.6, 2.4, 'rgba(255,255,255,0.85)', undefined, 0, 0.45);
  // yüz
  const k = kirp(t, 3);
  const bx = sn(t * 0.7) * 1.2;
  goz(x, -7, -20, 4.4, bx, 0.3, k, hat);
  goz(x, 7, -20, 4.4, bx, 0.3, k, hat);
  x.save(); x.globalAlpha = 0.45; elips(x, -12, -13, 2.8, 1.6, '#ff9ec4'); elips(x, 12, -13, 2.8, 1.6, '#ff9ec4'); x.restore();
  yol(x, 'M-3.5 -12 C -1.5 -9.5 1.5 -9.5 3.5 -12', undefined, hat, 1.6);
  x.restore();
  x.restore();
};

// ───────────────────────── Vak ─────────────────────────

const vak: Cizici = (x, o) => {
  const t = o.t;
  const P = PALET; const hat = '#4a3208';
  x.save();
  golge(x, 16);
  x.translate(sn(t * 41) * 0.55 + sn(t * 23) * 0.3, 0);
  // ayaklar
  for (const fx of [-6, 5]) yol(x, `M${fx - 3} 0 C ${fx} -3 ${fx + 5} -3 ${fx + 8} 0 Z`, P.turuncu, hat, 1.6);
  // gövde
  const gG = x.createRadialGradient(-3, -24, 2, 0, -18, 22);
  gG.addColorStop(0, '#fff6b0'); gG.addColorStop(0.6, P.civciv); gG.addColorStop(1, P.civcivKoyu);
  elips(x, 0, -17, 17, 16, gG, hat, 2.2);
  // kuyruk tüyü
  yol(x, 'M-16 -20 C -21 -23 -23 -27 -21 -30 C -19 -26 -16 -25 -13 -24 Z', P.civciv, hat, 1.6);
  // önlük
  yol(x, 'M-8 -28 L 10 -28 L 13 -4 C 6 -1 -5 -1 -11 -4 Z', '#ffffff', '#9aa0aa', 1.4);
  yol(x, 'M-3 -18 L 5 -18 L 5 -12 L -3 -12 Z', undefined, '#c0c6d0', 1);
  yol(x, 'M-8 -28 L -11 -38 M 10 -28 L 12 -38', undefined, '#c0c6d0', 1.2);
  // anahtarlı kanat
  const tit = sn(t * 37) * 0.06;
  x.save(); x.translate(13, -18); x.rotate(-0.4 + tit);
  // pirinç anahtar
  x.save(); x.translate(6, -2); x.rotate(-0.9);
  hale(x, 0, -6, 10, '#ffd76a', 0.3);
  elips(x, 0, -9, 4, 4, P.altin, P.altinKoyu, 1.6);
  elips(x, 0, -9, 1.6, 1.6, '#fff8dc');
  yol(x, 'M-1 -5 L 1 -5 L 1 9 L -1 9 Z', P.altin, P.altinKoyu, 1.2);
  yol(x, 'M1 5 L 4 5 L 4 7 L 1 7 Z M1 8 L 3.5 8 L 3.5 9.5 L 1 9.5 Z', P.altin, P.altinKoyu, 1);
  x.restore();
  yol(x, 'M-3 -4 C 4 -6 9 -2 8 2 C 4 4 -1 4 -3 2 Z', P.civciv, hat, 1.6);
  x.restore();
  // baş
  const hx = 2, hy = -38;
  elips(x, hx, hy, 13, 12, gG, hat, 2.2);
  yol(x, `M${hx - 2} ${hy - 12} C ${hx - 4} ${hy - 18} ${hx + 1} ${hy - 18} ${hx + 1} ${hy - 12} C ${hx + 3} ${hy - 17} ${hx + 6} ${hy - 15} ${hx + 3} ${hy - 11}`, P.civciv, hat, 1.4);
  // gaga
  yol(x, `M${hx + 10} ${hy + 1} C ${hx + 15} ${hy} ${hx + 19} ${hy + 1} ${hx + 19} ${hy + 3} C ${hx + 16} ${hy + 5} ${hx + 12} ${hy + 5} ${hx + 10} ${hy + 4} Z`, P.turuncu, hat, 1.6);
  // gözler (endişeli)
  const k = kirp(t, 4);
  const kac = sn(t * 1.3) > 0.6 ? -1 : 1; // etrafa ürkek bakış
  goz(x, hx + 1, hy, 3, kac * 0.8, 0.2, k, hat);
  goz(x, hx + 8, hy, 3, kac * 0.8, 0.2, k, hat);
  x.save(); x.strokeStyle = hat; x.lineWidth = 1.5; x.lineCap = 'round';
  x.beginPath(); x.moveTo(hx - 2, hy - 4); x.lineTo(hx + 3, hy - 6); x.stroke();
  x.beginPath(); x.moveTo(hx + 6, hy - 6); x.lineTo(hx + 11, hy - 4); x.stroke();
  x.restore();
  // ter damlası
  const tp = (t * 0.6) % 1;
  x.save(); x.globalAlpha = 1 - tp * 0.8;
  yol(x, `M${hx - 9} ${hy - 6 + tp * 6} c -1.5 2.5 -2 4 0 4 c 2 0 1.5 -1.5 0 -4 Z`, '#bfe6ff', '#4a90c8', 0.8);
  x.restore();
  // büyük, kayan laboratuvar gözlüğü
  x.save(); x.translate(hx + 3, hy - 9); x.rotate(-0.22 + sn(t * 1.8) * 0.07);
  x.strokeStyle = '#3a3a48'; x.lineWidth = 2.6; x.beginPath(); x.moveTo(-14, 1); x.lineTo(14, 1); x.stroke();
  for (const gx of [-5.5, 5.5]) {
    const lG = x.createRadialGradient(gx - 1.5, -1.5, 0.5, gx, 0, 6);
    lG.addColorStop(0, '#e8fdff'); lG.addColorStop(1, '#5ab0c8');
    elips(x, gx, 0, 6, 5.4, '#7a8090', hat, 1.6);
    elips(x, gx, 0, 4.4, 3.9, lG);
    elips(x, gx - 1.8, -1.6, 1.3, 0.8, '#fff');
  }
  x.restore();
  x.restore();
};

// ───────────────────────── Kâhin Lili ─────────────────────────

const lili: Cizici = (x, o) => {
  const t = o.t;
  const P = PALET; const hat = '#1f3a14';
  const kristal = renkVar(o, '--a-su', P.kristal);
  x.save();
  golge(x, 32);
  // asa (arkada)
  x.save(); x.translate(30, 0); x.rotate(0.06);
  yol(x, 'M-2 0 C -2.5 -30 -1 -60 -2 -80 L 2 -80 C 2.5 -60 2 -30 2 0 Z', dikey(x, -80, 0, P.ahsap, P.ahsapKoyu), '#2e1a08', 1.8);
  yol(x, 'M-2 -80 C -7 -82 -6 -88 -3 -88 M 2 -80 C 7 -82 6 -88 3 -88', undefined, '#2e1a08', 1.8);
  const nab = 0.5 + 0.5 * sn(t * 2.2);
  hale(x, 0, -88, 18, kristal, 0.45 + 0.25 * nab);
  yol(x, 'M0 -99 L 4 -89 L 0 -82 L -4 -89 Z', dikey(x, -99, -82, '#ffffff', kristal, '#2a8ab0'), '#1a4a66', 1.4);
  yol(x, 'M0 -99 L 1 -89 L 0 -82', undefined, 'rgba(255,255,255,0.7)', 0.8);
  // parıltı yıldızı
  x.save(); x.translate(3, -95); x.rotate(t * 1.5); x.globalAlpha = nab;
  yol(x, 'M0 -3 L 0.6 -0.6 L 3 0 L 0.6 0.6 L 0 3 L -0.6 0.6 L -3 0 L -0.6 -0.6 Z', '#fff');
  x.restore();
  x.restore();
  // arka bacaklar (oturuş)
  for (const s of [-1, 1]) {
    yol(x, `M${s * 10} -6 C ${s * 34} -4 ${s * 36} -22 ${s * 22} -24 C ${s * 14} -22 ${s * 10} -14 ${s * 10} -6 Z`, P.kurbaga, hat, 2.2);
    yol(x, `M${s * 14} 0 C ${s * 18} -4 ${s * 30} -4 ${s * 34} 0 C ${s * 30} 1.5 ${s * 26} 0.5 ${s * 24} 1.5 C ${s * 21} 0.5 ${s * 17} 1.5 ${s * 14} 0 Z`, P.kurbagaAcik, hat, 1.8);
  }
  // gövde
  const gG = x.createRadialGradient(-6, -40, 4, 0, -30, 36);
  gG.addColorStop(0, P.kurbagaAcik); gG.addColorStop(0.55, P.kurbaga); gG.addColorStop(1, P.kurbagaKoyu);
  yol(x, 'M0 -60 C 22 -60 30 -40 28 -22 C 26 -6 14 -2 0 -2 C -14 -2 -26 -6 -28 -22 C -30 -40 -22 -60 0 -60 Z', gG, hat, 2.4);
  yol(x, 'M0 -44 C 12 -44 16 -30 14 -18 C 12 -8 -12 -8 -14 -18 C -16 -30 -12 -44 0 -44 Z', '#e9f0c0', undefined);
  // benekler
  for (const [sx, sy, r] of [[-20, -30, 2.6], [-22, -18, 1.8], [21, -34, 2.2], [23, -20, 1.6], [-16, -44, 1.5]] as [number, number, number][]) elips(x, sx, sy, r, r * 0.9, P.sigil);
  // örgü şal
  yol(x, 'M-27 -48 C -18 -38 18 -38 27 -48 C 29 -40 26 -32 20 -28 C 10 -32 -10 -32 -20 -28 C -26 -32 -29 -40 -27 -48 Z', dikey(x, -50, -28, P.sal, P.salKoyu), '#4a1020', 2);
  x.save(); x.strokeStyle = P.salAcik; x.lineWidth = 1.1;
  x.beginPath();
  for (let i = -22; i <= 22; i += 4) { x.moveTo(i, -40 + Math.abs(i) * 0.12); x.lineTo(i + 2, -37 + Math.abs(i) * 0.12); x.lineTo(i + 4, -40 + Math.abs(i) * 0.12); }
  x.stroke(); x.restore();
  // şal ucu + püskül (salınır)
  const ps = sn(t * 1.7) * 1.5;
  yol(x, `M-14 -32 L -18 -18 L -8 -30 Z`, P.salKoyu, '#4a1020', 1.6);
  for (const dx of [-19, -17, -15]) yol(x, `M${dx + 1} -19 L ${dx + ps * 0.5} -13`, undefined, P.salAcik, 1.2);
  // kol: asayı tutan
  yol(x, 'M18 -36 C 24 -36 28 -38 30 -42', undefined, hat, 9.5);
  yol(x, 'M18 -36 C 24 -36 28 -38 30 -42', undefined, P.kurbaga, 6);
  elips(x, 30, -43, 4.4, 3.6, P.kurbagaAcik, hat, 1.6);
  // öbür kol karnında
  yol(x, 'M-20 -36 C -18 -24 -10 -20 -4 -22', undefined, hat, 9.5);
  yol(x, 'M-20 -36 C -18 -24 -10 -20 -4 -22', undefined, P.kurbaga, 6);
  // boğaz kesesi (nabız)
  const kese = 1 + 0.18 * Math.max(0, sn(t * 2.6));
  elips(x, 0, -52, 9 * kese, 5.5 * kese, '#f2f5b8', hat, 1.6);
  x.save(); x.globalAlpha = 0.6; elips(x, -3, -54, 2.5 * kese, 1.2, '#fff'); x.restore();
  // baş
  const hy = -66;
  yol(x, `M-26 ${hy + 4} C -28 ${hy - 10} -16 ${hy - 16} 0 ${hy - 16} C 16 ${hy - 16} 28 ${hy - 10} 26 ${hy + 4} C 22 ${hy + 12} -22 ${hy + 12} -26 ${hy + 4} Z`, gG, hat, 2.4);
  // göz tümsekleri
  for (const s of [-1, 1]) {
    const ex = s * 13, ey = hy - 14;
    elips(x, ex, ey, 9, 8, P.kurbaga, hat, 2.2);
    const k = kirp(t, 5);
    elips(x, ex, ey + 0.5, 6, 5.6, '#fff8d8', hat, 1.2);
    elips(x, ex + 1, ey + 2, 2.4, 2.6, '#1a1a10');
    // ağır, yarı kapalı kapaklar
    const kap = k ? 6 : 3.2 + 0.6 * sn(t * 0.8);
    yol(x, `M${ex - 6.4} ${ey + 0.5 - 6 + kap} C ${ex - 6} ${ey - 7} ${ex + 6} ${ey - 7} ${ex + 6.4} ${ey + 0.5 - 6 + kap} Z`, P.kurbagaKoyu, hat, 1.4);
    yol(x, `M${ex - 6.4} ${ey + 0.5 - 6 + kap} L ${ex + 6.4} ${ey + 0.5 - 6 + kap}`, undefined, hat, 1.6);
    // kirpik kırışığı
    yol(x, `M${ex - 5} ${ey - 9} C ${ex - 2} ${ey - 11} ${ex + 2} ${ey - 11} ${ex + 5} ${ey - 9}`, undefined, P.kurbagaKoyu, 1);
  }
  // burun delikleri
  elips(x, -3, hy - 3, 0.9, 0.6, hat); elips(x, 3, hy - 3, 0.9, 0.6, hat);
  // bilge gülümseme
  yol(x, `M-20 ${hy + 3} C -10 ${hy + 9} 10 ${hy + 9} 20 ${hy + 3}`, undefined, hat, 1.8);
  // burun ucunda gözlük
  x.save(); x.strokeStyle = P.altin; x.lineWidth = 1.4;
  x.beginPath(); x.moveTo(-1.2, hy - 1); x.lineTo(1.2, hy - 1); x.stroke(); x.restore();
  elips(x, -4.6, hy - 1, 3.6, 3, 'rgba(220,240,255,0.35)', P.altin, 1.4);
  elips(x, 4.6, hy - 1, 3.6, 3, 'rgba(220,240,255,0.35)', P.altin, 1.4);
  // sigiller başta
  elips(x, -18, hy - 2, 1.4, 1.2, P.sigil); elips(x, 19, hy, 1.2, 1, P.sigil);
  x.restore();
};

export const KARAKTER_CIZ: Record<'ducktor' | 'kor' | 'damla' | 'vak' | 'lili', Cizici> = {
  ducktor, kor, damla, vak, lili,
};
