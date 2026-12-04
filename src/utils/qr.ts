/**
 * Küçük QR kodu üreticisi (bayt kipi, hata düzeltme M, sürüm 1–10 → 213 bayta kadar). Ek paket yok.
 * Arkadaş bağlantısı gibi kısa metinler için. Doğrulama: scripts dışında, tarayıcıda okutulabilir; sınama `src/services/hesap/arac.sinama.ts`.
 */
const ECC_BLOK = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
const BLOK_SAYI = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];

function hamModul(v: number) {
  let r = (16 * v + 128) * v + 64;
  if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; }
  return r;
}
const veriKod = (v: number) => Math.floor(hamModul(v) / 8) - ECC_BLOK[v] * BLOK_SAYI[v];

/* GF(256), x^8 + x^4 + x^3 + x^2 + 1 */
function carp(x: number, y: number) {
  let z = 0;
  for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; }
  return z;
}
function bolen(d: number) {
  const r = new Array<number>(d).fill(0); r[d - 1] = 1;
  let kok = 1;
  for (let i = 0; i < d; i++) {
    for (let j = 0; j < d; j++) { r[j] = carp(r[j], kok); if (j + 1 < d) r[j] ^= r[j + 1]; }
    kok = carp(kok, 0x02);
  }
  return r;
}
function kalan(veri: number[], b: number[]) {
  const r = b.map(() => 0);
  for (const x of veri) {
    const f = x ^ (r.shift() as number); r.push(0);
    b.forEach((c, i) => { r[i] ^= carp(c, f); });
  }
  return r;
}

function hizalamaYerleri(v: number): number[] {
  if (v === 1) return [];
  const n = Math.floor(v / 7) + 2, adim = Math.floor((v * 8 + n * 3 + 5) / (n * 4 - 4)) * 2, l = [6];
  for (let p = v * 4 + 10; l.length < n; p -= adim) l.splice(1, 0, p);
  return l;
}

