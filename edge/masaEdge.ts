/**
 * Masa çekirdeğinin Edge (durumsuz) sürümü. Her istek:
 *  1) ilgili odaları masa_oda'dan yükler (izleyici, kopma zamanları, "bağlı" oyuncular ve bot vadesi `ek` alanında),
 *  2) son 90 sn içinde görülen oyuncular için sanal bağlantı kurar (iletileri toplar),
 *  3) iletiyi çekirdeğe işletir, vadesi gelen süre/bot zamanlayıcılarını çalıştırır,
 *  4) odaları sürüm denetimiyle (iyimser kilit) ve maç kayıtlarıyla TEK işlemde yazar — çakışmada baştan dener,
 *  5) isteyene iletilerini yanıtta, diğerlerine Realtime yayınıyla gönderir. Bir sonraki vade (`tik`) istemcilere bildirilir.
 */
import { MasaCekirdek, TURLER, type Bag, type Oda } from '../src/services/masa/cekirdek.ts';
import { MOTORLAR } from '../src/services/masa/motorlar.ts';
import type { IstemciMesaj, SunucuMesaj } from '../src/services/masa/tipler.ts';
import { kayitKuyrugu } from './depoPg.ts';
import { sql } from './vt.ts';
import { konuKur, ogrenilenEkle, ogrenilirMi, sozlukKur } from '../src/services/masa/motor/kelimeSozluk.ts';

// Kelime oyunlarının büyük sözlüğü: pakete sığmadığı için siteden indirilir (işçi başına bir kez); istekler bunu bekler
const SITE = 'https://induiduel.github.io/drducktor';
const indir = (ad: string) => fetch(`${SITE}/${ad}`).then((r) => { if (!r.ok) throw new Error(`${ad}: HTTP ${r.status}`); return r.text(); });
const uyar = (e: any) => console.warn('[Sözlük] indirilemedi:', e?.message);
export const sozlukHazir: Promise<unknown> = Promise.all([
  indir('sozluk-oyun.txt').then((t) => sozlukKur(t)).catch(uyar),
  indir('sozluk-konu.json').then((t) => konuKur(JSON.parse(t))).catch(uyar),
]);
// Oyuncuların onayladığı kelimeler (işçi başlarken bir kez okunur)
sql<{ kelime: string; kabul: number; red: number }>`select kelime, count(*) filter (where kabul)::int as kabul, count(*) filter (where not kabul)::int as red from kelime_oy group by kelime having count(*) filter (where kabul) >= 3`
  .then((r) => ogrenilenEkle(r.filter((x) => ogrenilirMi(x.kabul, x.red)).map((x) => x.kelime)))
  .catch((e) => console.warn('[Sözlük] öğrenilen kelimeler okunamadı:', e?.message));

const BAGLI_MS = 90_000;
const SON_YAZ_MS = 20_000;
type Ek = { iz?: Record<string, { ad: string; istek?: string }>; kop?: Record<string, number>; bag?: Record<string, { uid: string; ad: string; son: number }>; bot?: number };
type Kayitli = Oda & { ek?: Ek };
type Zaman = { tur: string; at: number; fn: () => void; iptal: boolean; kod: string | null };
export class Cakisma extends Error {}

export interface Istek { uid: string; kimlik: string; ad: string; kod: string | null; m: IstemciMesaj | { t: 'tik' } | { t: 'akisToplu'; v: unknown[] } }
export interface Sonuc { ben: SunucuMesaj[]; diger: Map<string, SunucuMesaj[]>; tik: Record<string, number>; benKod: string | null }

const BEN = { readyState: 1 };

export class EdgeMasa extends MasaCekirdek {
  private benListe: SunucuMesaj[] = [];
  private diger = new Map<string, SunucuMesaj[]>();
  private zamanlar: Zaman[] = [];
  private aktif: string | null = null;
  private vade = new Map<string, number>();
  private ilk = new Map<string, { surum: number | null; json: string }>();
  private sonlar = new Map<string, Record<string, number>>();
  private akisSessiz = false;
  private kuyruk = kayitKuyrugu();
  private ben!: Bag;

  constructor() {
    super();
    this.d = {
      rootDir: '', depo: this.kuyruk.depo as never,
      kisiKimlik: () => '', kisiAd: () => '', uidBul: () => null, arkadasMi: () => false, notifyStudent: () => undefined,
    };
  }

  protected override zamanla(tur: 'kayit' | 'sure' | 'bot' | 'botBekle', ms: number, fn: () => void): unknown {
    if (tur === 'kayit') return null; // kayıt istek sonunda yapılır
    let at = Date.now() + ms;
    const saklı = this.aktif ? this.vade.get(this.aktif) : undefined;
    if ((tur === 'bot' || tur === 'botBekle') && saklı) { at = saklı; this.vade.delete(this.aktif!); }
    const z: Zaman = { tur, at, fn, iptal: false, kod: this.aktif };
    this.zamanlar.push(z);
    return z;
  }
  protected override iptal(h: unknown) { if (h) (h as Zaman).iptal = true; }

