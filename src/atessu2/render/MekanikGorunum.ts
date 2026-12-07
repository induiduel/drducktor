/**
 * Mekanizma görünümü — `mekanik/` altındaki düzeneklerin çizimi.
 * Kurulumda her mekanizma için Graphics/Sprite üretilir; guncelle() yalnız konum/ölçü/saydamlık yazar (bellek ayırmaz).
 * Durum her mekanizmanın kendi `durum` nesnesindedir (düz veri); çizim yalnız okur.
 */
import { Container, Graphics, Sprite } from 'pixi.js';
import { PlatTur, TILE } from '../entities/Varliklar';
import type { World } from '../entities/World';
import type { Camera } from './Camera';
import type { TextureBaker } from './TextureBaker';

const RENK = {
  akinti: 0x63d8ff, buz: 0xa8ecff, gelgit: 0x3aa8ff, koruk: 0xbfe6d0, kukurt: 0xe6d04a,
  kaya: 0x8a7466, kemik: 0xe8dfc8, fener: 0xffe08a, kabarcik: 0x9fe8ff, bulut: 0x9a86c8,
  salon: 0xc07cff, surf: 0xff8a30, isin: 0xd08aff, boru: 0x9a8c7a, miknatis: 0xff5a5a,
  sarmasik: 0x4ab06a, vagon: 0x9a6a3a, kirilgan: 0xcfd8ff,
};

function GraphicsKap(ad: string): Graphics { const g = new Graphics(); g.label = ad; return g; }

export class MekanikGorunum {
  private readonly kok = new Container();
  /** mekanizma adı → çizim düğümleri */
  private readonly dugum = new Map<string, Container[]>();
  private zaman = 0;

  constructor(private readonly w: World, private readonly b: TextureBaker, katman: Container) {
    katman.addChild(this.kok);
    for (const k of w.mekanik) this.kur(k.m.ad, k.durum);
    this.etkilesimleriKur(katman);
  }

  /** tüccar, çeşme ve tabela ikonları (etkileşim ipucu HUD'da; burada dünya nesnesi) */
  private etkilesimleriKur(katman: Container): void {
    for (const e of this.w.etkilesimler) {
      const g = new Graphics();
      const zemin = e.y;
      if (e.tur === 'tuccar') {
        // tezgâh + çadır
        g.rect(-20, -10, 40, 12).fill({ color: 0x6a4a2a });
        g.rect(-22, -12, 44, 4).fill({ color: 0x8a5a30 });
        g.moveTo(-22, -34).lineTo(22, -34).lineTo(16, -46).lineTo(-16, -46).closePath().fill({ color: 0xc04a3a });
        g.rect(-2, -34, 3, 24).fill({ color: 0x4a3020 });
        g.circle(10, -30, 6).fill({ color: 0xe8c090 }); // tüccar başı
        g.rect(4, -22, 12, 12).fill({ color: 0x5a8a6a });
        // asılı fener
        g.circle(-16, -26, 4).fill({ color: 0xffd070, alpha: 0.9 });
      } else if (e.tur === 'cesme') {
        g.ellipse(0, -6, 20, 7).fill({ color: 0x5a6a72 });
        g.rect(-6, -30, 12, 24).fill({ color: 0x7a8a92 });
        g.circle(0, -32, 9).fill({ color: 0x8a9aa2 });
        g.circle(0, -34, 5).fill({ color: 0x6ac8ff, alpha: 0.9 });
        g.circle(0, -30, 3).fill({ color: 0xbfe8ff, alpha: 0.85 });
      } else {
        g.rect(-2, -26, 3, 26).fill({ color: 0x6a4a2a });
        g.roundRect(-14, -42, 30, 18, 3).fill({ color: 0x8a6a42 });
        g.rect(-10, -38, 22, 2).fill({ color: 0xd8c090, alpha: 0.7 });
        g.rect(-10, -34, 16, 2).fill({ color: 0xd8c090, alpha: 0.5 });
      }
      g.position.set(e.x, zemin);
      g.label = 'etkilesim:' + e.tur;
      katman.addChild(g);
    }
  }

