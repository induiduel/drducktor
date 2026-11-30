/**
 * Harita Hâkimi — bilgiyle toprak kapma ve fetih (2–4 oyuncu, botlarla da). Özgün kurallar:
 *  1) Başkent: her oyuncu bir köşedeki kaleyle başlar (3 can, 1000 puan).
 *  2) Yayılma: herkese aynı SAYISAL soru (eşzamanlı, gizli). En yakın 2, sonrakiler 1 bölge seçer (sonuncu 3+ kişide 0).
 *     Seçilen bölge mümkünse kendi toprağına komşu olmalı. Harita dolunca savaş başlar.
 *  3) Savaş: sırası gelen komşu bir düşman bölgesini seçer → saldıran ve savunan aynı ÇOKTAN SEÇMELİ soruyu cevaplar.
 *     Yalnız saldıran doğruysa bölge el değiştirir; ikisi de doğruysa SAYISAL eşitlik sorusu (yakın olan kazanır, eşitlikte savunan).
 *     Kaleye kazanılan saldırı 1 can götürür; can bitince sahibi elenir, bütün toprakları saldırana geçer.
 *     Bölge değeri: yayılmada 200; fethedilince ya da başarıyla savunulunca +100 (en çok 500).
 *  4) Savaş turları bitince (ya da tek oyuncu kalınca) en yüksek toprak değeri kazanır.
 * Sorular: motor/sorular.ts, ortak seçim/bot: motor/soruOrtak.ts.
 */
import type { ElSonuc, HaritaGorunum, HaritaHamle, Motor, Olay, Rng } from '../tipler';
import { COKTAN, KATEGORI_AD, SAYISAL } from './sorular';
import { botCoktan, botSayi, kullanimNo, soruSec, yakinlikSirasi, type BotGuc } from './soruOrtak';

export const SUTUN = 6, SATIR = 4;
const HUCRE = SUTUN * SATIR;
const BASLANGIC = [0, HUCRE - 1, SUTUN - 1, HUCRE - SUTUN]; // köşeler: sol üst, sağ alt, sağ üst, sol alt
const SURE = { soru: 15_000, sec: 12_000, hedef: 15_000, duello: 15_000, sonuc: 3_500 };
const KALE = 1000, BOLGE = 200, ARTIS = 100, TAVAN = 500;

export interface Hucre { sahip: string | null; deger: number; kale: boolean }
type Asama = 'yayilma' | 'sec' | 'hedef' | 'duello' | 'esitlik' | 'sonuc' | 'bitti';
export interface HaritaDurum {
  tur: 'harita';
  elNo: number;
  oyuncular: string[];
  botGuc: BotGuc;
  hucreler: Hucre[];
  can: Record<string, number>;
  elenen: string[];
  asama: Asama;
  bitis: number;
  /** Soru evresi: kimler cevaplar, tip/no, gizli cevaplar */
  soru: { tip: 'c' | 'n'; i: number; kimler: string[]; bas: number; cevaplar: Record<string, { i?: number; n?: number; z: number }> } | null;
  kuyruk: string[];
  savasTur: number;
  savasToplam: number;
  saldiranNo: number;
  hedef: { saldiran: string; savunan: string; hucre: number } | null;
  /** Son çözümlenen olayın özeti (sonuç evresinde gösterilir) */
  son: { metin: string; kazanan?: string; hucre?: number; dogru?: number | null; cevaplar?: Record<string, { i?: number; n?: number }> } | null;
  kullanilan: number[];
  sonuc: ElSonuc | null;
}

/* ---------------- geometri (sivri tepeli, tek satırlar sağa kayık) ---------------- */
export function komsular(i: number): number[] {
  const x = i % SUTUN, y = Math.floor(i / SUTUN);
  const d = y % 2 === 0 ? [[-1, 0], [1, 0], [-1, -1], [0, -1], [-1, 1], [0, 1]] : [[-1, 0], [1, 0], [0, -1], [1, -1], [0, 1], [1, 1]];
  return d.map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => a >= 0 && a < SUTUN && b >= 0 && b < SATIR).map(([a, b]) => b * SUTUN + a);
}