  protected override yolla(b: Bag | { ws: any }, m: SunucuMesaj) {
    if (b.ws === BEN) { this.benListe.push(m); return; }
    if (this.akisSessiz && m.t === 'akis') return; // çizim akışı istemciden istemciye Realtime ile gider
    const uid = (b as Bag).uid;
    if (!uid) return;
    const l = this.diger.get(uid);
    if (l) l.push(m); else this.diger.set(uid, [m]);
  }

  /** Satırları yükle ve sanal bağlantıları kur */
  yukle(satirlar: { kod: string; veri: Kayitli; surum: number }[]) {
    const simdi = Date.now();
    for (const s of satirlar) {
      if (this.odalar.has(s.kod) || !TURLER.includes(s.veri?.tur)) continue;
      const { ek = {}, ...oda } = s.veri;
      this.odalar.set(s.kod, oda as Oda);
      this.ilk.set(s.kod, { surum: s.surum, json: JSON.stringify(s.veri) });
      if (ek.iz && Object.keys(ek.iz).length) this.izleyici.set(s.kod, new Map(Object.entries(ek.iz)));
      for (const [k, v] of Object.entries(ek.kop || {})) this.kopZ.set(`${s.kod}:${k}`, v);
      if (ek.bot) this.vade.set(s.kod, ek.bot);
      const sonlar: Record<string, number> = {};
      for (const [id, v] of Object.entries(ek.bag || {})) {
        if (simdi - v.son > BAGLI_MS) {
          // Sessiz kaldı: bağlantısı düştü say (Node'daki kopar ile aynı)
          if (!this.izleyici.get(s.kod)?.delete(id)) this.kopZ.set(`${s.kod}:${this.sid(oda as Oda, id)}`, v.son);
          continue;
        }
        let m = this.baglar.get(s.kod);
        if (!m) this.baglar.set(s.kod, (m = new Map()));
        m.set(id, { ws: {}, uid: v.uid, id, ad: v.ad, kod: s.kod, son: v.son, sayac: 0, pencere: 0 });
        sonlar[id] = v.son;
      }
      this.sonlar.set(s.kod, sonlar);
    }
  }

  /** El başlatan iletilerden önce (baslat/sonrakiEl): yüklü odalardaki hesapların kalıcı ilerlemesini önbelleğe al */
  async ilerlemeHazirla(m: { t: string }) {
    if (m.t !== 'baslat' && m.t !== 'sonrakiEl') return;
    const turler = new Map<string, Set<string>>();
    for (const oda of this.odalar.values()) {
      if (!MOTORLAR[oda.tur]?.kaliciYukle) continue;
      const s = turler.get(oda.tur) || new Set<string>();
      for (const k of oda.oyuncular) if (!k.bot && k.uid) s.add(k.uid);
      turler.set(oda.tur, s);
    }
    for (const [tur, s] of turler) await this.kuyruk.ilerlemeOnYukle(tur as Oda['tur'], [...s]);
  }

  /** Bekleyen zamanlayıcıları yeniden kur (bot vadesi kayıttan gelir) */
  private zamanlayicilariKur() {
    for (const oda of this.odalar.values()) {
      this.aktif = oda.kod;
      this.surePlanla(oda);
      this.botPlanla(oda);
    }
    this.aktif = null;
  }

  isleIstek(q: Istek): Sonuc {
    this.ben = { ws: BEN, uid: q.uid, id: q.kimlik, ad: q.ad, kod: null, son: Date.now(), sayac: 0, pencere: 0 };
    // İsteyen bu odada bağlı/oturuyor/izliyorsa bağlantısını sanal bağlantının yerine koy
    if (q.kod && this.odalar.has(q.kod)) {
      const oda = this.odalar.get(q.kod)!;
      const kayitli = this.baglar.get(q.kod)?.has(q.kimlik) || oda.oyuncular.some((k) => k.id === this.sid(oda, q.kimlik)) || this.izleyici.get(q.kod)?.has(q.kimlik);
      if (kayitli) {
        let m = this.baglar.get(q.kod);
        if (!m) this.baglar.set(q.kod, (m = new Map()));
        m.set(q.kimlik, this.ben);
        this.ben.kod = q.kod;
        this.kopZ.delete(`${q.kod}:${this.sid(oda, q.kimlik)}`);
      }
    }
    this.zamanlayicilariKur();
    const m = q.m as { t: string; v?: unknown };
    if (m.t === 'akisToplu') {
      this.akisSessiz = true;
      for (const v of (Array.isArray(m.v) ? m.v : []).slice(0, 200)) this.isle(this.ben, { t: 'akis', v } as IstemciMesaj);
      this.akisSessiz = false;
    } else if (m.t !== 'tik') {
      this.isle(this.ben, q.m as IstemciMesaj);
    }
    this.vadesiGelenler();
    return { ben: this.benListe, diger: this.diger, tik: this.tikler(), benKod: this.ben.kod };
  }

