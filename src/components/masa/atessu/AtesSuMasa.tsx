/**
 * Ateş ve Su masası: canvas'ta 60 adım/sn fizik (motor/atesSuFizik.ts), dokunmatik tuşlar ve klavye.
 * Eşitleme motor/atesSu.ts başındaki açıklamada: kendi karakterin sende, dünya "ev" oyuncusunda, bölüm/ölüm hamleyle sunucuda.
 * Çizimler bu dosyada kodla çizilir (özgün; hazır görsel yok). Renkler yalnız --a-* jetonları (canvas'a okunur).
 */
import { canliCiz, duraganCiz, temaBul } from './atesSuCevre';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUp, Maximize2, Minimize2, RotateCcw } from 'lucide-react';
import type { AtesSuGorunum, OdaGorunum } from '../../../services/masa/tipler';
import { masa } from '../../../services/masa/istemci';
import { BOLUMLER } from '../../../services/masa/motor/atesSuBolumler';
import {
  ADIM, adim, hazirla, ikisiKapida, KAR_G, KAR_Y, KUTU, SAG, SIVI_DERIN, SOL, YUKARI, etkinler, tablalar, yeniDunya,
  type Dunya, type Hazir, type Kim,
} from '../../../services/masa/motor/atesSuFizik';
import { sesCal, titret } from '../ortak';
import '../../../styles/masa/atessu.css';

const AD: Record<Kim, string> = { ates: 'Kor', su: 'Damla' };
const NEDEN = { lav: 'lavda buharlaştı', su: 'suda söndü', zehir: 'zehre düştü', diken: 'dikenli eziciye çarptı' } as const;
const ADI = (kim: Kim, neden: keyof typeof NEDEN) => `${AD[kim]} ${NEDEN[neden]}.`;

type Paket = { n: number; b: number; k?: number[]; g: number; e: number; kp: number; w?: { k: number[][]; p: number[][]; l: number[]; a?: number[]; z?: number[]; t: number } };

export default function AtesSuMasa({ oda }: { oda: OdaGorunum }) {
  const g = oda.oyun?.tur === 'atessu' ? (oda.oyun as AtesSuGorunum) : null;
  if (!g) return null;
  return <Sahne oda={oda} g={g} />;
}

/** Klavye: aynı cihazda Kor WASD, Damla oklar; iki cihazda ikisi de kendi karakterin */
function tusBit(k: string): { kim: Kim | null; bit: number } {
  const t: Record<string, [Kim, number]> = {
    a: ['ates', SOL], d: ['ates', SAG], w: ['ates', YUKARI], ' ': ['ates', YUKARI],
    ArrowLeft: ['su', SOL], ArrowRight: ['su', SAG], ArrowUp: ['su', YUKARI],
  };
  const x = t[k.length === 1 ? k.toLowerCase() : k];
  return x ? { kim: x[0], bit: x[1] } : { kim: null, bit: 0 };
}

