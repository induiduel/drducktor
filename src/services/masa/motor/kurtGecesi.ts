/**
 * Kurt Gecesi — saf kural motoru (4–12 oyuncu; boş koltuklara bot oturur).
 * Roller: Kurt (5'e dek 1, 8'e dek 2, üstü 3), Kâhin (her masada), Doktor (5+ oyuncu), kalanı Köylü.
 *  Gece: kurtlar birlikte bir kurbanı seçer (çoğunluk; eşitlikte ilk seçilen), kâhin bir kişinin kurt olup olmadığını öğrenir,
 *        doktor bir kişiyi korur (üst üste aynı kişiyi değil). Herkes seçince ya da süre dolunca sabah olur.
 *  Gündüz: gece kimin öldüğü açıklanır (korunduysa kimse). Masa sohbetinde tartışılır; yaşayanların çoğu "Oylamaya geç"
 *        derse ya da süre dolunca oylama başlar.
 *  Oylama: herkes bir kişiyi ya da "kimse"yi oylar; en çok oyu alan tekse idam edilir ve rolü açılır.
 *  Kazanma: bütün kurtlar ölürse köy; kurtların sayısı öbürlerinin sayısına eşitlenirse kurtlar kazanır.
 *  Puan: kazanan takımdaki herkese 2, sonuna dek yaşayana +1.
 * Gizlilik: rol yalnız sahibine (kurtlar birbirini bilir); ölen ve oyun bitince herkes her şeyi görür.
 */
import type { ElSonuc, Motor, Olay, OdaAyar, Rng, Takim } from '../tipler';

export type KurtRol = 'kurt' | 'kahin' | 'doktor' | 'koylu';
export type KurtHamle = { t: 'sec'; hedef: string } | { t: 'hazir' } | { t: 'oy'; hedef: string } | { t: 'sureBitti' };
export interface KurtKayit { gun: number; tur: 'gece' | 'idam' | 'kimse' | 'korundu' | 'iddia'; o?: string; rol?: KurtRol; metin?: string }

export interface KurtOyuncuGorunum { id: string; yasiyor: boolean; rol: KurtRol | null; hazir: boolean; oyVerdi: boolean }
export interface KurtGorunum {
  tur: 'kurtgecesi';
  asama: 'gece' | 'gunduz' | 'oy' | 'bitti';
  /** Herkes aynı anda oynar */
  sira: null;
  gun: number;
  benimRolum: KurtRol | null;
  yasiyorum: boolean;
  oyuncular: KurtOyuncuGorunum[];
  /** Gece: benim seçimim; kurtsam kurt ortaklarının seçimleri */
  secimim: string | null;
  kurtSecimleri: Record<string, string> | null;
  /** Kâhinin öğrendikleri (id → kurt mu) */
  bildiklerim: Record<string, boolean>;
  /** Doktorun dün koruduğu (bu gece seçemez) */
  dunKorunan: string | null;
  oylar: Record<string, string> | null;
  benimOyum: string | null;
  kayit: KurtKayit[];
  bitis: number;
  sure: number;
  kazanan: 'koy' | 'kurt' | null;
  rolSayilari: Record<KurtRol, number>;
}

export interface KurtDurum {
  tur: 'kurtgecesi';
  elNo: number;
  oyuncular: string[];
  botlar: string[];
  rol: Record<string, KurtRol>;
  yasiyor: Record<string, boolean>;
  asama: 'gece' | 'gunduz' | 'oy' | 'bitti';
  gun: number;
  /** Gece seçimleri: oyuncu → hedef */
  gece: Record<string, string>;
  dunKorunan: string | null;
  bildikler: Record<string, Record<string, boolean>>;
  hazir: string[];
  oylar: Record<string, string>;
  kayit: KurtKayit[];
  basZ: number;
  bitis: number;
  sureler: { gece: number; gunduz: number; oy: number };
  kazanan: 'koy' | 'kurt' | null;
  sonuc: ElSonuc | null;
}

