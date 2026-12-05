/**
 * Ateş ve Su — bölüm içi rehber: Işıltı adlı ateşböceği (hikâye: Kıvılcım Ormanı'nda tanışılır).
 * Dünya biriminde çizilir (`ciz`in dünya dönüşümü kurulu iken çağrılır; 1 = bir kare).
 *   - Bir eğitim balonu açıkken balonun yanına konar ve "konuşur" (kanat çırpar, hafifçe zıplar).
 *   - Yoksa iki karakterin üstünde süzülür; ~16 sn'de bir en yakın alınmamış elmasa (hepsi alındıysa kapıya)
 *     uçup orada parlar, arkasında ışık izi bırakır, sonra geri döner: oyuncuya yol gösterir.
 * Durum tutar ama oyunu etkilemez (yalnız görsel); eşitleme gerekmez.
 */
import type { Dunya, Hazir, Kim } from '../../../services/masa/motor/atesSuFizik';
import { AYRI_BAG_ACIK, KAR_G, KAR_Y } from '../../../services/masa/motor/atesSuFizik';

interface Durum { x: number; y: number; iz: { x: number; y: number; om: number }[]; dongu: number }
const durumlar = new WeakMap<Hazir, Durum>();
const DONGU = 16, GIT = 10.5, DON = 13.5;
/** Yankı Fişeği içildiyse Işıltı hiç dönmeden hedefte kalır (çağıran her karede ayarlar) */
export const rehberAyar = { surekli: false, /** Çift Ses Fişeği: alınmamış bütün elmaslar halka atar */ elmaslar: false };

const merkez = (d: Dunya, k: Kim) => ({ x: d[k].x + KAR_G / 2, y: d[k].y + KAR_Y / 2 });

function hedefBul(h: Hazir, d: Dunya): { x: number; y: number } {
  const ates = merkez(d, 'ates'), su = merkez(d, 'su');
  const ort = { x: (ates.x + su.x) / 2, y: (ates.y + su.y) / 2 };
  let en: { x: number; y: number } | null = null, enU = Infinity;
  h.elmaslar.forEach((e, i) => {
    if (d.elmas[i]) return;
    const u = Math.hypot(e.x + 0.5 - ort.x, e.y + 0.5 - ort.y);
    if (u < enU) { enU = u; en = { x: e.x + 0.5, y: e.y + 0.5 }; }
  });
  if (en) return en;
  // elmaslar bitti: kapısına uzak olanın kapısı
  const uz = (k: Kim) => Math.hypot(merkez(d, k).x - h.kapilar[k].x - 0.5, merkez(d, k).y - h.kapilar[k].y - 0.5);
  const k: Kim = uz('ates') >= uz('su') ? 'ates' : 'su';
  return { x: h.kapilar[k].x + 0.5, y: h.kapilar[k].y };
}

function acikBalon(h: Hazir, d: Dunya): { x: number; y: number } | null {
  for (const b of h.bolum.balonlar || []) {
    const bx = b.x + 0.5, by = b.y + 0.5, yr = b.yaricap ?? 2.5;
    if ((['ates', 'su'] as Kim[]).some((k) => !d[k].olu && Math.hypot(merkez(d, k).x - bx, merkez(d, k).y - by) < yr)) return { x: bx, y: by };
  }
  return null;
}