function Sahne({ oda, g }: { oda: OdaGorunum; g: AtesSuGorunum }) {
  const ben = oda.ben;
  const benimler: Kim[] = useMemo(() => (g.yerel && g.kim ? ['ates', 'su'] : g.kim ? [g.kim] : []), [g.yerel, g.kim]);
  const evMi = g.yerel || g.ev === ben;
  const oynuyor = oda.asama === 'oyun' && !oda.durdu && !g.bitti;
  const bolum = BOLUMLER[g.bolum];
  const tuval = useRef<HTMLCanvasElement>(null);
  const kutu = useRef<HTMLDivElement>(null);
  const [elmasSay, setElmasSay] = useState(0);
  const [olum, setOlum] = useState<string | null>(null);
  const kok = useRef<HTMLDivElement>(null);
  const [tam, setTam] = useState(false);
  const gercekTam = useRef(false);
  useEffect(() => {
    const f = () => { if (!document.fullscreenElement && gercekTam.current) { gercekTam.current = false; setTam(false); } };
    document.addEventListener('fullscreenchange', f);
    return () => document.removeEventListener('fullscreenchange', f);
  }, []);
  /** Tam ekran: oyun her zaman ekranı kaplar (CSS); tarayıcı izin verirse gerçek tam ekrana ve yataya da geçer */
  const tamEkran = () => {
    if (tam) {
      setTam(false);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
      return;
    }
    setTam(true);
    const el = kok.current;
    if (el?.requestFullscreen) {
      el.requestFullscreen().then(() => {
        gercekTam.current = true;
        return (screen.orientation as unknown as { lock?: (o: string) => Promise<void> })?.lock?.('landscape');
      }).catch(() => undefined);
    }
  };
  const [dokunmatik] = useState(() => typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0));

  // Değişmeyen çağrılar için güncel değerler
  const canli = useRef({ g, benimler, evMi, oynuyor });
  canli.current = { g, benimler, evMi, oynuyor };

  const st = useRef<{ h: Hazir; d: Dunya; anahtar: string; klavye: Record<Kim, number>; dokun: Record<Kim, number>; uzak: Paket | null; uzakZaman: number; oldum: boolean; gectim: boolean; elmasUzak: number }>(null!);
  const anahtar = `${g.bolum}:${g.deneme}`;
  if (!st.current || st.current.anahtar !== anahtar) {
    const h = hazirla(bolum);
    st.current = { h, d: yeniDunya(h), anahtar, klavye: st.current?.klavye || { ates: 0, su: 0 }, dokun: { ates: 0, su: 0 }, uzak: null, uzakZaman: 0, oldum: false, gectim: false, elmasUzak: 0 };
  }

  useEffect(() => {
    setOlum(g.sonOlum && g.deneme > 0 ? ADI(g.sonOlum.kim, g.sonOlum.neden) : null);
    setElmasSay(0);
    const z = setTimeout(() => setOlum(null), 2200);
    return () => clearTimeout(z);
  }, [anahtar, g.sonOlum, g.deneme]);

  // Yalnız ?masatest sınama kipinde: başsız tarayıcı sınaması dünyayı okuyabilsin
  useEffect(() => { if ((window as unknown as { __masaTest?: unknown }).__masaTest) (window as unknown as { __atesSu?: unknown }).__atesSu = () => st.current; }, []);

  // Klavye
  useEffect(() => {
    const yaz = (e: KeyboardEvent, bas: boolean) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      const { kim, bit } = tusBit(e.key);
      if (!kim) return;
      const { benimler: bm, g: gg } = canli.current;
      const hedef: Kim | null = gg.yerel ? kim : bm[0] || null;
      if (!hedef) return;
      e.preventDefault();
      const s = st.current;
      // iki cihazda: hem WASD hem oklar senin karakterine; bitler kim bazında ayrı tutulur ki biri bırakınca öbürü kalsın
      const kanal = hedef;
      const ek = gg.yerel ? 0 : kim === 'su' ? 8 : 0; // oklar 8 kaydırılmış bitlerde
      s.klavye[kanal] = bas ? s.klavye[kanal] | (bit << ek) : s.klavye[kanal] & ~(bit << ek);
    };
    const asagi = (e: KeyboardEvent) => yaz(e, true), yukari = (e: KeyboardEvent) => yaz(e, false);
    const kayip = () => { st.current.klavye = { ates: 0, su: 0 }; };
    window.addEventListener('keydown', asagi); window.addEventListener('keyup', yukari); window.addEventListener('blur', kayip);
    return () => { window.removeEventListener('keydown', asagi); window.removeEventListener('keyup', yukari); window.removeEventListener('blur', kayip); };
  }, []);

  // Uzak paketler
  useEffect(() => masa.akisDinle((m) => {
    if (m.t !== 'akis') return;
    const p = m.v as Paket, s = st.current, { g: gg, evMi: ev, benimler: bm } = canli.current;
    if (!p || p.n !== gg.deneme || p.b !== gg.bolum) return;
    const kim: Kim | null = m.o === gg.oyuncular[0] ? 'ates' : m.o === gg.oyuncular[1] ? 'su' : null;
    if (!kim || bm.includes(kim)) return;
    s.uzak = p; s.uzakZaman = performance.now();
    const k = s.d[kim];
    if (p.k?.length === 4) {
      const [x, y, vx, vy] = p.k;
      const uzak = Math.hypot(x - k.x, y - k.y) > 1.2;
      k.x = uzak ? x : k.x + (x - k.x) * 0.6; k.y = uzak ? y : k.y + (y - k.y) * 0.6; k.vx = vx; k.vy = vy;
    }
    k.kapida = !!p.kp;
    s.h.elmaslar.forEach((e, i) => { if (e.renk === kim && p.e & (1 << i)) s.d.elmas[i] = true; });
    if (!ev && p.w && m.o === gg.ev) {
      p.w.k.forEach((b, i) => { const t = s.d.kutular[i]; if (t && b.length === 3) { t.x = b[0]; t.y = b[1]; t.vy = b[2]; } });
      p.w.p.forEach((b, i) => { const t = s.d.platformlar[i]; if (t && b.length >= 2) { t.x = b[0]; t.y = b[1]; } });
      p.w.l.forEach((v, i) => { if (i < s.d.kollar.length) s.d.kollar[i] = !!v; });
      p.w.a?.forEach((v, i) => { if (v && i < s.d.anahtar.length) s.d.anahtar[i] = true; });
      p.w.z?.forEach((v, i) => { if (i < s.d.terazi.length) s.d.terazi[i] = Math.max(-1, Math.min(1, v)); });
      if (Math.abs(p.w.t - s.d.t) > 20) s.d.t = p.w.t;
    }
  }), []);

  // Döngü: sabit adım + çizim + yayın
  useEffect(() => {
    let raf = 0, son = performance.now(), birikim = 0, sonYayin = 0, sonElmas = -1, sonCiz = performance.now();
    const anim = { a: yeniAnim(), anahtar: '' };
    const renk = renkOku();
    const gozlem = new MutationObserver(() => Object.assign(renk, renkOku()));
    gozlem.observe(document.documentElement, { attributes: true, attributeFilter: ['data-arayuz'] });
    const tur = (simdi: number) => {
      raf = requestAnimationFrame(tur);
      const s = st.current, { g: gg, benimler: bm, evMi: ev, oynuyor: oy } = canli.current;
      birikim = Math.min(0.25, birikim + (simdi - son) / 1000); son = simdi;
      const girdi = (kim: Kim) => {
        const kl = s.klavye[kim];
        return (kl | (kl >> 8) | s.dokun[kim]) & 7;
      };
      while (birikim >= ADIM) {
        birikim -= ADIM;
        if (!oy) continue;
        const uzakG = s.uzak && simdi - s.uzakZaman < 600 ? s.uzak.g : 0;
        const giris = { ates: bm.includes('ates') ? girdi('ates') : uzakG, su: bm.includes('su') ? girdi('su') : uzakG };
        if (!bm.length) { giris.ates = 0; giris.su = 0; }
        const onceOlum = s.d.olum;
        adim(s.h, s.d, giris, bm);
        if (s.d.olum && !onceOlum && !s.oldum) {
          s.oldum = true;
          sesCal('kaybet'); titret([30, 40, 30]);
          setOlum(ADI(s.d.olum.kim, s.d.olum.neden));
          masa.hamle({ t: 'oldu', bolum: gg.bolum, deneme: gg.deneme, kim: s.d.olum.kim, neden: s.d.olum.neden });
        }
      }
      const n = s.d.elmas.filter(Boolean).length;
      if (n !== sonElmas) { if (sonElmas >= 0 && n > sonElmas) sesCal('isle'); sonElmas = n; setElmasSay(n); }
      // Bölüm sonu: ev oyuncusu bildirir (iki cihazda uzak karakterin kapıda olduğunu kendi paketi söyler)
      if (oy && ev && !s.gectim && !s.d.olum) {
        const uzakKapida = gg.yerel || (s.uzak?.kp === 1 && simdi - s.uzakZaman < 1000);
        const kapi = gg.yerel ? ikisiKapida(s.d) : bm.every((k) => s.d[k].kapida) && uzakKapida;
        if (kapi) { s.gectim = true; sesCal('kazan'); titret(40); masa.hamle({ t: 'gec', bolum: gg.bolum, elmas: n, sure: Math.round(s.d.t / 6) / 10 }); }
      }
      // Yayın ~20/sn (aynı cihazda gerek yok)
      if (oy && !gg.yerel && bm.length && simdi - sonYayin > 50) {
        sonYayin = simdi;
        const kim = bm[0], k = s.d[kim];
        let e = 0;
        s.h.elmaslar.forEach((x, i) => { if (x.renk === kim && s.d.elmas[i]) e |= 1 << i; });
        const p: Paket = { n: gg.deneme, b: gg.bolum, k: [k.x, k.y, k.vx, k.vy].map((v) => Math.round(v * 1000) / 1000), g: girdi(kim), e, kp: k.kapida ? 1 : 0 };
        if (ev) p.w = {
          k: s.d.kutular.map((b) => [b.x, b.y, b.vy].map((v) => Math.round(v * 1000) / 1000)),
          p: s.d.platformlar.map((b) => [Math.round(b.x * 1000) / 1000, Math.round(b.y * 1000) / 1000]),
          l: s.d.kollar.map((v) => (v ? 1 : 0)), a: s.d.anahtar.map((v) => (v ? 1 : 0)), z: s.d.terazi.map((v) => Math.round(v * 1000) / 1000), t: s.d.t,
        };
        masa.akis(p);
      }
      const dtG = Math.min(0.05, (simdi - sonCiz) / 1000); sonCiz = simdi;
      if (anim.anahtar !== s.anahtar) { anim.a = yeniAnim(); anim.anahtar = s.anahtar; }
      animYurut(anim.a, s.d, dtG);
      ciz(tuval.current, s.h, s.d, renk, simdi / 1000, anim.a);
    };
    raf = requestAnimationFrame(tur);
    return () => { cancelAnimationFrame(raf); gozlem.disconnect(); };
  }, []);

  const dokun = (kim: Kim, bit: number, bas: boolean) => {
    const s = st.current;
    s.dokun[kim] = bas ? s.dokun[kim] | bit : s.dokun[kim] & ~bit;
    if (bas) titret(8);
  };
  const Tus = ({ kim, bit, etiket, ikon }: { kim: Kim; bit: number; etiket: string; ikon: React.ReactNode }) => (
    <button type="button" className={`as-tus is-${kim}`} aria-label={etiket}
      onPointerDown={(e) => { e.preventDefault(); dokun(kim, bit, true); try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* yakalama yoksa bırakınca yine çözülür */ } }}
      onPointerUp={() => dokun(kim, bit, false)} onPointerCancel={() => dokun(kim, bit, false)} onLostPointerCapture={() => dokun(kim, bit, false)}
      onContextMenu={(e) => e.preventDefault()}>{ikon}</button>
  );
  const Kume = ({ kim, tek }: { kim: Kim; tek?: boolean }) => (
    <div className={`as-kume${tek ? ' is-tek' : ''}`} role="group" aria-label={`${AD[kim]} tuşları`}>
      <div className="as-yon">
        <Tus kim={kim} bit={SOL} etiket={`${AD[kim]} sola`} ikon={<ArrowLeft size={26} />} />
        <Tus kim={kim} bit={SAG} etiket={`${AD[kim]} sağa`} ikon={<ArrowRight size={26} />} />
      </div>
      <Tus kim={kim} bit={YUKARI} etiket={`${AD[kim]} zıpla`} ikon={<ArrowUp size={26} />} />
    </div>
  );

  const ad = (id: string) => (id === ben ? 'Sen' : oda.oyuncular.find((o) => o.id === id)?.ad || 'Oyuncu');
  const toplam = st.current.h.elmaslar.length;
  const kurucu = oda.kurucu === ben || g.yerel;

  return (
    <div className={`as-kok${tam ? ' is-tam' : ''}`} data-kat="birlikte" ref={kok}>
      <header className="as-ust">
        <div className="as-kim">
          <span className="as-rozet is-ates"><KorSimge /> {AD.ates}: {ad(g.oyuncular[0])}{g.yerel && g.kim === 'su' ? ' (yanındaki)' : ''}</span>
          <span className="as-rozet is-su"><DamlaSimge /> {AD.su}: {g.yerel && g.kim === 'ates' ? 'yanındaki kişi' : ad(g.oyuncular[1])}</span>
        </div>
        <div className="as-bolum">
          <b>Bölüm {g.bolum + 1}/{BOLUMLER.length} · {bolum.ad}</b>
          <span>Elmas {elmasSay}/{toplam} · Deneme {g.olum}</span>
        </div>
        <button type="button" className="as-dugme is-kucuk" onClick={tamEkran} aria-pressed={tam} aria-label={tam ? 'Tam ekrandan çık' : 'Tam ekran'}>
          {tam ? <Minimize2 size={18} /> : <Maximize2 size={18} />}<span>{tam ? 'Küçült' : 'Tam ekran'}</span>
        </button>
      </header>
      <div className="as-sahne" ref={kutu}>
        <canvas ref={tuval} className="as-tuval" role="img" aria-label={`${bolum.ad}: ${bolum.ipucu}`} />
        {olum && <p className="as-duyuru is-hata" role="status">{olum} Bölüm baştan.</p>}
        {g.bitti && <p className="as-duyuru is-ok" role="status">{BOLUMLER.length} bölümün hepsi bitti. Birlikte kazandınız!</p>}
      </div>
      <p className="as-ipucu">{bolum.ipucu}</p>
      {dokunmatik && benimler.length > 0 && oynuyor && (
        <div className={`as-tuslar${benimler.length > 1 ? ' is-iki' : ''}`}>
          {benimler.length > 1 ? (<><Kume kim="ates" /><Kume kim="su" /></>) : <Kume kim={benimler[0]} tek />}
        </div>
      )}
      {benimler.length > 0 && (!dokunmatik || g.yerel) && (
        <p className="as-klavye">{g.yerel ? 'Aynı ekran — Kor: W A D · Damla: ← ↑ → (tablette iki yandaki tuşlar)' : 'Yürü: ← → ya da A D · Zıpla: ↑, W ya da boşluk'}</p>
      )}
      {benimler.length > 0 && oynuyor && (
        <div className="as-eylem">
          <button type="button" className="as-dugme" onClick={() => masa.hamle({ t: 'bastan' })}><RotateCcw size={16} /> Bölümü baştan</button>
          {kurucu && g.acik > 0 && (
            <label className="as-sec">Bölüm
              <select value={g.bolum} onChange={(e) => masa.hamle({ t: 'sec', bolum: Number(e.target.value) })}>
                {BOLUMLER.slice(0, g.acik + 1).map((b, i) => <option key={i} value={i}>{i + 1}. {b.ad}</option>)}
              </select>
            </label>
          )}
        </div>
      )}
    </div>
  );
}

