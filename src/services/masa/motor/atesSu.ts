/**
 * Ateş ve Su — iki kişilik, gerçek zamanlı ortak platform oyunu (özgün karakterler: Kor ve Damla).
 *
 * Eşitleme (neden böyle): masa altyapısı sıra tabanlı hamleleri sunucuda yürütür; 60 adım/sn fiziği sunucuda koşturmak
 * Edge Function'da (sunucusuz, kalıcı döngü yok) mümkün değil. Bu yüzden:
 *   - Seyrek ve kesin olaylar HAMLE'dir, sunucu otoritelidir: bölüm geçişi (`gec`), ölüm (`oldu` → bölüm yeniden), baştan, bölüm seçimi.
 *     Kayıt, yeniden bağlanma ve maç geçmişi bunlarla çalışır.
 *   - Sürekli durum AKIŞ'tır (`akis`, ~20/sn, kayda girmez): her oyuncu kendi karakterinin konumunu, girdisini ve topladığı elmasları
 *     yollar (kendi karakterinde otorite, gecikmesiz kontrol); "ev" oyuncusu (ilk insan) ayrıca kutu, platform ve kol durumunu yollar.
 *     Öbür istemci uzaktaki karakteri son girdisiyle ileri yürütür, paket gelince düzeltir.
 *   - Ortak bot: ikinci koltukta bot varsa iki karakteri aynı cihazdan iki kişi yönetir (WASD + oklar ya da iki dokunmatik küme).
 * Fizik: atesSuFizik.ts (kendi sabit adımlı AABB fiziğimiz), bölümler: atesSuBolumler.ts.
 */
import type { AtesSuGorunum, ElSonuc, Motor, Olay } from '../tipler';
import { BOLUMLER } from './atesSuBolumler';

export interface AtesSuDurum {
  tur: 'atessu';
  elNo: number;
  oyuncular: [string, string];
  botlar: string[];
  bolum: number;
  acik: number;
  deneme: number;
  olum: number;
  sonOlum: AtesSuGorunum['sonOlum'];
  sonuclar: ({ elmas: number; sure: number } | null)[];
  sonuc: ElSonuc | null;
}

const sayi = (v: unknown, a: number, b: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, Math.round(v * 1000) / 1000)) : 0);
const tamsayi = (v: unknown) => (Number.isInteger(v) ? (v as number) : -1);

function sonuclandir(d: AtesSuDurum): ElSonuc {
  const elmas = d.sonuclar.reduce((t, s) => t + (s?.elmas || 0), 0);
  return {
    neden: 'bitti', kazananlar: [...d.oyuncular],
    satirlar: d.oyuncular.map((id) => ({ id, puan: elmas, kalan: 0, kazandi: true, cezalar: [], dokum: `${BOLUMLER.length} bölüm · ${elmas} elmas · ${d.olum} deneme` })),
  };
}

