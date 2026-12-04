/**
 * Ebeveyn denetimi (Postgres) — sunucu/ebeveyn.ts'nin Edge karşılığı (aynı sözleşme).
 *   GET /ebeveyn · POST /ebeveyn/kod | /ebeveyn/bagla | /ebeveyn/ayar | /ebeveyn/coz | /ebeveyn/sure
 */
import { sql } from './vt.ts';
import { bildirimYaz, gorundu, jetonUid, uidBul, type Yanit } from './hesapPg.ts';
import { YENI_HESAP_MS, DENEME_GENEL, DENEME_KISI, DENEME_PENCERE_MS, KOD_UZUNLUK, kodTemiz, kodUret } from '../src/services/hesap/ebeveynKod.ts';

export interface EbeveynAyar { gunlukDk: number; sohbet: boolean; yabanciMasa: boolean; kartOyunlari: boolean; geceKilidi: boolean }
export const AYAR_VARSAYILAN: EbeveynAyar = { gunlukDk: 0, sohbet: true, yabanciMasa: true, kartOyunlari: true, geceKilidi: false };
const DK_SECENEK = [0, 30, 60, 90, 120];
const KOD_MS = 10 * 60_000, NABIZ_MS = 55_000, GUN_MS = 86_400_000;
const EBEVEYN_MAKS = 2, COCUK_MAKS = 10;
const tamam = (govde: unknown): Yanit => ({ durum: 200, govde });
const hata = (durum: number, error: string): Yanit => ({ durum, govde: { error } });

const gunFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' });
export const gunAdi = (z = Date.now()) => gunFmt.format(new Date(z));

const sinir = new Map<string, { n: number; z: number }>();
function hizSinir(anahtar: string, n: number, ms: number) {
  const z = Date.now(), s = sinir.get(anahtar);
  if (!s || z - s.z > ms) { sinir.set(anahtar, { n: 1, z }); if (sinir.size > 20000) sinir.clear(); return true; }
  return ++s.n <= n;
}

export function ayarDogrula(p: unknown): Partial<EbeveynAyar> | null {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return null;
  const s: Partial<EbeveynAyar> = {};
  for (const [k, v] of Object.entries(p as Record<string, unknown>)) {
    if (k === 'gunlukDk') { if (typeof v !== 'number' || !DK_SECENEK.includes(v)) return null; s.gunlukDk = v; }
    else if (k === 'sohbet' || k === 'yabanciMasa' || k === 'kartOyunlari' || k === 'geceKilidi') { if (typeof v !== 'boolean') return null; s[k] = v; }
    else return null;
  }
  return s;
}

/** Çocuğun ayarı; bağlı ebeveyni yoksa null */
export async function cocukAyar(uid: string): Promise<EbeveynAyar | null> {
  const [r] = await sql<{ ayar: Partial<EbeveynAyar> | null }>`select (select ayar from ebeveyn_ayar where cocuk = ${uid}) ayar from ebeveyn_bag where cocuk = ${uid} limit 1`;
  return r ? { ...AYAR_VARSAYILAN, ...(r.ayar || {}) } : null;
}
async function bugunDk(uid: string) { const [r] = await sql<{ dk: number }>`select dk from oyun_sure where uid = ${uid} and gun = ${gunAdi()}`; return r ? Number(r.dk) : 0; }
async function hafta(uid: string): Promise<number[]> {
  const z = Date.now(), gunler = Array.from({ length: 7 }, (_, i) => gunAdi(z - (6 - i) * GUN_MS));
  const satir = await sql<{ gun: string; dk: number }>`select gun, dk from oyun_sure where uid = ${uid} and gun >= ${gunler[0]}`;
  return gunler.map((g) => Number(satir.find((s) => s.gun === g)?.dk || 0));
}
async function bagliMi(ebeveyn: string, cocuk: string) { const [r] = await sql`select 1 from ebeveyn_bag where ebeveyn = ${ebeveyn} and cocuk = ${cocuk}`; return !!r; }
async function cocukGorunum(c: { uid: string; kimlik: string; ad: string; renk: string }) {
  return { kimlik: c.kimlik, ad: c.ad, renk: c.renk, bugunDk: await bugunDk(c.uid), hafta: await hafta(c.uid), ayar: (await cocukAyar(c.uid)) ?? { ...AYAR_VARSAYILAN } };
}