/* ---------------- yardımcılar ---------------- */
const kopya = (d: HaritaDurum): HaritaDurum => JSON.parse(JSON.stringify(d));
const aktifler = (d: HaritaDurum) => d.oyuncular.filter((o) => !d.elenen.includes(o));
const bos = (d: HaritaDurum) => d.hucreler.map((h, i) => (h.sahip ? -1 : i)).filter((i) => i >= 0);
/** Seçilebilir boş bölgeler: komşu varsa yalnız komşular */
export function secilebilir(d: HaritaDurum, o: string): number[] {
  const b = bos(d);
  const komsu = b.filter((i) => komsular(i).some((k) => d.hucreler[k].sahip === o));
  return komsu.length ? komsu : b;
}
/** Saldırılabilir: kendi toprağına komşu düşman bölgeleri */
export function hedefler(d: HaritaDurum, o: string): number[] {
  return d.hucreler.map((h, i) => (h.sahip && h.sahip !== o && komsular(i).some((k) => d.hucreler[k].sahip === o) ? i : -1)).filter((i) => i >= 0);
}
export const toprakPuani = (d: HaritaDurum, o: string) => d.hucreler.reduce((t, h) => t + (h.sahip === o ? h.deger : 0), 0);
const saldiran = (d: HaritaDurum) => { const a = aktifler(d); return a[d.saldiranNo % a.length]; };

/** Zorluk ilerler: yayılmada kolay–orta, savaşın ilk yarısında orta, son yarısında orta–zor */
function zorluk(d: HaritaDurum): number[] {
  if (d.asama === 'yayilma' || d.savasTur === 0 && !d.hedef) return [1, 2];
  return d.savasTur < d.savasToplam / 2 ? [2] : [2, 3];
}
function soruAc(d: HaritaDurum, tip: 'c' | 'n', kimler: string[], simdi: number, rng: Rng) {
  const i = soruSec(tip, rng, d.kullanilan, undefined, zorluk(d));
  d.kullanilan.push(kullanimNo(tip, i));
  d.soru = { tip, i, kimler, bas: simdi, cevaplar: {} };
}

function yayilmaAc(d: HaritaDurum, simdi: number, rng: Rng) {
  d.asama = 'yayilma'; soruAc(d, 'n', aktifler(d), simdi, rng); d.bitis = simdi + SURE.soru;
}

function savasAc(d: HaritaDurum, simdi: number, rng: Rng): Olay[] {
  // Sıradaki saldırgan; komşu düşmanı yoksa atlanır. Tur sayısı dolunca bitiş.
  for (let deneme = 0; deneme < d.oyuncular.length + 1; deneme++) {
    if (d.savasTur >= d.savasToplam || aktifler(d).length < 2) return bitir(d);
    const s = saldiran(d);
    if (hedefler(d, s).length) { d.asama = 'hedef'; d.hedef = null; d.soru = null; d.bitis = simdi + SURE.hedef; return [{ t: 'siraSaldiri', o: s }]; }
    d.saldiranNo++; d.savasTur++;
  }
  return bitir(d);
}

function bitir(d: HaritaDurum): Olay[] {
  d.asama = 'bitti'; d.soru = null; d.hedef = null;
  const p = Object.fromEntries(d.oyuncular.map((o) => [o, toprakPuani(d, o)]));
  const enCok = Math.max(...Object.values(p));
  const kazananlar = enCok > 0 ? d.oyuncular.filter((o) => p[o] === enCok) : [];
  d.sonuc = {
    neden: kazananlar.length === 1 ? 'bitti' : 'berabere', kazananlar: kazananlar.length === 1 ? kazananlar : [],
    satirlar: d.oyuncular.map((o) => ({ id: o, puan: p[o], kalan: d.hucreler.filter((h) => h.sahip === o).length, kazandi: kazananlar.length === 1 && kazananlar[0] === o, cezalar: [], aciklama: `${d.hucreler.filter((h) => h.sahip === o).length} bölge · ${p[o]} puan${d.elenen.includes(o) ? ' · elendi' : ''}` })),
  };
  return [{ t: 'elBitti' }];
}

