/**
 * Batak (İhaleli) — saf kural motoru, 2–4 oyuncu, 52'lik deste.
 *  - 4 kişi: 13'er kart · 3 kişi: ♣2 çıkar, 17'şer · 2 kişi: 13'er kart, kalan 26 kart kapalı kalır.
 *  - İhale: sırayla en az `ihaleMin` ile başlanır, her söz öncekini geçmeli; pas diyen ihaleden çıkar. Herkes pas derse
 *    ilk söz sırası olan en az ihaleyi üstlenir. İhaleyi alan kozu seçer ve ilk kartı o atar.
 *  - Oyun: yerdeki renge uymak zorunlu; uyarken yerdeki en büyüğü geçebiliyorsan geçmek zorunlu (koz atılmışsa değil).
 *    Renk yoksa koz atmak zorunlu (yerde koz varsa geçebiliyorsan geçmek zorunlu). Koz açılmadan (biri renge uyamayıp
 *    koz atmadan) kozla başlanamaz; elde yalnız koz kaldıysa başlanır.
 *  - Puan: ihaleyi alan sözünü tutturursa aldığı el kadar, tutturamazsa −ihale (batar). Öbürleri aldığı el kadar;
 *    hiç el almayan −ihaleMin/… değil 0 (Türk usulü sade puan).
 * Eşli (yalnız 4 kişi, `batakEsli`): karşılıklı oturanlar (0–2, 1–3) ortak. İhaleyi tutturmak için ihalecinin takımının
 *  aldığı el sayılır; tutarsa takım aldığı el kadar, batarsa −ihale; öbür takım aldığı el kadar. Puan iki ortağa da yazılır.
 * Durum düz JSON; `uygula` girdiyi değiştirmez. Gizlilik: eller yalnız sahibine; kapalı kartlar hiçbir görünümde yok.
 */
import type { ElSonuc, Motor, OdaAyar, Olay, Rng, Takim } from '../tipler';
import { PISTI_RENKLER, type PistiKart, type PistiRenk, kartAd, pistiDeste } from './pisti';

export type BatakKart = PistiKart;
export type BatakHamle = { t: 'ihale'; n: number } | { t: 'pas' } | { t: 'koz'; renk: PistiRenk } | { t: 'oyna'; kart: number };

export interface BatakOyuncuGorunum { id: string; takim: 'A' | 'B' | null; kartSayisi: number; alinan: number; pas: boolean; soz: number | null }
export interface BatakGorunum {
  tur: 'batak';
  elNo: number;
  sira: string;
  asama: 'ihale' | 'koz' | 'oyun';
  oyuncular: BatakOyuncuGorunum[];
  elim: BatakKart[];
  /** Bakanın sırası ve oyun aşamasıysa oynayabileceği kart kimlikleri */
  yasal: number[];
  ihale: { en: number; kim: string | null; min: number; max: number };
  koz: PistiRenk | null;
  kozAcildi: boolean;
  masa: { o: string; kart: BatakKart }[];
  /** Son alınan el (gösterim) */
  sonEl: { o: string; kart: BatakKart }[] | null;
  sonAlan: string | null;
  /** Elde kaç el oynanır */
  elKart: number;
  /** 4 kişilik eşli oyun */
  esli: boolean;
  /** Çıkmış kartlar (herkesin gördüğü), kimlik */
  cikan: number[];
  bitti: boolean;
}

export interface BatakDurum {
  tur: 'batak';
  elNo: number;
  oyuncular: string[];
  kim: number;
  asama: 'ihale' | 'koz' | 'oyun';
  eller: Record<string, BatakKart[]>;
  ihaleMin: number;
  /** İhaleye ilk söz veren (herkes pas derse ihale onda kalır) */
  bas: number;
  en: number;
  ihaleci: string | null;
  pas: string[];
  soz: Record<string, number>;
  koz: PistiRenk | null;
  kozAcildi: boolean;
  masa: { o: string; kart: BatakKart }[];
  sonEl: { o: string; kart: BatakKart }[] | null;
  sonAlan: string | null;
  alinan: Record<string, number>;
  cikan: number[];
  elKart: number;
  esli?: boolean;
  zorluk?: 'kolay' | 'orta' | 'zor';
  sonuc: ElSonuc | null;
}

