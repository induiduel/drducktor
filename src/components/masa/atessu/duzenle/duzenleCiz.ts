/** Düzenleyicinin şematik ızgara çizimi (oyun çizimi değil: kareler, harfler ve nesne çerçeveleri net görünsün). Renkler oyun jetonlarından. */
import type { AtesSuBolum } from '../../../../services/masa/motor/atesSuBolumler';
import { KATMANLAR, nesneAlan, nesneler, type Secim } from '../../../../services/masa/motor/atesSuDuzenle';

export type Jeton = (j: string) => string;

const ZEMIN: Record<string, string> = { '#': '--a-kaya', L: '--a-lav', W: '--a-su', Z: '--a-zehir' };
const HARF_RENK: Record<string, string> = { a: '--a-kor', A: '--a-kor', r: '--a-kor', s: '--a-damla', S: '--a-damla', b: '--a-damla' };
/** katman başına çerçeve rengi */
const KATMAN_RENK: Record<string, string> = {
  dugmeler: '--a-isik', kollar: '--a-isik', anahtarlar: '--a-isik', gecitler: '--a-mekanizma', platformlar: '--a-ahsap', teraziler: '--a-ahsap',
  borular: '--a-su', cubuklar: '--a-ahsap-2', halatlar: '--a-ahsap-2', bocekler: '--a-bocek', sarmasiklar: '--a-yaprak', canavarlar: '--a-hata',
  balonlar: '--a-kar', ozler: '--a-isik', yonca: '--a-yaprak', figur: '--a-kar',
};
const KISA: Record<string, string> = {
  dugmeler: 'dğm', kollar: 'kol', anahtarlar: 'anh', gecitler: 'gçt', platformlar: 'plt', teraziler: 'trz', borular: 'bor', cubuklar: 'çbk',
  halatlar: 'hlt', bocekler: 'bçk', sarmasiklar: 'srm', canavarlar: 'cnv', balonlar: '💬', ozler: 'öz', yonca: 'ync', figur: 'fgr',
};

export function izgaraCiz(c: HTMLCanvasElement, b: AtesSuBolum, renk: Jeton, secim: Secim | null, imlec: { i: number; j: number } | null, taslak: { x: number; y: number; w: number; h: number } | null) {
  const gy = b.harita.length, gx = b.harita[0].length;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const genislik = c.clientWidth || 600;
  const K = genislik / gx;
  c.style.height = `${K * gy}px`;
  if (c.width !== Math.round(genislik * dpr) || c.height !== Math.round(K * gy * dpr)) { c.width = Math.round(genislik * dpr); c.height = Math.round(K * gy * dpr); }
  const x = c.getContext('2d');
  if (!x) return;
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = renk('--a-gok'); x.fillRect(0, 0, c.width, c.height);
  x.setTransform(K * dpr, 0, 0, K * dpr, 0, 0);
  // kareler
  for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) {
    const h = b.harita[j][i] ?? '#';
    if (ZEMIN[h]) { x.fillStyle = renk(ZEMIN[h]); x.fillRect(i, h === '#' ? j : j + 0.3, 1, h === '#' ? 1 : 0.7); }
    else if (h !== ' ') {
      x.fillStyle = renk(HARF_RENK[h] || '--a-mekanizma');
      x.font = 'bold 0.7px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(h, i + 0.5, j + 0.55);
    }
  }
  // ızgara çizgileri
  x.strokeStyle = 'rgba(127,127,127,0.25)'; x.lineWidth = 1 / K;
  x.beginPath();
  for (let i = 0; i <= gx; i++) { x.moveTo(i, 0); x.lineTo(i, gy); }
  for (let j = 0; j <= gy; j++) { x.moveTo(0, j); x.lineTo(gx, j); }
  x.stroke();
  // nesneler
  x.font = '0.38px system-ui, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'top';
  for (const k of KATMANLAR) nesneler(b, k.anahtar).forEach((n, i) => {
    const a = nesneAlan(n);
    if (!a) return;
    const sec = secim?.anahtar === k.anahtar && secim.i === i;
    x.strokeStyle = renk(KATMAN_RENK[k.anahtar] || '--a-mekanizma');
    x.lineWidth = (sec ? 4 : 2) / K;
    x.setLineDash(sec ? [] : [4 / K, 3 / K]);
    x.strokeRect(a.x + 0.06, a.y + 0.06, Math.max(0.3, a.w) - 0.12, Math.max(0.3, a.h) - 0.12);
    x.setLineDash([]);
    x.fillStyle = x.strokeStyle;
    const hedef = typeof n.hedef === 'string' ? `→${n.hedef}` : typeof n.id === 'string' ? n.id : '';
    x.fillText(`${KISA[k.anahtar] ?? k.anahtar} ${hedef}`.trim(), a.x + 0.1, a.y + 0.1);
    // platform yolu
    if (k.anahtar === 'platformlar' && (typeof n.dx === 'number' || typeof n.dy === 'number')) {
      x.setLineDash([2 / K, 2 / K]);
      x.strokeRect(a.x + ((n.dx as number) || 0), a.y + ((n.dy as number) || 0), a.w, a.h);
      x.setLineDash([]);
    }
  });
  if (taslak) { x.strokeStyle = renk('--a-isik'); x.lineWidth = 3 / K; x.strokeRect(taslak.x, taslak.y, taslak.w, taslak.h); }
  if (imlec) { x.strokeStyle = renk('--a-kar'); x.lineWidth = 2 / K; x.strokeRect(imlec.i, imlec.j, 1, 1); }
}
