/**
 * Zekâ Soruları (6–8 yaş) — saf kural motoru (1–8 oyuncu; tek başına, botlarla ya da arkadaşlarla).
 * BİLSEM tarzı görsel zekâ soruları (minik/: 18 tür, kataloglu 2000+ özgün soru). Herkes AYNI ANDA cevaplar (Bilgi Düellosu gibi);
 * cevaplar süre bitene ya da herkes cevaplayana dek gizlidir. Doğru: 10 + hıza göre en çok 5 puan. Yanlışta ceza yok.
 * Kipler: düello (10 soru), hızlı 10 (20 sn), hayatta kal (3 can), deneme sınavı 1/2/3. sınıf (40/60/70 soru, beceri raporu),
 * günün soruları (tarihe göre aynı 5 soru), seviye yolu (tek kişilik; sorular `minikSorular` ile verilir).
 * Hafıza sorularında önce `ezber` aşaması gelir: resimler birkaç saniye görünür, sonra gizlenir.
 * Doğru şık görünümde açılışa dek yoktur (sunucu otoritesi).
 */
import type { ElSonuc, Motor, Olay, OdaAyar, Rng } from '../tipler';
import { KIP_AYAR, MINIK_KIPLER, MINIK_TURLER, TUR_BILGI, type Beceri, type MinikKip, modTurler, type MinikMod, type MinikTur, type SoruGorunum, type Zorluk } from '../../../minik/tipler';
import { kova, ozet, mulberry, soruGetir } from '../../../minik/katalog';
import { karis } from '../../../minik/uretec';

export { KIP_AYAR };

export type MinikHamle = { t: 'cevap'; i: number } | { t: 'sureBitti' };

export interface MinikGorunum {
  tur: 'minik';
  asama: 'ezber' | 'soru' | 'acik' | 'bitti';
  sira: null;
  kip: MinikKip;
  no: number;
  toplam: number;
  soru: SoruGorunum;
  bitis: number;
  sure: number;
  cevapladi: string[];
  benim: number | null;
  dogru: number | null;
  cevaplar: Record<string, number> | null;
  kazanc: Record<string, number> | null;
  puan: Record<string, number>;
  dogruSayisi: Record<string, number>;
  /** Hayatta kal: kalan can */
  can: Record<string, number> | null;
  yildiz: Record<string, number> | null;
  rapor: Record<string, Partial<Record<Beceri, [number, number]>>> | null;
  oyuncular: string[];
}

export interface MinikDurum {
  tur: 'minik';
  elNo: number;
  oyuncular: string[];
  botlar: string[];
  kip: MinikKip;
  botGuc: 'kolay' | 'orta' | 'zor';
  sorular: string[];
  sure: number;
  no: number;
  asama: 'ezber' | 'soru' | 'acik' | 'bitti';
  basZ: number;
  bitis: number;
  cevaplar: Record<string, { i: number; z: number }>;
  kazanc: Record<string, number>;
  puan: Record<string, number>;
  dogruSayisi: Record<string, number>;
  can: Record<string, number> | null;
  beceri: Record<string, Partial<Record<Beceri, [number, number]>>>;
  sonuc: ElSonuc | null;
}


const ACIK_SURE = 4000;
const ezberSure = (adet: number) => 2500 + adet * 900;
const kopya = (d: MinikDurum): MinikDurum => JSON.parse(JSON.stringify(d));
const gunAnahtar = (z: number) => new Date(z).toISOString().slice(0, 10);

