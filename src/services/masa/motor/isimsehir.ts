/**
 * İsim Şehir — saf kural motoru (2–10 oyuncu, yalnız gerçek oyuncular).
 *  1) Yazma: harf açıklanır; herkes seçili kategorilere o harfle başlayan bir kelime yazar (90 sn).
 *     Bütün kutuları dolduran "Bitti!" diyebilir: herkese 10 sn kalır (bir kez).
 *  2) İtiraz (25 sn): bütün cevaplar açılır. Şehir (81 il) ve Ülke listeyle kendiliğinden denetlenir; diğerlerine
 *     oyuncular itiraz eder — sahibi dışındaki oyuncuların yarısından çoğu itiraz ederse cevap geçersiz.
 *  3) Puan (kategori başına): o kategoride tek geçerli cevap 20 · başkasıyla aynı olmayan 10 · aynı olan 5 · geçersiz/boş 0.
 *  "Bitti!" riski: diyenin bütün cevapları geçerliyse +15, biri bile geçersizse −10.
 *  Tur sayısı dolunca el biter, en çok puan kazanır.
 */
import type { ElSonuc, IsimGorunum, IsimHamle, Motor, Olay, Rng } from '../tipler';
import { ILLER, IL_ES, ULKELER } from './isimListeler';
import { katla } from './cizbil';

export const ISIM_KATEGORI: Record<string, string> = {
  isim: 'İsim', sehir: 'Şehir (il)', ulke: 'Ülke', hayvan: 'Hayvan', bitki: 'Bitki', esya: 'Eşya', meslek: 'Meslek', yemek: 'Yemek',
};
export const VARSAYILAN_KAT = ['isim', 'sehir', 'ulke', 'hayvan', 'bitki', 'esya'];
const HARFLER = 'ABCÇDEFGHIİKLMNOÖPRSŞTUÜVYZ'.split('');
const SURE = { yaz: 90_000, bitti: 10_000, itiraz: 25_000, goster: 7_000 };
const BITTI_ODUL = 15, BITTI_CEZA = 10;

const katlanmis = (s: unknown) => katla(String(s ?? '')).replace(/[^a-z0-9]/g, '');
const IL_SET = new Set([...ILLER.map(katlanmis), ...Object.keys(IL_ES)]);
const ULKE_SET = new Set(ULKELER.map(katlanmis));
/** İlk harf, kategori eşleşmesiyle aynı katlamayla (İ/I, Ş/S… klavye farkı sorun olmasın) */
const ilk = (s: string) => katla(s.trim().charAt(0));

export interface IsimSatir { o: string; kat: string; metin: string; gecerli: boolean; puan: number; neden?: string }
export interface IsimDurum {
  tur: 'isimsehir';
  elNo: number;
  oyuncular: string[];
  kategoriler: string[];
  turSayisi: number;
  no: number;
  harf: string;
  kullanilanHarf: string[];
  asama: 'yaz' | 'itiraz' | 'goster' | 'bitti';
  bitis: number;
  bittiDiyen: string | null;
  /** Bu turdaki "Bitti!" riski sonucu */
  bittiSonuc?: { o: string; puan: number } | null;
  cevaplar: Record<string, Record<string, string>>;
  itirazlar: Record<string, string[]>;
  tablo: IsimSatir[];
  puan: Record<string, number>;
  sonuc: ElSonuc | null;
}

const kopya = (d: IsimDurum): IsimDurum => JSON.parse(JSON.stringify(d));

/** Listeyle denetim: şehir/ülke için kesin, diğerlerinde null (itiraza açık) */
export function listeDenetim(kat: string, metin: string): boolean | null {
  if (kat === 'sehir') return IL_SET.has(katlanmis(metin));
  if (kat === 'ulke') return ULKE_SET.has(katlanmis(metin));
  return null;
}
/** Kendiliğinden geçersizlik nedeni (boş, harf uymuyor, çok kısa, listede yok) */
export function otoNeden(kat: string, metin: string, harf: string): string | null {
  const m = String(metin ?? '').trim();
  if (!m) return 'boş';
  if (ilk(m) !== katla(harf)) return `“${harf}” ile başlamıyor`;
  if (katlanmis(m).length < 2) return 'çok kısa';
  if (listeDenetim(kat, m) === false) return kat === 'sehir' ? 'il listesinde yok' : 'ülke listesinde yok';
  return null;
}

function harfSec(d: IsimDurum, rng: Rng) {
  const l = HARFLER.filter((h) => !d.kullanilanHarf.includes(h));
  d.harf = (l.length ? l : HARFLER)[Math.floor(rng() * (l.length || HARFLER.length))];
  d.kullanilanHarf.push(d.harf);
}
function turAc(d: IsimDurum, simdi: number, rng: Rng) {
  harfSec(d, rng);
  d.asama = 'yaz'; d.bitis = simdi + SURE.yaz; d.bittiDiyen = null; d.cevaplar = {}; d.itirazlar = {}; d.tablo = [];
}