/** Eşlide ortak (karşı koltuk), değilse null */
export const ortakBul = (oyuncular: string[], esli: boolean | undefined, id: string): string | null => {
  if (!esli || oyuncular.length !== 4) return null;
  const i = oyuncular.indexOf(id);
  return i < 0 ? null : oyuncular[(i + 2) % 4];
};
export const guc = (k: BatakKart) => (k.d === 1 ? 14 : k.d);
const rs = (rng: Rng, n: number): number => { const x = Math.floor(rng() * n); return x >= 0 && x < n ? x : 0; };
const kopya = (d: BatakDurum): BatakDurum => JSON.parse(JSON.stringify(d));
const sirala = (el: BatakKart[]) => el.sort((a, b) => PISTI_RENKLER.indexOf(a.renk) - PISTI_RENKLER.indexOf(b.renk) || guc(a) - guc(b));

/** Yerdeki eli kim alıyor (dizin) */
export function kazananDizin(masa: { kart: BatakKart }[], koz: PistiRenk | null): number {
  const ilk = masa[0].kart.renk;
  let en = 0;
  for (let i = 1; i < masa.length; i++) {
    const a = masa[i].kart, b = masa[en].kart;
    const aKoz = a.renk === koz, bKoz = b.renk === koz;
    if (aKoz && !bKoz) en = i;
    else if (aKoz === bKoz && a.renk === b.renk && guc(a) > guc(b)) en = i;
    else if (!aKoz && !bKoz && a.renk === ilk && b.renk !== ilk) en = i;
  }
  return en;
}

/** Yasal kartlar (kurallar başlıktaki gibi) */
export function yasalKartlar(el: BatakKart[], masa: { kart: BatakKart }[], koz: PistiRenk | null, kozAcildi: boolean): BatakKart[] {
  if (!el.length) return [];
  if (!masa.length) {
    const kozsuz = el.filter((k) => k.renk !== koz);
    return kozAcildi || !kozsuz.length ? el : kozsuz;
  }
  const ilk = masa[0].kart.renk;
  const enIyi = masa[kazananDizin(masa, koz)].kart;
  const uyan = el.filter((k) => k.renk === ilk);
  if (uyan.length) {
    if (enIyi.renk !== ilk) return uyan; // kozla kesilmiş: istediğin uyan kartı at
    const gecen = uyan.filter((k) => guc(k) > guc(enIyi));
    return gecen.length ? gecen : uyan;
  }
  const kozlar = koz ? el.filter((k) => k.renk === koz) : [];
  if (kozlar.length) {
    if (enIyi.renk === koz) { const gecen = kozlar.filter((k) => guc(k) > guc(enIyi)); return gecen.length ? gecen : kozlar; }
    return kozlar;
  }
  return el;
}

function elBaslat(g: { oyuncular: { id: string; takim?: Takim }[]; elNo: number; baslayan: number; rng: Rng; ayar?: Partial<OdaAyar> }): BatakDurum {
  const oyuncular = g.oyuncular.map((o) => o.id);
  const n = oyuncular.length;
  if (n < 2 || n > 4 || new Set(oyuncular).size !== n) throw new Error('Batak 2–4 oyuncuyla oynanır.');
  let deste = pistiDeste();
  if (n === 3) deste = deste.filter((k) => !(k.renk === 'sinek' && k.d === 2));
  for (let i = deste.length - 1; i > 0; i--) { const j = rs(g.rng, i + 1); [deste[i], deste[j]] = [deste[j], deste[i]]; }
  const elKart = n === 3 ? 17 : 13;
  const eller: Record<string, BatakKart[]> = {};
  oyuncular.forEach((id, i) => { eller[id] = sirala(deste.slice(i * elKart, (i + 1) * elKart)); });
  const z = (g.ayar as { botZorluk?: string } | undefined)?.botZorluk;
  return {
    tur: 'batak', elNo: g.elNo, oyuncular, kim: Number.isInteger(g.baslayan) ? ((g.baslayan % n) + n) % n : 0,
    asama: 'ihale', eller, bas: Number.isInteger(g.baslayan) ? ((g.baslayan % n) + n) % n : 0, ihaleMin: n === 3 ? 6 : 5, en: 0, ihaleci: null, pas: [], soz: {},
    koz: null, kozAcildi: false, masa: [], sonEl: null, sonAlan: null,
    alinan: Object.fromEntries(oyuncular.map((id) => [id, 0])), cikan: [], elKart, esli: n === 4 && g.ayar?.batakEsli === true,
    zorluk: z === 'kolay' || z === 'zor' ? z : 'orta', sonuc: null,
  };
}

