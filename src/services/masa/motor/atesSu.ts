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
import { ANA_IDLER, bolumBilgi, bolumSira, eskiBolumId, yanMi } from './atesSuBolumler';
import { BOLUM_IKSIRLERI, CAN_YERINE_PARA, HARITA_IKSIRLERI, envanterdenDus, envantereEkle, IKSIR_EN_COK, sandikAc, sandikIyilestir, TARIFLER, yapilabilir, type Envanter, type Ganimet, type SandikTuru } from './atesSuSimya';
import { BOLGELER, bolgeBasi, bolumDuragi, durakBolgesi, CAN_BAS, CAN_EN_COK, DURAKLAR, durakAcikMi, durakBul, dukkandaMi, ILK_DURAK, SON_DURAK, TECHIZAT } from './atesSuHarita';

/** Hikâye haritası ilerlemesi (eski kayıtlarda yok: `ilerlemeAl` varsayılanla tamamlar) */
export interface AtesSuIlerleme {
  durak: string;
  bitti: string[];
  para: number;
  can: number;
  /** isteğe bağlı can kipi: açıkken ölüm can götürür, can bitince bölge başına dönülür */
  canKipi: boolean;
  techizat: string[];
  parca: number;
  /** simya malzemeleri (eski kayıtlarda yok) */
  envanter?: Envanter;
  /** tezgâhta yapılmış, saklanan iksirler (eski kayıtlarda yok) */
  iksirler?: Record<string, number>;
  /** yoncası alınmış bölümlerin kimlikleri (her bölümün yoncası bir kez sayılır; v1 kayıtlarda sayısal indis — `durumAl` çevirir) */
  yoncalar?: string[];
  /** bu bölüm için hazırlanmış (içilmiş) iksirler: 'tasDeri' bir ölümü önler, 'sesFisegi' Işıltı'yı sürekli rehber yapar */
  hazir?: string[];
  /** Altın Yonca içildi: sıradaki sandık altın olur */
  altinSandik?: boolean;
  /** son ilk-bitiriş ödülü (açılır bildirim ve ödül sahneleri için; `durak` tekildir, bir durağın ödülü bir kez gelir) */
  sonOdul?: AtesSuSonOdul;
}

/** Bir durağın ilk bitirişinde kazanılanlar (sandık içeriği dâhil, toplanmış) */
export interface AtesSuSonOdul { durak: string; para: number; can: number; parca: number; techizat?: string; sandik?: SandikTuru; malzeme: Envanter }

export interface AtesSuDurum {
  tur: 'atessu';
  elNo: number;
  oyuncular: [string, string];
  botlar: string[];
  /** oynanan bölümün kimliği (v1 kayıtlarda BOLUMLER indisi — `durumAl` çevirir) */
  bolum: string;
  acik: number;
  deneme: number;
  olum: number;
  sonOlum: AtesSuGorunum['sonOlum'];
  /** bölüm kimliğine göre en iyi sonuç (v1 kayıtlarda indisli dizi) */
  sonuclar: Record<string, AtesSuSonuc>;
  sonuc: ElSonuc | null;
  ilerleme?: AtesSuIlerleme;
}

export interface AtesSuSonuc { elmas: number; sure: number }

/**
 * Eski (v1) kayıt uyumu: bölüm sayısal indisken (durum.bolum, sonuclar dizisi, ilerleme.yoncalar) kimliğe çevirir.
 * Zaten v2 olan durumu olduğu gibi döndürür (girdi değiştirilmez).
 */
export function durumAl(d: AtesSuDurum): AtesSuDurum {
  const v = d as unknown as { bolum: unknown; sonuclar: unknown };
  const yon = d.ilerleme?.yoncalar as unknown[] | undefined;
  const eskiYonca = !!yon?.some((x) => typeof x !== 'string');
  if (typeof v.bolum === 'string' && !Array.isArray(v.sonuclar) && !eskiYonca) return d;
  const sonuclar: Record<string, AtesSuSonuc> = {};
  if (Array.isArray(v.sonuclar)) (v.sonuclar as (AtesSuSonuc | null)[]).forEach((s, i) => { const id = eskiBolumId(i); if (s && id) sonuclar[id] = s; });
  else Object.assign(sonuclar, v.sonuclar);
  const y: AtesSuDurum = { ...d, bolum: eskiBolumId(v.bolum) ?? ANA_IDLER[0], sonuclar };
  if (d.ilerleme && eskiYonca) y.ilerleme = { ...d.ilerleme, yoncalar: [...new Set(yon!.map(eskiBolumId).filter((x): x is string => !!x))] };
  return y;
}

