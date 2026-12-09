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
import { BOLUMLER, type BolumTanim } from './levels';
import { TEST_BOLUMLERI } from './testBolumleri';
import { Atolye } from './editor/Atolye';
import './editor/editor.css';
import { COZUMLER } from './cozumler';
import { gorselleriEkle, tekilleriEkle } from './render/Gorseller';
import { cevreDokulariEkle } from './render/Cevre';
import { duzenekDokulariEkle } from './render/Duzenekler';
import { eskiGorselleriEkle } from './render/EskiGorseller';
import { Sahne } from './render/Sahne';
import { TextureBaker, orneklemeOrani } from './render/TextureBaker';
import { BetikOynatici } from './senaryo';
import { HudController } from './ui/HudController';
import { Diyalog } from './ui/Diyalog';
import { cesmeKullan, enYakin, yakinMi } from './etkilesim';
import { Tur } from './entities/Varliklar';
import { Menu } from './ui/Menu';
import { Cevrimici } from './ui/Cevrimici';
import { bolumBolgesi } from './harita';
import { MALZEMELER, MALZEME_SIMGE, IKSIR_SIMGE, bitisOdulu, cantaDuzelt, ic, sandiktanAl, tohumlu, tezgahTarifleri, type Canta, type Envanter } from './simya';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const sorgu = new URLSearchParams(location.search);
const OLC = Number(sorgu.get('olc') || 0);

/* ---------- kayıt ---------- */
interface Kayit { acik: number; sonuc: Record<string, { sure: number; elmas: number }>; iki: boolean; fps: boolean; canta: Canta; /** ganimeti alınmış sandıklar ('bölüm:sıra') */ sandiklar: string[]; /** hikâyesi gösterilmiş bölgeler */ hikaye: string[]; oynama: number }
const KAYIT_ANAHTAR = 'atessu2.v1';
function kayitOku(): Kayit {
  try { const k = JSON.parse(localStorage.getItem(KAYIT_ANAHTAR) || ''); if (k && typeof k.acik === 'number') return { iki: false, fps: false, sonuc: {}, sandiklar: [], hikaye: [], oynama: 0, ...k, canta: cantaDuzelt(k.canta) }; } catch { /* ilk açılış */ }
  return { acik: 1, sonuc: {}, iki: false, fps: false, canta: cantaDuzelt(null), sandiklar: [], hikaye: [], oynama: 0 };
}
const kayit = kayitOku();
const kaydet = () => { try { localStorage.setItem(KAYIT_ANAHTAR, JSON.stringify(kayit)); } catch { /* gizli kip */ } };

/* ---------- kurulum ---------- */
const bus = new EventBus();
const world = new World(bus);
const girdi = new InputManager(world, bus);
const hud = new HudController(bus);
const cevrimici = new Cevrimici();
const cerceve = $('cerceve');
const tuval = $<HTMLCanvasElement>('tuval');
const app = new Application();
let sahne: Sahne | null = null;
let baker: TextureBaker | null = null;
let bakerOlcek = 0;
let bolumNo = -1;
/** atölyeden gelen geçici bölüm (kayda ve harita ilerlemesine karışmaz) */
let ozelBolum: BolumTanim | null = null;
/** serbest test bölümü sırası (-1: kapalı) */
let testNo = -1;
let atolye: Atolye | null = null;
const aktifBolum = (): BolumTanim | null => ozelBolum ?? (testNo >= 0 ? TEST_BOLUMLERI[testNo] : null) ?? (bolumNo >= 0 ? BOLUMLER[bolumNo] : null);
let betik: BetikOynatici | null = null;
const dpr = () => window.devicePixelRatio || 1;

/* ---------- ölçüm ---------- */
const olcKare = new Float32Array(Math.max(1, OLC));
const olcIs = new Float32Array(Math.max(1, OLC));
let olcN = 0;
let olcAtla = 30; // ısınma kareleri
let fpsBirikim = 0, fpsSayac = 0;
/** son çizilen karenin zamanı: çevrimiçi "donma" bekçisi için (kare gelmiyorsa pencere gizlenmiş/örtülmüştür) */
let sonKare = 0;

