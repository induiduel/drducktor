/**
 * Göz Kararı — özgün simge eşleme refleks oyunu, 2–8 oyuncu, aynı anda oynanır.
 *  - Deste: 7. mertebeden sonlu projektif düzlem → 57 kart, her kartta 8 simge; HER İKİ KART TAM BİR ortak simge paylaşır.
 *  - Başta herkese bir kart (kendi yığınının üstü), kalan kartlar ortadaki desteye. Ortada bir kart açıktır.
 *  - Herkes aynı anda kendi üst kartıyla ortadaki kartın ortak simgesine dokunur. Sunucu doğrular; ilk doğru dokunan
 *    ortadaki kartı alır (kartı yığınının yeni üstü olur, +1 puan) ve sıradaki kart açılır.
 *  - Yanlış dokunuş: 1 saniye kilit. Eski karta (başkası aldıktan sonra) gelen dokunuş yok sayılır.
 *  - Bir kartı 25 saniyede kimse bulamazsa kart desteden atılır. Deste bitince en çok kart toplayan kazanır.
 * Saat: hamlelere sunucu `z` (ms) basar (`sureSonu` olduğu için). Botlar kart açılınca zorluğa göre gecikmeyle dokunur.
 * Durum düz JSON; `uygula` girdiyi değiştirmez.
 */
import type { ElSonuc, Motor, OdaAyar, Olay, Rng, Takim } from '../tipler';

export const GK_MERTEBE = 7;
export const GK_KILIT_MS = 1000;
export const GK_KART_SURE = 25_000;

/** 57 özgün simge (emoji); dizin = simge kimliği */
export const GK_SIMGELER = [
  '🍎', '🍌', '🍇', '🍉', '🍓', '🍒', '🍋', '🥕', '🌽', '🍄', '🌵', '🌲', '🌻', '🌹', '🍀', '🍁', '⭐', '🌙', '☀️',
  '⚡', '❄️', '🔥', '💧', '🌈', '☁️', '🐶', '🐱', '🐭', '🐰', '🦊', '🐻', '🐼', '🐸', '🐵', '🐔', '🐧', '🐢', '🐙',
  '🐟', '🦋', '🐞', '🐝', '⚽', '🏀', '🎈', '🎁', '🔑', '🔔', '⏰', '✏️', '📚', '🎸', '🚲', '🚗', '✈️', '⚓', '💡',
] as const;
export const GK_SIMGE_AD = [
  'elma', 'muz', 'üzüm', 'karpuz', 'çilek', 'kiraz', 'limon', 'havuç', 'mısır', 'mantar', 'kaktüs', 'çam', 'ayçiçeği', 'gül', 'yonca', 'yaprak', 'yıldız', 'ay', 'güneş',
  'şimşek', 'kar tanesi', 'ateş', 'damla', 'gökkuşağı', 'bulut', 'köpek', 'kedi', 'fare', 'tavşan', 'tilki', 'ayı', 'panda', 'kurbağa', 'maymun', 'tavuk', 'penguen', 'kaplumbağa', 'ahtapot',
  'balık', 'kelebek', 'uğur böceği', 'arı', 'top', 'basketbol', 'balon', 'hediye', 'anahtar', 'zil', 'saat', 'kalem', 'kitap', 'gitar', 'bisiklet', 'araba', 'uçak', 'çapa', 'ampul',
] as const;

/** Projektif düzlem destesi: kart → 8 simge kimliği */
export function gkDeste(n = GK_MERTEBE): number[][] {
  const kartlar: number[][] = [];
  const nokta = (x: number, y: number) => x * n + y;
  const egim = (m: number) => n * n + m;
  const sonsuz = n * n + n;
  for (let m = 0; m < n; m++) for (let b = 0; b < n; b++) kartlar.push([...Array.from({ length: n }, (_, x) => nokta(x, (m * x + b) % n)), egim(m)]);
  for (let c = 0; c < n; c++) kartlar.push([...Array.from({ length: n }, (_, y) => nokta(c, y)), sonsuz]);
  kartlar.push([...Array.from({ length: n }, (_, m) => egim(m)), sonsuz]);
  return kartlar;
}
const DESTE = gkDeste();
/** Kart kimliği → simgeler */
export const gkKart = (id: number): number[] => DESTE[id] ?? [];
export const gkOrtak = (a: number, b: number): number => { const s = new Set(gkKart(b)); return gkKart(a).find((x) => s.has(x)) ?? -1; };

