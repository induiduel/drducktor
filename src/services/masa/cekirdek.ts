/**
 * Taş Masası oda sunucusu: /api/masa/ws (WebSocket) + /api/masa/* (REST). Motordan bağımsızdır; kuralın tamamı motor/<oyun>.ts'te.
 *
 * - Kimlik: ilk mesaj `gir {jeton}` (site erişim jetonu, yerelde HMAC ile doğrulanır). Oyuncu kimliği = açık profil kimliği (uid dışarı çıkmaz).
 * - Her değişiklikte her oyuncuya KENDİ görünümü (`durum`) + o hamlenin olayları gider; istemci ekranı yalnız son görünümden çizer.
 * - Odalar RAM'dedir, 1 sn gecikmeli depoya (SQLite) yazılır; sunucu yeniden başlayınca oyunlar kaldığı yerden sürer.
 * - Her maç `mac`, her el `mac_el`/`mac_el_oyuncu` (istatistik), her hamle `mac_hamle` (geçmiş, adım adım inceleme).
 * - Botlar sunucuda oynar (motor.botHamle); odada bağlı insan yokken bot yürümez. LLM, zamanlanmış iş yok.
 */
import type { Depo } from '../../../sunucu/depo';
import { MOTORLAR } from './motorlar';
import { kayitTemizle } from './motor/atesSuIlerleme';
import { TABU_PAKETLER } from './motor/tabuKelime';
import { KATEGORI_AD } from './motor/sorular';
import { YABANCI_PAKETLER } from './motor/yabanciKelime';
import { ISIM_KATEGORI, VARSAYILAN_KAT } from './motor/isimsehir';
import { minikKipGecerli, minikModGecerli } from './motor/minik';
import { KELIME_KONULARI,
  EL_SECENEK, OKEY_TEMALAR, OYUNCU_SINIR, OYUN_ADI, SOHBET_CIKARTMA, HAREKETLI_CIKARTMA, SOHBET_MAKS, TEPKILER, UNO_TEMALAR, VARSAYILAN_RENKLER, UNO_MODLAR, GO_SURELER, unoModTanim, unoOyuncuUygun,
  type ElOzet, type ElSonuc, type Istatistik, type IstemciMesaj, type OdaAsama, type OdaAyar, type OdaGorunum, type OdaOzet,
  type Olay, type OyunTur, takimli, takimListesi, botsuz, type Rng, type SunucuMesaj, type Takim,
} from './tipler';


export interface Koltuk { id: string; uid: string | null; ad: string; bot: boolean; takim?: Takim; foto?: string }
export interface Oda {
  kod: string; tur: OyunTur; ayar: OdaAyar; asama: OdaAsama; durdu: boolean; kurucu: string;
  oyuncular: Koltuk[]; elNo: number; baslayan: number; durum: unknown | null; elSonuc?: ElSonuc;
  skor: Record<string, number>; eller: ElOzet[]; surum: number; olusturma: number; guncel: number;
  /** Geri al: sırası olan oyuncunun bu turdaki per açma / işleme hamlelerinden önceki durumlar (son eleman en yeni) */
  geri?: { kim: string; durumlar: unknown[] };
  /** Kalıcı ilerleme: bu elde kaydı yüklenmiş hesaplar + son yazımdaki (el başındaki) masa kaydı. Yoksa bu elde yazılmaz. */
  kalici?: { uidler: string[]; taban: unknown };
  /** Durdurulduğu an (süreli oyunda saat durakta işlemesin) */
  durduZ?: number;
  /** Koltuk devri: izleyicinin bağlantı kimliği → oturduğu (eski bot) koltuk kimliği */
  devir?: Record<string, string>;
  /** Geçerli maçın kimliği (Başlat'ta üretilir; geçmiş ve hamle kaydı buna bağlanır) */
  macId?: string;
}
export interface Bag { ws: any; uid: string; id: string; ad: string; kod: string | null; son: number; sayac: number; pencere: number }
export interface Deps {
  /** Özellik bayrağı (yoksa hepsi açık) */
  bayrak?: (ad: string) => boolean;
  rootDir: string;
  /** Kalıcı kayıt (SQLite): odalar, maçlar, el sonuçları, hamle kaydı, istatistik */
  depo: Depo;
  kisiKimlik: (uid: string) => string;
  kisiAd: (uid: string) => string;
  foto?: (uid: string) => string | undefined;
  /** Açık profil kimliği → uid (davet için) */
  uidBul: (kimlik: string) => string | null;
  /** İki uid kabul edilmiş arkadaş mı (davet için) */
  arkadasMi: (a: string, b: string) => boolean;
  /** Masaya bağlanan oyuncu (çevrimiçi işareti) */
  gorundu?: (uid: string) => void;
  notifyStudent: (target: { uid?: string | null }, n: { type: string; title: string; message: string; deepLinkUrl?: string; dedupeKey?: string }) => unknown;
}

export const TURLER: OyunTur[] = ['yedili', 'takim', 'yuzbir', 'uno', 'go', 'cizgi', 'xox', 'remi', 'kastet', 'duz', 'pisti', 'domino', 'tabu', 'cizbil', 'bilgi', 'harita', 'yabanci', 'isimsehir', 'zincir', 'tavla', 'batak', 'kelimezinciri', 'kurtgecesi', 'dortbagla', 'mangala', 'sayi', 'king', 'gozkarari', 'dama', 'satranc', 'sessizsira', 'frekans', 'hikaye', 'kilitli', 'emoji', 'yakin', 'blof', 'kelimeavi', 'minik', 'agac', 'hediye', 'atessu'];
const BOT_ADLARI = ['Defne', 'Aras', 'Mira', 'Kaan', 'Ece', 'Poyraz', 'Lina'];
const KOD = /^[A-Z0-9]{5}$/;
const HEX = /^#[0-9a-f]{6}$/i;
/** Kriptografik rastgelelik: Node 19+ ve Deno'da globalThis.crypto ortak */
const rastgeleInt = (n: number) => { const a = new Uint32Array(1); const sinir = Math.floor(0x100000000 / n) * n; do { globalThis.crypto.getRandomValues(a); } while (a[0] >= sinir); return a[0] % n; };
const rastgeleHex = (bayt: number) => Array.from(globalThis.crypto.getRandomValues(new Uint8Array(bayt)), (x) => x.toString(16).padStart(2, '0')).join('');
const rng: Rng = () => rastgeleInt(0x100000000 / 2) / (0x100000000 / 2);
const kodUret = () => Array.from({ length: 5 }, () => 'ABCDEFGHJKLMNPRSTUVYZ23456789'[rastgeleInt(29)]).join('');
const temiz = (s: unknown, n: number) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
export const GUN = 86_400_000;

/** Oda çekirdeği: bütün masa kuralları ve akışı; taşıma (WebSocket / Edge), zaman ve kayıt alt sınıfta. */
export class MasaCekirdek {
  protected odalar = new Map<string, Oda>();
  /** kod → oyuncu kimliği → bağlantı */
  protected baglar = new Map<string, Map<string, Bag>>();
  protected tum = new Set<Bag>();
  protected botZaman = new Map<string, any>();
  protected sureZaman = new Map<string, any>();
  /** kod → izleyici bağlantı kimliği → ad + istediği bot koltuğu (oyun başlamışken gelenler) */
  protected izleyici = new Map<string, Map<string, { ad: string; istek?: string }>>();
  /** `kod:koltuk` → bağlantının koptuğu an */
  protected kopZ = new Map<string, number>();
  protected kayitZaman = new Map<string, any>();
  protected d!: Deps;

