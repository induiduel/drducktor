/**
 * Tabu — saf kural motoru (2–10 oyuncu; 4+ kişide iki ya da üç takım, 2–3 kişide ortak kip).
 *
 * Akış: sıradaki takımın anlatıcısı "Başla" der → süre (60/90/120 sn) işler. Anlatıcı kartın kelimesini yasak kelimeleri
 * kullanmadan anlatır; takım arkadaşları tahmin yazar. Doğru tahmin +1, Tabu −1, pas (tur başına sınırlı) 0.
 * ALTIN KART: her 5. kart altındır — doğru +2, Tabu −2 (pas yine 0). Kartı görenler ve tahminciler kartın altın olduğunu bilir.
 * Süre bitince sıra öbür takıma geçer; her takım `tabuTur` kez anlatınca el biter, çok puanlı takım kazanır.
 *
 * Kipler:
 *  - yazili: anlatıcı ipucunu yazar; ipucu kelimeyi ya da yasaklardan birini (kök eşleşmesiyle) içerirse kendiliğinden TABU.
 *  - sesli:  anlatıcı sesli anlatır (aynı oda / sesli arama); karşı takım "Tabu!" basar, anlatıcı doğru bilineni işaretler.
 *    Tahminler her iki kipte de yazılabilir ve kendiliğinden denetlenir.
 * Kartı anlatıcı ve karşı takım (gözcüler) görür; anlatıcının takım arkadaşları görmez.
 * Botlar anlatamaz: bot anlatıcıya sıra gelirse turu atlar; bot tahmin etmez.
 */
import type { ElSonuc, Motor, Olay, Rng, Takim, TabuGorunum, TabuHamle, TabuKip } from '../tipler';
import { TABU_KARTLAR, TABU_PAKETLER } from './tabuKelime';

/** Seçilen paketlerin kart numaraları (geçersiz seçimde Genel) */
export function paketHavuzu(paketler?: string[]): number[] {
  const secili = TABU_PAKETLER.filter((p) => paketler?.includes(p.id));
  return (secili.length ? secili : TABU_PAKETLER.slice(0, 1)).flatMap((p) => Array.from({ length: p.son - p.bas }, (_, i) => p.bas + i));
}

const TAHMIN_MAKS = 12;
const IPUCU_MAKS = 12;

export interface TabuDurum {
  tur: 'tabu';
  elNo: number;
  kip: TabuKip;
  sure: number;
  turSayisi: number;
  pasHak: number;
  takimlar: Record<Takim, string[]>;
  /** Takım başına sıradaki anlatıcı sırası */
  anlaticiSira: Record<Takim, number>;
  siraTakim: Takim;
  /** Oyundaki takımlar, anlatım sırasıyla (eski kayıtlarda yok → A, B) */
  aktif?: Takim[];
  /** Ortak kip (2–3 kişi ya da takımı 2'den az): herkes aynı takımda, sırayla anlatır, birlikte puan toplar */
  ortak?: boolean;
  /** Tamamlanan anlatım sayısı (iki takım toplamı) */
  tamam: number;
  asama: 'hazir' | 'anlat' | 'bitti';
  deste: number[];
  /** Seçili paketlerin kart havuzu (deste bitince buradan yeniden karılır) */
  havuz?: number[];
  kart: number | null;
  kartNo: number;
  pasKalan: number;
  bitis: number | null;
  /** 'hazir' aşamasında anlatıcının turu başlatması için son an (geçerse tur atlanır) */
  hazirBitis?: number | null;
  puan: Record<Takim, number>;
  turPuan: number;
  ipuclari: { metin: string }[];
  tahminler: { o: string; metin: string; dogru?: boolean }[];
  gecmis: { kart: number; sonuc: 'dogru' | 'pas' | 'tabu'; o?: string; neden?: string }[];
  /** Bu kartta Tabu zaten basıldı (çift ceza olmasın) */
  tabuKart: number;
  sonuc: ElSonuc | null;
}

/* ------------------------------------------------------------------ metin ------------------------------------------------------------------ */

