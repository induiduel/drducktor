/**
 * Ortak Akıl — ortak (co-op) saf kural motoru (2–10 oyuncu, botlarla da).
 * Her turda sıradaki oyuncu ipucu verir: iki zıt kavram arasındaki 0–100 kadranda gizli bir HEDEF görür ve tek bir
 * ipucu yazar (kavramların kendisi yazılamaz). Diğerleri ipucuna bakıp kendi ibresini ayarlar ve kilitler.
 * KARAR: takımın tahmini, kilitlenen ibrelerin ORTALAMASIDIR (herkes katkı verir, ortak kadran yok; böylece eş zamanlı
 * kayan ibre trafiği gerekmez, sesli konuşan masalarda da tartışıp aynı yere kilitlenebilirsiniz).
 * Puan (yakınlık): fark ≤4 → 4, ≤9 → 3, ≤15 → 2, ≤22 → 1, değilse 0. Tur sayısı: oyuncu sayısı (en az 6, en çok 10).
 * Takım puanı toplanır; sonda yüzdeye göre derece verilir. %50 ve üstü takım kazanır.
 */
import type { ElSonuc, Motor, Olay } from '../tipler';
import { FREKANS_CIFTLER } from './frekansCiftler';
import { normal } from './tabu';

export type FrekansHamle = { t: 'ipucu'; metin: string } | { t: 'ibre'; v: number } | { t: 'kilit'; v: number } | { t: 'sureBitti' };
export interface FrekansGorunum {
  tur: 'frekans';
  asama: 'ipucu' | 'tahmin' | 'acik' | 'bitti';
  /** İpucu veren */
  sira: string | null;
  oyuncular: string[];
  no: number; turSayisi: number;
  sol: string; sag: string;
  /** Yalnız ipucu verene (ve açılınca herkese) */
  hedef: number | null;
  ipucu: string | null;
  kilitleyenler: string[];
  /** Bakanın kendi ibresi (kilitli ya da değil) */
  benimIbre: number | null;
  benKilitli: boolean;
  /** Açılınca: herkesin ibresi, ortalama, puan */
  ibreler: Record<string, number> | null;
  ortalama: number | null;
  turPuan: number | null;
  puan: number;
  gecmis: { sol: string; sag: string; ipucu: string; hedef: number; ortalama: number | null; puan: number; veren: string }[];
  bitis: number; sure: number;
  derece: string | null;
  kazandi: boolean | null;
}

const SURE = { ipucu: 60_000, tahmin: 50_000, acik: 7_000 };

export interface FrekansDurum {
  tur: 'frekans';
  oyuncular: string[];
  sira0: number;
  no: number; turSayisi: number;
  cift: number; kullanilan: number[];
  hedef: number;
  ipucu: string | null;
  ibreler: Record<string, number>;
  kilitli: string[];
  asama: FrekansGorunum['asama'];
  basZ: number; bitis: number;
  puan: number;
  turPuan: number | null; ortalama: number | null;
  gecmis: FrekansGorunum['gecmis'];
  kazandi: boolean | null;
  sonuc: ElSonuc | null;
}

const kopya = (d: FrekansDurum): FrekansDurum => JSON.parse(JSON.stringify(d));
const veren = (d: FrekansDurum) => d.oyuncular[(d.sira0 + d.no) % d.oyuncular.length];
const tahminciler = (d: FrekansDurum) => d.oyuncular.filter((o) => o !== veren(d));
export const yakinlikPuan = (fark: number) => (fark <= 4 ? 4 : fark <= 9 ? 3 : fark <= 15 ? 2 : fark <= 22 ? 1 : 0);
export const turSayisiBul = (n: number) => Math.max(6, Math.min(10, n));
export const dereceBul = (oran: number) => (oran >= 0.75 ? 'Aynı frekanstasınız!' : oran >= 0.5 ? 'Güçlü sinyal' : oran >= 0.25 ? 'Parazitli hat' : 'Frekans kayıp');
const sinirla = (v: unknown) => Math.max(0, Math.min(100, Math.round(Number(v))));

function turAc(d: FrekansDurum, simdi: number, rng: () => number): Olay[] {
  const bos = FREKANS_CIFTLER.map((_, i) => i).filter((i) => !d.kullanilan.includes(i));
  d.cift = bos[Math.floor(rng() * bos.length)];
  d.kullanilan.push(d.cift);
  d.hedef = 3 + Math.floor(rng() * 95);
  d.ipucu = null; d.ibreler = {}; d.kilitli = []; d.turPuan = null; d.ortalama = null;
  d.asama = 'ipucu'; d.basZ = simdi; d.bitis = simdi + SURE.ipucu;
  return [{ t: 'sira', o: veren(d) }];
}

