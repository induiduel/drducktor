/**
 * Genişletilmiş profil ve sıralama kuralları — saf işlevler. İki sunucu (sunucu/profilEk.ts, edge/profilEkPg.ts)
 * ve arayüz aynı kuralları kullanır. Tuval: Page 3 · Yılbaşı (YKayit, YProfilGizlilik, YSiralama).
 */

/* ---------------- kullanıcı adı ---------------- */
export const KADI_EN_AZ = 3;
export const KADI_EN_COK = 20;
const AYRILMIS = new Set(['admin', 'yonetici', 'sistem', 'destek', 'oyunmasasi', 'moderator', 'bot', 'misafir', 'oyuncu']);
const TR: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', i: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };

/** Yazılanı kullanıcı adı biçimine getirir: küçük harf, Türkçe harfler sadeleşir, boşluk → _, geri kalan atılır */
export function kadiTemiz(s: unknown): string {
  return String(s ?? '').trim().replace(/^@/, '').toLocaleLowerCase('tr-TR')
    .replace(/[çğıöşüâîû]/g, (h) => TR[h] || h).replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '').slice(0, KADI_EN_COK);
}

/** Geçerli değilse kullanıcıya gösterilecek hata, geçerliyse null */
export function kadiHata(k: string): string | null {
  if (k.length < KADI_EN_AZ) return `Kullanıcı adı en az ${KADI_EN_AZ} karakter olmalı.`;
  if (k.length > KADI_EN_COK) return `Kullanıcı adı en çok ${KADI_EN_COK} karakter olabilir.`;
  if (!/^[a-z0-9_]+$/.test(k)) return 'Yalnız harf, rakam ve _ kullan.';
  if (!/[a-z]/.test(k)) return 'En az bir harf olmalı.';
  if (/^_|_$|__/.test(k)) return 'Alt çizgi başta, sonda ya da yan yana olamaz.';
  if (AYRILMIS.has(k)) return 'Bu ad ayrılmış; başka bir ad seç.';
  return null;
}

/* ---------------- ad, e-posta, yaş ---------------- */
export const adParcaTemiz = (s: unknown) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 30);
export const epostaTemiz = (s: unknown) => String(s ?? '').trim().toLowerCase().slice(0, 120);
export const epostaGecerli = (e: string) => e === '' || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);

export const COCUK_YAS = 13;
export const EN_ESKI_YIL = 1920;
/** Doğum yılından bu yılki yaş (en küçük olası yaş: doğum günü henüz gelmemiş say) */
export const yasHesapla = (dogumYili: number, buYil: number) => buYil - dogumYili - 1;
export const dogumYiliGecerli = (y: number, buYil: number) => Number.isInteger(y) && y >= EN_ESKI_YIL && y <= buYil - 3;
export const cocukMu = (dogumYili: number | null | undefined, buYil: number) => !!dogumYili && yasHesapla(dogumYili, buYil) < COCUK_YAS;

/* ---------------- avatar ---------------- */
/** Avatar: hazır ton sırası (DESIGN.md kategori tonları). Saklanan değer 't0'…'t5'. */
export const AVATARLAR = ['t0', 't1', 't2', 't3', 't4', 't5'] as const;
export type Avatar = (typeof AVATARLAR)[number];
export const avatarTemiz = (a: unknown): Avatar => (AVATARLAR as readonly string[]).includes(String(a)) ? (a as Avatar) : 't0';

/* ---------------- gizlilik ---------------- */
export interface Gizlilik { cevrimici: boolean; adSoyad: boolean; gecmis: boolean; siralama: boolean }
export const GIZLILIK_VARSAYILAN: Gizlilik = { cevrimici: true, adSoyad: true, gecmis: false, siralama: true };
export function gizlilikTemiz(g: unknown): Gizlilik {
  const o = (g && typeof g === 'object' ? g : {}) as Record<string, unknown>;
  const s = (k: keyof Gizlilik) => (typeof o[k] === 'boolean' ? (o[k] as boolean) : GIZLILIK_VARSAYILAN[k]);
  return { cevrimici: s('cevrimici'), adSoyad: s('adSoyad'), gecmis: s('gecmis'), siralama: s('siralama') };
}
export const ISTEK_KIM = ['herkes', 'masa', 'kimse'] as const;
export type IstekKim = (typeof ISTEK_KIM)[number];
export const istekKimTemiz = (x: unknown): IstekKim => ((ISTEK_KIM as readonly string[]).includes(String(x)) ? (x as IstekKim) : 'herkes');

