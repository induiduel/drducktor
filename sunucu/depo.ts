/**
 * Masa deposu (SQLite, data/oyun.db): oda durumları, maçlar, el sonuçları, hamle kaydı, istatistik ve geçmiş.
 * Masa sunucusu (src/services/masa/sunucu.ts) veritabanını yalnız bu arayüzle görür.
 *
 * Kayıt modeli:
 *   masa_oda    — açık odaların tam durumu (sunucu yeniden başlayınca oyun kaldığı yerden sürer)
 *   mac         — kurucunun "Başlat"ından maç bitene dek bir satır (tür, ayar, oyuncular, skor)
 *   mac_el      — biten her el; mac_el_oyuncu — oyuncu başına puan/kazanma (istatistiğin kaynağı)
 *   mac_hamle   — maçtaki HER hamle sırasıyla (kim, ne, ne zaman, ne oldu) → geçmiş ve adım adım inceleme
 * Gizlilik: geçmiş yalnız o maçta oynamış hesaplara açılır; hamle ayrıntısı yalnız biten eller için gösterilir.
 */
import type { ElSonuc, Istatistik, OyunTur } from '../src/services/masa/tipler';
import { db } from './hesap';
import { ogrenilenEkle, ogrenilirMi } from '../src/services/masa/motor/kelimeSozluk';

db.exec(`
  create table if not exists masa_oda (kod text primary key, veri text not null, asama text not null, guncel integer not null);
  create table if not exists mac (
    id text primary key, kod text not null, tur text not null, ayar text not null, oyuncular text not null,
    baslangic integer not null, guncel integer not null, bitis integer, el_sayisi integer not null default 0, skor text not null default '{}'
  );
  create table if not exists mac_uye (mac_id text not null references mac(id) on delete cascade, uid text not null, primary key (mac_id, uid));
  create index if not exists mac_uye_uid on mac_uye(uid);
  create table if not exists mac_el (
    id integer primary key autoincrement, mac_id text not null references mac(id) on delete cascade, kod text not null, tur text not null,
    el_no integer not null, neden text not null, kazananlar text not null, at integer not null
  );
  create index if not exists mac_el_mac on mac_el(mac_id);
  create table if not exists mac_el_oyuncu (
    el_id integer not null references mac_el(id) on delete cascade, uid text, kimlik text not null, ad text not null, bot integer not null,
    takim text, puan integer not null, kalan integer not null, ceza integer not null, kazandi integer not null, aciklama text
  );
  create index if not exists mac_el_oyuncu_uid on mac_el_oyuncu(uid);
  create index if not exists mac_el_oyuncu_el on mac_el_oyuncu(el_id);
  create table if not exists mac_hamle (
    mac_id text not null, el_no integer not null, sira integer not null, kimlik text not null, hamle text not null, olaylar text not null, z integer not null,
    primary key (mac_id, el_no, sira)
  );
  create table if not exists atessu_ilerleme (uid text primary key references hesap(uid) on delete cascade, ilerleme text not null, guncel integer not null);
  create table if not exists kelime_oy (kelime text not null, kimlik text not null, kabul integer not null, guncel integer not null, primary key (kelime, kimlik));
`);
const KELIME_SAYIM = 'select kelime, sum(kabul) as kabul, sum(1 - kabul) as red from kelime_oy';
// Öğrenen sözlük: daha önce yeterince onaylanmış kelimeler açılışta yüklenir
ogrenilenEkle((db.prepare(`${KELIME_SAYIM} group by kelime`).all() as { kelime: string; kabul: number; red: number }[])
  .filter((r) => ogrenilirMi(r.kabul, r.red)).map((r) => r.kelime));

export interface MacOyuncu { id: string; uid: string | null; ad: string; bot: boolean; takim?: string }
export interface OdaKayit { kod: string; asama: string; [k: string]: unknown }

/** Kalıcı ilerlemesi olan oyunlar → tablo (Postgres'te supabase/migrations/20261208000000_atessu_ilerleme.sql) */
const ILERLEME_TABLO: Partial<Record<OyunTur, string>> = { atessu: 'atessu_ilerleme' };
const json = (s: unknown, yedek: unknown) => { try { return JSON.parse(String(s)); } catch { return yedek; } };
const GUN = 86_400_000;

/**
 * Hamlenin yalnız herkese açık alanları kaydedilir. Kart/taş kimliği gibi alanlar canlı oyunda başkalarına
 * gösterilmeyebilir (ör. Yalancı modunda kapalı oynanan kart, rakibe verilen kartlar) → geçmişte de gösterilmez.
 */
