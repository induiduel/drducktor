/**
 * Ateş ve Su arayıcı çözücü (yol haritası "Bölüm üretim araçları" §4).
 *
 * İki karakterin konum / düğme / nesne durumu üstünde sınırlı en-iyi-önce arama:
 *   - Düğüm: gerçek fizik dünyası (`Dunya`). Kenar: bir makro hamle ("Kor sağa 30 kare yürü", "Damla sola atla",
 *     "bekle" …); her makro `adim` ile kare kare gerçek fizikle oynanır ve basılan girdiler kaydedilir.
 *   - Ziyaret kümesi: durum kareye yuvarlanarak özetlenir (karakter konumları ½ kare, kutular, geçit/kol/anahtar/terazi …).
 *   - Öncelik: hamle sayısı + karakterlerin kapılarına uzaklığı (ağırlıklı); düğüm ve süre sınırı vardır.
 * Bulunan çözüm `atesSuOyna` betiği olarak döner (`['girdi', ates, su, kare]` / `['bekle', kare]` adımları, kare kare aynı oyun);
 * bulunamazsa `null`. Döndürülen her çözüm dönmeden önce `oynat` ile baştan oynanıp doğrulanır.
 */
import { adim, ASAGI, AT, dunyaKopya, hazirla, ikisiKapida, KAR_G, KAR_Y, SAG, SOL, YUKARI, yeniDunya, type Dunya, type Hazir, type Kim } from './atesSuFizik';
import type { AtesSuBolum } from './atesSuBolumler';
import { girdiBetik, oynat, type BetikAdim } from './atesSuOyna';

export interface CozucuAyar {
  /** en çok açılacak düğüm (vars. 4000) */
  dugum?: number;
  /** en çok süre, ms (vars. 4000) */
  sureMs?: number;
  /** kapı uzaklığının hamle sayısına göre ağırlığı (vars. 3) */
  agirlik?: number;
  /** true: bütün elmaslar (ve varsa yonca) da toplanmadan çözüm sayılmaz (ödül erişilebilirliği; arama önce elmaslara yönelir) */
  elmas?: boolean;
}

export interface CozucuSonuc {
  betik: BetikAdim[];
  /** açılan düğüm sayısı */
  dugum: number;
  /** çözümdeki makro hamle sayısı */
  hamle: number;
  /** toplam kare */
  kare: number;
}

type Kare = [number, number];
interface Makro { ad: string; oyna: (h: Hazir, d: Dunya, kayit: Kare[]) => void }

const girdi = (kim: Kim | null, bit: number): Kare => (kim === 'ates' ? [bit, 0] : kim === 'su' ? [0, bit] : [0, 0]);
const ileri = (h: Hazir, d: Dunya, kayit: Kare[], g: Kare) => { adim(h, d, { ates: g[0], su: g[1] }); kayit.push(g); };
const bitti = (d: Dunya) => !!d.olum || ikisiKapida(d);

