/**
 * King — saf kural motoru, 4 oyuncu, 52'lik deste, 20 el (bütün maç tek motor durumunda).
 *  - Her elde sırası gelen (seçen) oyunu seçer ve ilk kartı o atar. Her oyuncu 5 kez seçer: 3 ceza + 2 koz.
 *    Altı cezanın (el almaz, kupa almaz, erkek almaz, kız almaz, rıfkı, son iki) her biri maçta en çok 2 kez oynanır.
 *  - Renge uymak zorunlu. Renk yoksa:
 *      koz elinde koz atmak zorunlu (yerde koz varsa geçebiliyorsan geçmek zorunlu);
 *      kupa almazda kupa, rıfkıda kupa papazı (♥K), erkek almazda papaz/vale, kız almazda kız atmak zorunlu (elinde varsa).
 *  - Kupa almaz ve rıfkıda kupa kırılmadan (biri kupa atmadan) kupayla başlanmaz; koz elinde koz açılmadan kozla başlanmaz
 *    (elde yalnız o renk kaldıysa başlanır).
 *  - Puan: el almaz −50/el, kupa almaz −30/kupa, erkek almaz −60/papaz-vale, kız almaz −100/kız, rıfkı −320,
 *    son iki −180/el (son iki el), koz +50/el. Ceza kartlarının hepsi çıkınca (rıfkı alınınca) el erken biter.
 * Durum düz JSON; `uygula` girdiyi değiştirmez. Gizlilik: eller yalnız sahibine.
 */
import type { ElSonuc, Motor, OdaAyar, Olay, Rng, Takim } from '../tipler';
import { PISTI_RENKLER, type PistiKart, type PistiRenk, kartAd, pistiDeste } from './pisti';

export type KingKart = PistiKart;
export type KingCeza = 'elAlmaz' | 'kupaAlmaz' | 'erkekAlmaz' | 'kizAlmaz' | 'rifki' | 'sonIki';
export type KingOyun = KingCeza | 'koz';
export const KING_CEZALAR: KingCeza[] = ['elAlmaz', 'kupaAlmaz', 'erkekAlmaz', 'kizAlmaz', 'rifki', 'sonIki'];
export const KING_OYUN_AD: Record<KingOyun, string> = {
  elAlmaz: 'El almaz', kupaAlmaz: 'Kupa almaz', erkekAlmaz: 'Erkek almaz', kizAlmaz: 'Kız almaz', rifki: 'Rıfkı', sonIki: 'Son iki', koz: 'Koz',
};
export const KING_OYUN_PUAN: Record<KingOyun, string> = {
  elAlmaz: '−50 / el', kupaAlmaz: '−30 / kupa', erkekAlmaz: '−60 / papaz, vale', kizAlmaz: '−100 / kız', rifki: '−320 (♥K)', sonIki: '−180 / son iki el', koz: '+50 / el',
};
export const KING_EL = 20;
const CEZA_SINIR = 2;
const OYUNCU_CEZA = 3;
const OYUNCU_KOZ = 2;

export type KingHamle = { t: 'sec'; oyun: KingOyun; koz?: PistiRenk } | { t: 'oyna'; kart: number };

export interface KingGecmis { no: number; secen: string; oyun: KingOyun; koz: PistiRenk | null; puan: Record<string, number> }
export interface KingOyuncuGorunum { id: string; kartSayisi: number; alinan: number; ceza: number; koz: number; toplam: number; elPuan: number }
export interface KingGorunum {
  tur: 'king';
  /** Maç içindeki el (1–20) */
  elNo: number;
  sira: string;
  secen: string;
  asama: 'secim' | 'oyun';
  oyun: KingOyun | null;
  koz: PistiRenk | null;
  kirik: boolean;
  oyuncular: KingOyuncuGorunum[];
  elim: KingKart[];
  yasal: number[];
  masa: { o: string; kart: KingKart }[];
  sonEl: { o: string; kart: KingKart }[] | null;
  sonAlan: string | null;
  /** Ceza → maçta kaç kez oynandı */
  cezaSay: Record<KingCeza, number>;
  /** Bakan seçense seçebileceği oyunlar */
  secenekler: KingOyun[];
  gecmis: KingGecmis[];
  cikan: number[];
  bitti: boolean;
}

