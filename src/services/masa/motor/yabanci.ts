/**
 * Casus — saf kural motoru (2–10 oyuncu, yalnız gerçek oyuncular).
 * Herkes gizli kelimeyi görür, YABANCI görmez. Herkes 12 adaylık listeyi görür (gizli kelime içinde).
 *  1) İpucu turları: sırayla herkes kelimeyle ilgili tek satır ipucu yazar (kelimenin kendisi yazılamaz).
 *     Casus, kelimeyi bilmediği için ipuçlarından tahmin edip uyum sağlamaya çalışır.
 *  2) Oylama: herkes casus sandığı kişiyi oylar (kendine oy yok). En çok oyu alan tekse yakalanır; eşitlikte kimse.
 *  3) Yakalanan casus adaylardan kelimeyi tahmin eder: bilirse yine kazanır.
 *  ERKEN TAHMİN (casusun kozu): ipucu ya da oylama sürerken casus kelimeyi ilan edebilir. Doğruysa hemen kazanır (+4),
 *  yanlışsa halk kazanır. Ne kadar erken, o kadar riskli.
 *  Puan: halk kazanırsa casus olmayan herkese 1, casusu oylayanlara +1 · casus kazanırsa 3.
 *  Küçük masa (2–3 kişi): %50 ihtimalle casus YOKTUR; oylamada “Casus yok” da seçilebilir ve karar yalnız
 *  halkın oylarıyla verilir (casus da oy verir ki kimliği belli olmasın, ama oyu sayılmaz).
 */
import type { ElSonuc, Motor, Olay, YabanciGorunum, YabanciHamle } from '../tipler';
import { YABANCI_PAKETLER } from './yabanciKelime';
import { normal } from './tabu';

const SURE = { ipucu: 45_000, oy: 60_000, tahmin: 30_000 };

export interface YabanciDurum {
  tur: 'yabanci';
  elNo: number;
  oyuncular: string[];
  /** Küçük masada null olabilir (casus yok) */
  yabanci: string | null;
  kucuk?: boolean;
  paket: string;
  adaylar: string[];
  kelime: string;
  ipucuTur: number;
  asama: 'ipucu' | 'oy' | 'tahmin' | 'bitti';
  sira: number;
  /** Kaçıncı ipucu (0'dan); tur = Math.floor(no / n) */
  no: number;
  bitis: number;
  ipuclari: { o: string; metin: string }[];
  oylar: Record<string, string>;
  yakalanan: string | null;
  tahmin: string | null;
  /** Casus erken tahminle bitirdi */
  erken?: boolean;
  kazanan: 'halk' | 'yabanci' | 'kimse' | null;
  sonuc: ElSonuc | null;
}

const kopya = (d: YabanciDurum): YabanciDurum => JSON.parse(JSON.stringify(d));
const sirada = (d: YabanciDurum) => d.oyuncular[(d.sira + d.no) % d.oyuncular.length];

function oylamaAc(d: YabanciDurum, simdi: number): Olay[] { d.asama = 'oy'; d.bitis = simdi + SURE.oy; return [{ t: 'oylama' }]; }

function ipucuIlerle(d: YabanciDurum, simdi: number): Olay[] {
  d.no++;
  if (d.no >= d.ipucuTur * d.oyuncular.length) return oylamaAc(d, simdi);
  d.bitis = simdi + SURE.ipucu;
  return [{ t: 'sira', o: sirada(d) }];
}

function bitir(d: YabanciDurum, kazanan: 'halk' | 'yabanci' | 'kimse'): Olay[] {
  d.asama = 'bitti'; d.kazanan = kazanan;
  const dogruOy = (o: string) => d.oylar[o] === (d.yabanci ?? 'yok');
  const puan = (o: string) => (kazanan === 'yabanci' ? (o === d.yabanci ? (d.erken ? 4 : 3) : 0) : kazanan === 'kimse' ? (dogruOy(o) ? 1 : 0) : o === d.yabanci ? 0 : 1 + (dogruOy(o) ? 1 : 0));
  const kazananlar = kazanan === 'yabanci' ? [d.yabanci!] : kazanan === 'kimse' ? d.oyuncular.filter(dogruOy) : d.oyuncular.filter((o) => o !== d.yabanci);
  d.sonuc = {
    neden: 'bitti', kazananlar,
    satirlar: d.oyuncular.map((o) => ({ id: o, puan: puan(o), kalan: 0, kazandi: kazananlar.includes(o), cezalar: [], aciklama: o === d.yabanci ? 'Casustu' : `Kelime: ${d.kelime}` })),
  };
  return [{ t: 'elBitti', kazanan }];
}

/** Bot ipuçları: kelimeyi ele vermeyen kalıp cümleler */
const BOT_IPUCLARI = ['Herkes bilir', 'Günlük hayatta var', 'Bence tanıdık', 'Sık rastlanır', 'Akla hemen gelir', 'Çoğu yerde görülür'];