function KorSimge() {
  return <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M10 19c-5 0-7-4-4.5-8 .8 1.6 2 1.6 2.4.3.6-3 2.5-5.6 4.3-6.8-.6 3.6 3.8 5 2.6 10-.6 2.8-2.4 4.5-4.8 4.5z" fill="var(--a-kor)" /></svg>;
}
function DamlaSimge() {
  return <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M10 19c-4 0-6-3-5-6.5C6 9 10 4 10 1c0 3 4 8 5 11.5 1 3.5-1 6.5-5 6.5z" fill="var(--a-damla)" /></svg>;
}

/* ------------------------------------------------------------ çizim ------------------------------------------------------------ */

const TABLA_PAY = 0.15;
const JETONLAR = ['--a-kor', '--a-damla', '--a-lav', '--a-su', '--a-zehir', '--a-magara', '--a-magara-2', '--a-kaya', '--a-kaya-2', '--a-mekanizma', '--a-kar', '--a-isik',
  '--a-ahsap', '--a-ahsap-2', '--a-metal', '--a-metal-2', '--a-hata', '--a-bag-1', '--a-bag-2', '--a-bag-3', '--a-bag-4', '--a-bag-5', '--a-yanak', '--a-gok', '--a-gok-2', '--a-uzak', '--a-yaprak', '--a-yaprak-2', '--a-yosun', '--a-cicek', '--a-mantar', '--a-kurukok', '--a-bocek'] as const;
