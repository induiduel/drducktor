/**
 * Ateş ve Su 2 — SENARYO ŞEMASI (yeni nesil bölüm üretimi).
 *
 * Eski parça sistemi bölümleri soldan sağa diziyordu: haritalar hep yataydı, zorluk düzleşiyordu.
 * Bu şema bölümü ÖNCE ÇÖZÜM olarak tanımlar: katmanlar (en az 3), çapraz başlangıç/kapı,
 * nedensellik zinciri ve kare kare çözüm betiği. Izgara bu tanımdan derlenir.
 *
 * Kural kaynağı: docs/atessu2-bolum-tasarim-kurallari.md
 * Derleyici: ./senaryoDerle.ts · Denetleyici: ../../scripts/atessu2-senaryo-denetle.ts
 */
import type { Adim } from '../senaryo';
import type { Tema } from '../levels';
import type { Zorluk } from './derle';

/** kare biriminde nokta [x, y] */
export type Nokta = [number, number];

/** katı kaya dikdörtgeni, kapsayıcı hücre aralığı */
export interface KatiBlok { x: number; y: number; w: number; h: number }

/** sıvı havuzu: L lav · S su · Z zehir/asit */
export interface SiviBlok { x: number; y: number; w: number; h: number; tur: 'L' | 'S' | 'Z' }

/** elmas: r Kor (ateş) elması · b Damla (su) elması */
export interface ElmasTohum { x: number; y: number; tur: 'r' | 'b' }

/** itilebilir cisim: B tahta kutu (yüzer) · T taş blok (batar) · k kütük */
export interface KutuTohum { x: number; y: number; tur: 'B' | 'T' | 'k' }

/** basma plakası: en az 2 kütle (bir kutu ya da iki karakter) gerekir */
export interface PlakaTohum { x: number; y: number; grup: number }

/** düğme: 1 kütle yeter (tek karakter basabilir), basılı tutuldukça etkin */
export interface DugmeTohum { x: number; y: number; grup: number }

/** kol: karakter yürüyerek çevirir, kalıcı açar (grup 1–8) */
export interface KolTohum { x: number; y: number; grup: number; kalici?: boolean }

/** platform: grup etkinken (ax,ay) → (bx,by); salınım ise bx/ay uçları arasında gider gelir */
export interface PlatformTohum {
  x: number; y: number; w: number; h: number;
  bx: number; by: number;
  grup: number;
  salinim?: boolean;
  hiz?: number;
  tur?: 'tas' | 'gecit' | 'asansor';
}

/** kalkan köprü: grup etkinken yatay güverte iner, değilse dikey kapak olur */
export interface KopruTohum { x: number; y: number; uz: number; yon: 1 | -1; grup: number }

/** Bölümün çözüm hedefleri (denetleyici bunları arar) */
export interface SenaryoHedefleri {
  /** aktif oyun kurucu en az kaç kez el değiştirmeli (kural: ≥ 4, önerilen ≥ 5) */
  donusSayisi: number;
  /** neden-sonuç zinciri derinliği (kural: ≥ 3) */
  bagimlilikDerinligi: number;
  /** eşzamanlı iş birliği anı sayısı (kural: ≥ 1) */
  isbirligiAni: number;
}

/** Bir test bölümünün tam tanımı. Izgara ve düzenekler BURADAN derlenir. */
export interface Senaryo {
  id: string;
  ad: string;
  tema: Tema;
  zorluk: Zorluk;
  /** karanlık bölüm: meşale/ışık önem kazanır (tema karanlik olsa bile ayrıca açılmalı) */
  karanlik?: boolean;
  ipucu?: string;

  /** ızgara boyutu (kare) */
  gen: number;
  yuk: number;

  /** bilgi amaçlı katman listesi; denetleyici en az 3 kat ister */
  katlar: { ad: string; y: number; h: number }[];

  /** katı bloklar (dış çerçeve derleyici tarafından kapatılır) */
  katilar: KatiBlok[];
  sivilar?: SiviBlok[];
  elmaslar?: ElmasTohum[];
  kutular?: KutuTohum[];
  mesaleler?: { x: number; y: number; sonuk?: boolean }[];
  canavarlar?: Nokta[];

  baslangic: { kor: Nokta; damla: Nokta };
  kapilar: { kor: Nokta; damla: Nokta };

  plakalar?: PlakaTohum[];
  dugmeler?: DugmeTohum[];
  kollar?: KolTohum[];
  platformlar?: PlatformTohum[];
  kopruler?: KopruTohum[];

  /** ÇÖZÜM BETİĞİ: her adım iki karakterin komutlarını taşır (kare birimi). */
  cozum: Adim[];
  hedefler: SenaryoHedefleri;
}