export const ROL_AD: Record<KurtRol, string> = { kurt: 'Kurt', kahin: 'Kâhin', doktor: 'Doktor', koylu: 'Köylü' };
const kopya = (d: KurtDurum): KurtDurum => JSON.parse(JSON.stringify(d));
const yasayanlar = (d: KurtDurum) => d.oyuncular.filter((o) => d.yasiyor[o]);
const kurtlar = (d: KurtDurum) => yasayanlar(d).filter((o) => d.rol[o] === 'kurt');
/** Gece bir şey seçmesi gerekenler */
const geceAktif = (d: KurtDurum) => yasayanlar(d).filter((o) => d.rol[o] !== 'koylu');

export function rolDagilimi(n: number): KurtRol[] {
  const k = n <= 5 ? 1 : n <= 8 ? 2 : 3;
  const r: KurtRol[] = [...Array(k).fill('kurt'), 'kahin'];
  if (n >= 5) r.push('doktor');
  while (r.length < n) r.push('koylu');
  return r;
}

function hash(s: string): number { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return h >>> 0; }

function kazananBak(d: KurtDurum): 'koy' | 'kurt' | null {
  const k = kurtlar(d).length;
  if (k === 0) return 'koy';
  if (k >= yasayanlar(d).length - k) return 'kurt';
  return null;
}

function bitir(d: KurtDurum, kazanan: 'koy' | 'kurt', olaylar: Olay[]): void {
  d.asama = 'bitti'; d.kazanan = kazanan;
  const kazandi = (o: string) => (kazanan === 'kurt') === (d.rol[o] === 'kurt');
  d.sonuc = {
    neden: 'bitti', kazananlar: d.oyuncular.filter(kazandi),
    satirlar: d.oyuncular.map((o) => ({ id: o, puan: kazandi(o) ? 2 + (d.yasiyor[o] ? 1 : 0) : 0, kalan: 0, kazandi: kazandi(o), cezalar: [], aciklama: `${ROL_AD[d.rol[o]]}${d.yasiyor[o] ? ' · hayatta' : ' · öldü'}` })),
  };
  olaylar.push({ t: 'oyunBitti', kazanan });
  olaylar.push({ t: 'elBitti' });
}

function geceBaslat(d: KurtDurum, simdi: number, olaylar: Olay[]): void {
  d.asama = 'gece'; d.gece = {}; d.basZ = simdi; d.bitis = simdi + d.sureler.gece;
  olaylar.push({ t: 'gece', gun: d.gun });
}

function sabah(d: KurtDurum, simdi: number, olaylar: Olay[]): void {
  // Kurtların kurbanı: çoğunluk; eşitlikte kurt sırasına göre ilk kurdun seçimi
  const sayim: Record<string, number> = {};
  for (const k of kurtlar(d)) { const h = d.gece[k]; if (h) sayim[h] = (sayim[h] || 0) + 1; }
  const en = Math.max(0, ...Object.values(sayim));
  const adaylar = Object.keys(sayim).filter((h) => sayim[h] === en);
  const ilkKurt = kurtlar(d).find((k) => d.gece[k] && adaylar.includes(d.gece[k]));
  const kurban = adaylar.length ? (ilkKurt ? d.gece[ilkKurt] : adaylar[0]) : null;
  const doktor = yasayanlar(d).find((o) => d.rol[o] === 'doktor');
  const korunan = doktor ? d.gece[doktor] ?? null : null;
  d.dunKorunan = korunan;
  const kahin = yasayanlar(d).find((o) => d.rol[o] === 'kahin');
  if (kahin && d.gece[kahin]) (d.bildikler[kahin] ??= {})[d.gece[kahin]] = d.rol[d.gece[kahin]] === 'kurt';
  if (kurban && kurban !== korunan) {
    d.yasiyor[kurban] = false;
    d.kayit.push({ gun: d.gun, tur: 'gece', o: kurban, rol: d.rol[kurban] });
    olaylar.push({ t: 'oldu', o: kurban, rol: d.rol[kurban], gece: true });
  } else {
    d.kayit.push({ gun: d.gun, tur: kurban ? 'korundu' : 'kimse' });
    olaylar.push({ t: 'kimseOlmedi', korundu: !!kurban });
  }
  const k = kazananBak(d);
  if (k) { bitir(d, k, olaylar); return; }
  // Kâhin bot bildiği kurdu açıklar (insan kâhin kendisi söyler)
  if (kahin && d.botlar.includes(kahin)) {
    const kurt = Object.entries(d.bildikler[kahin] ?? {}).find(([o, v]) => v && d.yasiyor[o]);
    if (kurt) { d.kayit.push({ gun: d.gun, tur: 'iddia', o: kahin, metin: kurt[0] }); olaylar.push({ t: 'iddia', o: kahin, hedef: kurt[0] }); }
  }
  d.asama = 'gunduz'; d.hazir = []; d.basZ = simdi; d.bitis = simdi + d.sureler.gunduz;
  olaylar.push({ t: 'gunduz', gun: d.gun });
}