function sonrakiIhale(d: BatakDurum): number {
  const n = d.oyuncular.length;
  for (let a = 1; a <= n; a++) { const i = (d.kim + a) % n; if (!d.pas.includes(d.oyuncular[i])) return i; }
  return d.kim;
}

function ihaleBitir(d: BatakDurum, olaylar: Olay[]): void {
  if (!d.ihaleci) { d.ihaleci = d.oyuncular[d.bas]; d.en = d.ihaleMin; d.soz[d.ihaleci] = d.en; olaylar.push({ t: 'ihaleZorla', o: d.ihaleci, n: d.en }); }
  d.asama = 'koz';
  d.kim = d.oyuncular.indexOf(d.ihaleci);
  olaylar.push({ t: 'ihaleAldi', o: d.ihaleci, n: d.en });
  olaylar.push({ t: 'sira', o: d.ihaleci });
}

function elSonucu(d: BatakDurum): ElSonuc {
  if (d.esli) return esliSonuc(d);
  const puan = (id: string) => (id === d.ihaleci ? (d.alinan[id] >= d.en ? d.alinan[id] : -d.en) : d.alinan[id]);
  const enIyi = Math.max(...d.oyuncular.map(puan));
  const satirlar = d.oyuncular.map((id) => {
    const p = puan(id);
    const ihaleci = id === d.ihaleci;
    return {
      id, puan: p, kalan: 0, kazandi: p === enIyi, cezalar: [],
      aciklama: ihaleci ? (p >= 0 ? `İhale ${d.en}, ${d.alinan[id]} el aldı: tuttu` : `İhale ${d.en}, ${d.alinan[id]} el aldı: battı (−${d.en})`) : `${d.alinan[id]} el aldı`,
    };
  });
  return { neden: 'bitti', kazananlar: satirlar.filter((s) => s.kazandi).map((s) => s.id), satirlar };
}

const takimAl = (d: BatakDurum, id: string) => d.alinan[id] + d.alinan[ortakBul(d.oyuncular, true, id)!];

function esliSonuc(d: BatakDurum): ElSonuc {
  const ihaleci = d.ihaleci!;
  const ihaleTakim = [ihaleci, ortakBul(d.oyuncular, true, ihaleci)!];
  const tuttu = takimAl(d, ihaleci) >= d.en;
  const puan = (id: string) => (ihaleTakim.includes(id) ? (tuttu ? takimAl(d, id) : -d.en) : takimAl(d, id));
  const enIyi = Math.max(...d.oyuncular.map(puan));
  const satirlar = d.oyuncular.map((id) => {
    const p = puan(id);
    const t = d.oyuncular.indexOf(id) % 2 === 0 ? 'A' : 'B';
    return {
      id, puan: p, kalan: 0, kazandi: p === enIyi, cezalar: [],
      aciklama: ihaleTakim.includes(id)
        ? `Takım ${t}: ihale ${d.en}, takım ${takimAl(d, id)} el aldı: ${tuttu ? 'tuttu' : `battı (−${d.en})`}`
        : `Takım ${t}: ${takimAl(d, id)} el aldı`,
    };
  });
  const kaz = satirlar.filter((x) => x.kazandi).map((x) => x.id);
  const takimlar = new Set(kaz.map((id) => (d.oyuncular.indexOf(id) % 2 === 0 ? 'A' : 'B')));
  return { neden: 'bitti', kazananlar: kaz, satirlar, ...(takimlar.size === 1 ? { kazananTakim: [...takimlar][0] as 'A' | 'B' } : {}) };
}

