/**
 * Kaçış Odası — ortak (co-op) saf kural motoru (2–6 GERÇEK oyuncu; bot yok).
 * Asimetrik bilgi: her bulmacanın 4 ipucu parçası oyunculara dağılır; herkes yalnız kendi parçalarını görür.
 * Masa sohbetinde (ya da sesli) parçaları paylaşıp kodu bulursunuz. Kodu herkes girebilir.
 * Süre 15 dakika. Yanlış kod 45 saniye, ipucu 90 saniye düşürür (her bulmacada bir ipucu). 3 kilit açılınca kazanırsınız.
 * Puan: kalan saniye / 10 (herkese aynı).
 */
import type { ElSonuc, Motor, Olay } from '../tipler';
import { KILITLI_ODALAR } from './kilitliOdalar';
import { normal } from './tabu';

export type KilitliHamle = { t: 'kod'; kod: string } | { t: 'ipucu' } | { t: 'sureBitti' };
export interface KilitliGorunum {
  tur: 'kilitli';
  asama: 'oyna' | 'bitti';
  sira: null;
  oyuncular: string[];
  oda: string; giris: string;
  no: number; toplam: number;
  baslik: string; bicim: string;
  /** Bakanın bu bulmacadaki parçaları (harf: A–D) */
  parcalarim: { harf: string; metin: string }[];
  ipucu: string | null;
  cozulen: { baslik: string; cevap: string; cozen: string }[];
  denemeler: { o: string; kod: string; dogru: boolean }[];
  bitis: number;
  kazandi: boolean | null;
  /** Bitince bütün parçalar açılır */
  tumParcalar: { baslik: string; parcalar: string[]; cevap: string }[] | null;
}

export const KILITLI_SURE = 15 * 60_000;
export const YANLIS_CEZA = 45_000;
export const IPUCU_CEZA = 90_000;
/** Yanlış koddan sonra aynı oyuncunun yeniden deneyebilmesi için bekleme */
export const YANLIS_BEKLE = 5_000;

export interface KilitliDurum {
  tur: 'kilitli';
  oyuncular: string[];
  oda: number;
  no: number;
  ipucuAlinan: number[];
  cozulen: { baslik: string; cevap: string; cozen: string }[];
  denemeler: { o: string; kod: string; dogru: boolean }[];
  asama: 'oyna' | 'bitti';
  bitis: number;
  kalanBitince: number;
  kazandi: boolean | null;
  sonuc: ElSonuc | null;
  /** Bot koltukları: parçaları herkese açıktır (bot paylaşamaz) */
  botlar?: string[];
  /** Oyuncunun son yanlış kod anı (bekleme için) */
  sonYanlis?: Record<string, number>;
}

const kopya = (d: KilitliDurum): KilitliDurum => JSON.parse(JSON.stringify(d));
const sade = (s: string) => normal(s).replace(/\s/g, '');

/** Oyuncu i'nin gördüğü parça dizinleri */
export function parcaDizinleri(i: number, n: number): number[] {
  const l = [0, 1, 2, 3].filter((j) => j % n === i);
  if (i >= 4) l.push(i % 4);
  return l;
}

/** Oyuncu i'nin gördüğü parçalar: kendi parçaları + bot koltuklarının parçaları (bot parçasını paylaşamaz) */
function gorulenParcalar(d: KilitliDurum, i: number): number[] {
  const n = d.oyuncular.length;
  const l = new Set(parcaDizinleri(i, n));
  for (const bot of d.botlar || []) {
    const bi = d.oyuncular.indexOf(bot);
    if (bi >= 0) for (const j of parcaDizinleri(bi, n)) l.add(j);
  }
  return [...l].sort((a, b) => a - b);
}

function bitir(d: KilitliDurum, kazandi: boolean, simdi: number): Olay[] {
  d.asama = 'bitti'; d.kazandi = kazandi;
  d.kalanBitince = kazandi ? Math.max(0, d.bitis - simdi) : 0;
  const puan = Math.round(d.kalanBitince / 10_000);
  d.sonuc = {
    neden: 'bitti', kazananlar: kazandi ? [...d.oyuncular] : [],
    satirlar: d.oyuncular.map((o) => ({ id: o, puan, kalan: 3 - d.cozulen.length, kazandi, cezalar: [], aciklama: kazandi ? `${Math.floor(d.kalanBitince / 60_000)} dk ${Math.floor((d.kalanBitince % 60_000) / 1000)} sn kala çıktınız` : `${d.cozulen.length}/3 kilit` })),
  };
  return [{ t: 'elBitti', kazandi }];
}

