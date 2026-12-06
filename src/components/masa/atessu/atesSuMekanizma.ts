/**
 * Ateş ve Su — mekanizma çizimleri: tahterevalli / makara ve geçit (parmaklıklı kapı).
 * Koordinatlar kare biriminde; renkler yalnız --a-* jetonlarından (ve ışık/gölge için beyaz/siyah saydamlık).
 */
import { TABLA_H, tablalar, type Dunya, type Hazir } from '../../../services/masa/motor/atesSuFizik';

type R = Record<string, string>;
type X = CanvasRenderingContext2D;

function yd(x: X, a: number, b: number, w: number, h: number, rr: number) {
  // Yarıçap hiçbir zaman eksi olmaz: eksi en/boy (ör. tam basılmış düğme) arcTo'yu patlatıp karenin geri kalanını siliyordu
  if (!(w > 0 && h > 0)) { x.beginPath(); return; }
  const q = Math.max(0, Math.min(rr, w / 2, h / 2));
  x.beginPath(); x.moveTo(a + q, b); x.arcTo(a + w, b, a + w, b + h, q); x.arcTo(a + w, b + h, a, b + h, q); x.arcTo(a, b + h, a, b, q); x.arcTo(a, b, a + w, b, q); x.closePath();
}

function civi(x: X, r: R, cx: number, cy: number, s = 0.045) {
  x.fillStyle = r['--a-metal-2']; x.beginPath(); x.arc(cx, cy, s, 0, 7); x.fill();
  x.fillStyle = r['--a-metal']; x.beginPath(); x.arc(cx - s * 0.25, cy - s * 0.25, s * 0.55, 0, 7); x.fill();
}

function parilti(x: X, a: number, b: number, w: number, h: number, al = 0.28) {
  x.save(); x.globalAlpha = al; x.fillStyle = '#FFFFFF'; yd(x, a, b, w, h, h / 2); x.fill(); x.restore();
}

/** Yatay ahşap tabla: metal kenar şeridi, damarlar, köşe cıvataları */
function tabla(x: X, r: R, a: number, b: number, w: number, h: number) {
  x.save(); x.globalAlpha = 0.25; x.fillStyle = '#000000'; yd(x, a + 0.05, b + 0.08, w, h, 0.06); x.fill(); x.restore();
  x.fillStyle = r['--a-ahsap-2']; yd(x, a, b, w, h, 0.06); x.fill();
  x.fillStyle = r['--a-ahsap']; yd(x, a + 0.03, b + 0.03, w - 0.06, h - 0.1, 0.04); x.fill();
  x.strokeStyle = r['--a-ahsap-2']; x.lineWidth = 0.022; x.globalAlpha = 0.55; x.beginPath();
  for (let t = a + 0.45; t < a + w - 0.1; t += 0.45) { x.moveTo(t, b + 0.04); x.lineTo(t, b + h - 0.07); }
  x.moveTo(a + 0.12, b + h * 0.42); x.bezierCurveTo(a + w * 0.3, b + h * 0.25, a + w * 0.6, b + h * 0.62, a + w - 0.12, b + h * 0.4);
  x.stroke(); x.globalAlpha = 1;
  parilti(x, a + 0.08, b + 0.04, w - 0.16, 0.035, 0.25);
  // uçlarda metal köşebent
  x.fillStyle = r['--a-metal-2'];
  for (const t of [a, a + w - 0.16]) { yd(x, t, b - 0.01, 0.16, h + 0.02, 0.04); x.fill(); }
  for (const t of [a + 0.08, a + w - 0.08]) civi(x, r, t, b + h * 0.45, 0.035);
}

function zemin(h: Hazir, sx: number, y0: number): number {
  const s = Math.floor(sx);
  for (let j = Math.max(0, Math.floor(y0)); j < h.y; j++) if (h.hucre[j]?.[s] === '#') return j;
  return h.y;
}

function tavan(h: Hazir, sx: number, y0: number): number {
  const s = Math.floor(sx);
  for (let j = Math.floor(y0); j >= 0; j--) if (h.hucre[j]?.[s] === '#') return j + 1;
  return 0;
}