/** Çalışma anında JSON şemasının zorunlu alanlarını doğrular (hafif, bağımlılıksız). */
export function senaryoSemasiDogrula(s: unknown): string[] {
  const h: string[] = [];
  if (!s || typeof s !== 'object') return ['senaryo bir nesne değil'];
  const o = s as Record<string, unknown>;
  for (const k of SENARYO_SEMASI.required) if (!(k in o)) h.push(`zorunlu alan eksik: ${k}`);
  if (typeof o.id !== 'string' || !o.id) h.push('id boş');
  if (typeof o.ad !== 'string' || !o.ad) h.push('ad boş');
  const sayi = (ad: string, v: unknown, min = 0): void => {
    if (typeof v !== 'number' || !Number.isFinite(v) || v < min) h.push(`${ad} geçersiz (${String(v)})`);
  };
  sayi('gen', o.gen, 8); sayi('yuk', o.yuk, 8);
  const nokta = (ad: string, v: unknown): void => {
    if (!Array.isArray(v) || v.length !== 2) { h.push(`${ad} [x,y] değil`); return; }
    sayi(`${ad}.x`, v[0], 0); sayi(`${ad}.y`, v[1], 0);
  };
  if (!Array.isArray(o.katlar) || o.katlar.length < 3) h.push('katlar en az 3 kat olmalı');
  else for (let i = 0; i < o.katlar.length; i++) {
    const k = o.katlar[i] as Record<string, unknown>;
    if (!k || typeof k !== 'object') { h.push(`katlar[${i}] nesne değil`); continue; }
    if (typeof k.ad !== 'string') h.push(`katlar[${i}].ad eksik`);
    sayi(`katlar[${i}].y`, k.y, 0); sayi(`katlar[${i}].h`, k.h, 1);
  }
  if (!Array.isArray(o.katilar) || !o.katilar.length) h.push('katilar boş');
  else for (let i = 0; i < o.katilar.length; i++) {
    const k = o.katilar[i] as Record<string, unknown>;
    sayi(`katilar[${i}].x`, k?.x, 0); sayi(`katilar[${i}].y`, k?.y, 0);
    sayi(`katilar[${i}].w`, k?.w, 1); sayi(`katilar[${i}].h`, k?.h, 1);
  }
  for (const yon of ['kor', 'damla'] as const) {
    const b = (o.baslangic as Record<string, unknown> | undefined)?.[yon];
    const kp = (o.kapilar as Record<string, unknown> | undefined)?.[yon];
    nokta(`baslangic.${yon}`, b); nokta(`kapilar.${yon}`, kp);
  }
  for (const k of ['elmaslar', 'plakalar', 'dugmeler', 'kollar', 'platformlar', 'kopruler', 'sivilar', 'kutular']) {
    if (o[k] !== undefined && !Array.isArray(o[k])) h.push(`${k} dizi değil`);
  }
  if (!Array.isArray(o.cozum) || o.cozum.length < 5) h.push('cozum betiği eksik/kısa');
  const hedef = o.hedefler as Record<string, unknown> | undefined;
  if (!hedef || typeof hedef !== 'object') h.push('hedefler eksik');
  else for (const k of ['donusSayisi', 'bagimlilikDerinligi', 'isbirligiAni']) sayi(`hedefler.${k}`, hedef[k], 1);
  return h;
}

/**
 * response_schema — yapay zekânın doldurması beklenen JSON şeması.
 * (JSON Schema draft-2020-12'nin oyunumuza uyarlanmış, sadeleştirilmiş biçimi.)
 */
