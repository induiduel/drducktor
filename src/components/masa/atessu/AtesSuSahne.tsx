/**
 * Ateş ve Su — ara sahne oynatıcı: karakterler sahnede canlı durur (nefes, göz kırpma), konuşan zıplar ve ağzı oynar,
 * yazı daktilo gibi akar; sahneye girer/çıkar, titrer, yaklaşır. Rehber adımlarında altta ipucu kartı belirir.
 * Tıkla / Boşluk / Enter: yazıyı bitir ya da sonraki adım. Esc ya da "Geç": sahneyi kapat.
 * Sahne verisi: services/masa/motor/atesSuSahneler.ts. Çizimler burada (ortak çizici sözleşmesi: atesSuCizOrtak.ts).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { FastForward, Lightbulb } from 'lucide-react';
import { canavarCiz } from './atesSuCanavarCiz';
import { KARAKTER_CIZ } from './atesSuKarakterCiz';
import { KARAKTER_AD, PATRON_KARAKTER, type Arka, type PatronKarakter, type Ifade, type Sahne, type SahneKarakter } from '../../../services/masa/motor/atesSuSahneler';
import { elips, golge, hale, kirp, yerlestir, yol, type CizOpt } from './atesSuCizOrtak';
import { sahneNesneCiz } from './atesSuSahneNesneCiz';
import { kalinanAdim, kalinanYaz } from './atesSuGorulen';
import '../../../styles/masa/atessu-sahne.css';
import '../../../styles/masa/atessu-tema.css';

const EN = 960, BOY = 420, ZEMIN = 350, KAR_BOY = 120;
const HARF_SN = 38; // daktilo hızı (harf/sn)

/* ------------------------------------------------------------ karakter çizimleri (yerel birim: ayak ortası 0,0; yukarı negatif) ------------------------------------------------------------ */

type KarCiz = (x: CanvasRenderingContext2D, o: CizOpt & { konus: number; ifade: Ifade }) => void;

function gozler(x: CanvasRenderingContext2D, cx: number, cy: number, ara: number, r: number, ifade: Ifade, t: number, tohum: number) {
  const kapali = kirp(t, tohum);
  for (const s of [-1, 1]) {
    const gx = cx + s * ara;
    if (kapali || ifade === 'kahkaha' || ifade === 'mutlu') {
      x.strokeStyle = '#1b1b2a'; x.lineWidth = 3; x.lineCap = 'round';
      x.beginPath(); x.arc(gx, cy + (kapali ? 0 : 2), r * 0.8, Math.PI * 1.1, Math.PI * 1.9); x.stroke();
      continue;
    }
    const buyuk = ifade === 'saskin' || ifade === 'korku' ? 1.25 : 1;
    elips(x, gx, cy, r * buyuk, r * 1.15 * buyuk, '#fff');
    elips(x, gx + 1, cy + 1, r * 0.55, r * 0.65, '#1b1b2a');
    elips(x, gx + 2, cy - 2, r * 0.2, r * 0.2, '#fff');
    if (ifade === 'kizgin' || ifade === 'uzgun') {
      x.strokeStyle = '#1b1b2a'; x.lineWidth = 3;
      const ic = ifade === 'kizgin' ? 1 : -1;
      x.beginPath(); x.moveTo(gx - r * 1.1 * s * -1, cy - r * 1.6 + ic * -3); x.lineTo(gx + r * 1.1 * s * -1, cy - r * 1.6 + ic * 3); x.stroke();
    }
  }
}

function agiz(x: CanvasRenderingContext2D, cx: number, cy: number, w: number, ifade: Ifade, konus: number) {
  x.fillStyle = '#5a1a1a'; x.strokeStyle = '#1b1b2a'; x.lineWidth = 2.5;
  const ac = konus > 0 ? 2 + konus * 7 : ifade === 'saskin' || ifade === 'korku' ? 5 : ifade === 'kahkaha' ? 7 : 0;
  if (ac > 0) { elips(x, cx, cy, w * (ifade === 'saskin' ? 0.45 : 0.7), ac, '#5a1a1a', '#1b1b2a', 2); return; }
  x.beginPath();
  if (ifade === 'uzgun' || ifade === 'kizgin') x.arc(cx, cy + 6, w * 0.6, Math.PI * 1.2, Math.PI * 1.8);
  else x.arc(cx, cy - 3, w * 0.6, Math.PI * 0.2, Math.PI * 0.8);
  x.stroke();
}

