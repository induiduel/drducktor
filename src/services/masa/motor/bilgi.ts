/**
 * Bilgi Yarışması — saf kural motoru (2–10 oyuncu, botlarla da oynanır).
 * Her soruyu herkes AYNI ANDA cevaplar; cevaplar süre bitene ya da herkes cevaplayana dek gizlidir, sonra açılır.
 *  - Çoktan seçmeli: doğruya 100 + hıza göre en çok 50.
 *  - Sayısal (her 5. soru): en yakın 100 (tam isabet +50), ikinci 50.
 *  - Seri: üst üste doğru bilen her soruda +20 fazladan alır (2. doğruda +20, 3.'de +40, en çok +60); yanlış seriyi sıfırlar.
 *  - Jokerler (maç başına birer): %50 (iki yanlış şık silinir, yalnız çoktan seçmelide) ve ×2 (bu sorunun kazancı ikiye katlanır;
 *    cevaptan önce açılır). Kim ×2 açtı, cevaplar açılınca görünür.
 *  - Büyük final: son soru çift puandır (×2 jokeriyle ×4).
 * Soru bankası motor/sorular.ts; ortak seçim/bot mantığı motor/soruOrtak.ts (Harita Savaşı de kullanır).
 */
import type { BilgiGorunum, BilgiHamle, ElSonuc, Motor, Olay, Rng } from '../tipler';
import { COKTAN, KATEGORI_AD, SAYISAL, type Kategori } from './sorular';
import { botCoktan, botSayi, kullanimNo, soruSec, yakinlikSirasi, type BotGuc } from './soruOrtak';

const ACIK_SURE = 5000;

export interface BilgiDurum {
  tur: 'bilgi';
  elNo: number;
  oyuncular: string[];
  soruSayisi: number;
  sure: number;
  botGuc: BotGuc;
  kategoriler: Kategori[];
  /** artan: ilk üçte biri kolay, sonra orta, son üçte biri zor · karisik: hepsi · kolay/orta/zor */
  zorluk?: 'artan' | 'karisik' | 'kolay' | 'orta' | 'zor';
  no: number;
  asama: 'soru' | 'acik' | 'bitti';
  tip: 'c' | 'n';
  soru: number;
  basZ: number;
  bitis: number;
  cevaplar: Record<string, { i?: number; n?: number; z: number }>;
  kazanc: Record<string, number>;
  puan: Record<string, number>;
  dogruSayisi: Record<string, number>;
  kullanilan: number[];
  /** Üst üste doğru sayısı */
  seri?: Record<string, number>;
  /** Kullanılmış jokerler */
  jokerKullandi?: Record<string, ('yari' | 'cift')[]>;
  /** Bu sorudaki joker etkileri: %50 ile silinen şıklar, ×2 açanlar */
  silinen?: Record<string, number[]>;
  cift?: string[];
  sonuc: ElSonuc | null;
}

const kopya = (d: BilgiDurum): BilgiDurum => JSON.parse(JSON.stringify(d));

function zorlukAraligi(d: BilgiDurum): number[] | undefined {
  const z = d.zorluk || 'artan';
  if (z === 'karisik') return undefined;
  if (z === 'kolay') return [1]; if (z === 'orta') return [2]; if (z === 'zor') return [3];
  const oran = d.no / Math.max(1, d.soruSayisi);
  return [oran < 1 / 3 ? 1 : oran < 2 / 3 ? 2 : 3];
}

function soruAc(d: BilgiDurum, simdi: number, rng: Rng) {
  d.tip = d.no % 5 === 4 ? 'n' : 'c';
  d.soru = soruSec(d.tip, rng, d.kullanilan, d.kategoriler, zorlukAraligi(d));
  d.kullanilan.push(kullanimNo(d.tip, d.soru));
  d.asama = 'soru'; d.cevaplar = {}; d.kazanc = {}; d.basZ = simdi; d.bitis = simdi + d.sure;
  d.silinen = {}; d.cift = [];
}
const finalMi = (d: BilgiDurum) => d.no === d.soruSayisi - 1;
const SERI_ADIM = 20, SERI_TAVAN = 60;