/** Tahterevalli ya da makara: h.bolum.teraziler[i] */
export function teraziCiz(x: X, h: Hazir, d: Dunya, r: R, i: number, zaman: number) {
  void zaman;
  const t = (h.bolum.teraziler || [])[i];
  if (!t) return;
  const [a, b] = tablalar(h, d, i);
  const ax = a.x + a.w / 2, bx = b.x + b.w / 2, mx = (ax + bx) / 2;
  x.save(); x.lineCap = 'round'; x.lineJoin = 'round';

  if (t.tip === 'makara') {
    const ust = Math.min(t.a.y, t.b.y) - t.genlik;
    const tv = tavan(h, mx, ust - 1);
    const cy = Math.max(tv + 0.9, ust - 2.2), rr = Math.max(0.45, Math.min(Math.abs(bx - ax) / 2, 0.95));
    const lx = mx - rr, rx = mx + rr;
    // tavan bağlantısı: plaka ve iki kollu çatal
    x.fillStyle = r['--a-metal-2']; yd(x, mx - 0.5, tv - 0.02, 1, 0.18, 0.05); x.fill();
    civi(x, r, mx - 0.36, tv + 0.07); civi(x, r, mx + 0.36, tv + 0.07);
    x.strokeStyle = r['--a-metal-2']; x.lineWidth = 0.12; x.beginPath();
    x.moveTo(mx - 0.22, tv + 0.12); x.lineTo(mx - 0.1, cy); x.moveTo(mx + 0.22, tv + 0.12); x.lineTo(mx + 0.1, cy); x.stroke();
    // ipler: çarkın iki yanından tabla askılarına
    const ip = (sx: number, z: typeof a) => {
      const ky = z.y - 0.55;
      x.strokeStyle = r['--a-ahsap-2']; x.lineWidth = 0.075; x.beginPath(); x.moveTo(sx, cy); x.lineTo(sx, ky); x.stroke();
      x.strokeStyle = r['--a-ahsap']; x.lineWidth = 0.03; x.setLineDash([0.08, 0.08]); x.lineDashOffset = -z.y * 2;
      x.beginPath(); x.moveTo(sx, cy); x.lineTo(sx, ky); x.stroke(); x.setLineDash([]);
      // halka ve zincir kolları
      x.strokeStyle = r['--a-metal']; x.lineWidth = 0.045; x.beginPath(); x.arc(sx, ky + 0.06, 0.07, 0, 7); x.stroke();
      x.strokeStyle = r['--a-metal-2']; x.lineWidth = 0.04;
      for (const ex of [z.x + 0.14, z.x + z.w - 0.14]) {
        const n = 4;
        for (let k = 0; k < n; k++) {
          const p0 = (k + 0.5) / n, px = sx + (ex - sx) * p0, py = ky + 0.12 + (z.y - ky - 0.12) * p0;
          x.beginPath(); x.ellipse(px, py, 0.05, 0.03, Math.atan2(z.y - ky, ex - sx), 0, 7); x.stroke();
        }
      }
    };
    ip(lx, a.x < b.x ? a : b); ip(rx, a.x < b.x ? b : a);
    // çark
    x.save(); x.translate(mx, cy);
    x.save(); x.globalAlpha = 0.25; x.fillStyle = '#000000'; x.beginPath(); x.arc(0.06, 0.08, rr + 0.06, 0, 7); x.fill(); x.restore();
    x.rotate(d.terazi[i] * t.genlik / rr);
    x.fillStyle = r['--a-metal-2']; x.beginPath(); x.arc(0, 0, rr + 0.06, 0, 7); x.fill();
    x.fillStyle = r['--a-metal']; x.beginPath(); x.arc(0, 0, rr - 0.02, 0, 7); x.fill();
    x.strokeStyle = r['--a-metal-2']; x.lineWidth = 0.05; x.beginPath(); x.arc(0, 0, rr - 0.1, 0, 7); x.stroke(); // ip oluğu
    x.fillStyle = r['--a-magara-2']; x.beginPath(); x.arc(0, 0, rr * 0.7, 0, 7); x.fill();
    x.strokeStyle = r['--a-metal']; x.lineWidth = 0.09;
    for (let k = 0; k < 6; k++) { const q = (k * Math.PI) / 3; x.beginPath(); x.moveTo(Math.cos(q) * 0.15, Math.sin(q) * 0.15); x.lineTo(Math.cos(q) * rr * 0.72, Math.sin(q) * rr * 0.72); x.stroke(); }
    x.fillStyle = r['--a-metal-2']; x.beginPath(); x.arc(0, 0, 0.2, 0, 7); x.fill();
    x.fillStyle = r['--a-mekanizma']; x.beginPath(); x.arc(0, 0, 0.11, 0, 7); x.fill();
    for (let k = 0; k < 6; k++) { const q = (k * Math.PI) / 3 + 0.5; civi(x, r, Math.cos(q) * (rr - 0.05), Math.sin(q) * (rr - 0.05), 0.03); }
    x.restore();
    x.save(); x.globalAlpha = 0.3; x.strokeStyle = '#FFFFFF'; x.lineWidth = 0.05; x.beginPath(); x.arc(mx, cy, rr + 0.02, Math.PI * 1.1, Math.PI * 1.45); x.stroke(); x.restore();
    for (const z of [a, b]) tabla(x, r, z.x, z.y, z.w, TABLA_H);
    x.restore();
    return;
  }

  // Tahterevalli: kiriş tabla ortalarından geçer, dayanak ortada
  const ALT = TABLA_H + 0.32; // tabla altından kiriş eksenine
  const ea = { x: ax, y: a.y + ALT }, eb = { x: bx, y: b.y + ALT };
  const px = (ea.x + eb.x) / 2, py = (ea.y + eb.y) / 2;
  const aci = Math.atan2(eb.y - ea.y, eb.x - ea.x), boy = Math.hypot(eb.x - ea.x, eb.y - ea.y);
  const yer = zemin(h, px, Math.max(t.a.y, t.b.y) + 0.5);
  // dayanak: taş kaide + metal çatal
  const kg = 1.3;
  x.save(); x.globalAlpha = 0.25; x.fillStyle = '#000000'; x.beginPath(); x.ellipse(px, yer, kg * 0.7, 0.1, 0, 0, 7); x.fill(); x.restore();
  x.fillStyle = r['--a-kaya']; x.beginPath();
  x.moveTo(px - kg / 2, yer); x.lineTo(px - 0.28, py + 0.35); x.lineTo(px + 0.28, py + 0.35); x.lineTo(px + kg / 2, yer); x.closePath(); x.fill();
  x.fillStyle = r['--a-kaya-2']; x.beginPath();
  x.moveTo(px - kg / 2 + 0.1, yer); x.lineTo(px - 0.2, py + 0.4); x.lineTo(px, py + 0.4); x.lineTo(px - 0.05, yer); x.closePath(); x.fill();
  x.strokeStyle = r['--a-kaya']; x.lineWidth = 0.03; x.globalAlpha = 0.7; x.beginPath();
  for (let k = 1; k < 4; k++) { const yy = py + 0.35 + ((yer - py - 0.35) * k) / 4, w2 = 0.28 + ((kg / 2 - 0.28) * k) / 4; x.moveTo(px - w2, yy); x.lineTo(px + w2, yy); }
  x.stroke(); x.globalAlpha = 1;
  x.fillStyle = r['--a-metal-2']; yd(x, px - kg / 2 - 0.08, yer - 0.14, kg + 0.16, 0.14, 0.04); x.fill();
  x.fillStyle = r['--a-metal-2']; x.beginPath();
  x.moveTo(px - 0.3, py + 0.42); x.lineTo(px - 0.17, py - 0.05); x.lineTo(px + 0.17, py - 0.05); x.lineTo(px + 0.3, py + 0.42); x.closePath(); x.fill();
  // askılar: kiriş ucundan tabla altına dik dikme + çapraz destek
  for (const [z, e] of [[a, ea], [b, eb]] as const) {
    x.strokeStyle = r['--a-metal-2']; x.lineWidth = 0.1; x.beginPath(); x.moveTo(e.x, e.y); x.lineTo(e.x, z.y + TABLA_H); x.stroke();
    x.lineWidth = 0.05; x.beginPath();
    x.moveTo(e.x, e.y - 0.05); x.lineTo(z.x + 0.3, z.y + TABLA_H); x.moveTo(e.x, e.y - 0.05); x.lineTo(z.x + z.w - 0.3, z.y + TABLA_H); x.stroke();
    x.fillStyle = r['--a-metal']; yd(x, e.x - 0.2, z.y + TABLA_H - 0.02, 0.4, 0.08, 0.03); x.fill();
  }
  // kiriş
  x.save(); x.translate(px, py); x.rotate(aci);
  const bk = 0.24, L = boy / 2 + 0.22;
  x.save(); x.globalAlpha = 0.25; x.fillStyle = '#000000'; yd(x, -L + 0.04, -bk / 2 + 0.07, L * 2, bk, 0.06); x.fill(); x.restore();
  x.fillStyle = r['--a-ahsap-2']; yd(x, -L, -bk / 2, L * 2, bk, 0.07); x.fill();
  x.fillStyle = r['--a-ahsap']; yd(x, -L + 0.03, -bk / 2 + 0.03, L * 2 - 0.06, bk - 0.08, 0.05); x.fill();
  x.strokeStyle = r['--a-ahsap-2']; x.lineWidth = 0.02; x.globalAlpha = 0.5; x.beginPath();
  x.moveTo(-L + 0.1, -0.02); x.bezierCurveTo(-L / 2, -0.07, L / 2, 0.04, L - 0.1, -0.03);
  x.moveTo(-L + 0.3, 0.04); x.bezierCurveTo(-L / 3, 0.0, L / 3, 0.07, L - 0.4, 0.03); x.stroke(); x.globalAlpha = 1;
  parilti(x, -L + 0.1, -bk / 2 + 0.03, L * 2 - 0.2, 0.03, 0.3);
  // uç kuşakları
  x.fillStyle = r['--a-metal-2'];
  for (const u of [-boy / 2, boy / 2]) { x.fillRect(u - 0.1, -bk / 2 - 0.02, 0.2, bk + 0.04); }
  for (const u of [-boy / 2, boy / 2]) civi(x, r, u, 0, 0.04);
  x.restore();
  // mil
  x.fillStyle = r['--a-metal-2']; x.beginPath(); x.arc(px, py, 0.17, 0, 7); x.fill();
  x.fillStyle = r['--a-metal']; x.beginPath(); x.arc(px, py, 0.12, 0, 7); x.fill();
  x.fillStyle = r['--a-mekanizma']; x.beginPath(); x.arc(px, py, 0.055, 0, 7); x.fill();
  x.save(); x.globalAlpha = 0.5; x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(px - 0.04, py - 0.05, 0.03, 0, 7); x.fill(); x.restore();
  for (const z of [a, b]) tabla(x, r, z.x, z.y, z.w, TABLA_H);
  x.restore();
}