const ACIK_ALAN = new Set(['t', 'i', 'metin', 'renk', 'hedef', 'beyan', 'yon', 'adet', 'kartNo', 'sayi']);
function acikHamle(h: unknown): unknown {
  if (!h || typeof h !== 'object') return null;
  const o: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(h as Record<string, unknown>)) if (ACIK_ALAN.has(k) && (typeof v !== 'object' || v === null)) o[k] = v;
  return o;
}

/** Hamleler sıralı numara alır; RAM'de sayaç (maç+el başına) */
const sayac = new Map<string, number>();

export const depo = {
  /* ---------- odalar ---------- */
  odaYaz(kod: string, oda: OdaKayit | null) {
    if (!oda) { db.prepare('delete from masa_oda where kod = ?').run(kod); return; }
    db.prepare(`insert into masa_oda (kod, veri, asama, guncel) values (?, ?, ?, ?)
      on conflict(kod) do update set veri = excluded.veri, asama = excluded.asama, guncel = excluded.guncel`)
      .run(kod, JSON.stringify({ ...oda, geri: undefined }), oda.asama, Date.now());
  },
  odalariOku(): unknown[] {
    const z = Date.now();
    db.prepare(`delete from masa_oda where guncel < ? or (asama in ('bitti','lobi') and guncel < ?)`).run(z - 14 * GUN, z - GUN);
    return (db.prepare('select veri from masa_oda').all() as { veri: string }[]).map((r) => json(r.veri, null)).filter(Boolean);
  },

  /* ---------- maç ---------- */
  macBasla(id: string, kod: string, tur: OyunTur, ayar: unknown, oyuncular: MacOyuncu[]) {
    const z = Date.now();
    db.prepare('insert or replace into mac (id, kod, tur, ayar, oyuncular, baslangic, guncel) values (?, ?, ?, ?, ?, ?, ?)')
      .run(id, kod, tur, JSON.stringify(ayar), JSON.stringify(oyuncular.map(({ id: k, ad, bot, takim }) => ({ id: k, ad, bot, takim }))), z, z);
    const uye = db.prepare('insert or ignore into mac_uye (mac_id, uid) values (?, ?)');
    for (const o of oyuncular) if (o.uid && !o.bot) uye.run(id, o.uid);
  },
  /** Oyuna sonradan oturan (koltuk devri) de maçın üyesi olur */
  /** Öğrenen sözlük: kişi başına bir oy (son oyu geçerli); yeterince kişi kabul ederse kelime sözlüğe girer */
  kelimeOyu(kelime: string, oylar: { kimlik: string; kabul: boolean }[]) {
    const yaz = db.prepare(`insert into kelime_oy (kelime, kimlik, kabul, guncel) values (?, ?, ?, ?)
      on conflict (kelime, kimlik) do update set kabul = excluded.kabul, guncel = excluded.guncel`);
    for (const o of oylar) yaz.run(kelime, o.kimlik, o.kabul ? 1 : 0, Date.now());
    const r = db.prepare(`${KELIME_SAYIM} where kelime = ?`).get(kelime) as { kabul: number; red: number };
    if (ogrenilirMi(r.kabul, r.red)) ogrenilenEkle([kelime]);
  },
  macUye(id: string, uid: string) { db.prepare('insert or ignore into mac_uye (mac_id, uid) values (?, ?)').run(id, uid); },
  macBitti(id: string, skor: Record<string, number>) {
    db.prepare('update mac set bitis = ?, guncel = ?, skor = ? where id = ?').run(Date.now(), Date.now(), JSON.stringify(skor), id);
  },

  /* ---------- hesaba kalıcı oyun ilerlemesi (yalnız sunucu yazar) ---------- */
  /** Hesapların kayıtlı ilerlemesi (kaydı olmayan / hesabı olmayan atlanır) */
  ilerlemeOku(tur: OyunTur, uidler: string[]): Record<string, unknown> {
    const tablo = ILERLEME_TABLO[tur];
    const o: Record<string, unknown> = {};
    if (!tablo) return o;
    for (const uid of uidler) {
      const r = db.prepare(`select ilerleme from ${tablo} where uid = ?`).get(uid) as { ilerleme: string } | undefined;
      if (r) o[uid] = json(r.ilerleme, null);
    }
    return o;
  },
  /** Kayıtlı ilerlemeyi birleştirerek yazar; hesabı olmayan (misafir) kimlik sessizce atlanır */
  ilerlemeGuncelle(tur: OyunTur, uid: string, birlestir: (eski: unknown) => unknown) {
    const tablo = ILERLEME_TABLO[tur];
    if (!tablo || !db.prepare('select 1 from hesap where uid = ?').get(uid)) return;
    // node:sqlite eşzamanlı: oku-birleştir-yaz arasına başka iş giremez
    const r = db.prepare(`select ilerleme from ${tablo} where uid = ?`).get(uid) as { ilerleme: string } | undefined;
    db.prepare(`insert into ${tablo} (uid, ilerleme, guncel) values (?, ?, ?) on conflict(uid) do update set ilerleme = excluded.ilerleme, guncel = excluded.guncel`)
      .run(uid, JSON.stringify(birlestir(r ? json(r.ilerleme, null) : null)), Date.now());
  },

  /* ---------- hamle kaydı ---------- */
  hamleYaz(macId: string, elNo: number, kimlik: string, hamle: unknown, olaylar: { t: string }[]) {
    const a = `${macId}:${elNo}`;
    let n = sayac.get(a);
    if (n === undefined) n = ((db.prepare('select max(sira) m from mac_hamle where mac_id = ? and el_no = ?').get(macId, elNo) as { m: number | null })?.m ?? -1);
    n += 1; sayac.set(a, n);
    if (sayac.size > 5000) sayac.clear();
    // Olaylardan yalnız tür + açık alanlar (kime'ye özel gizli bilgi yazılmaz)
    const ozet = olaylar.filter((o) => !(o as { kime?: string }).kime).slice(0, 12).map((o) => {
      const { t, ...r } = o as Record<string, unknown>;
      const kisa: Record<string, unknown> = { t };
      for (const [k, v] of Object.entries(r)) if (['o', 'kelime', 'neden', 'adet', 'renk', 'takim', 'puan', 'hedef', 'sonuc'].includes(k)) kisa[k] = v;
      return kisa;
    });
    const h = JSON.stringify(acikHamle(hamle));
    db.prepare('insert or replace into mac_hamle (mac_id, el_no, sira, kimlik, hamle, olaylar, z) values (?, ?, ?, ?, ?, ?, ?)')
      .run(macId, elNo, n, kimlik, h.length > 2000 ? h.slice(0, 2000) : h, JSON.stringify(ozet), Date.now());
  },

  /* ---------- el sonucu ---------- */
  elYaz(macId: string, kod: string, tur: OyunTur, elNo: number, s: ElSonuc, oyuncular: MacOyuncu[], skor: Record<string, number>) {
    const z = Date.now();
    const r = db.prepare('insert into mac_el (mac_id, kod, tur, el_no, neden, kazananlar, at) values (?, ?, ?, ?, ?, ?, ?)')
      .run(macId, kod, tur, elNo, s.neden, JSON.stringify(s.kazananlar), z);
    const elId = Number(r.lastInsertRowid);
    const yaz = db.prepare('insert into mac_el_oyuncu (el_id, uid, kimlik, ad, bot, takim, puan, kalan, ceza, kazandi, aciklama) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    for (const satir of s.satirlar) {
      const k = oyuncular.find((x) => x.id === satir.id);
      if (!k) continue;
      yaz.run(elId, k.bot ? null : k.uid, k.id, k.ad, k.bot ? 1 : 0, k.takim || null, satir.puan, satir.kalan, satir.cezalar.length, satir.kazandi ? 1 : 0, satir.aciklama || null);
    }
    db.prepare('update mac set el_sayisi = el_sayisi + 1, guncel = ?, skor = ? where id = ?').run(z, JSON.stringify(skor), macId);
    sayac.delete(`${macId}:${elNo}`);
  },

  /* ---------- istatistik ---------- */
  istatistik(uid: string): Istatistik {
    const genel = db.prepare(`
      select e.tur, count(*) el, sum(o.kazandi) kazanma, coalesce(sum(o.puan),0) puan, coalesce(sum(o.ceza),0) ceza, max(o.puan) en_iyi, min(o.puan) en_kotu
      from mac_el_oyuncu o join mac_el e on e.id = o.el_id where o.uid = ? group by e.tur order by el desc`).all(uid) as any[];
    const rak = db.prepare(`
      select r.kimlik, r.ad, e.tur, e.at, b.kazandi bk, r.kazandi rk, b.puan bp, r.puan rp
      from mac_el_oyuncu b join mac_el e on e.id = b.el_id
      join mac_el_oyuncu r on r.el_id = b.el_id and r.kimlik <> b.kimlik and r.bot = 0
      where b.uid = ? order by e.at desc limit 5000`).all(uid) as any[];
    const harita = new Map<string, { kimlik: string; ad: string; el: number; benKazandim: number; oKazandi: number; benPuan: number; oPuan: number; turler: Partial<Record<OyunTur, number>> }>();
    for (const x of rak) {
      let h = harita.get(x.kimlik);
      if (!h) harita.set(x.kimlik, (h = { kimlik: x.kimlik, ad: x.ad, el: 0, benKazandim: 0, oKazandi: 0, benPuan: 0, oPuan: 0, turler: {} }));
      h.el++; if (x.bk && !x.rk) h.benKazandim++; if (x.rk && !x.bk) h.oKazandi++;
      h.benPuan += x.bp; h.oPuan += x.rp; h.turler[x.tur as OyunTur] = (h.turler[x.tur as OyunTur] || 0) + 1;
    }
    const son = db.prepare(`
      select e.kod, e.tur, e.el_no, e.at, b.puan, b.kalan, b.ceza, b.kazandi,
        (select group_concat(x.ad, '|') from mac_el_oyuncu x where x.el_id = e.id and x.kimlik <> b.kimlik) rakipler
      from mac_el_oyuncu b join mac_el e on e.id = b.el_id where b.uid = ? order by e.at desc limit 40`).all(uid) as any[];
    return {
      genel: genel.map((x) => ({ tur: x.tur, el: x.el, kazanma: x.kazanma || 0, puan: x.puan, ceza: x.ceza, enIyi: x.en_iyi, enKotu: x.en_kotu })),
      rakipler: [...harita.values()].sort((a, b) => b.el - a.el).slice(0, 100),
      son: son.map((x) => ({ kod: x.kod, tur: x.tur, elNo: x.el_no, at: x.at, puan: x.puan, kalan: x.kalan, ceza: x.ceza, kazandi: !!x.kazandi, rakipler: x.rakipler ? String(x.rakipler).split('|').sort() : [] })),
    };
  },

  /* ---------- geçmiş ---------- */
  gecmis(uid: string, sayfa = 0) {
    const satir = db.prepare(`
      select m.* from mac m join mac_uye u on u.mac_id = m.id where u.uid = ? and m.el_sayisi > 0
      order by m.guncel desc limit 20 offset ?`).all(uid, sayfa * 20) as any[];
    return satir.map((m) => ({
      id: m.id, kod: m.kod, tur: m.tur, baslangic: m.baslangic, guncel: m.guncel, bitis: m.bitis, elSayisi: m.el_sayisi,
      oyuncular: json(m.oyuncular, []), skor: json(m.skor, {}),
    }));
  },
  macDetay(uid: string, id: string) {
    if (!db.prepare('select 1 from mac_uye where mac_id = ? and uid = ?').get(id, uid)) return null;
    const m = db.prepare('select * from mac where id = ?').get(id) as any;
    if (!m) return null;
    const eller = (db.prepare('select * from mac_el where mac_id = ? order by el_no').all(id) as any[]).map((e) => ({
      elNo: e.el_no, neden: e.neden, at: e.at, kazananlar: json(e.kazananlar, []),
      satirlar: (db.prepare('select kimlik, ad, bot, takim, puan, kalan, ceza, kazandi, aciklama from mac_el_oyuncu where el_id = ?').all(e.id) as any[])
        .map((x) => ({ ...x, bot: !!x.bot, kazandi: !!x.kazandi })),
    }));
    return {
      id: m.id, kod: m.kod, tur: m.tur, ayar: json(m.ayar, {}), baslangic: m.baslangic, bitis: m.bitis, oyuncular: json(m.oyuncular, []), skor: json(m.skor, {}), eller,
    };
  },
  /** Bir elin adımları — yalnız biten el ve yalnız maçın üyesine */
  elAdimlari(uid: string, id: string, elNo: number) {
    if (!db.prepare('select 1 from mac_uye where mac_id = ? and uid = ?').get(id, uid)) return null;
    if (!db.prepare('select 1 from mac_el where mac_id = ? and el_no = ?').get(id, elNo)) return null;
    return (db.prepare('select sira, kimlik, hamle, olaylar, z from mac_hamle where mac_id = ? and el_no = ? order by sira').all(id, elNo) as any[])
      .map((h) => ({ sira: h.sira, kimlik: h.kimlik, hamle: json(h.hamle, null), olaylar: json(h.olaylar, []), z: h.z }));
  },
};
export type Depo = typeof depo;