  /** Zamanlayıcı kancası: Node'da setTimeout; Edge'de istek içinde ya da istemci "tik"iyle */
  protected zamanla(_tur: 'kayit' | 'sure' | 'bot' | 'botBekle', ms: number, fn: () => void): unknown { return setTimeout(fn, ms); }
  protected iptal(h: unknown) { if (h) clearTimeout(h as ReturnType<typeof setTimeout>); }
  protected bayrakAcik(ad: string) { return this.d.bayrak ? this.d.bayrak(ad) : true; }

  /* ------------------------------------------------------------ kurulum ------------------------------------------------------------ */

  protected kaydetPlanla(oda: Oda) {
    if (this.kayitZaman.has(oda.kod)) return;
    this.kayitZaman.set(oda.kod, this.zamanla('kayit', 1000, () => { this.kayitZaman.delete(oda.kod); this.kaydet(oda.kod); }));
  }
  protected kaydet(kod: string) {
    try { this.d.depo.odaYaz(kod, (this.odalar.get(kod) as unknown as Parameters<Depo['odaYaz']>[1]) || null); }
    catch (e: any) { console.warn('[Masa] kayıt:', e?.message); }
  }

  /* ------------------------------------------------------------ bağlantı ------------------------------------------------------------ */

  protected yolla(b: Bag | { ws: any }, m: SunucuMesaj) {
    try { if (b.ws.readyState === 1) b.ws.send(JSON.stringify(m)); } catch { /* kapanmış */ }
  }
  protected hata(b: Bag | { ws: any }, mesaj: string, kod?: Extract<SunucuMesaj, { t: 'hata' }>['kod']) { this.yolla(b, { t: 'hata', mesaj, kod }); }

  /** Bağlantı kimliği → koltuk kimliği (koltuk devri yoksa aynısı) */
  protected sid(oda: Oda, id: string) { return oda.devir?.[id] || id; }
  /** Şu an bağlı koltuklar */
  protected bagliSet(oda: Oda) { return new Set([...(this.baglar.get(oda.kod)?.keys() || [])].map((id) => this.sid(oda, id))); }

  /** Bağlantı odadan düşer (koltuk kalır) */
  protected kopar(b: Bag) {
    if (!b.kod) return;
    const m = this.baglar.get(b.kod);
    if (m?.get(b.id) === b) {
      m.delete(b.id);
      if (!m.size) this.baglar.delete(b.kod);
      const oda = this.odalar.get(b.kod);
      if (this.izleyici.get(b.kod)?.delete(b.id)) { /* izleyici gitti */ }
      else if (oda) this.kopZ.set(`${b.kod}:${this.sid(oda, b.id)}`, Date.now());
      if (oda) this.yayin(oda, [], false);
    }
    b.kod = null;
  }

  protected otur(b: Bag, oda: Oda) {
    if (b.kod && b.kod !== oda.kod) this.ayril(b);
    let m = this.baglar.get(oda.kod);
    if (!m) this.baglar.set(oda.kod, (m = new Map()));
    const eski = m.get(b.id);
    if (eski && eski !== b) { eski.kod = null; this.yolla(eski, { t: 'cikti', neden: 'baskaSekme' }); } // eski sekme nedenini bilsin (sessizce lobiye düşmesin)
    m.set(b.id, b);
    b.kod = oda.kod;
    this.kopZ.delete(`${oda.kod}:${this.sid(oda, b.id)}`);
    const akisTam = MOTORLAR[oda.tur].akisTam;
    if (akisTam && oda.durum != null) this.yolla(b, { t: 'akisTam', v: akisTam(oda.durum, this.sid(oda, b.id)) });
  }

  /* ------------------------------------------------------------ mesajlar ------------------------------------------------------------ */