const korCiz: KarCiz = (x, o) => {
  const t = o.t, tit = Math.sin(t * 9) * 3;
  golge(x, 30);
  hale(x, 0, -45, 70, '#ff8a3d', 0.35);
  yol(x, `M -32 -5 Q -42 -45 -18 -70 Q -16 -50 -4 -48 Q -10 -80 8 -100 Q ${12 + tit} -72 22 -64 Q 26 -78 34 -82 Q 44 -40 32 -5 Z`, '#ff6a2b', '#c9431a', 3);
  yol(x, 'M -18 -8 Q -24 -36 -6 -50 Q 0 -34 12 -36 Q 22 -26 18 -8 Z', '#ffc04a');
  gozler(x, 0, -42, 11, 6, o.ifade, t, 1);
  agiz(x, 0, -24, 12, o.ifade, o.konus);
};

const damlaCiz: KarCiz = (x, o) => {
  const t = o.t, s = 1 + Math.sin(t * 2.4) * 0.03;
  golge(x, 30);
  x.save(); x.scale(1 / s, s);
  yol(x, 'M 0 -104 C 18 -74 38 -54 38 -30 C 38 -8 20 2 0 2 C -20 2 -38 -8 -38 -30 C -38 -54 -18 -74 0 -104 Z', '#3fa7ff', '#1d6fc0', 3);
  yol(x, 'M -22 -40 C -24 -56 -14 -70 -6 -78', undefined, 'rgba(255,255,255,.7)', 5);
  x.restore();
  gozler(x, 0, -38, 11, 6, o.ifade, t, 2);
  agiz(x, 0, -20, 12, o.ifade, o.konus);
};