export function rehberCiz(x: CanvasRenderingContext2D, h: Hazir, d: Dunya, zaman: number) {
  if (rehberAyar.elmaslar) h.elmaslar.forEach((e, i) => {
    if (d.elmas[i]) return;
    const f = (zaman * 1.2 + i * 0.3) % 1;
    x.save(); x.globalAlpha = (1 - f) * 0.8; x.strokeStyle = e.renk === 'ates' ? '#ff8a3d' : '#5ab8ff'; x.lineWidth = 0.07;
    x.beginPath(); x.arc(e.x + 0.5, e.y + 0.5, 0.3 + f * 1.6, 0, 7); x.stroke(); x.restore();
  });
  let s = durumlar.get(h);
  const ates = merkez(d, 'ates'), su = merkez(d, 'su');
  const ev = { x: (ates.x + su.x) / 2 + Math.sin(zaman * 0.9) * 0.8, y: Math.min(ates.y, su.y) - 1.6 + Math.sin(zaman * 1.7) * 0.25 };
  if (!s) { s = { x: ev.x, y: ev.y, iz: [], dongu: zaman }; durumlar.set(h, s); }
  if (d.t < 0.1) s.dongu = zaman; // bölüm yeniden başladı

  const balon = acikBalon(h, d);
  const faz = (zaman - s.dongu) % DONGU;
  const gidiyor = !balon && (rehberAyar.surekli || (faz > GIT && faz < DON));
  const hedef = balon ? { x: balon.x - 0.6, y: balon.y - 1.2 } : gidiyor ? (() => { const t = hedefBul(h, d); return { x: t.x, y: t.y - 0.7 }; })() : ev;
  const hiz = gidiyor ? 0.06 : 0.045;
  s.x += (hedef.x - s.x) * hiz + Math.sin(zaman * 3.1) * 0.01;
  s.y += (hedef.y - s.y) * hiz + Math.cos(zaman * 2.3) * 0.01;
  s.x = Math.max(0.5, Math.min(h.g - 0.5, s.x)); s.y = Math.max(0.5, Math.min(h.y - 0.5, s.y));

  // ışık izi
  if (gidiyor || Math.hypot(hedef.x - s.x, hedef.y - s.y) > 0.6) s.iz.push({ x: s.x, y: s.y, om: 1 });
  s.iz = s.iz.filter((p) => (p.om -= 0.025) > 0).slice(-40);
  x.save();
  for (const p of s.iz) { x.globalAlpha = p.om * 0.6; x.fillStyle = '#fff59d'; x.beginPath(); x.arc(p.x, p.y, 0.06 + p.om * 0.06, 0, 7); x.fill(); }

  // hedefe varınca orada halka atar: "buradan!"
  const vardi = gidiyor && Math.hypot(hedef.x - s.x, hedef.y - s.y) < 0.5;
  if (vardi) {
    const r = 0.4 + ((zaman * 1.5) % 1) * 0.6;
    x.globalAlpha = 1 - ((zaman * 1.5) % 1); x.strokeStyle = '#ffe94d'; x.lineWidth = 0.06;
    x.beginPath(); x.arc(s.x, s.y + 0.7, r, 0, 7); x.stroke();
    x.globalAlpha = 0.95; x.fillStyle = '#5a4500'; x.font = '700 0.32px system-ui, sans-serif'; x.textAlign = 'center';
    x.fillText('Buradan!', s.x, s.y - 0.45);
  }

  // gövde: hale + kanat + karın ışığı
  const konus = balon ? Math.abs(Math.sin(zaman * 8)) * 0.08 : 0;
  const cx = s.x, cy = s.y - konus;
  const g = x.createRadialGradient(cx, cy + 0.08, 0, cx, cy + 0.08, 0.7);
  g.addColorStop(0, 'rgba(255,245,157,.75)'); g.addColorStop(1, 'rgba(255,245,157,0)');
  x.globalAlpha = 0.75 + 0.25 * Math.sin(zaman * 6); x.fillStyle = g; x.beginPath(); x.arc(cx, cy + 0.08, 0.7, 0, 7); x.fill();
  x.globalAlpha = 1;
  const kanat = Math.abs(Math.sin(zaman * 24)) * 0.12 + 0.05;
  x.fillStyle = 'rgba(220,240,255,.85)';
  x.beginPath(); x.ellipse(cx - 0.1, cy - 0.12, 0.11, kanat, -0.5, 0, 7); x.fill();
  x.beginPath(); x.ellipse(cx + 0.1, cy - 0.12, 0.11, kanat, 0.5, 0, 7); x.fill();
  x.fillStyle = '#5d4037'; x.beginPath(); x.ellipse(cx, cy, 0.12, 0.14, 0, 0, 7); x.fill();
  x.fillStyle = '#fff176'; x.beginPath(); x.ellipse(cx, cy + 0.13, 0.1, 0.09, 0, 0, 7); x.fill();
  x.fillStyle = '#fff'; x.beginPath(); x.arc(cx - 0.04, cy - 0.03, 0.035, 0, 7); x.arc(cx + 0.05, cy - 0.03, 0.035, 0, 7); x.fill();
  x.fillStyle = '#1b1b2a'; x.beginPath(); x.arc(cx - 0.035, cy - 0.025, 0.017, 0, 7); x.arc(cx + 0.055, cy - 0.025, 0.017, 0, 7); x.fill();
  x.restore();
}

