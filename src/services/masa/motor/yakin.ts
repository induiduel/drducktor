/**
 * Kim Daha Yakın? — saf kural motoru (2–10 oyuncu, botlarla da).
 *  - Her turda herkes aynı sayısal soruyu (Galata Kulesi kaç metre?) gizlice ve aynı anda tahmin eder.
 *  - Süre bitince ya da herkes cevaplayınca tahminler açılır: yakınlığa göre sıralanır.
 *  - Puan: sıraya göre 100 · 60 · 35 · 20 · 10 (2 kişide yalnız ilk 100), tam isabet +50.
 *    Ayrıca doğrunun %10'u içinde kalan her tahmine +15 "isabetli" puanı. Eşit uzaklıkta önce cevaplayan önde.
 *  - Son soru çift puandır. En çok puan kazanır.
 * Soru havuzu: Bilgi Düellosu sayısal soruları (motor/sorular.ts) + motor/yakinSorular.ts. Durum düz JSON.
 */
import type { ElSonuc, Motor, Olay, Rng } from '../tipler';
import { SAYISAL } from './sorular';
import { YAKIN_SORULAR } from './yakinSorular';
import { botSayi, yakinlikSirasi, type BotGuc } from './soruOrtak';
import type { SayiSoru } from './soruKategori';

export type YakinHamle = { t: 'tahmin'; n: number } | { t: 'sureBitti' };

export interface YakinGorunum {
  tur: 'yakin';
  asama: 'soru' | 'acik' | 'bitti';
  sira: string | null;
  no: number;
  toplam: number;
  soru: string;
  birim: string;
  bitis: number;
  sure: number;
  cevapladi: string[];
  benim: number | null;
  /** Açılışta: doğru değer ve yakınlık sırasıyla tahminler */
  dogru: number | null;
  siralama: { o: string; n: number; fark: number; kazanc: number }[] | null;
  puan: Record<string, number>;
  oyuncular: string[];
  final: boolean;
}

export interface YakinDurum {
  tur: 'yakin';
  elNo: number;
  oyuncular: string[];
  toplam: number;
  sure: number;
  botGuc: BotGuc;
  no: number;
  asama: 'soru' | 'acik' | 'bitti';
  soru: number;
  kullanilan: number[];
  basZ: number;
  bitis: number;
  cevaplar: Record<string, { n: number; z: number }>;
  kazanc: Record<string, number>;
  puan: Record<string, number>;
  birinci: Record<string, number>;
  sonuc: ElSonuc | null;
}

/** Bilgi Düellosu'nun sayısal soruları + Türkiye temalı yenileri */
export const YAKIN_HAVUZ: readonly SayiSoru[] = [...SAYISAL, ...YAKIN_SORULAR];
const ACIK_SURE = 7000;
const SIRA_PUAN = [100, 60, 35, 20, 10];
const kopya = (d: YakinDurum): YakinDurum => JSON.parse(JSON.stringify(d));
const finalMi = (d: YakinDurum) => d.no === d.toplam - 1;

function soruAc(d: YakinDurum, simdi: number, rng: Rng) {
  const bos = YAKIN_HAVUZ.map((_, i) => i).filter((i) => !d.kullanilan.includes(i));
  const havuz = bos.length ? bos : YAKIN_HAVUZ.map((_, i) => i);
  d.soru = havuz[Math.floor(rng() * havuz.length) % havuz.length];
  d.kullanilan.push(d.soru);
  d.asama = 'soru'; d.cevaplar = {}; d.kazanc = {}; d.basZ = simdi; d.bitis = simdi + d.sure;
}

/** Tahminleri aç ve puanla */
export function puanla(dogru: number, cevaplar: Record<string, { n: number; z: number }>, oyuncuSayisi: number, carpan = 1): Record<string, number> {
  const sira = yakinlikSirasi(dogru, Object.entries(cevaplar).map(([o, c]) => ({ o, n: c.n, z: c.z })));
  const k: Record<string, number> = {};
  const sinir = oyuncuSayisi <= 2 ? 1 : SIRA_PUAN.length;
  sira.forEach((c, i) => {
    let p = i < sinir ? SIRA_PUAN[i] : 0;
    if (c.n === dogru) p += 50;
    if (Math.abs(c.n - dogru) <= Math.abs(dogru) * 0.1) p += 15;
    if (p) k[c.o] = p * carpan;
  });
  return k;
}

function ac(d: YakinDurum, simdi: number): Olay[] {
  const s = YAKIN_HAVUZ[d.soru];
  d.kazanc = puanla(s.n, d.cevaplar, d.oyuncular.length, finalMi(d) ? 2 : 1);
  for (const [o, k] of Object.entries(d.kazanc)) d.puan[o] = (d.puan[o] || 0) + k;
  const ilk = yakinlikSirasi(s.n, Object.entries(d.cevaplar).map(([o, c]) => ({ o, n: c.n, z: c.z })))[0];
  if (ilk) d.birinci[ilk.o] = (d.birinci[ilk.o] || 0) + 1;
  d.asama = 'acik'; d.bitis = simdi + ACIK_SURE;
  return [{ t: 'acildi', o: ilk?.o }];
}

function ilerle(d: YakinDurum, simdi: number, rng: Rng): Olay[] {
  d.no++;
  if (d.no >= d.toplam) {
    d.asama = 'bitti';
    const enCok = Math.max(...d.oyuncular.map((o) => d.puan[o] || 0));
    const kazananlar = enCok > 0 ? d.oyuncular.filter((o) => (d.puan[o] || 0) === enCok) : [];
    d.sonuc = {
      neden: kazananlar.length ? 'bitti' : 'berabere', kazananlar,
      satirlar: d.oyuncular.map((o) => ({ id: o, puan: d.puan[o] || 0, kalan: 0, kazandi: kazananlar.includes(o), cezalar: [], aciklama: `${d.birinci[o] || 0} kez en yakın` })),
    };
    return [{ t: 'elBitti' }];
  }
  soruAc(d, simdi, rng);
  return [{ t: 'yeniSoru', no: d.no + 1 }];
}