export interface KingDurum {
  tur: 'king';
  oyuncular: string[];
  /** Maç içindeki el (1–20) */
  no: number;
  /** Maçın ilk seçeni (dizin) */
  ilk: number;
  secen: number;
  kim: number;
  asama: 'secim' | 'oyun';
  oyun: KingOyun | null;
  koz: PistiRenk | null;
  /** Kupa kırıldı (kupa almaz/rıfkı) ya da koz açıldı (koz eli) */
  kirik: boolean;
  eller: Record<string, KingKart[]>;
  masa: { o: string; kart: KingKart }[];
  sonEl: { o: string; kart: KingKart }[] | null;
  sonAlan: string | null;
  /** Bu elde alınan kartlar ve el sayısı */
  alinanKart: Record<string, KingKart[]>;
  alinan: Record<string, number>;
  /** Son iki: 12. ve 13. eli alanlar */
  sonIkiAlan: string[];
  elSirasi: number;
  cezaSay: Record<KingCeza, number>;
  secim: Record<string, { ceza: number; koz: number }>;
  toplam: Record<string, number>;
  gecmis: KingGecmis[];
  cikan: number[];
  zorluk: 'kolay' | 'orta' | 'zor';
  sonuc: ElSonuc | null;
}

export const kingGuc = (k: KingKart) => (k.d === 1 ? 14 : k.d);
const rs = (rng: Rng, n: number): number => { const x = Math.floor(rng() * n); return x >= 0 && x < n ? x : 0; };
const kopya = (d: KingDurum): KingDurum => JSON.parse(JSON.stringify(d));
const sirala = (el: KingKart[]) => el.sort((a, b) => PISTI_RENKLER.indexOf(a.renk) - PISTI_RENKLER.indexOf(b.renk) || kingGuc(a) - kingGuc(b));
const rifkiMi = (k: KingKart) => k.renk === 'kupa' && k.d === 13;

/** Bu oyunda kartın cezası var mı (atılması zorunlu ve bot için "atılacak" kart) */
export function cezaKart(oyun: KingOyun | null, k: KingKart): boolean {
  if (oyun === 'kupaAlmaz') return k.renk === 'kupa';
  if (oyun === 'rifki') return rifkiMi(k);
  if (oyun === 'erkekAlmaz') return k.d === 13 || k.d === 11;
  if (oyun === 'kizAlmaz') return k.d === 12;
  return false;
}

/** Yerdeki eli kim alıyor (dizin) */
export function kingKazanan(masa: { kart: KingKart }[], koz: PistiRenk | null): number {
  const ilk = masa[0].kart.renk;
  let en = 0;
  for (let i = 1; i < masa.length; i++) {
    const a = masa[i].kart, b = masa[en].kart;
    const aKoz = a.renk === koz, bKoz = b.renk === koz;
    if (aKoz && !bKoz) en = i;
    else if (aKoz === bKoz && a.renk === b.renk && kingGuc(a) > kingGuc(b)) en = i;
    else if (!aKoz && !bKoz && a.renk === ilk && b.renk !== ilk) en = i;
  }
  return en;
}

/** Yasal kartlar (başlıktaki kurallar) */
export function kingYasal(el: KingKart[], masa: { kart: KingKart }[], oyun: KingOyun | null, koz: PistiRenk | null, kirik: boolean): KingKart[] {
  if (!el.length) return [];
  if (!masa.length) {
    const yasakRenk: PistiRenk | null = oyun === 'koz' ? koz : oyun === 'kupaAlmaz' || oyun === 'rifki' ? 'kupa' : null;
    if (!yasakRenk || kirik) return el;
    const diger = el.filter((k) => k.renk !== yasakRenk);
    return diger.length ? diger : el;
  }
  const ilk = masa[0].kart.renk;
  const uyan = el.filter((k) => k.renk === ilk);
  if (uyan.length) return uyan;
  if (oyun === 'koz' && koz) {
    const kozlar = el.filter((k) => k.renk === koz);
    if (!kozlar.length) return el;
    const enIyi = masa[kingKazanan(masa, koz)].kart;
    if (enIyi.renk === koz) { const gecen = kozlar.filter((k) => kingGuc(k) > kingGuc(enIyi)); return gecen.length ? gecen : kozlar; }
    return kozlar;
  }
  const ceza = el.filter((k) => cezaKart(oyun, k));
  return ceza.length ? ceza : el;
}

