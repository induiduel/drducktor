/**
 * Kulaktan Kulağa Çiz (telefon oyunu) — saf kural motoru (2–10 oyuncu; 2 kişide çiz → tahmin, yalnız gerçek oyuncular). Herkes AYNI ANDA oynar.
 *  - Her oyuncunun bir zinciri vardır; zincir her adımda bir sonraki oyuncuya geçer (adım k'de p oyuncusu (p − k) zincirinde).
 *  - Adım 0: kendi kelimeni çiz. Tek adımlar: önceki çizimi gör, ne olduğunu yaz. Çift adımlar: önceki yazıyı çiz.
 *  - N adım sonra her zincir N kişiden geçmiş olur; zincirler sırayla gösterilir (sergi).
 *  Puan: başlangıç kelimesini doğru tahmin eden +10, o tahmine götüren çizimi yapan +10.
 *  Beğeni: sergide herkes her zincirden kendisinin olmayan BİR öğeyi (en komik çizim / en yaratıcı tahmin) beğenebilir;
 *  her beğeni sahibine +3. Beğeni değiştirilebilir ya da geri alınabilir.
 * Çizimler akış kanalıyla parça parça gelir ama İLETİLMEZ (ilet: null) — yalnız sunucuda saklanır; adım bitince işlenir.
 */
import type { CizCizgi, ElSonuc, Motor, Olay, ZincirGorunum, ZincirHamle } from '../tipler';
import { CIZ_KALINLIK, CIZ_RENKLER, ciztahminDogru } from './cizbil';
import { CIZ_KOLAY, CIZ_ORTA } from './cizKelime';

const SURE = { ciz: 70_000, yaz: 35_000, sergi: 20_000 };
const BEGENI = 3;
/** Botun yazma adımında bıraktığı yer tutucu */
export const BOT_YER_TUTUCU = '(bot geçti)';
const PARCA_MAKS = 240, NOKTA_MAKS = 30_000;

export interface ZincirOge { tip: 'kelime' | 'cizim' | 'tahmin'; o: string | null; metin?: string; cizim?: CizCizgi[] }
export interface ZincirDurum {
  tur: 'zincir';
  elNo: number;
  oyuncular: string[];
  zincirler: ZincirOge[][];
  adim: number;
  asama: 'adim' | 'sergi' | 'bitti';
  bitis: number;
  tamam: string[];
  taslak: Record<string, { metin?: string; cizim: CizCizgi[]; nokta: number }>;
  sergiNo: number;
  /** zincir no → beğenen → öğe no */
  begeni?: Record<number, Record<string, number>>;
  puan: Record<string, number>;
  sonuc: ElSonuc | null;
}

const kopya = (d: ZincirDurum): ZincirDurum => JSON.parse(JSON.stringify(d));
const N = (d: ZincirDurum) => d.oyuncular.length;
const tip = (adim: number): 'ciz' | 'yaz' => (adim % 2 === 0 ? 'ciz' : 'yaz');
/** p oyuncusunun bu adımdaki zinciri */
export const zincirNo = (d: ZincirDurum, o: string) => (d.oyuncular.indexOf(o) - d.adim + N(d) * 10) % N(d);

function adimAc(d: ZincirDurum, simdi: number) {
  d.tamam = []; d.taslak = {};
  d.bitis = simdi + (tip(d.adim) === 'ciz' ? SURE.ciz : SURE.yaz);
}

