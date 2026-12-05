/**
 * Masa deposu (Postgres) — sunucu/depo.ts'nin Edge karşılığı.
 * Çekirdek depoyu EŞZAMANLI çağırır; burada yazımlar kuyruğa alınır ve istek sonunda tek işlemde (transaction) uygulanır.
 * Okumalar (istatistik, geçmiş) eşzamansızdır ve yalnız REST yollarından çağrılır.
 */
import type { Sql } from 'npm:postgres@3.4.5';
import type { ElSonuc, Istatistik, OyunTur } from '../src/services/masa/tipler.ts';
import { sql } from './vt.ts';

type MacOyuncu = { id: string; uid: string | null; ad: string; bot: boolean; takim?: string };
type Islem = (t: Sql) => Promise<unknown>;

const ACIK_ALAN = new Set(['t', 'i', 'metin', 'renk', 'hedef', 'beyan', 'yon', 'adet', 'kartNo', 'sayi']);
function acikHamle(h: unknown): unknown {
  if (!h || typeof h !== 'object') return null;
  const o: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(h as Record<string, unknown>)) if (ACIK_ALAN.has(k) && (typeof v !== 'object' || v === null)) o[k] = v;
  return o;
}
function olayOzet(olaylar: { t: string }[]) {
  return olaylar.filter((o) => !(o as { kime?: string }).kime).slice(0, 12).map((o) => {
    const { t, ...r } = o as Record<string, unknown>;
    const kisa: Record<string, unknown> = { t };
    for (const [k, v] of Object.entries(r)) if (['o', 'kelime', 'neden', 'adet', 'renk', 'takim', 'puan', 'hedef', 'sonuc'].includes(k)) kisa[k] = v;
    return kisa;
  });
}

/** Kalıcı ilerlemesi olan oyunlar → tablo (supabase/migrations/20261208000000_atessu_ilerleme.sql) */
const ILERLEME_TABLO: Partial<Record<OyunTur, 'atessu_ilerleme'>> = { atessu: 'atessu_ilerleme' };