/** Bu oyuncu şu an hangi oyunları seçebilir */
export function kingSecenekler(cezaSay: Record<KingCeza, number>, secim: { ceza: number; koz: number }): KingOyun[] {
  const l: KingOyun[] = [];
  if (secim.ceza < OYUNCU_CEZA) for (const c of KING_CEZALAR) if (cezaSay[c] < CEZA_SINIR) l.push(c);
  if (secim.koz < OYUNCU_KOZ) l.push('koz');
  return l;
}

function dagit(d: KingDurum, rng: Rng): void {
  const deste = pistiDeste();
  for (let i = deste.length - 1; i > 0; i--) { const j = rs(rng, i + 1); [deste[i], deste[j]] = [deste[j], deste[i]]; }
  d.oyuncular.forEach((id, i) => { d.eller[id] = sirala(deste.slice(i * 13, (i + 1) * 13)); });
  d.secen = (d.ilk + d.no - 1) % d.oyuncular.length;
  d.kim = d.secen;
  d.asama = 'secim'; d.oyun = null; d.koz = null; d.kirik = false;
  d.masa = []; d.sonEl = null; d.sonAlan = null; d.cikan = []; d.sonIkiAlan = []; d.elSirasi = 0;
  d.alinanKart = Object.fromEntries(d.oyuncular.map((id) => [id, []]));
  d.alinan = Object.fromEntries(d.oyuncular.map((id) => [id, 0]));
}

function elBaslat(g: { oyuncular: { id: string; takim?: Takim }[]; elNo: number; baslayan: number; rng: Rng; ayar?: Partial<OdaAyar> }): KingDurum {
  const oyuncular = g.oyuncular.map((o) => o.id);
  if (oyuncular.length !== 4 || new Set(oyuncular).size !== 4) throw new Error('King 4 oyuncuyla oynanır.');
  const z = (g.ayar as { botZorluk?: string } | undefined)?.botZorluk;
  const ilk = Number.isInteger(g.baslayan) ? ((g.baslayan % 4) + 4) % 4 : 0;
  const d: KingDurum = {
    tur: 'king', oyuncular, no: 1, ilk, secen: ilk, kim: ilk, asama: 'secim', oyun: null, koz: null, kirik: false,
    eller: {}, masa: [], sonEl: null, sonAlan: null, alinanKart: {}, alinan: {}, sonIkiAlan: [], elSirasi: 0,
    cezaSay: { elAlmaz: 0, kupaAlmaz: 0, erkekAlmaz: 0, kizAlmaz: 0, rifki: 0, sonIki: 0 },
    secim: Object.fromEntries(oyuncular.map((id) => [id, { ceza: 0, koz: 0 }])),
    toplam: Object.fromEntries(oyuncular.map((id) => [id, 0])), gecmis: [], cikan: [],
    zorluk: z === 'kolay' || z === 'zor' ? z : 'orta', sonuc: null,
  };
  dagit(d, g.rng);
  return d;
}

/** Elin puanı (oyuncu → puan) */
export function kingElPuan(oyun: KingOyun, alinanKart: Record<string, KingKart[]>, alinan: Record<string, number>, sonIkiAlan: string[]): Record<string, number> {
  const p: Record<string, number> = {};
  for (const id of Object.keys(alinan)) {
    const k = alinanKart[id] || [];
    p[id] = oyun === 'koz' ? 50 * alinan[id]
      : oyun === 'elAlmaz' ? -50 * alinan[id]
      : oyun === 'kupaAlmaz' ? -30 * k.filter((x) => x.renk === 'kupa').length
      : oyun === 'erkekAlmaz' ? -60 * k.filter((x) => x.d === 13 || x.d === 11).length
      : oyun === 'kizAlmaz' ? -100 * k.filter((x) => x.d === 12).length
      : oyun === 'rifki' ? (k.some(rifkiMi) ? -320 : 0)
      : -180 * sonIkiAlan.filter((x) => x === id).length;
  }
  return p;
}