function uygula(durum: unknown, oyuncu: string, hamle: unknown, _rng: Rng): { durum: unknown; olaylar: Olay[] } | { hata: string } {
  const d0 = durum as BatakDurum;
  if (!d0 || d0.tur !== 'batak' || !Array.isArray(d0.oyuncular)) return { hata: 'Geçersiz durum.' };
  if (d0.sonuc) return { hata: 'El bitti.' };
  if (!d0.oyuncular.includes(oyuncu)) return { hata: 'Bu masada oyuncu değilsin.' };
  if (d0.oyuncular[d0.kim] !== oyuncu) return { hata: 'Sıra sende değil.' };
  const h = hamle as Partial<BatakHamle> | null;
  if (!h || typeof h.t !== 'string') return { hata: 'Geçersiz hamle.' };
  const d = kopya(d0);
  const olaylar: Olay[] = [];

  if (d.asama === 'ihale') {
    if (h.t === 'pas') {
      d.pas.push(oyuncu);
      olaylar.push({ t: 'pas', o: oyuncu });
    } else if (h.t === 'ihale') {
      const n = (h as { n: unknown }).n;
      if (typeof n !== 'number' || !Number.isInteger(n) || n < Math.max(d.ihaleMin, d.en + 1) || n > d.elKart) return { hata: `İhale ${Math.max(d.ihaleMin, d.en + 1)}–${d.elKart} arası olmalı.` };
      d.en = n; d.ihaleci = oyuncu; d.soz[oyuncu] = n;
      olaylar.push({ t: 'ihale', o: oyuncu, n });
      if (n === d.elKart) { ihaleBitir(d, olaylar); return { durum: d, olaylar }; }
    } else return { hata: 'İhale aşamasında söz ver ya da pas de.' };
    const kalan = d.oyuncular.filter((id) => !d.pas.includes(id));
    if ((kalan.length === 1 && d.ihaleci === kalan[0]) || kalan.length === 0) {
      ihaleBitir(d, olaylar);
      return { durum: d, olaylar };
    }
    d.kim = sonrakiIhale(d);
    olaylar.push({ t: 'sira', o: d.oyuncular[d.kim] });
    return { durum: d, olaylar };
  }

  if (d.asama === 'koz') {
    if (h.t !== 'koz' || !PISTI_RENKLER.includes((h as { renk: PistiRenk }).renk)) return { hata: 'Koz rengini seç.' };
    d.koz = (h as { renk: PistiRenk }).renk;
    d.asama = 'oyun';
    olaylar.push({ t: 'koz', o: oyuncu, renk: d.koz });
    olaylar.push({ t: 'sira', o: oyuncu });
    return { durum: d, olaylar };
  }

  if (h.t !== 'oyna' || typeof (h as { kart: unknown }).kart !== 'number') return { hata: 'Bir kart oyna.' };
  const el = d.eller[oyuncu];
  const ki = el.findIndex((k) => k.id === (h as { kart: number }).kart);
  if (ki < 0) return { hata: 'Bu kart elinde yok.' };
  const kart = el[ki];
  if (!yasalKartlar(el, d.masa, d.koz, d.kozAcildi).some((k) => k.id === kart.id)) {
    const ilk = d.masa[0]?.kart.renk;
    if (!d.masa.length) return { hata: 'Koz açılmadan kozla başlanamaz.' };
    if (el.some((k) => k.renk === ilk)) return { hata: kart.renk === ilk ? 'Yerdeki en büyük kartı geçebiliyorsan geçmek zorundasın.' : 'Yerdeki renge uymak zorundasın.' };
    return { hata: kart.renk === d.koz ? 'Yerdeki kozu geçebiliyorsan geçmek zorundasın.' : 'Renk yoksa koz atmak zorundasın.' };
  }
  el.splice(ki, 1);
  d.masa.push({ o: oyuncu, kart });
  d.cikan.push(kart.id);
  if (kart.renk === d.koz && d.masa.length > 1 && d.masa[0].kart.renk !== d.koz && !d.kozAcildi) { d.kozAcildi = true; olaylar.push({ t: 'kozAcildi', o: oyuncu }); }
  if (kart.renk === d.koz) d.kozAcildi = true;
  olaylar.push({ t: 'oynadi', o: oyuncu, kart });
  if (d.masa.length < d.oyuncular.length) {
    d.kim = (d.kim + 1) % d.oyuncular.length;
    olaylar.push({ t: 'sira', o: d.oyuncular[d.kim] });
    return { durum: d, olaylar };
  }
  const alan = d.masa[kazananDizin(d.masa, d.koz)].o;
  d.alinan[alan]++;
  d.sonEl = d.masa; d.sonAlan = alan; d.masa = [];
  olaylar.push({ t: 'aldi', o: alan });
  if (d.oyuncular.every((id) => !d.eller[id].length)) {
    d.sonuc = elSonucu(d);
    olaylar.push({ t: (d.esli ? takimAl(d, d.ihaleci!) : d.alinan[d.ihaleci!]) >= d.en ? 'tuttu' : 'batti', o: d.ihaleci! });
    olaylar.push({ t: 'elBitti' });
    return { durum: d, olaylar };
  }
  d.kim = d.oyuncular.indexOf(alan);
  olaylar.push({ t: 'sira', o: alan });
  return { durum: d, olaylar };
}