/**
 * Ayrı düşme bölümü: Kor ile Damla arasında parlayan bağ ipi (bağ azaldıkça incelir, titrer, kızarır)
 * ve haritanın üstünde ortak bağ çubuğu. Bölüm `ayri` değilse hiçbir şey çizmez.
 */
export function bagCiz(x: CanvasRenderingContext2D, h: Hazir, d: Dunya, zaman: number) {
  if (!AYRI_BAG_ACIK || !h.bolum.ayri) return;
  const a = merkez(d, 'ates'), s = merkez(d, 'su'), b = d.bag;
  const kritik = b < 0.3;
  const renk = kritik ? '#ff4d6d' : b < 0.6 ? '#ffb347' : '#b388ff';
  x.save();
  // ip: iki karakter arasında sarkan, titreyen eğri
  const orta = { x: (a.x + s.x) / 2, y: (a.y + s.y) / 2 + 0.6 + Math.sin(zaman * 2) * 0.15 };
  x.globalAlpha = 0.25 + b * 0.6;
  x.strokeStyle = renk; x.lineWidth = 0.04 + b * 0.08; x.setLineDash(b < 0.6 ? [0.25, 0.18] : []);
  x.lineDashOffset = -zaman * 1.5;
  x.beginPath(); x.moveTo(a.x, a.y);
  const tit = kritik ? Math.sin(zaman * 30) * 0.12 : 0;
  x.quadraticCurveTo(orta.x + tit, orta.y, s.x, s.y); x.stroke();
  x.setLineDash([]);
  // çubuk: haritanın üst ortasında
  const w = 6, l = h.g / 2 - w / 2, t = 0.18, hb = 0.32;
  x.globalAlpha = 0.85; x.fillStyle = '#1b1b2a';
  x.beginPath(); x.roundRect(l - 0.06, t - 0.06, w + 0.12, hb + 0.12, 0.2); x.fill();
  x.fillStyle = renk; x.globalAlpha = kritik ? 0.7 + 0.3 * Math.sin(zaman * 10) : 1;
  x.beginPath(); x.roundRect(l, t, Math.max(0.01, w * b), hb, 0.16); x.fill();
  x.globalAlpha = 1; x.fillStyle = '#fff'; x.font = '700 0.24px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(kritik ? 'Bağ kopuyor! Birbirinize dönün' : 'Bağ', h.g / 2, t + hb / 2 + 0.01);
  x.restore();
}

/** İksir etkileri görünsün: Dönüşüm Taşı (gökkuşağı hale + kalan süre yayı), Gölge Pelerini (karakter üstünde koyu sis) */
export function etkiCiz(x: CanvasRenderingContext2D, d: Dunya, zaman: number) {
  x.save();
  for (const kim of ['ates', 'su'] as Kim[]) {
    const m = merkez(d, kim), dk = d.donusumKare?.[kim];
    if (dk && dk > 0) {
      const oran = dk / 600;
      x.globalAlpha = 0.5 + 0.2 * Math.sin(zaman * 8);
      x.strokeStyle = `hsl(${(zaman * 240) % 360} 90% 60%)`; x.lineWidth = 0.08;
      x.beginPath(); x.arc(m.x, m.y, 0.75, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * oran); x.stroke();
    }
    if (d.pelerinKare && d.pelerinKare > 0) {
      x.globalAlpha = 0.45; x.fillStyle = '#2a2140';
      for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(m.x + Math.sin(zaman * 3 + i * 1.3) * 0.3, m.y + Math.cos(zaman * 2 + i) * 0.25, 0.32, 0, 7); x.fill(); }
    }
  }
  x.restore();
}
