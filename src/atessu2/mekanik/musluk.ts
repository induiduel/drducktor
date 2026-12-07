/**
 * Musluk — sıvı kaynağı. `grup` etkinken lav/su salar ve altındaki havuzu doldurur; kapanınca boşalır.
 * Sıvı ızgaraya yazılmaz: `world.ekSiviler` içinde ayrı bir bölge olarak yaşar (geri alınabilir, sahne yeniden kurulmaz).
 * Havuzun tabanı, musluğun altındaki ilk katı satırdır; yüzey doluluk oranıyla yükselir.
 */
import { Hucre, TILE } from '../entities/Varliklar';
import type { EkSivi } from '../entities/World';
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { MuslukTanim } from './tanim';

export interface MuslukDurum {
  x: number; y: number; w: number;
  tur: number; grup: number; hiz: number;
  tabanY: number;
  doluluk: number;
  ek: EkSivi | null;
}

mekanikKaydet<MuslukDurum[], MuslukTanim[]>({
  ad: 'musluk',
  alan: 'musluklar',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v, b: MekanikBaglam) => v.map((d) => {
    const x = d.x * TILE, y = d.y * TILE, w = Math.max(1, d.genislik ?? 1) * TILE;
    // musluğun altındaki ilk katı satır (harita dışı katı sayılır)
    const tx = Math.floor((x + w / 2) / TILE);
    let ty = d.y;
    while (ty < b.world.yuk && !b.world.kati(tx, ty)) ty++;
    return {
      x, y, w, tur: d.tur === 'L' ? Hucre.Lav : Hucre.Su,
      grup: d.grup ?? 0, hiz: Math.max(0.2, d.hiz ?? 2.5),
      tabanY: ty * TILE, doluluk: 0, ek: null,
    };
  }),
  sifirla: (s) => { for (let i = 0; i < s.length; i++) { s[i].doluluk = 0; s[i].ek = null; } },
  adim(s, b: MekanikBaglam, dt: number) {
    const w = b.world;
    for (let i = 0; i < s.length; i++) {
      const m = s[i];
      const hedef = m.grup === 0 || w.grupEtkin[m.grup] === 1 ? 1 : 0;
      const fark = hedef - m.doluluk;
      const adim = Math.min(Math.abs(fark), m.hiz * dt);
      m.doluluk += Math.sign(fark) * adim;
      const ust = m.tabanY - (m.tabanY - m.y) * m.doluluk;
      const h = m.tabanY - ust;
      if (h < 0.5) {
        if (m.ek) { const j = w.ekSiviler.indexOf(m.ek); if (j >= 0) w.ekSiviler.splice(j, 1); m.ek = null; }
        continue;
      }
      if (!m.ek) { m.ek = { x: m.x, y: ust, w: m.w, h, tur: m.tur }; w.ekSiviler.push(m.ek); }
      else { m.ek.x = m.x; m.ek.y = ust; m.ek.w = m.w; m.ek.h = h; }
    }
  },
});
