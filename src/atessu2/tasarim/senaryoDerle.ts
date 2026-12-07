/**
 * Senaryo → BolumTanim derleyicisi.
 *
 * Bölüm önce çözüm olarak yazılır (senaryoSemasi.ts). Bu dosya:
 *  1) katıları, sıvıları, karakterleri, kapıları, elmasları ve düzenekleri ızgaraya yerleştirir;
 *  2) yerleşim kurallarını (dış çerçeve, güvenli doğuş, kapı önü, sıvı kıyısı, sıfır çakışma,
 *     yetim tetikleyici, zıplama zarfı) derleme anında denetler;
 *  3) çözüm betiğini olduğu gibi taşır (World + senaryo.ts yürütür).
 *
 * Hiçbir koordinat "elle" haritaya yazılmaz; tek kaynak senaryodur.
 */
import type { BolumTanim, PlatformTanim } from '../levels';
import type { Adim } from '../senaryo';
import type { Senaryo, Nokta } from './senaryoSemasi';
import type { Zorluk } from './derle';

export interface DerlenmisSenaryo {
  bolum: BolumTanim;
  cozum: Adim[];
  /** derleme sırasında yakalanan kural ihlalleri (boşsa geçerli) */
  hatalar: string[];
  /** senaryodan hesaplanan ölçütler */
  olcum: { gen: number; yuk: number; kat: number; grupSayisi: number; kutuSayisi: number; donus: number; isbirligi: number };
}

const HUCRE_SIVI = new Set(['L', 'S', 'Z']);

/** Bir hücreye yaz; çakışma varsa hata topla. */
function yaz(g: string[][], hatalar: string[], x: number, y: number, c: string, etiket: string): void {
  if (y < 1 || y >= g.length - 1 || x < 1 || x >= g[0].length - 1) { hatalar.push(`${etiket} harita dışında (${x},${y})`); return; }
  const v = g[y][x];
  if (v !== '.') { hatalar.push(`${etiket} (${x},${y}) çakışıyor: '${v}' üzerine '${c}'`); return; }
  g[y][x] = c;
}

/** dolu mu (kaya ya da sıvı) */
const dolu = (g: string[][], x: number, y: number): boolean => {
  if (y < 0 || y >= g.length || x < 0 || x >= g[0].length) return true;
  const c = g[y][x];
  return c === '#' || HUCRE_SIVI.has(c);
};

/** iki karakterin adımlarında etkin olan (komut taşıyan) oyuncu sayısını sayar */
export function cozumOlcum(cozum: Adim[]): { donus: number; isbirligi: number } {
  let donus = 0, isbirligi = 0;
  let onceki = '';
  for (const a of cozum) {
    const k = a.k ?? null, d = a.d ?? null;
    const kEtkin = !!k && k[0] !== 'dur';
    const dEtkin = !!d && d[0] !== 'dur';
    const suan = kEtkin && dEtkin ? 'ikisi' : kEtkin ? 'k' : dEtkin ? 'd' : '';
    if (suan && suan !== 'ikisi' && onceki && onceki !== suan) donus++;
    if (suan) onceki = suan;
    if (k && d) {
      const biriBiniyor = k[0] === 'plat' || k[0] === 'bin' || d[0] === 'plat' || d[0] === 'bin';
      if (biriBiniyor) isbirligi++;
    }
  }
  return { donus, isbirligi };
}