  protected isle(b: Bag, m: IstemciMesaj) {
    if (m.t === 'ping') return this.yolla(b, { t: 'pong', z: Number(m.z) || 0, s: Date.now() });
    if (m.t === 'gir') return;
    if (!this.bayrakAcik('oyun_masa')) return this.hata(b, 'Oyun şu an kapalı.', 'kapali');
    if (m.t === 'kur') return this.kur(b, m.tur, m.ayar);
    if (m.t === 'katil') return this.katil(b, String(m.kod || '').toUpperCase());
    const oda = b.kod ? this.odalar.get(b.kod) : null;
    if (!oda) return this.hata(b, 'Oda bulunamadı.', 'oda-yok');
    const id = this.sid(oda, b.id);
    const koltuk = oda.oyuncular.find((k) => k.id === id);
    if (!koltuk) return this.izleyiciIsle(b, oda, m);
    const kurucu = oda.kurucu === id;
    const yalnizKurucu = () => { if (!kurucu) this.hata(b, 'Bunu yalnız odayı kuran yapabilir.'); return kurucu; };
    const motor = MOTORLAR[oda.tur];
    const [, enCok] = OYUNCU_SINIR[oda.tur];

    switch (m.t) {
      case 'ayar': {
        if (!yalnizKurucu()) return;
        oda.ayar = this.ayarDuzelt(oda.tur, { ...oda.ayar, ...(m.ayar || {}) }, oda.asama === 'lobi' ? null : oda.ayar);
        // Takım sayısı azaldıysa artık olmayan takımdakiler en az kişili takıma geçer
        if (takimli(oda.tur)) {
          const gecerli = takimListesi(oda.tur, oda.ayar);
          for (const k of oda.oyuncular) if (!k.takim || !gecerli.includes(k.takim)) { k.takim = undefined; k.takim = this.azTakim(oda); }
        }
        return this.yayin(oda);
      }
      case 'takim': {
        if (!takimli(oda.tur) || oda.asama !== 'lobi') return;
        const hedef = m.hedef && kurucu ? oda.oyuncular.find((k) => k.id === m.hedef) : koltuk;
        if (!hedef || !takimListesi(oda.tur, oda.ayar).includes(m.takim)) return;
        hedef.takim = m.takim;
        return this.yayin(oda);
      }
      case 'botEkle': {
        if (!yalnizKurucu() || oda.asama !== 'lobi') return;
        if (botsuz(oda.tur)) return this.hata(b, 'Bu oyun yalnız gerçek oyuncularla oynanır.');
        if (oda.oyuncular.length >= enCok) return this.hata(b, 'Masa dolu.', 'dolu');
        const ad = BOT_ADLARI.find((a) => !oda.oyuncular.some((k) => k.bot && k.ad === `${a} (bot)`)) || `Bot ${oda.oyuncular.length}`;
        oda.oyuncular.push({ id: `bot-${rastgeleHex(3)}`, uid: null, ad: `${ad} (bot)`, bot: true, takim: takimli(oda.tur) ? this.azTakim(oda) : undefined });
        return this.yayin(oda);
      }
      case 'cikar': {
        if (!yalnizKurucu() || oda.asama !== 'lobi' || m.hedef === id) return;
        const i = oda.oyuncular.findIndex((k) => k.id === m.hedef);
        if (i < 0) return;
        oda.oyuncular.splice(i, 1);
        const hb = this.baglar.get(oda.kod)?.get(m.hedef);
        if (hb) { this.baglar.get(oda.kod)!.delete(m.hedef); hb.kod = null; this.yolla(hb, { t: 'cikti' }); this.hata(hb, 'Kurucu seni masadan çıkardı.'); }
        return this.yayin(oda, [{ t: 'ayrildi', o: m.hedef }]);
      }
      case 'baslat': {
        if (!yalnizKurucu() || (oda.asama !== 'lobi' && oda.asama !== 'bitti')) return; // bitti → aynı masada yeni maç
        const [enAz] = OYUNCU_SINIR[oda.tur];
        if (oda.oyuncular.length < enAz) return this.hata(b, `En az ${enAz} oyuncu gerekir. Arkadaşını çağır ya da bot ekle.`);
        if (oda.oyuncular.length > enCok) return this.hata(b, `En çok ${enCok} oyuncu oynayabilir.`);
        if (oda.tur === 'uno') { const uymaz = unoOyuncuUygun(oda.ayar.unoMod, oda.oyuncular.length); if (uymaz) return this.hata(b, uymaz); }
        if (oda.tur === 'takim') {
          const A = oda.oyuncular.filter((k) => k.takim === 'A'), B = oda.oyuncular.filter((k) => k.takim !== 'A');
          if (!A.length || A.length !== B.length) return this.hata(b, 'Takımlar eşit sayıda olmalı (1–1, 2–2 ya da 3–3).');
          B.forEach((k) => { k.takim = 'B'; });
          oda.oyuncular = A.flatMap((k, i) => [k, B[i]]); // karşılıklı oturma: A, B, A, B…
        }
        if (oda.tur === 'tabu') {
          const liste = takimListesi(oda.tur, oda.ayar);
          for (const k of oda.oyuncular) if (!k.takim || !liste.includes(k.takim)) k.takim = this.azTakim(oda);
          const eksik = liste.filter((t) => oda.oyuncular.filter((k) => k.takim === t).length < 2);
          if (eksik.length && oda.oyuncular.length >= 4 && liste.length === 3) return this.hata(b, `Her takımda en az 2 kişi olmalı (${eksik.join(', ')} takımı eksik).`);
        }
        oda.skor = Object.fromEntries(oda.oyuncular.map((k) => [k.id, 0]));
        oda.eller = []; oda.elNo = 0; oda.baslayan = rastgeleInt(oda.oyuncular.length) - 1;
        oda.macId = `${oda.kod}-${Date.now().toString(36)}-${rastgeleHex(3)}`;
        try { this.d.depo.macBasla(oda.macId, oda.kod, oda.tur, oda.ayar, oda.oyuncular); } catch (e: any) { console.warn('[Masa] maç kaydı:', e?.message); }
        return this.elBaslat(oda);
      }
      case 'sonrakiEl': {
        if (oda.asama !== 'elSonu') return;
        if (!kurucu && this.bagliSet(oda).has(oda.kurucu)) return this.hata(b, 'Sonraki eli kurucu başlatır.');
        return this.elBaslat(oda);
      }
      case 'akis': {
        if (oda.asama !== 'oyun' || oda.durdu || oda.durum == null || !motor.akis) return;
        let r: ReturnType<NonNullable<typeof motor.akis>>;
        try { r = motor.akis(oda.durum, id, m.v); } catch { return; }
        if ('hata' in r) return; // geçersiz akış sessizce düşer (gecikmiş parça olabilir)
        oda.durum = r.durum; oda.guncel = Date.now();
        if (r.ilet !== null) for (const [kid, ob] of this.baglar.get(oda.kod) || []) if (kid !== b.id) this.yolla(ob, { t: 'akis', o: id, v: r.ilet });
        this.kaydetPlanla(oda);
        return;
      }
      case 'akisIste': {
        if (oda.durum != null && motor.akisTam) this.yolla(b, { t: 'akisTam', v: motor.akisTam(oda.durum, this.sid(oda, b.id)) });
        return;
      }
      case 'hamle': {
        if (oda.asama !== 'oyun' || oda.durum == null) return this.hata(b, 'Şu an hamle yapılamaz.', 'hamle');
        if (oda.durdu) return this.hata(b, 'Oyun durduruldu. Kurucunun devam ettirmesi bekleniyor.', 'hamle');
        // geliştirici hamleleri (ör. Ateş ve Su'da bütün durakları açma) yalnız sınama kimliğiyle (MEDS_MASA_TEST=1 sunucuda ?masatest)
        if ((m.h as { gelistirici?: unknown } | null)?.gelistirici && !b.uid.startsWith('masa-test-')) return this.hata(b, 'Bu hamle yalnız sınama kipinde.', 'hamle');
        return this.hamle(oda, id, m.h, b);
      }
      case 'geriAl': {
        if (oda.asama !== 'oyun' || oda.durdu || oda.durum == null) return this.hata(b, 'Şu an geri alınamaz.', 'hamle');
        const y = oda.geri;
        if (!y || y.kim !== id || !y.durumlar.length) return this.hata(b, 'Geri alınacak hamle yok. Taş çekme ve eli devretme geri alınmaz.', 'hamle');
        oda.durum = y.durumlar.pop();
        return this.yayin(oda, [{ t: 'geriAldi', o: id }]);
      }
      case 'durdur': case 'devam': {
        if (!yalnizKurucu() || (oda.asama !== 'oyun' && oda.asama !== 'elSonu')) return;
        const yeni = m.t === 'durdur';
        if (oda.durdu === yeni) return;
        oda.durdu = yeni;
        const motorD = MOTORLAR[oda.tur];
        if (yeni) oda.durduZ = Date.now();
        else if (oda.durduZ && motorD.saatKaydir && oda.durum != null) { oda.durum = motorD.saatKaydir(oda.durum, Date.now() - oda.durduZ); oda.durduZ = undefined; }
        return this.yayin(oda, [{ t: yeni ? 'durdu' : 'devam', o: id }]);
      }
      case 'bitir': {
        if (!yalnizKurucu() || oda.asama === 'lobi' || oda.asama === 'bitti') return;
        oda.asama = 'bitti'; oda.durdu = false; this.macBitti(oda);
        if (!motor.sonuc(oda.durum)) oda.elSonuc = undefined; // yarım el puanlanmaz
        return this.yayin(oda, [{ t: 'macBitti', o: id }]);
      }
      case 'botDevral': {
        if (!yalnizKurucu() || oda.asama === 'lobi' || oda.asama === 'bitti') return;
        const h = oda.oyuncular.find((k) => k.id === m.hedef);
        if (!h || h.bot || h.id === id) return;
        if (this.bagliSet(oda).has(h.id)) return this.hata(b, 'Bu oyuncu hâlâ bağlı.');
        h.bot = true;
        return this.yayin(oda, [{ t: 'botDevraldi', o: h.id }]);
      }
      case 'sohbet': return this.sohbet(b, oda, id, m);
      case 'tepki': {
        if (!(TEPKILER as readonly string[]).includes(m.e)) return;
        return this.yayin(oda, [{ t: 'tepki', o: id, e: m.e }], false);
      }
      case 'koltukVer': {
        // Kurucu, izleyicinin bir bot koltuğunu almasını onaylar (koltuk kimliği aynı kalır, motor durumu bozulmaz)
        if (!yalnizKurucu() || oda.asama === 'lobi' || oda.asama === 'bitti') return;
        const iz = this.izleyici.get(oda.kod);
        const kisi = iz?.get(m.kime);
        const ib = this.baglar.get(oda.kod)?.get(m.kime);
        const hedef = oda.oyuncular.find((k) => k.id === (m.hedef || kisi?.istek));
        if (!kisi || !ib) return this.hata(b, 'Bu izleyici artık masada değil.');
        if (!hedef || !hedef.bot) return this.hata(b, 'Bu koltukta bot oynamıyor; başka koltuk seç.');
        for (const [k, v] of Object.entries(oda.devir || {})) if (v === hedef.id) delete oda.devir![k];
        oda.devir = { ...(oda.devir || {}), [m.kime]: hedef.id };
        hedef.bot = false; hedef.ad = ib.ad; hedef.uid = ib.uid; hedef.foto = this.d.foto?.(ib.uid);
        if (oda.macId) { try { this.d.depo.macUye(oda.macId, ib.uid); } catch { /* kayıt dışı */ } }
        iz!.delete(m.kime);
        return this.yayin(oda, [{ t: 'katildi', o: hedef.id }, { t: 'koltukAldi', o: hedef.id }]);
      }
      case 'koltukRed': {
        if (!yalnizKurucu()) return;
        const kisi = this.izleyici.get(oda.kod)?.get(m.kime);
        if (!kisi?.istek) return;
        kisi.istek = undefined;
        const ib = this.baglar.get(oda.kod)?.get(m.kime);
        if (ib) this.hata(ib, 'Kurucu koltuk isteğini şimdilik kabul etmedi. İzlemeye devam edebilirsin.');
        return this.yayin(oda, [], false);
      }
      case 'cik': return this.ayril(b);
      default: return;
    }
  }