function gorunum(durum: unknown, bakan: string | null): BatakGorunum {
  const d = durum as BatakDurum;
  const sira = d.oyuncular[d.kim];
  const elim = bakan && d.eller[bakan] ? d.eller[bakan].map((k) => ({ ...k })) : [];
  return {
    tur: 'batak', elNo: d.elNo, sira, asama: d.asama,
    oyuncular: d.oyuncular.map((id, i) => ({ id, takim: d.esli ? (i % 2 === 0 ? 'A' : 'B') : null, kartSayisi: d.eller[id].length, alinan: d.alinan[id], pas: d.pas.includes(id), soz: d.soz[id] ?? null })),
    elim,
    yasal: !d.sonuc && d.asama === 'oyun' && bakan === sira ? yasalKartlar(elim, d.masa, d.koz, d.kozAcildi).map((k) => k.id) : [],
    ihale: { en: d.en, kim: d.ihaleci, min: Math.max(d.ihaleMin, d.en + 1), max: d.elKart },
    koz: d.koz, kozAcildi: d.kozAcildi,
    masa: d.masa.map((x) => ({ o: x.o, kart: { ...x.kart } })),
    sonEl: d.sonEl ? d.sonEl.map((x) => ({ o: x.o, kart: { ...x.kart } })) : null,
    sonAlan: d.sonAlan, elKart: d.elKart, esli: !!d.esli, cikan: d.cikan.slice(), bitti: !!d.sonuc,
  };
}

/* ------------------------------------------------------------------ bot + ipucu ------------------------------------------------------------------ */

/** Elin kozlu tahmini el sayısı */
export function elGucu(el: BatakKart[], koz: PistiRenk): number {
  let t = 0;
  for (const r of PISTI_RENKLER) {
    const rk = el.filter((k) => k.renk === r).sort((a, b) => guc(b) - guc(a));
    const g = rk.map(guc);
    if (r === koz) {
      t += g.filter((x) => x >= 13).length + (g.includes(12) && rk.length >= 3 ? 0.6 : 0) + Math.max(0, rk.length - 3) * 0.9;
    } else {
      if (g.includes(14)) t += 1;
      if (g.includes(13) && rk.length >= 2) t += g.includes(14) ? 0.9 : 0.6;
      if (g.includes(12) && rk.length >= 3 && g.includes(13)) t += 0.4;
      if (rk.length <= 1 && el.some((k) => k.renk === koz)) t += rk.length === 0 ? 0.8 : 0.4; // kesme imkânı
    }
  }
  return t;
}