/** Ceza kartlarının hepsi çıktı mı (el erken biter) */
function erkenBitti(d: KingDurum): boolean {
  const al = Object.values(d.alinanKart).flat();
  if (d.oyun === 'kupaAlmaz') return al.filter((k) => k.renk === 'kupa').length === 13;
  if (d.oyun === 'erkekAlmaz') return al.filter((k) => k.d === 13 || k.d === 11).length === 8;
  if (d.oyun === 'kizAlmaz') return al.filter((k) => k.d === 12).length === 4;
  if (d.oyun === 'rifki') return al.some(rifkiMi);
  return false;
}

function macSonucu(d: KingDurum): ElSonuc {
  const enIyi = Math.max(...d.oyuncular.map((id) => d.toplam[id]));
  const satirlar = d.oyuncular.map((id) => {
    const koz = d.gecmis.filter((g) => g.oyun === 'koz').reduce((a, g) => a + g.puan[id], 0);
    const ceza = d.gecmis.filter((g) => g.oyun !== 'koz').reduce((a, g) => a + g.puan[id], 0);
    return { id, puan: d.toplam[id], kalan: 0, kazandi: d.toplam[id] === enIyi, cezalar: [], aciklama: `Koz +${koz} · ceza ${ceza}` };
  });
  return { neden: 'bitti', kazananlar: satirlar.filter((s) => s.kazandi).map((s) => s.id), satirlar };
}