export const ilerlemeAl = (d0: AtesSuDurum): AtesSuIlerleme => {
  const d = durumAl(d0);
  return d.ilerleme ? { ...d.ilerleme, envanter: d.ilerleme.envanter || {}, iksirler: d.ilerleme.iksirler || {}, yoncalar: d.ilerleme.yoncalar || [], hazir: d.ilerleme.hazir || [] } : { durak: bolumDuragi(d.bolum)?.id || ILK_DURAK, bitti: DURAKLAR.filter((k) => d.sonuclar[k.bolum]).map((k) => k.id), para: 0, can: CAN_BAS, canKipi: false, techizat: [], parca: 0, envanter: {}, iksirler: {}, yoncalar: [], hazir: [] };
};
export const toplamElmas = (d: AtesSuDurum) => Object.values(d.sonuclar).reduce((t, s) => t + (s?.elmas || 0), 0);
/** Eski `acik` alanı (bölüm seçici): açık durakların en büyük bölümü */
const acikBolum = (d: AtesSuDurum, il: AtesSuIlerleme) =>
  DURAKLAR.filter((k) => durakAcikMi(k, { bitti: il.bitti, elmas: toplamElmas(d) })).reduce((m, k) => Math.max(m, bolumSira(k.bolum)), 0);

const sayi = (v: unknown, a: number, b: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, Math.round(v * 1000) / 1000)) : 0);
const tamsayi = (v: unknown) => (Number.isInteger(v) ? (v as number) : -1);
/** hamledeki bölüm (kimlik; eski istemciden gelen sayısal indis de çevrilir) */
const bolumAl = (v: unknown) => eskiBolumId(v);
/** yan bölüm teması → açılması için bitmiş olması gereken bölge */
const YAN_BOLGE: Record<string, string> = { orman: 'orman', kuru: 'vadi', magara: 'magara' };
/** yan bölüm açık mı: temasının bölgesinden en az bir durak bitmiş olmalı */
export const yanAcikMi = (id: string, bitti: string[]): boolean => {
  const b = bolumBilgi(id);
  if (!b || !yanMi(id)) return false;
  const bolge = BOLGELER.find((k) => k.id === YAN_BOLGE[b.tema || 'orman']);
  return !!bolge && bolge.duraklar.some((k) => bitti.includes(k.id));
};
/** yan bölümün ilk bitiriş parası */
export const yanPara = (zorluk = 3) => 5 * zorluk;

function sonuclandir(d: AtesSuDurum): ElSonuc {
  const elmas = toplamElmas(d);
  return {
    neden: 'bitti', kazananlar: [...d.oyuncular],
    satirlar: d.oyuncular.map((id) => ({ id, puan: elmas, kalan: 0, kazandi: true, cezalar: [], dokum: `${ANA_IDLER.length} bölüm · ${elmas} elmas · ${d.olum} deneme` })),
  };
}