/** Bir oyuncunun cevabı geçersiz mi (oto ya da itiraz çoğunluğu) */
function gecersizMi(d: IsimDurum, o: string, kat: string): string | null {
  const metin = d.cevaplar[o]?.[kat] || '';
  const oto = otoNeden(kat, metin, d.harf);
  if (oto) return oto;
  if (listeDenetim(kat, metin) === true) return null;
  const itiraz = d.itirazlar[`${o}|${kat}`]?.length || 0;
  const digerleri = d.oyuncular.length - 1;
  return digerleri > 0 && itiraz > digerleri / 2 ? 'itirazla geçersiz' : null;
}

function puanla(d: IsimDurum): Olay[] {
  const tablo: IsimSatir[] = [];
  for (const kat of d.kategoriler) {
    const gecerli = d.oyuncular.filter((o) => !gecersizMi(d, o, kat));
    const sayac: Record<string, number> = {};
    for (const o of gecerli) { const k = katlanmis(d.cevaplar[o][kat]); sayac[k] = (sayac[k] || 0) + 1; }
    for (const o of d.oyuncular) {
      const metin = d.cevaplar[o]?.[kat] || '';
      const neden = gecersizMi(d, o, kat);
      const puan = neden ? 0 : gecerli.length === 1 ? 20 : sayac[katlanmis(metin)] > 1 ? 5 : 10;
      tablo.push({ o, kat, metin, gecerli: !neden, puan, neden: neden || undefined });
      d.puan[o] = (d.puan[o] || 0) + puan;
    }
  }
  d.tablo = tablo;
  d.bittiSonuc = null;
  if (d.bittiDiyen) {
    const o = d.bittiDiyen, temiz = d.kategoriler.every((k) => !gecersizMi(d, o, k));
    const p = temiz ? BITTI_ODUL : -BITTI_CEZA;
    d.puan[o] = (d.puan[o] || 0) + p;
    d.bittiSonuc = { o, puan: p };
  }
  return [{ t: 'puanlandi' }];
}

function ilerle(d: IsimDurum, simdi: number, rng: Rng): Olay[] {
  d.no++;
  if (d.no >= d.turSayisi) {
    d.asama = 'bitti';
    const enCok = Math.max(...d.oyuncular.map((o) => d.puan[o] || 0));
    const kazananlar = enCok > 0 ? d.oyuncular.filter((o) => (d.puan[o] || 0) === enCok) : [];
    d.sonuc = {
      neden: kazananlar.length ? 'bitti' : 'berabere', kazananlar,
      satirlar: d.oyuncular.map((o) => ({ id: o, puan: d.puan[o] || 0, kalan: 0, kazandi: kazananlar.includes(o), cezalar: [], aciklama: `${d.puan[o] || 0} puan` })),
    };
    return [{ t: 'elBitti' }];
  }
  turAc(d, simdi, rng);
  return [{ t: 'yeniHarf', harf: d.harf }];
}