function ac(d: BilgiDurum, simdi: number): Olay[] {
  d.kazanc = {};
  const bilen = new Set<string>();
  if (d.tip === 'c') {
    const s = COKTAN[d.soru];
    for (const [o, c] of Object.entries(d.cevaplar)) {
      if (c.i !== s.d) continue;
      const kalan = Math.max(0, Math.min(1, (d.bitis - c.z) / d.sure));
      d.kazanc[o] = 100 + Math.round(50 * kalan);
      d.dogruSayisi[o] = (d.dogruSayisi[o] || 0) + 1;
      bilen.add(o);
    }
  } else {
    const s = SAYISAL[d.soru];
    const sira = yakinlikSirasi(s.n, Object.entries(d.cevaplar).filter(([, c]) => typeof c.n === 'number').map(([o, c]) => ({ o, n: c.n!, z: c.z })));
    if (sira[0]) { d.kazanc[sira[0].o] = 100 + (sira[0].n === s.n ? 50 : 0); d.dogruSayisi[sira[0].o] = (d.dogruSayisi[sira[0].o] || 0) + 1; bilen.add(sira[0].o); }
    if (sira[1] && d.oyuncular.length > 2) d.kazanc[sira[1].o] = 50;
  }
  // Seri, ×2 jokeri ve büyük final çarpanı
  const seri = (d.seri ||= {});
  for (const o of d.oyuncular) {
    seri[o] = bilen.has(o) ? (seri[o] || 0) + 1 : 0;
    if (!d.kazanc[o]) continue;
    if (seri[o] >= 2) d.kazanc[o] += Math.min(SERI_TAVAN, SERI_ADIM * (seri[o] - 1));
    d.kazanc[o] *= (d.cift?.includes(o) ? 2 : 1) * (finalMi(d) ? 2 : 1);
  }
  for (const [o, k] of Object.entries(d.kazanc)) d.puan[o] = (d.puan[o] || 0) + k;
  d.asama = 'acik'; d.bitis = simdi + ACIK_SURE;
  return [{ t: 'acildi', puan: Object.keys(d.kazanc).length }];
}

function ilerle(d: BilgiDurum, simdi: number, rng: Rng): Olay[] {
  d.no++;
  if (d.no >= d.soruSayisi) {
    d.asama = 'bitti';
    const enCok = Math.max(...d.oyuncular.map((o) => d.puan[o] || 0));
    const kazananlar = enCok > 0 ? d.oyuncular.filter((o) => (d.puan[o] || 0) === enCok) : [];
    d.sonuc = {
      neden: kazananlar.length ? 'bitti' : 'berabere', kazananlar,
      satirlar: d.oyuncular.map((o) => ({ id: o, puan: d.puan[o] || 0, kalan: 0, kazandi: kazananlar.includes(o), cezalar: [], aciklama: `${d.dogruSayisi[o] || 0}/${d.soruSayisi} doğru` })),
    };
    return [{ t: 'elBitti' }];
  }
  soruAc(d, simdi, rng);
  return [{ t: 'yeniSoru', no: d.no + 1 }];
}

/** Botun bu sorudaki düşünme süresi (ms): bot ve soru başına sabit, sürenin %15–%65'i */
function dusunme(d: BilgiDurum, o: string): number {
  let h = d.no * 2654435761;
  for (const ch of o) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return Math.round(d.sure * (0.15 + ((h >>> 0) % 1000) / 2000));
}