/** Kipin soru listesi (katalog kimlikleri) */
export function soruPlani(kip: MinikKip, mod: MinikMod, zorluk: Zorluk, rng: Rng, simdi = Date.now()): string[] {
  const n = KIP_AYAR[kip].soru;
  const r = kip === 'gunun' ? mulberry(ozet(`gun:${gunAnahtar(simdi)}`)) : rng;
  const deneme = kip.startsWith('deneme');
  const secili = deneme || kip === 'gunun' ? [...MINIK_TURLER] : modTurler(mod);
  let turSira: MinikTur[] = [];
  const kul = new Set<string>();
  const l: string[] = [];
  for (let i = 0; i < n; i++) {
    if (!turSira.length) turSira = karis(r, secili);
    const tur = turSira.pop()!;
    const oran = i / n;
    const z: Zorluk = kip === 'deneme1' ? (oran < 0.7 ? 1 : 2) : kip === 'deneme2' ? (oran < 0.34 ? 1 : oran < 0.75 ? 2 : 3) : kip === 'deneme3' ? (oran < 0.3 ? 2 : oran < 0.75 ? 3 : 4)
      : kip === 'gunun' ? ([1, 1, 2, 2, 3] as Zorluk[])[i % 5] : zorluk;
    const k = kova(tur, z).filter((s) => !kul.has(s.id));
    if (!k.length) continue;
    const s = k[Math.floor(r() * k.length)];
    kul.add(s.id); l.push(s.id);
  }
  return l;
}

function soruAc(d: MinikDurum, simdi: number) {
  const s = soruGetir(d.sorular[d.no])!;
  d.cevaplar = {}; d.kazanc = {}; d.basZ = simdi;
  if (s.ezber?.length) { d.asama = 'ezber'; d.bitis = simdi + ezberSure(s.ezber.length); }
  else { d.asama = 'soru'; d.bitis = simdi + d.sure; }
}

const aktif = (d: MinikDurum) => d.oyuncular.filter((o) => !d.can || d.can[o] > 0);

function ac(d: MinikDurum, simdi: number): Olay[] {
  const s = soruGetir(d.sorular[d.no])!;
  const bec = TUR_BILGI[s.tur].beceri;
  for (const o of aktif(d)) {
    const c = d.cevaplar[o];
    const dogru = c?.i === s.d;
    const b = ((d.beceri[o] ||= {})[bec] ||= [0, 0]);
    b[1]++;
    if (dogru) {
      b[0]++;
      const kalan = Math.max(0, Math.min(1, (d.bitis - c.z) / d.sure));
      d.kazanc[o] = 10 + Math.round(5 * kalan);
      d.puan[o] = (d.puan[o] || 0) + d.kazanc[o];
      d.dogruSayisi[o] = (d.dogruSayisi[o] || 0) + 1;
    } else if (d.can) d.can[o] = Math.max(0, d.can[o] - 1);
  }
  d.asama = 'acik'; d.bitis = simdi + ACIK_SURE;
  return [{ t: 'acildi', puan: Object.keys(d.kazanc).length }];
}

export function yildizHesap(dogru: number, toplam: number) {
  const o = toplam ? dogru / toplam : 0;
  return o >= 0.85 ? 3 : o >= 0.55 ? 2 : 1; // denemek bile bir yıldız
}

function bitir(d: MinikDurum): Olay[] {
  d.asama = 'bitti';
  const enCok = Math.max(...d.oyuncular.map((o) => d.puan[o] || 0));
  const kazananlar = enCok > 0 ? d.oyuncular.filter((o) => (d.puan[o] || 0) === enCok) : [];
  const toplam = (o: string) => Object.values(d.beceri[o] || {}).reduce((t, [, n]) => t + n, 0);
  d.sonuc = {
    neden: kazananlar.length ? 'bitti' : 'berabere', kazananlar,
    satirlar: d.oyuncular.map((o) => ({ id: o, puan: d.puan[o] || 0, kalan: 0, kazandi: kazananlar.includes(o), cezalar: [], aciklama: `${d.dogruSayisi[o] || 0}/${toplam(o)} doğru · ${'⭐'.repeat(yildizHesap(d.dogruSayisi[o] || 0, toplam(o)))}` })),
  };
  return [{ t: 'elBitti' }];
}

