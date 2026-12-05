/**
 * Ateş ve Su bölüm düzenleyicisinin saf işlevleri (arayüz: components/masa/atessu/duzenle/). Girdi değiştirilmez; her işlev yeni bölüm döner.
 *   - kare boyama (harf), nesne katmanları (düğme, kol, geçit, platform…, eklenti düzenekleri), JSON biçimleme (v2) ve doğrulama.
 */
import type { AtesSuBolum } from './atesSuBolumler';

/** Boyanabilir harfler (atesSuBolumler.ts başındaki anlamlarla) */
export const HARFLER: { c: string; ad: string; tekil?: boolean }[] = [
  { c: '#', ad: 'duvar' }, { c: ' ', ad: 'hava' }, { c: 'L', ad: 'lav' }, { c: 'W', ad: 'su' }, { c: 'Z', ad: 'zehir' },
  { c: 'a', ad: 'Kor başlangıç', tekil: true }, { c: 's', ad: 'Damla başlangıç', tekil: true },
  { c: 'A', ad: 'Kor kapısı', tekil: true }, { c: 'S', ad: 'Damla kapısı', tekil: true },
  { c: 'r', ad: 'kırmızı elmas' }, { c: 'b', ad: 'mavi elmas' },
  { c: 'k', ad: 'kutu' }, { c: 'T', ad: 'ağır taş' }, { c: 'U', ad: 'testi' }, { c: 'H', ad: 'merdiven' },
  { c: 'Y', ad: 'yay' }, { c: 'F', ad: 'rüzgâr' }, { c: 'O', ad: 'ışınlayıcı O' }, { c: 'Q', ad: 'ışınlayıcı Q' }, { c: '^', ad: 'diken' },
];

type Nokta = { x: number; y: number };
/** Nesne katmanları: bölümdeki dizi alanı, yerleştirmede ilk değer. `alan` (dikdörtgen) olanlar sürükleyerek çizilir. */
export interface Katman { anahtar: string; ad: string; alan?: boolean; tekil?: boolean; yeni: (p: Nokta, q: Nokta, hedef: string) => Record<string, unknown> }
const kose = (p: Nokta, q: Nokta) => ({ x: Math.min(p.x, q.x), y: Math.min(p.y, q.y), w: Math.abs(q.x - p.x) + 1, h: Math.abs(q.y - p.y) + 1 });
export const KATMANLAR: Katman[] = [
  { anahtar: 'dugmeler', ad: 'düğme', yeni: (p, _q, hedef) => ({ ...p, hedef }) },
  { anahtar: 'kollar', ad: 'kol', yeni: (p, _q, hedef) => ({ ...p, hedef }) },
  { anahtar: 'gecitler', ad: 'geçit (kapı)', alan: true, yeni: (p, q, hedef) => ({ id: hedef, ...kose(p, q) }) },
  { anahtar: 'platformlar', ad: 'platform', alan: true, yeni: (p, q, hedef) => { const k = kose(p, q); return { x: k.x, y: k.y, w: k.w, h: k.h === 1 ? 0.3 : k.h, dx: 0, dy: -3, hedef }; } },
  { anahtar: 'anahtarlar', ad: 'anahtar', yeni: (p, _q, hedef) => ({ ...p, hedef }) },
  { anahtar: 'teraziler', ad: 'tahterevalli/makara', yeni: (p) => ({ tip: 'tahterevalli', a: { x: p.x, y: p.y }, b: { x: p.x + 4, y: p.y }, w: 2, genlik: 1.5 }) },
  { anahtar: 'borular', ad: 'su borusu', yeni: (p, _q, hedef) => ({ ...p, hedef, alan: { x: p.x - 1, y: p.y + 3, w: 3 } }) },
  { anahtar: 'cubuklar', ad: 'devrilen çubuk', yeni: (p) => ({ ...p, boy: 3, yon: 1 }) },
  { anahtar: 'halatlar', ad: 'halat', yeni: (p, q) => ({ a: { ...p }, b: { x: q.x === p.x ? p.x + 4 : q.x, y: p.y } }) },
  { anahtar: 'bocekler', ad: 'böcek', yeni: (p) => ({ ...p, min: p.x - 2, max: p.x + 2 }) },
  { anahtar: 'sarmasiklar', ad: 'sarmaşık', alan: true, yeni: (p, q) => kose(p, q) },
  { anahtar: 'canavarlar', ad: 'canavar', yeni: (p) => ({ id: 'kivilcimBocegi', ...p }) },
  { anahtar: 'balonlar', ad: 'eğitim balonu', yeni: (p) => ({ ...p, metin: 'Yeni ipucu' }) },
  { anahtar: 'ozler', ad: 'sıçrama özü (eklenti)', yeni: (p) => ({ ...p }) },
  { anahtar: 'yonca', ad: 'şans yoncası', tekil: true, yeni: (p) => ({ ...p }) },
  { anahtar: 'figur', ad: 'figür', tekil: true, yeni: (p) => ({ id: 'ducktor', ...p }) },
];
export const katmanBul = (anahtar: string) => KATMANLAR.find((k) => k.anahtar === anahtar);