  private vadesiGelenler() {
    for (let i = 0; i < 60; i++) {
      const simdi = Date.now();
      // Çekirdek süre zamanlayıcısına +60 ms pay ekler; vadesi geçmiş ya da 150 ms içinde dolacak işler şimdi çalışır
      const z = this.zamanlar.filter((x) => !x.iptal && x.at <= simdi + 150).sort((a, b) => a.at - b.at)[0];
      if (!z) return;
      z.iptal = true;
      this.aktif = z.kod;
      try { z.fn(); } catch (e) { console.error('[Masa] zamanlayıcı:', (e as Error)?.message); }
      this.aktif = null;
    }
  }

  /** Oda → en yakın vade (bot ya da süre) */
  private tikler() {
    const t: Record<string, number> = {};
    for (const [kod, h] of [...this.botZaman, ...this.sureZaman]) {
      const z = h as Zaman | undefined;
      if (z && !z.iptal) t[kod] = Math.min(t[kod] ?? Infinity, z.at);
    }
    return t;
  }

  /** Değişen odaları ve maç kayıtlarını tek işlemde yazar; sürüm tutmazsa Cakisma fırlatır */
  async yaz() {
    const yazilacak: { kod: string; veri: Kayitli | null; onceki: number | null }[] = [];
    const simdi = Date.now();
    for (const kod of new Set([...this.ilk.keys(), ...this.odalar.keys()])) {
      const oda = this.odalar.get(kod);
      const ilk = this.ilk.get(kod);
      if (!oda) { if (ilk) yazilacak.push({ kod, veri: null, onceki: ilk.surum }); continue; }
      const eskiSon = this.sonlar.get(kod) || {};
      const bag: NonNullable<Ek['bag']> = {};
      for (const [id, b] of this.baglar.get(kod) || []) {
        const son = b === this.ben ? (simdi - (eskiSon[id] || 0) > SON_YAZ_MS ? simdi : eskiSon[id]) : b.son;
        bag[id] = { uid: b.uid, ad: b.ad, son };
      }
      const kop: Record<string, number> = {};
      for (const [k, v] of this.kopZ) if (k.startsWith(kod + ':') && simdi - v < 86_400_000) kop[k.slice(kod.length + 1)] = v;
      const iz = Object.fromEntries(this.izleyici.get(kod) || []);
      const botV = (this.botZaman.get(kod) as Zaman | undefined);
      const veri: Kayitli = { ...oda, ek: { iz, kop, bag, bot: botV && !botV.iptal ? botV.at : undefined } };
      const json = JSON.stringify(veri);
      if (ilk && ilk.json === json) continue;
      yazilacak.push({ kod, veri: JSON.parse(json), onceki: ilk ? ilk.surum : null });
    }
    if (!yazilacak.length) { await this.kuyruk.uygula(); return; }
    await sql.begin(async (t) => {
      for (const y of yazilacak) {
        if (!y.veri) { await t`delete from masa_oda where kod = ${y.kod} and surum = ${y.onceki}`; continue; }
        const r = y.onceki == null
          ? await t`insert into masa_oda (kod, veri, asama, guncel, surum) values (${y.kod}, ${t.json(y.veri)}, ${y.veri.asama}, ${y.veri.guncel}, 1) on conflict (kod) do nothing returning kod`
          : await t`update masa_oda set veri = ${t.json(y.veri)}, asama = ${y.veri.asama}, guncel = ${y.veri.guncel}, surum = surum + 1 where kod = ${y.kod} and surum = ${y.onceki} returning kod`;
        if (!r.length) throw new Cakisma(y.kod);
      }
    });
    await this.kuyruk.uygula();
  }

  /** odalarım (lobi/oyun, bu oyuncunun koltuğu olan) */
  static ozetle(odalar: Oda[], ben: string) {
    return odalar.filter((o) => o.asama !== 'bitti' && o.oyuncular.some((k) => k.id === ben)).sort((a, b) => b.guncel - a.guncel).slice(0, 20)
      .map((o) => ({ kod: o.kod, tur: o.tur, asama: o.asama, durdu: o.durdu, oyuncular: o.oyuncular.filter((k) => k.id !== ben).map((k) => k.ad), elNo: o.elNo, guncel: o.guncel, kurucuBen: o.kurucu === ben }));
  }
  static motorVar(tur: string) { return Object.hasOwn(MOTORLAR, tur); }
}

/** Karıştırılan karakterlerle yazılmış kodun adayları (çekirdekteki kodBenzer ile aynı kural) */
export function kodAdaylari(kod: string): string[] {
  if (/^[ABCDEFGHJKLMNPRSTUVYZ2-9]{5}$/.test(kod)) return [kod];
  const es: Record<string, string[]> = { O: ['D'], '0': ['D'], Q: ['D'], I: ['L', 'J', 'T'], '1': ['L', 'J', 'T'], W: ['V'], X: ['Y', 'K'] };
  let a = [''];
  for (const c of kod) a = a.flatMap((x) => (es[c] || [c]).map((y) => x + y)).slice(0, 200);
  return [kod, ...a];
}