type Renk = Record<(typeof JETONLAR)[number], string>;
function renkOku(): Renk {
  const cs = getComputedStyle(document.documentElement);
  return Object.fromEntries(JETONLAR.map((j) => [j, cs.getPropertyValue(j).trim() || '#888'])) as Renk;
}

type Parca = { x: number; y: number; vx: number; vy: number; om: number; omMax: number; r: number; renk: keyof Renk };
type GorselK = { y: number; sx: number; sy: number; hava: boolean; ilk: boolean };
type Anim = { ates: GorselK; su: GorselK; parca: Parca[] };
const yeniAnim = (): Anim => ({ ates: { y: 0, sx: 1, sy: 1, hava: false, ilk: true }, su: { y: 0, sx: 1, sy: 1, hava: false, ilk: true }, parca: [] });

/** Görsel durum: basamakta konum yumuşar, inişte basılma + toz, zıplamada uzama; Kor kıvılcım, Damla damlacık saçar */
function animYurut(a: Anim, d: Dunya, dt: number) {
  for (const kim of ['ates', 'su'] as Kim[]) {
    const k = d[kim], g = a[kim];
    if (g.ilk || Math.abs(k.y - g.y) > 1.2) { g.y = k.y; g.ilk = false; } else g.y += (k.y - g.y) * Math.min(1, dt * 22);
    const yerde = k.yerde > 0 && k.vy === 0;
    if (g.hava && yerde) {
      g.sx = 1.22; g.sy = 0.78;
      for (let i = 0; i < 7; i++) a.parca.push({ x: k.x + KAR_G / 2 + (Math.random() - 0.5) * 0.6, y: k.y + KAR_Y - 0.05, vx: (Math.random() - 0.5) * 2.4, vy: -Math.random() * 1.2, om: 0.45, omMax: 0.45, r: 0.06, renk: '--a-kaya-2' });
    }
    if (!g.hava && !yerde && k.vy < -4) { g.sx = 0.82; g.sy = 1.2; }
    g.hava = !yerde;
    g.sx += (1 - g.sx) * Math.min(1, dt * 10); g.sy += (1 - g.sy) * Math.min(1, dt * 10);
    if (k.olu) continue;
    const yuruyor = Math.abs(k.vx) > 0.1;
    if (kim === 'ates' && Math.random() < (yuruyor ? 0.5 : 0.2)) a.parca.push({ x: k.x + KAR_G / 2 + (Math.random() - 0.5) * 0.3, y: k.y + 0.1, vx: (Math.random() - 0.5) * 0.6 - k.vx * 0.05, vy: -1 - Math.random(), om: 0.6, omMax: 0.6, r: 0.045, renk: Math.random() < 0.5 ? '--a-isik' : '--a-lav' });
    if (kim === 'su' && yuruyor && yerde && Math.random() < 0.35) a.parca.push({ x: k.x + KAR_G / 2 - k.yon * 0.3, y: k.y + KAR_Y - 0.15, vx: -k.yon * (0.5 + Math.random()), vy: -1.5 - Math.random(), om: 0.5, omMax: 0.5, r: 0.045, renk: '--a-su' });
  }
  for (const p of a.parca) { p.om -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.renk === '--a-isik' || p.renk === '--a-lav' ? -0.5 : 6) * dt; }
  a.parca = a.parca.filter((p) => p.om > 0).slice(-120);
}

