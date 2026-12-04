/**
 * Ağaç Süsleme — saf kural motoru (2–4 oyuncu, Yılbaşı ve Noel). Karakterler: Fındık (kedi) ve Leblebi (fare), özgün.
 *   - Çam üçgen dizilir: 1, 2, 3, 4 (, 5) dal. Her oyuncunun elinde 3 süs (kırmızı, altın, mavi, gümüş); torbada kalanlar.
 *   - Sırası gelen elinden bir süsü boş bir dala asar, torbadan bir süs çeker.
 *   - Puan: aynı renk her komşu süs +1 (sağ, sol, üst iki, alt iki dal). Bir sıra tek renkle dolarsa +2.
 *     Son dalı dolduran yıldızı takar: +3. Ağaç dolunca en çok puanı olan kazanır (eşitlikte birden çok kazanan).
 * Bot: kolay rastgele (çoğu zaman), orta/zor en çok puan getiren asışı seçer; zor ayrıca rakibe kolay kombinasyon bırakmaz.
 */
import { SUS_RENKLER, type AgacBoy, type AgacGorunum, type BotZorluk, type ElSonuc, type Motor, type Olay, type Rng, type SusRenk } from '../tipler';

export interface AgacDurum {
  tur: 'agac';
  elNo: number;
  boy: AgacBoy;
  oyuncular: string[];
  dallar: ('' | SusRenk)[];
  eller: Record<string, SusRenk[]>;
  torba: SusRenk[];
  siraNo: number;
  puan: Record<string, number>;
  son: { dal: number; o: string; kazanc: number } | null;
  yildiz: string | null;
  sonuc: ElSonuc | null;
  zorluk: BotZorluk;
}

export const EL_BOYU = 3;
export const SATIR_BONUS = 2;
export const YILDIZ_BONUS = 3;

/** Dal sayısı ve (sıra, konum) ↔ dizin dönüşümleri */
export const dalSayisi = (boy: AgacBoy) => (boy * (boy + 1)) / 2;
export const satirBasi = (r: number) => (r * (r + 1)) / 2;
export function konum(i: number): [number, number] {
  let r = 0;
  while (satirBasi(r + 1) <= i) r++;
  return [r, i - satirBasi(r)];
}
/** Komşu dallar: aynı sırada sağ/sol, üst sırada (j-1, j), alt sırada (j, j+1) */
export function komsular(i: number, boy: AgacBoy): number[] {
  const [r, j] = konum(i), l: number[] = [];
  const ekle = (rr: number, jj: number) => { if (rr >= 0 && rr < boy && jj >= 0 && jj <= rr) l.push(satirBasi(rr) + jj); };
  ekle(r, j - 1); ekle(r, j + 1); ekle(r - 1, j - 1); ekle(r - 1, j); ekle(r + 1, j); ekle(r + 1, j + 1);
  return l;
}

/** Bir süs asılırsa kazanılacak puan (yıldız dahil) */
export function asisPuani(dallar: ('' | SusRenk)[], boy: AgacBoy, dal: number, renk: SusRenk): number {
  if (dallar[dal]) return -1;
  let p = komsular(dal, boy).filter((k) => dallar[k] === renk).length;
  const [r] = konum(dal), bas = satirBasi(r);
  const sira = dallar.slice(bas, bas + r + 1).map((x, k) => (bas + k === dal ? renk : x));
  if (r > 0 && sira.every((x) => x === renk)) p += SATIR_BONUS;
  if (dallar.filter((x) => !x).length === 1) p += YILDIZ_BONUS;
  return p;
}

