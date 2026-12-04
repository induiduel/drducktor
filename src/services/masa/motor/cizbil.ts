/**
 * Çiz Bil — saf kural motoru (2–10 oyuncu, herkes kendi için; 2 kişide biri çizer biri bilir, sırayla).
 *
 * Tur: sıradaki çizer 3 kelimeden birini seçer (15 sn; seçmezse ilki) → çizer, diğerleri yazarak tahmin eder.
 *  - Doğru tahmin: 50 + kalan süreye göre en çok 50 puan (+10 ilk bilene); zor kelimede ×1.5.
 *  - Çizer: bilen her oyuncu için 25 puan (zor kelimede ×1.5).
 *  - Herkes bilince ya da süre dolunca tur biter; sıradaki çizer. Her oyuncu `cizTur` kez çizince el biter.
 * Çizim akış kanalıyla gelir (akis/akisTam): durumda saklanır ama tam görünüme konmaz (düşük bant genişliği).
 * Harf ipucu: çizim süresinin %50'sinde bir, %72'sinde (8+ harfli kelimede) ikinci harf açılır — sunucu zamanıyla, olay olarak
 * (istemciye önceden gönderilmez, hile yapılamaz). 3 harften kısa kelimede ipucu yok.
 * Yanlış tahminler herkese görünür; doğru tahmin metni gizlenir, yalnız "X bildi" görünür. 1 harf yakın tahmin, yalnız
 * tahmin edene "çok yakın" olarak bildirilir.
 */
import type { CizbilGorunum, CizbilHamle, CizCizgi, ElSonuc, Motor, Olay, Rng } from '../tipler';
import { CIZ_KELIMELER, CIZ_ZORLUK } from './cizKelime';

export const CIZ_RENKLER = ['#1d1d1f', '#e63946', '#f4a261', '#ffd166', '#2a9d8f', '#3a86ff', '#8338ec', '#8d5524', '#ffffff'] as const;
export const CIZ_KALINLIK = [3, 6, 12, 24] as const;
const SEC_SURE = 15_000;
const PARCA_MAKS = 240; // bir akış parçasında en çok koordinat (120 nokta)
const NOKTA_MAKS = 40_000; // bir turdaki toplam koordinat sınırı
const TAHMIN_MAKS = 16;

export interface CizbilDurum {
  tur: 'cizbil';
  elNo: number;
  oyuncular: string[];
  /** Bot koltukları: tahmin edemezler, erken bitiş yalnız insanları bekler */
  botlar?: string[];
  sure: number;
  turSayisi: number;
  zorluk: 'karisik' | 'kolay' | 'orta' | 'zor';
  /** Kaçıncı çizim (0'dan); çizer = oyuncular[(baslangic + no) % n] */
  no: number;
  baslangic: number;
  asama: 'sec' | 'ciz' | 'bitti';
  secenekler: number[];
  kelime: number | null;
  bitis: number;
  turBas: number;
  puan: Record<string, number>;
  bilenler: string[];
  tahminler: { o: string; metin: string }[];
  cizimler: CizCizgi[];
  nokta: number;
  /** Çizim kimliği: her yeni turda artar (istemci tuvali sıfırlar) */
  turId: number;
  kullanilan: number[];
  gecmis: { kelime: string; cizen: string; bilen: number }[];
  /** Bu turda açılan harf konumları */
  acilan?: number[];
  sonuc: ElSonuc | null;
}