export const atesSuMotor: Motor = {
  tur: 'atessu', min: 2, max: 2,

  elBaslat({ oyuncular, elNo }) {
    const d: AtesSuDurum = {
      tur: 'atessu', elNo, oyuncular: [oyuncular[0].id, oyuncular[1].id], botlar: oyuncular.filter((o) => o.bot).map((o) => o.id),
      bolum: ANA_IDLER[0], acik: 0, deneme: 0, olum: 0, sonOlum: null, sonuclar: {}, sonuc: null,
    };
    d.ilerleme = ilerlemeAl(d);
    return d;
  },

  uygula(durum, oyuncu, hamle, rastgele = Math.random) {
    const d = durumAl(durum as AtesSuDurum), h = hamle as { t?: string; techizat?: unknown; tarif?: unknown; yonca?: unknown; iksir?: unknown; bolum?: unknown; durak?: unknown; acik?: unknown; deneme?: unknown; elmas?: unknown; sure?: unknown; kim?: unknown; neden?: unknown };
    if (!d.oyuncular.includes(oyuncu)) return { hata: 'Bu masada oyuncu değilsin.' };
    if (d.sonuc) return { hata: 'Oyun bitti.' };
    const olaylar: Olay[] = [];
    switch (h?.t) {
      case 'gec': {
        if (bolumAl(h.bolum) !== d.bolum) return { durum: d, olaylar }; // eski/yinelenen bildirim: yok say
        const sonuclar = { ...d.sonuclar }, bolum = bolumBilgi(d.bolum)!; // hafif dizin: istemcide gövde yüklü olmasa da
        // istemci bildirimi: elmas bölümdeki gerçek elmas sayısıyla, süre makul bir alt sınırla sınırlanır
        const elmasSay = bolum.elmas;
        // geçersiz süre (sayı değil) en kötü süre sayılır: `sayi` 0 döndürür, 0 sn rekor olmasın
        const yeni = { elmas: Math.max(0, Math.min(elmasSay, tamsayi(h.elmas))), sure: typeof h.sure === 'number' && Number.isFinite(h.sure) ? sayi(h.sure, 3, 36000) : 36000 };
        const eski = sonuclar[d.bolum];
        sonuclar[d.bolum] = !eski || yeni.elmas > eski.elmas || (yeni.elmas === eski.elmas && yeni.sure < eski.sure) ? yeni : eski;
        const il = ilerlemeAl(d);
        const durak = durakBul(il.durak)?.bolum === d.bolum ? durakBul(il.durak)! : bolumDuragi(d.bolum);
        const yeniIl: AtesSuIlerleme = { ...il, bitti: il.bitti.slice(), techizat: il.techizat.slice(), hazir: [] }; // bölüm bitti: hazır iksirlerin etkisi biter
        // yonca: yalnız bölümde yonca varsa kabul; her bölümün yoncası bir kez envantere girer
        const yonca = h.yonca === true && !!bolum.yonca;
        if (yonca && !(il.yoncalar || []).includes(d.bolum)) {
          yeniIl.yoncalar = [...(il.yoncalar || []), d.bolum];
          yeniIl.envanter = envantereEkle(yeniIl.envanter || {}, { yonca: 1 });
          olaylar.push({ t: 'yonca', bolum: d.bolum } as unknown as Olay);
        }
        if (yanMi(d.bolum) && !eski) {
          const para = yanPara(bolum.zorluk);
          yeniIl.para += para;
          yeniIl.sonOdul = { durak: d.bolum, para, can: 0, parca: 0, malzeme: {} };
        }
        if (durak && !yanMi(d.bolum) && !yeniIl.bitti.includes(durak.id)) {
          yeniIl.bitti.push(durak.id); // ödül yalnız ilk bitirişte
          const o = durak.odul || {};
          yeniIl.para += o.para || 0;
          yeniIl.parca += o.parca || 0;
          if (o.can) yeniIl.can = Math.min(CAN_EN_COK, yeniIl.can + o.can);
          if (o.techizat && TECHIZAT[o.techizat] && !yeniIl.techizat.includes(o.techizat)) yeniIl.techizat.push(o.techizat);
          const techizatYeni = !!o.techizat && TECHIZAT[o.techizat] && !il.techizat.includes(o.techizat);
          let ganimet: Ganimet | undefined, sandikTuru: SandikTuru | undefined;
          if (o.sandik) { // sandık sunucuda açılır: gidilen bölgelerin malzemeleri çıkar
            const bi = BOLGELER.findIndex((b) => b.id === durakBolgesi(durak.id)?.id);
            sandikTuru = yeniIl.altinSandik ? 'altin' : yonca ? sandikIyilestir(o.sandik) : o.sandik;
            ganimet = sandikAc(sandikTuru, BOLGELER.slice(0, bi + 1).map((b) => b.id), rastgele);
            yeniIl.altinSandik = false;
            yeniIl.para += ganimet.para;
            if (ganimet.can) yeniIl.can = Math.min(CAN_EN_COK, yeniIl.can + ganimet.can);
            yeniIl.envanter = envantereEkle(yeniIl.envanter || {}, ganimet.malzeme);
          }
          yeniIl.sonOdul = {
            durak: durak.id, para: (o.para || 0) + (ganimet?.para || 0), can: yeniIl.can - il.can, parca: o.parca || 0,
            ...(techizatYeni ? { techizat: o.techizat } : {}), ...(sandikTuru ? { sandik: sandikTuru } : {}), malzeme: { ...(ganimet?.malzeme || {}) },
          };
          olaylar.push({ t: 'odul', durak: durak.id, odul: o, ganimet } as unknown as Olay);
        }
        // sıradaki: açık ve bitmemiş ilk ana yol (eğitim/hikâye) durağı; yan durak bitince de ana yola dönülür
        const hedef = DURAKLAR.find((k) => k.tur !== 'yan' && !yeniIl.bitti.includes(k.id) && durakAcikMi(k, { bitti: yeniIl.bitti, elmas: toplamElmas({ ...d, sonuclar }) }));
        if (hedef) yeniIl.durak = hedef.id;
        const y: AtesSuDurum = { ...d, sonuclar, ilerleme: yeniIl, bolum: hedef ? hedef.bolum : d.bolum, deneme: d.deneme + 1, sonOlum: null };
        y.acik = Math.max(d.acik, acikBolum(y, yeniIl));
        olaylar.push({ t: 'bolum', bolum: d.bolum } as unknown as Olay);
        if (yeniIl.bitti.includes(SON_DURAK)) { y.sonuc = sonuclandir(y); olaylar.push({ t: 'elBitti' }); }
        return { durum: y, olaylar };
      }
      case 'oldu': {
        if (bolumAl(h.bolum) !== d.bolum || tamsayi(h.deneme) !== d.deneme) return { durum: d, olaylar };
        const kim = h.kim === 'su' ? 'su' : 'ates', neden = h.neden === 'lav' || h.neden === 'su' || h.neden === 'diken' || h.neden === 'bocek' || h.neden === 'canavar' || h.neden === 'bag' ? h.neden : 'zehir';
        olaylar.push({ t: 'oldu', o: oyuncu } as unknown as Olay);
        const y: AtesSuDurum = { ...d, deneme: d.deneme + 1, olum: d.olum + 1, sonOlum: { kim, neden } };
        const il = ilerlemeAl(d);
        if (il.canKipi) {
          if (il.can > 1) y.ilerleme = { ...il, can: il.can - 1 };
          else { // can bitti: canlar dolar, bölgenin başına dönülür
            const bas = bolgeBasi(il.durak);
            y.ilerleme = { ...il, can: CAN_BAS, durak: bas.id };
            y.bolum = bas.bolum;
            olaylar.push({ t: 'canBitti', durak: bas.id } as unknown as Olay);
          }
        }
        return { durum: y, olaylar };
      }
      case 'bastan':
        return { durum: { ...d, deneme: d.deneme + 1, sonOlum: null }, olaylar };
      case 'sec': {
        const il = ilerlemeAl(d);
        const durak = typeof h.durak === 'string' ? durakBul(h.durak) : bolumDuragi(bolumAl(h.bolum) ?? '');
        if (!durak) return { hata: 'Böyle bir durak yok.' };
        if (!durakAcikMi(durak, { bitti: il.bitti, elmas: toplamElmas(d) })) return { hata: 'Bu bölüm henüz açılmadı.' };
        return { durum: { ...d, bolum: durak.bolum, ilerleme: { ...il, durak: durak.id, hazir: durak.bolum === d.bolum ? il.hazir : [] }, deneme: d.deneme + 1, sonOlum: null }, olaylar };
      }
      case 'yan': {
        const il = ilerlemeAl(d), id = typeof h.bolum === 'string' ? h.bolum : '';
        if (!yanMi(id)) return { hata: 'Böyle bir yan bölüm yok.' };
        if (!yanAcikMi(id, il.bitti)) return { hata: 'Bu yan bölüm henüz açılmadı.' };
        return { durum: { ...d, bolum: id, ilerleme: { ...il, hazir: [] }, deneme: d.deneme + 1, sonOlum: null }, olaylar };
      }
      case 'iksir': { // simya tezgâhı: harita ekranında, bölüm dışında
        const il = ilerlemeAl(d);
        const tarif = typeof h.tarif === 'string' && Object.hasOwn(TARIFLER, h.tarif) ? TARIFLER[h.tarif] : null;
        if (!tarif) return { hata: 'Böyle bir tarif yok.' };
        const env = il.envanter || {}, iks = { ...(il.iksirler || {}) };
        if (!yapilabilir(tarif, env)) return { hata: 'Malzeme yetmiyor.' };
        const y: AtesSuIlerleme = { ...il, envanter: envanterdenDus(env, tarif.girdi), iksirler: iks };
        if ('can' in tarif.cikti) {
          if (!il.canKipi) y.para += CAN_YERINE_PARA; // can kipi kapalıyken can iksiri paraya döner
          else if (il.can >= CAN_EN_COK) return { hata: 'Canlar zaten dolu.' };
          else y.can = Math.min(CAN_EN_COK, il.can + tarif.cikti.can);
        } else {
          if ((iks[tarif.cikti.iksir] || 0) >= IKSIR_EN_COK) return { hata: 'Bu iksirden yeterince var.' };
          iks[tarif.cikti.iksir] = (iks[tarif.cikti.iksir] || 0) + 1;
        }
        olaylar.push({ t: 'iksir', tarif: tarif.id } as unknown as Olay);
        return { durum: { ...d, ilerleme: y }, olaylar };
      }
      case 'iksirKullan': { // saklı iksiri bu bölüm için hazırla (içmek)
        const il = ilerlemeAl(d), id = typeof h.iksir === 'string' ? h.iksir : '';
        const iks = il.iksirler || {}, hazir = il.hazir || [];
        if (!(BOLUM_IKSIRLERI.includes(id) || HARITA_IKSIRLERI.includes(id)) || !(iks[id] > 0)) return { hata: 'Bu iksir yok.' };
        if (hazir.includes(id) || (id === 'altinYonca' && il.altinSandik)) return { hata: 'Bu iksir zaten etkin.' };
        const yeniIks = { ...iks, [id]: iks[id] - 1 };
        if (!yeniIks[id]) delete yeniIks[id];
        olaylar.push({ t: 'iksirKullan', iksir: id } as unknown as Olay);
        if (id === 'altinYonca') return { durum: { ...d, ilerleme: { ...il, iksirler: yeniIks, altinSandik: true } }, olaylar };
        return { durum: { ...d, ilerleme: { ...il, iksirler: yeniIks, hazir: [...hazir, id] } }, olaylar };
      }
      case 'kalkan': { // Taş Deri bir ölümü emdi (istemci karakteri son güvenli yerde diriltti)
        const il = ilerlemeAl(d);
        if (bolumAl(h.bolum) !== d.bolum || !(il.hazir || []).includes('tasDeri')) return { durum: d, olaylar };
        olaylar.push({ t: 'kalkan', o: oyuncu } as unknown as Olay);
        return { durum: { ...d, ilerleme: { ...il, hazir: (il.hazir || []).filter((x) => x !== 'tasDeri') } }, olaylar };
      }
      case 'tuket': { // tek kullanımlık bölüm iksiri bölümde harcandı (Dönüşüm, Pelerin, Arınma)
        const il = ilerlemeAl(d), id = typeof h.iksir === 'string' ? h.iksir : '';
        if (bolumAl(h.bolum) !== d.bolum || !(il.hazir || []).includes(id) || !['donusum', 'golgePelerini', 'arinma'].includes(id)) return { durum: d, olaylar };
        olaylar.push({ t: 'tuket', iksir: id, o: oyuncu } as unknown as Olay);
        return { durum: { ...d, ilerleme: { ...il, hazir: (il.hazir || []).filter((x) => x !== id) } }, olaylar };
      }
      case 'satinAl': { // teçhizat dükkânı: fiyat ve bölge denetimi burada; istemci yalnız ne alınacağını söyler
        const il = ilerlemeAl(d), id = typeof h.techizat === 'string' ? h.techizat : '';
        if (!Object.hasOwn(TECHIZAT, id)) return { hata: 'Böyle bir teçhizat yok.' };
        if (il.techizat.includes(id)) return { hata: 'Bu teçhizat zaten sende.' };
        if (!dukkandaMi(id, il)) return { hata: 'Bu teçhizat ileriki bir bölgenin dükkânında.' };
        const fiyat = TECHIZAT[id].fiyat;
        if (il.para < fiyat) return { hata: 'Para yetmiyor.' };
        olaylar.push({ t: 'satinAl', techizat: id } as unknown as Olay);
        return { durum: { ...d, ilerleme: { ...il, para: il.para - fiyat, techizat: [...il.techizat, id] } }, olaylar };
      }
      case 'hepsiniAc': { // geliştirici/sınama: son durak dışında bütün duraklar bitmiş, elmas eşikleri aşılmış, bol para (sunucu yalnız sınama kimliğinden geçirir)
        if ((h as { gelistirici?: unknown }).gelistirici !== true) return { hata: 'Geçersiz hamle.' };
        const il = ilerlemeAl(d), sonuclar = { ...d.sonuclar };
        const bitti = DURAKLAR.filter((k) => k.id !== SON_DURAK).map((k) => k.id);
        for (const k of DURAKLAR) if (k.id !== SON_DURAK && !sonuclar[k.bolum]) sonuclar[k.bolum] = { elmas: bolumBilgi(k.bolum)?.elmas ?? 0, sure: 36000 };
        const y: AtesSuDurum = { ...d, sonuclar, ilerleme: { ...il, bitti, para: Math.max(il.para, 9999) } };
        y.acik = Math.max(d.acik, acikBolum(y, y.ilerleme!));
        return { durum: y, olaylar };
      }
      case 'canKipi': {
        const il = ilerlemeAl(d);
        return { durum: { ...d, ilerleme: { ...il, canKipi: !!h.acik, can: il.canKipi === !!h.acik ? il.can : CAN_BAS } }, olaylar };
      }
    }
    return { hata: 'Geçersiz hamle.' };
  },

  gorunum(durum, bakan) {
    const d = durumAl(durum as AtesSuDurum);
    const ev = d.oyuncular.find((o) => !d.botlar.includes(o)) || d.oyuncular[0];
    const g: AtesSuGorunum = {
      tur: 'atessu', elNo: d.elNo, oyuncular: d.oyuncular,
      kim: bakan === d.oyuncular[0] ? 'ates' : bakan === d.oyuncular[1] ? 'su' : null,
      sira: '', yerel: d.botlar.length > 0, ev, bolum: d.bolum, acik: d.acik, deneme: d.deneme, olum: d.olum, sonOlum: d.sonOlum,
      sonuclar: d.sonuclar, bitti: !!d.sonuc,
      harita: (({ envanter, iksirler, yoncalar, hazir, altinSandik, sonOdul, ...il }) => ({ ...il, ...(sonOdul ? { sonOdul } : {}), altinSandik: !!altinSandik, yoncalar: yoncalar || [], hazir: hazir || [], envanter: envanter || {}, iksirler: iksirler || {}, elmas: toplamElmas(d) }))(ilerlemeAl(d)),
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
      n: tamsayi(p.n), b: typeof p.b === 'string' ? p.b.slice(0, 64) : '', k: dizi(p.k, 4), g: tamsayi(p.g) & 7, e: tamsayi(p.e) & 0xffff, kp: p.kp ? 1 : 0, yo: p.yo ? 1 : 0,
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
