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
  // ek mekanizmaların basılabilir yüzeyleri (vagon, kırılgan bulut, sarmaşık, kemik köprü) ve akıntı/ışınlanma
  for (const k of w.mekanik) {
    const d = k.durum as Record<string, unknown> | unknown[];
    const dizi = Array.isArray(d) ? d : [];
    if (k.m.ad === 'vagon') for (const v of dizi as { plat: number }[]) { const p = w.platformlar[v.plat]; if (p) ustune(p.ax, p.ay, p.w); }
    else if (k.m.ad === 'kirilganBulut' || k.m.ad === 'kemikKopru' || k.m.ad === 'egikGuverte') for (const v of dizi as { x: number; y: number; w: number }[]) ustune(v.x, v.y, v.w);
    else if (k.m.ad === 'sarmasik') for (const v of dizi as { x: number; y: number; boy: number }[]) { const x = Math.floor(v.x / TILE), y1 = Math.floor((v.y + v.boy) / TILE); for (let y = Math.floor(v.y / TILE); y <= y1; y++) if (x >= 0 && x < G && y >= 0 && y < Y) ek[y * G + x] = 1; }
    else if (k.m.ad === 'isinlanma') for (const v of dizi as { ax: number; ay: number; bx: number; by: number }[]) for (const [px, py] of [[v.ax, v.ay], [v.bx, v.by]]) ustune(px - TILE / 2, py + TILE / 2, TILE);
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
  // kükürt fırlatmaları: fırlatma tabanına ulaşılıyorsa üstündeki sütun (geniş) erişilebilir sayılır
  for (const k of w.mekanik) if (k.m.ad === 'kukurt') for (const v of k.durum as { x: number; y: number }[]) {
    const bx = Math.floor(v.x / TILE), by = Math.floor(v.y / TILE);
    let taban = false;
    for (let dx = -2; dx <= 2 && !taban; dx++) for (let dy = 0; dy <= 1 && !taban; dy++) if (eriselir(gor, G, bx + dx, by + dy)) taban = true;
    if (!taban) continue;
    for (let dy = 1; dy <= 11; dy++) { const y = by - dy; if (y < 0) break; for (let dx = -3; dx <= 9; dx++) { const x = bx + dx; if (x >= 0 && x < G && !yasak(x, y)) gor[y * G + x] = 1; } }
  }
  // boru fırlatması: ağza ulaşılıyorsa ileri-yukarı sütun erişilebilir sayılır
  for (const k of w.mekanik) if (k.m.ad === 'boru') for (const v of k.durum as { x: number; y: number; yon: 1 | -1 }[]) {
    const bx = Math.floor(v.x / TILE), by = Math.floor(v.y / TILE);
    let taban = false;
    for (let dx = -1; dx <= 1 && !taban; dx++) if (eriselir(gor, G, bx + dx, by)) taban = true;
    if (!taban) continue;
    for (let dy = 1; dy <= 8; dy++) { const y = by - dy; if (y < 0) break; for (let dx = 0; dx <= 12; dx++) { const x = bx + v.yon * dx; if (x >= 0 && x < G && !yasak(x, y)) gor[y * G + x] = 1; } }
  }
  // sarmaşık tırmanma: sütun tamamen tırmanılabilir; tepenin yanındaki basamaklar da erişilir
  for (const k of w.mekanik) if (k.m.ad === 'sarmasik') for (const v of k.durum as { x: number; y: number; boy: number }[]) {
    const x = Math.floor(v.x / TILE), y0 = Math.floor(v.y / TILE), y1 = Math.floor((v.y + v.boy) / TILE);
    for (let y = Math.max(0, y0); y <= y1 && y < Y; y++) {
      gor[y * G + x] = 1;
      for (const yon of [-1, 1]) for (let d = 1; d <= 2; d++) { const xx = x + yon * d; if (xx >= 0 && xx < G && !yasak(xx, y)) gor[y * G + xx] = 1; }
    }
  }
  // ışınlanma çiftleri: bir uca ulaşan diğer uca da ulaşır (yineleme ile yayılır)
  const ciftler: [number, number][] = [];
  for (const k of w.mekanik) if (k.m.ad === 'isinlanma') for (const v of k.durum as { ax: number; ay: number; bx: number; by: number }[]) {
    const a = Math.floor(v.ay / TILE) * G + Math.floor(v.ax / TILE), b = Math.floor(v.by / TILE) * G + Math.floor(v.bx / TILE);
    ciftler.push([a, b]);
  }
  if (ciftler.length) {
    for (let tur2 = 0; tur2 < 4; tur2++) for (const [a, b] of ciftler) {
      const ea = eriselir(gor, G, a % G, (a / G) | 0), eb = eriselir(gor, G, b % G, (b / G) | 0);
      if (ea && !eb) bas(b % G, (b / G) | 0);
      if (eb && !ea) bas(a % G, (a / G) | 0);
    }
  }
  return gor;
}

/** bir hücreye (o hücrede ya da hemen üstündeki/yanındaki duruşla) erişilir mi */
export function eriselir(gor: Uint8Array, gen: number, x: number, y: number): boolean {
  for (const [dx, dy] of [[0, 0], [0, -1], [-1, 0], [1, 0], [0, 1]]) { const i = (y + dy) * gen + x + dx; if (i >= 0 && i < gor.length && gor[i]) return true; }
  return false;
}