function uygula(durum: unknown, oyuncu: string, hamle: unknown, rng: Rng): { durum: unknown; olaylar: Olay[] } | { hata: string } {
  const d0 = durum as KingDurum;
  if (!d0 || d0.tur !== 'king' || !Array.isArray(d0.oyuncular)) return { hata: 'Geçersiz durum.' };
  if (d0.sonuc) return { hata: 'Maç bitti.' };
  if (!d0.oyuncular.includes(oyuncu)) return { hata: 'Bu masada oyuncu değilsin.' };
  if (d0.oyuncular[d0.kim] !== oyuncu) return { hata: 'Sıra sende değil.' };
  const h = hamle as Partial<KingHamle> | null;
  if (!h || typeof h.t !== 'string') return { hata: 'Geçersiz hamle.' };
  const d = kopya(d0);
  const olaylar: Olay[] = [];

  if (d.asama === 'secim') {
    if (h.t !== 'sec') return { hata: 'Önce bu elin oyununu seç.' };
    const oyun = (h as { oyun: KingOyun }).oyun;
    const sec = kingSecenekler(d.cezaSay, d.secim[oyuncu]);
    if (!sec.includes(oyun)) return { hata: oyun === 'koz' ? 'Koz hakkın kalmadı.' : 'Bu oyunu seçemezsin (hakkın ya da oyunun sayısı doldu).' };
    if (oyun === 'koz') {
      const r = (h as { koz?: PistiRenk }).koz;
      if (!r || !PISTI_RENKLER.includes(r)) return { hata: 'Koz rengini seç.' };
      d.koz = r; d.secim[oyuncu].koz++;
    } else { d.cezaSay[oyun]++; d.secim[oyuncu].ceza++; }
    d.oyun = oyun; d.asama = 'oyun';
    olaylar.push({ t: 'oyunSecildi', o: oyuncu, oyun, ...(d.koz ? { renk: d.koz } : {}) });
    olaylar.push({ t: 'sira', o: oyuncu });
    return { durum: d, olaylar };
  }

  if (h.t !== 'oyna' || typeof (h as { kart: unknown }).kart !== 'number') return { hata: 'Bir kart oyna.' };
  const el = d.eller[oyuncu];
  const ki = el.findIndex((k) => k.id === (h as { kart: number }).kart);
  if (ki < 0) return { hata: 'Bu kart elinde yok.' };
  const kart = el[ki];
  if (!kingYasal(el, d.masa, d.oyun, d.koz, d.kirik).some((k) => k.id === kart.id)) {
    if (!d.masa.length) return { hata: d.oyun === 'koz' ? 'Koz açılmadan kozla başlanamaz.' : 'Kupa kırılmadan kupayla başlanamaz.' };
    const ilk = d.masa[0].kart.renk;
    if (el.some((k) => k.renk === ilk)) return { hata: 'Yerdeki renge uymak zorundasın.' };
    if (d.oyun === 'koz') return { hata: kart.renk === d.koz ? 'Yerdeki kozu geçebiliyorsan geçmek zorundasın.' : 'Renk yoksa koz atmak zorundasın.' };
    return { hata: d.oyun === 'rifki' ? 'Rengin yoksa rıfkıyı (♥K) atmak zorundasın.' : d.oyun === 'kupaAlmaz' ? 'Rengin yoksa kupa atmak zorundasın.' : d.oyun === 'kizAlmaz' ? 'Rengin yoksa kız atmak zorundasın.' : 'Rengin yoksa papaz ya da vale atmak zorundasın.' };
  }
  el.splice(ki, 1);
  d.masa.push({ o: oyuncu, kart });
  d.cikan.push(kart.id);
  const kirRenk = d.oyun === 'koz' ? d.koz : d.oyun === 'kupaAlmaz' || d.oyun === 'rifki' ? 'kupa' : null;
  if (kirRenk && kart.renk === kirRenk && !d.kirik) { d.kirik = true; olaylar.push({ t: 'kirildi', o: oyuncu, renk: kirRenk }); }
  olaylar.push({ t: 'oynadi', o: oyuncu, kart });
  if (d.masa.length < d.oyuncular.length) {
    d.kim = (d.kim + 1) % d.oyuncular.length;
    olaylar.push({ t: 'sira', o: d.oyuncular[d.kim] });
    return { durum: d, olaylar };
  }
  const alan = d.masa[kingKazanan(d.masa, d.koz)].o;
  d.elSirasi++;
  d.alinan[alan]++;
  d.alinanKart[alan].push(...d.masa.map((x) => x.kart));
  if (d.elSirasi >= 12) d.sonIkiAlan.push(alan);
  const cezali = d.masa.some((x) => cezaKart(d.oyun, x.kart));
  d.sonEl = d.masa; d.sonAlan = alan; d.masa = [];
  olaylar.push({ t: 'aldi', o: alan, ...(cezali || d.oyun === 'elAlmaz' || (d.oyun === 'sonIki' && d.elSirasi >= 12) ? { ceza: true } : {}) });
  if (d.oyuncular.every((id) => !d.eller[id].length) || erkenBitti(d)) {
    const puan = kingElPuan(d.oyun!, d.alinanKart, d.alinan, d.sonIkiAlan);
    for (const id of d.oyuncular) d.toplam[id] += puan[id];
    d.gecmis.push({ no: d.no, secen: d.oyuncular[d.secen], oyun: d.oyun!, koz: d.koz, puan });
    olaylar.push({ t: 'kingElBitti', oyun: d.oyun, puan });
    if (d.no >= KING_EL) {
      d.sonuc = macSonucu(d);
      olaylar.push({ t: 'elBitti' });
      return { durum: d, olaylar };
    }
    d.no++;
    const sonEl = d.sonEl, sonAlan = d.sonAlan;
    dagit(d, rng);
    d.sonEl = sonEl; d.sonAlan = sonAlan;
    olaylar.push({ t: 'dagit' });
    olaylar.push({ t: 'sira', o: d.oyuncular[d.kim] });
    return { durum: d, olaylar };
  }
  d.kim = d.oyuncular.indexOf(alan);
  olaylar.push({ t: 'sira', o: alan });
  return { durum: d, olaylar };
}

function gorunum(durum: unknown, bakan: string | null): KingGorunum {
  const d = durum as KingDurum;
  const sira = d.oyuncular[d.kim];
  const elim = bakan && d.eller[bakan] ? d.eller[bakan].map((k) => ({ ...k })) : [];
  const elPuan = d.oyun ? kingElPuan(d.oyun, d.alinanKart, d.alinan, d.sonIkiAlan) : {};
  return {
    tur: 'king', elNo: d.no, sira, secen: d.oyuncular[d.secen], asama: d.asama, oyun: d.oyun, koz: d.koz, kirik: d.kirik,
    oyuncular: d.oyuncular.map((id) => ({ id, kartSayisi: d.eller[id].length, alinan: d.alinan[id], ceza: d.secim[id].ceza, koz: d.secim[id].koz, toplam: d.toplam[id], elPuan: elPuan[id] ?? 0 })),
    elim,
    yasal: !d.sonuc && d.asama === 'oyun' && bakan === sira ? kingYasal(elim, d.masa, d.oyun, d.koz, d.kirik).map((k) => k.id) : [],
    masa: d.masa.map((x) => ({ o: x.o, kart: { ...x.kart } })),
    sonEl: d.sonEl ? d.sonEl.map((x) => ({ o: x.o, kart: { ...x.kart } })) : null,
    sonAlan: d.sonAlan,
    cezaSay: { ...d.cezaSay },
    secenekler: !d.sonuc && d.asama === 'secim' && bakan === sira ? kingSecenekler(d.cezaSay, d.secim[bakan]) : [],
    gecmis: d.gecmis.map((g) => ({ ...g, puan: { ...g.puan } })),
    cikan: d.cikan.slice(), bitti: !!d.sonuc,
  };
}