function adimBitir(d: ZincirDurum, simdi: number): Olay[] {
  for (const o of d.oyuncular) {
    const z = d.zincirler[zincirNo(d, o)];
    const t = d.taslak[o];
    if (tip(d.adim) === 'ciz') z.push({ tip: 'cizim', o, cizim: t?.cizim || [] });
    else z.push({ tip: 'tahmin', o, metin: (t?.metin || '').trim() || '(boş)' });
  }
  d.adim++;
  if (d.adim >= N(d)) {
    // Puan: başlangıç kelimesini bilen tahmin + ona götüren çizim
    for (const z of d.zincirler) {
      const kelime = z[0].metin!;
      for (let i = 1; i < z.length; i++) {
        if (z[i].tip === 'tahmin' && ciztahminDogru(z[i].metin!, kelime)) {
          d.puan[z[i].o!] = (d.puan[z[i].o!] || 0) + 10;
          if (z[i - 1].o) d.puan[z[i - 1].o!] = (d.puan[z[i - 1].o!] || 0) + 10;
        }
      }
    }
    d.asama = 'sergi'; d.sergiNo = 0; d.bitis = simdi + SURE.sergi; d.taslak = {}; d.tamam = [];
    return [{ t: 'sergi' }];
  }
  adimAc(d, simdi);
  return [{ t: 'yeniAdim', adim: d.adim }];
}

function bitir(d: ZincirDurum): Olay[] {
  d.asama = 'bitti';
  const enCok = Math.max(...d.oyuncular.map((o) => d.puan[o] || 0));
  const kazananlar = enCok > 0 ? d.oyuncular.filter((o) => (d.puan[o] || 0) === enCok) : [];
  d.sonuc = {
    neden: kazananlar.length ? 'bitti' : 'berabere', kazananlar,
    satirlar: d.oyuncular.map((o) => ({ id: o, puan: d.puan[o] || 0, kalan: 0, kazandi: kazananlar.includes(o), cezalar: [], aciklama: `${d.puan[o] || 0} puan` })),
  };
  return [{ t: 'elBitti' }];
}