/** Yayılma sorusu çözümü → seçim kuyruğu */
function yayilmaCoz(d: HaritaDurum, simdi: number, rng: Rng): Olay[] {
  const s = SAYISAL[d.soru!.i];
  const cevaplar = Object.entries(d.soru!.cevaplar).filter(([, c]) => typeof c.n === 'number').map(([o, c]) => ({ o, n: c.n!, z: c.z }));
  const sira = yakinlikSirasi(s.n, cevaplar).map((x) => x.o);
  for (const o of aktifler(d)) if (!sira.includes(o)) sira.push(o); // cevap vermeyen sona
  const n = sira.length;
  d.kuyruk = sira.flatMap((o, k) => (k === 0 ? [o, o] : k === n - 1 && n >= 3 ? [] : [o]));
  d.son = { metin: `Doğru cevap ${s.n.toLocaleString('tr-TR')} ${s.b}`.trim(), kazanan: sira[0], dogru: s.n, cevaplar: Object.fromEntries(Object.entries(d.soru!.cevaplar).map(([o, c]) => [o, { n: c.n }])) };
  d.soru = null;
  return [{ t: 'yayilmaSonuc', o: sira[0] }, ...secSonraki(d, simdi, rng)];
}

function secSonraki(d: HaritaDurum, simdi: number, rng: Rng): Olay[] {
  while (d.kuyruk.length && !bos(d).length) d.kuyruk = [];
  if (!bos(d).length) return savasAc(d, simdi, rng);
  if (!d.kuyruk.length) { yayilmaAc(d, simdi, rng); return [{ t: 'yeniSoru' }]; }
  d.asama = 'sec'; d.bitis = simdi + SURE.sec;
  return [{ t: 'secSira', o: d.kuyruk[0] }];
}

function bolgeAl(d: HaritaDurum, o: string, i: number, simdi: number, rng: Rng): Olay[] {
  d.hucreler[i] = { sahip: o, deger: BOLGE, kale: false };
  d.kuyruk.shift();
  return [{ t: 'bolgeAldi', o, hucre: i }, ...secSonraki(d, simdi, rng)];
}

/** Düello sonucu: kazanan saldıran mı */
function duelloBitir(d: HaritaDurum, saldiranKazandi: boolean, simdi: number, rng: Rng, metin: string): Olay[] {
  const { saldiran: s, savunan: v, hucre } = d.hedef!;
  const h = d.hucreler[hucre];
  const olaylar: Olay[] = [];
  if (saldiranKazandi) {
    if (h.kale) {
      d.can[v] = (d.can[v] || 1) - 1;
      olaylar.push({ t: 'kaleVuruldu', o: s, hedef: v, can: d.can[v] });
      if (d.can[v] <= 0) {
        for (const x of d.hucreler) if (x.sahip === v) { x.sahip = s; if (x.kale) { x.kale = false; x.deger = TAVAN; } }
        d.elenen.push(v);
        olaylar.push({ t: 'elendi', o: v, kim: s });
      }
    } else {
      d.hucreler[hucre] = { sahip: s, deger: Math.min(TAVAN, h.deger + ARTIS), kale: false };
      olaylar.push({ t: 'fethetti', o: s, hucre });
    }
  } else if (!h.kale) {
    h.deger = Math.min(TAVAN, h.deger + ARTIS);
    olaylar.push({ t: 'savundu', o: v, hucre });
  } else olaylar.push({ t: 'savundu', o: v, hucre });
  d.son = { ...(d.son || { metin: '' }), metin, kazanan: saldiranKazandi ? s : v, hucre };
  d.asama = 'sonuc'; d.soru = null; d.bitis = simdi + SURE.sonuc;
  d.saldiranNo = aktifler(d).indexOf(s) + 1; d.savasTur++;
  return olaylar;
}

