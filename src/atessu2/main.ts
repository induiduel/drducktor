/**
 * Ateş ve Su 2 — giriş. PixiJS v8 (WebGL2; ?webgpu ile WebGPU) tuvali, sabit adımlı döngü, HTML HUD/menüler.
 * Ölçüm kipi: ?olc=<kare>&bolum=<sıra> bölümü betikli çözümüyle oynatır, sonuçları window.__fps'e yazar.
 */
import './uyumluluk';
import { Application } from 'pixi.js';
import { EventBus, Olay } from './core/EventBus';
import { GameLoop, type DonguHedef } from './core/GameLoop';
import { InputManager } from './core/InputManager';
import { World } from './entities/World';
import { BOLUMLER } from './levels';
import { COZUMLER } from './cozumler';
import { Camera } from './render/Camera';
import { gorselleriEkle, tekilleriEkle } from './render/Gorseller';
import { cevreDokulariEkle } from './render/Cevre';
import { duzenekDokulariEkle } from './render/Duzenekler';
import { eskiGorselleriEkle } from './render/EskiGorseller';
import { Sahne } from './render/Sahne';
import { TextureBaker } from './render/TextureBaker';
import { BetikOynatici } from './senaryo';
import { HudController } from './ui/HudController';
import { Tur } from './entities/Varliklar';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const sorgu = new URLSearchParams(location.search);
const OLC = Number(sorgu.get('olc') || 0);

/* ---------- kayıt ---------- */
interface Kayit { acik: number; sonuc: Record<string, { sure: number; elmas: number }>; iki: boolean; fps: boolean }
const KAYIT_ANAHTAR = 'atessu2.v1';
function kayitOku(): Kayit {
  try { const k = JSON.parse(localStorage.getItem(KAYIT_ANAHTAR) || ''); if (k && typeof k.acik === 'number') return { iki: false, fps: false, sonuc: {}, ...k }; } catch { /* ilk açılış */ }
  return { acik: 1, sonuc: {}, iki: false, fps: false };
}
const kayit = kayitOku();
const kaydet = () => { try { localStorage.setItem(KAYIT_ANAHTAR, JSON.stringify(kayit)); } catch { /* gizli kip */ } };

/* ---------- kurulum ---------- */
const bus = new EventBus();
const world = new World(bus);
const girdi = new InputManager(world, bus);
const hud = new HudController(bus);
const cerceve = $('cerceve');
const tuval = $<HTMLCanvasElement>('tuval');
const app = new Application();
let sahne: Sahne | null = null;
let baker: TextureBaker | null = null;
let bakerOlcek = 0;
let bolumNo = -1;
let betik: BetikOynatici | null = null;
const dpr = () => window.devicePixelRatio || 1;

/* ---------- ölçüm ---------- */
const olcKare = new Float32Array(Math.max(1, OLC));
const olcIs = new Float32Array(Math.max(1, OLC));
let olcN = 0;
let olcAtla = 30; // ısınma kareleri
let fpsBirikim = 0, fpsSayac = 0;

const hedef: DonguHedef = {
  guncelle(dt) {
    if (betik) { betik.adim(); if (betik.bitti && world.durum === 0 && OLC) betikYenile(); }
    world.guncelle(dt);
  },
  ciz(alfa, dt) {
    if (!sahne) return;
    sahne.ciz(alfa, dt);
    app.renderer.render(app.stage);
    if (OLC) olcKaydet(dt);
    fpsBirikim += dt; fpsSayac++;
    if (fpsBirikim >= 0.5) { bus.emit(Olay.Fps, fpsSayac / fpsBirikim); fpsBirikim = 0; fpsSayac = 0; }
  },
};
const dongu = new GameLoop(hedef);

function olcKaydet(dt: number): void {
  if (olcAtla > 0) { olcAtla--; return; }
  if (olcN < OLC) { olcKare[olcN] = dt * 1000; olcIs[olcN] = dongu.isMs; olcN++; }
  if (olcN === OLC) { olcN++; olcBitir(); }
}