export type GkHamle = { t: 'dokun'; s: number; k: number; z?: number } | { t: 'sureBitti'; z?: number };

export interface GkOyuncuGorunum { id: string; ust: number; sayi: number; kilit: number }
export interface GkGorunum {
  tur: 'gozkarari';
  sira: null;
  orta: number | null;
  kalan: number;
  oyuncular: GkOyuncuGorunum[];
  /** Kart açılış anı ve son anı (sunucu saati) */
  basZ: number;
  bitis: number;
  son: { o: string | null; s: number; kart: number } | null;
  bitti: boolean;
}

export interface GkDurum {
  tur: 'gozkarari';
  oyuncular: string[];
  deste: number[];
  orta: number | null;
  ust: Record<string, number>;
  sayi: Record<string, number>;
  kilit: Record<string, number>;
  basZ: number;
  bitis: number;
  /** Bot → bu kartta dokunacağı an (ms, kart açılışından sonra) */
  botSure: Record<string, number>;
  botlar: string[];
  zorluk: 'kolay' | 'orta' | 'zor';
  son: { o: string | null; s: number; kart: number } | null;
  sonuc: ElSonuc | null;
}

const rs = (rng: Rng, n: number): number => { const x = Math.floor(rng() * n); return x >= 0 && x < n ? x : 0; };
const kopya = (d: GkDurum): GkDurum => JSON.parse(JSON.stringify(d));
const BOT_ARALIK: Record<GkDurum['zorluk'], [number, number]> = { kolay: [4200, 7500], orta: [2600, 4800], zor: [1400, 2800] };

function kartAc(d: GkDurum, simdi: number, rng: Rng): void {
  d.orta = d.deste.length ? d.deste.shift()! : null;
  d.basZ = simdi; d.bitis = simdi + GK_KART_SURE;
  const [a, b] = BOT_ARALIK[d.zorluk];
  d.botSure = Object.fromEntries(d.botlar.map((id) => [id, a + Math.floor(rng() * (b - a))]));
}

function bitir(d: GkDurum): void {
  const en = Math.max(...d.oyuncular.map((id) => d.sayi[id]));
  const satirlar = d.oyuncular.map((id) => ({ id, puan: d.sayi[id], kalan: 0, kazandi: d.sayi[id] === en, cezalar: [], aciklama: `${d.sayi[id]} kart topladı` }));
  d.sonuc = { neden: 'bitti', kazananlar: satirlar.filter((s) => s.kazandi).map((s) => s.id), satirlar };
}

function elBaslat(g: { oyuncular: { id: string; takim?: Takim; bot?: boolean }[]; elNo: number; baslayan: number; rng: Rng; ayar?: Partial<OdaAyar> }): GkDurum {
  const oyuncular = g.oyuncular.map((o) => o.id);
  if (oyuncular.length < 2 || oyuncular.length > 8 || new Set(oyuncular).size !== oyuncular.length) throw new Error('Göz Kararı 2–8 oyuncuyla oynanır.');
  const deste = DESTE.map((_, i) => i);
  for (let i = deste.length - 1; i > 0; i--) { const j = rs(g.rng, i + 1); [deste[i], deste[j]] = [deste[j], deste[i]]; }
  const z = (g.ayar as { botZorluk?: string } | undefined)?.botZorluk;
  const d: GkDurum = {
    tur: 'gozkarari', oyuncular, deste, orta: null, ust: {}, sayi: {}, kilit: {}, basZ: 0, bitis: 0, botSure: {},
    botlar: g.oyuncular.filter((o) => o.bot).map((o) => o.id), zorluk: z === 'kolay' || z === 'zor' ? z : 'orta', son: null, sonuc: null,
  };
  for (const id of oyuncular) { d.ust[id] = d.deste.shift()!; d.sayi[id] = 0; d.kilit[id] = 0; }
  kartAc(d, Date.now(), g.rng);
  return d;
}

