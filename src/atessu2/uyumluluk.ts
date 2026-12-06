/**
 * Eski tablet/telefon tarayıcıları için yamalar (ör. iOS 15 Safari'de Canvas roundRect yok): pişirme bunlara dayanır,
 * eksik olunca kurulum çöker ve oyun başlamaz. Ayrıca yakalanmamış hatalar ekranda bildirilir (sessizce boş ekran kalmaz).
 */
type Yaricap = number | DOMPointInit | (number | DOMPointInit)[];
const proto = CanvasRenderingContext2D.prototype as CanvasRenderingContext2D & { roundRect?: unknown };
if (typeof proto.roundRect !== 'function') {
  proto.roundRect = function (this: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: Yaricap = 0): void {
    const ilk = Array.isArray(r) ? r[0] ?? 0 : r;
    let k = typeof ilk === 'number' ? ilk : (ilk.x ?? 0);
    k = Math.max(0, Math.min(k, Math.abs(w) / 2, Math.abs(h) / 2));
    this.moveTo(x + k, y);
    this.arcTo(x + w, y, x + w, y + h, k);
    this.arcTo(x + w, y + h, x, y + h, k);
    this.arcTo(x, y + h, x, y, k);
    this.arcTo(x, y, x + w, y, k);
    this.closePath();
  };
}
const P2 = typeof Path2D !== 'undefined' ? (Path2D.prototype as Path2D & { roundRect?: unknown }) : null;
if (P2 && typeof P2.roundRect !== 'function') P2.roundRect = proto.roundRect;

function bildir(ileti: string): void {
  const el = document.getElementById('bildirim');
  if (!el) return;
  el.textContent = 'Bir sorun oluştu: ' + ileti.slice(0, 160);
  el.hidden = false;
}
window.addEventListener('error', (e) => bildir(String(e.message || e.error)));
window.addEventListener('unhandledrejection', (e) => bildir(String((e.reason as Error)?.message ?? e.reason)));