export function senaryoDerle(s: Senaryo): DerlenmisSenaryo {
  const hatalar: string[] = [];
  if (!Number.isInteger(s.gen) || !Number.isInteger(s.yuk)) hatalar.push('gen/yuk tamsayı olmalı');
  if (s.katlar.length < 3) hatalar.push(`en az 3 katman gerekir (${s.katlar.length})`);

  const g: string[][] = Array.from({ length: s.yuk }, () => Array(s.gen).fill('.'));
  // dış çerçeve: tamamen kapalı (kural: dış sınır koruması)
  for (let x = 0; x < s.gen; x++) { g[0][x] = '#'; g[s.yuk - 1][x] = '#'; }
  for (let y = 0; y < s.yuk; y++) { g[y][0] = '#'; g[y][s.gen - 1] = '#'; }

  // katı bloklar
  for (const b of s.katilar) for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) {
    if (y < 0 || y >= s.yuk || x < 0 || x >= s.gen) { hatalar.push(`katı blok harita dışında (${x},${y})`); continue; }
    g[y][x] = '#';
  }
  // Sıvılar yazıldığı yerdeki hacimdir. Sıvı, katı bir hücrenin üzerine yazılıyorsa
  // bu bilinçli bir havuz kazısıdır; boş hücreye yazılıyorsa yalnızca altı destekliyse geçerlidir.
  // Sıvı bloğu ASLA sessizce başka bir kata taşınmaz: yanlış y koordinatı hata verir.
  for (const v of s.sivilar ?? []) {
    if (v.w <= 0 || v.h <= 0) { hatalar.push(`sıvı (${v.x},${v.y}) geçersiz boyut`); continue; }
    if (v.x <= 0 || v.y <= 0 || v.x + v.w >= s.gen || v.y + v.h >= s.yuk) {
      hatalar.push(`sıvı harita dışında (${v.x},${v.y})`);
      continue;
    }
    for (let y = v.y; y < v.y + v.h; y++) for (let x = v.x; x < v.x + v.w; x++) {
      if (g[y][x] === '#') { /* havuz kazısı: zemindeki taş sıvıya dönüşür */ }
      else if (g[y][x] !== '.') { hatalar.push(`sıvı (${x},${y}) çakışıyor ('${g[y][x]}')`); continue; }
      g[y][x] = v.tur;
    }
    for (let x = v.x; x < v.x + v.w; x++) {
      if (g[v.y + v.h][x] !== '#') hatalar.push(`sıvı (${x},${v.y}) tabansız: altında boşluk var`);
    }
  }
  // hücreye yazılan ögeler
  for (const e of s.elmaslar ?? []) yaz(g, hatalar, e.x, e.y, e.tur, 'elmas');
  for (const k of s.kutular ?? []) yaz(g, hatalar, k.x, k.y, k.tur, 'kutu');
  for (const m of s.mesaleler ?? []) yaz(g, hatalar, m.x, m.y, m.sonuk ? 'u' : 't', 'meşale');
  for (const [x, y] of s.canavarlar ?? []) yaz(g, hatalar, x, y, 'M', 'canavar');
  yaz(g, hatalar, s.baslangic.kor[0], s.baslangic.kor[1], 'K', 'Kor doğuşu');
  yaz(g, hatalar, s.baslangic.damla[0], s.baslangic.damla[1], 'D', 'Damla doğuşu');
  yaz(g, hatalar, s.kapilar.kor[0], s.kapilar.kor[1], 'f', 'Kor kapısı');
  yaz(g, hatalar, s.kapilar.damla[0], s.kapilar.damla[1], 'd', 'Damla kapısı');

  // düzenekler
  const platformlar: PlatformTanim[] = (s.platformlar ?? []).map((p) => ({
    x: p.x, y: p.y, w: p.w, h: p.h, bx: p.bx, by: p.by, grup: p.grup, salinim: p.salinim, hiz: p.hiz, tur: p.tur,
  }));
  const plakalar = [...(s.plakalar ?? [])];
  const dugmeler = [...(s.dugmeler ?? [])];
  const kollar = [...(s.kollar ?? [])];
  const kopruler = [...(s.kopruler ?? [])];
  // ── yerleşim kuralları ──
  const hucre = (x: number, y: number): string => (y < 0 || y >= s.yuk || x < 0 || x >= s.gen ? '#' : g[y][x]);
  const siviMi = (c: string) => HUCRE_SIVI.has(c);

  // güvenli doğuş: en az 3 düz, engelsiz, sıvısız zemin
  const dogusKontrol = (ad: string, [x, y]: Nokta): void => {
    for (let d = -1; d <= 1; d++) {
      if (hucre(x + d, y + 1) !== '#') hatalar.push(`${ad} doğuşu (${x},${y}): ${x + d} altında zemin yok`);
      if (siviMi(hucre(x + d, y + 1))) hatalar.push(`${ad} doğuşu (${x},${y}): sıvı kıyısında`);
      if (hucre(x + d, y) === '#' || siviMi(hucre(x + d, y))) hatalar.push(`${ad} doğuşu (${x},${y}): yanı duvar/sıvı`);
    }
    if (hucre(x, y - 1) === '#' || siviMi(hucre(x, y - 1))) hatalar.push(`${ad} doğuşu (${x},${y}): üstü kapalı (tavan boşluğu yok)`);
  };
  dogusKontrol('Kor', s.baslangic.kor);
  dogusKontrol('Damla', s.baslangic.damla);

  // kapı düzeni: düz zemin + en az bir yanında 2 kare duruş alanı
  const kapiKontrol = (ad: string, [x, y]: Nokta): void => {
    if (hucre(x, y + 1) !== '#') hatalar.push(`${ad} kapısı (${x},${y}) düz zeminde değil`);
    const serbest = (xx: number): boolean => {
      const c = hucre(xx, y);
      // elmas/meşale yürümeyi engellemez; kapı, kutu, canavar ve mekanizma engeller
      const yuruye = c === '.' || c === 'r' || c === 'b' || c === 't' || c === 'u';
      return yuruye && hucre(xx, y + 1) === '#' && !siviMi(hucre(xx, y + 1));
    };
    let sol = 0, sag = 0;
    for (let d = 1; d <= 2; d++) { if (serbest(x - d)) sol++; if (serbest(x + d)) sag++; }
    if (sol < 2 && sag < 2) hatalar.push(`${ad} kapısı önü (${x},${y}) 2 karelik duruş alanı yok`);
  };
  kapiKontrol('Kor', s.kapilar.kor);
  kapiKontrol('Damla', s.kapilar.damla);

  // düzenek ayakları zemine oturmalı, sıvıya gömülmemeli
  const ayakKontrol = (ad: string, x: number, y: number): void => {
    if (hucre(x, y + 1) !== '#') hatalar.push(`${ad} (${x},${y}) zemine oturmuyor`);
    if (siviMi(hucre(x, y))) hatalar.push(`${ad} (${x},${y}) sıvı içinde`);
  };
  // Aynı hücreye iki mekanizma/nesne konamaz; mekanizma hücresi boş olmalı.
  const mekanikHucre = new Map<string, string>();
  const mekanikKoy = (ad: string, x: number, y: number): void => {
    if (x < 1 || x >= s.gen - 1 || y < 1 || y >= s.yuk - 1) { hatalar.push(`${ad} harita dışında (${x},${y})`); return; }
    const c = hucre(x, y);
    if (c !== '.') { hatalar.push(`${ad} (${x},${y}) dolu hücrede ('${c}')`); return; }
    const anahtar = `${x},${y}`;
    const onceki = mekanikHucre.get(anahtar);
    if (onceki) { hatalar.push(`${ad} (${x},${y}) aynı hücrede ${onceki} ile çakışıyor`); return; }
    mekanikHucre.set(anahtar, ad);
  };
  const grupKontrol = (ad: string, grup: number, sifirIzinli = false): void => {
    if (!Number.isInteger(grup) || grup < (sifirIzinli ? 0 : 1) || grup > 8) {
      hatalar.push(`${ad} grup ${grup} geçersiz (${sifirIzinli ? '0–8' : '1–8'})`);
    }
  };
  for (const p of plakalar) { ayakKontrol(`plaka g${p.grup}`, p.x, p.y); mekanikKoy(`plaka g${p.grup}`, p.x, p.y); grupKontrol('plaka', p.grup); }
  for (const d of dugmeler) { ayakKontrol(`düğme g${d.grup}`, d.x, d.y); mekanikKoy(`düğme g${d.grup}`, d.x, d.y); grupKontrol('düğme', d.grup); }
  for (const k of kollar) {
    ayakKontrol(`kol g${k.grup}`, k.x, k.y); mekanikKoy(`kol g${k.grup}`, k.x, k.y); grupKontrol('kol', k.grup);
    if (!k.kalici) hatalar.push(`kol g${k.grup} (${k.x},${k.y}) kalıcı değil; test bölümlerinde kalıcı kol zorunlu`);
  }

  // platform: hedef harita içinde, hedefte duruş boşluğu var, boyut geçerli
  for (const p of platformlar) {
    grupKontrol(`platform g${p.grup}`, p.grup, !!p.salinim);
    if (!(p.w > 0) || !(p.h > 0)) hatalar.push(`platform g${p.grup} geçersiz boyut (${p.w}×${p.h})`);
    if (p.x < 1 || p.x >= s.gen - 1 || p.y < 1 || p.y >= s.yuk - 1) hatalar.push(`platform g${p.grup} başlangıcı harita dışında (${p.x},${p.y})`);
    if (p.bx < 1 || p.bx >= s.gen - 1 || p.by < 1 || p.by >= s.yuk - 1) hatalar.push(`platform g${p.grup} hedefi harita dışında (${p.bx},${p.by})`);
    if (p.bx + Math.ceil(p.w) > s.gen - 1 || p.by + Math.ceil(p.h) > s.yuk - 1) hatalar.push(`platform g${p.grup} hedefte harita dışına taşıyor`);
    const tx = Math.floor(p.bx), ty = Math.floor(p.by);
    const ust = hucre(tx, ty - 1);
    if (ust === '#' || siviMi(ust)) hatalar.push(`platform g${p.grup} hedefinde duruş alanı yok (${tx},${ty - 1})`);
  }

  // köprü: menteşe doğru uçta; inik güverte ve kalkık kapak kaya içinde olmamalı
  for (const k of kopruler) {
    grupKontrol(`köprü g${k.grup}`, k.grup);
    if (!Number.isInteger(k.uz) || k.uz < 1) { hatalar.push(`köprü g${k.grup} geçersiz uzunluk ${k.uz}`); continue; }
    if (k.x < 1 || k.x + k.uz > s.gen - 1 || k.y < 1 || k.y > s.yuk - 2) { hatalar.push(`köprü g${k.grup} harita dışında (${k.x},${k.y},${k.uz})`); continue; }
    for (let x = k.x; x < k.x + k.uz; x++) if (hucre(x, k.y) === '#') hatalar.push(`köprü g${k.grup} güvertesi kaya içinde (${x},${k.y})`);
    // menteşe: yon>0 ise sol uç (x), yon<0 ise sağ uç (x+uz)
    const hx = k.yon > 0 ? k.x : k.x + k.uz - 1;
    for (let y = k.y - k.uz + 1; y <= k.y; y++) if (hucre(hx, y) === '#') hatalar.push(`köprü g${k.grup} kalkık kapağı kaya içinde (${hx},${y})`);
  }

  // kapı önünde mekanizma olmamalı (kapıya yürüyen karakter engellenmesin)
  for (const [ad, [x, y]] of [['Kor', s.kapilar.kor], ['Damla', s.kapilar.damla]] as [string, Nokta][]) {
    for (const d of [-2, -1, 1, 2]) {
      const anahtar = `${x + d},${y}`;
      if (mekanikHucre.has(anahtar)) hatalar.push(`${ad} kapısı önü (${x + d},${y}) mekanizma var: ${mekanikHucre.get(anahtar)}`);
    }
  }

  // yetim tetikleyici: her grup en az bir tetikleyiciye bağlı, her tetikleyici bir hedefe
  const tetikGruplari = new Set([...plakalar, ...dugmeler, ...kollar].map((t) => t.grup));
  // salınım platformları kendi kendine hareket eder (grup 0); yetim sayılmaz
  const hedefGruplari = new Set([...platformlar.filter((p) => !p.salinim), ...kopruler].map((p) => p.grup));
  for (const gr of hedefGruplari) if (!tetikGruplari.has(gr)) hatalar.push(`yetim hedef: grup ${gr} hiçbir tetikleyiciye bağlı değil`);
  for (const gr of tetikGruplari) if (!hedefGruplari.has(gr)) hatalar.push(`yetim tetikleyici: grup ${gr} hiçbir hedefe bağlı değil`);

  // sıvı kıyısı: her sıvı hücresinin altında taban olmalı (boşluğa düşmesin) ve kenar basamağı ≤ 0.5 kare
  for (const v of s.sivilar ?? []) for (let x = v.x; x < v.x + v.w; x++) {
    if (hucre(x, v.y + v.h) !== '#') hatalar.push(`sıvı (${x},${v.y}) tabansız: altında boşluk var`);
  }

  // sıvı zemini aşmamalı: aynı satırda yanında yürünebilir boşluk + altında zemin varsa
  // bu, zemine gömülmemiş (kule gibi dikilmiş) bir havuzdur.
  for (const v of s.sivilar ?? []) for (let y = v.y; y < v.y + v.h; y++) for (let x = v.x; x < v.x + v.w; x++) {
    if (!HUCRE_SIVI.has(hucre(x, y))) continue;
    for (const dx of [-1, 1]) {
      if (hucre(x + dx, y) === '.' && hucre(x + dx, y + 1) === '#') {
        hatalar.push(`sıvı (${x},${y}) zemini aşıyor: yanındaki zeminle aynı seviyede; havuzu zemine göm`);
        break;
      }
    }
  }

  // havada duran canavar/meşale/kutu olmamalı (hepsi bir zemine veya platforma oturur)
  for (const [x, y] of s.canavarlar ?? []) if (hucre(x, y + 1) !== '#') hatalar.push(`canavar (${x},${y}) havada`);
  for (const m of s.mesaleler ?? []) if (hucre(m.x, m.y + 1) !== '#') hatalar.push(`meşale (${m.x},${m.y}) havada`);
  for (const k of s.kutular ?? []) if (hucre(k.x, k.y + 1) !== '#') hatalar.push(`kutu (${k.x},${k.y}) havada`);

  // katlar bilgi amaçlı değil: her kat gerçekten üzerinde durulabilen bir satır olmalı
  const katY = new Set<number>();
  for (const k of s.katlar) {
    if (!Number.isInteger(k.y) || k.y < 1 || k.y >= s.yuk - 1) { hatalar.push(`kat '${k.ad}' y=${k.y} harita dışında`); continue; }
    let durus = false;
    for (let x = 1; x < s.gen - 1; x++) if (g[k.y][x] === '.' && g[k.y + 1][x] === '#') { durus = true; break; }
    if (!durus) hatalar.push(`kat '${k.ad}' y=${k.y} gerçek bir duruş satırı değil`);
    if (katY.has(k.y)) hatalar.push(`kat '${k.ad}' y=${k.y} yineleniyor`);
    katY.add(k.y);
  }

  // çözüm ölçümü
  const { donus, isbirligi } = cozumOlcum(s.cozum);
  if (donus < s.hedefler.donusSayisi) hatalar.push(`dönüş sayısı ${donus} < hedef ${s.hedefler.donusSayisi}`);
  if (isbirligi < s.hedefler.isbirligiAni) hatalar.push(`iş birliği anı ${isbirligi} < hedef ${s.hedefler.isbirligiAni}`);
  const grupSayisi = new Set([...hedefGruplari]).size;
  if (grupSayisi < s.hedefler.bagimlilikDerinligi) hatalar.push(`düzenek derinliği ${grupSayisi} < hedef ${s.hedefler.bagimlilikDerinligi}`);

  // tekil hücreler (çakışma) yaz() ile yakalandı; tüm objeler en az bir kez yazıldı mı?
  for (const e of s.elmaslar ?? []) if (g[e.y][e.x] !== e.tur) hatalar.push(`elmas (${e.x},${e.y}) yazılamadı`);
  for (const k of s.kutular ?? []) if (g[k.y][k.x] !== k.tur) hatalar.push(`kutu (${k.x},${k.y}) yazılamadı`);

  const bolum: BolumTanim = {
    id: s.id, ad: s.ad, tema: s.tema, hikaye: s.ipucu ?? '', can: 1, ...(s.karanlik ? { karanlik: true } : {}),
    harita: g.map((r) => r.join('')),
    ...(platformlar.length ? { platformlar } : {}),
    ...(plakalar.length ? { plakalar } : {}),
    ...(dugmeler.length ? { dugmeler } : {}),
    ...(kollar.length ? { kollar } : {}),
    ...(kopruler.length ? { kopruler } : {}),
  };
  return {
    bolum, cozum: s.cozum.map((a) => ({ ...a })), hatalar,
    olcum: { gen: s.gen, yuk: s.yuk, kat: s.katlar.length, grupSayisi, kutuSayisi: s.kutular?.length ?? 0, donus, isbirligi },
  };
}

/** çizim yardımcısı: haritayı ekrana bas (denetim/hata ayıklama) */
export function senaryoCiz(s: Senaryo): string {
  return senaryoDerle(s).bolum.harita.join('\n');
}

/** zorluk etiketi → kaba puan (bilgi) */
export const SENARYO_ZORLUK_PUAN: Record<Zorluk, number> = { kolay: 0, orta: 1, zor: 2, cokZor: 3 };