const hedef: DonguHedef = {
  guncelle(dt) {
    if (cevrimici.oyunda) { cevrimici.adim(world); return; }
    if (betik) { betik.adim(); if (betik.bitti && world.durum === 0 && OLC) betikYenile(); }
    world.guncelle(dt);
  },
  ciz(alfa, dt) {
    sonKare = performance.now();
    etkilesimGuncelle();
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
/** atölye testi: bölüm doğrudan motora yüklenir; kayıt, ödül ve harita ilerlemesi değişmez */
function baslatOzel(t: BolumTanim): void {
  diyalog.gizle();
  ozelBolum = t;
  bolumNo = -1;
  testNo = -1;
  world.iksir = null;
  world.yukle(t);
  girdi.sifirla();
  $('hud-ad').textContent = 'Atölye · ' + t.ad;
  $('hud-iksir').hidden = true;
  sahneKur();
  $('hud-can').hidden = world.canEnCok <= 1;
  canCiz(world.canEnCok);
  goster(null);
  dongu.baslat();
}

/** serbest test bölümü: kayıt, ödül ve harita ilerlemesine dokunmaz */
function baslatTest(i: number): void {
  if (i < 0 || i >= TEST_BOLUMLERI.length) return;
  diyalog.gizle();
  ozelBolum = null;
  bolumNo = -1;
  testNo = i;
  const t = TEST_BOLUMLERI[i];
  world.iksir = null;
  world.yukle(t);
  girdi.sifirla();
  $('hud-ad').textContent = `Oda ${i + 1} · ${t.ad}`;
  $('hud-iksir').hidden = true;
  sahneKur();
  $('hud-can').hidden = world.canEnCok <= 1;
  canCiz(world.canEnCok);
  goster(null);
  document.querySelector<HTMLElement>('#bitis h2')!.textContent = 'Oda çözüldü!';
  document.querySelector<HTMLElement>('#tus-bitis-bolumler span')!.textContent = 'Odalara dön';
  $('tus-bitis-lobi').hidden = true;
  $('tus-bitis-bolumler').hidden = false;
  $('tus-sonraki').hidden = false;
  dongu.baslat();
}

/* ---------- sahne / dokular ---------- */
function gerekenOlcek(): number {
  const r = cerceve.getBoundingClientRect();
  // masaüstünde 1,5× üstörnekleme: yakınlaşma ve büyütülen karakterlerde de keskin kalır.
  // Dokunmatik cihazlarda tuval belleği sınırlıdır (iOS ~250–380 MB): atlas büyük pişerse boş çizilir ve
  // KARAKTERLER GÖRÜNMEZ olur. Örnekleme kuralı TextureBaker'da: orada mobil tavanı düşük tutulur.
  return orneklemeOrani(r.width, r.height, dpr(), dokunmatikMi());
}

function sahneKur(): void {
  sahne?.yokEt(); sahne = null;
  baker?.yokEt();
  const olcek = gerekenOlcek();
  const enBuyuk = Math.min(8192, (app.renderer as unknown as { texture?: { maxTextureSize?: number } }).texture?.maxTextureSize ?? 4096) || 4096;
  const gl = (app.renderer as unknown as { gl?: unknown }).gl;
  const webgl1 = !!gl && typeof WebGL2RenderingContext !== 'undefined' && !(gl instanceof WebGL2RenderingContext);
  baker = new TextureBaker(olcek, Math.min(4096, enBuyuk), webgl1);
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
  6: ['Kor dikenlere çarptı!', 'Damla dikenlere çarptı!'],
  7: ['Kor testereye yakalandı!', 'Damla testereye yakalandı!'],
};
bus.on(Olay.Olum, (tur, neden) => { sahne?.olumEfekti(tur); bildir((OLUM_SOZ[neden] ?? OLUM_SOZ[1])[tur === Tur.Kor ? 0 : 1], 1400); });
bus.on(Olay.Sicrama, (x, y, h) => sahne?.sicrama(x, y, h));
bus.on(Olay.Buhar, (x, y, g) => sahne?.buhar(x, y, g));
bus.on(Olay.Patlama, (x, y, t) => sahne?.patlama(x, y, t));
bus.on(Olay.Tutustu, (x, y) => sahne?.tutustu(x, y));
bus.on(Olay.Sondu, (x, y) => sahne?.sondu(x, y));
bus.on(Olay.Kul, (x, y) => sahne?.kul(x, y));
bus.on(Olay.Sandik, (x, y) => {
  sahne?.sandik(x, y);
  if (OLC || bolumNo < 0) return;
  // ganimet her sandıkta bir kez (yeniden oynayarak çoğaltılamaz)
  const id = BOLUMLER[bolumNo].id, i = world.sandiklar.findIndex((s) => Math.abs(s.x + 16 - x) < 2 && Math.abs(s.y + 16 - y) < 2);
  const anahtar = `${id}:${i}`;
  if (kayit.sandiklar.includes(anahtar)) { bildir('Sandık açıldı (ganimeti daha önce alındı)', 1200); return; }
  kayit.sandiklar.push(anahtar);
  const g = sandiktanAl(kayit.canta, gidilenTemalar(), tohumlu(anahtar + kayit.oynama));
  kaydet();
  bildir('Sandık açıldı! ' + ganimetYaz(g), 2200);
});
bus.on(Olay.Kalkan, (x, y) => { sahne?.sandik(x, y); bildir('Taş Deri darbeyi emdi!', 1100); });
bus.on(Olay.Aritildi, (x, y) => { sahne?.aritildi(x, y); bildir('Canavar arındı, artık dost!', 1000); });
bus.on(Olay.Yandi, (x, y) => sahne?.yandi(x, y));
bus.on(Olay.Atis, (tur, x, y) => sahne?.atis(tur, x, y));
bus.on(Olay.Zipla, (tur) => sahne?.tozEfekti(tur));
bus.on(Olay.Yeniden, () => sahne?.yenidenBasla());
bus.on(Olay.Yara, (tur, kalan, enCok) => {
  const k = $('hud-can');
  k.hidden = enCok <= 1;
  let html = '';
  for (let i = 0; i < enCok; i++) html += `<i class="${i < kalan ? '' : 'bos'}"><svg viewBox="0 0 24 24"><use href="#i-kalp" /></svg></i>`;
  k.innerHTML = html;
  bildir(tur === Tur.Kor ? `Kor yaralandı! (${kalan}/${enCok})` : `Damla yaralandı! (${kalan}/${enCok})`, 1200);
});
bus.on(Olay.Bitti, (sure, elmas) => {
  sahne?.bitisEfekti();
  if (OLC) { betikYenile(); return; }
  if (testNo >= 0) {
    const biten = testNo;
    const top = world.korElmasTop + world.damlaElmasTop;
    setTimeout(() => {
      dongu.durdur();
      bitisYaz(sure, elmas, top, '');
      $('bitis-ganimet').textContent = '';
      document.querySelector<HTMLElement>('#bitis h2')!.textContent = 'Oda çözüldü!';
      document.querySelector<HTMLElement>('#tus-bitis-bolumler span')!.textContent = 'Odalara dön';
      $('tus-sonraki').hidden = biten + 1 >= TEST_BOLUMLERI.length;
      $('tus-bitis-lobi').hidden = true;
      $('tus-bitis-bolumler').hidden = false;
      goster('bitis');
    }, 900);
    return;
  }
  if (ozelBolum) {
    ozelBolum = null;
    dongu.durdur();
    window.setTimeout(() => atolye?.testBitti(true, sure, elmas), 800);
    return;
  }
  const id = BOLUMLER[bolumNo].id;
  const once = kayit.sonuc[id];
  const yeniEn = !once || sure < once.sure;
  kayit.sonuc[id] = { sure: Math.min(sure, once?.sure ?? Infinity), elmas: Math.max(elmas, once?.elmas ?? 0) };
  kayit.acik = Math.max(kayit.acik, Math.min(BOLUMLER.length, bolumNo + 2));
  const top = world.korElmasTop + world.damlaElmasTop;
  kayit.oynama++;
  const odul: Envanter = once ? {} : bitisOdulu(kayit.canta, BOLUMLER[bolumNo].tema, elmas, top, tohumlu(id + kayit.oynama));
  kaydet();
  setTimeout(() => {
    dongu.durdur();
    bitisYaz(sure, elmas, top, yeniEn && once ? 'Yeni rekor!' : !once ? 'İlk bitiriş' : `En iyi süren ${sureYaz(once.sure)}`);
    $('tus-sonraki').hidden = bolumNo + 1 >= BOLUMLER.length;
    $('bitis-ganimet').textContent = Object.keys(odul).length ? 'Çantaya eklendi: ' + ganimetYaz(odul) : '';
    goster('bitis');
  }, 900);
});

/* ---------- etkileşim (tüccar, çeşme, tabela) ---------- */
let yakinEtkilesim: import('./etkilesim').Etkilesim | null = null;
let etkilesimZaman = 0;
function etkilesimGuncelle(): void {
  const ipucu = $('tus-etkilesim');
  if (!aktifBolum() || !$('menu').hidden || !$('bitis').hidden || !$('duraklat').hidden || diyalog.gorunur || OLC) { ipucu.hidden = true; yakinEtkilesim = null; return; }
  // performans: her karede değil, ~10 sn'de bir yakınlık tara
  const simdi = performance.now();
  if (simdi - etkilesimZaman > 90) {
    etkilesimZaman = simdi;
    yakinEtkilesim = enYakin(world.etkilesimler, world);
    const ad = $('etkilesim-ad');
    if (yakinEtkilesim) ad.textContent = yakinEtkilesim.tur === 'tuccar' ? 'Tüccar' : yakinEtkilesim.tur === 'cesme' ? 'Çeşme' : 'Oku';
    ipucu.hidden = !yakinEtkilesim;
  }
}
function etkilesimAc(): void {
  const e = yakinEtkilesim ?? enYakin(world.etkilesimler, world);
  if (!e) return;
  if (!yakinMi(e, world)) { bildir('Yakınına gel', 900); return; }
  if (e.tur === 'tuccar') diyalog.tuccar(e);
  else if (e.tur === 'cesme') diyalog.cesme(e, () => cesmeKullan(e, world));
  else diyalog.tabela(e.ad, e.metin);
}
$('tus-etkilesim').addEventListener('click', etkilesimAc);
window.addEventListener('keydown', (e) => {
  if (e.key === 'e' || e.key === 'E' || e.key === 'Enter') {
    const h = e.target as HTMLElement | null;
    if (h && (h instanceof HTMLInputElement || h instanceof HTMLTextAreaElement || h.isContentEditable)) return;
    if (diyalog.gorunur) return;
    if (aktifBolum() && $('menu').hidden && $('bitis').hidden && $('duraklat').hidden) { e.preventDefault(); etkilesimAc(); }
  }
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
/** bitiş kartı: yıldız (bitirme 1 · elmasların yarısı 2 · hepsi 3), süre ve elmas kutuları, kısa not */
function bitisYaz(sure: number, elmas: number, top: number, not: string): void {
  const y = top === 0 || elmas >= top ? 3 : elmas * 2 >= top ? 2 : 1;
  const kap = $('bitis-yildiz');
  kap.innerHTML = [0, 1, 2].map((i) => `<svg class="simge${i < y ? ' dolu' : ''}" style="--i:${i}" aria-hidden="true"><use href="#i-yildiz" /></svg>`).join('');
  kap.setAttribute('role', 'img');
  kap.setAttribute('aria-label', `${y} / 3 yıldız`);
  $('bitis-sure').textContent = sureYaz(sure);
  $('bitis-elmas').textContent = `${elmas}/${top}`;
  $('bitis-elmas').classList.toggle('tam', top > 0 && elmas >= top);
  $('bitis-ozet').textContent = not;
  $('bitis-ozet').hidden = !not;
}

const sureYaz = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}.${String(Math.floor((s % 1) * 10))}`;

function goster(ad: 'menu' | 'duraklat' | 'bitis' | null): void {
  for (const k of ['menu', 'duraklat', 'bitis'] as const) $(k).hidden = k !== ad;
  // menü açıkken dikey ekranda çerçeve ekranı kaplar: harita ve çanta okunur kalır
  document.body.classList.toggle('menu-acik', ad === 'menu');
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
  // küçük dokunmatik ekranda yakınlaş: karakterler ve elmaslar parmak boyutunda okunur
  const r = cerceve.getBoundingClientRect();
  sahne.yakin = dokunmatikMi() ? (r.height < 500 ? 1.45 : 1.25) : 1;
}
const dokunmatikMi = () => girdi.dokunmatikVar || matchMedia('(pointer: coarse)').matches;

const menu = new Menu(kayit, { oyna: (i) => baslat(i), oynaTest: (i) => baslatTest(i), kaydet, atolye: () => ($('tus-atolye') as HTMLButtonElement).click() });
menu.onSekme = (ad) => { if (ad === 'canli') cevrimici.ac(); };

/* ---------- çevrimiçi mola (sekme/pencere görünürlüğü) ---------- */
/** bu istemci karşı tarafa "bekle" dedi mi */
let molaYerel = false;
/** aynı isteği tekrar tekrar gönderme */
const molaGonder = (acik: boolean): void => {
  if (molaYerel === acik) return;
  molaYerel = acik;
  cevrimici.mola(acik);
};
cevrimici.onBasla = (b) => { molaYerel = false; canliBaslat(b); };
cevrimici.onSifirla = (b) => {
  molaYerel = false;
  if (bolumNo !== b || !cevrimici.oyunda) { canliBaslat(b); return; }
  world.sifirla(); sahne?.yenidenBasla(); cevrimici.oyunKur(world);
  goster(null); dongu.baslat();
};
cevrimici.onMola = (acik, ad) => {
  if (!cevrimici.oyunda) return;
  if (acik) {
    // kendimiz de gizliysek döngü zaten tarayıcıda duruyor; yine de durdurmak zararsız
    if (!molaYerel) dongu.durdur();
    bildir(`${ad} sekmeden ayrıldı; oyun bekliyor…`, 4000);
  } else {
    // kendi molamız sürüyorsa kareler dönene kadar devam etme
    if (!molaYerel && $('menu').hidden && $('bitis').hidden && !document.hidden) {
      dongu.baslat();
      bildir('Arkadaşın geri döndü; devam!', 1600);
    }
  }
};
cevrimici.onAyril = (mesaj) => {
  if (!cevrimici.oyunda && bolumNo < 0) return;
  molaYerel = false;
  dongu.durdur(); cevrimici.oyunBitir();
  bildir(mesaj, 2400);
  menuKur('canli'); goster('menu');
};
const diyalog = new Diyalog(() => kayit.canta, {
  basla: () => { dongu.durdur(); girdi.sifirla(); },
  bitir: () => { if (aktifBolum() && $('menu').hidden && $('bitis').hidden && $('duraklat').hidden) dongu.baslat(); },
  kaydet,
  bildir: (m, ms) => bildir(m, ms),
});
const gidilenTemalar = () => BOLUMLER.slice(0, Math.max(1, Math.min(kayit.acik, bolumNo + 1))).map((b) => b.tema);
const ganimetYaz = (g: Envanter) => Object.entries(g).map(([id, n]) => `${MALZEME_SIMGE[id] ?? '◆'} ${MALZEMELER[id]?.ad ?? id} ×${n}`).join(', ') || 'boş';

function menuKur(sekme = 'harita'): void {
  menu.ac(sekme, bolumNo >= 0 ? Math.min(kayit.acik - 1, bolumNo + (kayit.sonuc[BOLUMLER[bolumNo].id] ? 1 : 0)) : undefined);
  const iki = $<HTMLInputElement>('ayar-iki'), fps = $<HTMLInputElement>('ayar-fps');
  iki.checked = kayit.iki; fps.checked = kayit.fps;
  iki.onchange = () => { kayit.iki = iki.checked; kaydet(); dokunmatikKip(); };
  fps.onchange = () => { kayit.fps = fps.checked; kaydet(); hud.fpsGoster(kayit.fps); };
  // bölüm eylemleri yalnız bir bölüm açıkken anlamlı
  const var_ = bolumNo >= 0;
  $<HTMLButtonElement>('ayar-yeniden').disabled = !var_;
  $<HTMLButtonElement>('ayar-menu').disabled = false;
  $('ayar-bolum-ad').textContent = var_ ? `${bolumNo + 1}. ${BOLUMLER[bolumNo].ad} oynanıyor.` : 'Önce haritadan bir bölüm seç.';
}

/** bölge hikâyesi kartı: oyun durur, okununca sürer */
function hikayeGoster(bolge: string, metin: string): void {
  dongu.durdur();
  $('hikaye-bolge').textContent = bolge;
  $('hikaye-metin').textContent = metin;
  $('hikaye').hidden = false;
  $('dokunmatik').hidden = true;
}
$('tus-hikaye').addEventListener('click', () => { $('hikaye').hidden = true; goster(null); dongu.baslat(); });

/** hikâye her bölümde değil: yalnız bir bölgeye ilk girişte (yaklaşık 3–5 bölümde bir) gösterilir */
function bolgeHikayesi(i: number): string | null {
  const b = bolumBolgesi(BOLUMLER[i].id);
  if (!b || kayit.hikaye.includes(b.id)) return null;
  kayit.hikaye.push(b.id); kaydet();
  return b.giris;
}

function dokunmatikKip(): void {
  girdi.tekKisi = !kayit.iki;
  girdi.etkin = 0;
  bus.emit(Olay.Etkin, 0);
  const d = $('dokunmatik');
  d.classList.toggle('tek', !kayit.iki); d.classList.toggle('iki', kayit.iki);
}

function baslat(i: number): void {
  diyalog.gizle();
  ozelBolum = null;
  testNo = -1;
  bolumNo = i;
  const t = BOLUMLER[i];
  world.iksir = OLC ? null : ic(kayit.canta);
  kaydet();
  world.yukle(t);
  girdi.sifirla();
  $('hud-ad').textContent = `${i + 1}. ${t.ad}`;
  const hi = $('hud-iksir');
  hi.hidden = !world.iksir;
  if (world.iksir) { hi.textContent = IKSIR_SIMGE[world.iksir] ?? '⚗️'; hi.title = tezgahTarifleri().find((x) => x.id === world.iksir)?.ad ?? ''; }
  sahneKur();
  $('hud-can').hidden = world.canEnCok <= 1;
  canCiz(world.canEnCok);
  goster(null);
  document.querySelector<HTMLElement>('#bitis h2')!.textContent = 'Harita parçası bulundu!';
  document.querySelector<HTMLElement>('#tus-bitis-bolumler span')!.textContent = 'Haritaya dön';
  $('tus-sonraki').hidden = false;
  $('tus-bitis-lobi').hidden = true;
  $('tus-bitis-bolumler').hidden = false;
  $('tus-ayril').hidden = true;
  $('hud-canli').hidden = true;
  const hikaye = OLC ? null : bolgeHikayesi(i);
  if (hikaye) hikayeGoster(bolumBolgesi(t.id)!.ad, hikaye);
  else if (world.iksir) bildir(`${hi.textContent} ${hi.title} içildi`, 1600);
  else if (t.hikaye && !kayit.sonuc[t.id]) bildir(t.hikaye, 3200);
  dongu.baslat();
}

/** çevrimiçi bölüm: iki istemci aynı belirlenimci benzetimi yürütür */
function canliBaslat(bolum: number): void {
  if (bolum < 0 || bolum >= BOLUMLER.length) return;
  diyalog.gizle();
  testNo = -1;
  bolumNo = bolum;
  const t = BOLUMLER[bolum];
  world.iksir = null;
  world.yukle(t);
  girdi.sifirla();
  const ben = cevrimici.ag.ben;
  girdi.rol = ben;
  girdi.tekKisi = true;
  girdi.etkin = ben;
  girdi.uygula();
  // dokunmatikte tek kumanda: yerel oyuncunun koltuğu
  const dk = $('dokunmatik'); dk.classList.add('tek'); dk.classList.remove('iki');
  $('hud-ad').textContent = `${bolum + 1}. ${t.ad}`;
  $('hud-iksir').hidden = true;
  sahneKur();
  $('hud-can').hidden = world.canEnCok <= 1;
  canCiz(world.canEnCok);
  $('tus-sonraki').hidden = true;
  $('tus-bitis-lobi').hidden = false;
  $('tus-bitis-bolumler').hidden = true;
  $('tus-ayril').hidden = false;
  const h = $('hud-canli');
  h.hidden = false;
  const oda = cevrimici.ag.oda;
  h.textContent = cevrimici.ag.ping > 0 ? `${cevrimici.ag.ping} ms` : '…';
  h.title = oda ? `Oda ${oda.kod} · ${oda.oyuncular.map((o) => o.ad).join(' & ')}` : 'Çevrimiçi';
  goster(null);
  cevrimici.oyunKur(world);
  dongu.baslat();
  const rol = ben === 0 ? "Kor'sun" : "Damla'sın";
  document.querySelector<HTMLElement>('#bitis h2')!.textContent = 'Bölüm tamamlandı!';
  bildir(`Çevrimiçi: sen ${rol}. Arkadaşınla birlikte kapıya ulaşın.`, 2400);
}

/** can göstergesini dolu kalplerle çiz (3 canlı bölümlerde başlangıçta görünür) */
function canCiz(n: number): void {
  const k = $('hud-can');
  k.hidden = n <= 1;
  let html = '';
  for (let i = 0; i < n; i++) html += `<i><svg viewBox="0 0 24 24"><use href="#i-kalp" /></svg></i>`;
  k.innerHTML = html;
}

function duraklat(): void {
  if (!aktifBolum() || !$('menu').hidden || !$('bitis').hidden) return;
  if ($('duraklat').hidden) {
    dongu.durdur(); girdi.sifirla(); goster('duraklat');
    $('duraklat-aciklama').textContent = 'Kor ile Damla seni bekliyor.';
  } else { goster(null); dongu.baslat(); }
}
girdi.onDuraklat = duraklat;
girdi.onYeniden = () => { if (aktifBolum() && $('menu').hidden) { world.sifirla(); sahne?.yenidenBasla(); if (!$('duraklat').hidden || !$('bitis').hidden) { goster(null); dongu.baslat(); } } };
$('tus-duraklat').addEventListener('click', duraklat);
$('tus-devam').addEventListener('click', duraklat);
$('tus-bastan').addEventListener('click', () => {
  if (cevrimici.oyunda) { cevrimici.yenidenIste(); return; }
  world.sifirla(); sahne?.yenidenBasla(); goster(null); dongu.baslat();
});
const menuyeDon = () => {
  dongu.durdur();
  if (testNo >= 0) {
    testNo = -1;
    menuKur('test'); goster('menu');
    return;
  }
  if (ozelBolum) {
    ozelBolum = null;
    goster('menu');
    atolye?.testBitti(false);
    return;
  }
  menuKur(); goster('menu');
};
$('tus-bolumler').addEventListener('click', menuyeDon);
$('tus-bitis-bolumler').addEventListener('click', menuyeDon);
$('tus-ayril').addEventListener('click', () => { dongu.durdur(); cevrimici.ayril(); menuKur('canli'); goster('menu'); });
$('tus-bitis-lobi').addEventListener('click', () => { dongu.durdur(); cevrimici.lobiyeDon(); menuKur('canli'); goster('menu'); });
// Ayarlar sekmesindeki bölüm eylemleri
$('ayar-yeniden').addEventListener('click', () => { if (!aktifBolum()) return; const b = ozelBolum; world.sifirla(); sahne?.yenidenBasla(); if (b) baslatOzel(b); else baslat(bolumNo); });
$('ayar-menu').addEventListener('click', () => { dongu.durdur(); menuKur('ana'); goster('menu'); });
$('tus-tekrar').addEventListener('click', () => { if (testNo >= 0) { baslatTest(testNo); return; } const b = ozelBolum; if (b) baslatOzel(b); else baslat(bolumNo); });
$('tus-sonraki').addEventListener('click', () => { if (testNo >= 0) { baslatTest(Math.min(TEST_BOLUMLERI.length - 1, testNo + 1)); return; } baslat(Math.min(BOLUMLER.length - 1, bolumNo + 1)); });
let sonGizli = document.hidden;
const gorunurlukUygula = (): void => {
  if (document.hidden === sonGizli) return;
  sonGizli = document.hidden;
  if (cevrimici.oyunda) {
    // çevrimiçi: sekme gizlenince karşı tarafa mola bildir; iki oyun da bekler
    if (document.hidden) { molaGonder(true); dongu.durdur(); }
    else {
      molaGonder(false);
      if ($('menu').hidden && $('bitis').hidden) dongu.baslat();
    }
    return;
  }
  if (document.hidden && $('duraklat').hidden && $('menu').hidden && $('bitis').hidden && aktifBolum() && !OLC) duraklat();
};
document.addEventListener('visibilitychange', gorunurlukUygula);
// görünürlük olayı gelmeyen ortamlar (bazı gömülü tarayıcılar) ve örtülü pencere:
// kare gelmiyorsa 1,5 sn sonra karşı tarafa bekle bildir; kareler dönünce devam.
window.setInterval(() => {
  if (!cevrimici.oyunda || !dongu.calisiyor) return;
  if (document.hidden) { molaGonder(true); return; }
  const gecen = performance.now() - sonKare;
  if (gecen > 1500) molaGonder(true);
  else if (gecen < 1000) molaGonder(false);
}, 1000);
// dokunmatik ilk dokunuşta kumanda görünür
window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !girdi.dokunmatikVar) { girdi.dokunmatikVar = true; if ($('menu').hidden && $('duraklat').hidden && $('bitis').hidden) $('dokunmatik').hidden = false; } }, { passive: true });

/* ---------- bölüm atölyesi ---------- */
atolye = new Atolye({
  oyna: (b) => baslatOzel(b),
  disari: () => { if (!ozelBolum) { menuKur(); goster('menu'); } },
});
$('tus-atolye').addEventListener('click', () => { dongu.durdur(); girdi.sifirla(); atolye?.ac(); });

/* ---------- tam ekran ---------- */
type TamEkranBelge = Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void };
type TamEkranOge = HTMLElement & { webkitRequestFullscreen?: () => void };
const kokOge = $('kok') as TamEkranOge;
const tamEkrandaMi = () => !!(document.fullscreenElement || (document as TamEkranBelge).webkitFullscreenElement);
const tamEkranVar = !!(kokOge.requestFullscreen || kokOge.webkitRequestFullscreen);
async function tamEkran(): Promise<void> {
  try {
    if (tamEkrandaMi()) { if (document.exitFullscreen) await document.exitFullscreen(); else (document as TamEkranBelge).webkitExitFullscreen?.(); return; }
    if (kokOge.requestFullscreen) await kokOge.requestFullscreen({ navigationUI: 'hide' }); else kokOge.webkitRequestFullscreen?.();
    // telefonda yatay kilitle (destekleyen tarayıcılarda)
    await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape').catch(() => undefined);
  } catch { bildir('Bu tarayıcı tam ekranı desteklemiyor', 1600); }
}
for (const id of ['tus-tamekran', 'tus-tamekran-menu']) { const b = $(id); b.hidden = !tamEkranVar; b.addEventListener('click', () => { void tamEkran(); }); }
const tamEkranSimge = () => {
  const acik = tamEkrandaMi();
  for (const id of ['tus-tamekran', 'tus-tamekran-menu']) $(id).classList.toggle('acik', acik);
  // tam ekranda 16:9'a sıkışma: çerçeve ekranı kaplar, kamera görünen alanı doldurur
  document.body.classList.toggle('tam-ekran', acik);
  boyutGuncelle();
};
document.addEventListener('fullscreenchange', tamEkranSimge);
document.addEventListener('webkitfullscreenchange', tamEkranSimge);
// sürüklenen/multiple fullscreen API'si olmayan tarayıcı: ekran dolduysa aynı sınıf
window.addEventListener('resize', () => {
  if (tamEkrandaMi()) document.body.classList.add('tam-ekran');
}, { passive: true });
window.addEventListener('keydown', (e) => { if ((e.key === 'f' || e.key === 'F') && !e.repeat && !(e.target instanceof HTMLInputElement)) void tamEkran(); });

/* ---------- boyut ---------- */
let boyutZaman = 0;
/** çerçeve ölçüsünü çiziciye ve sahneye uygular (ResizeObserver ve tam ekran geçişi ortak kullanır) */
function boyutGuncelle(): void {
  const r = cerceve.getBoundingClientRect();
  if (!app.renderer || r.width < 2 || r.height < 2) return;
  app.renderer.resize(r.width, r.height, dpr());
  sahne?.boyut(r.width, r.height);
  kumandaPayi();
  // ölçek belirgin değiştiyse (döndürme, tam ekran) dokular yeni çözünürlükte yeniden pişirilir
  clearTimeout(boyutZaman);
  boyutZaman = window.setTimeout(() => { if (sahne && Math.abs(gerekenOlcek() / bakerOlcek - 1) > 0.12) sahneKur(); }, 250);
  if (sahne && !dongu.calisiyor) { sahne.ciz(1, 0); app.renderer.render(app.stage); }
}
new ResizeObserver(boyutGuncelle).observe(cerceve);
// WebGL bağlamı tam ekran/döndürmede kaybolursa sahne yeniden kurulur (mobilde karakterler görünmez kalmasın)
tuval.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (!sahne || OLC) return; window.setTimeout(() => { if (sahne) sahneKur(); }, 60); });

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
  menuKur('ana');
  goster('menu');
  // hata ayıklama kancası (yalnız ?debug): çevrimiçi eşleme ve benzetim durumu
  if (sorgu.has('debug')) (window as unknown as { __at2: unknown }).__at2 = { world, cevrimici, dongu, girdi, get bolumNo() { return bolumNo; } };
}
ac().catch((e) => { $('yukleniyor').innerHTML = '<p style="padding:20px;text-align:center">Bu tarayıcıda WebGL / WebGPU açılamadı. Donanım hızlandırmayı açıp yeniden deneyin.</p>'; console.error(e); });