function ciz(c: HTMLCanvasElement | null, h: Hazir, d: Dunya, r: Renk, zaman: number, anim?: Anim) {
  if (!c) return;
  const gen = c.clientWidth || 1, dpr = Math.min(2, window.devicePixelRatio || 1);
  const yuk = (gen * h.y) / h.g;
  if (c.width !== Math.round(gen * dpr) || c.height !== Math.round(yuk * dpr)) { c.width = Math.round(gen * dpr); c.height = Math.round(yuk * dpr); }
  const x = c.getContext('2d');
  if (!x) return;
  const K = (gen * dpr) / h.g;
  x.setTransform(K, 0, 0, K, 0, 0);
  x.lineJoin = 'round';
  // Çevre: saklanan durağan katman (gök, silüetler, dokulu kayalar, süsler) + canlı katman
  const tema = temaBul(h, BOLUMLER.indexOf(h.bolum));
  duraganCiz(x, h, r, tema, c.width, c.height, K);
  canliCiz(x, h, r, tema, zaman);
  const etkin = etkinler(h, d);

  // Kapılar: iki kare boyunda kemer; sahibi önündeyken ışır
  for (const kim of ['ates', 'su'] as Kim[]) {
    const p = h.kapilar[kim], ac = d[kim].kapida, rk = kim === 'ates' ? r['--a-kor'] : r['--a-damla'];
    const ust = p.y - 0.75, sol = p.x - 0.05, sag = p.x + 1.05;
    if (ac) { x.fillStyle = rk; x.globalAlpha = 0.25 + 0.1 * Math.sin(zaman * 6); x.fillRect(sol - 0.15, ust - 0.2, 1.4, 2); x.globalAlpha = 1; }
    x.fillStyle = r['--a-kaya-2'];
    x.beginPath(); x.moveTo(sol - 0.12, p.y + 1); x.lineTo(sol - 0.12, ust + 0.55); x.arc(p.x + 0.5, ust + 0.55, 0.67, Math.PI, 0); x.lineTo(sag + 0.12, p.y + 1); x.closePath(); x.fill();
    x.fillStyle = r['--a-magara'];
    x.beginPath(); x.moveTo(sol, p.y + 1); x.lineTo(sol, ust + 0.55); x.arc(p.x + 0.5, ust + 0.55, 0.55, Math.PI, 0); x.lineTo(sag, p.y + 1); x.closePath(); x.fill();
    x.save(); x.shadowColor = rk; x.shadowBlur = ac ? 18 : 8; x.strokeStyle = rk; x.lineWidth = 0.16; x.stroke(); x.restore();
    x.fillStyle = rk; x.globalAlpha = 0.18; x.fill(); x.globalAlpha = 1;
    for (const [px, py] of [[sol + 0.05, ust + 0.55], [sag - 0.05, ust + 0.55], [p.x + 0.5, ust - 0.08]]) { x.fillStyle = r['--a-isik']; x.beginPath(); x.arc(px, py, 0.06, 0, 7); x.fill(); }
    x.globalAlpha = ac ? 1 : 0.7;
    if (kim === 'ates') korYol(x, p.x + 0.5, ust + 0.6, 0.3); else damlaYol(x, p.x + 0.5, ust + 0.62, 0.28);
    x.fillStyle = rk; x.fill(); x.globalAlpha = 1;
  }

  // Bağlantı rengi: düğme/kol/anahtar ile açtığı geçit ya da asansör aynı renkte
  const hedefler = [...new Set([...h.bolum.dugmeler, ...h.bolum.kollar, ...(h.bolum.anahtarlar || [])].map((q) => q.hedef))];
  const BAG = ['--a-bag-1', '--a-bag-2', '--a-bag-3', '--a-bag-4', '--a-bag-5'] as const;
  const bagRenk = (id?: string) => (id && hedefler.includes(id) ? r[BAG[hedefler.indexOf(id) % BAG.length]] : r['--a-mekanizma']);

  // Düğmeler: metal taban + renkli basma başlığı; basılıyken iner ve ışık yayar
  for (const b of h.bolum.dugmeler) {
    const bas = etkin.has(b.hedef), rk = bagRenk(b.hedef);
    x.save(); x.shadowColor = rk; x.shadowBlur = bas ? 14 : 6;
    if (bas) { x.fillStyle = rk; x.globalAlpha = 0.35; x.beginPath(); x.ellipse(b.x + 0.5, b.y + 0.85, 0.7, 0.32, 0, 0, 7); x.fill(); x.globalAlpha = 1; }
    x.fillStyle = r['--a-metal-2']; yd(x, b.x + 0.05, b.y + 0.86, 0.9, 0.14, 0.05); x.fill();
    x.fillStyle = r['--a-metal']; yd(x, b.x + 0.1, b.y + 0.84, 0.8, 0.06, 0.03); x.fill();
    const by = b.y + (bas ? 0.78 : 0.62), bh = bas ? 0.08 : 0.24;
    x.fillStyle = rk; yd(x, b.x + 0.2, by, 0.6, bh, 0.08); x.fill();
    x.restore();
    x.fillStyle = r['--a-kar']; x.globalAlpha = 0.5; yd(x, b.x + 0.26, by + 0.03, 0.3, 0.05, 0.02); x.fill(); x.globalAlpha = 1;
  }
  // Kollar: taban kutusu, metal sap, renkli topuz; sağa yatıkken (etkin) ışık yanar
  h.bolum.kollar.forEach((k, i) => {
    const on = d.kollar[i], rk = bagRenk(k.hedef);
    x.save(); x.translate(k.x + 0.5, k.y + 0.84); x.rotate(on ? 0.65 : -0.65);
    x.fillStyle = r['--a-metal-2']; yd(x, -0.05, -0.62, 0.1, 0.62, 0.04); x.fill();
    x.fillStyle = rk; x.beginPath(); x.arc(0, -0.66, 0.13, 0, 7); x.fill();
    x.fillStyle = r['--a-kar']; x.globalAlpha = 0.5; x.beginPath(); x.arc(-0.04, -0.7, 0.04, 0, 7); x.fill(); x.globalAlpha = 1;
    x.restore();
    x.fillStyle = r['--a-metal-2']; yd(x, k.x + 0.18, k.y + 0.74, 0.64, 0.26, 0.08); x.fill();
    x.fillStyle = r['--a-metal']; yd(x, k.x + 0.24, k.y + 0.78, 0.52, 0.06, 0.03); x.fill();
    x.fillStyle = on ? rk : r['--a-magara']; x.beginPath(); x.arc(k.x + 0.5, k.y + 0.9, 0.05, 0, 7); x.fill();
  });
  // Geçitler: metal çerçeve içinde parmaklık; açılınca parmaklıklar yukarı çekilir. Kilitliyse asma kilit.
  for (const gc of h.bolum.gecitler) {
    const kapali = !etkin.has(gc.id) !== !!gc.ters, rk = bagRenk(gc.id);
    const kilit = (h.bolum.anahtarlar || []).some((q) => q.hedef === gc.id);
    x.fillStyle = r['--a-metal-2']; x.fillRect(gc.x + 0.05, gc.y, 0.1, gc.h); x.fillRect(gc.x + gc.w - 0.15, gc.y, 0.1, gc.h);
    const ust = kapali ? gc.h : 0.25;
    x.fillStyle = r['--a-metal'];
    for (let t = gc.x + 0.28; t < gc.x + gc.w - 0.2; t += 0.22) x.fillRect(t, gc.y, 0.07, ust);
    x.fillStyle = r['--a-metal-2']; x.fillRect(gc.x + 0.12, gc.y, gc.w - 0.24, 0.12);
    if (kapali) { x.fillRect(gc.x + 0.12, gc.y + gc.h / 2 - 0.05, gc.w - 0.24, 0.1); x.fillRect(gc.x + 0.12, gc.y + gc.h - 0.1, gc.w - 0.24, 0.1); }
    // renk ışığı: kapalı sönük, açık parlak
    x.save(); x.shadowColor = rk; x.shadowBlur = kapali ? 4 : 12;
    x.fillStyle = rk; yd(x, gc.x + 0.08, gc.y, gc.w - 0.16, 0.16, 0.05); x.fill();
    if (kapali) for (let t = gc.y + 0.55; t < gc.y + gc.h - 0.2; t += 0.9) { yd(x, gc.x + 0.12, t, gc.w - 0.24, 0.07, 0.03); x.fill(); }
    x.restore();
    if (kilit && kapali) {
      const cx = gc.x + gc.w / 2, cy = gc.y + gc.h / 2 + 0.1;
      x.strokeStyle = r['--a-metal']; x.lineWidth = 0.08; x.beginPath(); x.arc(cx, cy - 0.18, 0.16, Math.PI, 0); x.stroke();
      x.fillStyle = rk; yd(x, cx - 0.26, cy - 0.18, 0.52, 0.44, 0.08); x.fill();
      x.fillStyle = r['--a-magara']; x.beginPath(); x.arc(cx, cy - 0.02, 0.06, 0, 7); x.fill(); x.fillRect(cx - 0.025, cy, 0.05, 0.13);
    }
  }
  // Platformlar
  h.bolum.platformlar.forEach((p, i) => {
    const q = d.platformlar[i];
    if (p.diken) {
      // asılı ezici: zincir, perçinli metal gövde, alt yüzde dişler
      x.strokeStyle = r['--a-metal-2']; x.lineWidth = 0.08;
      for (let t = 0.9; t < q.y; t += 0.22) { x.beginPath(); x.ellipse(q.x + p.w / 2, t + 0.1, 0.05, 0.1, 0, 0, 7); x.stroke(); }
      x.fillStyle = r['--a-metal-2']; yd(x, q.x, q.y, p.w, p.h, 0.08); x.fill();
      x.fillStyle = r['--a-metal']; yd(x, q.x + 0.06, q.y + 0.06, p.w - 0.12, p.h - 0.2, 0.05); x.fill();
      x.fillStyle = r['--a-metal-2']; for (const t of [0.18, p.w - 0.18]) { x.beginPath(); x.arc(q.x + t, q.y + 0.2, 0.05, 0, 7); x.fill(); }
      x.fillStyle = r['--a-hata'];
      for (let t = q.x; t < q.x + p.w - 0.01; t += p.w / 6) { x.beginPath(); x.moveTo(t, q.y + p.h); x.lineTo(t + p.w / 12, q.y + p.h + 0.3); x.lineTo(t + p.w / 6, q.y + p.h); x.closePath(); x.fill(); }
      return;
    }
    const titre = p.dus && q.sayac ? Math.sin(zaman * 60) * 0.04 : 0;
    if (p.dus) {
      if (q.vy === undefined) {
        // ip ve tavandaki halkalar
        x.strokeStyle = r['--a-ahsap-2']; x.lineWidth = 0.05; x.beginPath();
        for (const t of [0.18, p.w - 0.18]) { x.moveTo(q.x + t + titre, q.y); x.lineTo(q.x + t, q.y - 1.3); }
        x.stroke();
      }
      tahta(x, r, q.x + titre, q.y, p.w, Math.max(p.h, 0.32), true);
      return;
    }
    // asansör / sal: metal çerçeve, ahşap döşeme, renkli bağlantı şeridi
    x.fillStyle = r['--a-metal-2']; yd(x, q.x, q.y, p.w, p.h + 0.08, 0.06); x.fill();
    tahta(x, r, q.x + 0.04, q.y, p.w - 0.08, p.h - 0.02, false);
    x.fillStyle = p.oto ? r['--a-mekanizma'] : bagRenk(p.hedef);
    for (let t = q.x + 0.1; t < q.x + p.w - 0.15; t += 0.36) x.fillRect(t, q.y + p.h, 0.18, 0.08);
  });
  // Tahterevalli ve makara
  (h.bolum.teraziler || []).forEach((t, i) => {
    const [a, b] = tablalar(h, d, i);
    const ax = a.x + a.w / 2, bx = b.x + b.w / 2, mx = (ax + bx) / 2;
    if (t.tip === 'makara') {
      const cy = Math.max(1.6, Math.min(t.a.y, t.b.y) - t.genlik - 2.6), rr = Math.min(Math.abs(bx - ax) / 2, 0.9);
      // ipler ve kefe askıları
      x.strokeStyle = r['--a-ahsap-2']; x.lineWidth = 0.06; x.beginPath();
      for (const [cx, z] of [[ax, a], [bx, b]] as const) {
        x.moveTo(cx, cy); x.lineTo(cx, z.y - 0.5); x.moveTo(cx, z.y - 0.5); x.lineTo(z.x + 0.1, z.y); x.moveTo(cx, z.y - 0.5); x.lineTo(z.x + z.w - 0.1, z.y);
      }
      x.stroke();
      // tavana bağlı çark: dişli halka, kollar, göbek
      x.strokeStyle = r['--a-metal-2']; x.lineWidth = 0.1; x.beginPath(); x.moveTo(mx, 1); x.lineTo(mx, cy); x.stroke();
      x.save(); x.translate(mx, cy); x.rotate(d.terazi[i] * 3);
      x.fillStyle = r['--a-metal-2'];
      for (let k = 0; k < 12; k++) { x.save(); x.rotate((k * Math.PI) / 6); x.fillRect(-0.06, -rr - 0.1, 0.12, 0.16); x.restore(); }
      x.fillStyle = r['--a-metal']; x.beginPath(); x.arc(0, 0, rr, 0, 7); x.fill();
      x.fillStyle = r['--a-magara-2']; x.beginPath(); x.arc(0, 0, rr * 0.72, 0, 7); x.fill();
      x.strokeStyle = r['--a-metal']; x.lineWidth = 0.1;
      for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(k * 1.571) * rr * 0.75, Math.sin(k * 1.571) * rr * 0.75); x.stroke(); }
      x.fillStyle = r['--a-mekanizma']; x.beginPath(); x.arc(0, 0, 0.14, 0, 7); x.fill();
      x.restore();
      for (const z of [a, b]) { x.fillStyle = r['--a-metal-2']; yd(x, z.x, z.y, z.w, z.h + 0.06, 0.06); x.fill(); tahta(x, r, z.x + 0.04, z.y, z.w - 0.08, z.h - 0.02, false); }
    } else {
      // tahterevalli: üçgen dayanak, uzun ahşap kalas, uçlarda kefe
      const py = (t.a.y + t.b.y) / 2 + TABLA_PAY;
      x.fillStyle = r['--a-metal-2']; x.beginPath(); x.moveTo(mx, py - 0.1); x.lineTo(mx - 0.6, 12); x.lineTo(mx + 0.6, 12); x.closePath(); x.fill();
      x.fillStyle = r['--a-metal']; x.beginPath(); x.arc(mx, py, 0.16, 0, 7); x.fill();
      x.strokeStyle = r['--a-ahsap-2']; x.lineWidth = 0.26; x.lineCap = 'round'; x.beginPath(); x.moveTo(ax, a.y + 0.14); x.lineTo(bx, b.y + 0.14); x.stroke();
      x.strokeStyle = r['--a-ahsap']; x.lineWidth = 0.16; x.beginPath(); x.moveTo(ax, a.y + 0.12); x.lineTo(bx, b.y + 0.12); x.stroke(); x.lineCap = 'butt';
      x.fillStyle = r['--a-metal-2']; x.beginPath(); x.arc(mx, py, 0.07, 0, 7); x.fill();
      for (const z of [a, b]) tahta(x, r, z.x, z.y, z.w, z.h, false);
    }
  });
  // Kutular
  for (const b of d.kutular) {
    if (b.agir) {
      x.fillStyle = r['--a-kaya-2']; x.beginPath(); x.ellipse(b.x + KUTU / 2, b.y + KUTU / 2 + 0.03, KUTU / 2, KUTU / 2 - 0.03, 0, 0, 7); x.fill();
      x.fillStyle = r['--a-kaya']; x.beginPath(); x.arc(b.x + 0.3, b.y + 0.35, 0.1, 0, 7); x.arc(b.x + 0.6, b.y + 0.6, 0.13, 0, 7); x.fill();
      continue;
    }
    x.fillStyle = r['--a-kaya-2']; x.fillRect(b.x, b.y, KUTU, KUTU);
    x.strokeStyle = r['--a-kaya']; x.lineWidth = 0.08; x.strokeRect(b.x + 0.06, b.y + 0.06, KUTU - 0.12, KUTU - 0.12);
    x.beginPath(); x.moveTo(b.x + 0.1, b.y + 0.1); x.lineTo(b.x + KUTU - 0.1, b.y + KUTU - 0.1); x.stroke();
  }
  // Anahtarlar
  (h.bolum.anahtarlar || []).forEach((a, i) => {
    if (d.anahtar[i]) return;
    const cx = a.x + 0.5, cy = a.y + 0.5 + Math.sin(zaman * 2.5) * 0.06;
    const rk = bagRenk(a.hedef);
    x.fillStyle = rk; x.globalAlpha = 0.25 + 0.1 * Math.sin(zaman * 4); x.beginPath(); x.arc(cx, cy, 0.45, 0, 7); x.fill(); x.globalAlpha = 1;
    x.strokeStyle = r['--a-mekanizma']; x.fillStyle = r['--a-mekanizma']; x.lineWidth = 0.11;
    x.beginPath(); x.arc(cx - 0.17, cy, 0.15, 0, 7); x.stroke();
    x.fillStyle = rk; x.beginPath(); x.arc(cx - 0.17, cy, 0.07, 0, 7); x.fill();
    x.fillStyle = r['--a-mekanizma'];
    x.fillRect(cx - 0.03, cy - 0.045, 0.4, 0.09); x.fillRect(cx + 0.2, cy, 0.07, 0.15); x.fillRect(cx + 0.31, cy, 0.06, 0.11);
  });
  // Elmaslar
  h.elmaslar.forEach((e, i) => {
    if (d.elmas[i]) return;
    const sal = Math.sin(zaman * 3 + i) * 0.06, cx = e.x + 0.5, cy = e.y + 0.5 + sal;
    x.fillStyle = e.renk === 'ates' ? r['--a-kor'] : r['--a-damla'];
    x.beginPath(); x.moveTo(cx, cy - 0.3); x.lineTo(cx + 0.24, cy - 0.08); x.lineTo(cx, cy + 0.3); x.lineTo(cx - 0.24, cy - 0.08); x.closePath(); x.fill();
    x.fillStyle = r['--a-kar']; x.globalAlpha = 0.6; x.beginPath(); x.moveTo(cx - 0.12, cy - 0.12); x.lineTo(cx, cy - 0.24); x.lineTo(cx + 0.05, cy - 0.08); x.closePath(); x.fill(); x.globalAlpha = 1;
  });
  // Parçacıklar (toz, kıvılcım, damlacık) karakterlerin arkasında
  for (const p of anim?.parca || []) {
    x.globalAlpha = Math.max(0, p.om / p.omMax) * 0.9; x.fillStyle = r[p.renk];
    x.beginPath(); x.arc(p.x, p.y, p.r * (0.5 + 0.5 * p.om / p.omMax), 0, 7); x.fill();
  }
  x.globalAlpha = 1;
  // Karakterler: yumuşatılmış konum, esneme-basılma, eğilme, göz kırpma
  for (const kim of ['ates', 'su'] as Kim[]) {
    const k = d[kim], g = anim?.[kim];
    const ky = g ? g.y : k.y, sx = g ? g.sx : 1, sy = g ? g.sy : 1;
    const cx = k.x + KAR_G / 2, alt = ky + KAR_Y;
    const yuruyor = Math.abs(k.vx) > 0.1 && k.yerde > 0;
    const sek = yuruyor ? Math.abs(Math.sin(zaman * 16)) * 0.06 : Math.sin(zaman * 3 + (kim === 'su' ? 1 : 0)) * 0.015;
    const renk = kim === 'ates' ? r['--a-kor'] : r['--a-damla'];
    x.save();
    if (k.olu) x.globalAlpha = 0.35;
    // gölge
    x.fillStyle = r['--a-magara']; x.globalAlpha *= 0.35; x.beginPath(); x.ellipse(cx, k.y + KAR_Y - 0.02, 0.3 * sx, 0.06, 0, 0, 7); x.fill(); x.globalAlpha = k.olu ? 0.35 : 1;
    x.translate(cx, alt - sek); x.scale(sx, sy); x.rotate(yuruyor ? k.yon * 0.08 : 0);
    // ayaklar (koşarken sırayla)
    const adimF = yuruyor ? Math.sin(zaman * 16) * 0.09 : 0;
    x.fillStyle = kim === 'ates' ? r['--a-lav'] : r['--a-su'];
    for (const [o, f] of [[-0.13, adimF], [0.13, -adimF]]) { x.beginPath(); x.ellipse(o + f, -0.04, 0.1, 0.06, 0, 0, 7); x.fill(); }
    // gövde + hâle
    x.save(); x.shadowColor = renk; x.shadowBlur = kim === 'ates' ? 16 : 8;
    if (kim === 'ates') {
      korYol(x, 0, -0.44, 0.47, Math.sin(zaman * 9) * 0.05); x.fillStyle = r['--a-kor']; x.fill();
    } else { damlaYol(x, 0, -0.42, 0.43); x.fillStyle = r['--a-damla']; x.fill(); }
    x.restore();
    if (kim === 'ates') {
      korYol(x, 0, -0.32, 0.3, Math.sin(zaman * 11) * 0.06); x.fillStyle = r['--a-lav']; x.fill();
      korYol(x, 0.02, -0.24, 0.17, Math.sin(zaman * 13) * 0.05); x.fillStyle = r['--a-isik']; x.fill();
    } else {
      damlaYol(x, 0.04, -0.36, 0.3); x.fillStyle = r['--a-su']; x.fill();
      x.fillStyle = r['--a-kar']; x.globalAlpha *= 0.7;
      x.beginPath(); x.ellipse(-0.17, -0.55, 0.05, 0.12, -0.4, 0, 7); x.fill(); x.beginPath(); x.arc(-0.1, -0.74, 0.03, 0, 7); x.fill();
      x.globalAlpha = k.olu ? 0.35 : 1;
    }
    // yüz: kocaman gözler (parlak benekli), kırpma, yanaklar, gülümseme
    const kirp = (Math.floor(zaman * 10 + (kim === 'su' ? 17 : 0)) % 37) === 0;
    const gx = k.yon * 0.05, gy = -0.44;
    for (const o of [-0.12, 0.12]) {
      if (kirp) { x.strokeStyle = r['--a-magara']; x.lineWidth = 0.035; x.beginPath(); x.moveTo(gx + o - 0.07, gy); x.quadraticCurveTo(gx + o, gy + 0.04, gx + o + 0.07, gy); x.stroke(); continue; }
      x.fillStyle = r['--a-kar']; x.beginPath(); x.ellipse(gx + o, gy, 0.085, 0.11, 0, 0, 7); x.fill();
      x.fillStyle = r['--a-magara']; x.beginPath(); x.ellipse(gx + o + k.yon * 0.025, gy + 0.015, 0.055, 0.075, 0, 0, 7); x.fill();
      x.fillStyle = r['--a-kar']; x.beginPath(); x.arc(gx + o + k.yon * 0.025 - 0.02, gy - 0.02, 0.022, 0, 7); x.fill();
    }
    x.fillStyle = r['--a-yanak']; x.globalAlpha *= 0.65;
    for (const o of [-0.22, 0.22]) { x.beginPath(); x.ellipse(gx + o, gy + 0.12, 0.06, 0.035, 0, 0, 7); x.fill(); }
    x.globalAlpha = k.olu ? 0.35 : 1;
    x.strokeStyle = r['--a-magara']; x.lineWidth = 0.035; x.lineCap = 'round';
    x.beginPath(); x.arc(gx, gy + 0.1, 0.07, 0.2 * Math.PI, 0.8 * Math.PI); x.stroke(); x.lineCap = 'butt';
    x.restore();
  }

  // Sıvılar en üstte: karakter içine girdiğinde önünde kalır (yarı saydam yüzey)
  for (let j = 0; j < h.y; j++) for (let i = 0; i < h.g; i++) {
    const c2 = h.hucre[j][i];
    if (c2 === '#' || c2 === ' ') continue;
    const sr = c2 === 'L' ? r['--a-lav'] : c2 === 'W' ? r['--a-su'] : r['--a-zehir'];
    const yuz = j + 0.2;
    x.fillStyle = sr; x.globalAlpha = 0.85;
    x.beginPath(); x.moveTo(i, j + 0.9);
    for (let t = 0; t <= 1.001; t += 0.25) x.lineTo(i + t, yuz + 0.05 * Math.sin(zaman * 3 + (i + t) * 4));
    x.lineTo(i + 1, j + 0.9); x.closePath(); x.fill();
    x.globalAlpha = 0.45; x.fillStyle = r['--a-kar'];
    x.beginPath(); x.arc(i + 0.3 + 0.4 * ((Math.sin(zaman * 2 + i) + 1) / 2), yuz + 0.2 + 0.15 * ((Math.sin(zaman * 3 + i * 2) + 1) / 2), 0.05, 0, 7); x.fill();
    x.globalAlpha = 1;
  }
  void SIVI_DERIN;
}