/* ---------------- metin ---------------- */
/** Türkçe klavyesi olmayan da bilsin: ç→c, ğ→g, ı→i, ö→o, ş→s, ü→u (karşılaştırmada) */
export const katla = (s: string) => s.toLocaleLowerCase('tr-TR').replace(/[âà]/g, 'a').replace(/[îìı]/g, 'i').replace(/[ûùü]/g, 'u').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ö/g, 'o').replace(/ş/g, 's');
const bitisik = (s: string) => katla(s).replace(/[^a-z0-9]/g, '');
export const ciztahminDogru = (t: string, k: string) => { const a = bitisik(t), b = bitisik(k); return !!a && (a === b || (b.length >= 4 && a.startsWith(b) && a.length - b.length <= 3)); };
/** Tek harf ekleme/çıkarma/değiştirme uzaklığında mı */
export function yakinMi(t: string, k: string): boolean {
  const a = bitisik(t), b = bitisik(k);
  if (!a || a === b || Math.abs(a.length - b.length) > 1 || b.length < 4) return false;
  let i = 0, j = 0, fark = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++fark > 1) return false;
    if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; }
  }
  return fark + (a.length - i) + (b.length - j) <= 1;
}
/** Kelime maskesi: harf → "_", boşluk ve açılan harfler korunur */
export const maske = (k: string, acik: number[] = []) => k.split('').map((c, i) => (c === ' ' ? ' ' : acik.includes(i) ? c : '_')).join('');
const IPUCU_ORAN = [0.5, 0.72];
/** Bu kelimede kaç harf açılır */
const ipucuSayisi = (k: string) => { const l = k.replace(/ /g, '').length; return l >= 8 ? 2 : l >= 3 ? 1 : 0; };
/** Sıradaki harf ipucunun zamanı (yoksa null) */
function ipucuVade(d: CizbilDurum): number | null {
  if (d.asama !== 'ciz' || d.kelime == null) return null;
  const n = (d.acilan || []).length;
  if (n >= ipucuSayisi(CIZ_KELIMELER[d.kelime])) return null;
  return d.turBas + Math.round(d.sure * 1000 * IPUCU_ORAN[n]);
}

/* ---------------- yardımcılar ---------------- */
const kopya = (d: CizbilDurum): CizbilDurum => JSON.parse(JSON.stringify(d));
const cizen = (d: CizbilDurum) => d.oyuncular[(d.baslangic + d.no) % d.oyuncular.length];
const zorMu = (k: number) => k >= CIZ_ZORLUK[2].bas;

function kelimeSec(d: CizbilDurum, rng: Rng): number[] {
  const havuz = (aralik: { bas: number; son: number }) => {
    const l: number[] = [];
    for (let i = aralik.bas; i < aralik.son; i++) if (!d.kullanilan.includes(i)) l.push(i);
    return l.length ? l : Array.from({ length: aralik.son - aralik.bas }, (_, i) => aralik.bas + i);
  };
  const al = (l: number[]) => l.splice(Math.floor(rng() * l.length), 1)[0];
  if (d.zorluk === 'karisik') return CIZ_ZORLUK.map((z) => al(havuz(z)));
  const l = havuz(CIZ_ZORLUK.find((z) => z.id === d.zorluk)!);
  return [al(l), al(l), al(l)].filter((x) => x !== undefined);
}

function turAc(d: CizbilDurum, simdi: number, rng: Rng) {
  d.asama = 'sec'; d.secenekler = kelimeSec(d, rng); d.kelime = null; d.bitis = simdi + SEC_SURE;
  d.bilenler = []; d.tahminler = []; d.cizimler = []; d.nokta = 0; d.turId++;
}

function turBitir(d: CizbilDurum, simdi: number, rng: Rng): Olay[] {
  const olaylar: Olay[] = [];
  if (d.kelime != null) {
    d.gecmis.push({ kelime: CIZ_KELIMELER[d.kelime], cizen: cizen(d), bilen: d.bilenler.length });
    olaylar.push({ t: 'turBitti', o: cizen(d), kelime: CIZ_KELIMELER[d.kelime], bilen: d.bilenler.length });
  }
  d.no++;
  if (d.no >= d.turSayisi) {
    d.asama = 'bitti'; d.kelime = null; d.secenekler = [];
    const enCok = Math.max(...d.oyuncular.map((o) => d.puan[o] || 0));
    const kazananlar = enCok > 0 ? d.oyuncular.filter((o) => (d.puan[o] || 0) === enCok) : [];
    d.sonuc = {
      neden: kazananlar.length ? 'bitti' : 'berabere', kazananlar,
      satirlar: d.oyuncular.map((o) => ({ id: o, puan: d.puan[o] || 0, kalan: 0, kazandi: kazananlar.includes(o), cezalar: [], aciklama: `${d.puan[o] || 0} puan` })),
    };
    olaylar.push({ t: 'elBitti' });
    return olaylar;
  }
  turAc(d, simdi, rng);
  olaylar.push({ t: 'yeniTur', o: cizen(d) });
  return olaylar;
}