function oylamaAc(d: KurtDurum, simdi: number, olaylar: Olay[]): void {
  d.asama = 'oy'; d.oylar = {}; d.basZ = simdi; d.bitis = simdi + d.sureler.oy;
  olaylar.push({ t: 'oylama' });
}

function oylariSay(d: KurtDurum, simdi: number, olaylar: Olay[]): void {
  const sayim: Record<string, number> = {};
  for (const [o, h] of Object.entries(d.oylar)) if (d.yasiyor[o] && h !== 'kimse') sayim[h] = (sayim[h] || 0) + 1;
  const en = Math.max(0, ...Object.values(sayim));
  const ust = Object.keys(sayim).filter((h) => sayim[h] === en);
  if (en > 0 && ust.length === 1) {
    const i = ust[0];
    d.yasiyor[i] = false;
    d.kayit.push({ gun: d.gun, tur: 'idam', o: i, rol: d.rol[i] });
    olaylar.push({ t: 'oldu', o: i, rol: d.rol[i], idam: true, oylar: d.oylar });
  } else {
    d.kayit.push({ gun: d.gun, tur: 'kimse', metin: 'oy' });
    olaylar.push({ t: 'idamYok', oylar: d.oylar });
  }
  const k = kazananBak(d);
  if (k) { bitir(d, k, olaylar); return; }
  d.gun++;
  geceBaslat(d, simdi, olaylar);
}

function elBaslat(g: { oyuncular: { id: string; takim?: Takim; bot?: boolean }[]; elNo: number; baslayan: number; rng: Rng; ayar?: Partial<OdaAyar> }): KurtDurum {
  const ids = g.oyuncular.map((o) => o.id);
  if (ids.length < 4) throw new Error('Kurt Gecesi en az 4 oyuncuyla oynanır (boş koltuklara bot ekleyebilirsin).');
  const roller = rolDagilimi(ids.length);
  for (let i = roller.length - 1; i > 0; i--) { const j = Math.floor((g.rng() || 0) * (i + 1)) % (i + 1); [roller[i], roller[j]] = [roller[j], roller[i]]; }
  const gunduz = [60, 90, 120].includes(Number((g.ayar as { kurtSure?: number })?.kurtSure)) ? Number((g.ayar as { kurtSure?: number }).kurtSure) : 90;
  const simdi = Date.now();
  return {
    tur: 'kurtgecesi', elNo: g.elNo, oyuncular: ids, botlar: g.oyuncular.filter((o) => o.bot).map((o) => o.id),
    rol: Object.fromEntries(ids.map((o, i) => [o, roller[i]])), yasiyor: Object.fromEntries(ids.map((o) => [o, true])),
    asama: 'gece', gun: 1, gece: {}, dunKorunan: null, bildikler: {}, hazir: [], oylar: {}, kayit: [],
    basZ: simdi, bitis: simdi + 35_000, sureler: { gece: 35_000, gunduz: gunduz * 1000, oy: 40_000 }, kazanan: null, sonuc: null,
  };
}