function uygula(durum: unknown, oyuncu: string, hamle: unknown, rng: Rng): { durum: unknown; olaylar: Olay[] } | { hata: string } {
  const d0 = durum as GkDurum;
  if (!d0 || d0.tur !== 'gozkarari') return { hata: 'Geçersiz durum.' };
  if (d0.sonuc) return { hata: 'Oyun bitti.' };
  if (!d0.oyuncular.includes(oyuncu)) return { hata: 'Bu masada oyuncu değilsin.' };
  const h = hamle as Partial<GkHamle> | null;
  if (!h || typeof h.t !== 'string') return { hata: 'Geçersiz hamle.' };
  const simdi = typeof h.z === 'number' ? h.z : Date.now();
  const d = kopya(d0);
  const olaylar: Olay[] = [];
  if (h.t === 'sureBitti') {
    if (simdi < d.bitis || d.orta == null) return { hata: 'Süre bitmedi.' };
    const s = d.orta;
    olaylar.push({ t: 'gkSure', kart: s });
    d.son = { o: null, s: -1, kart: s };
    kartAc(d, simdi, rng);
    if (d.orta == null) { bitir(d); olaylar.push({ t: 'elBitti' }); }
    return { durum: d, olaylar };
  }
  if (h.t !== 'dokun') return { hata: 'Bir simgeye dokun.' };
  const { s, k } = h as { s: unknown; k: unknown };
  if (typeof s !== 'number' || !Number.isInteger(s) || typeof k !== 'number') return { hata: 'Geçersiz dokunuş.' };
  if (d.orta == null || k !== d.orta) return { hata: 'Geç kaldın: kartı başkası aldı.' };
  if (simdi < d.kilit[oyuncu]) return { hata: 'Yanlış dokunuştan sonra kısa bekleme.' };
  const dogru = gkOrtak(d.ust[oyuncu], d.orta);
  if (s !== dogru) {
    d.kilit[oyuncu] = simdi + GK_KILIT_MS;
    olaylar.push({ t: 'gkYanlis', o: oyuncu, kime: oyuncu, kilit: d.kilit[oyuncu] });
    return { durum: d, olaylar };
  }
  const kart = d.orta;
  d.ust[oyuncu] = kart;
  d.sayi[oyuncu]++;
  d.son = { o: oyuncu, s, kart };
  olaylar.push({ t: 'gkAldi', o: oyuncu, s, kart });
  kartAc(d, simdi, rng);
  if (d.orta == null) { bitir(d); olaylar.push({ t: 'elBitti' }); }
  return { durum: d, olaylar };
}

function gorunum(durum: unknown, _bakan: string | null): GkGorunum {
  const d = durum as GkDurum;
  return {
    tur: 'gozkarari', sira: null, orta: d.orta, kalan: d.deste.length,
    oyuncular: d.oyuncular.map((id) => ({ id, ust: d.ust[id], sayi: d.sayi[id], kilit: d.kilit[id] })),
    basZ: d.basZ, bitis: d.bitis, son: d.son ? { ...d.son } : null, bitti: !!d.sonuc,
  };
}

function botHamle(durum: unknown, bot: string, _rng: Rng): GkHamle | null {
  const d = durum as GkDurum;
  if (d.sonuc || d.orta == null || !d.oyuncular.includes(bot)) return null;
  const t = d.botSure[bot];
  if (t == null || Date.now() < d.basZ + t) return null;
  return { t: 'dokun', s: gkOrtak(d.ust[bot], d.orta), k: d.orta };
}

export const gozKarariMotor: Motor = {
  tur: 'gozkarari',
  min: 2,
  max: 8,
  elBaslat,
  uygula,
  gorunum: gorunum as unknown as Motor['gorunum'],
  botHamle,
  botZamani(durum) {
    const d = durum as GkDurum;
    if (d.sonuc || d.orta == null) return null;
    const l = Object.values(d.botSure).map((t) => d.basZ + t).filter((z) => z > Date.now());
    return l.length ? Math.min(...l) : null;
  },
  sonuc: (durum) => (durum as GkDurum).sonuc,
  sureSonu(durum) { const d = durum as GkDurum; return d.sonuc ? null : d.bitis; },
  saatKaydir(durum, ms) { const d = kopya(durum as GkDurum); d.basZ += ms; d.bitis += ms; for (const id of d.oyuncular) if (d.kilit[id]) d.kilit[id] += ms; return d; },
};