/* ---------------- motor ---------------- */
export const cizbilMotor: Motor = {
  tur: 'cizbil',
  min: 2,
  max: 10,

  elBaslat({ oyuncular, elNo, rng, ayar, baslayan }) {
    const ids = oyuncular.map((o) => o.id);
    const d: CizbilDurum = {
      tur: 'cizbil', elNo, oyuncular: ids, botlar: oyuncular.filter((o) => o.bot).map((o) => o.id),
      sure: [60, 80, 100].includes(Number(ayar?.cizSure)) ? Number(ayar!.cizSure) : 80,
      turSayisi: ids.length * ([1, 2, 3].includes(Number(ayar?.cizTur)) ? Number(ayar!.cizTur) : 2),
      zorluk: (['kolay', 'orta', 'zor'] as const).find((z) => z === ayar?.cizZorluk) || 'karisik',
      no: 0, baslangic: Math.max(0, baslayan) % ids.length, asama: 'sec', secenekler: [], kelime: null, bitis: 0, turBas: 0,
      puan: Object.fromEntries(ids.map((o) => [o, 0])), bilenler: [], tahminler: [], cizimler: [], nokta: 0, turId: 0, kullanilan: [], gecmis: [], sonuc: null,
    };
    turAc(d, Date.now(), rng);
    return d;
  },

  uygula(durum, oyuncu, hamle, rng) {
    const d0 = durum as CizbilDurum;
    const h = hamle as CizbilHamle & { z?: number };
    if (!h || typeof h !== 'object') return { hata: 'Geçersiz hamle.' };
    if (d0.asama === 'bitti') return { hata: 'El bitti.' };
    const d = kopya(d0);
    const simdi = typeof h.z === 'number' ? h.z : Date.now();
    const ciz = cizen(d);

    switch (h.t) {
      case 'sureBitti': {
        const v = ipucuVade(d);
        if (simdi < d.bitis - 250 && v != null && simdi >= v - 250) {
          // Harf ipucu: açılmamış harflerden biri (ilk harf en sona bırakılır)
          const k = CIZ_KELIMELER[d.kelime!];
          const aday = k.split('').map((c, i) => (c !== ' ' && !(d.acilan || []).includes(i) ? i : -1)).filter((i) => i > 0);
          if (aday.length) (d.acilan ||= []).push(aday[Math.floor(rng() * aday.length)]);
          else d.acilan = [...(d.acilan || []), -1];
          return { durum: d, olaylar: [{ t: 'harfAcildi' }] };
        }
        if (simdi < d.bitis - 250) return { hata: 'Süre bitmedi.' };
        if (d.asama === 'sec') { // seçmeyen çizere ilk kelime
          d.kelime = d.secenekler[0]; d.kullanilan.push(d.kelime); d.asama = 'ciz'; d.turBas = simdi; d.bitis = simdi + d.sure * 1000; d.acilan = [];
          return { durum: d, olaylar: [{ t: 'cizimBasladi', o: ciz }] };
        }
        return { durum: d, olaylar: turBitir(d, simdi, rng) };
      }
      case 'atla': {
        // Bot çizer: çizim aşamasına düşse de (ör. süre doldu) turu bitirir
        const botCizer = (d.botlar || []).includes(oyuncu) && d.asama === 'ciz';
        if (oyuncu !== ciz || (d.asama !== 'sec' && !botCizer)) return { hata: 'Şu an atlanamaz.' };
        return { durum: d, olaylar: [{ t: 'atlandi', o: oyuncu }, ...turBitir(d, simdi, rng)] };
      }
      case 'sec': {
        if (d.asama !== 'sec' || oyuncu !== ciz) return { hata: 'Kelimeyi çizer seçer.' };
        const k = d.secenekler[Number(h.i)];
        if (k === undefined) return { hata: 'Geçersiz seçim.' };
        d.kelime = k; d.kullanilan.push(k); d.asama = 'ciz'; d.turBas = simdi; d.bitis = simdi + d.sure * 1000; d.acilan = [];
        return { durum: d, olaylar: [{ t: 'cizimBasladi', o: ciz }] };
      }
      case 'tahmin': {
        if (d.asama !== 'ciz' || d.kelime == null) return { hata: 'Şu an tahmin edilemez.' };
        if (oyuncu === ciz) return { hata: 'Çizer tahmin edemez.' };
        if (!d.oyuncular.includes(oyuncu)) return { hata: 'İzleyiciler tahmin edemez.' };
        if (d.bilenler.includes(oyuncu)) return { hata: 'Zaten bildin; diğerlerini bekle.' };
        if (simdi > d.bitis + 500) return { hata: 'Süre doldu.' };
        const metin = String(h.metin || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 40);
        if (!metin) return { hata: 'Tahmin boş.' };
        const kelime = CIZ_KELIMELER[d.kelime];
        if (ciztahminDogru(metin, kelime)) {
          const kat = zorMu(d.kelime) ? 1.5 : 1;
          const kalanOran = Math.max(0, Math.min(1, (d.bitis - simdi) / (d.sure * 1000)));
          const kazanc = Math.round((50 + 50 * kalanOran + (d.bilenler.length === 0 ? 10 : 0)) * kat);
          d.puan[oyuncu] = (d.puan[oyuncu] || 0) + kazanc;
          d.puan[ciz] = (d.puan[ciz] || 0) + Math.round(25 * kat);
          d.bilenler.push(oyuncu);
          const olaylar: Olay[] = [{ t: 'bildi', o: oyuncu, puan: kazanc }];
          // Erken bitiş: çizer dışındaki bütün İNSAN oyuncular bildiyse (botlar tahmin edemez)
          const bekleyen = d.oyuncular.filter((o) => o !== ciz && !(d.botlar || []).includes(o) && !d.bilenler.includes(o));
          if (!bekleyen.length) olaylar.push(...turBitir(d, simdi, rng));
          return { durum: d, olaylar };
        }
        d.tahminler = [...d.tahminler, { o: oyuncu, metin }].slice(-TAHMIN_MAKS);
        const olaylar: Olay[] = [{ t: 'tahmin', o: oyuncu }];
        if (yakinMi(metin, kelime)) olaylar.push({ t: 'yakin', o: oyuncu, kime: oyuncu });
        return { durum: d, olaylar };
      }
      case 'temizle': {
        if (d.asama !== 'ciz' || oyuncu !== ciz) return { hata: 'Tuvali çizer temizler.' };
        d.cizimler = []; d.nokta = 0;
        return { durum: d, olaylar: [{ t: 'temizlendi' }] };
      }
      case 'geri': {
        if (d.asama !== 'ciz' || oyuncu !== ciz) return { hata: 'Geri alma çizerin.' };
        const son = d.cizimler.pop();
        if (son) d.nokta -= son.p.length;
        return { durum: d, olaylar: [{ t: 'geriAldi' }] };
      }
      default:
        return { hata: 'Bilinmeyen hamle.' };
    }
  },

  /** Çizim parçası: { n: çizgi no, r: renk, k: kalınlık, p: [x,y,…] (0–1000) }. Yeni çizgi (n = uzunluk) ya da sonuncuya ekleme. */
  akis(durum, oyuncu, v) {
    const d = durum as CizbilDurum;
    if (d.asama !== 'ciz' || oyuncu !== cizen(d)) return { hata: 'çizer değil' };
    const x = v as { n?: unknown; r?: unknown; k?: unknown; p?: unknown; id?: unknown };
    if (!x || typeof x !== 'object' || !Array.isArray(x.p) || x.id !== d.turId) return { hata: 'biçim' };
    const n = Number(x.n), r = Number(x.r), k = Number(x.k);
    if (!Number.isInteger(n) || !Number.isInteger(r) || r < 0 || r >= CIZ_RENKLER.length || !CIZ_KALINLIK.includes(k as never)) return { hata: 'biçim' };
    if (x.p.length === 0 || x.p.length % 2 || x.p.length > PARCA_MAKS) return { hata: 'biçim' };
    const p = (x.p as unknown[]).map((s) => Math.max(0, Math.min(1000, Math.round(Number(s) || 0))));
    if (d.nokta + p.length > NOKTA_MAKS) return { hata: 'tuval dolu' };
    // Akış sık gelir: tam kopya yerine yalnız çizim dizisi yenilenir (durum başka yerde paylaşılmaz)
    const cizimler = d.cizimler.slice();
    if (n === cizimler.length) cizimler.push({ r, k, p });
    else if (n === cizimler.length - 1 && cizimler[n].r === r && cizimler[n].k === k) cizimler[n] = { r, k, p: cizimler[n].p.concat(p) };
    else return { hata: 'sıra' };
    return { durum: { ...d, cizimler, nokta: d.nokta + p.length }, ilet: { id: d.turId, n, r, k, p } };
  },
  akisTam(durum) { const d = durum as CizbilDurum; return { id: d.turId, cizimler: d.cizimler }; },

  gorunum(durum, bakan): CizbilGorunum {
    const d = durum as CizbilDurum;
    const ciz = cizen(d);
    const rol: CizbilGorunum['rol'] = !bakan || !d.oyuncular.includes(bakan) ? 'izleyici' : bakan === ciz ? 'cizer' : d.bilenler.includes(bakan) ? 'bildi' : 'tahminci';
    const kelime = d.kelime != null ? CIZ_KELIMELER[d.kelime] : null;
    const gorur = rol === 'cizer' || rol === 'bildi';
    return {
      tur: 'cizbil', asama: d.asama, rol,
      sira: d.asama === 'bitti' ? null : ciz, cizer: ciz, oyuncular: d.oyuncular,
      secenekler: rol === 'cizer' && d.asama === 'sec' ? d.secenekler.map((i) => CIZ_KELIMELER[i]) : [],
      kelime: gorur ? kelime : null, maske: kelime ? maske(kelime, d.acilan) : null,
      bitis: d.bitis, sure: d.asama === 'sec' ? SEC_SURE / 1000 : d.sure, puan: d.puan, bilenler: d.bilenler, tahminler: d.tahminler,
      turId: d.turId, cizimSayisi: d.cizimler.length, cizimNo: d.no + 1, cizimToplam: d.turSayisi,
      gecmis: d.gecmis.slice(-6),
    };
  },

  botHamle(durum, bot) {
    const d = durum as CizbilDurum;
    return (d.asama === 'sec' || d.asama === 'ciz') && cizen(d) === bot ? { t: 'atla' } : null;
  },
  sonuc(durum) { return (durum as CizbilDurum).sonuc; },
  sureSonu(durum) { const d = durum as CizbilDurum; if (d.asama === 'bitti') return null; const v = ipucuVade(d); return v != null ? Math.min(v, d.bitis) : d.bitis; },
  saatKaydir(durum, ms) { const d = kopya(durum as CizbilDurum); d.bitis += ms; d.turBas += ms; return d; },
};