  /** Koltuğu olmayan bağlantı: oyun başlamışken gelen izleyici (yalnız izler, tepki atar, bot koltuğu ister ya da kalkar) */
  protected izleyiciIsle(b: Bag, oda: Oda, m: IstemciMesaj) {
    const kisi = this.izleyici.get(oda.kod)?.get(b.id);
    if (!kisi) return this.hata(b, 'Bu odada değilsin.', 'oda-yok');
    if (m.t === 'cik') return this.ayril(b);
    if (m.t === 'sohbet') return this.sohbet(b, oda, b.id, m);
    if (m.t === 'tepki') return (TEPKILER as readonly string[]).includes(m.e) ? this.yayin(oda, [{ t: 'tepki', o: b.id, e: m.e }], false) : undefined;
    if (m.t === 'koltukIste') {
      const hedef = oda.oyuncular.find((k) => k.id === m.hedef);
      if (oda.asama === 'lobi' || oda.asama === 'bitti') return this.hata(b, 'Şu an koltuk devri yapılamaz.');
      if (!hedef?.bot) return this.hata(b, 'Yalnız bot oynayan koltuk istenebilir.');
      kisi.istek = hedef.id;
      return this.yayin(oda, [{ t: 'koltukIstek', o: b.id, kime: oda.kurucu }], false);
    }
    return this.hata(b, 'İzleyicisin: oynamak için bot oynayan bir koltuğu iste (kurucu onaylar).', 'hamle');
  }

  /** En az kişili takım (eşitlikte alfabetik ilk) */
  protected azTakim(oda: Oda): Takim {
    const l = takimListesi(oda.tur, oda.ayar);
    return l.reduce((en, t) => (oda.oyuncular.filter((k) => k.takim === t).length < oda.oyuncular.filter((k) => k.takim === en).length ? t : en), l[0]);
  }