/** Küçük harf + Türkçe harfler katlanır (ç→c, ğ→g, ı→i, ö→o, ş→s, ü→u): klavyesiz yazan da bilir, yasak da kaçmaz */
export const normal = (s: string) => s.toLocaleLowerCase('tr-TR')
  .replace(/[âà]/g, 'a').replace(/[îìı]/g, 'i').replace(/[ûùü]/g, 'u').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ö/g, 'o').replace(/ş/g, 's')
  .replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
const bitisik = (s: string) => normal(s).replace(/\s/g, '');
/** Kök: Türkçe ekleri yakalamak için ilk 5 harf (kısa kelimede tamamı) */
const kok = (k: string) => (k.length <= 5 ? k : k.slice(0, Math.max(5, Math.ceil(k.length * 0.6))));

/** İpucu yasaklı mı: kelimenin ya da yasakların kökü ipucundaki bir sözcüğün başında geçiyorsa */
export function yasakBul(ipucu: string, kelime: string, yasak: readonly string[]): string | null {
  const sozcukler = normal(ipucu).split(' ');
  const bitik = bitisik(ipucu);
  for (const hedef of [kelime, ...yasak]) {
    const parca = normal(hedef).split(' ');
    if (parca.length > 1) { if (bitik.includes(parca.join(''))) return hedef; continue; }
    const k = kok(parca[0]);
    if (k.length >= 3 && sozcukler.some((s) => s.startsWith(k))) return hedef;
    if (k.length < 3 && sozcukler.includes(parca[0])) return hedef;
  }
  return null;
}

/** Tahmin doğru mu: büyük-küçük, boşluk ve şapka farkı yok; çekim eki (en çok 3 harf) hoş görülür */
export function tahminDogru(tahmin: string, kelime: string): boolean {
  const t = bitisik(tahmin), k = bitisik(kelime);
  if (!t || !k) return false;
  return t === k || (t.startsWith(k) && t.length - k.length <= 3 && k.length >= 4);
}

/* ------------------------------------------------------------------ yardımcılar ------------------------------------------------------------------ */