export const kilitliMotor: Motor = {
  tur: 'kilitli',
  min: 2,
  max: 6,

  elBaslat({ oyuncular, elNo, rng }) {
    // İlk elde rastgele oda, sonraki ellerde sıradaki oda (aynı maçta tekrar etmesin)
    const ilk = Math.floor(rng() * KILITLI_ODALAR.length);
    return {
      tur: 'kilitli', oyuncular: oyuncular.map((o) => o.id), oda: (ilk + Math.max(0, elNo - 1)) % KILITLI_ODALAR.length, no: 0,
      ipucuAlinan: [], cozulen: [], denemeler: [], botlar: oyuncular.filter((o) => o.bot).map((o) => o.id), sonYanlis: {}, asama: 'oyna', bitis: Date.now() + KILITLI_SURE, kalanBitince: 0, kazandi: null, sonuc: null,
    } satisfies KilitliDurum;
  },

  uygula(durum, oyuncu, hamle) {
    const d0 = durum as KilitliDurum;
    const h = hamle as KilitliHamle & { z?: number };
    if (!h || typeof h !== 'object') return { hata: 'Geçersiz hamle.' };
    if (d0.asama === 'bitti') return { hata: 'Oyun bitti.' };
    const simdi = typeof h.z === 'number' ? h.z : Date.now();
    const d = kopya(d0);
    if (h.t === 'sureBitti') {
      if (simdi < d.bitis - 250) return { hata: 'Süre bitmedi.' };
      return { durum: d, olaylar: bitir(d, false, simdi) };
    }
    if (!d.oyuncular.includes(oyuncu)) return { hata: 'Bu masada oyuncu değilsin.' };
    const b = KILITLI_ODALAR[d.oda].bulmacalar[d.no];
    switch (h.t) {
      case 'kod': {
        const kod = String(h.kod || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 24);
        if (!sade(kod)) return { hata: 'Kodu yaz.' };
        const son = d.sonYanlis?.[oyuncu];
        if (son != null && simdi - son < YANLIS_BEKLE) return { hata: `Biraz bekle: ${Math.ceil((YANLIS_BEKLE - (simdi - son)) / 1000)} sn sonra yeniden deneyebilirsin.` };
        const dogru = sade(kod) === sade(b.cevap);
        d.denemeler.push({ o: oyuncu, kod, dogru });
        if (d.denemeler.length > 30) d.denemeler.shift();
        if (!dogru) {
          d.sonYanlis = { ...(d.sonYanlis || {}), [oyuncu]: simdi };
          d.bitis -= YANLIS_CEZA;
          if (d.bitis <= simdi) return { durum: d, olaylar: [{ t: 'yanlis', o: oyuncu }, ...bitir(d, false, simdi)] };
          return { durum: d, olaylar: [{ t: 'yanlis', o: oyuncu }] };
        }
        d.cozulen.push({ baslik: b.baslik, cevap: b.cevap, cozen: oyuncu });
        d.no++;
        if (d.no >= 3) return { durum: d, olaylar: [{ t: 'acildi', o: oyuncu }, ...bitir(d, true, simdi)] };
        return { durum: d, olaylar: [{ t: 'acildi', o: oyuncu }] };
      }
      case 'ipucu': {
        if (d.ipucuAlinan.includes(d.no)) return { hata: 'Bu bulmacanın ipucu zaten açık.' };
        d.ipucuAlinan.push(d.no);
        d.bitis -= IPUCU_CEZA;
        if (d.bitis <= simdi) return { durum: d, olaylar: bitir(d, false, simdi) };
        return { durum: d, olaylar: [{ t: 'ipucu', o: oyuncu }] };
      }
      default: return { hata: 'Bilinmeyen hamle.' };
    }
  },

  gorunum(durum, bakan): KilitliGorunum {
    const d = durum as KilitliDurum;
    const oda = KILITLI_ODALAR[d.oda];
    const bitti = d.asama === 'bitti';
    const b = oda.bulmacalar[Math.min(d.no, 2)];
    const i = bakan ? d.oyuncular.indexOf(bakan) : -1;
    return {
      tur: 'kilitli', asama: d.asama, sira: null, oyuncular: d.oyuncular, oda: oda.ad, giris: oda.giris,
      no: Math.min(d.no + 1, 3), toplam: 3, baslik: b.baslik, bicim: b.bicim,
      parcalarim: i < 0 || bitti ? [] : gorulenParcalar(d, i).map((j) => ({ harf: 'ABCD'[j], metin: b.parcalar[j] })),
      ipucu: d.ipucuAlinan.includes(d.no) ? b.ipucu : null,
      cozulen: d.cozulen, denemeler: d.denemeler.slice(-8), bitis: d.bitis, kazandi: d.kazandi,
      tumParcalar: bitti ? oda.bulmacalar.map((x) => ({ baslik: x.baslik, parcalar: [...x.parcalar], cevap: x.cevap })) : null,
    };
  },

  botHamle() { return null; },
  sonuc(durum) { return (durum as KilitliDurum).sonuc; },
  sureSonu(durum) { const d = durum as KilitliDurum; return d.asama === 'bitti' ? null : d.bitis; },
  saatKaydir(durum, ms) { const d = kopya(durum as KilitliDurum); d.bitis += ms; return d; },
};