function duelloCoz(d: HaritaDurum, simdi: number, rng: Rng): Olay[] {
  const q = d.soru!;
  const { saldiran: s, savunan: v } = d.hedef!;
  if (q.tip === 'c') {
    const dogru = COKTAN[q.i].d;
    const sd = q.cevaplar[s]?.i === dogru, vd = q.cevaplar[v]?.i === dogru;
    d.son = { metin: '', dogru, cevaplar: Object.fromEntries(Object.entries(q.cevaplar).map(([o, c]) => [o, { i: c.i }])) };
    if (sd && vd) { // eşitlik: sayısal soru
      d.asama = 'esitlik'; soruAc(d, 'n', [s, v], simdi, rng); d.bitis = simdi + SURE.duello;
      return [{ t: 'esitlik' }];
    }
    return duelloBitir(d, sd && !vd, simdi, rng, sd ? 'Saldıran bildi, savunan bilemedi.' : vd ? 'Savunan bildi: saldırı püskürtüldü.' : 'İkisi de bilemedi: savunan yerinde kalır.');
  }
  const n = SAYISAL[q.i];
  const sira = yakinlikSirasi(n.n, Object.entries(q.cevaplar).filter(([, c]) => typeof c.n === 'number').map(([o, c]) => ({ o, n: c.n!, z: c.z })));
  const fs = q.cevaplar[s]?.n, fv = q.cevaplar[v]?.n;
  const saldiranKazandi = fs !== undefined && (fv === undefined || Math.abs(fs - n.n) < Math.abs(fv - n.n));
  d.son = { metin: '', dogru: n.n, cevaplar: Object.fromEntries(Object.entries(q.cevaplar).map(([o, c]) => [o, { n: c.n }])) };
  void sira;
  return duelloBitir(d, saldiranKazandi, simdi, rng, `Eşitlik sorusu: doğru ${n.n.toLocaleString('tr-TR')} ${n.b}`.trim());
}