/** Arkadaşlık isteği gönderilebilir mi? (engel, karşı tarafın tercihi, ortak masa) */
export function istekIzni(o: { engelli: boolean; istekKim: IstekKim; ortakMasa: boolean; cocukOnaysiz: boolean }): string | null {
  if (o.engelli) return 'Bu oyuncuya istek gönderemezsin.';
  if (o.cocukOnaysiz) return 'Bu hesap ebeveyn onayı bekliyor; şimdilik istek alamıyor.';
  if (o.istekKim === 'kimse') return 'Bu oyuncu arkadaşlık isteklerini kapatmış.';
  if (o.istekKim === 'masa' && !o.ortakMasa) return 'Bu oyuncu yalnız aynı masada oynadığı kişilerden istek alıyor.';
  return null;
}

/* ---------------- sıralama ---------------- */
/** Kazanılan her el için oyun puanı */
export const GALIBIYET_PUANI = 10;
/** Kazanılmayan ama sonuna kadar oynanan her el */
export const KATILIM_PUANI = 2;
/** Oynanan her 2 dakika = 1 süre puanı */
export const SURE_PUAN_DK = 2;
/** Bir haftada en çok bu kadar süre puanı (beklemek / boşta açık bırakmak sıralamayı şişirmesin) */
export const SURE_HAFTA_TAVAN = 300;
/** Tek maçta sayılan en uzun süre */
export const MAC_SURE_TAVAN_MS = 3 * 3_600_000;
export const HAFTA_MS = 7 * 86_400_000;

/**
 * Bir elin sıralama puanı: kazandıysa 10, değilse 2. Oyunların kendi puanları (101'de ceza, Tabu'da tur puanı…)
 * birbirine benzemediği için sıralamada kullanılmaz; böylece her oyun eşit tartılır.
 */
export const elPuani = (kazandi: boolean) => (kazandi ? GALIBIYET_PUANI : KATILIM_PUANI);

/** Maç süreleri (uid, haftaNo, ms) → uid başına süre puanı; her hafta ayrı tavanlanır */
export function surePuanlari(satirlar: { uid: string; hafta: number; ms: number }[]): Map<string, { puan: number; ms: number }> {
  const hafta = new Map<string, number>(), ms = new Map<string, number>();
  for (const s of satirlar) {
    const m = Math.max(0, Math.min(Number(s.ms) || 0, MAC_SURE_TAVAN_MS));
    hafta.set(s.uid + '|' + s.hafta, (hafta.get(s.uid + '|' + s.hafta) || 0) + m);
    ms.set(s.uid, (ms.get(s.uid) || 0) + m);
  }
  const out = new Map<string, { puan: number; ms: number }>();
  for (const [k, v] of hafta) {
    const uid = k.slice(0, k.lastIndexOf('|'));
    const p = Math.min(SURE_HAFTA_TAVAN, Math.floor(v / 60_000 / SURE_PUAN_DK));
    const o = out.get(uid) || { puan: 0, ms: ms.get(uid) || 0 };
    o.puan += p; out.set(uid, o);
  }
  return out;
}

export interface SiraSatir { uid: string; oyunPuani: number; surePuani: number; sureMs: number; toplam: number; sira: number }
/** Oyun puanı ve süre puanını birleştirir, sıralar (eşitlikte daha çok oyun puanı, sonra uid) */
export function siralamaKur(oyun: Map<string, number>, sure: Map<string, { puan: number; ms: number }>): SiraSatir[] {
  const uidler = new Set([...oyun.keys(), ...sure.keys()]);
  const l = [...uidler].map((uid) => {
    const op = oyun.get(uid) || 0, s = sure.get(uid) || { puan: 0, ms: 0 };
    return { uid, oyunPuani: op, surePuani: s.puan, sureMs: s.ms, toplam: op + s.puan, sira: 0 };
  }).filter((x) => x.toplam > 0);
  l.sort((a, b) => b.toplam - a.toplam || b.oyunPuani - a.oyunPuani || (a.uid < b.uid ? -1 : 1));
  let onceki = -1, sira = 0;
  l.forEach((x, i) => { if (x.toplam !== onceki) { sira = i + 1; onceki = x.toplam; } x.sira = sira; });
  return l;
}

export const DONEMLER = ['hafta', 'tum'] as const;
export type Donem = (typeof DONEMLER)[number];
/** Haftanın başı (Pazartesi 00:00, Türkiye saati UTC+3) */
export function haftaBasi(z: number): number {
  const TR_MS = 3 * 3_600_000, gun = 86_400_000;
  const yerel = z + TR_MS, gunNo = Math.floor(yerel / gun), haftaGunu = (gunNo + 3) % 7; // 1970-01-01 Perşembe → Pzt=0
  return (gunNo - haftaGunu) * gun - TR_MS;
}
export const haftaNo = (z: number) => Math.floor((haftaBasi(z) + 3 * 3_600_000) / HAFTA_MS);