function uygula(durum: unknown, oyuncu: string, hamle: unknown): { durum: unknown; olaylar: Olay[] } | { hata: string } {
  const d0 = durum as KurtDurum;
  if (!d0 || d0.tur !== 'kurtgecesi') return { hata: 'Geçersiz durum.' };
  if (d0.asama === 'bitti') return { hata: 'Oyun bitti.' };
  const h = hamle as Partial<KurtHamle> & { z?: number; hedef?: unknown };
  if (!h || typeof h.t !== 'string') return { hata: 'Geçersiz hamle.' };
  const simdi = typeof h.z === 'number' ? h.z : Date.now();
  const d = kopya(d0);
  const olaylar: Olay[] = [];

  if (h.t === 'sureBitti') {
    if (simdi < d.bitis - 250) return { hata: 'Süre bitmedi.' };
    if (d.asama === 'gece') sabah(d, simdi, olaylar);
    else if (d.asama === 'gunduz') oylamaAc(d, simdi, olaylar);
    else oylariSay(d, simdi, olaylar);
    return { durum: d, olaylar };
  }
  if (!d.oyuncular.includes(oyuncu)) return { hata: 'İzleyiciler oynayamaz.' };
  if (!d.yasiyor[oyuncu]) return { hata: 'Öldün; oyunu izleyebilirsin.' };
  const hedef = String(h.hedef ?? '');
  const gecerli = d.oyuncular.includes(hedef) && d.yasiyor[hedef] === true;

  if (h.t === 'sec') {
    if (d.asama !== 'gece') return { hata: 'Seçim yalnız gece yapılır.' };
    const rol = d.rol[oyuncu];
    if (rol === 'koylu') return { hata: 'Köylüler gece uyur.' };
    if (!gecerli) return { hata: 'Yaşayan bir oyuncu seç.' };
    if (rol === 'kurt' && d.rol[hedef] === 'kurt') return { hata: 'Kurt başka bir kurdu seçemez.' };
    if (rol === 'kahin' && hedef === oyuncu) return { hata: 'Kendine bakamazsın.' };
    if (rol === 'doktor' && hedef === d.dunKorunan) return { hata: 'Aynı kişiyi iki gece üst üste koruyamazsın.' };
    d.gece[oyuncu] = hedef;
    olaylar.push({ t: 'secti', o: oyuncu, kime: oyuncu }); // kimin gece rolü olduğu sızmasın
    if (geceAktif(d).every((o) => d.gece[o])) sabah(d, simdi, olaylar);
    return { durum: d, olaylar };
  }
  if (h.t === 'hazir') {
    if (d.asama !== 'gunduz') return { hata: 'Şu an tartışma yok.' };
    if (!d.hazir.includes(oyuncu)) d.hazir.push(oyuncu);
    olaylar.push({ t: 'hazir', o: oyuncu });
    if (d.hazir.filter((o) => d.yasiyor[o]).length * 2 > yasayanlar(d).length) oylamaAc(d, simdi, olaylar);
    return { durum: d, olaylar };
  }
  if (h.t === 'oy') {
    if (d.asama !== 'oy') return { hata: 'Oylama zamanı değil.' };
    if (hedef !== 'kimse' && (!gecerli || hedef === oyuncu)) return { hata: 'Yaşayan başka bir oyuncu ya da “kimse” seç.' };
    d.oylar[oyuncu] = hedef;
    olaylar.push({ t: 'oyVerdi', o: oyuncu });
    if (yasayanlar(d).every((o) => d.oylar[o])) oylariSay(d, simdi, olaylar);
    return { durum: d, olaylar };
  }
  return { hata: 'Bilinmeyen hamle.' };
}

