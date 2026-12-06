/**
 * Bölüm denetimi (tek giriş noktası): bir tarifi derler ve oyunun bütün kurallarına göre sınar.
 * Ajanlar ve sınamalar ikisi de bunu kullanır; çıktı kısa tutulur (token tasarrufu).
 * Denetlenen: parça adları, zorluk beyanı ↔ puan, betikli çözüm (ölümsüz bitirir), elmas/sandık yerleşimi, erişilebilirlik, süre.
 */
import { World } from '../entities/World';
import { EventBus, Olay } from '../core/EventBus';
import { Hucre, TILE, Tur } from '../entities/Varliklar';
import { oynat } from '../senaryo';
import { erisilebilir, eriselir } from '../erisim';
import { derle, ZORLUK_ARALIK, type BolumTarifi } from './derle';

export interface DenetimSonuc { id: string; tamam: boolean; hatalar: string[]; puan: number; gen: number; sure: number; elmas: number }

export function denetle(t: BolumTarifi): DenetimSonuc {
  const hatalar: string[] = [];
  let d;
  try { d = derle(t); } catch (e) { return { id: t.id, tamam: false, hatalar: [(e as Error).message], puan: 0, gen: 0, sure: 0, elmas: 0 }; }
  const { bolum, cozum, puan } = d;
  const [lo, hi] = ZORLUK_ARALIK[t.zorluk];
  if (puan < lo || puan >= hi) hatalar.push(`zorluk '${t.zorluk}' ama puan ${puan} (aralık ${lo}–${hi})`);
  let olum = 0;
  const bus = new EventBus(); bus.on(Olay.Olum, () => { olum++; });
  const w = new World(bus);
  try { w.yukle(bolum); } catch (e) { hatalar.push((e as Error).message); return { id: t.id, tamam: false, hatalar, puan, gen: 0, sure: 0, elmas: 0 }; }
  // yerleşim ve erişim
  const h = (x: number, y: number) => (x < 0 || y < 0 || x >= w.gen || y >= w.yuk ? Hucre.Kaya : w.izgara[y * w.gen + x]);
  const sivi = (v: number) => v === Hucre.Lav || v === Hucre.Su || v === Hucre.Zehir;
  const k = erisilebilir(w, Tur.Kor), dm = erisilebilir(w, Tur.Damla);
  for (const e of w.elmaslar) {
    if (e.sandikta) continue;
    const x = Math.floor(e.ix / TILE), y = Math.floor(e.iy / TILE);
    if (h(x, y + 1) !== Hucre.Kaya) hatalar.push(`elmas (${x},${y}) havada`);
    if (!eriselir(e.tur === Tur.Kor ? k : dm, w.gen, x, y)) hatalar.push(`elmas (${x},${y}) erişilemez`);
  }
  for (const s of w.sandiklar) {
    const x = Math.floor(s.x / TILE), y = Math.floor(s.y / TILE);
    if ([-2, -1, 0, 1, 2].some((dx) => sivi(h(x + dx, y + 1)) || sivi(h(x + dx, y + 2)))) hatalar.push(`sandık (${x},${y}) sıvıya yakın`);
    if (!eriselir(k, w.gen, x, y) && !eriselir(dm, w.gen, x, y)) hatalar.push(`sandık (${x},${y}) erişilemez`);
  }
  for (let y = 1; y < w.yuk - 1; y++) for (let x = 1; x < w.gen - 1; x++) {
    const i = y * w.gen + x;
    if (w.izgara[i] === Hucre.Bos && w.izgara[i + w.gen] === Hucre.Kaya && !k[i] && !dm[i]) { hatalar.push(`(${x},${y}) zeminine ulaşılamaz`); break; }
  }
  // betikli çözüm
  oynat(w, cozum);
  if (olum) hatalar.push(`betik ${olum} kez öldü`);
  if (w.durum !== 2) hatalar.push(`betik bölümü bitiremedi (son konum Kor ${(w.kor.x / TILE).toFixed(1)}, Damla ${(w.damla.x / TILE).toFixed(1)})`);
  return { id: t.id, tamam: hatalar.length === 0, hatalar: hatalar.slice(0, 5), puan, gen: w.gen, sure: Math.round(w.sure), elmas: w.korElmasTop + w.damlaElmasTop };
}