const karistir = (havuz: number[], rng: Rng) => {
  const a = [...havuz];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const anlatici = (d: TabuDurum) => { const l = d.takimlar[d.siraTakim]; return l[d.anlaticiSira[d.siraTakim] % l.length]; };
const aktifler = (d: TabuDurum): Takim[] => d.aktif || ['A', 'B'];
const takimi = (d: TabuDurum, o: string): Takim | null => aktifler(d).find((t) => d.takimlar[t]?.includes(o)) || null;
const kopya = (d: TabuDurum): TabuDurum => JSON.parse(JSON.stringify(d));

/** Her 5. kart altın: puanı iki katı */
export const altinMi = (d: { kartNo: number }) => d.kartNo > 0 && d.kartNo % 5 === 0;
function kartCek(d: TabuDurum, rng: Rng) {
  if (!d.deste.length) d.deste = karistir(d.havuz || paketHavuzu(), rng);
  d.kart = d.deste.pop()!;
  d.kartNo++;
  d.ipuclari = [];
  d.tahminler = [];
}

function kartBitir(d: TabuDurum, sonuc: 'dogru' | 'pas' | 'tabu', rng: Rng, o?: string, neden?: string): Olay[] {
  const kart = d.kart!;
  const carpan = altinMi(d) ? 2 : 1;
  const deger = (sonuc === 'dogru' ? 1 : sonuc === 'tabu' ? -1 : 0) * carpan;
  d.puan[d.siraTakim] += deger;
  d.turPuan += deger;
  d.gecmis.push({ kart, sonuc, o, neden });
  kartCek(d, rng);
  return [{ t: sonuc, o, kelime: TABU_KARTLAR[kart][0], neden, takim: d.siraTakim, ...(carpan > 1 ? { altin: true } : {}) }];
}

/** Anlatıcı turu başlatmazsa bu süre sonunda tur puansız geçer */
export const TABU_HAZIR_SURE = 30_000;

function turBitir(d: TabuDurum, simdi: number = Date.now()): Olay[] {
  const olaylar: Olay[] = [{ t: 'turBitti', takim: d.siraTakim, puan: d.turPuan }];
  d.anlaticiSira[d.siraTakim]++;
  d.tamam++;
  const l = aktifler(d);
  d.siraTakim = l[(l.indexOf(d.siraTakim) + 1) % l.length];
  d.asama = 'hazir'; d.hazirBitis = simdi + TABU_HAZIR_SURE; d.kart = null; d.bitis = null; d.ipuclari = []; d.tahminler = []; d.turPuan = 0; d.pasKalan = d.pasHak;
  if (d.tamam >= d.turSayisi * (d.ortak ? d.takimlar.A.length : aktifler(d).length)) {
    d.asama = 'bitti';
    const l = aktifler(d);
    const enCok = Math.max(...l.map((t) => d.puan[t] || 0));
    const ustler = l.filter((t) => (d.puan[t] || 0) === enCok);
    const kazanan: Takim | null = d.ortak ? (d.puan.A > 0 ? 'A' : null) : ustler.length === 1 ? ustler[0] : null;
    const hepsi = l.flatMap((t) => d.takimlar[t]);
    const ozet = l.map((t) => `${t} ${d.puan[t] || 0}`).join(' – ');
    d.sonuc = {
      neden: kazanan ? 'bitti' : 'berabere',
      kazananlar: kazanan ? d.takimlar[kazanan] : [],
      kazananTakim: kazanan || undefined,
      satirlar: hepsi.map((id) => {
        const t = takimi(d, id)!;
        return { id, puan: d.ortak ? Math.max(0, d.puan.A) : t === kazanan ? 1 : 0, kalan: 0, kazandi: t === kazanan, cezalar: [], aciklama: d.ortak ? `Ortak puan ${d.puan.A}` : ozet };
      }),
    };
    olaylar.push({ t: 'elBitti' });
  }
  return olaylar;
}

/* ------------------------------------------------------------------ motor ------------------------------------------------------------------ */

export const tabuMotor: Motor = {
  tur: 'tabu',
  min: 2,
  max: 10,

  elBaslat({ oyuncular, elNo, rng, ayar }) {
    const ucTakim = ayar?.tabuTakim === 3 && oyuncular.filter((o) => o.takim === 'C').length >= 2;
    const A = oyuncular.filter((o) => o.takim === 'A').map((o) => o.id);
    const C = ucTakim ? oyuncular.filter((o) => o.takim === 'C').map((o) => o.id) : [];
    const B = oyuncular.filter((o) => o.takim !== 'A' && !(ucTakim && o.takim === 'C')).map((o) => o.id);
    let aktif: Takim[] = ucTakim ? ['A', 'B', 'C'] : ['A', 'B'];
    const ilk = Math.floor(rng() * 1e6);
    // 2–3 kişi (ya da takımlardan biri 2 kişiden az): ortak kip — tek takım, herkes sırayla anlatır
    const ortak = oyuncular.length < 4 || aktif.some((t) => (t === 'A' ? A : t === 'B' ? B : C).length < 2);
    if (ortak) { A.splice(0, A.length, ...oyuncular.map((o) => o.id)); B.length = 0; C.length = 0; aktif = ['A']; }
    const havuz = paketHavuzu(ayar?.tabuPaketler);
    const d: TabuDurum = {
      tur: 'tabu', elNo,
      kip: ayar?.tabuKip === 'sesli' ? 'sesli' : 'yazili',
      sure: [60, 90, 120].includes(Number(ayar?.tabuSure)) ? Number(ayar!.tabuSure) : 60,
      turSayisi: ([2, 3, 4, 5].includes(Number(ayar?.tabuTur)) ? Number(ayar!.tabuTur) : 3),
      pasHak: 3,
      takimlar: { A, B, C }, aktif, ortak,
      anlaticiSira: { A: ilk % Math.max(1, A.length), B: ilk % Math.max(1, B.length), C: ilk % Math.max(1, C.length) },
      siraTakim: aktif[(elNo - 1) % aktif.length],
      tamam: 0, asama: 'hazir', havuz, deste: karistir(havuz, rng), kart: null, kartNo: 0, pasKalan: 3, bitis: null, hazirBitis: Date.now() + TABU_HAZIR_SURE,
      puan: { A: 0, B: 0, C: 0 }, turPuan: 0, ipuclari: [], tahminler: [], gecmis: [], tabuKart: -1, sonuc: null,
    };
    return d;
  },

  uygula(durum, oyuncu, hamle, rng) {
    const d0 = durum as TabuDurum;
    const h = hamle as TabuHamle & { z?: number };
    if (!h || typeof h !== 'object') return { hata: 'Geçersiz hamle.' };
    if (d0.asama === 'bitti') return { hata: 'El bitti.' };
    const d = kopya(d0);
    const simdi = typeof h.z === 'number' ? h.z : Date.now();
    const ben = takimi(d, oyuncu);
    const anlatan = anlatici(d);

    if (h.t === 'sureBitti') {
      if (d.asama === 'hazir') {
        if (d.hazirBitis == null || simdi < d.hazirBitis - 250) return { hata: 'Süre bitmedi.' };
        return { durum: d, olaylar: [{ t: 'atlandi', o: anlatan }, ...turBitir(d, simdi)] };
      }
      if (d.asama !== 'anlat' || d.bitis == null || simdi < d.bitis - 250) return { hata: 'Süre bitmedi.' };
      return { durum: d, olaylar: turBitir(d, simdi) };
    }
    if (h.t === 'atla') { // bot anlatıcı: turu puansız geç
      if (d.asama !== 'hazir' || oyuncu !== anlatan) return { hata: 'Şu an atlanamaz.' };
      return { durum: d, olaylar: [{ t: 'atlandi', o: oyuncu }, ...turBitir(d, simdi)] };
    }
    if (h.t === 'basla') {
      if (d.asama !== 'hazir') return { hata: 'Tur zaten başladı.' };
      if (oyuncu !== anlatan) return { hata: 'Turu anlatıcı başlatır.' };
      d.asama = 'anlat'; d.hazirBitis = null; d.bitis = simdi + d.sure * 1000; d.pasKalan = d.pasHak; d.turPuan = 0; d.tahminler = [];
      kartCek(d, rng);
      return { durum: d, olaylar: [{ t: 'turBasladi', o: oyuncu, takim: d.siraTakim }] };
    }
    if (d.asama !== 'anlat' || d.kart == null) return { hata: 'Tur başlamadı.' };
    if (d.bitis != null && simdi > d.bitis + 500) return { hata: 'Süre doldu.' };
    const [kelime, ...yasak] = TABU_KARTLAR[d.kart];

    switch (h.t) {
      case 'ipucu': {
        if (oyuncu !== anlatan) return { hata: 'İpucunu yalnız anlatıcı yazar.' };
        const metin = String(h.metin || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 80);
        if (!metin) return { hata: 'İpucu boş.' };
        const yakalanan = yasakBul(metin, kelime, yasak);
        if (yakalanan) return { durum: d, olaylar: kartBitir(d, 'tabu', rng, oyuncu, `“${yakalanan}” kullanıldı`) };
        d.ipuclari = [...d.ipuclari, { metin }].slice(-IPUCU_MAKS);
        return { durum: d, olaylar: [{ t: 'ipucu', o: oyuncu }] };
      }
      case 'tahmin': {
        if (ben !== d.siraTakim || oyuncu === anlatan) return { hata: 'Yalnız anlatıcının takım arkadaşları tahmin eder.' };
        const metin = String(h.metin || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 40);
        if (!metin) return { hata: 'Tahmin boş.' };
        if (h.kartNo !== undefined && h.kartNo !== d.kartNo) return { hata: 'Kart değişti; yeni karta tahmin et.' };
        const dogru = tahminDogru(metin, kelime);
        d.tahminler = [...d.tahminler, { o: oyuncu, metin, dogru }].slice(-TAHMIN_MAKS);
        if (dogru) return { durum: d, olaylar: kartBitir(d, 'dogru', rng, oyuncu) };
        return { durum: d, olaylar: [{ t: 'tahmin', o: oyuncu }] };
      }
      case 'dogru': {
        if (oyuncu !== anlatan) return { hata: 'Doğruyu anlatıcı işaretler.' };
        if (d.kip !== 'sesli') return { hata: 'Yazılı kipte doğru tahmin kendiliğinden sayılır.' };
        return { durum: d, olaylar: kartBitir(d, 'dogru', rng, oyuncu) };
      }
      case 'pas': {
        if (oyuncu !== anlatan) return { hata: 'Pas yalnız anlatıcının.' };
        if (d.pasKalan <= 0) return { hata: 'Pas hakkın bitti.' };
        d.pasKalan--;
        return { durum: d, olaylar: kartBitir(d, 'pas', rng, oyuncu) };
      }
      case 'tabu': {
        if (!ben || ben === d.siraTakim) return { hata: 'Tabu’yu karşı takım basar.' };
        if (h.kartNo !== undefined && h.kartNo !== d.kartNo) return { hata: 'Kart değişti.' };
        if (d.tabuKart === d.kartNo) return { hata: 'Bu kartta Tabu zaten basıldı.' };
        d.tabuKart = d.kartNo;
        return { durum: d, olaylar: kartBitir(d, 'tabu', rng, oyuncu, 'Karşı takım yakaladı') };
      }
      default:
        return { hata: 'Bilinmeyen hamle.' };
    }
  },

  gorunum(durum, bakan): TabuGorunum {
    const d = durum as TabuDurum;
    const anlatan = anlatici(d);
    const t = bakan ? takimi(d, bakan) : null;
    const rol: TabuGorunum['rol'] = !bakan || !t ? 'izleyici' : bakan === anlatan ? 'anlatici' : t === d.siraTakim ? 'tahminci' : 'gozcu';
    const kartGorur = d.kart != null && (rol === 'anlatici' || rol === 'gozcu' || d.asama === 'bitti');
    return {
      tur: 'tabu', asama: d.asama, kip: d.kip, rol,
      sira: d.asama === 'bitti' ? null : anlatan, anlatici: anlatan, siraTakim: d.siraTakim, takimlar: d.takimlar,
      kart: kartGorur ? TABU_KARTLAR[d.kart!] as unknown as string[] : null, kartNo: d.kartNo, altin: d.kart != null && altinMi(d),
      pasKalan: d.pasKalan, pasHak: d.pasHak, bitis: d.bitis, hazirBitis: d.asama === 'hazir' ? d.hazirBitis ?? null : null, sure: d.sure, puan: d.puan, turPuan: d.turPuan,
      aktif: aktifler(d), ortak: !!d.ortak, tur_: Math.floor(d.tamam / (d.ortak ? d.takimlar.A.length : aktifler(d).length)) + 1, turSayisi: d.turSayisi,
      ipuclari: d.ipuclari.map((x) => x.metin), tahminler: d.tahminler,
      // Geçmişteki kelimeler herkese açık (kart artık oyunda değil)
      gecmis: d.gecmis.slice(-8).map((g) => ({ kelime: TABU_KARTLAR[g.kart][0], sonuc: g.sonuc, o: g.o, neden: g.neden })),
      tabuBasildi: d.tabuKart === d.kartNo,
    };
  },

  botHamle(durum, bot) {
    const d = durum as TabuDurum;
    if (d.asama === 'hazir' && anlatici(d) === bot) return { t: 'atla' };
    return null;
  },

  sonuc(durum) { return (durum as TabuDurum).sonuc; },
  sureSonu(durum) { const d = durum as TabuDurum; return d.asama === 'anlat' ? d.bitis : d.asama === 'hazir' ? d.hazirBitis ?? null : null; },
  saatKaydir(durum, ms) { const d = kopya(durum as TabuDurum); if (d.bitis != null) d.bitis += ms; if (d.hazirBitis != null) d.hazirBitis += ms; return d; },
};