function gorunum(durum: unknown, bakan: string | null): KurtGorunum {
  const d = durum as KurtDurum;
  const ben = bakan && d.oyuncular.includes(bakan) ? bakan : null;
  const herSey = d.asama === 'bitti' || (!!ben && !d.yasiyor[ben]);
  const benimRol = ben ? d.rol[ben] : null;
  const rolGor = (o: string): KurtRol | null => {
    if (herSey || o === ben) return d.rol[o];
    if (!d.yasiyor[o]) return d.rol[o]; // ölünce açılır
    if (benimRol === 'kurt' && d.rol[o] === 'kurt') return 'kurt';
    return null;
  };
  const kurtSec = benimRol === 'kurt' || herSey ? Object.fromEntries(d.oyuncular.filter((o) => d.rol[o] === 'kurt' && d.gece[o]).map((o) => [o, d.gece[o]])) : null;
  const rolSayilari = { kurt: 0, kahin: 0, doktor: 0, koylu: 0 } as Record<KurtRol, number>;
  for (const o of d.oyuncular) rolSayilari[d.rol[o]]++;
  return {
    tur: 'kurtgecesi', asama: d.asama, sira: null, gun: d.gun, benimRolum: benimRol, yasiyorum: !!ben && d.yasiyor[ben],
    oyuncular: d.oyuncular.map((o) => ({ id: o, yasiyor: d.yasiyor[o], rol: rolGor(o), hazir: d.hazir.includes(o), oyVerdi: o in d.oylar })),
    secimim: ben ? d.gece[ben] ?? null : null,
    kurtSecimleri: d.asama === 'gece' ? kurtSec : null,
    bildiklerim: herSey ? Object.fromEntries(d.oyuncular.map((o) => [o, d.rol[o] === 'kurt'])) : ben && benimRol === 'kahin' ? d.bildikler[ben] ?? {} : {},
    dunKorunan: benimRol === 'doktor' ? d.dunKorunan : null,
    oylar: d.asama === 'oy' && !herSey ? null : d.oylar,
    benimOyum: ben ? d.oylar[ben] ?? null : null,
    kayit: d.kayit, bitis: d.bitis,
    sure: (d.asama === 'gece' ? d.sureler.gece : d.asama === 'gunduz' ? d.sureler.gunduz : d.sureler.oy) / 1000,
    kazanan: d.kazanan, rolSayilari,
  };
}

/* ------------------------------------------------------------------ bot ------------------------------------------------------------------ */

const dusunme = (d: KurtDurum, bot: string) => 2500 + (hash(`${bot}|${d.gun}|${d.asama}`) % 6000);

/** Botun şüphesi: kâhinin iddia ettiği kurt > kendisine oy verenler > rastgele (belirlenimci) */
function supheli(d: KurtDurum, bot: string): string | null {
  const adaylar = yasayanlar(d).filter((o) => o !== bot);
  if (!adaylar.length) return null;
  const bil = d.bildikler[bot];
  if (bil) { const k = adaylar.find((o) => bil[o]); if (k) return k; }
  const iddia = [...d.kayit].reverse().find((k) => k.tur === 'iddia' && k.metin && d.yasiyor[k.metin] && k.metin !== bot && d.yasiyor[k.o!]);
  if (iddia && d.rol[bot] !== 'kurt') return iddia.metin!;
  const temiz = new Set(Object.entries(bil ?? {}).filter(([, v]) => !v).map(([o]) => o));
  // Çoğunluğa uy: en çok oy alana (kendisi değilse) katıl
  const sayim: Record<string, number> = {};
  for (const h of Object.values(d.oylar)) if (h !== 'kimse') sayim[h] = (sayim[h] || 0) + 1;
  const onde = Object.keys(sayim).filter((o) => o !== bot && d.yasiyor[o] && !temiz.has(o)).sort((a, b) => sayim[b] - sayim[a])[0];
  const uygun = adaylar.filter((o) => !temiz.has(o) && !(d.rol[bot] === 'kurt' && d.rol[o] === 'kurt'));
  if (onde && !(d.rol[bot] === 'kurt' && d.rol[onde] === 'kurt') && hash(`${bot}${d.gun}uy`) % 3 !== 0) return onde;
  const l = uygun.length ? uygun : adaylar;
  return l[hash(`${bot}|${d.gun}|oy`) % l.length];
}