/* ------------------------------------------------------------------ bot + ipucu ------------------------------------------------------------------ */

const renkKartlari = (el: KingKart[], r: PistiRenk) => el.filter((k) => k.renk === r).sort((a, b) => kingGuc(a) - kingGuc(b));

/** Koz elinde tahmini el sayısı */
function kozGucu(el: KingKart[], koz: PistiRenk): number {
  let t = 0;
  for (const r of PISTI_RENKLER) {
    const g = renkKartlari(el, r).map(kingGuc);
    if (r === koz) t += g.filter((x) => x >= 13).length + (g.includes(12) && g.length >= 3 ? 0.6 : 0) + Math.max(0, g.length - 3) * 0.9;
    else {
      if (g.includes(14)) t += 1;
      if (g.includes(13) && g.length >= 2) t += 0.6;
      if (g.length <= 1 && el.some((k) => k.renk === koz)) t += g.length === 0 ? 0.8 : 0.4;
    }
  }
  return t;
}

function enIyiKoz(el: KingKart[]): PistiRenk {
  let en: PistiRenk = 'maca', ep = -1;
  for (const r of PISTI_RENKLER) { const p = kozGucu(el, r) + renkKartlari(el, r).length * 0.01; if (p > ep) { ep = p; en = r; } }
  return en;
}

/** Ceza oyununda tahmini kayıp (puan, pozitif) */
function cezaRiski(el: KingKart[], oyun: KingCeza): number {
  const yuksek = (k: KingKart) => Math.max(0, kingGuc(k) - 8) / 6; // 9..A → 0.17..1
  const kisaKoruma = (r: PistiRenk) => { const l = renkKartlari(el, r); const alt = l.filter((k) => kingGuc(k) <= 6).length; return alt >= 2 ? 0.4 : alt === 1 ? 0.7 : 1; };
  if (oyun === 'elAlmaz') return el.reduce((a, k) => a + yuksek(k) * kisaKoruma(k.renk), 0) * 50 * 0.6;
  if (oyun === 'sonIki') return el.filter((k) => kingGuc(k) >= 12).length * 30 + Math.max(0, ...PISTI_RENKLER.map((r) => renkKartlari(el, r).length - 4)) * 40;
  if (oyun === 'kupaAlmaz') { const k = renkKartlari(el, 'kupa'); return k.reduce((a, x) => a + yuksek(x), 0) * 30 * 2.5 + (k.length <= 1 ? 20 : 0) + el.filter((x) => kingGuc(x) >= 13 && x.renk !== 'kupa').length * 15; }
  if (oyun === 'rifki') { const k = renkKartlari(el, 'kupa'); const var_ = k.some(rifkiMi); return var_ ? (k.length <= 2 ? 260 : k.length <= 4 ? 150 : 80) : (k.some((x) => x.d === 1) && k.length <= 2 ? 110 : 30); }
  if (oyun === 'erkekAlmaz') return el.filter((k) => k.d === 13 || k.d === 11).reduce((a, k) => a + 60 * kisaKoruma(k.renk) * (k.d === 13 ? 0.8 : 0.5), 0) + el.filter((k) => k.d === 1).length * 25;
  return el.filter((k) => k.d === 12).reduce((a, k) => a + 100 * kisaKoruma(k.renk) * 0.7, 0) + el.filter((k) => k.d === 1 || k.d === 13).length * 20;
}

export interface KingOneri { hamle: KingHamle; neden: string }

