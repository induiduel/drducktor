/**
 * Ateş ve Su — eğitim konuşma balonları (bölümdeki `balonlar`).
 * Dünya biriminde çizilir (1 = bir kare; `ciz`in dünya dönüşümü kurulu iken çağrılır). Bir karakter balonun
 * yarıçapına girince balon yumuşakça belirir, uzaklaşınca söner; hafifçe süzülür. Kuyruk konuşan karaktere bakar.
 */
import type { Dunya, Hazir, Kim } from '../../../services/masa/motor/atesSuFizik';
import { KAR_G, KAR_Y } from '../../../services/masa/motor/atesSuFizik';

/** bölüm başına balon saydamlıkları (kare kare yumuşatılır) */
const saydam = new WeakMap<Hazir, number[]>();

const YAZI = 0.3; // yazı boyu (kare)
const PAY = 0.22;
const EN_GENIS = 5.2;

function satirla(x: CanvasRenderingContext2D, metin: string, en: number): string[] {
  const satirlar: string[] = [];
  let s = '';
  for (const k of metin.split(/\s+/)) {
    const d = s ? `${s} ${k}` : k;
    if (s && x.measureText(d).width > en) { satirlar.push(s); s = k; } else s = d;
  }
  if (s) satirlar.push(s);
  return satirlar;
}

function yuvarlak(x: CanvasRenderingContext2D, l: number, t: number, w: number, h: number, r: number) {
  x.moveTo(l + r, t); x.lineTo(l + w - r, t); x.quadraticCurveTo(l + w, t, l + w, t + r);
  x.lineTo(l + w, t + h - r); x.quadraticCurveTo(l + w, t + h, l + w - r, t + h);
  x.lineTo(l + r, t + h); x.quadraticCurveTo(l, t + h, l, t + h - r);
  x.lineTo(l, t + r); x.quadraticCurveTo(l, t, l + r, t);
}

export function balonCiz(x: CanvasRenderingContext2D, h: Hazir, d: Dunya, r: Record<string, string>, zaman: number) {
  const balonlar = h.bolum.balonlar;
  if (!balonlar?.length) return;
  let a = saydam.get(h);
  if (!a || a.length !== balonlar.length) { a = balonlar.map(() => 0); saydam.set(h, a); }
  const merkez = (k: Kim) => ({ x: d[k].x + KAR_G / 2, y: d[k].y + KAR_Y / 2 });
  x.save();
  x.font = `600 ${YAZI}px ${r['--a-font'] || 'system-ui, sans-serif'}`;
  x.textBaseline = 'top';
  balonlar.forEach((b, i) => {
    const bx = b.x + 0.5, by = b.y + 0.5, yr = b.yaricap ?? 2.5;
    let yakin: Kim | null = null, enYakin = Infinity;
    for (const k of ['ates', 'su'] as Kim[]) {
      if (d[k].olu) continue;
      const m = merkez(k), u = Math.hypot(m.x - bx, m.y - by);
      if (u < yr && u < enYakin) { enYakin = u; yakin = k; }
    }
    a[i] += ((yakin ? 1 : 0) - a[i]) * 0.12;
    if (a[i] < 0.02) return;
    const al = Math.min(1, a[i]);
    const satirlar = satirla(x, b.metin, EN_GENIS);
    const sh = YAZI * 1.3;
    const w = Math.min(EN_GENIS, Math.max(...satirlar.map((s) => x.measureText(s).width))) + PAY * 2;
    const hgt = satirlar.length * sh + PAY * 2 - (sh - YAZI);
    const suz = Math.sin(zaman * 2 + i) * 0.06 - (1 - al) * 0.3; // belirirken hafifçe yukarı kayar
    const l = Math.max(h.g > w ? 0.1 : 0, Math.min(h.g - w - 0.1, bx - w / 2));
    const t = Math.max(0.1, by - 1.6 - hgt + suz);
    const kuyrukX = Math.max(l + 0.35, Math.min(l + w - 0.35, yakin ? merkez(yakin).x : bx));
    const renk = yakin === 'su' ? r['--a-damla'] : r['--a-kor'];
    x.globalAlpha = al;
    // gölge
    x.fillStyle = 'rgba(0,0,0,0.22)';
    x.beginPath(); yuvarlak(x, l + 0.06, t + 0.08, w, hgt, 0.3); x.fill();
    // balon + kuyruk
    x.beginPath();
    yuvarlak(x, l, t, w, hgt, 0.3);
    x.moveTo(kuyrukX - 0.22, t + hgt - 0.01);
    x.quadraticCurveTo(kuyrukX, t + hgt + 0.2, kuyrukX + 0.05, t + hgt + 0.42);
    x.quadraticCurveTo(kuyrukX + 0.12, t + hgt + 0.15, kuyrukX + 0.22, t + hgt - 0.01);
    x.fillStyle = r['--a-kar'] || '#fff';
    x.fill();
    x.lineWidth = 0.06; x.strokeStyle = renk || '#e2531f'; x.stroke();
    // yazı (açık zeminde her iki temada okunur koyu renk)
    x.fillStyle = '#1B2633';
    satirlar.forEach((s, n) => x.fillText(s, l + PAY, t + PAY + n * sh));
  });
  x.restore();
}