export function enIyiKoz(el: BatakKart[]): PistiRenk {
  let en: PistiRenk = 'maca', ep = -1;
  for (const r of PISTI_RENKLER) { const p = elGucu(el, r) + el.filter((k) => k.renk === r).length * 0.01; if (p > ep) { ep = p; en = r; } }
  return en;
}

export interface BatakOneri { hamle: BatakHamle; neden: string }

/** Kart seçimi: belirlenimci (bot ve ipucu) */
export function kartOneri(g: Pick<BatakGorunum, 'elim' | 'masa' | 'koz' | 'kozAcildi' | 'cikan' | 'oyuncular' | 'ihale'> & { esli?: boolean }, ben: string): BatakOneri | null {
  const yasal = yasalKartlar(g.elim, g.masa, g.koz, g.kozAcildi);
  if (!yasal.length) return null;
  const cikan = new Set(g.cikan);
  const elimde = new Set(g.elim.map((k) => k.id));
  /** Bu renkte bu karttan büyük, henüz görünmemiş kart kaldı mı */
  const enBuyukMu = (k: BatakKart) => { for (let gg = guc(k) + 1; gg <= 14; gg++) { const id = PISTI_RENKLER.indexOf(k.renk) * 13 + (gg === 14 ? 0 : gg - 1); if (!cikan.has(id) && !elimde.has(id)) return false; } return true; };
  const kucukten = [...yasal].sort((a, b) => guc(a) - guc(b));
  const ortak = ortakBul(g.oyuncular.map((p) => p.id), g.esli, ben);
  const ihaleciyim = g.ihale.kim === ben || (!!ortak && g.ihale.kim === ortak);
  if (!g.masa.length) {
    const kesin = yasal.filter((k) => k.renk !== g.koz && enBuyukMu(k));
    if (kesin.length) { const k = kesin.sort((a, b) => guc(b) - guc(a))[0]; return { hamle: { t: 'oyna', kart: k.id }, neden: `${kartAd(k)} bu renkte kalan en büyük kart: eli alırsın.` }; }
    const kozKesin = yasal.filter((k) => k.renk === g.koz && enBuyukMu(k));
    if (ihaleciyim && kozKesin.length) { const k = kozKesin[0]; return { hamle: { t: 'oyna', kart: k.id }, neden: `Kozun en büyüğü sende (${kartAd(k)}): kozları topla.` }; }
    // En uzun koz dışı rengin en küçüğü
    const say = (r: PistiRenk) => g.elim.filter((k) => k.renk === r).length;
    const k = [...kucukten].sort((a, b) => (a.renk === g.koz ? 1 : 0) - (b.renk === g.koz ? 1 : 0) || say(b.renk) - say(a.renk) || guc(a) - guc(b))[0];
    return { hamle: { t: 'oyna', kart: k.id }, neden: `Kesin alacağın kart yok; ${kartAd(k)} ile rakibin büyük kartlarını çıkar.` };
  }
  const kazanan = g.masa[kazananDizin(g.masa, g.koz)] as { o?: string; kart: BatakKart };
  const enIyi = kazanan.kart;
  const sonOyuncu = g.masa.length === g.oyuncular.length - 1;
  // Eşli: el ortakta ve (son oyuncuysam ya da ortağın kartı kalan en büyükse) üstüne çıkma
  if (ortak && kazanan.o === ortak && (sonOyuncu || (enIyi.renk === g.masa[0].kart.renk && enIyi.renk !== g.koz && enBuyukMu(enIyi)) || enIyi.renk === g.koz && enBuyukMu(enIyi))) {
    const k = [...kucukten].sort((a, b) => (a.renk === g.koz ? 1 : 0) - (b.renk === g.koz ? 1 : 0) || guc(a) - guc(b))[0];
    return { hamle: { t: 'oyna', kart: k.id }, neden: `El ortağında (${kartAd(enIyi)}); ${kartAd(k)} ile küçük oyna.` };
  }
  const yener = (k: BatakKart) => kazananDizin([...g.masa, { kart: k }], g.koz) === g.masa.length;
  const kazandiran = kucukten.filter(yener);
  if (kazandiran.length) {
    // Son oyuncuysam en küçük kazananı; değilsem kesin kalacaksa en küçük, değilse en büyük kazananı at
    const k = sonOyuncu ? kazandiran[0] : (kazandiran.find((x) => x.renk !== g.koz && enBuyukMu(x)) ?? kazandiran[kazandiran.length - 1]);
    return { hamle: { t: 'oyna', kart: k.id }, neden: `${kartAd(k)} yerdeki ${kartAd(enIyi)} kartını geçer.` };
  }
  const k = [...kucukten].sort((a, b) => (a.renk === g.koz ? 1 : 0) - (b.renk === g.koz ? 1 : 0) || guc(a) - guc(b))[0];
  return { hamle: { t: 'oyna', kart: k.id }, neden: `Bu eli alamazsın; en küçük kartın ${kartAd(k)} gitsin.` };
}

