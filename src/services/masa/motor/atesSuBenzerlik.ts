/**
 * Bölüm benzerliği (B1): iki bölümün kare ızgarası ve nesne yerleşimi ne kadar örtüşüyor.
 * İz: iç karelerdeki duvar (#), sıvı (~), başlangıç/kapı/sandık/taş, düğme ve geçit kareleri; tamamen dolu satırlar sayılmaz.
 * Benzerlik iki izin Jaccard oranıdır (0 … 1). Aynı iskeleti kopyalayan bölümleri yakalamak için.
 */
import type { AtesSuBolum } from './atesSuBolumler';

export const BENZERLIK_ESIK = 0.85;

export function bolumIzi(b: AtesSuBolum): Set<string> {
  const s = new Set<string>();
  b.harita.forEach((r, y) => {
    if (y === 0 || y === b.harita.length - 1 || /^#+$/.test(r)) return;
    for (let x = 1; x < r.length - 1; x++) {
      const c = r[x];
      if (c === '#') s.add(`${x},${y},#`);
      else if ('LWZ'.includes(c)) s.add(`${x},${y},~`);
      else if ('aAsS'.includes(c)) s.add(`${x},${y},${c.toLowerCase()}`);
      else if ('kT'.includes(c)) s.add(`${x},${y},k`);
    }
  });
  for (const d of b.dugmeler) s.add(`${d.x},${d.y},d`);
  for (const g of b.gecitler) for (let dx = 0; dx < g.w; dx++) for (let dy = 0; dy < g.h; dy++) s.add(`${g.x + dx},${g.y + dy},g`);
  return s;
}

export function benzerlik(a: AtesSuBolum, b: AtesSuBolum): number {
  const x = bolumIzi(a), y = bolumIzi(b);
  let ortak = 0;
  for (const k of x) if (y.has(k)) ortak++;
  return ortak / (x.size + y.size - ortak || 1);
}