/** Yuvarlak köşeli dikdörtgen yolu */
function yd(x: CanvasRenderingContext2D, a: number, b: number, w: number, h: number, rr: number) {
  const q = Math.min(rr, w / 2, h / 2);
  x.beginPath(); x.moveTo(a + q, b); x.arcTo(a + w, b, a + w, b + h, q); x.arcTo(a + w, b + h, a, b + h, q); x.arcTo(a, b + h, a, b, q); x.arcTo(a, b, a + w, b, q); x.closePath();
}

/** Ahşap kalas: koyu kenar, damar çizgileri, çiviler (asılıysa uçta ip düğümü) */
function tahta(x: CanvasRenderingContext2D, r: Renk, a: number, b: number, w: number, h: number, asili: boolean) {
  x.fillStyle = r['--a-ahsap-2']; yd(x, a, b, w, h, 0.06); x.fill();
  x.fillStyle = r['--a-ahsap']; yd(x, a + 0.03, b + 0.03, w - 0.06, h - 0.09, 0.04); x.fill();
  x.strokeStyle = r['--a-ahsap-2']; x.lineWidth = 0.025; x.globalAlpha = 0.6; x.beginPath();
  for (let t = a + 0.5; t < a + w - 0.1; t += 0.5) { x.moveTo(t, b + 0.04); x.lineTo(t, b + h - 0.06); }
  x.moveTo(a + 0.1, b + h * 0.45); x.quadraticCurveTo(a + w / 2, b + h * 0.3, a + w - 0.1, b + h * 0.5); x.stroke(); x.globalAlpha = 1;
  x.fillStyle = r['--a-metal-2'];
  for (const t of [0.12, w - 0.12]) { x.beginPath(); x.arc(a + t, b + h * 0.4, 0.035, 0, 7); x.fill(); }
  if (asili) { x.fillStyle = r['--a-ahsap-2']; for (const t of [0.18, w - 0.18]) { x.beginPath(); x.arc(a + t, b, 0.06, 0, 7); x.fill(); } }
}