function yuzdelik(a: Float32Array, p: number): number { const s = Array.from(a).sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; }
function olcBitir(): void {
  const gl = (app.renderer as unknown as { gl?: WebGL2RenderingContext }).gl;
  let cizici = app.renderer.name;
  if (gl) { const e = gl.getExtension('WEBGL_debug_renderer_info'); cizici += ' / ' + String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); }
  (window as unknown as { __fps: unknown }).__fps = {
    bolum: BOLUMLER[bolumNo].id, kare: OLC, dpr: dpr(), cizici,
    tuval: [app.canvas.width, app.canvas.height],
    kareP50: yuzdelik(olcKare, 0.5), kareP95: yuzdelik(olcKare, 0.95), kareP99: yuzdelik(olcKare, 0.99), kareEnCok: Math.max(...olcKare),
    isP50: yuzdelik(olcIs, 0.5), isP95: yuzdelik(olcIs, 0.95), isEnCok: Math.max(...olcIs),
    takilma: Array.from(olcKare).filter((v) => v > 25).length,
    fps: 1000 / (Array.from(olcKare).reduce((a, b) => a + b, 0) / OLC),
    bitti: world.durum === 2,
  };
}

function betikYenile(): void { world.sifirla(); betik = new BetikOynatici(world, COZUMLER[BOLUMLER[bolumNo].id]); }

/* ---------- sahne / dokular ---------- */
function gerekenOlcek(): number {
  const r = cerceve.getBoundingClientRect();
  const k = new Camera(); k.boyut(r.width, r.height);
  // 1,5× üstörnekleme: yakınlaşma ve büyütülen karakterlerde de keskin kalır
  return Math.min(6, Math.max(1.5, k.taban * dpr() * 1.5));
}

function sahneKur(): void {
  sahne?.yokEt(); sahne = null;
  baker?.yokEt();
  const olcek = gerekenOlcek();
  const enBuyuk = Math.min(8192, (app.renderer as unknown as { texture?: { maxTextureSize?: number } }).texture?.maxTextureSize ?? 4096) || 4096;
  baker = new TextureBaker(olcek, Math.min(4096, enBuyuk));
  bakerOlcek = olcek;
  gorselleriEkle(baker, world.tanim!);
  tekilleriEkle(baker, !!world.tanim!.karanlik);
  eskiGorselleriEkle(baker);
  duzenekDokulariEkle(baker, world);
  cevreDokulariEkle(baker, world.tanim!.tema);
  baker.pisir();
  sahne = new Sahne(app, world, baker);
  kumandaPayi();
  const r = cerceve.getBoundingClientRect();
  sahne.kur(r.width, r.height, dpr());
}

const OLUM_SOZ: Record<number, [string, string]> = {
  1: ['Kor suya düştü ve söndü!', 'Damla lava düştü ve buharlaştı!'],
  2: ['Kor zehre bulandı!', 'Damla zehre karıştı!'],
  3: ['Kor yandı… ama nasıl?', 'Damla ateş perdesinde buharlaştı! Önce su balonuyla söndür.'],
  4: ['Canavar Kor\'u yakaladı! Ateş topuyla arındır.', 'Canavar Damla\'yı yakaladı! Su balonuyla arındır.'],
  5: ['Kor boşluğa düştü!', 'Damla boşluğa düştü!'],
};
bus.on(Olay.Olum, (tur, neden) => { sahne?.olumEfekti(tur); bildir((OLUM_SOZ[neden] ?? OLUM_SOZ[1])[tur === Tur.Kor ? 0 : 1], 1400); });
bus.on(Olay.Sicrama, (x, y, h) => sahne?.sicrama(x, y, h));
bus.on(Olay.Buhar, (x, y, g) => sahne?.buhar(x, y, g));
bus.on(Olay.Patlama, (x, y, t) => sahne?.patlama(x, y, t));
bus.on(Olay.Tutustu, (x, y) => sahne?.tutustu(x, y));
bus.on(Olay.Sondu, (x, y) => sahne?.sondu(x, y));
bus.on(Olay.Kul, (x, y) => sahne?.kul(x, y));
bus.on(Olay.Sandik, (x, y) => { sahne?.sandik(x, y); bildir('Sandık açıldı!', 900); });
bus.on(Olay.Aritildi, (x, y) => { sahne?.aritildi(x, y); bildir('Canavar arındı, artık dost!', 1000); });
bus.on(Olay.Yandi, (x, y) => sahne?.yandi(x, y));
bus.on(Olay.Atis, (tur, x, y) => sahne?.atis(tur, x, y));
bus.on(Olay.Zipla, (tur) => sahne?.tozEfekti(tur));
bus.on(Olay.Yeniden, () => sahne?.yenidenBasla());
bus.on(Olay.Bitti, (sure, elmas) => {
  sahne?.bitisEfekti();
  if (OLC) { betikYenile(); return; }
  const id = BOLUMLER[bolumNo].id;
  const once = kayit.sonuc[id];
  const yeniEn = !once || sure < once.sure;
  kayit.sonuc[id] = { sure: Math.min(sure, once?.sure ?? Infinity), elmas: Math.max(elmas, once?.elmas ?? 0) };
  kayit.acik = Math.max(kayit.acik, Math.min(BOLUMLER.length, bolumNo + 2));
  kaydet();
  const top = world.korElmasTop + world.damlaElmasTop;
  setTimeout(() => {
    dongu.durdur();
    $('bitis-ozet').textContent = `Süre ${sureYaz(sure)}${yeniEn && once ? ' — yeni rekor!' : ''} · Elmas ${elmas}/${top}`;
    $('tus-sonraki').hidden = bolumNo + 1 >= BOLUMLER.length;
    goster('bitis');
  }, 900);
});