const ducktorCiz: KarCiz = (x, o) => {
  const t = o.t, f = o.ifade, K = '#1b1b2a';
  const kah = f === 'kahkaha', kor = f === 'korku';
  const titX = kor ? Math.sin(t * 40) * 1.2 : 0;
  const titY = kah ? Math.sin(t * 18) * 2.5 : 0;
  const nefes = Math.sin(t * 2.2) * 1;
  golge(x, 34);
  // ayaklar ve bacaklar
  yol(x, 'M -11 -14 L -11 -3 M 11 -14 L 11 -3', undefined, '#e08a1e', 5);
  yol(x, 'M -20 0 Q -20 -6 -11 -5 Q -2 -5 -2 0 Z', '#f2a93b', K, 2.5);
  yol(x, 'M 2 0 Q 2 -6 11 -5 Q 22 -5 22 0 Z', '#f2a93b', K, 2.5);
  // arka kanat (sağ) - önlük kolu
  yol(x, `M 20 -54 Q 34 ${-36 + nefes} 26 -26 Q 20 -30 18 -40 Z`, '#e9e9f0', K, 2.5);
  // gövde: önlük
  x.save(); x.translate(0, nefes * 0.5);
  yol(x, 'M -26 -12 Q -30 -40 -20 -58 Q 0 -66 20 -58 Q 30 -40 26 -12 Q 0 -6 -26 -12 Z', '#f6f6fa', K, 3);
  yol(x, 'M -6 -60 L 4 -38 L 14 -60 Z', '#f7d54a', K, 2); // göğüs tüyü (yaka arası)
  yol(x, 'M -12 -60 L 4 -38 L -2 -60 Z M 20 -58 L 4 -38 L 10 -61 Z', '#ffffff', K, 2); // yakalar
  yol(x, 'M 4 -38 L 4 -10', undefined, '#c9c9d6', 2);
  for (const by of [-32, -22]) elips(x, 8, by, 1.8, 1.8, '#9a9aae');
  yol(x, 'M -20 -30 L -10 -30 L -10 -24 L -20 -24', undefined, '#c9c9d6', 2); // cep
  x.restore();
  // boyun + baş
  x.save(); x.translate(titX, titY + nefes * 0.6);
  yol(x, 'M -6 -70 Q 4 -58 14 -70 L 12 -62 Q 4 -56 -4 -62 Z', '#f7d54a', K, 2.5);
  elips(x, 0, -88, 25, 23, '#f7d54a', K, 3); // baş
  yol(x, 'M -4 -110 Q -8 -122 2 -120 Q 0 -114 6 -118 Q 8 -112 2 -110', '#f7d54a', K, 2.5); // perçem
  elips(x, 16, -82, 5, 3, 'rgba(255,120,90,.35)'); // yanak
  // gözler (yüz merkezi x≈8, sağa dönük)
  const gy = -92, gL = -1, gR = 15, gr = kor ? 6 : 4.6;
  const kapali = kirp(t, 3) || kah || f === 'mutlu';
  for (const gx of [gL, gR]) {
    if (kapali) {
      yol(x, kah || f === 'mutlu' ? `M ${gx - 4} ${gy + 1} Q ${gx} ${gy - 4} ${gx + 4} ${gy + 1}` : `M ${gx - 4} ${gy} L ${gx + 4} ${gy}`, undefined, K, 2.5);
    } else {
      elips(x, gx, gy, gr, gr * 1.1, '#fff');
      const pr = kor ? 2.2 : 2.8, px = f === 'uzgun' ? 0 : 1.2, py = f === 'uzgun' ? 1.5 : 0;
      elips(x, gx + px, gy + py, pr, pr * 1.15, K);
      elips(x, gx + px + 0.8, gy + py - 1, 0.9, 0.9, '#fff');
    }
  }
  // gözlük
  for (const gx of [gL, gR]) elips(x, gx, gy, 7.5, 7.5, 'rgba(200,230,255,.18)', '#3a3a4e', 2.2);
  yol(x, `M ${gL + 7.5} ${gy - 1} Q 7 ${gy - 4} ${gR - 7.5} ${gy - 1}`, undefined, '#3a3a4e', 2.2);
  yol(x, `M ${gL - 7.5} ${gy - 1} L -22 ${gy - 3}`, undefined, '#3a3a4e', 2);
  // kaşlar
  const kb = gy - 11;
  const kas = (gx: number, s: number) => { // s: -1 sol kaş, 1 sağ kaş; iç uç = yüz merkezine doğru
    let ic = 0, dis = 0;
    if (f === 'kizgin') { ic = 4; dis = -2; } else if (f === 'uzgun') { ic = -3; dis = 3; } else if (f === 'saskin' || kor) { ic = -4; dis = -4; } else if (f === 'normal') { ic = 0; dis = -1.5; }
    const icX = gx - s * 5, disX = gx + s * 6;
    yol(x, `M ${disX} ${kb + dis} L ${icX} ${kb + ic}`, undefined, K, 3);
  };
  kas(gL, -1); kas(gR, 1);
  // gaga: menteşe (12,-80)
  const hx = 12, hy = -80;
  const ac = Math.max(o.konus, kah ? 0.75 + Math.sin(t * 18) * 0.25 : 0, kor || f === 'saskin' ? 0.45 : 0);
  const aci = ac * 0.55;
  x.save(); x.translate(hx, hy); x.rotate(aci);
  // ağız içi (alt gaga ile birlikte döner, üst gagaya kadar uzanır)
  if (aci > 0.02) yol(x, `M 0 0 L 22 ${-2 - aci * 4} L 22 0 Q 12 4 0 4 Z`, '#7a1f2a');
  yol(x, 'M -2 0 Q 12 0 22 1 Q 16 7 2 6 Q -3 4 -2 0 Z', '#e08a1e', K, 2.5); // alt gaga
  if (aci > 0.08) elips(x, 9, 3, 4, 1.6, '#e8657a'); // dil
  x.restore();
  yol(x, `M ${hx - 4} ${hy - 4} Q ${hx + 6} ${hy - 11} ${hx + 20} ${hy - 5} Q ${hx + 27} ${hy - 2} ${hx + 24} ${hy + 1} Q ${hx + 10} ${hy + 1} ${hx - 3} ${hy + 1} Q ${hx - 7} ${hy - 1} ${hx - 4} ${hy - 4} Z`, '#f2a93b', K, 2.5); // üst gaga
  elips(x, hx + 12, hy - 5, 1, 0.7, K); // burun deliği
  x.restore();
  // ön kanat (sol) iksir şişesiyle
  const sal = Math.sin(t * 3) * 0.12;
  x.save(); x.translate(-20, -54); x.rotate(sal);
  yol(x, 'M 0 0 Q -16 8 -16 24 Q -10 28 -4 22 Q 2 12 4 4 Z', '#e9e9f0', K, 2.5);
  x.translate(-12, 28);
  hale(x, 0, 2, 16, '#b388ff', 0.5 + Math.sin(t * 4) * 0.15);
  yol(x, 'M -2 -8 L 2 -8 L 2 -3 Q 8 0 7 6 Q 6 11 0 11 Q -6 11 -7 6 Q -8 0 -2 -3 Z', '#7c4dff', K, 2);
  yol(x, 'M -6 4 Q 0 2 6 4 Q 6 10 0 10 Q -6 10 -6 4 Z', '#b388ff');
  yol(x, 'M -3 -10 L 3 -10 L 3 -8 L -3 -8 Z', '#a0703a', K, 1.5);
  elips(x, -3, 2, 1.2, 2, 'rgba(255,255,255,.7)');
  x.restore();
};

/** Vak: oyundaki ve defterdeki ile aynı çizim (atesSuKarakterCiz), sahne ölçeğine büyütülmüş */
const vakCiz: KarCiz = (x, o) => {
  const tit = o.ifade === 'korku' ? Math.sin(o.t * 30) * 1.5 : 0;
  x.save(); x.translate(tit, 0); x.scale(1.6, 1.6);
  KARAKTER_CIZ.vak(x, o);
  x.restore();
};