/** Asma kilit */
function kilitCiz(x: X, r: R, cx: number, cy: number, renk: string, s: number) {
  x.save(); x.translate(cx, cy); x.scale(s, s);
  x.strokeStyle = r['--a-metal-2']; x.lineWidth = 0.11; x.beginPath(); x.arc(0, -0.16, 0.17, Math.PI, 0); x.lineTo(0.17, 0); x.moveTo(-0.17, -0.16); x.lineTo(-0.17, 0); x.stroke();
  x.strokeStyle = r['--a-metal']; x.lineWidth = 0.05; x.beginPath(); x.arc(0, -0.16, 0.17, Math.PI, 0); x.stroke();
  x.globalAlpha = 0.3; x.fillStyle = '#000000'; yd(x, -0.25, -0.06, 0.56, 0.46, 0.09); x.fill(); x.globalAlpha = 1;
  x.fillStyle = r['--a-mekanizma']; yd(x, -0.28, -0.1, 0.56, 0.46, 0.09); x.fill();
  x.fillStyle = renk; yd(x, -0.22, -0.04, 0.44, 0.34, 0.06); x.fill();
  parilti(x, -0.2, -0.03, 0.4, 0.05, 0.45);
  x.fillStyle = r['--a-magara']; x.beginPath(); x.arc(0, 0.08, 0.06, 0, 7); x.fill();
  x.beginPath(); x.moveTo(-0.03, 0.1); x.lineTo(0.03, 0.1); x.lineTo(0.045, 0.23); x.lineTo(-0.045, 0.23); x.closePath(); x.fill();
  x.restore();
}

