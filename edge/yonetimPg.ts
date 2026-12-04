/**
 * Yönetim paneli (Postgres) — sunucu/yonetim.ts'nin Edge karşılığı (aynı sözleşme).
 * Yönetici: genel kimliği YONETICI_KIMLIKLERI (virgüllü, Edge gizli ortam değişkeni) içinde olan hesap.
 * Ayrıca /sohbet/gonder, /sohbet/grup, /arkadas/ekle için koruma (engelli hesap, kapalı sohbet bayrağı, ebeveyn ayarı).
 */
import { sql } from './vt.ts';
import { gorundu, jetonUid, uidBul, type Yanit } from './hesapPg.ts';
import { cocukAyar, gunAdi } from './ebeveynPg.ts';

export const BAYRAKLAR: { ad: string; aciklama: string }[] = [
  { ad: 'oyun_masa', aciklama: 'Çok oyunculu oyun masaları (kurma ve katılma).' },
  { ad: 'sohbet', aciklama: 'Arkadaş sohbeti ve gruplar; kapalıyken mesaj gönderilemez.' },
  { ad: 'bulmaca', aciklama: 'Bulmaca ve kelime oyunları bölümü.' },
  { ad: 'minik', aciklama: 'Minikler (küçük çocuk) bölümü.' },
  { ad: 'kayit', aciklama: 'Yeni hesap açılması.' },
  { ad: 'bakim', aciklama: 'Site normal çalışıyor; kapatılırsa site bakım moduna geçer.' },
];
const GUN_MS = 86_400_000;
const tamam = (govde: unknown): Yanit => ({ durum: 200, govde });
const hata = (durum: number, error: string): Yanit => ({ durum, govde: { error } });
const liste = (s: string | undefined) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
export const yoneticiMi = (kimlik: string) => liste(Deno.env.get('YONETICI_KIMLIKLERI')).includes(kimlik);
export async function engelliMi(uid: string) { const [r] = await sql`select 1 from hesap_engel where uid = ${uid}`; return !!r; }
const gunBasi = (gun: string) => Date.parse(`${gun}T00:00:00+03:00`);
const say = async (p: Promise<{ n: number }[]>) => Number((await p)[0]?.n || 0);

const sinir = new Map<string, { n: number; z: number }>();
function hizSinir(anahtar: string, n: number, ms: number) {
  const z = Date.now(), s = sinir.get(anahtar);
  if (!s || z - s.z > ms) { sinir.set(anahtar, { n: 1, z }); if (sinir.size > 20000) sinir.clear(); return true; }
  return ++s.n <= n;
}

export async function bayrakDurum() {
  const envKapali = liste(Deno.env.get('KAPALI_BAYRAKLAR'));
  const vt = new Map((await sql<{ ad: string; acik: boolean }>`select ad, acik from site_bayrak`).map((r) => [r.ad, r.acik]));
  return BAYRAKLAR.map((b) => ({ ...b, acik: vt.has(b.ad) ? vt.get(b.ad)! : !envKapali.includes(b.ad) }));
}
export const bayrakAcik = async (ad: string) => (await bayrakDurum()).find((b) => b.ad === ad)?.acik ?? true;

const KORUNAN = new Set(['/sohbet/gonder', '/sohbet/grup', '/arkadas/ekle']);