/** bölüme göre makro hamle kümesi (merdiven yoksa tırmanma, atılacak bir şey yoksa atış hamlesi yok) */
function makrolar(b: AtesSuBolum): Makro[] {
  const out: Makro[] = [];
  const merdiven = b.harita.some((s) => s.includes('H'));
  const atis = !!(b.sarmasiklar?.length || b.canavarlar?.length || b.harita.some((s) => s.includes('U')));
  for (const kim of ['ates', 'su'] as Kim[]) {
    for (const yon of [-1, 1]) for (const n of [8, 22, 45]) out.push({
      ad: `${kim} yürü ${yon} ${n}`,
      oyna: (h, d, k) => {
        for (let i = 0; i < n && !bitti(d); i++) ileri(h, d, k, girdi(kim, yon > 0 ? SAG : SOL));
        for (let i = 0; i < 8 && !bitti(d); i++) ileri(h, d, k, [0, 0]);
      },
    });
    for (const yon of [-1, 0, 1]) for (const n of yon ? [12, 25, 40] : [20]) out.push({
      ad: `${kim} atla ${yon} ${n}`,
      oyna: (h, d, k) => {
        const bit = yon > 0 ? SAG : yon < 0 ? SOL : 0;
        ileri(h, d, k, girdi(kim, bit | YUKARI));
        for (let i = 1; i < n && !bitti(d); i++) ileri(h, d, k, girdi(kim, bit | (d[kim].zipliyor ? YUKARI : 0)));
        for (let i = 0; i < 120 && !(d[kim].yerde > 0 && d[kim].vy === 0) && !bitti(d); i++) ileri(h, d, k, [0, 0]);
        for (let i = 0; i < 4 && !bitti(d); i++) ileri(h, d, k, [0, 0]);
      },
    });
    if (merdiven) for (const yon of [-1, 1]) out.push({
      ad: `${kim} tırman ${yon}`,
      oyna: (h, d, k) => {
        for (let i = 0; i < 40 && !bitti(d); i++) ileri(h, d, k, girdi(kim, yon < 0 ? YUKARI : ASAGI));
        for (let i = 0; i < 10 && !bitti(d); i++) ileri(h, d, k, [0, 0]);
      },
    });
    if (atis) out.push({
      ad: `${kim} at`,
      oyna: (h, d, k) => { ileri(h, d, k, girdi(kim, AT)); for (let i = 0; i < 40 && !bitti(d); i++) ileri(h, d, k, [0, 0]); },
    });
  }
  out.push({ ad: 'bekle', oyna: (h, d, k) => { for (let i = 0; i < 60 && !bitti(d); i++) ileri(h, d, k, [0, 0]); } });
  return out;
}

const kopya = dunyaKopya;

const yuvarla = (v: number, adimBoy = 0.5) => Math.round(v / adimBoy);

/** durumun kareye yuvarlanmış özeti (ziyaret kümesi anahtarı) */
export function durumOzet(d: Dunya): string {
  const k = (c: Dunya['ates']) => `${yuvarla(c.x)},${yuvarla(c.y)}${c.kapida ? 'K' : ''}`;
  return [
    k(d.ates), k(d.su),
    d.kutular.map((u) => `${yuvarla(u.x)},${yuvarla(u.y)},${u.su === undefined ? '' : yuvarla(u.su, 0.25)}`).join(';'),
    d.platformlar.map((p) => `${yuvarla(p.x)},${yuvarla(p.y)}`).join(';'),
    d.kollar.map(Number).join(''), d.anahtar.map(Number).join(''), d.halat.map(Number).join(''), d.sondu.map(Number).join(''),
    d.gecit.map((g) => yuvarla(g)).join(''), d.terazi.map((t) => yuvarla(t)).join(','), d.cubuk.map((c) => yuvarla(c)).join(''),
    d.yanik.map((y) => yuvarla(y)).join(''), d.bocek.map((b) => (b.olu ? 1 : 0)).join(''), d.canavar.length,
    // eklenti durumu (gelgit yüzeyi, hava süresi…): ondalıklar ¼ kareye, sayaçlar ½ saniyeye yuvarlanır
    d.ek ? JSON.stringify(d.ek, (_k, v) => (typeof v === 'number' ? (Number.isInteger(v) ? Math.round(v / 30) : yuvarla(v, 0.25)) : v)) : '',
  ].join('|');
}

/** iki karakterin kapılarına toplam uzaklığı (kare; kapıdaysa 0) */
function kapiUzak(h: Hazir, d: Dunya, elmas = false): number {
  let t = 0;
  for (const kim of ['ates', 'su'] as Kim[]) {
    const c = d[kim];
    if (c.kapida) continue;
    // elmas kipinde: kalan elmas varsa en yakınına uzaklık + kalan elmas başına ceza
    const kalan: { x: number; y: number }[] = elmas ? h.elmaslar.filter((e, i) => e.renk === kim && !d.elmas[i]) : [];
    const yo = h.bolum.yonca;
    if (elmas && yo && !d.yonca && kim === 'ates') kalan.push(yo); // yonca: ikisinden biri alır; arama Kor'u yönlendirir
    if (kalan.length) {
      const cx = c.x + KAR_G / 2, cy = c.y + KAR_Y / 2;
      t += 6 * kalan.length + Math.min(...kalan.map((e) => Math.abs(cx - e.x - 0.5) + Math.abs(cy - e.y - 0.5)));
      continue;
    }
    const p = h.kapilar[kim];
    t += Math.abs(c.x + KAR_G / 2 - (p.x + 0.5)) + Math.abs(c.y + KAR_Y - (p.y + 1));
  }
  return t;
}