export const zincirMotor: Motor = {
  tur: 'zincir',
  min: 2,
  max: 10,

  elBaslat({ oyuncular, elNo, rng }) {
    const ids = oyuncular.map((o) => o.id);
    const havuz = [...CIZ_KOLAY, ...CIZ_ORTA];
    const kelimeler = ids.map(() => havuz.splice(Math.floor(rng() * havuz.length), 1)[0]);
    const d: ZincirDurum = {
      tur: 'zincir', elNo, oyuncular: ids, zincirler: kelimeler.map((k) => [{ tip: 'kelime', o: null, metin: k }]),
      adim: 0, asama: 'adim', bitis: 0, tamam: [], taslak: {}, sergiNo: 0, puan: Object.fromEntries(ids.map((o) => [o, 0])), sonuc: null,
    };
    adimAc(d, Date.now());
    return d;
  },

  uygula(durum, oyuncu, hamle) {
    const d0 = durum as ZincirDurum;
    const h = hamle as ZincirHamle & { z?: number };
    if (!h || typeof h !== 'object') return { hata: 'Geçersiz hamle.' };
    if (d0.asama === 'bitti') return { hata: 'El bitti.' };
    const d = kopya(d0);
    const simdi = typeof h.z === 'number' ? h.z : Date.now();
    switch (h.t) {
      case 'sureBitti': {
        if (simdi < d.bitis - 250) return { hata: 'Süre bitmedi.' };
        if (d.asama === 'adim') return { durum: d, olaylar: adimBitir(d, simdi) };
        if (d.asama === 'sergi') { d.sergiNo++; if (d.sergiNo >= N(d)) return { durum: d, olaylar: bitir(d) }; d.bitis = simdi + SURE.sergi; return { durum: d, olaylar: [{ t: 'sergiIleri' }] }; }
        return { hata: 'Süre bitmedi.' };
      }
      case 'begen': {
        if (d.asama !== 'sergi' || !d.oyuncular.includes(oyuncu)) return { hata: 'Beğeni yalnız sergide verilir.' };
        const zn = Number(h.zincir), on = Number(h.oge);
        const z = d.zincirler[zn];
        if (!z || zn > d.sergiNo || !Number.isInteger(on) || on < 1 || on >= z.length) return { hata: 'Geçersiz öğe.' };
        if (z[on].o === oyuncu) return { hata: 'Kendi çizimini ya da tahminini beğenemezsin.' };
        const b = ((d.begeni ||= {})[zn] ||= {});
        const eski = b[oyuncu];
        if (eski !== undefined) { const s0 = z[eski].o; if (s0) d.puan[s0] = (d.puan[s0] || 0) - BEGENI; delete b[oyuncu]; }
        if (eski !== on) { b[oyuncu] = on; const s1 = z[on].o; if (s1) d.puan[s1] = (d.puan[s1] || 0) + BEGENI; }
        return { durum: d, olaylar: [{ t: 'begeni', o: oyuncu }] };
      }
      case 'ileri': { // sergide sonraki zincir (herkes basabilir)
        if (d.asama !== 'sergi' || !d.oyuncular.includes(oyuncu)) return { hata: 'Şu an olmaz.' };
        d.sergiNo++;
        if (d.sergiNo >= N(d)) return { durum: d, olaylar: bitir(d) };
        d.bitis = simdi + SURE.sergi;
        return { durum: d, olaylar: [{ t: 'sergiIleri' }] };
      }
      case 'yaz': {
        if (d.asama !== 'adim' || tip(d.adim) !== 'yaz') return { hata: 'Şimdi yazma adımı değil.' };
        if (simdi > d.bitis + 500) return { hata: 'Süre doldu.' };
        if (!d.oyuncular.includes(oyuncu)) return { hata: 'İzleyiciler oynayamaz.' };
        const metin = String(h.metin || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 40);
        if (!metin) return { hata: 'Bir şey yaz.' };
        d.taslak[oyuncu] = { metin, cizim: [], nokta: 0 };
        if (!d.tamam.includes(oyuncu)) d.tamam.push(oyuncu);
        const olaylar: Olay[] = [{ t: 'tamam', o: oyuncu }];
        if (d.tamam.length >= N(d)) olaylar.push(...adimBitir(d, simdi));
        return { durum: d, olaylar };
      }
      case 'tamam': {
        if (d.asama !== 'adim' || tip(d.adim) !== 'ciz') return { hata: 'Şimdi çizim adımı değil.' };
        if (simdi > d.bitis + 500) return { hata: 'Süre doldu.' };
        if (!d.oyuncular.includes(oyuncu)) return { hata: 'İzleyiciler oynayamaz.' };
        if (!d.tamam.includes(oyuncu)) d.tamam.push(oyuncu);
        const olaylar: Olay[] = [{ t: 'tamam', o: oyuncu }];
        if (d.tamam.length >= N(d)) olaylar.push(...adimBitir(d, simdi));
        return { durum: d, olaylar };
      }
      case 'temizle': {
        if (d.asama !== 'adim' || tip(d.adim) !== 'ciz' || d.tamam.includes(oyuncu)) return { hata: 'Şu an olmaz.' };
        d.taslak[oyuncu] = { cizim: [], nokta: 0 };
        return { durum: d, olaylar: [] };
      }
      case 'geri': {
        if (d.asama !== 'adim' || tip(d.adim) !== 'ciz' || d.tamam.includes(oyuncu)) return { hata: 'Şu an olmaz.' };
        const t = d.taslak[oyuncu]; const son = t?.cizim.pop(); if (son) t!.nokta -= son.p.length;
        return { durum: d, olaylar: [] };
      }
      default:
        return { hata: 'Bilinmeyen hamle.' };
    }
  },

  /** Kendi tuvaline parça: { id: adım, n, r, k, p } — saklanır, iletilmez */
  akis(durum, oyuncu, v) {
    const d = durum as ZincirDurum;
    if (d.asama !== 'adim' || tip(d.adim) !== 'ciz' || !d.oyuncular.includes(oyuncu) || d.tamam.includes(oyuncu)) return { hata: 'çizim yok' };
    const x = v as { id?: unknown; n?: unknown; r?: unknown; k?: unknown; p?: unknown };
    if (!x || x.id !== d.adim || !Array.isArray(x.p) || !x.p.length || x.p.length % 2 || x.p.length > PARCA_MAKS) return { hata: 'biçim' };
    const n = Number(x.n), r = Number(x.r), k = Number(x.k);
    if (!Number.isInteger(n) || !Number.isInteger(r) || r < 0 || r >= CIZ_RENKLER.length || !CIZ_KALINLIK.includes(k as never)) return { hata: 'biçim' };
    const p = (x.p as unknown[]).map((s) => Math.max(0, Math.min(1000, Math.round(Number(s) || 0))));
    const t = d.taslak[oyuncu] || { cizim: [], nokta: 0 };
    if (t.nokta + p.length > NOKTA_MAKS) return { hata: 'dolu' };
    const cizim = t.cizim.slice();
    if (n === cizim.length) cizim.push({ r, k, p });
    else if (n === cizim.length - 1 && cizim[n].r === r && cizim[n].k === k) cizim[n] = { r, k, p: cizim[n].p.concat(p) };
    else return { hata: 'sıra' };
    return { durum: { ...d, taslak: { ...d.taslak, [oyuncu]: { cizim, nokta: t.nokta + p.length } } }, ilet: null };
  },
  akisTam(durum, bakan) { const d = durum as ZincirDurum; return { id: d.adim, cizimler: (bakan && d.taslak[bakan]?.cizim) || [] }; },

  gorunum(durum, bakan): ZincirGorunum {
    const d = durum as ZincirDurum;
    const oyuncu = !!bakan && d.oyuncular.includes(bakan);
    let gorev: ZincirGorunum['gorev'] = null;
    if (d.asama === 'adim' && oyuncu) {
      const z = d.zincirler[zincirNo(d, bakan!)];
      const onceki = z[z.length - 1];
      gorev = tip(d.adim) === 'ciz' ? { tip: 'ciz', metin: onceki.metin! } : { tip: 'yaz', cizim: onceki.cizim || [] };
    }
    return {
      tur: 'zincir', asama: d.asama, sira: d.asama === 'bitti' ? null : d.oyuncular[0], oyuncular: d.oyuncular,
      adim: d.adim + 1, adimSayisi: N(d), bitis: d.bitis, tamam: d.tamam, benTamam: !!bakan && d.tamam.includes(bakan),
      gorev, benimYazim: bakan ? d.taslak[bakan]?.metin || null : null,
      // Sergi: gösterilen ve önceki zincirler tam açılır
      sergi: d.asama === 'adim' ? null : d.zincirler.slice(0, d.asama === 'bitti' ? N(d) : d.sergiNo + 1).map((z, i) => ({ sahip: d.oyuncular[i], ogeler: z })),
      sergiNo: d.sergiNo, puan: d.puan,
      begeni: d.asama === 'adim' ? null : Object.fromEntries(Object.entries(d.begeni || {}).map(([zn, b]) => {
        const say: Record<number, number> = {};
        for (const v of Object.values(b)) say[v] = (say[v] || 0) + 1;
        return [zn, { sayi: say, benim: bakan ? b[bakan] ?? null : null }];
      })),
    };
  },
  botHamle(durum, bot) {
    // Bot çizemez ve tahmin edemez: adımını yer tutucuyla geçer (zincir beklemesin)
    const d = durum as ZincirDurum;
    if (d.asama !== 'adim' || !d.oyuncular.includes(bot) || d.tamam.includes(bot)) return null;
    return tip(d.adim) === 'ciz' ? { t: 'tamam' } : { t: 'yaz', metin: BOT_YER_TUTUCU };
  },
  sonuc(durum) { return (durum as ZincirDurum).sonuc; },
  sureSonu(durum) { const d = durum as ZincirDurum; return d.asama === 'bitti' ? null : d.bitis; },
  saatKaydir(durum, ms) { const d = kopya(durum as ZincirDurum); d.bitis += ms; return d; },
};
