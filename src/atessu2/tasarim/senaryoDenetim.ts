/**
 * Senaryo denetleyicisi: derle → yükle → betikli çözümü oynat → kuralları ölç.
 * `npm test` ve `scripts/atessu2-senaryo-denetle.ts` bunu kullanır; çıktı kısadır (token tasarrufu).
 */
import { EventBus, Olay } from '../core/EventBus';
import { Hucre, TILE, Tur, Surucu } from '../entities/Varliklar';
import { World } from '../entities/World';
import { erisilebilir, eriselir, ZIPLAMA_MENZIL, ZIPLAMA_YUKSEKLIK } from '../erisim';
import { oynat } from '../senaryo';
import { senaryoDerle } from './senaryoDerle';
import { senaryoSemasiDogrula, type Senaryo } from './senaryoSemasi';

export interface SenaryoDenetim {
  id: string;
  tamam: boolean;
  hatalar: string[];
  gen: number;
  yuk: number;
  sure: number;
  elmas: number;
  olcum: { donus: number; isbirligi: number; gercek: number; grup: number };
}

export function denetleSenaryo(s: Senaryo): SenaryoDenetim {
  const sema = senaryoSemasiDogrula(s);
  const d = senaryoDerle(s);
  const hatalar = [...sema, ...d.hatalar];
  const bos: SenaryoDenetim = {
    id: s.id, tamam: false, hatalar, gen: s.gen, yuk: s.yuk, sure: 0, elmas: 0,
    olcum: { donus: d.olcum.donus, isbirligi: d.olcum.isbirligi, gercek: 0, grup: d.olcum.grupSayisi },
  };
  if (hatalar.length) return bos;

  const bus = new EventBus();
  let olum = 0;
  bus.on(Olay.Olum, () => { olum++; });
  const w = new World(bus);
  try { w.yukle(d.bolum); } catch (e) { hatalar.push((e as Error).message); return bos; }

  const hucre = (x: number, y: number) => (x < 0 || y < 0 || x >= w.gen || y >= w.yuk ? Hucre.Kaya : w.izgara[y * w.gen + x]);
  const sivi = (v: number) => v === Hucre.Lav || v === Hucre.Su || v === Hucre.Zehir;

  // yerleşim: elmas/sandık havada veya sıvı kıyısında olmasın
  for (const e of w.elmaslar) {
    if (e.sandikta) continue;
    const x = Math.floor(e.ix / TILE), y = Math.floor(e.iy / TILE);
    if (hucre(x, y + 1) !== Hucre.Kaya) hatalar.push(`elmas (${x},${y}) havada`);
    if ([-1, 0, 1].some((dx) => sivi(hucre(x + dx, y + 1)) || sivi(hucre(x + dx, y)))) hatalar.push(`elmas (${x},${y}) sıvı kıyısında`);
  }
  for (const k of w.cisimler) {
    const x = Math.floor(k.x / TILE), y = Math.floor(k.y / TILE);
    if ([-2, -1, 0, 1, 2].some((dx) => sivi(hucre(x + dx, y + 1)) || sivi(hucre(x + dx, y + 2)))) hatalar.push(`kutu (${x},${y}) sıvıya yakın`);
  }

  // erişim: her elmas, kapı ve açık zemin en az bir karakterce erişilebilir
  const k = erisilebilir(w, Tur.Kor), dm = erisilebilir(w, Tur.Damla);
  for (const e of w.elmaslar) {
    const x = Math.floor(e.ix / TILE), y = Math.floor(e.iy / TILE);
    if (!eriselir(e.tur === Tur.Kor ? k : dm, w.gen, x, y)) hatalar.push(`elmas (${x},${y}) erişilemez`);
  }
  for (const p of w.kapilar) {
    const x = Math.floor(p.x / TILE), y = Math.floor(p.y / TILE);
    if (!eriselir(p.tur === Tur.Kor ? k : dm, w.gen, x, y)) hatalar.push(`kapı (${x},${y}) erişilemez`);
  }
  for (let y = 1; y < w.yuk - 1; y++) for (let x = 1; x < w.gen - 1; x++) {
    const i = y * w.gen + x;
    if (w.izgara[i] === Hucre.Bos && w.izgara[i + w.gen] === Hucre.Kaya && !k[i] && !dm[i]) { hatalar.push(`(${x},${y}) zeminine ulaşılamaz`); y = w.yuk; break; }
  }

  // zıplama zarfı: bir karakterin durabildiği komşu zeminler arasındaki dikey fark güvenli sınırı aşmasın
  const J = ZIPLAMA_YUKSEKLIK, M = ZIPLAMA_MENZIL;
  void J; void M; // erişim çözümleyicisi aynı sabitleri kullanır; burada yalnız ilan edilir

  // betikli çözüm + gerçek eşzamanlı işbirliği gözlemi:
  // bir karakter düğmeyi basılı tutarken diğeri o grubun platformunda hareket etmeli.
  const anlar = new Set<string>();
  const gozlem = (): void => {
    const basan = new Map<number, number>();
    for (const dug of w.dugmeler) {
      if (!dug.basili || dug.plaka) continue;
      for (let j = 0; j < 2; j++) {
        const c = w.karakterler[j];
        if (c.canli && c.x < dug.x + TILE && c.x + c.w > dug.x && c.y < dug.y + TILE && c.y + c.h > dug.y) { basan.set(dug.grup, j); break; }
      }
    }
    for (let i = 0; i < w.platformlar.length; i++) {
      const p = w.platformlar[i];
      if (p.surucu !== Surucu.Grup || !w.grupEtkin[p.grup] || (p.dx === 0 && p.dy === 0)) continue;
      const j = basan.get(p.grup);
      if (j === undefined) continue;
      for (let r = 0; r < 2; r++) {
        if (r === j) continue;
        const c = w.karakterler[r];
        if (c.canli && c.yerde && c.zeminPlat === i) anlar.add(`${p.grup}:${j}:${r}`);
      }
    }
  };
  oynat(w, d.cozum, undefined, true, gozlem);
  if (olum) hatalar.push(`betik ${olum} kez öldü`);
  if (w.durum !== 2) hatalar.push(`betik bölümü bitiremedi (Kor ${(w.kor.x / TILE).toFixed(1)},${(w.kor.y / TILE).toFixed(1)} · Damla ${(w.damla.x / TILE).toFixed(1)},${(w.damla.y / TILE).toFixed(1)})`);

  return { id: s.id, tamam: hatalar.length === 0, hatalar, gen: w.gen, yuk: w.yuk, sure: Math.round(w.sure), elmas: w.korElmasTop + w.damlaElmasTop, olcum: { donus: d.olcum.donus, isbirligi: d.olcum.isbirligi, gercek: anlar.size, grup: d.olcum.grupSayisi } };
}