function oylariSay(d: YabanciDurum, simdi: number): Olay[] {
  const sayi: Record<string, number> = {};
  // Küçük masada yalnız halkın oyu sayılır
  for (const [o, h] of Object.entries(d.oylar)) if (!d.kucuk || o !== d.yabanci) sayi[h] = (sayi[h] || 0) + 1;
  const enCok = Math.max(0, ...Object.values(sayi));
  const ustler = Object.keys(sayi).filter((o) => sayi[o] === enCok);
  d.yakalanan = enCok > 0 && ustler.length === 1 ? ustler[0] : null;
  const olaylar: Olay[] = [{ t: 'oylarAcildi', yakalanan: d.yakalanan }];
  if (d.kucuk && d.yabanci === null) return [...olaylar, ...bitir(d, d.yakalanan === 'yok' ? 'halk' : 'kimse')];
  if (d.yakalanan === 'yok') return [...olaylar, ...bitir(d, 'yabanci')];
  if (d.yakalanan === d.yabanci) { d.asama = 'tahmin'; d.bitis = simdi + SURE.tahmin; return [...olaylar, { t: 'yakalandi', o: d.yabanci ?? undefined }]; }
  return [...olaylar, ...bitir(d, 'yabanci')];
}

export const yabanciMotor: Motor = {
  tur: 'yabanci',
  min: 2,
  max: 10,

  elBaslat({ oyuncular, elNo, rng, ayar, baslayan }) {
    const ids = oyuncular.map((o) => o.id);
    const paket = YABANCI_PAKETLER.find((p) => p.id === ayar?.yabanciPaket) || YABANCI_PAKETLER[0];
    const havuz = [...paket.kelimeler];
    const adaylar: string[] = [];
    while (adaylar.length < 12 && havuz.length) adaylar.push(havuz.splice(Math.floor(rng() * havuz.length), 1)[0]);
    const kucuk = ids.length < 4;
    const d: YabanciDurum = {
      tur: 'yabanci', elNo, oyuncular: ids, kucuk, yabanci: kucuk && rng() < 0.5 ? null : ids[Math.floor(rng() * ids.length)], paket: paket.id,
      adaylar: [...adaylar].sort((a, b) => a.localeCompare(b, 'tr')), kelime: adaylar[Math.floor(rng() * adaylar.length)],
      ipucuTur: [1, 2, 3].includes(Number(ayar?.yabanciTur)) ? Number(ayar!.yabanciTur) : 2,
      asama: 'ipucu', sira: Math.max(0, baslayan) % ids.length, no: 0, bitis: Date.now() + SURE.ipucu,
      ipuclari: [], oylar: {}, yakalanan: null, tahmin: null, kazanan: null, sonuc: null,
    };
    return d;
  },

  uygula(durum, oyuncu, hamle) {
    const d0 = durum as YabanciDurum;
    const h = hamle as YabanciHamle & { z?: number };
    if (!h || typeof h !== 'object') return { hata: 'Geçersiz hamle.' };
    if (d0.asama === 'bitti') return { hata: 'El bitti.' };
    const d = kopya(d0);
    const simdi = typeof h.z === 'number' ? h.z : Date.now();

    switch (h.t) {
      case 'sureBitti': {
        if (simdi < d.bitis - 250) return { hata: 'Süre bitmedi.' };
        if (d.asama === 'ipucu') { d.ipuclari.push({ o: sirada(d), metin: '(süre doldu)' }); return { durum: d, olaylar: ipucuIlerle(d, simdi) }; }
        if (d.asama === 'oy') return { durum: d, olaylar: oylariSay(d, simdi) };
        if (d.asama === 'tahmin') return { durum: d, olaylar: bitir(d, 'halk') };
        return { hata: 'Süre bitmedi.' };
      }
      case 'ipucu': {
        if (d.asama !== 'ipucu' || sirada(d) !== oyuncu) return { hata: 'Sıra sende değil.' };
        if (simdi > d.bitis + 500) return { hata: 'Süre doldu.' };
        const metin = String(h.metin || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 60);
        if (!metin) return { hata: 'İpucu boş olamaz.' };
        if (oyuncu !== d.yabanci && normal(metin).replace(/\s/g, '').includes(normal(d.kelime).replace(/\s/g, ''))) return { hata: 'Kelimenin kendisini yazamazsın.' };
        d.ipuclari.push({ o: oyuncu, metin });
        return { durum: d, olaylar: [{ t: 'ipucu', o: oyuncu }, ...ipucuIlerle(d, simdi)] };
      }
      case 'oy': {
        if (d.asama !== 'oy') return { hata: 'Oylama zamanı değil.' };
        if (simdi > d.bitis + 500) return { hata: 'Süre doldu.' };
        if (!d.oyuncular.includes(oyuncu)) return { hata: 'İzleyiciler oy veremez.' };
        const yok = h.hedef === 'yok' && d.kucuk;
        if (!yok && (!d.oyuncular.includes(String(h.hedef)) || h.hedef === oyuncu)) return { hata: 'Kendine oy veremezsin; başka bir oyuncu seç.' };
        d.oylar[oyuncu] = String(h.hedef); // oy değiştirilebilir
        const olaylar: Olay[] = [{ t: 'oyVerdi', o: oyuncu }];
        if (d.oyuncular.every((o) => d.oylar[o])) olaylar.push(...oylariSay(d, simdi));
        return { durum: d, olaylar };
      }
      case 'erken': {
        if ((d.asama !== 'ipucu' && d.asama !== 'oy') || !d.yabanci || oyuncu !== d.yabanci) return { hata: 'Erken tahmini yalnız casus, oylama bitmeden yapabilir.' };
        if (simdi > d.bitis + 500) return { hata: 'Süre doldu.' };
        if (!d.adaylar.includes(String(h.kelime))) return { hata: 'Listeden bir kelime seç.' };
        d.tahmin = String(h.kelime); d.erken = true;
        return { durum: d, olaylar: [{ t: 'tahminEtti', o: oyuncu, kelime: d.tahmin, erken: true }, ...bitir(d, d.tahmin === d.kelime ? 'yabanci' : 'halk')] };
      }
      case 'tahmin': {
        if (d.asama !== 'tahmin' || !d.yabanci || oyuncu !== d.yabanci) return { hata: 'Tahmini yalnız yakalanan casus yapar.' };
        if (simdi > d.bitis + 500) return { hata: 'Süre doldu.' };
        if (!d.adaylar.includes(String(h.kelime))) return { hata: 'Listeden bir kelime seç.' };
        d.tahmin = String(h.kelime);
        return { durum: d, olaylar: [{ t: 'tahminEtti', o: oyuncu, kelime: d.tahmin }, ...bitir(d, d.tahmin === d.kelime ? 'yabanci' : 'halk')] };
      }
      default:
        return { hata: 'Bilinmeyen hamle.' };
    }
  },

  gorunum(durum, bakan): YabanciGorunum {
    const d = durum as YabanciDurum;
    const bitti = d.asama === 'bitti';
    const rol: YabanciGorunum['rol'] = !bakan || !d.oyuncular.includes(bakan) ? 'izleyici' : bakan === d.yabanci ? 'yabanci' : 'halk';
    const oyAcik = d.asama === 'tahmin' || bitti;
    return {
      tur: 'yabanci', asama: d.asama, rol, oyuncular: d.oyuncular, kucuk: !!d.kucuk,
      sira: d.asama === 'ipucu' ? sirada(d) : d.asama === 'tahmin' ? d.yabanci : bitti ? null : d.oyuncular[0],
      kelime: rol === 'halk' || bitti ? d.kelime : null, adaylar: d.adaylar,
      paket: YABANCI_PAKETLER.find((p) => p.id === d.paket)?.ad || '',
      tur_: Math.floor(d.no / d.oyuncular.length) + 1, ipucuTur: d.ipucuTur,
      bitis: d.bitis, sure: (d.asama === 'oy' ? SURE.oy : d.asama === 'tahmin' ? SURE.tahmin : SURE.ipucu) / 1000,
      ipuclari: d.ipuclari,
      oyVerenler: Object.keys(d.oylar), benimOyum: bakan ? d.oylar[bakan] || null : null,
      oylar: oyAcik ? d.oylar : null, yakalanan: oyAcik ? d.yakalanan : null,
      yabanci: bitti || d.asama === 'tahmin' ? d.yabanci : null, tahmin: d.tahmin, kazanan: d.kazanan, erken: !!d.erken,
    };
  },
  botHamle(durum, bot, rng) {
    // Bot kelimeyi anlatamaz: kalıp bir ipucu verir, rastgele oy kullanır; casussa adaylardan rastgele tahmin eder
    const d = durum as YabanciDurum;
    if (d.asama === 'ipucu' && sirada(d) === bot) return { t: 'ipucu', metin: BOT_IPUCLARI[Math.floor(rng() * BOT_IPUCLARI.length)] };
    if (d.asama === 'oy' && d.oyuncular.includes(bot) && !d.oylar[bot]) {
      const secenek = [...d.oyuncular.filter((o) => o !== bot), ...(d.kucuk ? ['yok'] : [])];
      return secenek.length ? { t: 'oy', hedef: secenek[Math.floor(rng() * secenek.length)] } : null;
    }
    if (d.asama === 'tahmin' && d.yabanci === bot && d.adaylar.length) return { t: 'tahmin', kelime: d.adaylar[Math.floor(rng() * d.adaylar.length)] };
    return null;
  },
  sonuc(durum) { return (durum as YabanciDurum).sonuc; },
  sureSonu(durum) { const d = durum as YabanciDurum; return d.asama === 'bitti' ? null : d.bitis; },
  saatKaydir(durum, ms) { const d = kopya(durum as YabanciDurum); d.bitis += ms; return d; },
};
