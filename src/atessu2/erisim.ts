/**
 * Erişilebilirlik çözümleyicisi (tasarım denetimi): bir karakterin bölümde ayak basabileceği hücreleri ızgara üzerinde
 * genişlemesine arar. Yürüme, düşme, zıplama (yerçekimi/zıplama hızından türetilen yükseklik ve menzil), baca akımı,
 * platformların bütün konumları, makara kefeleri, kopan halat salı ve itilebilir cisimlerin üstü hesaba katılır.
 * Düzenekler her durumlarında birden var sayılır (iyimser): burada erişilemeyen yer, oyunda kesinlikle erişilemez.
 */
import { Hucre, PlatTur, TILE, Tur } from './entities/Varliklar';
import { KOSU, YERCEKIMI, ZIPLAMA, type World } from './entities/World';

/** zıplamayla çıkılabilen en yüksek basamak (hücre) ve düz zıplamada aşılan en geniş yatay mesafe (hücre) */
export const ZIPLAMA_YUKSEKLIK = Math.floor((ZIPLAMA * ZIPLAMA) / (2 * YERCEKIMI) / TILE);
export const ZIPLAMA_MENZIL = Math.floor(((2 * ZIPLAMA) / YERCEKIMI) * KOSU / TILE);

export function erisilebilir(w: World, tur: Tur): Uint8Array {
  const G = w.gen, Y = w.yuk;
  const h = (x: number, y: number) => (x < 0 || y < 0 || x >= G || y >= Y ? Hucre.Kaya : w.izgara[y * G + x]);
  // karakterin giremeyeceği hücreler: kaya ve öldüren sıvılar (ateş perdesi Damla'ca söndürülebilir → geçilir)
  const yasak = (x: number, y: number) => {
    const v = h(x, y);
    if (v === Hucre.Kaya || v === Hucre.Zehir) return true;
    return tur === Tur.Kor ? v === Hucre.Su : v === Hucre.Lav;
  };
  const sivi = (x: number, y: number) => { const v = h(x, y); return v === Hucre.Lav || v === Hucre.Su || v === Hucre.Zehir; };
  // ek basılabilir hücreler (platformların ve cisimlerin üstü), akım sütunları
  const ek = new Uint8Array(G * Y), akim = new Uint8Array(G * Y);
  const ustune = (px: number, py: number, pw: number) => {
    const ry = Math.floor((py - 1) / TILE);
    for (let x = Math.floor(px / TILE); x <= Math.floor((px + pw - 1) / TILE); x++) if (x >= 0 && x < G && ry >= 0 && ry < Y) ek[ry * G + x] = 1;
  };
  for (const p of w.platformlar) {
    let y0 = Math.min(p.ay, p.by), y1 = Math.max(p.ay, p.by);
    if (p.tur === PlatTur.Asili) y1 = Y * TILE;
    for (const m of w.makaralar) if (w.platformlar[m.a] === p || w.platformlar[m.b] === p) { y0 = p.ay - m.menzil; y1 = p.ay + m.menzil; }
    const adim = Math.max(1, Math.ceil(Math.max(y1 - y0, Math.abs(p.bx - p.ax)) / 8));
    const n = Math.max(1, Math.ceil(Math.max(y1 - y0, Math.abs(p.bx - p.ax)) / adim));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      ustune(p.ax + (p.bx - p.ax) * t, y0 + (y1 - y0) * t, p.w);
    }
  }
  // kalkan köprüler: inik durumda menteşeden uzunluğu boyunca yatay
  for (const k of w.kopruler) ustune(k.yon > 0 ? k.hx : k.hx - k.uz, k.hy, k.uz);
  // itilebilir cisimler: kendi sırasında, altı katıyken engele dek kayabilir; üstü basamak olur
  for (const c of w.cisimler) {
    const cx = Math.floor((c.ix + c.w / 2) / TILE), cy = Math.floor((c.iy + c.h - 1) / TILE);
    ustune(c.ix, c.iy, c.w);
    for (const yon of [-1, 1]) for (let x = cx + yon; x > 0 && x < G - 1 && h(x, cy) !== Hucre.Kaya && h(x, cy + 1) === Hucre.Kaya; x += yon) if (cy - 1 >= 0) ek[(cy - 1) * G + x] = 1;
  }
  for (const b of w.bacalar) {
    const x = Math.floor(b.x / TILE), y = Math.floor(b.y / TILE);
    for (let k = 0; k <= b.yukseklik; k++) if (y - k >= 0) akim[(y - k) * G + x] = 1;
  }
  const dur = (x: number, y: number) => !yasak(x, y) && (h(x, y + 1) === Hucre.Kaya || sivi(x, y) || sivi(x, y + 1) || ek[y * G + x] === 1 || akim[y * G + x] === 1);
  // düşüş: ayak basılacak yere kadar
  const dus = (x: number, y: number): number => { while (y < Y - 1 && !dur(x, y) && !yasak(x, y + 1)) y++; return dur(x, y) ? y : -1; };

  const gor = new Uint8Array(G * Y), kuyruk: number[] = [];
  const kar = tur === Tur.Kor ? w.kor : w.damla;
  const bas = (x: number, y: number) => { if (x < 0 || y < 0 || x >= G || y >= Y || yasak(x, y)) return; const yy = dus(x, y); if (yy < 0 || gor[yy * G + x]) return; gor[yy * G + x] = 1; kuyruk.push(yy * G + x); };
  bas(Math.floor((kar.ix + kar.w / 2) / TILE), Math.floor((kar.iy + kar.h - 1) / TILE));
  const J = ZIPLAMA_YUKSEKLIK, M = ZIPLAMA_MENZIL;
  while (kuyruk.length) {
    const i = kuyruk.pop()!, x = i % G, y = (i / G) | 0;
    bas(x - 1, y); bas(x + 1, y);
    // akımda yukarı süzülme
    if (akim[i]) for (let k = 1; y - k >= 0 && akim[(y - k) * G + x] && !yasak(x, y - k); k++) { gor[(y - k) * G + x] = 1; kuyruk.push((y - k) * G + x); }
    // zıplama: önce dikey yükseliş (tavan engeli), sonra o yükseklikte yatay süzülüş
    for (let dy = 0; dy <= J; dy++) {
      if (dy > 0 && yasak(x, y - dy)) break;
      const menzil = dy === J ? Math.ceil(M / 2) : M;
      for (const yon of [-1, 1]) for (let dx = 1; dx <= menzil; dx++) {
        if (yasak(x + yon * dx, y - dy)) break;
        bas(x + yon * dx, y - dy);
      }
      if (dy > 0) bas(x, y - dy);
    }
  }
  return gor;
}

/** bir hücreye (o hücrede ya da hemen üstündeki/yanındaki duruşla) erişilir mi */
export function eriselir(gor: Uint8Array, gen: number, x: number, y: number): boolean {
  for (const [dx, dy] of [[0, 0], [0, -1], [-1, 0], [1, 0], [0, 1]]) { const i = (y + dy) * gen + x + dx; if (i >= 0 && i < gor.length && gor[i]) return true; }
  return false;
}