  /** kilit: oyun başladıktan sonra yalnız görsel ayarlar (tema, renk) değişir */
  protected ayarDuzelt(tur: OyunTur, a: Partial<OdaAyar>, kilit: OdaAyar | null): OdaAyar {
    const temalar: readonly string[] = tur === 'uno' ? UNO_TEMALAR : OKEY_TEMALAR;
    const renkler = Array.isArray(a.renkler) && a.renkler.length === 4 && a.renkler.every((r) => typeof r === 'string' && HEX.test(r))
      && new Set(a.renkler.map((r) => r.toLowerCase())).size === 4 ? a.renkler.map((r) => r.toLowerCase()) : [...VARSAYILAN_RENKLER];
    return {
      // King: bir maç (20 el) tek motor elidir
      elSayisi: tur === 'king' ? 1 : kilit ? kilit.elSayisi : (EL_SECENEK as readonly number[]).includes(Number(a.elSayisi)) ? Number(a.elSayisi) : 3,
      asistan: kilit ? kilit.asistan : a.asistan !== false,
      tasSayisi: kilit ? (kilit.tasSayisi === 14 ? 14 : 7) : Number(a.tasSayisi) === 14 ? 14 : 7,
      unoMod: kilit ? (kilit.unoMod ?? 'klasik') : UNO_MODLAR.some((m) => m.id === a.unoMod) ? a.unoMod : 'klasik',
      tema: temalar.includes(String(a.tema)) ? String(a.tema) : 'klasik',
      renkler,
      // Tahta oyunları (go/cizgi/xox)
      goBoyut: kilit ? kilit.goBoyut : ([9, 13, 19] as const).find((n) => n === Number(a.goBoyut)) ?? 9,
      goHandikap: kilit ? kilit.goHandikap : Number.isInteger(Number(a.goHandikap)) ? Math.max(0, Math.min(9, Number(a.goHandikap))) : 0,
      goSure: kilit ? kilit.goSure : GO_SURELER.find((x) => x.id === a.goSure)?.id ?? 'yok',
      komi: kilit ? kilit.komi : Number.isFinite(Number(a.komi)) && Number(a.komi) >= 0 && Number(a.komi) <= 15 ? Math.round(Number(a.komi) * 2) / 2 : 6.5,
      cizgiKare: kilit ? kilit.cizgiKare : ([32, 64, 96, 128] as const).find((n) => n === Number(a.cizgiKare)) ?? 64,
      cizgiMod: kilit ? (kilit.cizgiMod ?? 'klasik') : a.cizgiMod === 'eglence' ? 'eglence' : 'klasik',
      kelimeCan: [1, 2, 3].includes(Number(a.kelimeCan)) ? Number(a.kelimeCan) : 2,
      kelimeSure: [10, 15, 20].includes(Number(a.kelimeSure)) ? Number(a.kelimeSure) : 15,
      kelimeKonu: KELIME_KONULARI.find((k) => k.id === a.kelimeKonu)?.id,
      kurtSure: [60, 90, 120].includes(Number(a.kurtSure)) ? Number(a.kurtSure) : 90,
      batakEsli: kilit ? kilit.batakEsli === true : a.batakEsli === true,
      tavlaHedef: kilit ? (kilit.tavlaHedef ?? 0) : [3, 5, 7].includes(Number(a.tavlaHedef)) ? Number(a.tavlaHedef) : 0,
      pistiHedef: kilit ? (kilit.pistiHedef ?? 0) : [101, 151].includes(Number(a.pistiHedef)) ? Number(a.pistiHedef) : 0,
      dominoHedef: kilit ? (kilit.dominoHedef ?? 0) : [100, 200].includes(Number(a.dominoHedef)) ? Number(a.dominoHedef) : 0,
      xoxMod: kilit ? (kilit.xoxMod ?? 'klasik') : a.xoxMod === 'kaybolan' ? 'kaybolan' : 'klasik',
      satrancSure: kilit ? (kilit.satrancSure ?? 0) : [0, 3, 5, 10, 15].includes(Number(a.satrancSure)) ? Number(a.satrancSure) : 0,
      xoxBoyut: kilit ? kilit.xoxBoyut : ([3, 4, 5, 6] as const).find((n) => n === Number(a.xoxBoyut)) ?? 3,
      tabuKip: a.tabuKip === 'sesli' ? 'sesli' : 'yazili',
      tabuSure: [60, 90, 120].includes(Number(a.tabuSure)) ? Number(a.tabuSure) : 60,
      cizSure: kilit ? (kilit.cizSure ?? 80) : [60, 80, 100].includes(Number(a.cizSure)) ? Number(a.cizSure) : 80,
      cizTur: kilit ? (kilit.cizTur ?? 2) : [1, 2, 3].includes(Number(a.cizTur)) ? Number(a.cizTur) : 2,
      cizZorluk: kilit ? (kilit.cizZorluk ?? 'karisik') : (['kolay', 'orta', 'zor'] as const).find((z) => z === a.cizZorluk) ?? 'karisik',
      tabuTakim: kilit ? (kilit.tabuTakim === 3 ? 3 : 2) : Number(a.tabuTakim) === 3 ? 3 : 2,
      bilgiSoru: kilit ? (kilit.bilgiSoru ?? 10) : [10, 15, 20].includes(Number(a.bilgiSoru)) ? Number(a.bilgiSoru) : 10,
      bilgiSure: kilit ? (kilit.bilgiSure ?? 15) : [10, 15, 20].includes(Number(a.bilgiSure)) ? Number(a.bilgiSure) : 15,
      bilgiZorluk: (['karisik', 'kolay', 'orta', 'zor'] as const).find((z) => z === a.bilgiZorluk) ?? 'artan',
      bilgiKategori: kilit ? (kilit.bilgiKategori ?? []) : Array.isArray(a.bilgiKategori) ? [...new Set(a.bilgiKategori.map(String))].filter((k) => Object.hasOwn(KATEGORI_AD, k)) : [],
      haritaAlan: kilit ? (kilit.haritaAlan ?? 'otomatik') : (['bolge2', 'yarim', 'tum'] as const).find((x) => x === a.haritaAlan) ?? 'otomatik',
      haritaTur: kilit ? (kilit.haritaTur ?? 3) : [2, 3, 4].includes(Number(a.haritaTur)) ? Number(a.haritaTur) : 3,
      yabanciPaket: YABANCI_PAKETLER.some((p) => p.id === a.yabanciPaket) ? a.yabanciPaket : 'mekan',
      yabanciTur: [1, 2, 3].includes(Number(a.yabanciTur)) ? Number(a.yabanciTur) : 2,
      isimKategori: (() => { const l = Array.isArray(a.isimKategori) ? [...new Set(a.isimKategori.map(String))].filter((k) => Object.hasOwn(ISIM_KATEGORI, k)) : []; return l.length >= 3 ? l : [...VARSAYILAN_KAT]; })(),
      isimTur: [3, 5, 7].includes(Number(a.isimTur)) ? Number(a.isimTur) : 5,
      tabuPaketler: (() => { const l = Array.isArray(a.tabuPaketler) ? [...new Set(a.tabuPaketler.map(String))].filter((x) => TABU_PAKETLER.some((p) => p.id === x)) : []; return l.length ? l : ['genel']; })(),
      tabuTur: kilit ? (kilit.tabuTur ?? 3) : [2, 3, 4, 5].includes(Number(a.tabuTur)) ? Number(a.tabuTur) : 3,
      emojiTur: kilit ? (kilit.emojiTur ?? 10) : [10, 15, 20].includes(Number(a.emojiTur)) ? Number(a.emojiTur) : 10,
      yakinSoru: kilit ? (kilit.yakinSoru ?? 10) : [10, 15, 20].includes(Number(a.yakinSoru)) ? Number(a.yakinSoru) : 10,
      yakinSure: kilit ? (kilit.yakinSure ?? 20) : [15, 20, 30].includes(Number(a.yakinSure)) ? Number(a.yakinSure) : 20,
      avBoyut: kilit ? (kilit.avBoyut ?? 4) : Number(a.avBoyut) === 5 ? 5 : 4,
      avSure: kilit ? (kilit.avSure ?? 90) : [60, 90, 120].includes(Number(a.avSure)) ? Number(a.avSure) : 90,
      avTur: kilit ? (kilit.avTur ?? 2) : [1, 2, 3].includes(Number(a.avTur)) ? Number(a.avTur) : 2,
      avTekil: kilit ? kilit.avTekil !== false : a.avTekil !== false,
      minikMod: kilit ? (kilit.minikMod ?? 'karisik') : minikModGecerli(a.minikMod),
      minikZorluk: kilit ? (kilit.minikZorluk ?? 1) : [1, 2, 3, 4].includes(Number(a.minikZorluk)) ? Number(a.minikZorluk) : 1,
      minikKip: kilit ? (kilit.minikKip ?? 'duello') : (() => { const k = minikKipGecerli(a.minikKip); return k === 'seviye' ? 'duello' : k; })(),
      agacBoy: Number(a.agacBoy) === 4 ? 4 : 5,
      botZorluk: kilit ? (kilit.botZorluk ?? 'orta') : (['kolay', 'orta', 'zor'] as const).find((z) => z === a.botZorluk) ?? 'orta',
      // Ateş ve Su: hesapsız (misafir) cihazın yerel kaydı; yalnız hesap kaydı yoksa el başında işlenir
      ...(tur === 'atessu' ? (() => { const k = kilit ? kilit.atessuKayit : kayitTemizle(a.atessuKayit); return k ? { atessuKayit: k } : {}; })() : {}),
      ...(tur === 'atessu' && (kilit ? kilit.atessuOrtak : a.atessuOrtak === true) ? { atessuOrtak: true } : {}),
    };
  }

  protected kur(b: Bag, tur: OyunTur, ayar?: Partial<OdaAyar>) {
    if (!TURLER.includes(tur)) return this.hata(b, 'Bilinmeyen oyun.');
    // Ateş ve Su kurulum ekranı olmadan açılır: aynı kişinin başkası oturmayan eski Ateş ve Su masaları kapanır
    // (ilerleme hesapta / cihazda durur; masa birikip sınıra takılmasın)
    if (tur === 'atessu') for (const o of [...this.odalar.values()]) {
      if (o.tur === 'atessu' && o.kurucu === b.id && o.oyuncular.every((k) => k.id === b.id || k.bot)) this.odaSil(o.kod);
    }
    const benim = [...this.odalar.values()].filter((o) => o.kurucu === b.id && o.asama !== 'bitti');
    if (benim.length >= 8) return this.hata(b, 'Çok fazla açık masan var. Önce yarım kalanlardan birini bitir.');
    let kod = kodUret();
    while (this.odalar.has(kod)) kod = kodUret();
    const simdi = Date.now();
    const oda: Oda = {
      kod, tur, ayar: this.ayarDuzelt(tur, ayar || {}, null), asama: 'lobi', durdu: false, kurucu: b.id,
      oyuncular: [{ id: b.id, uid: b.uid, ad: b.ad, bot: false, takim: takimli(tur) ? 'A' : undefined, foto: this.d.foto?.(b.uid) }],
      elNo: 0, baslayan: 0, durum: null, skor: {}, eller: [], surum: 0, olusturma: simdi, guncel: simdi,
    };
    this.odalar.set(kod, oda);
    this.otur(b, oda);
    this.yayin(oda);
  }