interface Dugum { d: Dunya; ata: Dugum | null; kayit: Kare[]; derinlik: number; puan: number }

/** küçük ikili yığın (en düşük puan önce) */
class Yigin {
  private a: Dugum[] = [];
  get boy() { return this.a.length; }
  ekle(x: Dugum) {
    const a = this.a; a.push(x);
    let i = a.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (a[p].puan <= a[i].puan) break; [a[p], a[i]] = [a[i], a[p]]; i = p; }
  }
  al(): Dugum | undefined {
    const a = this.a; if (!a.length) return undefined;
    const ust = a[0], son = a.pop()!;
    if (a.length) {
      a[0] = son;
      for (let i = 0; ;) {
        const l = 2 * i + 1, r = l + 1; let m = i;
        if (l < a.length && a[l].puan < a[m].puan) m = l;
        if (r < a.length && a[r].puan < a[m].puan) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]]; i = m;
      }
    }
    return ust;
  }
}

/** Bölümü arayarak çözer; bulunan çözümü (oynat ile doğrulanmış) betik olarak döndürür, bulamazsa null */
export function coz(b: AtesSuBolum, ayar: CozucuAyar = {}): CozucuSonuc | null {
  const sinir = ayar.dugum ?? 4000, sureMs = ayar.sureMs ?? 4000, W = ayar.agirlik ?? 3, E = !!ayar.elmas;
  const ozet = (d: Dunya) => (E ? durumOzet(d) + '|' + d.elmas.map(Number).join('') + (d.yonca ? 'Y' : '') : durumOzet(d));
  const tamam = (d: Dunya) => ikisiKapida(d) && (!E || (d.elmas.every(Boolean) && (!b.yonca || d.yonca)));
  const bas = Date.now();
  const h = hazirla(b), d0 = yeniDunya(h);
  const hamleler = makrolar(b);
  const gorulen = new Set<string>([ozet(d0)]);
  const yigin = new Yigin();
  yigin.ekle({ d: d0, ata: null, kayit: [], derinlik: 0, puan: W * kapiUzak(h, d0, E) });
  let acilan = 0;
  while (yigin.boy && acilan < sinir && Date.now() - bas < sureMs) {
    const u = yigin.al()!;
    acilan++;
    for (const m of hamleler) {
      const d = kopya(u.d), kayit: Kare[] = [];
      m.oyna(h, d, kayit);
      if (d.olum) continue;
      const cocuk: Dugum = { d, ata: u, kayit, derinlik: u.derinlik + 1, puan: 0 };
      if (ikisiKapida(d)) {
        if (!tamam(d)) continue;
        const sonuc = sonucYap(b, cocuk, acilan);
        if (sonuc) return sonuc;
        continue;
      }
      const oz = ozet(d);
      if (gorulen.has(oz)) continue;
      gorulen.add(oz);
      cocuk.puan = cocuk.derinlik + W * kapiUzak(h, d, E);
      yigin.ekle(cocuk);
    }
  }
  return null;
}

function sonucYap(b: AtesSuBolum, son: Dugum, acilan: number): CozucuSonuc | null {
  const parcalar: Kare[][] = [];
  for (let n: Dugum | null = son; n; n = n.ata) parcalar.push(n.kayit);
  const kareler = parcalar.reverse().flat();
  const betik = girdiBetik(kareler);
  if (!oynat(b, betik).bitti) return null; // fizik deterministik olmalı; yine de oynatarak doğrula
  return { betik, dugum: acilan, hamle: son.derinlik, kare: kareler.length };
}