type Kayit = Record<string, unknown>;
/** Bölümdeki bir nesnenin yeri: katman anahtarı ve dizideki sırası (tekilde 0) */
export interface Secim { anahtar: string; i: number }

/** Boş bölüm: kenarları duvar, tabanda iki başlangıç ve iki kapı */
export function bosBolum(g = 24, y = 14, id = 'yeni-bolum'): AtesSuBolum {
  const harita = Array.from({ length: y }, (_, j) => (j === 0 || j >= y - 2 ? '#'.repeat(g) : '#' + ' '.repeat(g - 2) + '#'));
  const b: AtesSuBolum = { id, ad: 'Yeni Bölüm', ipucu: '', harita, dugmeler: [], kollar: [], gecitler: [], platformlar: [] };
  return kareBoya(kareBoya(kareBoya(kareBoya(b, 1, y - 3, 'a'), 2, y - 3, 's'), g - 3, y - 3, 'A'), g - 2, y - 3, 'S');
}

/** (i, j) karesini c harfiyle boyar; tekil harf (başlangıç, kapı) başka yerdeyse oradan silinir */
export function kareBoya(b: AtesSuBolum, i: number, j: number, c: string): AtesSuBolum {
  if (j < 0 || j >= b.harita.length || i < 0 || i >= b.harita[0].length || b.harita[j][i] === c) return b;
  const tekil = HARFLER.find((h) => h.c === c)?.tekil;
  const harita = b.harita.map((s, jj) => {
    let satir = tekil ? s.split(c).join(' ') : s;
    if (jj === j) satir = satir.slice(0, i) + c + satir.slice(i + 1);
    return satir;
  });
  return { ...b, harita };
}

/** Haritayı yeniden boyutlar (sağdan/alttan keser ya da duvarla doldurur) */
export function boyutla(b: AtesSuBolum, g: number, y: number): AtesSuBolum {
  g = Math.max(8, Math.min(80, Math.round(g))); y = Math.max(6, Math.min(40, Math.round(y)));
  const harita = Array.from({ length: y }, (_, j) => (b.harita[j] ?? '').slice(0, g).padEnd(g, '#'));
  return { ...b, harita };
}

/** Katmanın nesneleri (tekil alan da dizi gibi) */
export function nesneler(b: AtesSuBolum, anahtar: string): Kayit[] {
  const v = (b as unknown as Kayit)[anahtar];
  return Array.isArray(v) ? (v as Kayit[]) : v && typeof v === 'object' ? [v as Kayit] : [];
}

export function nesneEkle(b: AtesSuBolum, anahtar: string, n: Kayit): { b: AtesSuBolum; secim: Secim } {
  const k = katmanBul(anahtar);
  if (k?.tekil) return { b: { ...b, [anahtar]: n } as AtesSuBolum, secim: { anahtar, i: 0 } };
  const dizi = [...nesneler(b, anahtar), n];
  return { b: { ...b, [anahtar]: dizi } as AtesSuBolum, secim: { anahtar, i: dizi.length - 1 } };
}

export function nesneSil(b: AtesSuBolum, s: Secim): AtesSuBolum {
  const k = katmanBul(s.anahtar);
  const kopya = { ...b } as unknown as Kayit;
  if (k?.tekil) delete kopya[s.anahtar];
  else kopya[s.anahtar] = nesneler(b, s.anahtar).filter((_, i) => i !== s.i);
  return kopya as unknown as AtesSuBolum;
}

export function nesneYaz(b: AtesSuBolum, s: Secim, n: Kayit): AtesSuBolum {
  if (katmanBul(s.anahtar)?.tekil) return { ...b, [s.anahtar]: n } as AtesSuBolum;
  return { ...b, [s.anahtar]: nesneler(b, s.anahtar).map((o, i) => (i === s.i ? n : o)) } as AtesSuBolum;
}

/** Nesnenin kapladığı kare alanı (çizim ve seçme için): x, y, w, h; halat/terazi gibi iki uçlu nesnede iki uç arası */
export function nesneAlan(n: Kayit): { x: number; y: number; w: number; h: number } | null {
  const sayi = (v: unknown) => (typeof v === 'number' ? v : undefined);
  const a = n.a as Nokta | undefined, c = n.b as Nokta | undefined;
  if (a && c && typeof a === 'object' && typeof c === 'object') {
    const w = sayi(n.w) ?? 1;
    return { x: Math.min(a.x, c.x), y: Math.min(a.y, c.y), w: Math.abs(c.x - a.x) + w, h: Math.abs(c.y - a.y) + 1 };
  }
  const x = sayi(n.x), y = sayi(n.y);
  if (x === undefined || y === undefined) return null;
  return { x, y, w: sayi(n.w) ?? 1, h: sayi(n.h) ?? 1 };
}