/** Çekirdeğe verilen eşzamanlı depo: yazımları kuyruğa alır */
export function kayitKuyrugu() {
  const kuyruk: Islem[] = [];
  /** Kalıcı ilerleme önbelleği (tur → uid → kayıt): çekirdek eşzamanlı okuduğu için istekten önce `ilerlemeOnYukle` doldurur */
  const ilerlemeler = new Map<string, Map<string, unknown>>();
  /** Ön yüklemesi BAŞARIYLA biten (tur:uid) çiftleri; kaydı olmayan hesap da burada olur */
  const yuklendi = new Set<string>();
  const depo = {
    /** Yüklenmemiş hesap varsa hata atar: çekirdek o elde kalıcı yazım yapmaz */
    ilerlemeOku(tur: OyunTur, uidler: string[]): Record<string, unknown> {
      if (ILERLEME_TABLO[tur]) for (const u of uidler) if (!yuklendi.has(`${tur}:${u}`)) throw new Error('kalıcı ilerleme yüklenmedi');
      const m = ilerlemeler.get(tur);
      return Object.fromEntries(uidler.filter((u) => m?.has(u)).map((u) => [u, m!.get(u)]));
    },
    /** Oku-birleştir-yaz tek işlemde, satır kilidiyle; hesabı olmayan (misafir) kimlik sessizce atlanır */
    ilerlemeGuncelle(tur: OyunTur, uid: string, birlestir: (eski: unknown) => unknown) {
      if (!ILERLEME_TABLO[tur]) return;
      kuyruk.push(async (t) => {
        const [h] = await t`select 1 from hesap where uid = ${uid}`;
        if (!h) return;
        const [r] = await t<{ ilerleme: unknown }>`select ilerleme from atessu_ilerleme where uid = ${uid} for update`;
        const yeni = birlestir(r ? r.ilerleme : null);
        await t`insert into atessu_ilerleme (uid, ilerleme, guncel) values (${uid}, ${t.json(yeni as never)}, ${Date.now()})
          on conflict (uid) do update set ilerleme = excluded.ilerleme, guncel = excluded.guncel`;
      });
    },
    odaYaz() { /* odayı Edge işleyicisi kendisi yazar (sürüm denetimiyle) */ },
    macBasla(id: string, kod: string, tur: OyunTur, ayar: unknown, oyuncular: MacOyuncu[]) {
      const z = Date.now();
      kuyruk.push(async (t) => {
        await t`insert into mac (id, kod, tur, ayar, oyuncular, baslangic, guncel) values (${id}, ${kod}, ${tur}, ${t.json(ayar)}, ${t.json(oyuncular.map(({ id: k, ad, bot, takim }) => ({ id: k, ad, bot, takim: takim ?? null })))}, ${z}, ${z})
                on conflict (id) do nothing`;
        for (const o of oyuncular) if (o.uid && !o.bot) await t`insert into mac_uye (mac_id, uid) values (${id}, ${o.uid}) on conflict do nothing`;
      });
    },
    macUye(id: string, uid: string) { kuyruk.push((t) => t`insert into mac_uye (mac_id, uid) values (${id}, ${uid}) on conflict do nothing`); },
    macBitti(id: string, skor: Record<string, number>) { const z = Date.now(); kuyruk.push((t) => t`update mac set bitis = ${z}, guncel = ${z}, skor = ${t.json(skor)} where id = ${id}`); },
    /** Öğrenen sözlük: kişi başına bir oy (son oyu geçerli) */
    kelimeOyu(kelime: string, oylar: { kimlik: string; kabul: boolean }[]) {
      const z = Date.now();
      kuyruk.push(async (t) => {
        for (const o of oylar) await t`insert into kelime_oy (kelime, kimlik, kabul, guncel) values (${kelime}, ${o.kimlik}, ${o.kabul}, ${z})
          on conflict (kelime, kimlik) do update set kabul = excluded.kabul, guncel = excluded.guncel`;
      });
    },
    hamleYaz(macId: string, elNo: number, kimlik: string, hamle: unknown, olaylar: { t: string }[]) {
      const z = Date.now(), h = acikHamle(hamle), o = olayOzet(olaylar);
      kuyruk.push((t) => t`insert into mac_hamle (mac_id, el_no, sira, kimlik, hamle, olaylar, z)
        select ${macId}, ${elNo}, coalesce(max(sira), -1) + 1, ${kimlik}, ${t.json(h)}, ${t.json(o)}, ${z} from mac_hamle where mac_id = ${macId} and el_no = ${elNo}`);
    },
    elYaz(macId: string, kod: string, tur: OyunTur, elNo: number, s: ElSonuc, oyuncular: MacOyuncu[], skor: Record<string, number>) {
      const z = Date.now();
      kuyruk.push(async (t) => {
        const [el] = await t<{ id: number }>`insert into mac_el (mac_id, kod, tur, el_no, neden, kazananlar, at) values (${macId}, ${kod}, ${tur}, ${elNo}, ${s.neden}, ${t.json(s.kazananlar)}, ${z}) returning id`;
        for (const satir of s.satirlar) {
          const k = oyuncular.find((x) => x.id === satir.id);
          if (!k) continue;
          await t`insert into mac_el_oyuncu (el_id, uid, kimlik, ad, bot, takim, puan, kalan, ceza, kazandi, aciklama)
            values (${el.id}, ${k.bot ? null : k.uid}, ${k.id}, ${k.ad}, ${k.bot}, ${k.takim ?? null}, ${satir.puan}, ${satir.kalan}, ${satir.cezalar.length}, ${satir.kazandi}, ${satir.aciklama ?? null})`;
        }
        await t`update mac set el_sayisi = el_sayisi + 1, guncel = ${z}, skor = ${t.json(skor)} where id = ${macId}`;
      });
    },
  };
  /** El başlatabilecek istekten önce: odalardaki hesapların kayıtlı ilerlemesini önbelleğe al */
  async function ilerlemeOnYukle(tur: OyunTur, uidler: string[]) {
    if (!ILERLEME_TABLO[tur] || !uidler.length) return;
    const r = await sql<{ uid: string; ilerleme: unknown }>`select uid, ilerleme from atessu_ilerleme where uid = any(${uidler}::text[])`;
    let m = ilerlemeler.get(tur);
    if (!m) ilerlemeler.set(tur, (m = new Map()));
    for (const x of r) m.set(x.uid, x.ilerleme);
    for (const u of uidler) yuklendi.add(`${tur}:${u}`);
  }
  return { depo, ilerlemeOnYukle, async uygula() { if (kuyruk.length) await sql.begin(async (t) => { for (const f of kuyruk) await f(t); }); } };
}

