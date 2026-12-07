/**
 * Sınama ve ölçüm için betikli oynatma. Bir adım iki karakterin komutlarını birlikte yürütür; adım, iki komut da
 * bitince (ya da zaman aşımında) biter. Komutlar (x hücre biriminde, karakter merkezi):
 *   ['git', x]          yürüyerek x'e var
 *   ['atla', x]         x yönüne koşarken zıpla, x'i geçip yere inince bit
 *   ['dur', kare]       kıpırdamadan bekle
 *   ['bas', kare, yon]  yon yönüne itmeyi kare boyunca sürdür (kol çekme, kutu itme)
 *   ['plat', i, y]      i. platformun üst kenarı y'ye gelene dek bekle
 *   ['at', yon, kare]   yon'a dön, atışı kare boyunca doldur, bırak (eğik atış)
 */
import { FIXED_DT } from './core/GameLoop';
import type { World } from './entities/World';
import { TILE, type Karakter } from './entities/Varliklar';
import type { Girdi } from './entities/World';

export type Komut = ['git', number] | ['atla', number] | ['dur', number] | ['bas', number, number] | ['plat', number, number] | ['at', number, number] | ['bin', number, number] | null;
export interface Adim { k?: Komut; d?: Komut; en?: number }

class Yurutucu {
  sayac = 0;
  havaGordu = false;
  bitti = false;
  basla(): void { this.sayac = 0; this.havaGordu = false; this.bitti = false; }
  /** girdiyi ayarlar */
  adim(w: World, c: Karakter, g: Girdi, kom: Komut): void {
    g.eksen = 0;
    g.at = false;
    const zOnce = g.zipla;
    g.zipla = false;
    if (!kom || this.bitti) { this.bitti = true; return; }
    const mx = (c.x + c.w / 2) / TILE;
    this.sayac++;
    switch (kom[0]) {
      case 'git': {
        const fark = kom[1] - mx;
        if (Math.abs(fark) < 0.12 && Math.abs(c.vx) < 30) { this.bitti = true; return; }
        g.eksen = Math.abs(fark) < 0.6 ? Math.sign(fark) * Math.max(0.25, Math.abs(fark)) : Math.sign(fark);
        if (Math.abs(fark) < 0.12) g.eksen = 0;
        break;
      }
      case 'atla': {
        const yon = Math.sign(kom[1] - mx);
        if (!c.yerde) this.havaGordu = true;
        if (this.havaGordu && c.yerde && (yon === 0 || (kom[1] - mx) * (this.sonYon || 1) <= 0.05)) { this.bitti = true; return; }
        if (yon !== 0) this.sonYon = yon;
        g.eksen = this.havaGordu && Math.abs(kom[1] - mx) < 0.1 ? 0 : (yon || this.sonYon);
        g.zipla = !this.havaGordu || c.vy < 0;
        if (g.zipla && !zOnce) g.ziplaBasildi = true;
        break;
      }
      case 'dur': if (this.sayac >= kom[1]) this.bitti = true; break;
      case 'bas': g.eksen = kom[2]; if (this.sayac >= kom[1]) this.bitti = true; break;
      case 'at':
        if (this.sayac === 1) c.yon = kom[1];
        if (this.sayac <= kom[2]) g.at = true; else if (this.sayac > kom[2] + 20) this.bitti = true;
        break;
      case 'plat': {
        const p = w.platformlar[kom[1]];
        if (!p) throw new Error(`betik: ${kom[1]}. platform yok`);
        if (Math.abs(p.y / TILE - kom[2]) < 0.05) this.bitti = true;
        break;
      }
      case 'bin': {
        // i < 0: konumu x'e en yakın platformu bul (birleşik bölümlerde platform sırası değişebilir)
        let p = kom[1] >= 0 ? w.platformlar[kom[1]] : undefined;
        if (!p) { let en = Infinity; for (const q of w.platformlar) { const d = Math.abs(q.x / TILE - kom[2]); if (d < en) { en = d; p = q; } } }
        if (p && Math.abs(p.x / TILE - kom[2]) < 0.25) this.bitti = true;
        break;
      }
    }
  }
  sonYon = 0;
}

const yk = new Yurutucu(), yd = new Yurutucu();

/** betiği oynatır; her adımın sonunda izle çağrılır. Dünya bitince (durum 2) ya da biri ölünce durur.
 *  kuyruk=false: bölüm sonu bekleme karelerini atla (adım adım hata ayıklama). */
export function oynat(w: World, betik: Adim[], izle?: (i: number) => void, kuyruk = true, gozlem?: () => void): void {
  for (let i = 0; i < betik.length; i++) {
    const a = betik[i];
    yk.basla(); yd.basla(); yk.sonYon = 0; yd.sonYon = 0;
    const en = a.en ?? 600;
    for (let f = 0; f < en; f++) {
      yk.adim(w, w.kor, w.girdiler[0], a.k ?? null);
      yd.adim(w, w.damla, w.girdiler[1], a.d ?? null);
      if (yk.bitti && yd.bitti) break;
      w.guncelle(FIXED_DT);
      gozlem?.();
      if (w.durum !== 0) break;
    }
    izle?.(i);
    if (w.durum !== 0) break;
  }
  if (!kuyruk) return;
  // bitiş bekleme süresi (kapıda 0.6 sn)
  for (let f = 0; f < 60 && w.durum === 0; f++) { w.girdiler[0].eksen = 0; w.girdiler[1].eksen = 0; w.guncelle(FIXED_DT); gozlem?.(); }
}

/** betiği kare kare yürüten durumlu oynatıcı (tarayıcıda gösterim/ölçüm kipi) */
export class BetikOynatici {
  private i = 0;
  private f = 0;
  bitti = false;
  constructor(private readonly w: World, private readonly betik: Adim[]) { this.basla(); }
  private basla(): void { yk.basla(); yd.basla(); yk.sonYon = 0; yd.sonYon = 0; this.f = 0; }
  /** bir fizik adımından önce çağrılır */
  adim(): void {
    if (this.bitti) return;
    const a = this.betik[this.i];
    if (!a) { this.bitti = true; this.w.girdiler[0].eksen = 0; this.w.girdiler[1].eksen = 0; return; }
    yk.adim(this.w, this.w.kor, this.w.girdiler[0], a.k ?? null);
    yd.adim(this.w, this.w.damla, this.w.girdiler[1], a.d ?? null);
    this.f++;
    if ((yk.bitti && yd.bitti) || this.f >= (a.en ?? 600)) { this.i++; this.basla(); }
  }
}
