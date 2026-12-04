/**
 * Dama (Türk daması) — saf kural motoru (2 oyuncu, 8×8, 16'şar taş).
 * Kare dizini i = satır * 8 + sütun; satır 0 en üst. Beyaz (b) 5–6. satırlarda başlar ve yukarı (satır azalarak) ilerler,
 * siyah (s) 1–2. satırlarda başlar, aşağı ilerler. Beyaz başlar (her elde başlayan değişir; başlayan hep beyazdır).
 * Kurallar:
 *   - Taş bir kare ileri ya da yana gider; geri gitmez. Dama (uç sıraya varan taş) yatay/dikey istediği kadar gider.
 *   - Alma zorunludur ve yatay/dikeydir: taş bitişik rakibin üstünden atlar; dama aradaki boşluklarla uzaktan alır,
 *     arkasındaki herhangi bir boş kareye konar. Alınan taş hemen kalkar; alma sürebiliyorsa sürer.
 *     Dama bir alma dizisinde 180° geri dönemez.
 *   - En çok taş alan dizi zorunludur (taş/dama ayrımı yok).
 *   - Taş, hamlesi uç sırada biterse dama olur (alma dizisinin ortasında uç sıraya değmek yetmez).
 *   - Hamlesi kalmayan (taşı bitmiş ya da kımıldayamayan) kaybeder. Teslim olan kaybeder.
 *   - Berabere: iki tarafta da yalnız birer dama kaldıysa ya da 50 yarım hamle (her taraf 25) boyunca alma ve taş (dama olmayan) hamlesi yoksa.
 * Bot: alfa-beta arama (kolay 1, orta 3, zor 5 kat derinlik; düğüm bütçeli).
 */
import type { BotZorluk, ElSonuc, Motor, OdaAyar, Olay, Rng, Takim } from '../tipler';

export type DamaRenk = 'b' | 's';
/** Kare içeriği: '' boş, 'b'/'s' taş, 'B'/'S' dama */
export type DamaKare = '' | 'b' | 's' | 'B' | 'S';
/** yol: başlangıç karesi ve her konulan kare (alma dizisinde ara konaklar dahil) */
export type DamaHamle = { t: 'oyna'; yol: number[] } | { t: 'teslim' };
export interface DamaYasal { yol: number[]; al: number[] }

export interface DamaGorunum {
  tur: 'dama';
  elNo: number;
  sira: string;
  tahta: DamaKare[];
  renkler: Record<string, DamaRenk>;
  /** Bakanın sırasıysa yasal hamleler */
  yasal: DamaYasal[];
  son: { yol: number[]; al: number[] } | null;
  sessiz: number;
  bitti: boolean;
  aciklama: string | null;
}

export interface DamaDurum {
  tur: 'dama';
  elNo: number;
  /** [beyaz, siyah] */
  oyuncular: [string, string];
  tahta: DamaKare[];
  sira: DamaRenk;
  son: { yol: number[]; al: number[] } | null;
  /** Alma ve taş hamlesi olmadan geçen yarım hamle */
  sessiz: number;
  zorluk: BotZorluk;
  sonuc: ElSonuc | null;
}