export const atesSuMotor: Motor = {
  tur: 'atessu', min: 2, max: 2,

  elBaslat({ oyuncular, elNo }) {
    const d: AtesSuDurum = {
      tur: 'atessu', elNo, oyuncular: [oyuncular[0].id, oyuncular[1].id], botlar: oyuncular.filter((o) => o.bot).map((o) => o.id),
      bolum: 0, acik: 0, deneme: 0, olum: 0, sonOlum: null, sonuclar: BOLUMLER.map(() => null), sonuc: null,
    };
    return d;
  },

  uygula(durum, oyuncu, hamle) {
    const d = durum as AtesSuDurum, h = hamle as { t?: string; bolum?: unknown; deneme?: unknown; elmas?: unknown; sure?: unknown; kim?: unknown; neden?: unknown };
    if (!d.oyuncular.includes(oyuncu)) return { hata: 'Bu masada oyuncu değilsin.' };
    if (d.sonuc) return { hata: 'Oyun bitti.' };
    const olaylar: Olay[] = [];
    switch (h?.t) {
      case 'gec': {
        if (tamsayi(h.bolum) !== d.bolum) return { durum: d, olaylar }; // eski/yinelenen bildirim: yok say
        const sonuclar = d.sonuclar.slice();
        // istemci bildirimi: elmas bölümdeki gerçek elmas sayısıyla, süre makul bir alt sınırla sınırlanır
        const elmasSay = BOLUMLER[d.bolum].harita.reduce((n, satir) => n + (satir.match(/[rb]/g)?.length ?? 0), 0);
        const yeni = { elmas: Math.max(0, Math.min(elmasSay, tamsayi(h.elmas))), sure: sayi(h.sure, 3, 36000) };
        const eski = sonuclar[d.bolum];
        sonuclar[d.bolum] = !eski || yeni.elmas > eski.elmas || (yeni.elmas === eski.elmas && yeni.sure < eski.sure) ? yeni : eski;
        const sonraki = d.bolum + 1;
        const y: AtesSuDurum = { ...d, sonuclar, bolum: Math.min(sonraki, BOLUMLER.length - 1), acik: Math.max(d.acik, Math.min(sonraki, BOLUMLER.length - 1)), deneme: d.deneme + 1, sonOlum: null };
        olaylar.push({ t: 'bolum', bolum: d.bolum } as unknown as Olay);
        if (sonraki >= BOLUMLER.length && sonuclar.every(Boolean)) { y.sonuc = sonuclandir(y); olaylar.push({ t: 'elBitti' }); }
        return { durum: y, olaylar };
      }
      case 'oldu': {
        if (tamsayi(h.bolum) !== d.bolum || tamsayi(h.deneme) !== d.deneme) return { durum: d, olaylar };
        const kim = h.kim === 'su' ? 'su' : 'ates', neden = h.neden === 'lav' || h.neden === 'su' || h.neden === 'diken' ? h.neden : 'zehir';
        olaylar.push({ t: 'oldu', o: oyuncu } as unknown as Olay);
        return { durum: { ...d, deneme: d.deneme + 1, olum: d.olum + 1, sonOlum: { kim, neden } }, olaylar };
      }
      case 'bastan':
        return { durum: { ...d, deneme: d.deneme + 1, sonOlum: null }, olaylar };
      case 'sec': {
        const b = tamsayi(h.bolum);
        if (b < 0 || b > d.acik) return { hata: 'Bu bölüm henüz açılmadı.' };
        return { durum: { ...d, bolum: b, deneme: d.deneme + 1, sonOlum: null }, olaylar };
      }
    }
    return { hata: 'Geçersiz hamle.' };
  },

  gorunum(durum, bakan) {
    const d = durum as AtesSuDurum;
    const ev = d.oyuncular.find((o) => !d.botlar.includes(o)) || d.oyuncular[0];
    const g: AtesSuGorunum = {
      tur: 'atessu', elNo: d.elNo, oyuncular: d.oyuncular,
      kim: bakan === d.oyuncular[0] ? 'ates' : bakan === d.oyuncular[1] ? 'su' : null,
      sira: '', yerel: d.botlar.length > 0, ev, bolum: d.bolum, acik: d.acik, deneme: d.deneme, olum: d.olum, sonOlum: d.sonOlum,
      sonuclar: d.sonuclar, bitti: !!d.sonuc,
    };
    return g;
  },

  /** Bot oynamaz: bot koltuğu "aynı cihazdan ikinci oyuncu" anlamına gelir */
  botHamle() { return null; },

  sonuc(durum) { return (durum as AtesSuDurum).sonuc; },

  /** Akış paketi süzülür (bilinen alanlar, sınırlı sayılar); durum değişmez, paket öbür oyuncuya iletilir */
  akis(durum, oyuncu, v) {
    const d = durum as AtesSuDurum;
    if (!d.oyuncular.includes(oyuncu) || d.sonuc) return { hata: 'yok' };
    const p = (v || {}) as Record<string, unknown>;
    const dizi = (x: unknown, n: number) => (Array.isArray(x) ? x.slice(0, n).map((y) => sayi(y, -50, 50)) : undefined);
    const ilet: Record<string, unknown> = {
      n: tamsayi(p.n), b: tamsayi(p.b), k: dizi(p.k, 4), g: tamsayi(p.g) & 7, e: tamsayi(p.e) & 0xffff, kp: p.kp ? 1 : 0,
    };
    if (p.w && typeof p.w === 'object') {
      const w = p.w as Record<string, unknown>;
      const ciftler = (x: unknown) => (Array.isArray(x) ? x.slice(0, 8).map((y) => dizi(y, 3) || []) : []);
      const bitler = (x: unknown) => (Array.isArray(x) ? x.slice(0, 8).map((y) => (y ? 1 : 0)) : []);
      ilet.w = { k: ciftler(w.k), p: ciftler(w.p), l: bitler(w.l), a: bitler(w.a), z: dizi(w.z, 8) || [], t: tamsayi(w.t) };
    }
    return { durum: d, ilet };
  },
};
