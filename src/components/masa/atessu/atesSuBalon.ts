/**
 * Ateş ve Su — eğitim konuşma balonları (bölümdeki `balonlar`).
 * Dünya biriminde çizilir (1 = bir kare; `ciz`in dünya dönüşümü kurulu iken çağrılır). Bir karakter balonun
 * yarıçapına girince balon yumuşakça belirir, uzaklaşınca söner; hafifçe süzülür. Kuyruk konuşan karaktere bakar.
 */
import type { Dunya, Hazir, Kim } from '../../../services/masa/motor/atesSuFizik';
import { KAR_G, KAR_Y } from '../../../services/masa/motor/atesSuFizik';

/** bölüm başına balon durumu: saydamlık (kare kare yumuşar), okunma süresi, okunup bitti mi; satır önbelleği */
interface BalonDurum { a: number[]; sure: number[]; bitti: boolean[]; satir: (string[] | null)[]; gen: number[]; son: number }
const durumlar = new WeakMap<Hazir, BalonDurum>();
/** bir balonun ekranda kalma süresi (sn): okuma hızına göre; sonra söner, karakter çıkıp yeniden girerse yine açılır */
const okumaSuresi = (metin: string) => 4 + metin.length * 0.06;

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
  let du = durumlar.get(h);
  if (!du || du.a.length !== balonlar.length) {
    du = { a: balonlar.map(() => 0), sure: balonlar.map(() => 0), bitti: balonlar.map(() => false), satir: balonlar.map(() => null), gen: balonlar.map(() => 0), son: zaman };
    durumlar.set(h, du);
  }
  const dt = Math.max(0, Math.min(0.1, zaman - du.son)); du.son = zaman;
  const merkez = (k: Kim) => ({ x: d[k].x + KAR_G / 2, y: d[k].y + KAR_Y / 2 });
  // Aynı anda yalnız bir balon: menzilinde karakter olan, okunmamış balonlardan karaktere en yakını (üst üste binme yok)
  const yakinlar: (Kim | null)[] = balonlar.map(() => null);
  let secili = -1, secUzak = Infinity;
  balonlar.forEach((b, i) => {
    const bx = b.x + 0.5, by = b.y + 0.5, yr = b.yaricap ?? 2.5;
    let enYakin = Infinity;
    for (const k of ['ates', 'su'] as Kim[]) {
      if (d[k].olu) continue;
      const m = merkez(k), u = Math.hypot(m.x - bx, m.y - by);
      if (u < yr && u < enYakin) { enYakin = u; yakinlar[i] = k; }
    }
    if (!yakinlar[i]) { du!.bitti[i] = false; du!.sure[i] = 0; } // menzilden çıkınca yeniden okunabilir
    else if (!du!.bitti[i] && enYakin < secUzak) { secUzak = enYakin; secili = i; }
  });
  x.save();
  x.font = `600 ${YAZI}px ${r['--a-font'] || 'system-ui, sans-serif'}`;
  x.textBaseline = 'top';
  const a = du.a;
  balonlar.forEach((b, i) => {
    const bx = b.x + 0.5, by = b.y + 0.5, yakin = yakinlar[i];
    if (i === secili) { du!.sure[i] += dt; if (du!.sure[i] > okumaSuresi(b.metin)) du!.bitti[i] = true; }
    a[i] += ((i === secili ? 1 : 0) - a[i]) * 0.12;
    if (a[i] < 0.02) return;
    const al = Math.min(1, a[i]);
    if (!du!.satir[i]) { const st = satirla(x, b.metin, EN_GENIS); du!.satir[i] = st; du!.gen[i] = Math.min(EN_GENIS, Math.max(...st.map((s) => x.measureText(s).width))); }
    const satirlar = du!.satir[i]!;
    const sh = YAZI * 1.3;
    const w = du!.gen[i] + PAY * 2;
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