/** Metni QR matrisine çevirir (true = koyu). Sığmazsa hata atar. */
export function qrMatris(metin: string): boolean[][] {
  const bayt = [...new TextEncoder().encode(metin)];
  let v = 1;
  while (v <= 10 && 4 + (v < 10 ? 8 : 16) + bayt.length * 8 > veriKod(v) * 8) v++;
  if (v > 10) throw new Error('QR için metin çok uzun');
  // bit akışı
  const bit: number[] = [];
  const ekle = (x: number, n: number) => { for (let i = n - 1; i >= 0; i--) bit.push((x >>> i) & 1); };
  ekle(4, 4); ekle(bayt.length, v < 10 ? 8 : 16); bayt.forEach((b) => ekle(b, 8));
  const kap = veriKod(v) * 8;
  ekle(0, Math.min(4, kap - bit.length));
  ekle(0, (8 - (bit.length % 8)) % 8);
  for (let p = 0xec; bit.length < kap; p ^= 0xec ^ 0x11) ekle(p, 8);
  const veri: number[] = [];
  for (let i = 0; i < bit.length; i += 8) veri.push(parseInt(bit.slice(i, i + 8).join(''), 2));
  // bloklar + hata düzeltme, iç içe dizme
  const nb = BLOK_SAYI[v], ecl = ECC_BLOK[v], ham = Math.floor(hamModul(v) / 8);
  const kisaSayi = nb - (ham % nb), kisaUz = Math.floor(ham / nb), b = bolen(ecl);
  const bloklar: number[][] = [];
  for (let i = 0, k = 0; i < nb; i++) {
    const uz = kisaUz - ecl + (i < kisaSayi ? 0 : 1), d = veri.slice(k, k + uz); k += uz;
    const e = kalan(d, b);
    if (i < kisaSayi) d.push(0);
    bloklar.push([...d, ...e]);
  }
  const son: number[] = [];
  for (let i = 0; i < bloklar[0].length; i++) bloklar.forEach((bl, j) => { if (i !== kisaUz - ecl || j >= kisaSayi) son.push(bl[i]); });

  const N = v * 4 + 17;
  const m: boolean[][] = Array.from({ length: N }, () => new Array(N).fill(false));
  const islev: boolean[][] = Array.from({ length: N }, () => new Array(N).fill(false));
  const koy = (x: number, y: number, k: boolean) => { m[y][x] = k; islev[y][x] = true; };
  for (let i = 0; i < N; i++) { koy(6, i, i % 2 === 0); koy(i, 6, i % 2 === 0); }
  const bulucu = (x: number, y: number) => {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const d = Math.max(Math.abs(dx), Math.abs(dy)), xx = x + dx, yy = y + dy;
      if (xx >= 0 && xx < N && yy >= 0 && yy < N) koy(xx, yy, d !== 2 && d !== 4);
    }
  };
  bulucu(3, 3); bulucu(N - 4, 3); bulucu(3, N - 4);
  const hz = hizalamaYerleri(v);
  hz.forEach((ax, i) => hz.forEach((ay, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === hz.length - 1) || (i === hz.length - 1 && j === 0)) return;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) koy(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }));
  const bicim = (maske: number) => {
    const d = (0 << 3) | maske; // M = 00
    let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const bits = ((d << 10) | r) ^ 0x5412;
    const bt = (i: number) => ((bits >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) koy(8, i, bt(i));
    koy(8, 7, bt(6)); koy(8, 8, bt(7)); koy(7, 8, bt(8));
    for (let i = 9; i < 15; i++) koy(14 - i, 8, bt(i));
    for (let i = 0; i < 8; i++) koy(N - 1 - i, 8, bt(i));
    for (let i = 8; i < 15; i++) koy(8, N - 15 + i, bt(i));
    koy(8, N - 8, true);
  };
  bicim(0);
  if (v >= 7) {
    let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
    const bits = (v << 12) | r;
    for (let i = 0; i < 18; i++) { const k = ((bits >>> i) & 1) === 1, a = N - 11 + (i % 3), c = Math.floor(i / 3); koy(a, c, k); koy(c, a, k); }
  }
  // veri modülleri (zikzak)
  let i = 0;
  for (let sag = N - 1; sag >= 1; sag -= 2) {
    if (sag === 6) sag = 5;
    for (let dik = 0; dik < N; dik++) for (let j = 0; j < 2; j++) {
      const x = sag - j, yukari = ((sag + 1) & 2) === 0, y = yukari ? N - 1 - dik : dik;
      if (!islev[y][x] && i < son.length * 8) { m[y][x] = ((son[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; }
    }
  }
  // maske seçimi: koyu oranı ve uzun aynı renk dizileri en az olan
  const maskeli = (k: number) => m.map((sat, y) => sat.map((d, x) => {
    if (islev[y][x]) return d;
    const f = [(x + y) % 2 === 0, y % 2 === 0, x % 3 === 0, (x + y) % 3 === 0, (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
      ((x * y) % 2) + ((x * y) % 3) === 0, (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (((x + y) % 2) + ((x * y) % 3)) % 2 === 0][k];
    return f ? !d : d;
  }));
  const ceza = (a: boolean[][]) => {
    let p = 0, koyu = 0;
    for (let y = 0; y < N; y++) {
      let ks = 0, kd = 0;
      for (let x = 0; x < N; x++) {
        if (a[y][x]) koyu++;
        ks = x && a[y][x] === a[y][x - 1] ? ks + 1 : 1; if (ks === 5) p += 3; else if (ks > 5) p++;
        kd = x && a[x][y] === a[x - 1][y] ? kd + 1 : 1; if (kd === 5) p += 3; else if (kd > 5) p++;
        if (x && y && a[y][x] === a[y - 1][x] && a[y][x] === a[y][x - 1] && a[y][x] === a[y - 1][x - 1]) p += 3;
      }
    }
    return p + Math.floor(Math.abs(koyu * 20 - N * N * 10) / (N * N)) * 10;
  };
  let enIyi = 0, enAz = Infinity;
  for (let k = 0; k < 8; k++) { bicim(k); const c = ceza(maskeli(k)); if (c < enAz) { enAz = c; enIyi = k; } }
  bicim(enIyi);
  return maskeli(enIyi);
}

/** SVG yolu (her koyu modül 1×1 kare); viewBox = 0 0 N N, 4 modül sessiz alan çizen tarafın işi */
export function qrYol(metin: string): { yol: string; boyut: number } {
  const m = qrMatris(metin);
  let yol = '';
  m.forEach((sat, y) => sat.forEach((d, x) => { if (d) yol += `M${x} ${y}h1v1h-1z`; }));
  return { yol, boyut: m.length };
}