const liliCiz: KarCiz = (x, o) => {
  golge(x, 34);
  elips(x, 0, -30, 36, 30, '#5fb760', '#2f7a33', 3);
  elips(x, 0, -24, 22, 18, '#c9e9a6');
  for (const s of [-1, 1]) { elips(x, s * 16, -62, 12, 12, '#5fb760', '#2f7a33', 3); }
  gozler(x, 0, -63, 16, 6, o.ifade, o.t, 5);
  agiz(x, 0, -42, 20, o.ifade, o.konus);
  yol(x, 'M -30 -72 Q 0 -96 30 -72 L 22 -70 Q 0 -86 -22 -70 Z', '#7c4dff', '#4a2ab8', 2); // kâhin şalı
  hale(x, 0, -88, 20, '#d1b3ff', 0.4 + Math.sin(o.t * 2) * 0.2);
};

const isiltiCiz: KarCiz = (x, o) => {
  const t = o.t, uc = -50 + Math.sin(t * 3) * 8;
  hale(x, 0, uc, 50, '#fff59d', 0.7 + Math.sin(t * 6) * 0.2);
  const kanat = Math.abs(Math.sin(t * 22)) * 10 + 4;
  elips(x, -8, uc - 10, 9, kanat, 'rgba(220,240,255,.8)', undefined, 0, -0.5);
  elips(x, 8, uc - 10, 9, kanat, 'rgba(220,240,255,.8)', undefined, 0, 0.5);
  elips(x, 0, uc, 10, 12, '#5d4037');
  elips(x, 0, uc + 10, 9, 8, '#fff176');
  gozler(x, 0, uc - 3, 4, 2.6, o.ifade, t, 6);
};

const kuzgunCiz: KarCiz = (x, o) => {
  golge(x, 26);
  hale(x, 0, -50, 70, '#7c4dff', 0.25 + Math.sin(o.t * 2) * 0.1);
  yol(x, 'M -26 -10 Q -34 -56 -8 -74 Q 14 -86 24 -66 Q 36 -40 22 -10 Z', '#1f1a2e', '#000', 3);
  yol(x, `M 18 -70 L ${40 + o.konus * 4} -64 L 18 -60 Z`, '#3a3350');
  elips(x, 8, -70, 4, 4, '#b388ff');
  yol(x, `M -24 -40 Q -60 -${60 + Math.sin(o.t * 4) * 12} -70 -30`, undefined, '#1f1a2e', 10);
};

/** Su Kraliçesi Dalga: büyük, dalgalı su gövdesi, inci taç ve mercan asa */
const dalgaCiz: KarCiz = (x, o) => {
  const t = o.t, s = 1 + Math.sin(t * 1.8) * 0.025, dal = Math.sin(t * 2.2) * 4;
  golge(x, 40);
  hale(x, 0, -70, 90, '#7fd3ff', 0.3);
  yol(x, `M 52 -4 L 58 -120 M 58 -120 l -8 -12 M 58 -120 l 8 -12 M 58 -120 v -14`, undefined, '#ff8a7a', 5); // mercan asa
  x.save(); x.scale(1 / s, s);
  yol(x, `M 0 -136 C 22 -104 48 -80 48 -46 C 48 ${-14 + dal} 26 2 0 2 C -26 2 -48 ${-14 - dal} -48 -46 C -48 -80 -22 -104 0 -136 Z`, '#2f8fe0', '#165a9e', 3);
  yol(x, `M -40 -10 Q -20 ${-22 + dal} 0 -10 Q 20 ${2 - dal} 40 -10`, undefined, 'rgba(255,255,255,.55)', 4); // etek dalgası
  yol(x, 'M -28 -56 C -30 -76 -18 -94 -8 -104', undefined, 'rgba(255,255,255,.7)', 5);
  x.restore();
  yol(x, 'M -22 -118 L -16 -138 L -6 -124 L 0 -144 L 6 -124 L 16 -138 L 22 -118 Z', '#ffe08a', '#c99a2e', 2); // taç
  for (const px of [-16, 0, 16]) elips(x, px, px ? -136 : -142, 3.2, 3.2, '#ffffff');
  gozler(x, 0, -60, 13, 6.5, o.ifade, t, 7);
  agiz(x, 0, -38, 14, o.ifade, o.konus);
};