  /** Kodda bulunmayan, karıştırılan karakterler (O/0 → D, I/1 → L/J/T…) için var olan odayı bulur */
  protected kodBenzer(kod: string): string {
    if (this.odalar.has(kod) || /^[ABCDEFGHJKLMNPRSTUVYZ2-9]{5}$/.test(kod)) return kod;
    const es: Record<string, string[]> = { O: ['D'], '0': ['D'], Q: ['D'], I: ['L', 'J', 'T'], '1': ['L', 'J', 'T'], W: ['V'], X: ['Y', 'K'] };
    let adaylar = [''];
    for (const c of kod) adaylar = adaylar.flatMap((x) => (es[c] || [c]).map((y) => x + y)).slice(0, 200);
    return adaylar.find((k) => this.odalar.has(k)) || kod;
  }

  protected katil(b: Bag, kod: string) {
    kod = kod.replace(/[^A-Z0-9]/g, '');
    if (!KOD.test(kod)) return this.hata(b, 'Masa kodu 5 karakterdir (harf ve rakam). Bağlantıyla geldiysen bağlantıyı yeniden aç.', 'oda-yok');
    kod = this.kodBenzer(kod);
    let oda = this.odalar.get(kod);
    this.katilHazir(b, kod);
  }

  protected katilHazir(b: Bag, kod: string) {
    const oda = this.odalar.get(kod);
    if (!oda) return this.hata(b, 'Bu kodla bir masa yok. Kodu kontrol et.', 'oda-yok');
    // Koltuğu devredilmiş eski sahibi geri gelirse izleyici olur (koltuk yeni oyuncuda)
    const devredildi = !oda.devir?.[b.id] && Object.values(oda.devir || {}).includes(b.id);
    const koltuk = devredildi ? undefined : oda.oyuncular.find((k) => k.id === this.sid(oda, b.id));
    if (koltuk) {
      const dondu = koltuk.bot; // yerine bot oynuyorduysa koltuğunu geri alır
      koltuk.bot = false; koltuk.ad = b.ad;
      this.otur(b, oda);
      return this.yayin(oda, dondu ? [{ t: 'katildi', o: b.id }] : [], dondu);
    }
    if (oda.asama === 'bitti') return this.hata(b, 'Bu masadaki maç bitti. Yeni bir masa kur ya da arkadaşından yeni kod iste.', 'basladi');
    if (oda.asama !== 'lobi' || devredildi) {
      // Oyun sürüyor: izleyici olarak oturur; bot koltuğunu kurucu onayıyla alabilir
      let iz = this.izleyici.get(oda.kod);
      if (!iz) this.izleyici.set(oda.kod, (iz = new Map()));
      if (!iz.has(b.id) && iz.size >= 12) return this.hata(b, 'Bu masada çok izleyici var. Oyun bitince yeniden dene.', 'dolu');
      iz.set(b.id, { ad: b.ad, istek: iz.get(b.id)?.istek });
      this.otur(b, oda);
      return this.yayin(oda, [{ t: 'izleyici', o: b.id }], false);
    }
    const [, enCokK] = OYUNCU_SINIR[oda.tur];
    if (oda.oyuncular.length >= enCokK) return this.hata(b, `Masa dolu (${enCokK}/${enCokK}). Kurucudan bir botu çıkarmasını iste ya da yeni masa kur.`, 'dolu');
    oda.oyuncular.push({ id: b.id, uid: b.uid, ad: b.ad, bot: false, takim: takimli(oda.tur) ? this.azTakim(oda) : undefined, foto: this.d.foto?.(b.uid) });
    this.otur(b, oda);
    this.yayin(oda, [{ t: 'katildi', o: b.id }]);
  }

  /** Oyuncu masadan kalkar: lobide koltuk silinir, oyunda yerine bot oynar (kodla dönerse koltuğunu geri alır) */
  protected ayril(b: Bag) {
    const oda = b.kod ? this.odalar.get(b.kod) : null;
    const m = b.kod ? this.baglar.get(b.kod) : null;
    if (m?.get(b.id) === b) { m.delete(b.id); if (!m.size) this.baglar.delete(b.kod!); }
    b.kod = null;
    this.yolla(b, { t: 'cikti' });
    if (!oda) return;
    if (this.izleyici.get(oda.kod)?.delete(b.id)) return this.yayin(oda, [], false);
    const sid = this.sid(oda, b.id);
    const i = oda.oyuncular.findIndex((k) => k.id === sid);
    if (i < 0) return;
    const olaylar: Olay[] = [{ t: 'ayrildi', o: sid }];
    if (oda.asama === 'lobi' || oda.asama === 'bitti') oda.oyuncular.splice(i, 1);
    else { oda.oyuncular[i].bot = true; olaylar.push({ t: 'botDevraldi', o: sid }); }
    const insanlar = oda.oyuncular.filter((k) => !k.bot);
    if (!insanlar.length) { this.odaSil(oda.kod); return; }
    if (oda.kurucu === sid) oda.kurucu = (insanlar.find((k) => this.bagliSet(oda).has(k.id)) || insanlar[0]).id;
    this.yayin(oda, olaylar);
  }

  protected odaSil(kod: string) {
    this.odalar.delete(kod);
    for (const b of this.baglar.get(kod)?.values() || []) { b.kod = null; this.yolla(b, { t: 'cikti' }); }
    this.baglar.delete(kod);
    this.izleyici.delete(kod);
    this.iptal(this.botZaman.get(kod)); this.botZaman.delete(kod);
    this.iptal(this.sureZaman.get(kod)); this.sureZaman.delete(kod);
    void this.kaydet(kod);
  }

  /* ------------------------------------------------------------ oyun ------------------------------------------------------------ */

  protected elBaslat(oda: Oda) {
    const motor = MOTORLAR[oda.tur];
    if (oda.ayar.elSayisi > 0 && oda.elNo >= oda.ayar.elSayisi) { oda.asama = 'bitti'; this.macBitti(oda); return this.yayin(oda, [{ t: 'macBitti' }]); }
    oda.elNo += 1;
    oda.baslayan = (oda.baslayan + 1) % oda.oyuncular.length;
    oda.durum = motor.elBaslat({ oyuncular: oda.oyuncular.map((k) => ({ id: k.id, takim: k.takim, ...(k.bot ? { bot: true } : {}) })), elNo: oda.elNo, baslayan: oda.baslayan, rng, ayar: oda.ayar });
    oda.kalici = undefined;
    if (oda.ayar.atessuOrtak) {
      // Arkadaş masası: kişisel (hesap) ilerlemesine dokunulmaz; o arkadaşla kalınan yer ya da sıfırdan
      if (motor.kaliciYukle && oda.ayar.atessuKayit) oda.durum = motor.kaliciYukle(oda.durum, [oda.ayar.atessuKayit]);
    } else if (motor.kaliciYukle && motor.kaliciAl && this.d.depo.ilerlemeOku) {
      try {
        // ilerlemeOku yüklenemeyen hesap için hata atar: o zaman bu elde kalıcı yazım yapılmaz (boş durum kaydı ezmesin)
        const uidler = this.kaliciUidler(oda);
        const kayitlar = Object.values(this.d.depo.ilerlemeOku(oda.tur, uidler));
        if (kayitlar.length) oda.durum = motor.kaliciYukle(oda.durum, kayitlar);
        else if (oda.ayar.atessuKayit) oda.durum = motor.kaliciYukle(oda.durum, [oda.ayar.atessuKayit]);
        oda.kalici = { uidler, taban: motor.kaliciAl(oda.durum) };
      } catch (e: any) { console.warn('[Masa] kalıcı ilerleme okunamadı:', e?.message); }
    }
    oda.geri = undefined;
    oda.elSonuc = undefined; oda.asama = 'oyun'; oda.durdu = false;
    this.yayin(oda, [{ t: 'dagit' }]);
  }