/* ---------------- motor ---------------- */
export const haritaMotor: Motor = {
  tur: 'harita',
  min: 2,
  max: 4,

  elBaslat({ oyuncular, elNo, rng, ayar }) {
    const ids = oyuncular.map((o) => o.id);
    const hucreler: Hucre[] = Array.from({ length: HUCRE }, () => ({ sahip: null, deger: 0, kale: false }));
    ids.forEach((o, k) => { hucreler[BASLANGIC[k]] = { sahip: o, deger: KALE, kale: true }; });
    const d: HaritaDurum = {
      tur: 'harita', elNo, oyuncular: ids,
      botGuc: (['kolay', 'orta', 'zor'] as const).find((z) => z === ayar?.botZorluk) || 'orta',
      hucreler, can: Object.fromEntries(ids.map((o) => [o, 3])), elenen: [], asama: 'yayilma', bitis: 0, soru: null, kuyruk: [],
      savasTur: 0, savasToplam: ids.length * ([2, 3, 4].includes(Number(ayar?.haritaTur)) ? Number(ayar!.haritaTur) : 3), saldiranNo: (elNo - 1) % ids.length,
      hedef: null, son: null, kullanilan: [], sonuc: null,
    };
    yayilmaAc(d, Date.now(), rng);
    return d;
  },

  uygula(durum, oyuncu, hamle, rng) {
    const d0 = durum as HaritaDurum;
    const h = hamle as HaritaHamle & { z?: number };
    if (!h || typeof h !== 'object') return { hata: 'Geçersiz hamle.' };
    if (d0.asama === 'bitti') return { hata: 'El bitti.' };
    const d = kopya(d0);
    const simdi = typeof h.z === 'number' ? h.z : Date.now();

    if (h.t === 'sureBitti') {
      if (simdi < d.bitis - 250) return { hata: 'Süre bitmedi.' };
      switch (d.asama) {
        case 'yayilma': return { durum: d, olaylar: yayilmaCoz(d, simdi, rng) };
        case 'sec': { const l = secilebilir(d, d.kuyruk[0]); return { durum: d, olaylar: bolgeAl(d, d.kuyruk[0], l[Math.floor(rng() * l.length)], simdi, rng) }; }
        case 'hedef': { // süre doldu: rastgele hedef
          const s = saldiran(d), l = hedefler(d, s), i = l[Math.floor(rng() * l.length)];
          d.hedef = { saldiran: s, savunan: d.hucreler[i].sahip!, hucre: i };
          d.asama = 'duello'; soruAc(d, 'c', [s, d.hedef.savunan], simdi, rng); d.bitis = simdi + SURE.duello;
          return { durum: d, olaylar: [{ t: 'saldiri', o: s, hucre: i }] };
        }
        case 'duello': case 'esitlik': return { durum: d, olaylar: duelloCoz(d, simdi, rng) };
        case 'sonuc': return { durum: d, olaylar: savasAc(d, simdi, rng) };
        default: return { hata: 'Süre bitmedi.' };
      }
    }

    switch (h.t) {
      case 'cevap': {
        const q = d.soru;
        if (!q || !['yayilma', 'duello', 'esitlik'].includes(d.asama)) return { hata: 'Şu an soru yok.' };
        if (!q.kimler.includes(oyuncu)) return { hata: 'Bu soruyu sen cevaplamıyorsun.' };
        if (q.cevaplar[oyuncu]) return { hata: 'Cevabını verdin.' };
        if (q.tip === 'c') { const i = Number(h.i); if (![0, 1, 2, 3].includes(i)) return { hata: 'Bir şık seç.' }; q.cevaplar[oyuncu] = { i, z: simdi }; }
        else { const n = Number(h.n); if (!Number.isFinite(n) || Math.abs(n) > 1e9) return { hata: 'Bir sayı yaz.' }; q.cevaplar[oyuncu] = { n, z: simdi }; }
        const olaylar: Olay[] = [{ t: 'cevapladi', o: oyuncu }];
        if (q.kimler.every((o) => q.cevaplar[o])) olaylar.push(...(d.asama === 'yayilma' ? yayilmaCoz(d, simdi, rng) : duelloCoz(d, simdi, rng)));
        return { durum: d, olaylar };
      }
      case 'sec': {
        if (d.asama !== 'sec' || d.kuyruk[0] !== oyuncu) return { hata: 'Sıra sende değil.' };
        const i = Number(h.hucre);
        if (!secilebilir(d, oyuncu).includes(i)) return { hata: 'Bu bölgeyi alamazsın: toprağına komşu boş bir bölge seç.' };
        return { durum: d, olaylar: bolgeAl(d, oyuncu, i, simdi, rng) };
      }
      case 'saldir': {
        if (d.asama !== 'hedef' || saldiran(d) !== oyuncu) return { hata: 'Saldırı sırası sende değil.' };
        const i = Number(h.hucre);
        if (!hedefler(d, oyuncu).includes(i)) return { hata: 'Yalnız toprağına komşu düşman bölgesine saldırabilirsin.' };
        d.hedef = { saldiran: oyuncu, savunan: d.hucreler[i].sahip!, hucre: i };
        d.asama = 'duello'; soruAc(d, 'c', [oyuncu, d.hedef.savunan], simdi, rng); d.bitis = simdi + SURE.duello;
        return { durum: d, olaylar: [{ t: 'saldiri', o: oyuncu, hucre: i }] };
      }
      default:
        return { hata: 'Bilinmeyen hamle.' };
    }
  },

  gorunum(durum, bakan): HaritaGorunum {
    const d = durum as HaritaDurum;
    const q = d.soru;
    const c = q?.tip === 'c' ? COKTAN[q.i] : null;
    const n = q?.tip === 'n' ? SAYISAL[q.i] : null;
    const sira = d.asama === 'sec' ? d.kuyruk[0] : d.asama === 'hedef' ? saldiran(d) : d.asama === 'bitti' ? null : d.oyuncular[0];
    return {
      tur: 'harita', asama: d.asama, sira, sutun: SUTUN, satir: SATIR,
      hucreler: d.hucreler, can: d.can, elenen: d.elenen, oyuncular: d.oyuncular,
      puan: Object.fromEntries(d.oyuncular.map((o) => [o, toprakPuani(d, o)])),
      bitis: d.bitis, sure: d.asama === 'sonuc' ? SURE.sonuc / 1000 : d.asama === 'sec' ? SURE.sec / 1000 : 15,
      soru: q ? {
        tip: q.tip, metin: (c || n)!.s, kategori: KATEGORI_AD[(c || n)!.k], siklar: c ? c.c : null, birim: n ? n.b : null,
        kimler: q.kimler, cevapladi: Object.keys(q.cevaplar),
        benim: bakan && q.cevaplar[bakan] ? { i: q.cevaplar[bakan].i, n: q.cevaplar[bakan].n } : null,
      } : null,
      kuyruk: d.kuyruk.slice(0, 6),
      secilebilir: bakan && d.asama === 'sec' && d.kuyruk[0] === bakan ? secilebilir(d, bakan) : [],
      hedefler: bakan && d.asama === 'hedef' && saldiran(d) === bakan ? hedefler(d, bakan) : [],
      hedef: d.hedef, son: d.son,
      savasTur: Math.min(d.savasTur + 1, d.savasToplam), savasToplam: d.savasToplam, savasta: ['hedef', 'duello', 'esitlik', 'sonuc'].includes(d.asama) || (d.asama === 'bitti' && d.savasTur > 0),
    };
  },

  botHamle(durum, bot, rng) {
    const d = durum as HaritaDurum;
    if (d.soru && d.soru.kimler.includes(bot) && !d.soru.cevaplar[bot]) {
      if (Date.now() < d.soru.bas + dusunme(d, bot)) return null;
      const q = d.soru;
      if (q.tip === 'c') { const s = COKTAN[q.i]; return { t: 'cevap', i: botCoktan(s.d, s.z, d.botGuc, rng) }; }
      return { t: 'cevap', n: botSayi(SAYISAL[q.i].n, d.botGuc, rng) };
    }
    if (d.asama === 'sec' && d.kuyruk[0] === bot) {
      const l = secilebilir(d, bot);
      // Kalesine yakın ve çok komşusu olan bölgeyi tercih eder
      const puan = (i: number) => komsular(i).filter((k) => d.hucreler[k].sahip === bot).length * 2 + komsular(i).filter((k) => !d.hucreler[k].sahip).length;
      return { t: 'sec', hucre: l.reduce((en, i) => (puan(i) > puan(en) ? i : en), l[0]) };
    }
    if (d.asama === 'hedef' && saldiran(d) === bot) {
      const l = hedefler(d, bot);
      // En değersiz (savunması zayıf) düşman bölgesi; kale yalnız başka seçenek yoksa
      const sirali = [...l].sort((a, b) => Number(d.hucreler[a].kale) - Number(d.hucreler[b].kale) || d.hucreler[a].deger - d.hucreler[b].deger);
      return { t: 'saldir', hucre: sirali[0] };
    }
    return null;
  },
  botZamani(durum) {
    const d = durum as HaritaDurum;
    if (!d.soru) return null;
    const l = d.soru.kimler.filter((o) => !d.soru!.cevaplar[o]).map((o) => d.soru!.bas + dusunme(d, o)).filter((z) => z > Date.now());
    return l.length ? Math.min(...l) : null;
  },
  sonuc(durum) { return (durum as HaritaDurum).sonuc; },
  sureSonu(durum) { const d = durum as HaritaDurum; return d.asama === 'bitti' ? null : d.bitis; },
  saatKaydir(durum, ms) { const d = kopya(durum as HaritaDurum); d.bitis += ms; if (d.soru) d.soru.bas += ms; return d; },
};

function dusunme(d: HaritaDurum, o: string): number {
  let h = (d.kullanilan.length + 1) * 2654435761;
  for (const ch of o) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return 2500 + ((h >>> 0) % 7000);
}