/** Lav Ejderi Közbaba: iri, yaşlı lav ejderi; çatlaklarında sönük kor, göğsünde atan kalp (mutlu: serinlemiş, parlak) */
const kozbabaCiz: KarCiz = (x, o) => {
  const t = o.t, nefes = Math.sin(t * 1.4) * 3, kalp = o.ifade === 'mutlu' ? 0.9 : 0.35 + Math.abs(Math.sin(t * 2.6)) * 0.3;
  golge(x, 54);
  hale(x, 0, -60, 100, '#ff7a2b', 0.25);
  yol(x, `M -40 -50 Q -96 ${-110 - nefes} -70 -130 Q -56 -96 -30 -84 Z`, '#5a2418', '#2a0e08', 3); // kanat
  yol(x, `M -48 0 C -60 -50 -40 ${-96 - nefes} 0 -100 C 40 ${-96 - nefes} 58 -50 48 0 Z`, '#7a2e1c', '#2a0e08', 3); // gövde
  yol(x, 'M -30 -30 l 10 8 l 8 -12 M 14 -58 l 10 6 l 6 -10', undefined, '#ffb04a', 3); // lav çatlakları
  hale(x, 0, -48, 22, '#ffcf6b', kalp);
  yol(x, `M 0 -100 C 10 -128 40 ${-140 - nefes} 62 -126 C 74 -118 72 -104 58 -100 C 40 -96 24 -98 12 -88 Z`, '#8a3420', '#2a0e08', 3); // boyun ve baş
  yol(x, 'M 40 -134 l -6 -18 l 14 12 M 54 -132 l 2 -18 l 8 16', '#e8d9b0', '#6d5a3a', 2); // boynuzlar
  elips(x, 50, -118, 5, o.ifade === 'uzgun' ? 2 : 4, '#ffe27a');
  yol(x, `M 62 -106 Q 70 ${-102 + o.konus * 6} 58 -100`, undefined, '#2a0e08', 3); // ağız
  if (o.konus > 0.3) for (let i = 0; i < 3; i++) elips(x, 74 + i * 8, -104 - i * 6 - ((t * 30) % 10), 3, 3, 'rgba(120,110,110,.6)'); // duman
};

/** Patron: canavar çizimi; kızgın/kahkaha → saldırı pozu, mutlu → arınmış (dost) hâl, konuşurken hafif sarsılır */
const patronCiz = (id: PatronKarakter): KarCiz => (x, o) => canavarCiz(x, id, { ...o, saldiri: o.ifade === 'kizgin' || o.ifade === 'kahkaha', dost: o.ifade === 'mutlu', vurus: o.konus * 0.15 });
const CIZ: Record<SahneKarakter, KarCiz> = {
  kor: korCiz, damla: damlaCiz, ducktor: ducktorCiz, vak: vakCiz, lili: liliCiz, isilti: isiltiCiz, kuzgun: kuzgunCiz, dalga: dalgaCiz, kozbaba: kozbabaCiz,
  donukKugu: patronCiz('donukKugu'), magmaOrdegi: patronCiz('magmaOrdegi'), kondukturGolem: patronCiz('kondukturGolem'),
};

/* ------------------------------------------------------------ arka planlar ------------------------------------------------------------ */

const ARKA: Record<Arka, [string, string, string]> = {
  gece: ['#141433', '#2b2560', '#1c1a2e'],
  lab: ['#1a1030', '#3c2266', '#2a2238'],
  orman: ['#10301f', '#2f6b3d', '#2a4a22'],
  vadi: ['#e0a36a', '#f6d8a0', '#9b6a3c'],
  magara: ['#141821', '#2e3b4e', '#22262e'],
  kapi: ['#200e2e', '#5a2a6e', '#2e1838'],
  deniz: ['#06263f', '#13608c', '#1d4a52'],
  dag: ['#2a0f12', '#8a3a1e', '#3a2220'],
};