  /** Kalıcı ilerleme: bot olmayan, hesabı olan koltuklar (misafir/hesapsız koltuk atlanır) */
  private kaliciUidler(oda: Oda) { return [...new Set(oda.oyuncular.filter((k) => !k.bot && k.uid).map((k) => k.uid!))]; }
  /**
   * Hamle ilerlemeyi değiştirdiyse, bu elde kaydı yüklenmiş her hesabın kendi kaydına yalnız masadaki fark yazılır
   * (istemci ilerleme bildirmez; harcanabilirler hesaplar arasında kopyalanmaz). Taban yazımdan sonra ilerler.
   */
  private kaliciYaz(oda: Oda) {
    const motor = MOTORLAR[oda.tur], k = oda.kalici;
    if (!k || !motor.kaliciAl || !motor.kaliciBirlestir || !this.d.depo.ilerlemeGuncelle || oda.durum == null) return;
    try {
      const simdi = motor.kaliciAl(oda.durum), taban = k.taban;
      if (JSON.stringify(simdi) === JSON.stringify(taban)) return;
      const birlestir = motor.kaliciBirlestir, oturan = new Set(this.kaliciUidler(oda));
      for (const uid of k.uidler) if (oturan.has(uid)) this.d.depo.ilerlemeGuncelle(oda.tur, uid, (eski) => birlestir(eski, simdi, taban));
      k.taban = simdi;
    } catch (e: any) { console.warn('[Masa] kalıcı ilerleme yazılamadı:', e?.message); }
  }

  protected hamle(oda: Oda, oyuncu: string, h: unknown, b?: Bag) {
    const motor = MOTORLAR[oda.tur];
    // Süreli oyun: saat yalnız sunucu zamanıyla işler (istemcinin yolladığı z yok sayılır)
    if (motor.sureSonu && h && typeof h === 'object') h = { ...(h as object), z: Date.now() };
    let r: ReturnType<typeof motor.uygula>;
    try { r = motor.uygula(oda.durum, oyuncu, h, rng); }
    catch (e: any) { console.error('[Masa] motor istisnası:', oda.tur, JSON.stringify(h), e?.stack || e); r = { hata: 'Bu hamle işlenemedi.' }; }
    if ('hata' in r) { if (b) this.hata(b, r.hata, 'hamle'); return false; }
    const onceki = oda.durum;
    oda.durum = r.durum;
    this.kaliciYaz(oda);
    const olaylar = [...r.olaylar];
    if (oda.macId) { try { this.d.depo.hamleYaz(oda.macId, oda.elNo, oyuncu, h, olaylar); } catch (e: any) { console.warn('[Masa] hamle kaydı:', e?.message); } }
    // Öğrenen sözlük: sözlükte olmayan kelimenin oylama sonucu kaydedilir (yeterince kabul gören kelime sözlüğe girer)
    // Yalnız gerçekten verilmiş oylar sayılır; her kişi bir kelimeye bir kez oy verir (yazanın kendisi oy veremez)
    for (const o of olaylar) if (o.t === 'oylamaBitti') {
      const oylar = Object.entries(((o as any).oylar ?? {}) as Record<string, boolean>).filter(([id]) => id !== (o as any).o && !oda.oyuncular.find((x) => x.id === id)?.bot);
      if (oylar.length) { try { this.d.depo.kelimeOyu(((o as any).konu ? `${(o as any).konu}:` : '') + String((o as any).kelime), oylar.map(([kimlik, kabul]) => ({ kimlik, kabul: kabul === true }))); } catch (e: any) { console.warn('[Masa] kelime oyu:', e?.message); } }
    }
    // Geri al yalnız gizli bilgi açmayan, turu bitirmeyen per açma / işleme hamlelerinde (çekme, devretme, atma, hediye geri alınmaz)
    const hm = (h as any)?.t;
    const geriAlinir = oda.tur !== 'uno' && (hm === 'ac' || hm === 'ac101' || hm === 'isle' || hm === 'duzenle')
      && !olaylar.some((o) => o.t === 'hediye' || o.t === 'elBitti' || o.t === 'sira' || o.t === 'cektim');
    // Tahta oyunları bota karşı: insanın taş koyması / oynaması (bot yanıtıyla birlikte) geri alınabilir; botun hamlesi yığını silmez
    const ben = oda.oyuncular.find((k) => k.id === oyuncu);
    const tahtaGeriHamle: Partial<Record<OyunTur, string>> = { go: 'koy', xox: 'koy', dortbagla: 'birak', mangala: 'oyna', dama: 'oyna', satranc: 'oyna', sayi: 'tahmin' };
    const geriTur = tahtaGeriHamle[oda.tur] != null;
    const botaKarsi = geriTur && oda.oyuncular.every((k) => k.id === oyuncu || k.bot);
    const tahtaGeri = botaKarsi && !ben?.bot && hm === tahtaGeriHamle[oda.tur] && !(onceki as { saat?: unknown })?.saat && !olaylar.some((o) => o.t === 'elBitti');
    if (geriAlinir || tahtaGeri) {
      if (oda.geri?.kim !== oyuncu) oda.geri = { kim: oyuncu, durumlar: [] };
      oda.geri.durumlar.push(onceki);
      if (oda.geri.durumlar.length > 30) oda.geri.durumlar.shift();
    } else if (!(geriTur && ben?.bot)) oda.geri = undefined;
    const s = motor.sonuc(oda.durum);
    if (s) {
      oda.asama = 'elSonu'; oda.elSonuc = s;
      const puanlar: Record<string, number> = {};
      for (const satir of s.satirlar) { puanlar[satir.id] = satir.puan; oda.skor[satir.id] = (oda.skor[satir.id] || 0) + satir.puan; }
      oda.eller.push({ no: oda.elNo, neden: s.neden, kazananlar: s.kazananlar, puanlar });
      if (oda.eller.length > 200) oda.eller.shift();
      this.elYaz(oda, s);
      // Uno kutu modları: resmî puan hedefine (500 / 250 / 1000) ulaşılınca da maç biter
      const hedef = oda.tur === 'uno' ? unoModTanim(oda.ayar.unoMod).hedef : oda.tur === 'pisti' ? oda.ayar.pistiHedef || 0 : oda.tur === 'domino' ? oda.ayar.dominoHedef || 0 : oda.tur === 'tavla' ? oda.ayar.tavlaHedef || 0 : 0;
      const hedefte = hedef > 0 && Object.values(oda.skor).some((p) => p >= hedef);
      if ((oda.ayar.elSayisi > 0 && oda.elNo >= oda.ayar.elSayisi) || hedefte) { oda.asama = 'bitti'; this.macBitti(oda); olaylar.push({ t: 'macBitti', ...(hedefte ? { hedef } : {}) }); }
    }
    this.yayin(oda, olaylar);
    return true;
  }