/* ---------------- okumalar ---------------- */
export async function istatistik(uid: string): Promise<Istatistik> {
  const genel = await sql`select e.tur, count(*)::int el, count(*) filter (where o.kazandi)::int kazanma, coalesce(sum(o.puan),0)::int puan,
    coalesce(sum(o.ceza),0)::int ceza, max(o.puan)::int en_iyi, min(o.puan)::int en_kotu
    from mac_el_oyuncu o join mac_el e on e.id = o.el_id where o.uid = ${uid} group by e.tur order by el desc`;
  const rak = await sql`select r.kimlik, r.ad, e.tur, b.kazandi bk, r.kazandi rk, b.puan bp, r.puan rp
    from mac_el_oyuncu b join mac_el e on e.id = b.el_id join mac_el_oyuncu r on r.el_id = b.el_id and r.kimlik <> b.kimlik and not r.bot
    where b.uid = ${uid} order by e.at desc limit 5000`;
  const harita = new Map<string, { kimlik: string; ad: string; el: number; benKazandim: number; oKazandi: number; benPuan: number; oPuan: number; turler: Partial<Record<OyunTur, number>> }>();
  for (const x of rak) {
    let h = harita.get(x.kimlik);
    if (!h) harita.set(x.kimlik, (h = { kimlik: x.kimlik, ad: x.ad, el: 0, benKazandim: 0, oKazandi: 0, benPuan: 0, oPuan: 0, turler: {} }));
    h.el++; if (x.bk && !x.rk) h.benKazandim++; if (x.rk && !x.bk) h.oKazandi++;
    h.benPuan += x.bp; h.oPuan += x.rp; h.turler[x.tur as OyunTur] = (h.turler[x.tur as OyunTur] || 0) + 1;
  }
  const son = await sql`select e.kod, e.tur, e.el_no, e.at, b.puan, b.kalan, b.ceza, b.kazandi,
    (select string_agg(x.ad, '|') from mac_el_oyuncu x where x.el_id = e.id and x.kimlik <> b.kimlik) rakipler
    from mac_el_oyuncu b join mac_el e on e.id = b.el_id where b.uid = ${uid} order by e.at desc limit 40`;
  return {
    genel: genel.map((x) => ({ tur: x.tur, el: x.el, kazanma: x.kazanma, puan: x.puan, ceza: x.ceza, enIyi: x.en_iyi, enKotu: x.en_kotu })),
    rakipler: [...harita.values()].sort((a, b) => b.el - a.el).slice(0, 100),
    son: son.map((x) => ({ kod: x.kod, tur: x.tur, elNo: x.el_no, at: Number(x.at), puan: x.puan, kalan: x.kalan, ceza: x.ceza, kazandi: !!x.kazandi, rakipler: x.rakipler ? String(x.rakipler).split('|').sort() : [] })),
  } as Istatistik;
}
export async function gecmis(uid: string, sayfa = 0) {
  const r = await sql`select m.* from mac m join mac_uye u on u.mac_id = m.id where u.uid = ${uid} and m.el_sayisi > 0 order by m.guncel desc limit 20 offset ${sayfa * 20}`;
  return r.map((m) => ({ id: m.id, kod: m.kod, tur: m.tur, baslangic: Number(m.baslangic), guncel: Number(m.guncel), bitis: m.bitis ? Number(m.bitis) : null, elSayisi: m.el_sayisi, oyuncular: m.oyuncular, skor: m.skor }));
}
export async function macDetay(uid: string, id: string) {
  const [u] = await sql`select 1 from mac_uye where mac_id = ${id} and uid = ${uid}`;
  if (!u) return null;
  const [m] = await sql`select * from mac where id = ${id}`;
  if (!m) return null;
  const eller = await sql`select * from mac_el where mac_id = ${id} order by el_no`;
  const satirlar = await sql`select el_id, kimlik, ad, bot, takim, puan, kalan, ceza, kazandi, aciklama from mac_el_oyuncu where el_id in (select id from mac_el where mac_id = ${id})`;
  return {
    id: m.id, kod: m.kod, tur: m.tur, ayar: m.ayar, baslangic: Number(m.baslangic), bitis: m.bitis ? Number(m.bitis) : null, oyuncular: m.oyuncular, skor: m.skor,
    eller: eller.map((e) => ({ elNo: e.el_no, neden: e.neden, at: Number(e.at), kazananlar: e.kazananlar, satirlar: satirlar.filter((s) => s.el_id === e.id).map(({ el_id: _x, ...s }) => s) })),
  };
}
export async function elAdimlari(uid: string, id: string, elNo: number) {
  const [u] = await sql`select 1 from mac_uye where mac_id = ${id} and uid = ${uid}`;
  const [e] = await sql`select 1 from mac_el where mac_id = ${id} and el_no = ${elNo}`;
  if (!u || !e) return null;
  const l = await sql`select sira, kimlik, hamle, olaylar, z from mac_hamle where mac_id = ${id} and el_no = ${elNo} order by sira`;
  return l.map((h) => ({ sira: h.sira, kimlik: h.kimlik, hamle: h.hamle, olaylar: h.olaylar, z: Number(h.z) }));
}