/**
 * Geçit: bolum.gecitler[gi]; açıklık d.gecit[gi]. Katı kısım dikdörtgenin üstteki h*(1-açık) kısmıdır;
 * parmaklıklar yukarıdaki yuvaya çekilir ve görünen boy bu kati kısma tam eşittir.
 */
export function gecitCiz(x: X, h: Hazir, d: Dunya, r: R, gi: number, renk: string, kilitli: boolean, zaman: number) {
  const gc = h.bolum.gecitler[gi];
  if (!gc) return;
  const acik = Math.max(0, Math.min(1, d.gecit[gi] ?? 0));
  const kati = gc.h * (1 - acik), dik = gc.h >= gc.w;
  const yuvaH = Math.min(0.26, gc.h * 0.45);
  x.save(); x.lineCap = 'round';
  // yan raylar (dik geçit)
  if (dik) {
    for (const sx of [gc.x - 0.02, gc.x + gc.w - 0.14]) {
      x.fillStyle = r['--a-kaya']; yd(x, sx, gc.y, 0.16, gc.h, 0.04); x.fill();
      x.fillStyle = r['--a-magara']; x.fillRect(sx + 0.06, gc.y + yuvaH, 0.04, gc.h - yuvaH);
      for (let yy = gc.y + 0.7; yy < gc.y + gc.h - 0.2; yy += 0.9) civi(x, r, sx + 0.08, yy, 0.03);
    }
  }
  // parmaklıklar
  const ic0 = gc.x + (dik ? 0.14 : 0.05), ic1 = gc.x + gc.w - (dik ? 0.14 : 0.05), icw = ic1 - ic0;
  const n = Math.max(2, Math.round(icw / 0.24)), ara = icw / n, cw = Math.min(0.1, ara * 0.5);
  if (kati > 0.001) {
    const alt = gc.y + kati;
    x.save(); x.beginPath(); x.rect(gc.x - 0.05, gc.y, gc.w + 0.1, kati); x.clip();
    // gölge
    x.save(); x.globalAlpha = 0.22; x.fillStyle = '#000000'; x.fillRect(ic0 + 0.04, gc.y, icw, kati); x.restore();
    for (let k = 0; k < n; k++) {
      const cx = ic0 + ara * (k + 0.5), sol = cx - cw / 2;
      const ucBoy = Math.min(0.2, kati * 0.5);
      x.fillStyle = r['--a-metal-2'];
      x.beginPath(); x.moveTo(sol, gc.y); x.lineTo(sol + cw, gc.y); x.lineTo(sol + cw, alt - ucBoy); x.lineTo(cx, alt); x.lineTo(sol, alt - ucBoy); x.closePath(); x.fill();
      x.fillStyle = r['--a-metal']; x.fillRect(sol + cw * 0.18, gc.y, cw * 0.32, Math.max(0, kati - ucBoy));
      x.save(); x.globalAlpha = 0.45; x.fillStyle = '#FFFFFF'; x.fillRect(sol + cw * 0.22, gc.y, cw * 0.12, Math.max(0, kati - ucBoy)); x.restore();
    }
    // çapraz kuşaklar: parmaklıkla birlikte hareket eder (alttan sabit aralık)
    for (let yy = alt - 0.45; yy > gc.y + yuvaH * 0.6; yy -= 0.85) {
      x.fillStyle = r['--a-metal-2']; yd(x, ic0 - 0.02, yy - 0.06, icw + 0.04, 0.13, 0.04); x.fill();
      x.fillStyle = r['--a-metal']; x.fillRect(ic0, yy - 0.04, icw, 0.03);
      for (let k = 0; k < n; k++) civi(x, r, ic0 + ara * (k + 0.5), yy + 0.01, 0.028);
    }
    x.restore();
    // hareket ederken uçlarda kıvılcım parıltısı
    if (acik > 0.02 && acik < 0.98) {
      x.save(); x.globalAlpha = 0.5 + 0.3 * Math.sin(zaman * 30); x.fillStyle = r['--a-isik'];
      for (let k = 0; k < n; k++) { x.beginPath(); x.arc(ic0 + ara * (k + 0.5), alt - 0.02, 0.035, 0, 7); x.fill(); }
      x.restore();
    }
  }
  // üst yuva (taş lento + metal kapak)
  const yx = gc.x - 0.12, yw = gc.w + 0.24, yy0 = gc.y - 0.12;
  x.save(); x.globalAlpha = 0.3; x.fillStyle = '#000000'; yd(x, yx + 0.04, yy0 + 0.08, yw, yuvaH + 0.12, 0.06); x.fill(); x.restore();
  x.fillStyle = r['--a-kaya']; yd(x, yx, yy0, yw, yuvaH + 0.12, 0.06); x.fill();
  x.fillStyle = r['--a-kaya-2']; yd(x, yx + 0.04, yy0 + 0.03, yw - 0.08, yuvaH + 0.02, 0.04); x.fill();
  x.fillStyle = r['--a-metal-2']; x.fillRect(yx + 0.04, gc.y + yuvaH - 0.06, yw - 0.08, 0.06);
  parilti(x, yx + 0.08, yy0 + 0.04, yw - 0.16, 0.03, 0.3);
  civi(x, r, yx + 0.12, yy0 + (yuvaH + 0.12) / 2, 0.035); civi(x, r, yx + yw - 0.12, yy0 + (yuvaH + 0.12) / 2, 0.035);
  // bağlantı ışıkları (rün taşları): kapalı sönük, açık parlak
  const isikN = Math.max(1, Math.min(3, Math.floor((yw - 0.4) / 0.3)));
  x.save(); x.shadowColor = renk; x.shadowBlur = 3 + acik * 10;
  for (let k = 0; k < isikN; k++) {
    const cx = yx + yw / 2 + (k - (isikN - 1) / 2) * 0.3, cy = yy0 + (yuvaH + 0.12) / 2;
    x.fillStyle = r['--a-magara']; x.beginPath(); x.arc(cx, cy, 0.085, 0, 7); x.fill();
    x.globalAlpha = 0.45 + 0.55 * acik; x.fillStyle = renk;
    x.beginPath(); x.moveTo(cx, cy - 0.065); x.lineTo(cx + 0.055, cy); x.lineTo(cx, cy + 0.065); x.lineTo(cx - 0.055, cy); x.closePath(); x.fill();
    x.globalAlpha = 1;
  }
  x.restore();
  // ray üstlerinde ışık şeridi
  if (dik && gc.h > 1.2) {
    x.save(); x.shadowColor = renk; x.shadowBlur = 2 + acik * 6; x.fillStyle = renk; x.globalAlpha = 0.4 + 0.6 * acik;
    for (const sx of [gc.x - 0.02, gc.x + gc.w - 0.14]) { yd(x, sx + 0.04, gc.y + yuvaH + 0.08, 0.08, 0.22, 0.03); x.fill(); }
    x.restore();
  }
  if (kilitli && acik < 0.5) {
    const cy = gc.y + Math.max(yuvaH + 0.35, Math.min(kati * 0.55, kati - 0.35));
    kilitCiz(x, r, gc.x + gc.w / 2, cy, renk, Math.min(1, Math.max(0.6, gc.w / 1.0)));
  }
  x.restore();
}