function arkaCiz(x: CanvasRenderingContext2D, arka: Arka, t: number) {
  const [ust, alt, zemin] = ARKA[arka];
  const g = x.createLinearGradient(0, 0, 0, ZEMIN); g.addColorStop(0, ust); g.addColorStop(1, alt);
  x.fillStyle = g; x.fillRect(0, 0, EN, BOY);
  x.fillStyle = zemin; x.fillRect(0, ZEMIN, EN, BOY - ZEMIN);
  // canlı ayrıntılar: yıldız/toz/yaprak/kabarcık
  for (let i = 0; i < 26; i++) {
    const px = (i * 137.5 + t * (arka === 'orman' ? 12 : 6) * (i % 3 + 1)) % EN, py = (i * 61) % (ZEMIN - 30) + 10;
    x.globalAlpha = 0.35 + 0.3 * Math.sin(t * 2 + i);
    x.fillStyle = arka === 'orman' ? '#c6ff8a' : arka === 'vadi' ? '#fff3d0' : arka === 'lab' || arka === 'kapi' ? '#c9a6ff' : '#ffffff';
    x.beginPath(); x.arc(px, py + Math.sin(t + i) * 6, arka === 'vadi' ? 1.5 : 2.2, 0, 7); x.fill();
  }
  x.globalAlpha = 1;
  if (arka === 'lab') for (let i = 0; i < 3; i++) { // kaynayan kazanlar
    const kx = 140 + i * 340;
    elips(x, kx, ZEMIN - 30, 54, 36, '#2a2a36', '#111', 3);
    for (let b = 0; b < 4; b++) elips(x, kx - 30 + b * 20, ZEMIN - 62 - ((t * 40 + b * 13) % 40), 6, 6, '#9cff7a');
  }
  if (arka === 'kapi') { yol(x, `M ${EN / 2 - 70} ${ZEMIN} L ${EN / 2 - 70} 140 Q ${EN / 2} 80 ${EN / 2 + 70} 140 L ${EN / 2 + 70} ${ZEMIN} Z`, '#3a1f4d', '#c9a6ff', 4); hale(x, EN / 2, 200, 120, '#b388ff', 0.4 + Math.sin(t * 2) * 0.15); }
  if (arka === 'gece') { // kamp ateşi: ortada odunlar ve titreyen alev, yıldızlar zaten yukarıda
    const fx = EN / 2;
    for (const s2 of [-1, 1]) yol(x, `M ${fx - 34 * s2} ${ZEMIN + 4} L ${fx + 30 * s2} ${ZEMIN - 10}`, undefined, '#6d4426', 10);
    hale(x, fx, ZEMIN - 30, 160, '#ff9a3d', 0.35 + Math.sin(t * 7) * 0.05);
    for (let i = 0; i < 3; i++) {
      const b = 1 - i * 0.28, sal = Math.sin(t * (8 + i * 3)) * 5;
      yol(x, `M ${fx - 24 * b} ${ZEMIN - 6} Q ${fx - 26 * b + sal} ${ZEMIN - 40 * b} ${fx + sal} ${ZEMIN - 70 * b} Q ${fx + 26 * b + sal} ${ZEMIN - 40 * b} ${fx + 24 * b} ${ZEMIN - 6} Z`, ['#ff6a2b', '#ffa53d', '#ffe27a'][i]);
    }
    for (let i = 0; i < 6; i++) { const ky = ZEMIN - 60 - ((t * 50 + i * 23) % 120); x.globalAlpha = Math.max(0, 1 - (ZEMIN - 60 - ky) / 120); elips(x, fx + Math.sin(t * 3 + i) * 20, ky, 2.5, 2.5, '#ffd27a'); }
    x.globalAlpha = 1;
  }
  if (arka === 'deniz') { // su altı: ışık hüzmeleri, mercanlar, yükselen kabarcıklar
    for (let i = 0; i < 4; i++) { x.globalAlpha = 0.08 + 0.04 * Math.sin(t + i); yol(x, `M ${120 + i * 230} 0 L ${60 + i * 230} ${ZEMIN} L ${200 + i * 230} ${ZEMIN} L ${170 + i * 230} 0 Z`, '#bfe9ff'); }
    x.globalAlpha = 1;
    for (let i = 0; i < 7; i++) { const mx = 40 + i * 145; yol(x, `M ${mx} ${ZEMIN} v -40 m 0 14 l -16 -22 m 16 10 l 14 -26`, undefined, i % 2 ? '#ff7f6e' : '#ffb15c', 7); }
    for (let i = 0; i < 12; i++) { const ky = ZEMIN - ((t * 40 + i * 47) % ZEMIN); x.globalAlpha = 0.5; elips(x, (i * 83) % EN + Math.sin(t * 2 + i) * 8, ky, 4, 4, undefined, '#e6f7ff', 1.5); }
    x.globalAlpha = 1;
  }
  if (arka === 'dag') { // Kor Dağları: tüten volkanlar, akan lav, yükselen kıvılcımlar
    for (let i = 0; i < 4; i++) { const dx = i * 280 - 40; yol(x, `M ${dx} ${ZEMIN} L ${dx + 140} ${150 + (i % 2) * 50} L ${dx + 280} ${ZEMIN} Z`, 'rgba(40,14,12,.75)'); yol(x, `M ${dx + 132} ${160 + (i % 2) * 50} q 8 ${60 + i * 10} -18 ${ZEMIN - 170}`, undefined, '#ff7a2b', 4); }
    for (let i = 0; i < 10; i++) { const ky = ZEMIN - ((t * 60 + i * 41) % ZEMIN); x.globalAlpha = 0.7; elips(x, (i * 97) % EN + Math.sin(t * 2 + i) * 10, ky, 2.5, 2.5, '#ffb04a'); }
    x.globalAlpha = 1;
  }
  if (arka === 'orman') for (let i = 0; i < 6; i++) yol(x, `M ${i * 180 + 20} ${ZEMIN} L ${i * 180 + 60} ${120 + (i % 2) * 40} L ${i * 180 + 100} ${ZEMIN} Z`, 'rgba(10,40,20,.6)');
}

