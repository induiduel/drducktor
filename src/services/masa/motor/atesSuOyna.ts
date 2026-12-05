/**
 * Ateş ve Su betik oynatıcı (sınama ve bölüm doğrulama için). Betik adımları:
 *   [kim, 'git', x]           kim, merkezi x olana dek yürür (gerekirse engelde zıplar değil: düz yürür)
 *   [kim, 'atla', yon, kare]  kim zıplar (yükselirken yukarıyı basılı tutar: tam boy) ve `kare` adım boyunca yon (-1/0/1) tutar, sonra yere inmeyi bekler
 *   [kim, 'tirman', yon, kare] kim merdivende yukarı (-1) ya da aşağı (1) tutar · [kim, 'at'] bir top atar
 *   ['bekle', kare]           ikisi de durur
 *   ['girdi', ates, su, kare] ham girdi bitleri `kare` adım boyunca (düzenleyicinin kaydettiği çözüm: kare kare aynı oyun)
 * Adımlar sırayla oynar; öbür karakter o sırada durur (ya da `tut` ile bir girdi basılı kalır).
 */
import { adim, ASAGI, AT, hazirla, ikisiKapida, KAR_G, SAG, SOL, YUKARI, yeniDunya, type Dunya, type Hazir, type Kim } from './atesSuFizik';
import type { AtesSuBolum } from './atesSuBolumler';
// eklenti düzenekleri (gelgit, hava kabarcığı…): betikli çözümler oyunla aynı fiziği oynasın
import './eklentiler';

export type BetikAdim = [Kim, 'git', number] | [Kim, 'tirman', -1 | 1, number] | [Kim, 'at'] | [Kim, 'atla', -1 | 0 | 1, number] | ['bekle', number] | ['girdi', number, number, number];

/** `kayit` verilirse oynanan her adımın girdisi [ates, su] olarak eklenir (oyunda aynı dünyada kare kare yeniden oynatmak için) */
export function oynat(b: AtesSuBolum, betik: BetikAdim[], iz = false, kayit?: [number, number][]): { h: Hazir; d: Dunya; bitti: boolean } {
  const h = hazirla(b), d = yeniDunya(h);
  const yap = (g: Record<Kim, number>) => { kayit?.push([g.ates, g.su]); adim(h, d, g); };
  const merkez = (k: Kim) => d[k].x + KAR_G / 2;
  for (const a of betik) {
    if (d.olum) break;
    if (a[0] === 'girdi') { for (let i = 0; i < a[3] && !d.olum; i++) yap({ ates: a[1], su: a[2] }); continue; }
    if (a[0] === 'bekle') { for (let i = 0; i < a[1]; i++) yap({ ates: 0, su: 0 }); continue; }
    const kim = a[0];
    const g = (bit: number) => (kim === 'ates' ? { ates: bit, su: 0 } : { ates: 0, su: bit });
    if (a[1] === 'tirman') { for (let i = 0; i < a[3]; i++) yap(g(a[2] < 0 ? YUKARI : ASAGI)); for (let i = 0; i < 30; i++) yap(g(0)); }
    else if (a[1] === 'at') { yap(g(AT)); for (let i = 0; i < 40; i++) yap(g(0)); }
    else if (a[1] === 'git') {
      for (let i = 0; i < 1200 && Math.abs(merkez(kim) - a[2]) > 0.06 && !d.olum; i++) {
        const fark = a[2] - merkez(kim);
        if (Math.abs(fark) <= 0.06) break;
        const once = merkez(kim);
        yap(g(fark > 0 ? SAG : SOL));
        if (Math.abs(merkez(kim) - once) > 1) break; // ışınlandı: yürüyüş burada biter
      }
      for (let i = 0; i < 20; i++) yap(g(0));
    } else {
      const yon = a[2], n = a[3];
      const bit = (yon > 0 ? SAG : yon < 0 ? SOL : 0);
      yap(g(bit | YUKARI));
      for (let i = 1; i < n; i++) yap(g(bit | (d[kim].zipliyor ? YUKARI : 0))); // yükselirken yukarı basılı: tam zıplama
      for (let i = 0; i < 120 && !(d[kim].yerde > 0 && d[kim].vy === 0) && !d.olum; i++) yap(g(0));
      for (let i = 0; i < 6; i++) yap(g(0));
    }
    if (iz) console.log(JSON.stringify(a), 't', d.t, 'kutu', d.kutular.map((k) => k.x.toFixed(2) + ',' + k.y.toFixed(2)).join(' '), 'ates', d.ates.x.toFixed(2), d.ates.y.toFixed(2), 'su', d.su.x.toFixed(2), d.su.y.toFixed(2), d.olum ? 'ÖLÜM ' + JSON.stringify(d.olum) : '');
  }
  for (let i = 0; i < 5; i++) yap({ ates: 0, su: 0 });
  return { h, d, bitti: ikisiKapida(d) };
}

/** Kare kare kaydedilmiş girdileri ([ates, su] bitleri) betiğe çevirir: art arda aynı girdiler tek `girdi` adımı, ikisi boşsa `bekle` */
export function girdiBetik(kayit: readonly (readonly [number, number])[]): BetikAdim[] {
  const out: BetikAdim[] = [];
  for (const [a, s] of kayit) {
    const son = out[out.length - 1];
    if (a === 0 && s === 0) { if (son?.[0] === 'bekle') son[1]++; else out.push(['bekle', 1]); continue; }
    if (son?.[0] === 'girdi' && son[1] === a && son[2] === s) son[3]++; else out.push(['girdi', a, s, 1]);
  }
  return out;
}

/** Bölümün kayıtlı çözümü kare kare girdi olarak ([ates, su]); çözüm yoksa ya da bitirmiyorsa null. Teçhizatsız fizikle üretilir. */
export function cozumGirdileri(b: AtesSuBolum): [number, number][] | null {
  if (!b.cozum?.length) return null;
  const kayit: [number, number][] = [];
  return oynat(b, b.cozum, false, kayit).bitti ? kayit : null;
}
