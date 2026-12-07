/**
 * Işık ve ayna — klasik Ayna Tapınağı bulmacası. Kaynaktan çıkan huzme 45° aynalarda yansır;
 * alıcıya ulaşırsa bağlı hedef (ör. 'grup:2') etkinleşir. Katı hücreler huzmeyi keser.
 * Aynalar ve alıcı ışığın kendi verisindedir; böylece düzenek tek parça olarak taşınır.
 */
import { TILE } from '../entities/Varliklar';
import { mekanikKaydet, type MekanikBaglam } from './motor';
import type { IsikTanim } from './tanim';

export interface AynaDurum { x: number; y: number; egik: '/' | '\\' }
export interface IsikParca { x1: number; y1: number; x2: number; y2: number }
export interface IsikDurum {
  x: number; y: number; dx: number; dy: number;
  hedef: string;
  alici: { x: number; y: number } | null;
  aynalar: AynaDurum[];
  parcalar: IsikParca[];
  isabet: boolean;
}

const ADIM = 4;
const EN_COK_PARCA = 8;
const YON: Record<string, [number, number]> = {
  sag: [1, 0], sol: [-1, 0], yukari: [0, -1], asagi: [0, 1],
};
const merkez = (v: number) => v * TILE + TILE / 2;

mekanikKaydet<IsikDurum[], IsikTanim[]>({
  ad: 'isik',
  alan: 'isiklar',
  varMi: (v) => Array.isArray(v) && v.length > 0,
  kur: (v) => v.map((d) => {
    const [dx, dy] = YON[d.yon] ?? YON.sag;
    return {
      x: merkez(d.x), y: merkez(d.y), dx, dy,
      hedef: d.hedef ?? '', alici: d.alici ? { x: merkez(d.alici.x), y: merkez(d.alici.y) } : null,
      aynalar: (d.aynalar ?? []).map((a) => ({ x: merkez(a.x), y: merkez(a.y), egik: a.egik })),
      parcalar: Array.from({ length: EN_COK_PARCA }, () => ({ x1: 0, y1: 0, x2: 0, y2: 0 })),
      isabet: false,
    };
  }),
  sifirla: (s) => {
    for (let i = 0; i < s.length; i++) {
      s[i].isabet = false;
      for (let k = 0; k < s[i].parcalar.length; k++) { const p = s[i].parcalar[k]; p.x1 = p.y1 = p.x2 = p.y2 = 0; }
    }
  },
  adim(s, b: MekanikBaglam) {
    const w = b.world;
    const G = w.gen * TILE, Y = w.yuk * TILE;
    for (let i = 0; i < s.length; i++) {
      const s2 = s[i];
      s2.isabet = false;
      let bx = s2.x, by = s2.y, dx = s2.dx, dy = s2.dy;
      let kullanilan = 0;
      for (let seg = 0; seg < EN_COK_PARCA; seg++) {
        const parca = s2.parcalar[seg];
        parca.x1 = bx; parca.y1 = by; parca.x2 = bx; parca.y2 = by;
        let ex = bx, ey = by, ayna = -1;
        for (let adim = 0; adim < 1600; adim++) {
          ex += dx * ADIM; ey += dy * ADIM;
          if (ex < 0 || ey < 0 || ex >= G || ey >= Y) break;
          if (w.kati(Math.floor(ex / TILE), Math.floor(ey / TILE))) break;
          if (s2.alici && Math.abs(ex - s2.alici.x) < 12 && Math.abs(ey - s2.alici.y) < 12) { s2.isabet = true; break; }
          for (let a = 0; a < s2.aynalar.length; a++) {
            if (Math.abs(ex - s2.aynalar[a].x) < 10 && Math.abs(ey - s2.aynalar[a].y) < 10) { ayna = a; break; }
          }
          if (ayna >= 0) break;
        }
        parca.x2 = ex; parca.y2 = ey;
        for (let k = seg + 1; k < EN_COK_PARCA; k++) { const p = s2.parcalar[k]; p.x1 = p.y1 = p.x2 = p.y2 = 0; }
        if (s2.isabet || ayna < 0 || ++kullanilan > 6) break;
        const a = s2.aynalar[ayna];
        // '/' → (dx,dy) = (-dy,-dx) · '\\' → (dx,dy) = (dy,dx)
        if (a.egik === '/') { const t = dx; dx = -dy; dy = -t; }
        else { const t = dx; dx = dy; dy = t; }
        bx = ex + dx * 12; by = ey + dy * 12;
      }
    }
  },
  hedefler(s, _b, hedef) {
    for (let i = 0; i < s.length; i++) if (s[i].isabet && s[i].hedef) hedef.add(s[i].hedef);
  },
});