export function batakOneri(g: BatakGorunum, ben: string): BatakOneri | null {
  if (g.bitti || g.sira !== ben) return null;
  if (g.asama === 'ihale') {
    const koz = enIyiKoz(g.elim);
    const ortak = ortakBul(g.oyuncular.map((p) => p.id), g.esli, ben);
    if (ortak && g.ihale.kim === ortak) return { hamle: { t: 'pas' }, neden: `İhale ortağında (${g.ihale.en}); üstüne çıkma, pas de.` };
    const tahmin = Math.floor(elGucu(g.elim, koz) + 0.35 + (g.esli ? 1.5 : 0));
    if (tahmin >= g.ihale.min && g.ihale.min <= g.ihale.max) return { hamle: { t: 'ihale', n: g.ihale.min }, neden: `Elin ${koz === 'maca' ? 'maça' : koz} kozla yaklaşık ${tahmin} el alır; ${g.ihale.min} söyleyebilirsin.` };
    return { hamle: { t: 'pas' }, neden: `Elin yaklaşık ${Math.max(0, tahmin)} el alır; ${g.ihale.min} için yetmez, pas de.` };
  }
  if (g.asama === 'koz') { const r = enIyiKoz(g.elim); return { hamle: { t: 'koz', renk: r }, neden: 'En uzun ve en güçlü rengin koz olsun.' }; }
  return kartOneri(g, ben);
}

function botHamle(durum: unknown, bot: string, _rng: Rng): BatakHamle | null {
  const d = durum as BatakDurum;
  if (d.sonuc || d.oyuncular[d.kim] !== bot) return null;
  const g = gorunum(d, bot);
  if (d.asama === 'ihale') {
    const koz = enIyiKoz(g.elim);
    const p = elGucu(g.elim, koz) + (d.zorluk === 'kolay' ? 0.8 : d.zorluk === 'zor' ? 0 : 0.3);
    const ortak = ortakBul(d.oyuncular, d.esli, bot);
    if (ortak && d.ihaleci === ortak) return { t: 'pas' };
    const ust = Math.floor(p + (d.esli ? 1.5 : 0));
    // Rakibin sözünü geçebiliyorsa bir fazlasını söyler
    if (ust >= g.ihale.min && g.ihale.min <= g.ihale.max) return { t: 'ihale', n: g.ihale.min };
    // Herkes pas derse zorla alır: yine de en az sözü verir
    return { t: 'pas' };
  }
  if (d.asama === 'koz') return { t: 'koz', renk: enIyiKoz(g.elim) };
  // Kolay bot ara sıra (belirlenimci) rastgele yasal kart atar
  if (d.zorluk === 'kolay' && (d.cikan.length * 7 + d.kim * 3) % 4 === 0) { const y = yasalKartlar(g.elim, g.masa, g.koz, g.kozAcildi); return { t: 'oyna', kart: y[(d.cikan.length * 5) % y.length].id }; }
  return kartOneri(g, bot)?.hamle ?? null;
}

export const batakMotor: Motor = {
  tur: 'batak',
  min: 2,
  max: 4,
  elBaslat,
  uygula,
  gorunum: gorunum as unknown as Motor['gorunum'],
  botHamle,
  sonuc: (durum) => (durum as BatakDurum).sonuc,
};