export const isimsehirMotor: Motor = {
  tur: 'isimsehir',
  min: 2,
  max: 10,

  elBaslat({ oyuncular, elNo, rng, ayar }) {
    const ids = oyuncular.map((o) => o.id);
    const kat = Array.isArray(ayar?.isimKategori) ? (ayar!.isimKategori as string[]).filter((k) => typeof k === 'string' && Object.hasOwn(ISIM_KATEGORI, k)) : [];
    const d: IsimDurum = {
      tur: 'isimsehir', elNo, oyuncular: ids, kategoriler: kat.length >= 3 ? kat : VARSAYILAN_KAT,
      turSayisi: [3, 5, 7].includes(Number(ayar?.isimTur)) ? Number(ayar!.isimTur) : 5,
      no: 0, harf: 'A', kullanilanHarf: [], asama: 'yaz', bitis: 0, bittiDiyen: null, cevaplar: {}, itirazlar: {}, tablo: [],
      puan: Object.fromEntries(ids.map((o) => [o, 0])), sonuc: null,
    };
    turAc(d, Date.now(), rng);
    return d;
  },

  uygula(durum, oyuncu, hamle, rng) {
    const d0 = durum as IsimDurum;
    const h = hamle as IsimHamle & { z?: number };
    if (!h || typeof h !== 'object') return { hata: 'Geçersiz hamle.' };
    if (d0.asama === 'bitti') return { hata: 'El bitti.' };
    const d = kopya(d0);
    const simdi = typeof h.z === 'number' ? h.z : Date.now();
    switch (h.t) {
      case 'sureBitti': {
        if (simdi < d.bitis - 250) return { hata: 'Süre bitmedi.' };
        if (d.asama === 'yaz') { d.asama = 'itiraz'; d.bitis = simdi + SURE.itiraz; return { durum: d, olaylar: [{ t: 'itirazBasladi' }] }; }
        if (d.asama === 'itiraz') { const o = puanla(d); d.asama = 'goster'; d.bitis = simdi + SURE.goster; return { durum: d, olaylar: o }; }
        return { durum: d, olaylar: ilerle(d, simdi, rng) };
      }
      case 'yaz': {
        if (d.asama !== 'yaz') return { hata: 'Yazma süresi bitti.' };
        if (!d.oyuncular.includes(oyuncu)) return { hata: 'İzleyiciler yazamaz.' };
        if (simdi > d.bitis + 1500) return { hata: 'Süre doldu.' };
        const c: Record<string, string> = {};
        for (const k of d.kategoriler) c[k] = String((h.cevaplar as Record<string, unknown>)?.[k] ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 30);
        d.cevaplar[oyuncu] = c;
        return { durum: d, olaylar: [] };
      }
      case 'bitti': {
        if (d.asama !== 'yaz') return { hata: 'Yazma süresi bitti.' };
        if (d.bittiDiyen) return { hata: 'Biri zaten “Bitti!” dedi; kalan sürede yazmayı bitir.' };
        const c = d.cevaplar[oyuncu];
        if (!c || d.kategoriler.some((k) => !c[k])) return { hata: 'Önce bütün kutuları doldur.' };
        d.bittiDiyen = oyuncu; d.bitis = Math.min(d.bitis, simdi + SURE.bitti);
        return { durum: d, olaylar: [{ t: 'bittiDedi', o: oyuncu }] };
      }
      case 'itiraz': {
        if (d.asama !== 'itiraz') return { hata: 'İtiraz zamanı değil.' };
        const hedef = String(h.hedef), kat = String(h.kat);
        if (!d.oyuncular.includes(oyuncu) || hedef === oyuncu || !d.oyuncular.includes(hedef) || !d.kategoriler.includes(kat)) return { hata: 'Geçersiz itiraz.' };
        if (listeDenetim(kat, d.cevaplar[hedef]?.[kat] || '') !== null) return { hata: 'Bu kategori listeyle denetlenir.' };
        const a = `${hedef}|${kat}`;
        const l = d.itirazlar[a] || [];
        d.itirazlar[a] = l.includes(oyuncu) ? l.filter((x) => x !== oyuncu) : [...l, oyuncu];
        return { durum: d, olaylar: [] };
      }
      default:
        return { hata: 'Bilinmeyen hamle.' };
    }
  },

  gorunum(durum, bakan): IsimGorunum {
    const d = durum as IsimDurum;
    const acik = d.asama !== 'yaz';
    return {
      tur: 'isimsehir', asama: d.asama, sira: d.asama === 'bitti' ? null : d.oyuncular[0], oyuncular: d.oyuncular,
      harf: d.harf, no: d.no + 1, turSayisi: d.turSayisi,
      kategoriler: d.kategoriler.map((k) => ({ id: k, ad: ISIM_KATEGORI[k], liste: k === 'sehir' || k === 'ulke' })),
      bitis: d.bitis, bittiDiyen: d.bittiDiyen,
      benim: bakan ? d.cevaplar[bakan] || null : null,
      dolduran: d.oyuncular.filter((o) => d.cevaplar[o] && d.kategoriler.every((k) => d.cevaplar[o][k])),
      // Yazma bitince herkesin cevabı + otomatik denetim + itiraz sayıları
      cevaplar: acik ? d.oyuncular.map((o) => ({ o, satir: d.kategoriler.map((k) => {
        const metin = d.cevaplar[o]?.[k] || '';
        return { kat: k, metin, oto: otoNeden(k, metin, d.harf), liste: listeDenetim(k, metin) === true, itiraz: d.itirazlar[`${o}|${k}`]?.length || 0, benItiraz: !!bakan && !!d.itirazlar[`${o}|${k}`]?.includes(bakan) };
      }) })) : null,
      tablo: d.asama === 'goster' || d.asama === 'bitti' ? d.tablo : null,
      bittiSonuc: d.asama === 'goster' || d.asama === 'bitti' ? d.bittiSonuc || null : null,
      puan: d.puan,
    };
  },
  botHamle() { return null; },
  sonuc(durum) { return (durum as IsimDurum).sonuc; },
  sureSonu(durum) { const d = durum as IsimDurum; return d.asama === 'bitti' ? null : d.bitis; },
  saatKaydir(durum, ms) { const d = kopya(durum as IsimDurum); d.bitis += ms; return d; },
};