  private kur(ad: string, durum: unknown): void {
    const d = durum as Record<string, unknown> | unknown[];
    const liste: Container[] = [];
    const ekle = <T extends Container>(c: T): T => { this.kok.addChild(c); liste.push(c); return c; };
    const dizi = Array.isArray(d) ? d : [];
    if (ad === 'akinti' || ad === 'lavSurfu') {
      for (const z of dizi as { x: number; y: number; w: number; h: number; dx: number }[]) {
        const g = ekle(GraphicsKap(ad));
        const renk = ad === 'lavSurfu' ? RENK.surf : RENK.akinti;
        g.rect(z.x, z.y, z.w, z.h).fill({ color: renk, alpha: 0.1 });
        const n = Math.max(1, Math.floor(z.h / 14));
        for (let i = 0; i < n; i++) {
          const yy = z.y + 8 + i * 14;
          const ok = Math.sign(z.dx) || 1;
          g.moveTo(z.x + z.w / 2 - ok * 12, yy - 4).lineTo(z.x + z.w / 2 + ok * 12, yy).lineTo(z.x + z.w / 2 - ok * 12, yy + 4).closePath().fill({ color: renk, alpha: 0.5 });
        }
      }
    } else if (ad === 'gelgit') {
      for (const z of dizi as { x: number; w: number }[]) {
        const g = ekle(GraphicsKap(ad));
        g.label = `gelgit:${z.x}`;
        g.position.set(z.x, 0);
        void z;
      }
    } else if (ad === 'buz') {
      for (const z of dizi as { x: number; w: number }[]) {
        const g = ekle(GraphicsKap(ad));
        g.rect(0, 0, z.w, 0).fill({ color: RENK.buz, alpha: 0.82 });
        g.position.set(z.x, 0);
      }
    } else if (ad === 'koruk') {
      for (const z of dizi as { x: number; y: number; w: number; h: number }[]) {
        const g = ekle(GraphicsKap(ad));
        g.rect(z.x, z.y, z.w, z.h).fill({ color: RENK.koruk, alpha: 0.07 });
        const n = Math.floor(z.h / 16);
        for (let i = 0; i < n; i++) g.moveTo(z.x, z.y + i * 16).lineTo(z.x + z.w * 0.5, z.y + i * 16 + 8).lineTo(z.x, z.y + i * 16 + 16).stroke({ width: 1.5, color: RENK.koruk, alpha: 0.25 });
      }
    } else if (ad === 'kukurt') {
      for (const z of dizi as { x: number; y: number }[]) {
        const g = ekle(GraphicsKap(ad));
        g.circle(0, 0, 12).fill({ color: RENK.kukurt, alpha: 0.85 });
        g.circle(-4, -4, 4).fill({ color: 0xffffff, alpha: 0.4 });
        g.position.set(z.x + TILE / 2, z.y + TILE / 2);
      }
    } else if (ad === 'dusenKaya') {
      for (const z of dizi as { x: number }[]) {
        const g = ekle(GraphicsKap(ad));
        g.circle(0, 2, 15).fill({ color: RENK.kaya });
        g.circle(-5, -4, 8).fill({ color: 0xa89080 });
        g.circle(6, -2, 6).fill({ color: 0x76625a });
        g.position.set(z.x, 0);
      }
    } else if (ad === 'kemikKopru') {
      for (const z of dizi as { x: number; y: number; w: number }[]) {
        const g = ekle(GraphicsKap(ad));
        g.roundRect(0, 0, z.w, 9, 4).fill({ color: RENK.kemik, alpha: 0.95 });
        g.circle(0, 4.5, 5).fill({ color: RENK.kemik });
        g.circle(z.w, 4.5, 5).fill({ color: RENK.kemik });
        g.position.set(z.x, z.y);
      }
    } else if (ad === 'fenerBaligi') {
      for (const z of dizi as { x: number; y: number }[]) {
        const g = ekle(GraphicsKap(ad));
        g.circle(0, 0, 7).fill({ color: RENK.fener, alpha: 0.95 });
        g.circle(-4, -4, 4.2).fill({ color: 0xffffff, alpha: 0.8 });
        const is = new Sprite(this.b.al('isik')); is.anchor.set(0.5); is.tint = RENK.fener; is.width = is.height = 120; is.alpha = 0.32; this.kok.addChild(is); liste.push(is);
        g.position.set(z.x + TILE / 2, z.y + TILE / 2);
      }
    } else if (ad === 'havaKabarcigi') {
      for (const z of dizi as { x: number; y: number }[]) {
        const g = ekle(GraphicsKap(ad));
        g.circle(0, 0, 13).fill({ color: RENK.kabarcik, alpha: 0.22 }).stroke({ width: 2, color: RENK.kabarcik, alpha: 0.9 });
        g.circle(-4, -4, 3).fill({ color: 0xffffff, alpha: 0.7 });
        g.position.set(z.x, z.y);
      }
    } else if (ad === 'golgeBulutu') {
      for (const z of dizi as { x: number; y: number }[]) {
        const g = ekle(GraphicsKap(ad));
        for (const [dx, dy, r] of [[-9, 2, 9], [0, -4, 11], [9, 2, 9], [3, 7, 8]]) g.circle(dx, dy, r).fill({ color: RENK.bulut, alpha: 0.85 });
        g.position.set(z.x, z.y);
      }
    } else if (ad === 'donenSalon') {
      dizi.forEach(() => { const g = ekle(GraphicsKap(ad)); g.circle(0, 0, 14).stroke({ width: 3, color: RENK.salon, alpha: 0.9 }); g.position.set(16, 16); });
    } else if (ad === 'isinlanma') {
      for (const z of dizi as { ax: number; ay: number; bx: number; by: number }[]) {
        for (const [x, y] of [[z.ax, z.ay], [z.bx, z.by]]) {
          const g = ekle(GraphicsKap(ad));
          g.circle(0, 0, 16).stroke({ width: 3, color: RENK.isin, alpha: 0.9 });
          g.circle(0, 0, 8).stroke({ width: 1.5, color: 0xffffff, alpha: 0.7 });
          g.position.set(x, y);
        }
      }
    } else if (ad === 'boru') {
      for (const z of dizi as { x: number; y: number; yon: 1 | -1 }[]) {
        const g = ekle(GraphicsKap(ad));
        g.roundRect(2, 8, TILE - 4, TILE - 8, 4).fill({ color: RENK.boru });
        g.rect(z.yon > 0 ? TILE - 6 : 0, 6, 8, 10).fill({ color: 0x5a5048 });
        g.position.set(z.x, z.y);
      }
    } else if (ad === 'miktaris') {
      for (const z of dizi as { x: number; y: number; yaricap: number }[]) {
        const g = ekle(GraphicsKap(ad));
        g.circle(0, 0, z.yaricap).stroke({ width: 1.5, color: RENK.miknatis, alpha: 0.18 });
        g.roundRect(-8, -14, 16, 28, 4).fill({ color: RENK.miknatis, alpha: 0.9 });
        g.rect(-8, -6, 16, 6).fill({ color: 0xe8e8f0 });
        g.position.set(z.x, z.y);
      }
    } else if (ad === 'sarmasik') {
      for (const z of dizi as { x: number; y: number; boy: number }[]) {
        const g = ekle(GraphicsKap(ad));
        g.roundRect(4, 0, 6, z.boy, 3).fill({ color: RENK.sarmasik, alpha: 0.95 });
        g.position.set(z.x, z.y);
      }
    } else if (ad === 'vagon') {
      for (const z of dizi as { w: number }[]) {
        const g = ekle(GraphicsKap(ad));
        g.roundRect(0, 0, z.w, 14, 3).fill({ color: RENK.vagon });
        g.roundRect(2, 3, z.w - 4, 9, 2).fill({ color: 0x5a4028 });
        g.position.set(0, 0);
      }
    } else if (ad === 'kirilganBulut') {
      for (const z of dizi as { x: number; y: number; w: number }[]) {
        const g = ekle(GraphicsKap(ad));
        for (let x = 10; x < z.w; x += 22) g.circle(x, 9, 11).fill({ color: RENK.kirilgan, alpha: 0.92 });
        g.position.set(z.x, z.y);
      }
    } else if (ad === 'egikGuverte') {
      for (const z of dizi as { x: number; y: number; w: number; h: number }[]) {
        const g = ekle(GraphicsKap(ad));
        g.roundRect(0, 0, z.w, z.h, 5).fill({ color: 0xa07a4a, alpha: 0.95 });
        g.position.set(z.x, z.y);
      }
    }
    this.dugum.set(ad, liste);
  }

