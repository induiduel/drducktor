/**
 * Ateş ve Su — hesaba kalıcı ilerleme (saf işlevler).
 *
 * Otorite sunucudadır: kayıt motor durumundan (`kayitAl`) çıkarılır, istemci ilerleme bildirmez.
 * Masa açılırken (el başında) oturan oyuncuların kayıtları birleştirilip duruma işlenir (`kayitUygula`);
 * ilerleme değiştikçe her oyuncunun kendi kaydına yazılır (`kayitGuncelle`): kazanımlar birleşir, harcanabilirlerde
 * yalnız masadaki FARK (şimdiki − taban; taban = el başındaki / son yazımdaki masa kaydı) hesabın kendi değerine eklenir.
 * Böylece masa açılırken "en çok" ile birleşen değer (öbür hesabın parası) hiçbir hesaba kopyalanmaz.
 *
 * Birleştirme kuralı (`ilerlemeBirlestir`):
 *   - kalıcı kazanımlar birleşir: biten duraklar, yoncalar, teçhizat (birleşim); bölüm sonuçları (elmas en büyüğü, eşitse süre en kısası);
 *   - harcanabilirler (para, parça, can, malzeme, iksir): `harcanabilir: 'enCok'` (iki oyuncunun kaydı, masa açılışı) → en büyüğü;
 *     `'yeni'` → `b`'ninki (yazımda `kayitGuncelle` bunları ayrıca hesabın kendi farkıyla değiştirir);
 *   - durak: daha çok durak bitirmiş olanınki (eşitse `b`); geçici alanlar (hazır iksirler, son ödül) kaydedilmez.
 */
import { durumAl, ilerlemeAl, type AtesSuDurum, type AtesSuIlerleme, type AtesSuSonuc } from './atesSu';
import { BOLUMLER, bolumBul, bolumSira } from './atesSuBolumler';
import { CAN_BAS, CAN_EN_COK, DURAKLAR, durakAcikMi, durakBul, ILK_DURAK, TECHIZAT } from './atesSuHarita';

/** Hesapta saklanan biçim (atessu_ilerleme.ilerleme jsonb) */
export interface AtesSuKayit { surum: 1; ilerleme: AtesSuIlerleme; sonuclar: Record<string, AtesSuSonuc> }

const sayi = (v: unknown, enCok = 1e9) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(enCok, Math.floor(v))) : 0);
const dizgeler = (v: unknown, gecerli: (x: string) => boolean) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && gecerli(x)) : []);
const sayilar = (v: unknown): Record<string, number> => {
  const o: Record<string, number> = {};
  if (v && typeof v === 'object' && !Array.isArray(v)) for (const [k, x] of Object.entries(v)) { const n = sayi(x, 9999); if (n > 0) o[k] = n; }
  return o;
};
const birlesim = (a: string[], b: string[]) => [...new Set([...a, ...b])];
const enCokHarita = (a: Record<string, number>, b: Record<string, number>) => {
  const o = { ...a };
  for (const [k, v] of Object.entries(b)) o[k] = Math.max(o[k] || 0, v);
  return o;
};
const iyiSonuc = (a: AtesSuSonuc | undefined, b: AtesSuSonuc | undefined) =>
  !a ? b : !b ? a : b.elmas > a.elmas || (b.elmas === a.elmas && b.sure < a.sure) ? b : a;

/** Bilinmeyen/bozuk kaydı güvenli biçime getirir (veritabanından gelen her şey buradan geçer); geçersizse null */
export function kayitTemizle(v: unknown): AtesSuKayit | null {
  if (!v || typeof v !== 'object') return null;
  const k = v as { ilerleme?: Record<string, unknown>; sonuclar?: Record<string, unknown> };
  const il = (k.ilerleme && typeof k.ilerleme === 'object' ? k.ilerleme : {}) as Record<string, unknown>;
  const sonuclar: Record<string, AtesSuSonuc> = {};
  if (k.sonuclar && typeof k.sonuclar === 'object') for (const [id, s] of Object.entries(k.sonuclar)) {
    const x = s as { elmas?: unknown; sure?: unknown } | null;
    if (bolumBul(id) && x && typeof x === 'object') sonuclar[id] = { elmas: sayi(x.elmas, 999), sure: typeof x.sure === 'number' && Number.isFinite(x.sure) ? Math.max(0, x.sure) : 36000 };
  }
  const durak = typeof il.durak === 'string' && durakBul(il.durak) ? il.durak : ILK_DURAK;
  return {
    surum: 1, sonuclar,
    ilerleme: {
      durak, bitti: dizgeler(il.bitti, (x) => !!durakBul(x)), para: sayi(il.para), can: Math.max(1, sayi(il.can, CAN_EN_COK)) || CAN_BAS, canKipi: il.canKipi === true,
      techizat: dizgeler(il.techizat, (x) => !!TECHIZAT[x]), parca: sayi(il.parca), envanter: sayilar(il.envanter), iksirler: sayilar(il.iksirler),
      yoncalar: dizgeler(il.yoncalar, (x) => !!bolumBul(x)), hazir: [], ...(il.altinSandik === true ? { altinSandik: true } : {}),
    },
  };
}