/** Seçim: kalan haklara göre en uygun oyun */
export function kingSecimOneri(el: KingKart[], secenekler: KingOyun[], kalanCeza: number, kalanKoz: number): KingOneri {
  const koz = enIyiKoz(el);
  const kg = kozGucu(el, koz);
  const cezalar = secenekler.filter((o): o is KingCeza => o !== 'koz').sort((a, b) => cezaRiski(el, a) - cezaRiski(el, b));
  const kozOlur = secenekler.includes('koz');
  // Kalan seçim hakları tek türe kilitliyse onu seç; koz eli güçlüyse koz
  if (kozOlur && (!cezalar.length || kg >= 5.5 || (kalanCeza === 0))) return { hamle: { t: 'sec', oyun: 'koz', koz }, neden: `Elin ${PISTI_RENK_TR[koz]} kozla yaklaşık ${Math.round(kg)} el alır: koz seç.` };
  if (cezalar.length) {
    const c = cezalar[0];
    // Koz hakkı çok ve ceza hakkı azsa kozu da düşün
    if (kozOlur && kalanKoz >= kalanCeza && kg >= 4.5) return { hamle: { t: 'sec', oyun: 'koz', koz }, neden: `Elin ${PISTI_RENK_TR[koz]} kozla güçlü: koz seç.` };
    return { hamle: { t: 'sec', oyun: c }, neden: `${KING_OYUN_AD[c]} bu elle en az ceza yedirecek oyun.` };
  }
  return { hamle: { t: 'sec', oyun: 'koz', koz }, neden: 'Yalnız koz seçebilirsin.' };
}

const PISTI_RENK_TR: Record<PistiRenk, string> = { maca: 'maça', kupa: 'kupa', karo: 'karo', sinek: 'sinek' };

/** Kart seçimi (bot ve ipucu) */
export function kingKartOneri(g: Pick<KingGorunum, 'elim' | 'masa' | 'oyun' | 'koz' | 'kirik' | 'cikan' | 'oyuncular'>): KingOneri | null {
  const yasal = kingYasal(g.elim, g.masa, g.oyun, g.koz, g.kirik);
  if (!yasal.length) return null;
  const kucukten = [...yasal].sort((a, b) => kingGuc(a) - kingGuc(b));
  const oyna = (k: KingKart, neden: string): KingOneri => ({ hamle: { t: 'oyna', kart: k.id }, neden });
  const cikan = new Set(g.cikan);
  const elimde = new Set(g.elim.map((k) => k.id));
  const enBuyukMu = (k: KingKart) => { for (let gg = kingGuc(k) + 1; gg <= 14; gg++) { const id = PISTI_RENKLER.indexOf(k.renk) * 13 + (gg === 14 ? 0 : gg - 1); if (!cikan.has(id) && !elimde.has(id)) return false; } return true; };

  if (g.oyun === 'koz') {
    if (!g.masa.length) {
      const kesin = yasal.filter((k) => enBuyukMu(k)).sort((a, b) => (a.renk === g.koz ? 1 : 0) - (b.renk === g.koz ? 1 : 0) || kingGuc(b) - kingGuc(a));
      if (kesin.length) return oyna(kesin[0], `${kartAd(kesin[0])} bu renkte kalan en büyük kart: eli alırsın.`);
      const say = (r: PistiRenk) => g.elim.filter((k) => k.renk === r).length;
      const k = [...kucukten].sort((a, b) => (a.renk === g.koz ? 1 : 0) - (b.renk === g.koz ? 1 : 0) || say(b.renk) - say(a.renk) || kingGuc(a) - kingGuc(b))[0];
      return oyna(k, `Kesin alacağın kart yok; ${kartAd(k)} ile başla.`);
    }
    const enIyi = g.masa[kingKazanan(g.masa, g.koz)].kart;
    const yener = (k: KingKart) => kingKazanan([...g.masa, { kart: k }], g.koz) === g.masa.length;
    const kazandiran = kucukten.filter(yener);
    const son = g.masa.length === g.oyuncular.length - 1;
    if (kazandiran.length) {
      const k = son ? kazandiran[0] : (kazandiran.find((x) => x.renk !== g.koz && enBuyukMu(x)) ?? kazandiran[kazandiran.length - 1]);
      return oyna(k, `${kartAd(k)} yerdeki ${kartAd(enIyi)} kartını geçer.`);
    }
    const k = [...kucukten].sort((a, b) => (a.renk === g.koz ? 1 : 0) - (b.renk === g.koz ? 1 : 0) || kingGuc(a) - kingGuc(b))[0];
    return oyna(k, `Bu eli alamazsın; en küçük kartın ${kartAd(k)} gitsin.`);
  }

  // Ceza oyunları: el almamaya çalış, ceza kartlarını başkasına yedir
  const cezaMi = (k: KingKart) => cezaKart(g.oyun, k);
  if (!g.masa.length) {
    // En kısa renkten en küçük kartla başla; ceza kartıyla başlama
    const say = (r: PistiRenk) => g.elim.filter((k) => k.renk === r).length;
    const k = [...yasal].sort((a, b) => (cezaMi(a) ? 1 : 0) - (cezaMi(b) ? 1 : 0) || kingGuc(a) - kingGuc(b) || say(a.renk) - say(b.renk))[0];
    return oyna(k, `${kartAd(k)} ile küçükten başla; eli almamaya çalış.`);
  }
  const enIyi = g.masa[kingKazanan(g.masa, null)].kart;
  const ilk = g.masa[0].kart.renk;
  if (!yasal.some((k) => k.renk === ilk)) {
    // Renk yok: ceza kartı (zorunlu olabilir) ya da en büyük kart
    const k = [...yasal].sort((a, b) => (cezaMi(b) ? 1 : 0) - (cezaMi(a) ? 1 : 0) || kingGuc(b) - kingGuc(a))[0];
    return oyna(k, cezaMi(k) ? `Rengin yok: ${kartAd(k)} kartını eli alana yedir.` : `Rengin yok: en büyük kartın ${kartAd(k)} gitsin.`);
  }
  const alti = kucukten.filter((k) => kingGuc(k) < kingGuc(enIyi));
  if (alti.length) {
    const k = [...alti].sort((a, b) => (cezaMi(b) ? 1 : 0) - (cezaMi(a) ? 1 : 0) || kingGuc(b) - kingGuc(a))[0];
    return oyna(k, `${kartAd(k)} yerdeki ${kartAd(enIyi)} kartının altında kalır: eli almazsın.`);
  }
  // Eli alacaksın: son oyuncuysan en büyüğü (ceza olmayanı), değilsen en küçüğü
  const son = g.masa.length === g.oyuncular.length - 1;
  const k = son ? [...kucukten].sort((a, b) => (cezaMi(a) ? 1 : 0) - (cezaMi(b) ? 1 : 0) || kingGuc(b) - kingGuc(a))[0] : kucukten[0];
  return oyna(k, `Altında kalacak kartın yok; ${kartAd(k)} oyna.`);
}