  guncelle(_alfa: number, t: number, _dt: number, kam: Camera): void {
    this.zaman = t;
    for (const k of this.w.mekanik) {
      const liste = this.dugum.get(k.m.ad);
      if (!liste) continue;
      const d = k.durum;
      const gor = (c: Container, x: number, y: number, w: number, h: number) => { c.visible = kam.gorunur(x - 8, y - 8, w + 16, h + 16); };
      switch (k.m.ad) {
        case 'gelgit': {
          const s = d as { x: number; w: number; yuzey: number; oran: number }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i] as Graphics; if (!g) continue; const z = s[i]; g.position.set(z.x, z.yuzey); g.clear(); g.rect(0, -5, z.w, 10).fill({ color: RENK.gelgit, alpha: 0.42 + z.oran * 0.3 }); g.rect(0, -7, z.w, 3).fill({ color: 0xd8f6ff, alpha: 0.5 }); gor(g, z.x, z.yuzey - 8, z.w, 14); }
          break;
        }
        case 'buz': {
          const s = d as { x: number; w: number; donma: number; catlak: number; yuzey: number }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i] as Graphics; if (!g) continue; const z = s[i]; g.position.set(z.x, z.yuzey); g.clear(); if (z.donma > 0.02) { g.rect(0, -7, z.w, 9).fill({ color: RENK.buz, alpha: 0.6 + 0.3 * z.donma }); if (z.catlak > 0) g.rect(0, -7, z.w, 9).fill({ color: 0xffffff, alpha: z.catlak * 0.8 }); } gor(g, z.x, z.yuzey - 8, z.w, 10); }
          break;
        }
        case 'egikGuverte': {
          const s = d as { x: number; y: number; w: number; h: number }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i]; if (!g) continue; const z = s[i]; gor(g, z.x, z.y, z.w, z.h); }
          break;
        }
        case 'koruk': {
          const s = d as { x: number; y: number; w: number; h: number; guc: number }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i]; if (!g) continue; const z = s[i]; g.alpha = 0.25 + z.guc * 0.75; gor(g, z.x, z.y, z.w, z.h); }
          break;
        }
        case 'kukurt': {
          const s = d as { x: number; y: number; sis: number; pat: number }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i]; if (!g) continue; const z = s[i]; g.position.set(z.x + TILE / 2, z.y + TILE / 2); g.scale.set(0.7 + z.sis * 0.5 + z.pat * 0.4); g.alpha = z.pat > 0.3 ? 0.3 : 0.9; gor(g, z.x, z.y, TILE, TILE); }
          break;
        }
        case 'dusenKaya': {
          const s = d as { x: number; y: number; dusuyor: boolean }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i]; if (!g) continue; const z = s[i]; g.position.set(z.x, z.y); g.alpha = z.dusuyor ? 1 : 0.5; gor(g, z.x - 16, z.y - 16, 32, 32); }
          break;
        }
        case 'kemikKopru': {
          const s = d as { x: number; y: number; w: number; kirik: boolean; sarsinti: number }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i]; if (!g) continue; const z = s[i]; g.position.set(z.x, z.y); g.rotation = z.sarsinti > 0 ? Math.sin(this.zaman * 40) * 0.06 * z.sarsinti : 0; g.alpha = z.kirik ? Math.max(0, 1 - (1 - z.sarsinti) * 2) : 1; gor(g, z.x, z.y, z.w, 10); }
          break;
        }
        case 'fenerBaligi': {
          const s = d as { x: number; y: number }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i * 2]; const is = liste[i * 2 + 1]; if (!g) continue; g.position.set(s[i].x + TILE / 2, s[i].y + TILE / 2); is.position.set(s[i].x + TILE / 2, s[i].y + TILE / 2); is.alpha = 0.22 + Math.sin(this.zaman * 3 + i) * 0.08; gor(g, s[i].x, s[i].y, TILE, TILE); }
          break;
        }
        case 'havaKabarcigi':
        case 'golgeBulutu': {
          const s = d as { x: number; y: number; alindi: boolean }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i]; if (!g) continue; const z = s[i]; g.position.set(z.x, z.y + Math.sin(this.zaman * 2 + i) * 2); g.alpha = z.alindi ? 0.15 : 1; g.visible = !z.alindi ? kam.gorunur(z.x - 20, z.y - 20, 40, 40) : false; }
          break;
        }
        case 'donenSalon': {
          const s = d as { donme: number; etkin: boolean }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i]; if (!g) continue; g.rotation = s[i].donme * Math.PI * 2; g.alpha = s[i].etkin ? 0.95 : 0.35; }
          break;
        }
        case 'isinlanma': {
          const s = d as { ax: number; ay: number; bx: number; by: number; bekle: [number, number] }[];
          for (let i = 0; i < s.length; i++) { const z = s[i]; const g1 = liste[i * 2], g2 = liste[i * 2 + 1]; if (!g1 || !g2) continue; for (const [g, x, y, k] of [[g1, z.ax, z.ay, 0], [g2, z.bx, z.by, 1]] as [Graphics, number, number, number][]) { g.position.set(x, y); g.scale.set(1 + Math.sin(this.zaman * 4 + i + k) * 0.08); g.alpha = 0.8 + Math.sin(this.zaman * 5 + k) * 0.2; } }
          break;
        }
        case 'boru': {
          const s = d as { x: number; y: number; ates: number }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i]; if (!g) continue; g.alpha = 0.75 + s[i].ates * 0.25; gor(g, s[i].x, s[i].y, TILE, TILE); }
          break;
        }
        case 'miktaris': {
          const s = d as { x: number; y: number; yaricap: number; etkin: number }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i]; if (!g) continue; g.alpha = 0.5 + s[i].etkin * 0.5; g.position.set(s[i].x, s[i].y); }
          break;
        }
        case 'sarmasik': {
          const s = d as { x: number; y: number; boy: number; buyume: number }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i] as Graphics; if (!g) continue; const z = s[i]; const h = z.boy * z.buyume; g.clear(); g.roundRect(4, 0, 6, Math.max(1, h), 3).fill({ color: RENK.sarmasik, alpha: 0.95 }); for (let y = 10; y < h; y += 14) g.circle(y % 28 === 10 ? 3 : 11, y, 3.5).fill({ color: 0x6ad08a, alpha: 0.9 }); g.position.set(z.x, z.y + z.boy - h); gor(g, z.x, z.y, 16, z.boy); }
          break;
        }
        case 'vagon': {
          const s = d as { w: number; plat: number; salinim: number }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i] as Graphics; const p = this.w.platformlar[s[i].plat]; if (!g || !p) continue; g.position.set(p.x, p.y - 14); g.clear(); g.roundRect(0, 0, p.w, 14, 3).fill({ color: RENK.vagon }); g.roundRect(2, 3, p.w - 4, 9, 2).fill({ color: 0x5a4028 }); g.circle(5, 14, 3).fill({ color: 0x3a2a1a }); g.circle(p.w - 5, 14, 3).fill({ color: 0x3a2a1a }); gor(g, p.x, p.y - 14, p.w, 20); }
          break;
        }
        case 'kirilganBulut': {
          const s = d as { x: number; y: number; w: number; kirik: boolean; bekle: number; yenilen: number }[];
          for (let i = 0; i < s.length; i++) { const g = liste[i]; if (!g) continue; const z = s[i]; g.alpha = z.kirik ? Math.max(0, 0.15 - z.bekle / z.yenilen * 0.15) : 1; gor(g, z.x, z.y, z.w, 20); }
          break;
        }
      }
    }
  }

  yokEt(): void { this.kok.destroy({ children: true }); this.dugum.clear(); }
}

export type { PlatTur };