/** Alev biçimi: (cx, alt-orta y), boy */
function korYol(x: CanvasRenderingContext2D, cx: number, cy: number, s: number, salin = 0) {
  x.beginPath();
  x.moveTo(cx, cy + s);
  x.bezierCurveTo(cx - s * 1.1, cy + s, cx - s * 1.0, cy - s * 0.1, cx - s * 0.45, cy - s * 0.5);
  x.quadraticCurveTo(cx - s * 0.3, cy - s * 0.1, cx - s * 0.12, cy - s * 0.35);
  x.quadraticCurveTo(cx + salin, cy - s * 1.2, cx + s * 0.25 + salin, cy - s * 1.35);
  x.quadraticCurveTo(cx + s * 0.25, cy - s * 0.7, cx + s * 0.6, cy - s * 0.45);
  x.bezierCurveTo(cx + s * 1.1, cy, cx + s * 0.9, cy + s, cx, cy + s);
  x.closePath();
}
/** Damla biçimi */
function damlaYol(x: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  x.beginPath();
  x.moveTo(cx, cy - s * 1.25);
  x.bezierCurveTo(cx + s * 0.3, cy - s * 0.6, cx + s * 1.0, cy - s * 0.1, cx + s * 0.95, cy + s * 0.4);
  x.arc(cx, cy + s * 0.4, s * 0.95, 0, Math.PI);
  x.bezierCurveTo(cx - s * 1.0, cy - s * 0.1, cx - s * 0.3, cy - s * 0.6, cx, cy - s * 1.25);
  x.closePath();
}