function ilerle(d: MinikDurum, simdi: number): Olay[] {
  d.no++;
  if (d.no >= d.sorular.length || !aktif(d).length) return bitir(d);
  soruAc(d, simdi);
  return [{ t: 'yeniSoru', no: d.no + 1 }];
}

/** Botun bu sorudaki düşünme süresi: sürenin %20–%70'i (bot ve soru başına sabit) */
function dusunme(d: MinikDurum, o: string): number {
  let h = (d.no + 1) * 2654435761;
  for (const ch of o) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return Math.round(d.sure * (0.2 + ((h >>> 0) % 1000) / 2000));
}

export const minikModGecerli = (m: unknown): MinikMod => { const l = modTurler(typeof m === 'string' ? m : ''); return l.length === MINIK_TURLER.length ? 'karisik' : l.join(','); };
export const minikKipGecerli = (k: unknown): MinikKip => ((MINIK_KIPLER as readonly unknown[]).includes(k) ? (k as MinikKip) : 'duello');

export const minikMotor: Motor = {
  tur: 'minik',
  min: 1,
  max: 8,

  elBaslat({ oyuncular, elNo, rng, ayar }) {
    const ids = oyuncular.map((o) => o.id);
    if (!ids.length) throw new Error('En az bir oyuncu gerekir.');
    const a = (ayar || {}) as Partial<OdaAyar>;
    const kip = minikKipGecerli(a.minikKip);
    const zorluk = ([1, 2, 3, 4] as const).find((z) => z === Number(a.minikZorluk)) || 1;
    const hazir = Array.isArray(a.minikSorular) ? a.minikSorular.map(String).filter((id) => soruGetir(id)).slice(0, 70) : [];
    const sorular = hazir.length ? hazir : soruPlani(kip, minikModGecerli(a.minikMod), zorluk, rng);
    const k = KIP_AYAR[kip];
    const d: MinikDurum = {
      tur: 'minik', elNo, oyuncular: ids, botlar: oyuncular.filter((o) => o.bot).map((o) => o.id), kip,
      botGuc: (['kolay', 'orta', 'zor'] as const).find((z) => z === a.botZorluk) || 'orta',
      sorular, sure: k.sure * 1000 * (zorluk === 4 && (kip === 'hizli' || kip === 'hayatta') ? 1.5 : 1), no: 0, asama: 'soru', basZ: 0, bitis: 0, cevaplar: {}, kazanc: {},
      puan: Object.fromEntries(ids.map((o) => [o, 0])), dogruSayisi: {}, can: k.can ? Object.fromEntries(ids.map((o) => [o, k.can!])) : null,
      beceri: {}, sonuc: null,
    };
    soruAc(d, Date.now());
    return d;
  },

  uygula(durum, oyuncu, hamle) {
    const d0 = durum as MinikDurum;
    const h = hamle as Partial<MinikHamle> & { z?: number; i?: unknown };
    if (!h || typeof h !== 'object' || typeof h.t !== 'string') return { hata: 'Geçersiz hamle.' };
    if (d0.asama === 'bitti') return { hata: 'Oyun bitti.' };
    const simdi = typeof h.z === 'number' ? h.z : Date.now();
    if (h.t === 'sureBitti') {
      if (simdi < d0.bitis - 250) return { hata: 'Süre bitmedi.' };
      const d = kopya(d0);
      if (d.asama === 'ezber') { d.asama = 'soru'; d.basZ = simdi; d.bitis = simdi + d.sure; return { durum: d, olaylar: [{ t: 'ezberBitti' }] }; }
      return { durum: d, olaylar: d.asama === 'soru' ? ac(d, simdi) : ilerle(d, simdi) };
    }
    if (h.t !== 'cevap') return { hata: 'Bilinmeyen hamle.' };
    if (d0.asama !== 'soru') return { hata: d0.asama === 'ezber' ? 'Önce resimlere iyi bak!' : 'Sonraki soruyu bekle.' };
    if (!d0.oyuncular.includes(oyuncu)) return { hata: 'İzleyiciler cevap veremez.' };
    if (d0.can && d0.can[oyuncu] <= 0) return { hata: 'Canların bitti; arkadaşlarını izle.' };
    if (d0.cevaplar[oyuncu]) return { hata: 'Cevabını verdin.' };
    if (simdi > d0.bitis + 500) return { hata: 'Süre doldu.' };
    const s = soruGetir(d0.sorular[d0.no])!;
    const i = Number(h.i);
    if (!Number.isInteger(i) || i < 0 || i >= s.secenek.length) return { hata: 'Bir resim seç.' };
    const d = kopya(d0);
    d.cevaplar[oyuncu] = { i, z: simdi };
    const olaylar: Olay[] = [{ t: 'cevapladi', o: oyuncu }];
    if (aktif(d).every((o) => d.cevaplar[o])) olaylar.push(...ac(d, simdi));
    return { durum: d, olaylar };
  },

  gorunum(durum, bakan): MinikGorunum {
    const d = durum as MinikDurum;
    const s = soruGetir(d.sorular[Math.min(d.no, d.sorular.length - 1)])!;
    const acik = d.asama === 'acik' || d.asama === 'bitti';
    const { d: _dogru, ezber, ...gor } = s;
    void _dogru;
    const soru: SoruGorunum = d.asama === 'soru' ? gor : { ...gor, ezber };
    return {
      tur: 'minik', asama: d.asama, sira: null, kip: d.kip, no: d.no + 1, toplam: d.sorular.length, soru,
      bitis: d.bitis, sure: (d.asama === 'soru' ? d.sure : d.asama === 'ezber' ? ezberSure(ezber?.length || 0) : ACIK_SURE) / 1000,
      cevapladi: Object.keys(d.cevaplar),
      benim: bakan && d.cevaplar[bakan] ? d.cevaplar[bakan].i : null,
      dogru: acik ? s.d : null,
      cevaplar: acik ? Object.fromEntries(Object.entries(d.cevaplar).map(([o, c]) => [o, c.i])) : null,
      kazanc: acik ? d.kazanc : null,
      puan: d.puan, dogruSayisi: d.dogruSayisi, can: d.can, oyuncular: d.oyuncular,
      yildiz: d.asama === 'bitti' ? Object.fromEntries(d.oyuncular.map((o) => [o, yildizHesap(d.dogruSayisi[o] || 0, Object.values(d.beceri[o] || {}).reduce((t, [, n]) => t + n, 0))])) : null,
      rapor: d.asama === 'bitti' ? d.beceri : null,
    };
  },

  botHamle(durum, bot, rng) {
    const d = durum as MinikDurum;
    if (d.asama !== 'soru' || d.cevaplar[bot] || !aktif(d).includes(bot)) return null;
    if (Date.now() < d.basZ + dusunme(d, bot)) return null;
    const s = soruGetir(d.sorular[d.no])!;
    const p = { kolay: 0.55, orta: 0.72, zor: 0.88 }[d.botGuc] - 0.08 * (s.z - 1);
    if (rng() < p) return { t: 'cevap', i: s.d };
    const yanlis = s.secenek.map((_, i) => i).filter((i) => i !== s.d);
    return { t: 'cevap', i: yanlis[Math.floor(rng() * yanlis.length)] };
  },
  botZamani(durum) {
    const d = durum as MinikDurum;
    if (d.asama !== 'soru') return null;
    const l = aktif(d).filter((o) => d.botlar.includes(o) && !d.cevaplar[o]).map((o) => d.basZ + dusunme(d, o)).filter((z) => z > Date.now());
    return l.length ? Math.min(...l) : null;
  },
  sonuc(durum) { return (durum as MinikDurum).sonuc; },
  sureSonu(durum) { const d = durum as MinikDurum; return d.asama === 'bitti' ? null : d.bitis; },
  saatKaydir(durum, ms) { const d = kopya(durum as MinikDurum); d.bitis += ms; d.basZ += ms; return d; },
};