function ac(d: FrekansDurum, simdi: number): Olay[] {
  const v = d.kilitli.map((o) => d.ibreler[o]).filter((x) => typeof x === 'number');
  d.ortalama = v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null;
  d.turPuan = d.ortalama == null || d.ipucu == null ? 0 : yakinlikPuan(Math.abs(d.ortalama - d.hedef));
  d.puan += d.turPuan;
  const c = FREKANS_CIFTLER[d.cift];
  d.gecmis.push({ sol: c.sol, sag: c.sag, ipucu: d.ipucu ?? '(ipucu yok)', hedef: d.hedef, ortalama: d.ortalama, puan: d.turPuan, veren: veren(d) });
  d.asama = 'acik'; d.basZ = simdi; d.bitis = simdi + SURE.acik;
  return [{ t: 'acildi', puan: d.turPuan }];
}

function bitir(d: FrekansDurum): Olay[] {
  const oran = d.puan / (4 * d.turSayisi);
  d.asama = 'bitti'; d.kazandi = oran >= 0.5;
  d.sonuc = {
    neden: 'bitti', kazananlar: d.kazandi ? [...d.oyuncular] : [],
    satirlar: d.oyuncular.map((o) => ({ id: o, puan: d.puan, kalan: 0, kazandi: !!d.kazandi, cezalar: [], aciklama: `${dereceBul(oran)} · ${d.puan}/${4 * d.turSayisi}` })),
  };
  return [{ t: 'elBitti', kazandi: d.kazandi }];
}

/** İpucu kavramların kendisini içeremez */
export function ipucuHatasi(metin: string, sol: string, sag: string): string | null {
  const m = ` ${normal(metin)} `;
  if (!m.trim()) return 'İpucu boş olamaz.';
  for (const k of [sol, sag]) for (const s of normal(k).split(' ').filter((x) => x.length >= 3)) if (m.includes(` ${s} `)) return 'Uçlardaki kavramları ipucunda kullanamazsın.';
  return null;
}

/** Bot ibresi: ipucu çiftin örnek kelimelerinden biriyse onun yeri; uç kelimeye benziyorsa o uç; değilse ortaya yakın */
export function botTahmin(cift: number, ipucu: string | null, rng: () => number): number {
  const c = FREKANS_CIFTLER[cift];
  const ip = normal(ipucu || '');
  const yer = [15, 50, 85];
  const i = c.kelimeler.findIndex((k) => normal(k) === ip || (ip.length >= 4 && (normal(k).startsWith(ip) || ip.startsWith(normal(k)))));
  const sapma = Math.round((rng() - 0.5) * 16);
  if (i >= 0) return sinirla(yer[i] + sapma);
  // Küçük çağrışım: "çok, aşırı, en" sağa, "az, hiç, biraz" sola itilir
  const kelime = ip.split(' ');
  if (kelime.some((w) => ['cok', 'asiri', 'en', 'son', 'mega', 'super'].includes(w))) return sinirla(80 + sapma);
  if (kelime.some((w) => ['az', 'hic', 'biraz', 'pek', 'mini'].includes(w))) return sinirla(20 + sapma);
  return sinirla(50 + Math.round((rng() - 0.5) * 40));
}

/** Bot ipucu: hedefin yerine göre çiftin örnek kelimesi */
export const botIpucu = (cift: number, hedef: number) => FREKANS_CIFTLER[cift].kelimeler[hedef < 34 ? 0 : hedef < 67 ? 1 : 2];

/** Botun düşünme süresi (ms): oyuncuya göre sabit, tekrar sorulunca değişmez */
const dusun = (d: FrekansDurum, o: string) => 2500 + ((o.charCodeAt(o.length - 1) * 997 + d.no * 131) % 5000);