export function kingOneri(g: KingGorunum, ben: string): KingOneri | null {
  if (g.bitti || g.sira !== ben) return null;
  if (g.asama === 'secim') {
    const p = g.oyuncular.find((x) => x.id === ben);
    if (!p || !g.secenekler.length) return null;
    return kingSecimOneri(g.elim, g.secenekler, OYUNCU_CEZA - p.ceza, OYUNCU_KOZ - p.koz);
  }
  return kingKartOneri(g);
}

function botHamle(durum: unknown, bot: string, _rng: Rng): KingHamle | null {
  const d = durum as KingDurum;
  if (d.sonuc || d.oyuncular[d.kim] !== bot) return null;
  const g = gorunum(d, bot);
  if (d.asama === 'secim') {
    const s = d.secim[bot];
    return kingSecimOneri(g.elim, g.secenekler, OYUNCU_CEZA - s.ceza, OYUNCU_KOZ - s.koz).hamle;
  }
  // Kolay bot ara sıra (belirlenimci) rastgele yasal kart atar
  if (d.zorluk === 'kolay' && (d.cikan.length * 7 + d.kim * 3 + d.no) % 4 === 0) { const y = kingYasal(g.elim, g.masa, g.oyun, g.koz, g.kirik); return { t: 'oyna', kart: y[(d.cikan.length * 5) % y.length].id }; }
  return kingKartOneri(g)?.hamle ?? null;
}

export const kingMotor: Motor = {
  tur: 'king',
  min: 4,
  max: 4,
  elBaslat,
  uygula,
  gorunum: gorunum as unknown as Motor['gorunum'],
  botHamle,
  sonuc: (durum) => (durum as KingDurum).sonuc,
};