/* ------------------------------------------------------------ oynatıcı ------------------------------------------------------------ */

interface Oyuncu { kim: SahneKarakter; x: number; hedefX: number; yon: 1 | -1; gorunur: number; hedefGorunur: number; zipla: number; titre: number; ifade: Ifade }

const renkOnbellek = new Map<string, string>();
/** CSS değişkeni → renk; her karede getComputedStyle çağırmamak için önbellekli */
const renkCoz = (j: string) => {
  let r = renkOnbellek.get(j);
  if (r === undefined) { r = getComputedStyle(document.documentElement).getPropertyValue(j).trim() || '#888'; renkOnbellek.set(j, r); }
  return r;
};

export default function AtesSuSahne({ sahne, onKapat }: { sahne: Sahne; onKapat: () => void }) {
  const tuval = useRef<HTMLCanvasElement>(null);
  // yarıda kalan sahne kaldığı kareden sürer (atesSuGorulen); her kare ilerleyişinde yer yazılır
  const [adim, setAdim] = useState(() => Math.min(kalinanAdim(sahne.id), sahne.adimlar.length - 1));
  useEffect(() => { kalinanYaz(sahne.id, adim); }, [sahne.id, adim]);
  const [harf, setHarf] = useState(0);
  const adimRef = useRef(0);
  adimRef.current = adim;
  const a = sahne.adimlar[Math.min(adim, sahne.adimlar.length - 1)];
  const durum = useRef<{ oy: Oyuncu[]; sars: number; basla: number; konusan: SahneKarakter; yaziBitti: boolean }>(null!);
  if (!durum.current) durum.current = {
    oy: sahne.oyuncular.map((o) => ({ kim: o.kim, x: o.x, hedefX: o.x, yon: o.yon ?? 1, gorunur: o.gizli ? 0 : 1, hedefGorunur: o.gizli ? 0 : 1, zipla: 0, titre: 0, ifade: 'normal' })),
    sars: 0, basla: performance.now(), konusan: a.kim, yaziBitti: false,
  };

  // adım başlarken: hareket ve ifade uygula
  useEffect(() => {
    const d = durum.current, o = d.oy.find((p) => p.kim === a.kim);
    d.konusan = a.kim; d.basla = performance.now(); d.yaziBitti = false; setHarf(0);
    if (a.sars) d.sars = 1;
    if (!o) return;
    o.ifade = a.ifade || 'normal';
    const kenar = o.x < 0.5 ? -0.15 : 1.15;
    switch (a.hareket) {
      case 'gir': if (o.gorunur < 0.5) o.x = kenar; o.hedefGorunur = 1; break;
      case 'cik': o.hedefX = kenar; o.yon = kenar < 0 ? -1 : 1; break;
      case 'zipla': o.zipla = 1; break;
      case 'titre': o.titre = 1; break;
      case 'yaklas': o.hedefX = o.x + (0.5 - o.x) * 0.35; break;
      case 'uzaklas': o.hedefX = o.x - (0.5 - o.x) * 0.35; break;
      case 'don': o.yon = o.yon === 1 ? -1 : 1; break;
    }
    if (o.gorunur < 0.5) o.hedefGorunur = 1; // konuşan her zaman görünür
  }, [adim, a]);

  // daktilo
  useEffect(() => {
    if (harf >= a.metin.length) { durum.current.yaziBitti = true; return; }
    const id = setTimeout(() => setHarf((h) => Math.min(a.metin.length, h + 1)), 1000 / HARF_SN);
    return () => clearTimeout(id);
  }, [harf, a.metin]);

  const ileri = useCallback(() => {
    if (harf < a.metin.length) { setHarf(a.metin.length); return; }
    if (adim + 1 >= sahne.adimlar.length) { onKapat(); return; }
    setAdim(adim + 1);
  }, [harf, a.metin.length, adim, sahne.adimlar.length, onKapat]);

  useEffect(() => {
    const tus = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onKapat(); }
      else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); ileri(); }
    };
    window.addEventListener('keydown', tus);
    return () => window.removeEventListener('keydown', tus);
  }, [ileri, onKapat]);

  // çizim döngüsü
  useEffect(() => {
    let raf = 0, son = performance.now();
    const azHareket = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const tur = (simdi: number) => {
      raf = requestAnimationFrame(tur);
      const c = tuval.current; if (!c) return;
      const x = c.getContext('2d'); if (!x) return;
      const dt = Math.min(0.05, (simdi - son) / 1000); son = simdi;
      const t = simdi / 1000, d = durum.current;
      x.save();
      if (d.sars > 0 && !azHareket) { x.translate((Math.random() - 0.5) * 14 * d.sars, (Math.random() - 0.5) * 10 * d.sars); d.sars = Math.max(0, d.sars - dt * 2); }
      arkaCiz(x, sahne.arka, azHareket ? 0 : t);
      sahneNesneCiz(x, sahne.id, adimRef.current, azHareket ? 0 : t, EN, ZEMIN);
      for (const o of d.oy) {
        o.x += (o.hedefX - o.x) * Math.min(1, dt * 4);
        o.gorunur += (o.hedefGorunur - o.gorunur) * Math.min(1, dt * 5);
        o.zipla = Math.max(0, o.zipla - dt * 1.6); o.titre = Math.max(0, o.titre - dt * 1.5);
        if (o.gorunur < 0.02) continue;
        const konusuyor = o.kim === d.konusan && !d.yaziBitti;
        const hop = Math.sin(o.zipla * Math.PI) * 70 + (konusuyor ? Math.abs(Math.sin(t * 7)) * 6 : 0);
        const nefes = Math.sin(t * 2 + o.x * 10) * 2;
        const cx = o.x * EN + (o.titre > 0 ? Math.sin(t * 60) * 6 * o.titre : 0);
        const cy = ZEMIN - hop - (o.kim === 'isilti' ? 30 : 0) + nefes;
        x.save(); x.globalAlpha = Math.min(1, o.gorunur);
        if (o.kim === d.konusan) hale(x, cx, cy - KAR_BOY * 0.5, KAR_BOY * 0.9, '#ffffff', 0.12);
        else x.globalAlpha *= 0.85;
        yerlestir(x, (cc, oo) => CIZ[o.kim](cc, { ...oo, konus: konusuyor ? Math.abs(Math.sin(t * 16)) : 0, ifade: o.ifade }), cx, cy, o.kim === 'vak' ? KAR_BOY * 0.75 : PATRON_KARAKTER.includes(o.kim as PatronKarakter) ? KAR_BOY * 1.6 : KAR_BOY, { t, renk: renkCoz, yon: o.yon });
        x.restore();
      }
      x.restore();
    };
    raf = requestAnimationFrame(tur);
    return () => cancelAnimationFrame(raf);
  }, [sahne.arka, sahne.id]);

  const konusan = durum.current.oy.find((o) => o.kim === a.kim);
  const balonX = Math.max(18, Math.min(82, (konusan?.hedefX ?? 0.5) * 100));

  return (
    <div className="ass-sahne" role="dialog" aria-label={`Ara sahne: ${sahne.baslik}`} onClick={ileri}>
      <div className="ass-kutu">
        <div className="ass-baslik">{sahne.baslik}<span>{adim + 1}/{sahne.adimlar.length}</span></div>
        <div className="ass-sahne-alan">
          <canvas ref={tuval} width={EN} height={BOY} className="ass-tuval" aria-hidden="true" />
          <span className={`ass-isaret is-${a.kim}`} style={{ left: `${balonX}%` }} key={`i${adim}`} aria-hidden="true" />
        </div>
        <div className={`ass-balon is-${a.kim}`} key={adim}>
          <strong>{KARAKTER_AD[a.kim]}</strong>
          <p aria-hidden="true">{a.metin.slice(0, harf)}<span className="ass-imlec" aria-hidden="true">{harf < a.metin.length ? '▌' : ''}</span></p>
          <span className="ass-gizli" aria-live="polite">{a.metin}</span>
        </div>
        {a.rehber && harf >= a.metin.length && (
          <div className="ass-rehber"><Lightbulb size={18} aria-hidden="true" /> {a.rehber}</div>
        )}
        <div className="ass-alt">
          <span className="ass-ipucu">Devam: tıkla ya da Boşluk</span>
          <button type="button" className="ass-gec" onClick={(e) => { e.stopPropagation(); onKapat(); }}><FastForward size={16} /> Geç</button>
          <button type="button" className="as-dugme is-birincil" onClick={(e) => { e.stopPropagation(); ileri(); }}>
            {harf < a.metin.length ? 'Hızlı' : adim + 1 >= sahne.adimlar.length ? 'Yola çıkalım' : 'İleri'}
          </button>
        </div>
      </div>
    </div>
  );
}