export async function ebeveynYolu(yontem: string, yol: string, govde: Record<string, any>, jeton: string): Promise<Yanit | null> {
  if (yol !== '/ebeveyn' && !yol.startsWith('/ebeveyn/')) return null;
  const k = await jetonUid(jeton);
  if (!k) return hata(401, 'Oturum yok.');
  const uid = k.uid;
  await gorundu(uid);

  if (yontem === 'GET' && yol === '/ebeveyn') {
    const cs = await sql<{ uid: string; kimlik: string; ad: string; renk: string }>`select h.uid, h.kimlik, h.ad, h.renk from ebeveyn_bag b join hesap h on h.uid = b.cocuk where b.ebeveyn = ${uid} order by b.zaman`;
    const cocuklar = await Promise.all(cs.map(cocukGorunum));
    const ebeveynler = await sql`select h.kimlik, h.ad, h.renk from ebeveyn_bag b join hesap h on h.uid = b.ebeveyn where b.cocuk = ${uid} order by b.zaman`;
    return tamam({ cocuklar, ebeveynler, benimAyarim: await cocukAyar(uid), bugunDk: await bugunDk(uid) });
  }
  if (yontem === 'POST' && yol === '/ebeveyn/kod') {
    if (!hizSinir('ebkod:' + uid, 10, 600_000)) return hata(429, 'Çok fazla kod ürettin; biraz bekle.');
    const z = Date.now(), bitis = z + KOD_MS;
    await sql`delete from ebeveyn_kod where bitis < ${z}`;
    for (let i = 0; i < 20; i++) {
      const kod = kodUret((n) => crypto.getRandomValues(new Uint8Array(n)));
      try {
        await sql`insert into ebeveyn_kod (cocuk, kod, bitis) values (${uid}, ${kod}, ${bitis}) on conflict (cocuk) do update set kod = excluded.kod, bitis = excluded.bitis`;
        return tamam({ kod, bitis });
      } catch { /* kod çakıştı; yeniden dene */ }
    }
    return hata(500, 'Kod üretilemedi; yeniden dene.');
  }
  if (yontem === 'POST' && yol === '/ebeveyn/bagla') {
    const kod = kodTemiz(govde.kod);
    if (kod.length !== KOD_UZUNLUK) return hata(400, `Kod ${KOD_UZUNLUK} karakter olmalı.`);
    // Deneme önce yazılır, sonra kilit altında sayılır (eşzamanlı istekler sınırı aşamaz); doğru kodda silinir.
    // Sınır kullanıcı başınadır; site geneli sayı yalnız uyarı verir, kimseyi kilitlemez. Asıl koruma kodun uzunluğu (31^8).
    const z = Date.now(), pencere = z - DENEME_PENCERE_MS;
    await sql`delete from ebeveyn_deneme where zaman < ${pencere}`;
    // kullanıcı başına kilit: aynı anda gelen istekler sırayla sayılır
    const d = await sql.begin(async (t) => {
      await t`select pg_advisory_xact_lock(hashtext(${'ebbagla:' + uid}))`;
      const [y] = await t<{ id: string }>`insert into ebeveyn_deneme (uid, zaman) values (${uid}, ${z}) returning ctid::text id`;
      const [c] = await t<{ kisi: number; genel: number }>`select count(*) filter (where uid = ${uid})::int kisi, count(*)::int genel from ebeveyn_deneme where zaman >= ${pencere}`;
      return { id: y.id, kisi: c.kisi, genel: c.genel };
    });
    if (d.kisi > DENEME_KISI) return hata(429, 'Çok fazla deneme; 10 dakika sonra yeniden dene.');
    if (d.genel >= DENEME_GENEL) {
      // site geneli yoğun tahmin: yeni (24 saatten genç) hesaplar durur, eski hesaplar etkilenmez
      if (d.genel === DENEME_GENEL) console.warn(`[ebeveyn] son 10 dakikada ${d.genel} bağlama denemesi: olası kod tahmini.`);
      const [h] = await sql<{ olusturma: number }>`select olusturma from hesap where uid = ${uid}`;
      if (z - Number(h?.olusturma ?? 0) < YENI_HESAP_MS) return hata(429, 'Şu an çok fazla deneme var; biraz sonra yeniden dene.');
    }
    const [s] = await sql<{ cocuk: string }>`select cocuk from ebeveyn_kod where kod = ${kod} and bitis > ${z}`;
    if (!s) return hata(404, 'Kod geçersiz ya da süresi dolmuş.');
    if (s.cocuk === uid) return hata(400, 'Kendine ebeveyn olamazsın.');
    if (await bagliMi(uid, s.cocuk)) return hata(409, 'Bu hesap zaten bağlı.');
    const [{ n: eb }] = await sql<{ n: number }>`select count(*)::int n from ebeveyn_bag where cocuk = ${s.cocuk}`;
    if (eb >= EBEVEYN_MAKS) return hata(409, 'Bu hesaba en çok 2 ebeveyn bağlanabilir.');
    const [{ n: co }] = await sql<{ n: number }>`select count(*)::int n from ebeveyn_bag where ebeveyn = ${uid}`;
    if (co >= COCUK_MAKS) return hata(409, 'En çok 10 çocuk hesabı bağlayabilirsin.');
    await sql`insert into ebeveyn_bag (ebeveyn, cocuk, zaman) values (${uid}, ${s.cocuk}, ${Date.now()}) on conflict do nothing`;
    await sql`delete from ebeveyn_deneme where ctid = ${d.id}::tid`; // bağ kuruldu: deneme sayılmaz
    await sql`delete from ebeveyn_kod where cocuk = ${s.cocuk}`;
    await bildirimYaz(s.cocuk, { type: 'ebeveyn', title: 'Ebeveyn bağlandı', message: `${k.h.ad} artık hesabının ebeveyni.`, deepLinkUrl: '/ayarlar', dedupeKey: `ebeveyn:${k.h.kimlik}` });
    const [c] = await sql<{ uid: string; kimlik: string; ad: string; renk: string }>`select uid, kimlik, ad, renk from hesap where uid = ${s.cocuk}`;
    return { ...tamam({ cocuk: await cocukGorunum(c) }), yayin: { uidler: [s.cocuk], event: 'bildirim', payload: {} } };
  }
  if (yontem === 'POST' && yol === '/ebeveyn/ayar') {
    const c = await uidBul(String(govde.kimlik || ''));
    if (!c || !(await bagliMi(uid, c))) return hata(403, 'Bu hesabın ebeveyni değilsin.');
    const p = ayarDogrula(govde.ayar);
    if (!p) return hata(400, 'Ayar geçersiz.');
    const ayar = { ...((await cocukAyar(c)) ?? AYAR_VARSAYILAN), ...p };
    await sql`insert into ebeveyn_ayar (cocuk, ayar, guncel) values (${c}, ${sql.json(ayar)}, ${Date.now()}) on conflict (cocuk) do update set ayar = excluded.ayar, guncel = excluded.guncel`;
    return tamam({ ayar });
  }
  if (yontem === 'POST' && yol === '/ebeveyn/coz') {
    const o = await uidBul(String(govde.kimlik || ''));
    if (!o) return hata(404, 'Oyuncu bulunamadı.');
    const r = await sql`delete from ebeveyn_bag where (ebeveyn = ${uid} and cocuk = ${o}) or (ebeveyn = ${o} and cocuk = ${uid}) returning 1`;
    if (!r.length) return hata(404, 'Böyle bir bağ yok.');
    return tamam({ ok: true });
  }
  if (yontem === 'POST' && yol === '/ebeveyn/sure') {
    const z = Date.now(), gun = gunAdi(z);
    await sql`insert into oyun_sure (uid, gun, dk, son) values (${uid}, ${gun}, 1, ${z})
      on conflict (uid, gun) do update set dk = oyun_sure.dk + 1, son = excluded.son where oyun_sure.son <= ${z - NABIZ_MS}`;
    if (Math.random() < 0.02) await sql`delete from oyun_sure where gun < ${gunAdi(z - 14 * GUN_MS)}`;
    return tamam({ bugunDk: await bugunDk(uid), ayar: await cocukAyar(uid) });
  }
  return hata(404, 'Yol yok.');
}