export const SENARYO_SEMASI = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'AtesVeSu2Senaryo',
  description: 'Önce çözüm, sonra harita: 3+ katmanlı, çapraz, işbirlikli bölüm tanımı.',
  type: 'object',
  required: ['id', 'ad', 'tema', 'zorluk', 'gen', 'yuk', 'katlar', 'katilar', 'baslangic', 'kapilar', 'cozum', 'hedefler'],
  additionalProperties: false,
  properties: {
    id: { type: 'string', pattern: '^test[0-9]+$' },
    ad: { type: 'string', minLength: 2 },
    tema: { enum: ['orman', 'magara', 'kuru', 'tapinak', 'karanlik'] },
    zorluk: { enum: ['orta', 'zor', 'cokZor'] },
    karanlik: { type: 'boolean' },
    ipucu: { type: 'string' },
    gen: { type: 'integer', minimum: 30, maximum: 96 },
    yuk: { type: 'integer', minimum: 18, maximum: 48 },
    katlar: {
      type: 'array', minItems: 3,
      items: { type: 'object', required: ['ad', 'y', 'h'], properties: { ad: { type: 'string' }, y: { type: 'integer' }, h: { type: 'integer' } } },
    },
    katilar: {
      type: 'array', minItems: 4,
      items: { type: 'object', required: ['x', 'y', 'w', 'h'], properties: { x: { type: 'integer' }, y: { type: 'integer' }, w: { type: 'integer', minimum: 1 }, h: { type: 'integer', minimum: 1 } } },
    },
    sivilar: {
      type: 'array',
      items: { type: 'object', required: ['x', 'y', 'w', 'h', 'tur'], properties: { x: { type: 'integer' }, y: { type: 'integer' }, w: { type: 'integer' }, h: { type: 'integer' }, tur: { enum: ['L', 'S', 'Z'] } } },
    },
    elmaslar: { type: 'array', items: { type: 'object', required: ['x', 'y', 'tur'], properties: { x: { type: 'integer' }, y: { type: 'integer' }, tur: { enum: ['r', 'b'] } } } },
    kutular: { type: 'array', items: { type: 'object', required: ['x', 'y', 'tur'], properties: { x: { type: 'integer' }, y: { type: 'integer' }, tur: { enum: ['B', 'T', 'k'] } } } },
    mesaleler: { type: 'array', items: { type: 'object', required: ['x', 'y'], properties: { x: { type: 'integer' }, y: { type: 'integer' }, sonuk: { type: 'boolean' } } } },
    canavarlar: { type: 'array', items: { type: 'array', items: { type: 'integer' }, minItems: 2, maxItems: 2 } },
    baslangic: {
      type: 'object', required: ['kor', 'damla'],
      properties: { kor: { $ref: '#/$defs/nokta' }, damla: { $ref: '#/$defs/nokta' } },
    },
    kapilar: {
      type: 'object', required: ['kor', 'damla'],
      properties: { kor: { $ref: '#/$defs/nokta' }, damla: { $ref: '#/$defs/nokta' } },
    },
    plakalar: { type: 'array', items: { type: 'object', required: ['x', 'y', 'grup'], properties: { x: { type: 'integer' }, y: { type: 'integer' }, grup: { type: 'integer', minimum: 1, maximum: 8 } } } },
    dugmeler: { type: 'array', items: { type: 'object', required: ['x', 'y', 'grup'], properties: { x: { type: 'integer' }, y: { type: 'integer' }, grup: { type: 'integer', minimum: 1, maximum: 8 } } } },
    kollar: { type: 'array', items: { type: 'object', required: ['x', 'y', 'grup'], properties: { x: { type: 'integer' }, y: { type: 'integer' }, grup: { type: 'integer', minimum: 1, maximum: 8 }, kalici: { type: 'boolean' } } } },
    platformlar: {
      type: 'array',
      items: {
        type: 'object', required: ['x', 'y', 'w', 'h', 'bx', 'by', 'grup'],
        properties: {
          x: { type: 'integer' }, y: { type: 'integer' }, w: { type: 'number' }, h: { type: 'number' },
          bx: { type: 'integer' }, by: { type: 'integer' }, grup: { type: 'integer', minimum: 0, maximum: 8 },
          salinim: { type: 'boolean' }, hiz: { type: 'number' }, tur: { enum: ['tas', 'gecit', 'asansor'] },
        },
      },
    },
    kopruler: { type: 'array', items: { type: 'object', required: ['x', 'y', 'uz', 'yon', 'grup'], properties: { x: { type: 'integer' }, y: { type: 'integer' }, uz: { type: 'integer', minimum: 1 }, yon: { enum: [1, -1] }, grup: { type: 'integer', minimum: 1, maximum: 8 } } } },
    cozum: {
      type: 'array', minItems: 4,
      items: {
        type: 'object',
        properties: {
          k: { $ref: '#/$defs/komut' }, d: { $ref: '#/$defs/komut' }, en: { type: 'integer', minimum: 1, maximum: 1200 },
        },
      },
    },
    hedefler: {
      type: 'object', required: ['donusSayisi', 'bagimlilikDerinligi', 'isbirligiAni'],
      properties: { donusSayisi: { type: 'integer', minimum: 4 }, bagimlilikDerinligi: { type: 'integer', minimum: 3 }, isbirligiAni: { type: 'integer', minimum: 1 } },
    },
  },
  $defs: {
    nokta: { type: 'array', minItems: 2, maxItems: 2, items: { type: 'integer', minimum: 1 } },
    komut: {
      oneOf: [
        { type: 'array', minItems: 2, maxItems: 2, prefixItems: [{ const: 'git' }, { type: 'number' }] },
        { type: 'array', minItems: 2, maxItems: 2, prefixItems: [{ const: 'atla' }, { type: 'number' }] },
        { type: 'array', minItems: 2, maxItems: 2, prefixItems: [{ const: 'dur' }, { type: 'integer' }] },
        { type: 'array', minItems: 3, maxItems: 3, prefixItems: [{ const: 'bas' }, { type: 'integer' }, { enum: [-1, 1] }] },
        { type: 'array', minItems: 3, maxItems: 3, prefixItems: [{ const: 'plat' }, { type: 'integer' }, { type: 'number' }] },
        { type: 'array', minItems: 3, maxItems: 3, prefixItems: [{ const: 'bin' }, { type: 'integer' }, { type: 'number' }] },
        { type: 'array', minItems: 3, maxItems: 3, prefixItems: [{ const: 'at' }, { enum: [-1, 1] }, { type: 'integer' }] },
      ],
    },
  },
} as const;
