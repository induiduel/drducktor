/**
 * Kilit adımlı (lockstep) ortak benzetim.
 *
 * İki istemci de aynı bölüm verisini ve aynı girdileri aynı sırayla uygular; ağdan yalnız
 * "bu tikte hangi tuşlar basılı" bilgisi geçer. Böylece sunucu oyun durumu taşımaz, gecikme
 * tek yönlü paket gecikmesi kadardır ve iki taraf da birebir aynı dünyayı görür.
 *
 * Girdi bitleri (1 bayt):
 *   1 sol · 2 sağ · 4 zıpla (basılı) · 8 atış (basılı) · 16 zıplama (bu tikte yeni basıldı)
 */
import { FIXED_DT } from '../core/GameLoop';
import type { Girdi, World } from '../entities/World';
import type { Ag } from './ag';

export const BIT = { SOL: 1, SAG: 2, ZIP: 4, AT: 8, ZIP_BAS: 16 } as const;

/**
 * Yedek gecikme hesabı (sunucu ortak değeri göndermezse): kilit adımda A→B yolu
 * kendi ping'imizin yalnız yarısı değil, iki tek yönün toplamıdır. Güvenli tarafta kal.
 */
export function gecikmeHesapla(pingMs: number): number {
  return Math.max(3, Math.min(10, Math.ceil(pingMs / (FIXED_DT * 1000)) + 1));
}

export function bitOku(g: Girdi): number {
  let b = 0;
  if (g.eksen < -0.1) b |= BIT.SOL;
  if (g.eksen > 0.1) b |= BIT.SAG;
  if (g.zipla) b |= BIT.ZIP;
  if (g.at) b |= BIT.AT;
  if (g.ziplaBasildi) b |= BIT.ZIP_BAS;
  // kenar bu tikte tüketildi; bir sonraki tikte yeniden gönderilmesin
  g.ziplaBasildi = false;
  return b;
}

export function bitYaz(g: Girdi, b: number): void {
  g.eksen = (b & BIT.SOL ? -1 : 0) + (b & BIT.SAG ? 1 : 0);
  g.zipla = !!(b & BIT.ZIP);
  g.at = !!(b & BIT.AT);
  g.ziplaBasildi = !!(b & BIT.ZIP_BAS);
}

const yuvarla = (n: number) => Math.round(n * 4);

/** belirlenim bozulmasını yakalamak için kaba durum özeti (konumlar 1/4 kareye yuvarlanır) */
export function durumOzeti(w: World): number {
  let h = 2166136261;
  const karis = (n: number) => {
    h ^= n | 0;
    h = Math.imul(h, 16777619);
  };
  karis(w.sure * 10);
  for (const c of w.karakterler) {
    karis(yuvarla(c.x)); karis(yuvarla(c.y)); karis(c.canli ? 1 : 0); karis(c.can); karis(c.kapida ? 1 : 0);
  }
  for (const b of w.cisimler) { karis(yuvarla(b.x)); karis(yuvarla(b.y)); karis(b.aktif ? 1 : 0); }
  for (const p of w.platformlar) { karis(yuvarla(p.x)); karis(yuvarla(p.y)); }
  for (const e of w.elmaslar) karis(e.alindi ? 1 : 0);
  for (const k of w.kapilar) karis(k.dolu ? 1 : 0);
  for (const s of w.sandiklar) karis(s.acik ? 1 : 0);
  for (let i = 0; i < w.grupEtkin.length; i++) karis(w.grupEtkin[i]);
  // buz/gelgit gibi ızgara durumları da oyunu etkiler
  for (let i = 0; i < w.soguk.length; i += 7) karis(Math.round(w.soguk[i] * 10));
  return h >>> 0;
}

export class Ortak {
  tick = 0;
  gecikme = 3;
  /** bu istemcinin kontrol ettiği koltuk (0 = Kor, 1 = Damla) */
  readonly ben: number;
  private yerel = new Map<number, number>();
  private uzak = new Map<number, number>();
  private gonderilen = -1;
  private yerelHash = new Map<number, number>();

  onSenkronBozuldu: (() => void) | null = null;

  constructor(private readonly ag: Ag, ben: number, pingMs = 0, gecikme = 0) {
    this.ben = ben === 1 ? 1 : 0;
    // sunucu iki oyuncu için TEK gecikme gönderir: iki taraf aynı tamponu kullanır
    this.gecikme = gecikme > 0 ? Math.max(3, Math.min(12, Math.round(gecikme))) : gecikmeHesapla(pingMs);
  }

  /** sunucudan gelen karşı oyuncu girdisi */
  tikAl(koltuk: number, tick: number, bit: number): void {
    if (koltuk === this.ben) return;
    if (tick < this.tick) return; // geç gelen eski paket
    this.uzak.set(tick, bit);
  }

  hashAl(koltuk: number, tick: number, hash: number): void {
    if (koltuk === this.ben) return;
    const yerel = this.yerelHash.get(tick);
    if (yerel === undefined) return;
    this.yerelHash.delete(tick);
    if (yerel !== hash) this.onSenkronBozuldu?.();
  }

  /** bölümü sıfırdan başlat: kuyrukları temizle, ilk tikleri önden gönder */
  basla(world: World): void {
    this.tick = 0;
    this.yerel.clear();
    this.uzak.clear();
    this.gonderilen = -1;
    this.yerelHash.clear();
    // ilk tiklerin girdisi henüz yok: nötr gönder
    for (let t = 0; t < this.gecikme; t++) this.gonder(t, 0);
    // dünyanın canlı girdisi bizim koltuğumuz dışında kullanılmasın
    world.girdiler[0].eksen = 0; world.girdiler[1].eksen = 0;
  }

  /** bir tik ilerlet; karşı girdi gelmediyse false (benzetim bekler, çizim sürer) */
  adim(world: World): boolean {
    const ileri = this.tick + this.gecikme;
    if (ileri > this.gonderilen) {
      this.gonder(ileri, bitOku(world.girdiler[this.ben]));
    }
    const uzak = this.uzak.get(this.tick);
    if (uzak === undefined) return false;
    const yerel = this.yerel.get(this.tick) ?? 0;
    bitYaz(world.girdiler[this.ben], yerel);
    bitYaz(world.girdiler[1 - this.ben], uzak);
    world.guncelle(FIXED_DT);
    this.yerel.delete(this.tick);
    // eski paketler birikmesin (karşı taraf çok ileriyse)
    for (const [t] of this.uzak) if (t < this.tick) this.uzak.delete(t);
    this.tick++;
    if (this.tick % 120 === 0) {
      const ozet = durumOzeti(world);
      this.yerelHash.set(this.tick, ozet);
      this.ag.hashGonder(this.tick, ozet);
    }
    return true;
  }

  private gonder(t: number, bit: number): void {
    this.yerel.set(t, bit);
    this.gonderilen = t;
    this.ag.tikGonder(t, bit);
  }
}