function dusunme(d: YakinDurum, o: string): number {
  let h = (d.no + 7) * 2654435761 + d.soru;
  for (const ch of o) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return Math.round(d.sure * (0.2 + ((h >>> 0) % 1000) / 2000));
}

export const yakinMotor: Motor = {
  tur: 'yakin',
  min: 2,
  max: 10,

  elBaslat({ oyuncular, elNo, rng, ayar }) {
    const ids = oyuncular.map((o) => o.id);
    if (ids.length < 2) throw new Error('Kim Daha Yakın? en az 2 oyuncuyla oynanır.');
    const d: YakinDurum = {
      tur: 'yakin', elNo, oyuncular: ids,
      toplam: [10, 15, 20].includes(Number(ayar?.yakinSoru)) ? Number(ayar!.yakinSoru) : 10,
      sure: ([15, 20, 30].includes(Number(ayar?.yakinSure)) ? Number(ayar!.yakinSure) : 20) * 1000,
      botGuc: (['kolay', 'orta', 'zor'] as const).find((z) => z === ayar?.botZorluk) || 'orta',
      no: 0, asama: 'soru', soru: 0, kullanilan: [], basZ: 0, bitis: 0, cevaplar: {}, kazanc: {},
      puan: Object.fromEntries(ids.map((o) => [o, 0])), birinci: {}, sonuc: null,
    };
    soruAc(d, Date.now(), rng);
    return d;
  },

  uygula(durum, oyuncu, hamle, rng) {
    const d0 = durum as YakinDurum;
    const h = hamle as Partial<YakinHamle> & { z?: number; n?: unknown };
    if (!h || typeof h !== 'object') return { hata: 'Geçersiz hamle.' };
    if (d0.asama === 'bitti') return { hata: 'Oyun bitti.' };
    const d = kopya(d0);
    const simdi = typeof h.z === 'number' ? h.z : Date.now();
    if (h.t === 'sureBitti') {
      if (simdi < d.bitis - 250) return { hata: 'Süre bitmedi.' };
      return { durum: d, olaylar: d.asama === 'soru' ? ac(d, simdi) : ilerle(d, simdi, rng) };
    }
    if (h.t !== 'tahmin') return { hata: 'Bilinmeyen hamle.' };
    if (d.asama !== 'soru') return { hata: 'Tahminler açıldı; sonraki soruyu bekle.' };
    if (!d.oyuncular.includes(oyuncu)) return { hata: 'İzleyiciler tahmin yapamaz.' };
    if (d.cevaplar[oyuncu]) return { hata: 'Tahminini verdin.' };
    if (simdi > d.bitis + 500) return { hata: 'Süre doldu.' };
    const n = Number(h.n);
    if (!Number.isFinite(n) || Math.abs(n) > 1e12) return { hata: 'Bir sayı yaz.' };
    d.cevaplar[oyuncu] = { n, z: simdi };
    const olaylar: Olay[] = [{ t: 'cevapladi', o: oyuncu }];
    if (Object.keys(d.cevaplar).length >= d.oyuncular.length) olaylar.push(...ac(d, simdi));
    return { durum: d, olaylar };
  },

  gorunum(durum, bakan): YakinGorunum {
    const d = durum as YakinDurum;
    const s = YAKIN_HAVUZ[d.soru];
    const acik = d.asama !== 'soru';
    return {
      tur: 'yakin', asama: d.asama, sira: null, no: Math.min(d.no + 1, d.toplam), toplam: d.toplam,
      soru: s.s, birim: s.b, bitis: d.bitis, sure: (d.asama === 'soru' ? d.sure : ACIK_SURE) / 1000,
      cevapladi: Object.keys(d.cevaplar), benim: bakan && d.cevaplar[bakan] ? d.cevaplar[bakan].n : null,
      dogru: acik ? s.n : null,
      siralama: acik ? yakinlikSirasi(s.n, Object.entries(d.cevaplar).map(([o, c]) => ({ o, n: c.n, z: c.z }))).map((c) => ({ o: c.o, n: c.n, fark: Math.abs(c.n - s.n), kazanc: d.kazanc[c.o] || 0 })) : null,
      puan: d.puan, oyuncular: d.oyuncular, final: finalMi(d),
    };
  },

  botHamle(durum, bot, rng) {
    const d = durum as YakinDurum;
    if (d.asama !== 'soru' || d.cevaplar[bot] || !d.oyuncular.includes(bot)) return null;
    if (Date.now() < d.basZ + dusunme(d, bot)) return null;
    return { t: 'tahmin', n: botSayi(YAKIN_HAVUZ[d.soru].n, d.botGuc, rng) };
  },
  botZamani(durum) {
    const d = durum as YakinDurum;
    if (d.asama !== 'soru') return null;
    const l = d.oyuncular.filter((o) => !d.cevaplar[o]).map((o) => d.basZ + dusunme(d, o)).filter((z) => z > Date.now());
    return l.length ? Math.min(...l) : null;
  },
  sonuc(durum) { return (durum as YakinDurum).sonuc; },
  sureSonu(durum) { const d = durum as YakinDurum; return d.asama === 'bitti' ? null : d.bitis; },
  saatKaydir(durum, ms) { const d = kopya(durum as YakinDurum); d.bitis += ms; d.basZ += ms; return d; },
};