function karistir<T>(a: T[], rng: Rng): T[] {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

function sonuclandir(d: AgacDurum): ElSonuc {
  const en = Math.max(...d.oyuncular.map((o) => d.puan[o] || 0));
  const kazananlar = d.oyuncular.filter((o) => (d.puan[o] || 0) === en);
  return {
    neden: kazananlar.length === d.oyuncular.length ? 'berabere' : 'bitti', kazananlar,
    satirlar: d.oyuncular.map((id) => ({ id, puan: d.puan[id] || 0, kalan: 0, kazandi: kazananlar.includes(id), cezalar: [], aciklama: id === d.yildiz ? 'Yıldızı taktı' : '' })),
  };
}

const sira = (d: AgacDurum) => d.oyuncular[d.siraNo % d.oyuncular.length];

/** Botun asışı: { el dizini, dal } */
export function agacBotSec(d: AgacDurum, bot: string, rng: Rng = Math.random): { el: number; dal: number } {
  const el = d.eller[bot] || [];
  const bos = d.dallar.map((x, i) => (x ? -1 : i)).filter((i) => i >= 0);
  const z = d.zorluk ?? 'orta';
  if (z === 'kolay' && rng() < 0.6) return { el: Math.floor(rng() * el.length), dal: bos[Math.floor(rng() * bos.length)] };
  let en = -Infinity, sec = { el: 0, dal: bos[0] };
  for (let e = 0; e < el.length; e++) for (const dal of bos) {
    let p = asisPuani(d.dallar, d.boy, dal, el[e]);
    if (z === 'zor' && bos.length > 2) {
      // rakibin hemen alabileceği en iyi puanı biraz düş
      const t = d.dallar.slice(); t[dal] = el[e];
      let rakip = 0;
      for (const r of SUS_RENKLER) for (const k of bos) if (k !== dal) rakip = Math.max(rakip, asisPuani(t, d.boy, k, r));
      p -= rakip * 0.4;
    } else p += rng() * 0.5;
    if (p > en) { en = p; sec = { el: e, dal }; }
  }
  return sec;
}

export const agacMotor: Motor = {
  tur: 'agac', min: 2, max: 4,

  elBaslat({ oyuncular, elNo, baslayan, rng, ayar }) {
    const boy: AgacBoy = ayar?.agacBoy === 4 ? 4 : 5;
    const ids = oyuncular.map((o) => o.id);
    const sirali = [...ids.slice(baslayan % ids.length), ...ids.slice(0, baslayan % ids.length)];
    const adet = Math.ceil((dalSayisi(boy) + EL_BOYU * ids.length + 4) / 4);
    let torba = karistir(SUS_RENKLER.flatMap((r) => Array<SusRenk>(adet).fill(r)), rng);
    const eller: Record<string, SusRenk[]> = {};
    for (const o of sirali) { eller[o] = torba.slice(0, EL_BOYU); torba = torba.slice(EL_BOYU); }
    const d: AgacDurum = {
      tur: 'agac', elNo, boy, oyuncular: sirali, dallar: Array(dalSayisi(boy)).fill(''), eller, torba, siraNo: 0,
      puan: Object.fromEntries(sirali.map((o) => [o, 0])), son: null, yildiz: null, sonuc: null, zorluk: ayar?.botZorluk ?? 'orta',
    };
    return d;
  },

  uygula(durum, oyuncu, hamle) {
    const d = durum as AgacDurum, h = hamle as { t?: string; el?: number; dal?: number };
    if (d.sonuc) return { hata: 'El bitti.' };
    if (!d.oyuncular.includes(oyuncu)) return { hata: 'Bu masada oyuncu değilsin.' };
    if (sira(d) !== oyuncu) return { hata: 'Sıra sende değil.' };
    if (h?.t !== 'as') return { hata: 'Geçersiz hamle.' };
    const el = d.eller[oyuncu], e = Number(h.el), dal = Number(h.dal);
    if (!Number.isInteger(e) || e < 0 || e >= el.length) return { hata: 'Elinde böyle bir süs yok.' };
    if (!Number.isInteger(dal) || dal < 0 || dal >= d.dallar.length) return { hata: 'Ağaçta böyle bir dal yok.' };
    if (d.dallar[dal]) return { hata: 'Bu dal dolu.' };
    const renk = el[e];
    const kazanc = asisPuani(d.dallar, d.boy, dal, renk);
    const dallar = d.dallar.slice(); dallar[dal] = renk;
    const yeniEl = el.filter((_, k) => k !== e);
    const torba = d.torba.slice();
    if (torba.length) yeniEl.push(torba.shift()!);
    const doldu = dallar.every((x) => x);
    const y: AgacDurum = {
      ...d, dallar, torba, eller: { ...d.eller, [oyuncu]: yeniEl }, siraNo: d.siraNo + 1,
      puan: { ...d.puan, [oyuncu]: (d.puan[oyuncu] || 0) + kazanc }, son: { dal, o: oyuncu, kazanc }, yildiz: doldu ? oyuncu : null,
    };
    const olaylar: Olay[] = [{ t: 'asti', o: oyuncu, dal, renk, kazanc } as Olay];
    if (doldu) { y.sonuc = sonuclandir(y); olaylar.push({ t: 'elBitti' }); }
    else olaylar.push({ t: 'sira', o: sira(y) });
    return { durum: y, olaylar };
  },

  gorunum(durum, bakan) {
    const d = durum as AgacDurum;
    const g: AgacGorunum = {
      tur: 'agac', elNo: d.elNo, boy: d.boy, dallar: d.dallar, oyuncular: d.oyuncular, sira: sira(d), puan: d.puan,
      el: bakan && d.eller[bakan] ? d.eller[bakan] : [], elSayisi: Object.fromEntries(d.oyuncular.map((o) => [o, d.eller[o]?.length || 0])),
      torba: d.torba.length, son: d.son, yildiz: d.yildiz, bitti: !!d.sonuc,
    };
    return g;
  },

  botHamle(durum, bot, rng) {
    const d = durum as AgacDurum;
    if (d.sonuc || sira(d) !== bot) return null;
    return { t: 'as', ...agacBotSec(d, bot, rng) };
  },

  sonuc(durum) { return (durum as AgacDurum).sonuc; },
};