export const bilgiMotor: Motor = {
  tur: 'bilgi',
  min: 2,
  max: 10,

  elBaslat({ oyuncular, elNo, rng, ayar }) {
    const ids = oyuncular.map((o) => o.id);
    const kat = Array.isArray(ayar?.bilgiKategori) ? (ayar!.bilgiKategori as string[]).filter((k): k is Kategori => typeof k === 'string' && Object.hasOwn(KATEGORI_AD, k)) : [];
    const d: BilgiDurum = {
      tur: 'bilgi', elNo, oyuncular: ids,
      soruSayisi: [10, 15, 20].includes(Number(ayar?.bilgiSoru)) ? Number(ayar!.bilgiSoru) : 10,
      sure: ([10, 15, 20].includes(Number(ayar?.bilgiSure)) ? Number(ayar!.bilgiSure) : 15) * 1000,
      botGuc: (['kolay', 'orta', 'zor'] as const).find((z) => z === ayar?.botZorluk) || 'orta',
      kategoriler: kat, zorluk: (['karisik', 'kolay', 'orta', 'zor'] as const).find((z) => z === ayar?.bilgiZorluk) || 'artan', no: 0, asama: 'soru', tip: 'c', soru: 0, basZ: 0, bitis: 0, cevaplar: {}, kazanc: {},
      puan: Object.fromEntries(ids.map((o) => [o, 0])), dogruSayisi: {}, kullanilan: [], sonuc: null,
    };
    soruAc(d, Date.now(), rng);
    return d;
  },

  uygula(durum, oyuncu, hamle, rng) {
    const d0 = durum as BilgiDurum;
    const h = hamle as BilgiHamle & { z?: number };
    if (!h || typeof h !== 'object') return { hata: 'Geçersiz hamle.' };
    if (d0.asama === 'bitti') return { hata: 'El bitti.' };
    const d = kopya(d0);
    const simdi = typeof h.z === 'number' ? h.z : Date.now();
    if (h.t === 'sureBitti') {
      if (simdi < d.bitis - 250) return { hata: 'Süre bitmedi.' };
      return { durum: d, olaylar: d.asama === 'soru' ? ac(d, simdi) : ilerle(d, simdi, rng) };
    }
    if (h.t === 'joker') {
      if (d.asama !== 'soru' || !d.oyuncular.includes(oyuncu)) return { hata: 'Joker yalnız soru sürerken kullanılır.' };
      if (d.cevaplar[oyuncu]) return { hata: 'Cevabını verdin; jokeri cevaptan önce kullan.' };
      const j = h.j === 'yari' ? 'yari' : h.j === 'cift' ? 'cift' : null;
      if (!j) return { hata: 'Bilinmeyen joker.' };
      const kul = ((d.jokerKullandi ||= {})[oyuncu] ||= []);
      if (kul.includes(j)) return { hata: 'Bu jokeri kullandın.' };
      if (j === 'yari') {
        if (d.tip !== 'c') return { hata: '%50 yalnız çoktan seçmeli soruda kullanılır.' };
        const yanlis = [0, 1, 2, 3].filter((i) => i !== COKTAN[d.soru].d);
        const kalan = Math.floor(rng() * 3);
        (d.silinen ||= {})[oyuncu] = yanlis.filter((_, k) => k !== kalan);
      } else (d.cift ||= []).push(oyuncu);
      kul.push(j);
      return { durum: d, olaylar: [{ t: 'joker', o: oyuncu, kime: oyuncu, j }] };
    }
    if (h.t !== 'cevap') return { hata: 'Bilinmeyen hamle.' };
    if (d.asama !== 'soru') return { hata: 'Cevaplar açıklandı; sonraki soruyu bekle.' };
    if (!d.oyuncular.includes(oyuncu)) return { hata: 'İzleyiciler cevap veremez.' };
    if (d.cevaplar[oyuncu]) return { hata: 'Cevabını verdin.' };
    if (simdi > d.bitis + 500) return { hata: 'Süre doldu.' };
    if (d.tip === 'c') {
      const i = Number(h.i);
      if (![0, 1, 2, 3].includes(i) || d.silinen?.[oyuncu]?.includes(i)) return { hata: 'Bir şık seç.' };
      d.cevaplar[oyuncu] = { i, z: simdi };
    } else {
      const n = Number(h.n);
      if (!Number.isFinite(n) || Math.abs(n) > 1e9) return { hata: 'Bir sayı yaz.' };
      d.cevaplar[oyuncu] = { n, z: simdi };
    }
    const olaylar: Olay[] = [{ t: 'cevapladi', o: oyuncu }];
    if (Object.keys(d.cevaplar).length >= d.oyuncular.length) olaylar.push(...ac(d, simdi));
    return { durum: d, olaylar };
  },

  gorunum(durum, bakan): BilgiGorunum {
    const d = durum as BilgiDurum;
    const acik = d.asama !== 'soru';
    const c = d.tip === 'c' ? COKTAN[d.soru] : null;
    const n = d.tip === 'n' ? SAYISAL[d.soru] : null;
    const s = c || n!;
    return {
      tur: 'bilgi', asama: d.asama, sira: d.asama === 'bitti' ? null : d.oyuncular[0],
      no: d.no + 1, soruSayisi: d.soruSayisi, tip: d.tip,
      soru: s.s, kategori: KATEGORI_AD[s.k], zorluk: s.z, siklar: c ? c.c : null, birim: n ? n.b : null,
      bitis: d.bitis, sure: d.asama === 'soru' ? d.sure / 1000 : ACIK_SURE / 1000,
      cevapladi: Object.keys(d.cevaplar),
      benim: bakan && d.cevaplar[bakan] ? { i: d.cevaplar[bakan].i, n: d.cevaplar[bakan].n } : null,
      // Açılınca: doğru cevap, herkesin cevabı ve kazancı
      dogru: acik ? (c ? c.d : n!.n) : null,
      cevaplar: acik ? Object.fromEntries(Object.entries(d.cevaplar).map(([o, x]) => [o, { i: x.i, n: x.n }])) : null,
      kazanc: acik ? d.kazanc : null,
      puan: d.puan, oyuncular: d.oyuncular,
      seri: d.seri || {},
      final: finalMi(d),
      silinen: bakan ? d.silinen?.[bakan] || [] : [],
      jokerler: bakan && d.oyuncular.includes(bakan) ? (['yari', 'cift'] as const).filter((j) => !d.jokerKullandi?.[bakan]?.includes(j)) : [],
      // ×2 açanlar: kendin her an, başkaları cevaplar açılınca
      cift: acik ? d.cift || [] : bakan && d.cift?.includes(bakan) ? [bakan] : [],
    };
  },

  botHamle(durum, bot, rng) {
    const d = durum as BilgiDurum;
    if (d.asama !== 'soru' || d.cevaplar[bot] || !d.oyuncular.includes(bot)) return null;
    const kul = d.jokerKullandi?.[bot] || [];
    // Jokerler: kolay soruda (ya da finalde) ×2, zor soruda %50
    if (d.tip === 'c' && Date.now() > d.basZ + 800) {
      const z = COKTAN[d.soru].z;
      if (!kul.includes('cift') && !d.cift?.includes(bot) && (finalMi(d) || (z === 1 && d.no >= d.soruSayisi / 3))) return { t: 'joker', j: 'cift' };
      if (!kul.includes('yari') && !d.silinen?.[bot] && z === 3) return { t: 'joker', j: 'yari' };
    }
    if (Date.now() < d.basZ + dusunme(d, bot)) return null; // düşünüyor (botZamani yeniden uyandırır)
    if (d.tip === 'c') {
      const s = COKTAN[d.soru], sil = d.silinen?.[bot] || [];
      let i = botCoktan(s.d, s.z, d.botGuc, rng);
      if (sil.includes(i)) i = rng() < 0.5 ? s.d : [0, 1, 2, 3].find((x) => x !== s.d && !sil.includes(x))!;
      return { t: 'cevap', i };
    }
    return { t: 'cevap', n: botSayi(SAYISAL[d.soru].n, d.botGuc, rng) };
  },
  botZamani(durum) {
    const d = durum as BilgiDurum;
    if (d.asama !== 'soru') return null;
    const l = d.oyuncular.filter((o) => !d.cevaplar[o]).map((o) => d.basZ + dusunme(d, o)).filter((z) => z > Date.now());
    return l.length ? Math.min(...l) : null;
  },
  sonuc(durum) { return (durum as BilgiDurum).sonuc; },
  sureSonu(durum) { const d = durum as BilgiDurum; return d.asama === 'bitti' ? null : d.bitis; },
  saatKaydir(durum, ms) { const d = kopya(durum as BilgiDurum); d.bitis += ms; d.basZ += ms; return d; },
};