/** /yonetim/*, /bayraklar ve korunan yollar; ilgisizse null (istek hesapYolu'na geçer) */
export async function yonetimYolu(yontem: string, yol: string, govde: Record<string, any>, jeton: string): Promise<Yanit | null> {
  if (yontem === 'GET' && yol === '/bayraklar') return tamam({ kapali: (await bayrakDurum()).filter((b) => !b.acik).map((b) => b.ad) });

  if (yontem === 'POST' && KORUNAN.has(yol)) {
    const k = await jetonUid(jeton);
    if (!k) return null; // 401'i hesapYolu verir
    if (await engelliMi(k.uid)) return hata(403, 'Hesabın kısıtlandı.');
    if (yol === '/sohbet/gonder' && !(await bayrakAcik('sohbet'))) return hata(503, 'Sohbet şu an kapalı.');
    if (yol !== '/arkadas/ekle' && (await cocukAyar(k.uid))?.sohbet === false) return hata(403, 'Ebeveyn ayarı: sohbet kapalı.');
    return null;
  }

  if (yol !== '/yonetim' && !yol.startsWith('/yonetim/')) return null;
  const k = await jetonUid(jeton);
  if (!k) return hata(401, 'Oturum yok.');
  if (yontem === 'GET' && yol === '/yonetim/ben') return tamam({ yonetici: yoneticiMi(k.h.kimlik) });
  if (!yoneticiMi(k.h.kimlik)) return hata(403, 'Bu alan yalnız yöneticilere açık.');
  await gorundu(k.uid);
  const kaydet = (eylem: string, ayrinti: string) => sql`insert into yonetim_kayit (kimlik, eylem, ayrinti, zaman) values (${k.h.kimlik}, ${eylem}, ${ayrinti.slice(0, 500)}, ${Date.now()})`;

  if (yontem === 'GET' && yol === '/yonetim/ozet') {
    const z = Date.now(), bas = gunBasi(gunAdi(z)), ilk = gunBasi(gunAdi(z - 6 * GUN_MS));
    const kayitlar = await sql<{ g: number; n: number }>`select floor((olusturma - ${ilk}) / ${GUN_MS})::int g, count(*)::int n from hesap where olusturma >= ${ilk} group by 1`;
    const mesajlar = await sql<{ g: number; n: number }>`select floor((zaman - ${ilk}) / ${GUN_MS})::int g, count(*)::int n from sohbet_mesaj where zaman >= ${ilk} group by 1`;
    const son7 = Array.from({ length: 7 }, (_, i) => ({
      gun: gunAdi(z - (6 - i) * GUN_MS),
      kayit: Number(kayitlar.find((r) => Number(r.g) === i)?.n || 0), mesaj: Number(mesajlar.find((r) => Number(r.g) === i)?.n || 0),
    }));
    return tamam({
      kullanici: await say(sql`select count(*)::int n from hesap`),
      cevrimici: await say(sql`select count(*)::int n from hesap where son_gorulme >= ${z - 5 * 60_000}`),
      yeniBugun: await say(sql`select count(*)::int n from hesap where olusturma >= ${bas}`),
      aktifMasa: await say(sql`select count(*)::int n from masa_oda where asama <> 'bitti'`),
      mesajBugun: await say(sql`select count(*)::int n from sohbet_mesaj where zaman >= ${bas}`),
      son7,
    });
  }
  if (yontem === 'GET' && yol === '/yonetim/kullanicilar') {
    const ara = String(govde.ara ?? '').trim().slice(0, 40);
    const sayfa = Math.max(0, Math.floor(Number(govde.sayfa)) || 0);
    const desen = `%${ara.replace(/[\\%_]/g, (c) => '\\' + c)}%`;
    const kos = ara ? sql`where h.ad ilike ${desen} or h.kimlik = ${ara}` : sql``;
    const toplam = await say(sql`select count(*)::int n from hesap h ${kos}`);
    const satir = await sql<{ kimlik: string; ad: string; renk: string; olusturma: number; son_gorulme: number; engelli: boolean }>`
      select h.kimlik, h.ad, h.renk, h.olusturma, h.son_gorulme, (e.uid is not null) engelli from hesap h left join hesap_engel e on e.uid = h.uid
      ${kos} order by h.son_gorulme desc limit 20 offset ${sayfa * 20}`;
    return tamam({ ogeler: satir.map((h) => ({ kimlik: h.kimlik, ad: h.ad, renk: h.renk, olusturma: Number(h.olusturma), sonGorulme: Number(h.son_gorulme), engelli: h.engelli })), toplam });
  }
  if (yontem === 'POST' && yol === '/yonetim/engelle') {
    const kimlik = String(govde.kimlik || ''), engelli = govde.engelli;
    if (typeof engelli !== 'boolean') return hata(400, 'engelli alanı true/false olmalı.');
    const uid = await uidBul(kimlik);
    if (!uid) return hata(404, 'Oyuncu bulunamadı.');
    if (uid === k.uid) return hata(400, 'Kendini kısıtlayamazsın.');
    if (engelli) await sql`insert into hesap_engel (uid, zaman) values (${uid}, ${Date.now()}) on conflict do nothing`;
    else await sql`delete from hesap_engel where uid = ${uid}`;
    await kaydet(engelli ? 'engelle' : 'engel_kaldir', kimlik);
    return tamam({ ok: true });
  }
  if (yontem === 'GET' && yol === '/yonetim/masalar') {
    const satir = await sql<{ kod: string; tur: string | null; asama: string; oyuncular: string[] | null; guncel: number }>`
      select kod, veri->>'tur' tur, asama, (select array_agg(o->>'ad') from jsonb_array_elements(coalesce(veri->'oyuncular', '[]'::jsonb)) o) oyuncular, guncel
      from masa_oda where asama <> 'bitti' order by guncel desc limit 50`;
    return tamam({ ogeler: satir.map((s) => ({ kod: s.kod, tur: s.tur || '', asama: s.asama, oyuncular: (s.oyuncular || []).map((x) => String(x ?? '')), guncel: Number(s.guncel) })) });
  }
  if (yontem === 'GET' && yol === '/yonetim/bayraklar') return tamam({ bayraklar: await bayrakDurum() });
  if (yontem === 'POST' && yol === '/yonetim/bayrak') {
    const ad = String(govde.ad || ''), acik = govde.acik;
    if (!BAYRAKLAR.some((b) => b.ad === ad)) return hata(400, 'Bilinmeyen bayrak.');
    if (typeof acik !== 'boolean') return hata(400, 'acik alanı true/false olmalı.');
    await sql`insert into site_bayrak (ad, acik, guncel) values (${ad}, ${acik}, ${Date.now()}) on conflict (ad) do update set acik = excluded.acik, guncel = excluded.guncel`;
    await kaydet('bayrak', `${ad}=${acik ? 'açık' : 'kapalı'}`);
    return tamam({ ok: true });
  }
  if (yontem === 'POST' && yol === '/yonetim/duyuru') {
    const baslik = String(govde.baslik ?? '').replace(/[\u0000-\u001f<>]/g, '').trim();
    const mesaj = String(govde.mesaj ?? '').replace(/[\u0000-\u0009\u000b-\u001f<>]/g, '').trim();
    if (baslik.length < 1 || baslik.length > 60) return hata(400, 'Başlık 1–60 harf olmalı.');
    if (mesaj.length < 1 || mesaj.length > 300) return hata(400, 'Mesaj 1–300 harf olmalı.');
    if (!hizSinir('duyuru:' + k.uid, 5, 3_600_000)) return hata(429, 'Saatte en çok 5 duyuru gönderilebilir.');
    // bildirimYaz'ın toplu karşılığı (5000 kişiye tek tek sorgu yerine): ekle, sonra kişi başına son 50 bildirimi tut
    const r = await sql<{ uid: string }>`insert into bildirim (uid, tur, baslik, mesaj, zaman)
      select uid, 'duyuru', ${baslik}, ${mesaj}, ${Date.now()} from hesap where son_gorulme >= ${Date.now() - 30 * GUN_MS} order by son_gorulme desc limit 5000
      returning uid`;
    const uidler = r.map((x) => x.uid);
    if (uidler.length) await sql`delete from bildirim where id in (select id from (select id, row_number() over (partition by uid order by id desc) sira
      from bildirim where uid = any(${uidler}::text[])) x where sira > 50)`;
    await kaydet('duyuru', `${baslik} (${r.length} kişi)`);
    return tamam({ gonderilen: r.length });
  }
  if (yontem === 'GET' && yol === '/yonetim/kayit') {
    const l = await sql<{ id: number; kimlik: string; eylem: string; ayrinti: string; zaman: number }>`select id, kimlik, eylem, ayrinti, zaman from yonetim_kayit order by id desc limit 50`;
    return tamam({ ogeler: l.map((x) => ({ ...x, id: Number(x.id), zaman: Number(x.zaman) })) });
  }
  return hata(404, 'Yol yok.');
}