/* ---------- arayüz ---------- */
let bildirimZaman = 0;
function bildir(metin: string, ms: number): void {
  const b = $('bildirim');
  b.textContent = metin; b.hidden = false;
  b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
  clearTimeout(bildirimZaman);
  bildirimZaman = window.setTimeout(() => { b.hidden = true; }, ms);
}
const sureYaz = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}.${String(Math.floor((s % 1) * 10))}`;

function goster(ad: 'menu' | 'duraklat' | 'bitis' | null): void {
  for (const k of ['menu', 'duraklat', 'bitis'] as const) $(k).hidden = k !== ad;
  const oyunda = ad === null || ad === 'duraklat';
  $('hud').hidden = !(oyunda || ad === 'bitis');
  $('dokunmatik').hidden = !(ad === null && dokunmatikMi());
  kumandaPayi();
}
/** dokunmatik kumanda görünürken kamera dünyayı kumandanın üstüne iter (karakterler çubuğun altında kalmaz) */
function kumandaPayi(): void {
  if (!sahne) return;
  const c = $('dokunmatik').hidden ? null : document.querySelector('#dokunmatik .cubuk');
  sahne.kamera.altPay = c ? c.getBoundingClientRect().height * 0.75 + 12 : 0;
}
const dokunmatikMi = () => girdi.dokunmatikVar || matchMedia('(pointer: coarse)').matches;

function menuKur(): void {
  const ol = $('bolumler');
  ol.textContent = '';
  BOLUMLER.forEach((b, i) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    const s = kayit.sonuc[b.id];
    btn.disabled = i + 1 > kayit.acik;
    btn.innerHTML = `<span class="no">${i + 1}. bölüm${b.karanlik ? ' · karanlık' : ''}</span><span class="ad"></span><span class="en"></span>`;
    btn.querySelector('.ad')!.textContent = b.ad;
    btn.querySelector('.en')!.textContent = btn.disabled ? 'Kilitli' : s ? `En iyi ${sureYaz(s.sure)} · ${s.elmas} elmas` : 'Oynanmadı';
    btn.addEventListener('click', () => baslat(i));
    li.appendChild(btn); ol.appendChild(li);
  });
  const iki = $<HTMLInputElement>('ayar-iki'), fps = $<HTMLInputElement>('ayar-fps');
  iki.checked = kayit.iki; fps.checked = kayit.fps;
  iki.onchange = () => { kayit.iki = iki.checked; kaydet(); dokunmatikKip(); };
  fps.onchange = () => { kayit.fps = fps.checked; kaydet(); hud.fpsGoster(kayit.fps); };
}

function dokunmatikKip(): void {
  girdi.tekKisi = !kayit.iki;
  girdi.etkin = 0;
  bus.emit(Olay.Etkin, 0);
  const d = $('dokunmatik');
  d.classList.toggle('tek', !kayit.iki); d.classList.toggle('iki', kayit.iki);
}

function baslat(i: number): void {
  bolumNo = i;
  const t = BOLUMLER[i];
  world.yukle(t);
  girdi.sifirla();
  $('hud-ad').textContent = `${i + 1}. ${t.ad}`;
  sahneKur();
  goster(null);
  bildir(t.hikaye, 4200);
  dongu.baslat();
}

function duraklat(): void {
  if (bolumNo < 0 || !$('menu').hidden || !$('bitis').hidden) return;
  if ($('duraklat').hidden) { dongu.durdur(); girdi.sifirla(); goster('duraklat'); }
  else { goster(null); dongu.baslat(); }
}
girdi.onDuraklat = duraklat;
girdi.onYeniden = () => { if (bolumNo >= 0 && $('menu').hidden) { world.sifirla(); sahne?.yenidenBasla(); if (!$('duraklat').hidden || !$('bitis').hidden) { goster(null); dongu.baslat(); } } };
$('tus-duraklat').addEventListener('click', duraklat);
$('tus-devam').addEventListener('click', duraklat);
$('tus-bastan').addEventListener('click', () => { world.sifirla(); sahne?.yenidenBasla(); goster(null); dongu.baslat(); });
const menuyeDon = () => { dongu.durdur(); menuKur(); goster('menu'); };
$('tus-bolumler').addEventListener('click', menuyeDon);
$('tus-bitis-bolumler').addEventListener('click', menuyeDon);
$('tus-tekrar').addEventListener('click', () => baslat(bolumNo));
$('tus-sonraki').addEventListener('click', () => baslat(Math.min(BOLUMLER.length - 1, bolumNo + 1)));
document.addEventListener('visibilitychange', () => { if (document.hidden && $('duraklat').hidden && $('menu').hidden && $('bitis').hidden && bolumNo >= 0 && !OLC) duraklat(); });
// dokunmatik ilk dokunuşta kumanda görünür
window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !girdi.dokunmatikVar) { girdi.dokunmatikVar = true; if ($('menu').hidden && $('duraklat').hidden && $('bitis').hidden) $('dokunmatik').hidden = false; } }, { passive: true });

/* ---------- boyut ---------- */
let boyutZaman = 0;
new ResizeObserver(() => {
  const r = cerceve.getBoundingClientRect();
  if (!app.renderer || r.width < 2) return;
  app.renderer.resize(r.width, r.height, dpr());
  sahne?.boyut(r.width, r.height);
  kumandaPayi();
  // ölçek belirgin değiştiyse (döndürme, tam ekran) dokular yeni çözünürlükte yeniden pişirilir
  clearTimeout(boyutZaman);
  boyutZaman = window.setTimeout(() => { if (sahne && Math.abs(gerekenOlcek() / bakerOlcek - 1) > 0.12) sahneKur(); }, 250);
  if (sahne && !dongu.calisiyor) { sahne.ciz(1, 0); app.renderer.render(app.stage); }
}).observe(cerceve);

/* ---------- açılış ---------- */
async function ac(): Promise<void> {
  const r = cerceve.getBoundingClientRect();
  await app.init({
    canvas: tuval, width: r.width, height: r.height,
    resolution: dpr(), autoDensity: true, antialias: false,
    background: 0x0b0604,
    // yalnız GPU çiziciler: Canvas2D yedeğine düşülmez (oyun çizimi her zaman WebGL2 / WebGPU)
    preference: sorgu.has('webgpu') ? ['webgpu', 'webgl'] : ['webgl', 'webgpu'],
    powerPreference: 'high-performance', autoStart: false, sharedTicker: false, preserveDrawingBuffer: false,
  });
  app.ticker?.stop();
  hud.fpsGoster(kayit.fps || sorgu.has('perf'));
  girdi.dokunmatikBagla($('dokunmatik'));
  dokunmatikKip();
  $('yukleniyor').hidden = true;
  if (OLC) {
    const i = Math.min(BOLUMLER.length - 1, Number(sorgu.get('bolum') || 0));
    baslat(i);
    $('bildirim').hidden = true;
    betik = new BetikOynatici(world, COZUMLER[BOLUMLER[i].id]);
    return;
  }
  menuKur();
  goster('menu');
}
ac().catch((e) => { $('yukleniyor').innerHTML = '<p style="padding:20px;text-align:center">Bu tarayıcıda WebGL / WebGPU açılamadı. Donanım hızlandırmayı açıp yeniden deneyin.</p>'; console.error(e); });