const karsi = (r: DamaRenk): DamaRenk => (r === 'b' ? 's' : 'b');
const renkOf = (k: DamaKare): DamaRenk | null => (k ? (k.toLowerCase() as DamaRenk) : null);
const damaMi = (k: DamaKare) => k === 'B' || k === 'S';
const ileri = (r: DamaRenk) => (r === 'b' ? -1 : 1);
const YON: [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const icinde = (r: number, c: number) => r >= 0 && r < 8 && c >= 0 && c < 8;

export function damaBaslangic(): DamaKare[] {
  const t: DamaKare[] = Array(64).fill('');
  for (let c = 0; c < 8; c++) { t[8 + c] = 's'; t[16 + c] = 's'; t[40 + c] = 'b'; t[48 + c] = 'b'; }
  return t;
}

/** Taşın gidebildiği yönler (taş: ileri + yanlar; dama: dört yön) */
const yonler = (k: DamaKare): [number, number][] => (damaMi(k) ? YON : YON.filter(([dr]) => dr !== -ileri(renkOf(k)!)));

function almaDizileri(t: DamaKare[], bas: number): DamaYasal[] {
  const tas = t[bas], renk = renkOf(tas)!, dama = damaMi(tas), son: DamaYasal[] = [];
  const dfs = (t: DamaKare[], i: number, yol: number[], al: number[], onceki: [number, number] | null) => {
    let devam = false;
    const r = Math.floor(i / 8), c = i % 8;
    for (const [dr, dc] of yonler(tas)) {
      if (onceki && dama && dr === -onceki[0] && dc === -onceki[1]) continue; // dama geri dönemez
      if (!dama) {
        const r1 = r + dr, c1 = c + dc, r2 = r + 2 * dr, c2 = c + 2 * dc;
        if (!icinde(r2, c2)) continue;
        const a = r1 * 8 + c1, h = r2 * 8 + c2;
        if (renkOf(t[a]) !== karsi(renk) || t[h]) continue;
        const y = t.slice(); y[a] = ''; y[i] = ''; y[h] = tas;
        devam = true; dfs(y, h, [...yol, h], [...al, a], [dr, dc]);
      } else {
        let rr = r + dr, cc = c + dc;
        while (icinde(rr, cc) && !t[rr * 8 + cc]) { rr += dr; cc += dc; }
        if (!icinde(rr, cc) || renkOf(t[rr * 8 + cc]) !== karsi(renk)) continue;
        const a = rr * 8 + cc;
        rr += dr; cc += dc;
        while (icinde(rr, cc) && !t[rr * 8 + cc]) {
          const h = rr * 8 + cc, y = t.slice(); y[a] = ''; y[i] = ''; y[h] = tas;
          devam = true; dfs(y, h, [...yol, h], [...al, a], [dr, dc]);
          rr += dr; cc += dc;
        }
      }
    }
    if (!devam && al.length) son.push({ yol, al });
  };
  dfs(t, bas, [bas], [], null);
  return son;
}

/** Sıradaki rengin bütün yasal hamleleri (alma zorunlu, en çok alan dizi zorunlu) */
export function damaYasal(t: DamaKare[], renk: DamaRenk): DamaYasal[] {
  let almalar: DamaYasal[] = [];
  for (let i = 0; i < 64; i++) if (renkOf(t[i]) === renk) almalar.push(...almaDizileri(t, i));
  if (almalar.length) {
    const en = Math.max(...almalar.map((a) => a.al.length));
    almalar = almalar.filter((a) => a.al.length === en);
    return almalar;
  }
  const r: DamaYasal[] = [];
  for (let i = 0; i < 64; i++) {
    const k = t[i];
    if (renkOf(k) !== renk) continue;
    const sr = Math.floor(i / 8), sc = i % 8;
    for (const [dr, dc] of yonler(k)) {
      let rr = sr + dr, cc = sc + dc;
      while (icinde(rr, cc) && !t[rr * 8 + cc]) {
        r.push({ yol: [i, rr * 8 + cc], al: [] });
        if (!damaMi(k)) break;
        rr += dr; cc += dc;
      }
    }
  }
  return r;
}

/** Hamleyi tahtaya uygula (terfi dahil); girdi değişmez */
export function damaUygula(t: DamaKare[], h: DamaYasal): DamaKare[] {
  const y = t.slice(), bas = h.yol[0], son = h.yol[h.yol.length - 1];
  let tas = y[bas];
  for (const a of h.al) y[a] = '';
  y[bas] = '';
  const r = Math.floor(son / 8);
  if (tas === 'b' && r === 0) tas = 'B';
  if (tas === 's' && r === 7) tas = 'S';
  y[son] = tas;
  return y;
}

const ayni = (a: number[], b: number[]) => a.length === b.length && a.every((x, i) => x === b[i]);

function sonuclandir(d: DamaDurum, kazanan: string | null, aciklama: string): ElSonuc {
  return {
    neden: kazanan ? 'bitti' : 'berabere', kazananlar: kazanan ? [kazanan] : [],
    satirlar: d.oyuncular.map((id) => ({ id, puan: id === kazanan ? 1 : 0, kalan: 0, kazandi: id === kazanan, cezalar: [], aciklama })),
  };
}

/* ---------------- bot ---------------- */

function degerlendir(t: DamaKare[], renk: DamaRenk): number {
  let p = 0;
  for (let i = 0; i < 64; i++) {
    const k = t[i];
    if (!k) continue;
    const r = Math.floor(i / 8), c = i % 8;
    let v: number;
    if (damaMi(k)) v = 320;
    else {
      const ilerleme = k === 'b' ? 6 - r : r - 1; // başlangıçtan kaç sıra ilerledi
      v = 100 + ilerleme * ilerleme * 1.5 + (c > 0 && c < 7 ? 2 : 0);
    }
    p += renkOf(k) === renk ? v : -v;
  }
  return p;
}

const MAT = 100000;
interface Arama { dugum: number; butce: number; asti: boolean }

function negamax(t: DamaKare[], renk: DamaRenk, derinlik: number, alfa: number, beta: number, ply: number, a: Arama): number {
  if (++a.dugum > a.butce) { a.asti = true; return 0; }
  const hamleler = damaYasal(t, renk);
  if (!hamleler.length) return -MAT + ply;
  // Alma sürüyorsa derinlik bitse de sakin konuma kadar bak (en çok 4 kat)
  if (derinlik <= 0 && (!hamleler[0].al.length || derinlik <= -4)) return degerlendir(t, renk);
  let en = -Infinity;
  for (const h of hamleler) {
    const p = -negamax(damaUygula(t, h), karsi(renk), derinlik - 1, -beta, -alfa, ply + 1, a);
    if (a.asti) return 0;
    if (p > en) en = p;
    if (p > alfa) alfa = p;
    if (alfa >= beta) break;
  }
  return en;
}

const DERINLIK: Record<BotZorluk, number> = { kolay: 1, orta: 3, zor: 5 };
const GURULTU: Record<BotZorluk, number> = { kolay: 90, orta: 15, zor: 0 };

export function damaBotSec(t: DamaKare[], renk: DamaRenk, zorluk: BotZorluk, rng: Rng): DamaYasal | null {
  const hamleler = damaYasal(t, renk);
  if (!hamleler.length) return null;
  if (hamleler.length === 1) return hamleler[0];
  let secim = hamleler[0];
  for (let d = 1; d <= DERINLIK[zorluk]; d++) {
    const a: Arama = { dugum: 0, butce: 120000, asti: false };
    let en = -Infinity, sec = secim;
    // Önceki derinliğin en iyisi önce denensin
    const sira = [secim, ...hamleler.filter((h) => h !== secim)];
    for (const h of sira) {
      const p = -negamax(damaUygula(t, h), karsi(renk), d - 1, -Infinity, -en, 1, a) + rng() * GURULTU[zorluk];
      if (a.asti) break;
      if (p > en) { en = p; sec = h; }
    }
    if (a.asti) break;
    secim = sec;
  }
  return secim;
}

/* ---------------- motor ---------------- */

function elBaslat(g: { oyuncular: { id: string; takim?: Takim }[]; elNo: number; baslayan: number; rng: Rng; ayar?: Partial<OdaAyar> }): DamaDurum {
  if (g.oyuncular.length !== 2) throw new Error('Dama 2 oyuncuyla oynanır.');
  const b = Number.isInteger(g.baslayan) ? ((g.baslayan % 2) + 2) % 2 : 0;
  const z = g.ayar?.botZorluk;
  return {
    tur: 'dama', elNo: g.elNo, oyuncular: [g.oyuncular[b].id, g.oyuncular[(b + 1) % 2].id],
    tahta: damaBaslangic(), sira: 'b', son: null, sessiz: 0,
    zorluk: z === 'kolay' || z === 'zor' ? z : 'orta', sonuc: null,
  };
}

const idOf = (d: DamaDurum, r: DamaRenk) => d.oyuncular[r === 'b' ? 0 : 1];

export const damaMotor: Motor = {
  tur: 'dama', min: 2, max: 2,
  elBaslat,

  uygula(durum, oyuncu, hamle) {
    const d = durum as DamaDurum, h = hamle as Partial<{ t: string; yol: unknown }> | null;
    if (d.sonuc) return { hata: 'Oyun bitti.' };
    const renk: DamaRenk | null = d.oyuncular[0] === oyuncu ? 'b' : d.oyuncular[1] === oyuncu ? 's' : null;
    if (!renk) return { hata: 'Bu masada oyuncu değilsin.' };
    if (h?.t === 'teslim') {
      return { durum: { ...d, sonuc: sonuclandir(d, idOf(d, karsi(renk)), `${renk === 'b' ? 'Beyaz' : 'Siyah'} teslim oldu`) }, olaylar: [{ t: 'teslim', o: oyuncu }, { t: 'elBitti' }] };
    }
    if (renk !== d.sira) return { hata: 'Sıra sende değil.' };
    if (h?.t !== 'oyna' || !Array.isArray(h.yol)) return { hata: 'Geçersiz hamle.' };
    const yol = (h.yol as unknown[]).map(Number);
    const yasal = damaYasal(d.tahta, renk);
    const sec = yasal.find((y) => ayni(y.yol, yol))
      // İstemci yalnız baş ve son kareyi yollamışsa (tek yol varsa) kabul et
      ?? (yol.length === 2 ? yasal.find((y) => y.yol[0] === yol[0] && y.yol[y.yol.length - 1] === yol[1]) : undefined);
    if (!sec) {
      if (yasal.some((y) => y.al.length)) return { hata: `Alma zorunlu: en çok taş alan hamleyi (${yasal[0].al.length}) oynamalısın.` };
      return { hata: 'Bu hamle kurala uygun değil.' };
    }
    const tasHamlesi = !damaMi(d.tahta[sec.yol[0]]);
    const tahta = damaUygula(d.tahta, sec);
    const y: DamaDurum = { ...d, tahta, sira: karsi(renk), son: { yol: sec.yol, al: sec.al }, sessiz: sec.al.length || tasHamlesi ? 0 : d.sessiz + 1 };
    const olaylar: Olay[] = [{ t: 'oynadi', o: oyuncu, al: sec.al.length, dama: !damaMi(d.tahta[sec.yol[0]]) && damaMi(tahta[sec.yol[sec.yol.length - 1]]) }];
    const rakipYasal = damaYasal(tahta, y.sira);
    const say = (r: DamaRenk) => tahta.filter((k) => renkOf(k) === r);
    if (!rakipYasal.length) {
      y.sonuc = sonuclandir(d, oyuncu, say(y.sira).length ? 'Rakibin oynayacak hamlesi kalmadı' : 'Rakibin bütün taşları alındı');
      olaylar.push({ t: 'elBitti' });
    } else if (say('b').length === 1 && say('s').length === 1 && damaMi(say('b')[0]) && damaMi(say('s')[0])) {
      y.sonuc = sonuclandir(d, null, 'Birer dama kaldı: berabere'); olaylar.push({ t: 'elBitti' });
    } else if (y.sessiz >= 50) {
      y.sonuc = sonuclandir(d, null, '50 yarım hamledir alma ya da taş hamlesi yok: berabere'); olaylar.push({ t: 'elBitti' });
    } else olaylar.push({ t: 'sira', o: idOf(d, y.sira) });
    return { durum: y, olaylar };
  },

  gorunum(durum, bakan) {
    const d = durum as DamaDurum;
    const sira = idOf(d, d.sira);
    const g: DamaGorunum = {
      tur: 'dama', elNo: d.elNo, sira, tahta: d.tahta,
      renkler: { [d.oyuncular[0]]: 'b', [d.oyuncular[1]]: 's' },
      yasal: !d.sonuc && bakan === sira ? damaYasal(d.tahta, d.sira) : [],
      son: d.son, sessiz: d.sessiz, bitti: !!d.sonuc, aciklama: d.sonuc?.satirlar[0]?.aciklama ?? null,
    };
    return g;
  },

  botHamle(durum, bot, rng) {
    const d = durum as DamaDurum;
    if (d.sonuc || idOf(d, d.sira) !== bot) return null;
    const h = damaBotSec(d.tahta, d.sira, d.zorluk, rng);
    return h ? { t: 'oyna', yol: h.yol } : { t: 'teslim' };
  },

  sonuc: (durum) => (durum as DamaDurum).sonuc,
};