/** İki kaydı birleştirir (girdiler değiştirilmez). Kural için dosya başına bak. */
export function ilerlemeBirlestir(a: AtesSuKayit, b: AtesSuKayit, harcanabilir: 'enCok' | 'yeni' = 'enCok'): AtesSuKayit {
  const x = a.ilerleme, y = b.ilerleme;
  const sonuclar: Record<string, AtesSuSonuc> = {};
  for (const id of new Set([...Object.keys(a.sonuclar), ...Object.keys(b.sonuclar)])) sonuclar[id] = { ...iyiSonuc(a.sonuclar[id], b.sonuclar[id])! };
  const yeni = harcanabilir === 'yeni';
  const harca = <T,>(p: T, q: T, enCok: (p: T, q: T) => T) => (yeni ? q : enCok(p, q));
  return {
    surum: 1, sonuclar,
    ilerleme: {
      durak: x.bitti.length > y.bitti.length ? x.durak : y.durak,
      bitti: birlesim(x.bitti, y.bitti),
      yoncalar: birlesim(x.yoncalar || [], y.yoncalar || []),
      techizat: birlesim(x.techizat, y.techizat),
      para: harca(x.para, y.para, Math.max),
      parca: harca(x.parca, y.parca, Math.max),
      can: harca(x.can, y.can, Math.max),
      canKipi: y.canKipi,
      envanter: harca(x.envanter || {}, y.envanter || {}, enCokHarita),
      iksirler: harca(x.iksirler || {}, y.iksirler || {}, enCokHarita),
      hazir: [],
      ...((yeni ? y.altinSandik : x.altinSandik || y.altinSandik) ? { altinSandik: true } : {}),
    },
  };
}

/** Motor durumundan saklanacak kayıt (geçici alanlar atılır) */
export function kayitAl(durum: unknown): AtesSuKayit {
  const d = durumAl(durum as AtesSuDurum);
  const { hazir: _h, sonOdul: _s, ...il } = ilerlemeAl(d);
  return kayitTemizle({ ilerleme: il, sonuclar: d.sonuclar })!;
}

/** El başında: oyuncuların kayıtlı ilerlemeleri birleştirilip duruma işlenir (kayıt yoksa durum aynen döner) */
export function kayitUygula(durum: unknown, kayitlar: unknown[]): unknown {
  const temiz = kayitlar.map(kayitTemizle).filter((k): k is AtesSuKayit => !!k);
  if (!temiz.length) return durum;
  const k = temiz.reduce((m, x) => ilerlemeBirlestir(m, x));
  const d = durumAl(durum as AtesSuDurum);
  const durak = durakBul(k.ilerleme.durak);
  const bolum = durak?.bolum && bolumBul(durak.bolum) ? durak.bolum : BOLUMLER[0].id;
  const elmas = Object.values(k.sonuclar).reduce((t, s) => t + s.elmas, 0);
  const acik = DURAKLAR.filter((x) => durakAcikMi(x, { bitti: k.ilerleme.bitti, elmas })).reduce((m, x) => Math.max(m, bolumSira(x.bolum)), 0);
  return { ...d, bolum, sonuclar: k.sonuclar, ilerleme: { ...k.ilerleme, hazir: [] }, acik: Math.max(d.acik, acik) } satisfies AtesSuDurum;
}

const fark = (e: number, s: number, t: number) => Math.max(0, e + s - t);
const farkHarita = (e: Record<string, number>, s: Record<string, number>, t: Record<string, number>) => {
  const o: Record<string, number> = {};
  for (const k of new Set([...Object.keys(e), ...Object.keys(s), ...Object.keys(t)])) { const n = fark(e[k] || 0, s[k] || 0, t[k] || 0); if (n > 0) o[k] = n; }
  return o;
};

/**
 * Yazım: hesabın kayıtlı ilerlemesi (`eski`, yoksa null) ← masadaki güncel kayıt (`simdi`), `taban` = bir önceki yazımdaki
 * (ya da el başındaki) masa kaydı. Kazanımlar birleşir; harcanabilirlere yalnız `simdi − taban` farkı uygulanır (alt sınır 0).
 */
export function kayitGuncelle(eski: unknown, simdi: unknown, taban: unknown): AtesSuKayit {
  const s = kayitTemizle(simdi), t = kayitTemizle(taban) ?? s;
  if (!s || !t) throw new Error('geçersiz masa kaydı');
  const e = kayitTemizle(eski) ?? kayitTemizle({ ilerleme: { can: CAN_BAS }, sonuclar: {} })!;
  const m = ilerlemeBirlestir(e, s, 'yeni');
  const x = e.ilerleme, y = s.ilerleme, z = t.ilerleme;
  const altin = y.altinSandik && !z.altinSandik ? true : !y.altinSandik && z.altinSandik ? false : !!x.altinSandik;
  const { altinSandik: _a, ...il } = m.ilerleme;
  return kayitTemizle({
    surum: 1, sonuclar: m.sonuclar,
    ilerleme: {
      ...il,
      para: fark(x.para, y.para, z.para),
      parca: fark(x.parca, y.parca, z.parca),
      can: Math.min(CAN_EN_COK, Math.max(1, x.can + y.can - z.can)),
      envanter: farkHarita(x.envanter || {}, y.envanter || {}, z.envanter || {}),
      iksirler: farkHarita(x.iksirler || {}, y.iksirler || {}, z.iksirler || {}),
      ...(altin ? { altinSandik: true } : {}),
    },
  })!;
}

/** Masa çekirdeğinin kalıcı ilerleme kancaları (motorlar.ts motora ekler) */
export const atesSuKalici = {
  kaliciYukle: kayitUygula,
  kaliciAl: kayitAl,
  kaliciBirlestir: kayitGuncelle,
};