  protected gorunum(oda: Oda, bagId: string): OdaGorunum {
    const bagli = this.bagliSet(oda);
    const sid = this.sid(oda, bagId);
    const izliyor = !oda.oyuncular.some((k) => k.id === sid);
    const ben = izliyor ? bagId : sid;
    const simdi = Date.now();
    const iz = this.izleyici.get(oda.kod);
    return {
      kod: oda.kod, tur: oda.tur, ayar: oda.ayar, asama: oda.asama, durdu: oda.durdu, kurucu: oda.kurucu, ben,
      oyuncular: oda.oyuncular.map((k) => {
        const kz = !k.bot && !bagli.has(k.id) ? this.kopZ.get(`${oda.kod}:${k.id}`) : undefined;
        return { id: k.id, ad: k.ad, bot: k.bot || undefined, takim: k.takim, bagli: k.bot || bagli.has(k.id), foto: k.foto, kopSn: kz ? Math.floor((simdi - kz) / 1000) : undefined };
      }),
      izliyor: izliyor || undefined,
      izleyiciler: iz?.size ? [...iz].map(([id, v]) => ({ id, ad: v.ad, istek: v.istek })) : undefined,
      elNo: oda.elNo,
      oyun: oda.durum != null && oda.asama !== 'lobi' ? MOTORLAR[oda.tur].gorunum(oda.durum, izliyor ? null : ben) : undefined,
      elSonuc: oda.elSonuc, skor: oda.skor, eller: oda.eller.slice(-30), surum: oda.surum,
      geriAl: oda.geri?.kim === ben ? oda.geri.durumlar.length : 0,
    };
  }

  /** Masa sohbeti: yazı ya da çıkartma; kayda geçmez, kişi başı hız sınırlı */
  protected sohbetSon = new Map<string, number[]>();
  protected sohbet(b: Bag, oda: Oda, o: string, m: { m?: unknown; s?: unknown }) {
    const simdi = Date.now();
    const son = (this.sohbetSon.get(b.id) || []).filter((t) => simdi - t < 10_000);
    if (son.length >= 6) return this.hata(b, 'Çok hızlı yazıyorsun, biraz bekle.');
    let olay: Olay;
    if (typeof m.s === 'string' && ((SOHBET_CIKARTMA as readonly string[]).includes(m.s) || (HAREKETLI_CIKARTMA as readonly string[]).includes(m.s))) olay = { t: 'sohbet', o, s: m.s };
    else if (typeof m.m === 'string') {
      const yazi = m.m.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, SOHBET_MAKS);
      if (!yazi) return;
      olay = { t: 'sohbet', o, m: yazi };
    } else return;
    son.push(simdi); this.sohbetSon.set(b.id, son);
    return this.yayin(oda, [olay], false);
  }

  /** Herkese kendi görünümünü yollar. kalici=false: yalnız bağlantı/tepki gibi kayda değmeyen değişiklik */
  protected yayin(oda: Oda, olaylar: Olay[] = [], kalici = true) {
    oda.surum += 1;
    oda.guncel = Date.now();
    for (const b of this.baglar.get(oda.kod)?.values() || []) {
      const sid = this.sid(oda, b.id);
      try { this.yolla(b, { t: 'durum', oda: this.gorunum(oda, b.id), olaylar: olaylar.filter((o) => !o.kime || o.kime === sid) }); }
      catch (e: any) { console.error('[Masa] görünüm hatası:', oda.tur, e?.stack || e); }
    }
    if (kalici) this.kaydetPlanla(oda);
    this.botPlanla(oda);
    this.surePlanla(oda);
  }

  /** Süreli oyunlarda sıradakinin süresi bitince el kaybettirilir (bot zamanlayıcısı kalıbı; durakta işlemez) */
  protected surePlanla(oda: Oda) {
    this.iptal(this.sureZaman.get(oda.kod)); this.sureZaman.delete(oda.kod);
    const motor = MOTORLAR[oda.tur];
    if (!motor.sureSonu || oda.asama !== 'oyun' || oda.durdu || oda.durum == null) return;
    const sonu = motor.sureSonu(oda.durum);
    if (sonu == null) return;
    this.sureZaman.set(oda.kod, this.zamanla('sure', Math.min(2 ** 31 - 1, Math.max(0, sonu - Date.now()) + 60), () => {
      this.sureZaman.delete(oda.kod);
      if (this.odalar.get(oda.kod) !== oda || oda.asama !== 'oyun' || oda.durdu) return;
      try {
        // Herkesin aynı anda oynadığı oyunlarda (sira yok) süre bitişini ilk oyuncu adına uygula
        const sira = (motor.gorunum(oda.durum, null) as { sira?: string | null }).sira || oda.oyuncular[0]?.id;
        if (sira) this.hamle(oda, sira, { t: 'sureBitti' });
      } catch (e: any) { console.error('[Masa] süre zamanlayıcısı:', oda.tur, e?.stack || e); }
    }));
  }

  protected botPlanla(oda: Oda) {
    if (this.botZaman.has(oda.kod) || oda.asama !== 'oyun' || oda.durdu || oda.durum == null) return;
    if (!this.baglar.get(oda.kod)?.size) return; // izleyen insan yokken bot yürümez
    const motor = MOTORLAR[oda.tur];
    const sec = (): { id: string; h: unknown } | null => {
      for (const k of oda.oyuncular) {
        if (!k.bot) continue;
        try { const h = motor.botHamle(oda.durum, k.id, rng); if (h) return { id: k.id, h }; }
        catch (e: any) { console.error('[Masa] bot istisnası:', oda.tur, e?.stack || e); }
      }
      return null;
    };
    if (!sec()) {
      // Bot düşünüyor: motor ne zaman yeniden sorulacağını söylerse o an yeniden planla
      const sonra = motor.botZamani?.(oda.durum);
      if (sonra != null && oda.oyuncular.some((k) => k.bot)) {
        this.botZaman.set(oda.kod, this.zamanla('botBekle', Math.max(50, Math.min(60_000, sonra - Date.now())), () => { this.botZaman.delete(oda.kod); if (this.odalar.get(oda.kod) === oda) this.botPlanla(oda); }));
      }
      return;
    }
    this.botZaman.set(oda.kod, this.zamanla('bot', 750 + Math.floor(rng() * 650), () => {
      this.botZaman.delete(oda.kod);
      const guncel = this.odalar.get(oda.kod);
      if (guncel !== oda || oda.asama !== 'oyun' || oda.durdu) return;
      const s = sec();
      if (!s) return this.botPlanla(oda); // durum değişti (ör. kart başkasına gitti): yeniden planla
      if (!this.hamle(oda, s.id, s.h)) console.error('[Masa] bot hamlesi reddedildi:', oda.tur, JSON.stringify(s.h)); // döngüye girmesin: yeniden planlanmaz
    }));
  }

  /* ------------------------------------------------------------ istatistik ------------------------------------------------------------ */

  protected elYaz(oda: Oda, s: ElSonuc) {
    if (!oda.macId) return;
    try { this.d.depo.elYaz(oda.macId, oda.kod, oda.tur, oda.elNo, s, oda.oyuncular, oda.skor); }
    catch (e: any) { console.warn('[Masa] el kaydı:', e?.message); }
  }
  protected macBitti(oda: Oda) {
    if (!oda.macId) return;
    try { this.d.depo.macBitti(oda.macId, oda.skor); } catch (e: any) { console.warn('[Masa] maç sonu:', e?.message); }
  }

  /** Yönetim: açık masalar (panel) */
  ozet() {
    return [...this.odalar.values()].map((o) => ({ kod: o.kod, tur: o.tur, asama: o.asama, durdu: o.durdu, oyuncu: o.oyuncular.length, bagli: this.baglar.get(o.kod)?.size || 0, elNo: o.elNo, guncel: o.guncel }));
  }
}