export const frekansMotor: Motor = {
  tur: 'frekans',
  min: 2,
  max: 10,

  elBaslat({ oyuncular, baslayan, rng }) {
    const ids = oyuncular.map((o) => o.id);
    const d: FrekansDurum = {
      tur: 'frekans', oyuncular: ids, sira0: Math.max(0, baslayan) % ids.length, no: 0, turSayisi: turSayisiBul(ids.length),
      cift: 0, kullanilan: [], hedef: 50, ipucu: null, ibreler: {}, kilitli: [], asama: 'ipucu', basZ: 0, bitis: 0,
      puan: 0, turPuan: null, ortalama: null, gecmis: [], kazandi: null, sonuc: null,
    };
    turAc(d, Date.now(), rng);
    return d;
  },

  uygula(durum, oyuncu, hamle, rng) {
    const d0 = durum as FrekansDurum;
    const h = hamle as FrekansHamle & { z?: number };
    if (!h || typeof h !== 'object') return { hata: 'Geçersiz hamle.' };
    if (d0.asama === 'bitti') return { hata: 'Oyun bitti.' };
    const simdi = typeof h.z === 'number' ? h.z : Date.now();
    const d = kopya(d0);
    switch (h.t) {
      case 'sureBitti': {
        if (simdi < d.bitis - 250) return { hata: 'Süre bitmedi.' };
        if (d.asama === 'ipucu') { d.ipucu = null; return { durum: d, olaylar: ac(d, simdi) }; }
        if (d.asama === 'tahmin') {
          // Kilitlemeyip ibre oynatmış olanların son konumu da sayılır
          for (const o of tahminciler(d)) if (!d.kilitli.includes(o) && typeof d.ibreler[o] === 'number') d.kilitli.push(o);
          return { durum: d, olaylar: ac(d, simdi) };
        }
        d.no++;
        if (d.no >= d.turSayisi) return { durum: d, olaylar: bitir(d) };
        return { durum: d, olaylar: turAc(d, simdi, rng) };
      }
      case 'ipucu': {
        if (d.asama !== 'ipucu' || veren(d) !== oyuncu) return { hata: 'İpucu sırası sende değil.' };
        if (simdi > d.bitis + 500) return { hata: 'Süre doldu.' };
        const metin = String(h.metin || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
        const c = FREKANS_CIFTLER[d.cift];
        const hata = ipucuHatasi(metin, c.sol, c.sag);
        if (hata) return { hata };
        d.ipucu = metin; d.asama = 'tahmin'; d.basZ = simdi; d.bitis = simdi + SURE.tahmin;
        return { durum: d, olaylar: [{ t: 'ipucu', o: oyuncu }] };
      }
      case 'ibre':
      case 'kilit': {
        if (d.asama !== 'tahmin') return { hata: 'Şu an ibre ayarlanmaz.' };
        if (simdi > d.bitis + 500) return { hata: 'Süre doldu.' };
        if (!tahminciler(d).includes(oyuncu)) return { hata: 'İpucu veren ibre ayarlamaz.' };
        if (!Number.isFinite(Number(h.v))) return { hata: 'Geçersiz değer.' };
        if (d.kilitli.includes(oyuncu) && h.t === 'ibre') return { hata: 'İbren kilitli.' };
        d.ibreler[oyuncu] = sinirla(Number(h.v));
        if (h.t === 'ibre') return { durum: d, olaylar: [] };
        if (!d.kilitli.includes(oyuncu)) d.kilitli.push(oyuncu);
        const olaylar: Olay[] = [{ t: 'kilitledi', o: oyuncu }];
        if (tahminciler(d).every((o) => d.kilitli.includes(o))) olaylar.push(...ac(d, simdi));
        return { durum: d, olaylar };
      }
      default: return { hata: 'Bilinmeyen hamle.' };
    }
  },

  gorunum(durum, bakan): FrekansGorunum {
    const d = durum as FrekansDurum;
    const c = FREKANS_CIFTLER[d.cift];
    const acik = d.asama === 'acik' || d.asama === 'bitti';
    const v = veren(d);
    return {
      tur: 'frekans', asama: d.asama, sira: d.asama === 'bitti' ? null : v, oyuncular: d.oyuncular, no: Math.min(d.no + 1, d.turSayisi), turSayisi: d.turSayisi,
      sol: c.sol, sag: c.sag, hedef: acik || bakan === v ? d.hedef : null, ipucu: d.ipucu,
      kilitleyenler: d.kilitli, benimIbre: bakan != null && typeof d.ibreler[bakan] === 'number' ? d.ibreler[bakan] : null, benKilitli: !!bakan && d.kilitli.includes(bakan),
      ibreler: acik ? Object.fromEntries(d.kilitli.map((o) => [o, d.ibreler[o]])) : null, ortalama: acik ? d.ortalama : null, turPuan: acik ? d.turPuan : null,
      puan: d.puan, gecmis: d.gecmis, bitis: d.bitis, sure: (d.asama === 'ipucu' ? SURE.ipucu : d.asama === 'tahmin' ? SURE.tahmin : SURE.acik) / 1000,
      derece: d.asama === 'bitti' ? dereceBul(d.puan / (4 * d.turSayisi)) : null, kazandi: d.kazandi,
    };
  },

  botHamle(durum, bot, rng) {
    const d = durum as FrekansDurum;
    if (!d.oyuncular.includes(bot)) return null;
    if (Date.now() < d.basZ + dusun(d, bot)) return null;
    if (d.asama === 'ipucu' && veren(d) === bot) return { t: 'ipucu', metin: botIpucu(d.cift, d.hedef) };
    if (d.asama === 'tahmin' && tahminciler(d).includes(bot) && !d.kilitli.includes(bot)) return { t: 'kilit', v: botTahmin(d.cift, d.ipucu, rng) };
    return null;
  },
  botZamani(durum) {
    const d = durum as FrekansDurum;
    if (d.asama !== 'ipucu' && d.asama !== 'tahmin') return null;
    const simdi = Date.now();
    const l = d.oyuncular.map((o) => d.basZ + dusun(d, o)).filter((z) => z > simdi);
    return l.length ? Math.min(...l) : null;
  },
  sonuc(durum) { return (durum as FrekansDurum).sonuc; },
  sureSonu(durum) { const d = durum as FrekansDurum; return d.asama === 'bitti' ? null : d.bitis; },
  saatKaydir(durum, ms) { const d = kopya(durum as FrekansDurum); d.bitis += ms; d.basZ += ms; return d; },
};