/** (px, py) kare noktasındaki en üstteki nesne (son çizilen önce) */
export function nesneBul(b: AtesSuBolum, px: number, py: number): Secim | null {
  for (let k = KATMANLAR.length - 1; k >= 0; k--) {
    const liste = nesneler(b, KATMANLAR[k].anahtar);
    for (let i = liste.length - 1; i >= 0; i--) {
      const a = nesneAlan(liste[i]);
      if (a && px >= a.x && px < a.x + Math.max(a.w, 0.5) && py >= a.y - 0.2 && py < a.y + Math.max(a.h, 0.5)) return { anahtar: KATMANLAR[k].anahtar, i };
    }
  }
  return null;
}

/** Bilinen alan sırası (dosyalar elle yazılmış gibi okunsun); bilinmeyen (eklenti) alanları sona */
const SIRA = ['id', 'ad', 'ipucu', 'tema', 'ayri', 'balonlar', 'harita', 'dugmeler', 'kollar', 'gecitler', 'platformlar', 'teraziler', 'anahtarlar', 'borular',
  'cubuklar', 'halatlar', 'bocekler', 'sarmasiklar', 'canavarlar', 'yonca', 'figur'];

/** v2 bölüm dosyası metni: harita satır satır, nesne dizileri satır başına bir nesne, çözüm satır başına bir adım */
export function bolumJson(b: AtesSuBolum): string {
  const k = b as unknown as Kayit;
  const anahtarlar = [...SIRA.filter((a) => a in k), ...Object.keys(k).filter((a) => !SIRA.includes(a) && a !== 'cozum').sort(), ...('cozum' in k ? ['cozum'] : [])];
  const satirlar = anahtarlar.filter((a) => k[a] !== undefined).map((a) => {
    const v = k[a];
    const ad = JSON.stringify(a);
    if (Array.isArray(v) && v.length && (a === 'harita' || a === 'cozum' || v.every((o) => o && typeof o === 'object'))) {
      return `  ${ad}: [\n${v.map((o) => '    ' + JSON.stringify(o)).join(',\n')}\n  ]`;
    }
    return `  ${ad}: ${JSON.stringify(v)}`;
  });
  return `{\n${satirlar.join(',\n')}\n}\n`;
}

/** JSON metnini bölüme çevirir; biçim bozuksa hata atar */
export function bolumOku(metin: string): AtesSuBolum {
  const o = JSON.parse(metin) as Kayit;
  if (!o || typeof o !== 'object') throw new Error('JSON bir nesne değil');
  if (!Array.isArray(o.harita) || !o.harita.length || !o.harita.every((s) => typeof s === 'string')) throw new Error('harita satır dizisi olmalı');
  for (const a of ['dugmeler', 'kollar', 'gecitler', 'platformlar']) if (!Array.isArray(o[a])) o[a] = [];
  if (typeof o.id !== 'string') o.id = 'yeni-bolum';
  if (typeof o.ad !== 'string') o.ad = o.id;
  if (typeof o.ipucu !== 'string') o.ipucu = '';
  return o as unknown as AtesSuBolum;
}

/** Oynanabilirlik denetimi: boş dizi = sorun yok */
export function bolumDogrula(b: AtesSuBolum): string[] {
  const s: string[] = [];
  const g = b.harita[0]?.length ?? 0;
  if (!/^[a-z0-9-]+$/.test(b.id)) s.push('kimlik yalnız küçük harf, rakam ve tire olmalı (dosya adı olur)');
  if (b.harita.some((r) => r.length !== g)) s.push('harita satırlarının uzunluğu eşit değil');
  const say = (c: string) => b.harita.join('').split(c).length - 1;
  for (const [c, ad] of [['a', 'Kor başlangıcı'], ['s', 'Damla başlangıcı'], ['A', 'Kor kapısı'], ['S', 'Damla kapısı']]) if (say(c) !== 1) s.push(`${ad} (${c}) tam bir tane olmalı`);
  for (const c of ['O', 'Q']) if (say(c) !== 0 && say(c) !== 2) s.push(`ışınlayıcı ${c} çift olmalı`);
  const hedefler = new Set([...b.gecitler.map((x) => x.id), ...b.platformlar.map((x) => x.hedef).filter(Boolean), ...(b.borular || []).map((x) => x.hedef)]);
  for (const x of [...b.dugmeler, ...b.kollar, ...(b.anahtarlar || [])]) if (!hedefler.has(x.hedef)) s.push(`"${x.hedef}" hedefini bekleyen geçit/platform/boru yok (${x.x},${x.y})`);
  return s;
}