function botHamle(durum: unknown, bot: string): KurtHamle | null {
  const d = durum as KurtDurum;
  if (d.asama === 'bitti' || !d.yasiyor[bot] || !d.oyuncular.includes(bot)) return null;
  if (Date.now() < d.basZ + dusunme(d, bot)) return null;
  const rol = d.rol[bot];
  const diger = yasayanlar(d).filter((o) => o !== bot);
  if (d.asama === 'gece') {
    if (rol === 'koylu' || d.gece[bot]) return null;
    if (rol === 'kurt') {
      // Ortak kurt (insan) seçtiyse ona uy; değilse kâhin iddiası yapanı, yoksa rastgele köylüyü
      const ortak = kurtlar(d).find((k) => k !== bot && d.gece[k]);
      if (ortak) return { t: 'sec', hedef: d.gece[ortak] };
      const iddiaci = [...d.kayit].reverse().find((k) => k.tur === 'iddia' && k.o && d.yasiyor[k.o])?.o;
      const av = diger.filter((o) => d.rol[o] !== 'kurt');
      return { t: 'sec', hedef: iddiaci && d.rol[iddiaci] !== 'kurt' ? iddiaci : av[hash(`${bot}|${d.gun}|av`) % av.length] };
    }
    if (rol === 'kahin') {
      const bilinmeyen = diger.filter((o) => !(o in (d.bildikler[bot] ?? {})));
      const l = bilinmeyen.length ? bilinmeyen : diger;
      return { t: 'sec', hedef: l[hash(`${bot}|${d.gun}|bak`) % l.length] };
    }
    const koru = yasayanlar(d).filter((o) => o !== d.dunKorunan);
    // Doktor: iddia eden kâhini, yoksa kendini ya da rastgele birini korur
    const kahin = [...d.kayit].reverse().find((k) => k.tur === 'iddia' && k.o && d.yasiyor[k.o])?.o;
    return { t: 'sec', hedef: kahin && koru.includes(kahin) ? kahin : koru[hash(`${bot}|${d.gun}|koru`) % koru.length] };
  }
  if (d.asama === 'gunduz') {
    if (d.hazir.includes(bot)) return null;
    // İnsanlar tartışabilsin: bot, yaşayan insanların hepsi hazır olana ya da sürenin yarısı dolana dek bekler
    const insanlar = yasayanlar(d).filter((o) => !d.botlar.includes(o));
    if (insanlar.some((o) => !d.hazir.includes(o)) && Date.now() < d.basZ + d.sureler.gunduz / 2) return null;
    return { t: 'hazir' };
  }
  if (d.asama === 'oy' && !d.oylar[bot]) { const s = supheli(d, bot); return { t: 'oy', hedef: s ?? 'kimse' }; }
  return null;
}

export const kurtMotor: Motor = {
  tur: 'kurtgecesi',
  min: 4,
  max: 12,
  elBaslat,
  uygula,
  gorunum: gorunum as unknown as Motor['gorunum'],
  botHamle,
  botZamani(durum) {
    const d = durum as KurtDurum;
    if (d.asama === 'bitti') return null;
    const l = d.botlar.filter((b) => d.yasiyor[b]).map((b) => d.basZ + dusunme(d, b)).filter((z) => z > Date.now());
    if (d.asama === 'gunduz' && d.basZ + d.sureler.gunduz / 2 > Date.now()) l.push(d.basZ + d.sureler.gunduz / 2);
    return l.length ? Math.min(...l) : null;
  },
  sonuc: (durum) => (durum as KurtDurum).sonuc,
  sureSonu(durum) { const d = durum as KurtDurum; return d.asama === 'bitti' ? null : d.bitis; },
  saatKaydir(durum, ms) { const d = kopya(durum as KurtDurum); d.bitis += ms; d.basZ += ms; return d; },
};
