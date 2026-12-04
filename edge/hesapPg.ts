/**
 * Hesap, arkadaşlık, bildirim (Postgres) — sunucu/hesap.ts'nin Edge karşılığı.
 * GitHub Pages farklı kökten çağırdığı için çerez yok: jeton istemcide saklanır, `x-jeton` başlığıyla gelir.
 */
import { sql } from './vt.ts';
import { jetonDogrula, jetonUret, kimlikUret, ozet, yeniUid } from './jeton.ts';
import { engelliMi, istekKontrol, profilEkYolu } from './profilEkPg.ts';

const CEVRIMICI_MS = 90_000;
const KOD_HARF = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const RENKLER = ['#e8b04a', '#e4572e', '#2a9d8f', '#5cc8f2', '#ff8fab', '#7fb069', '#9b5de5', '#f4a261'];
const AYAR_MAKS = 4096;

export interface Hesap { uid: string; kimlik: string; ad: string; renk: string; arkadas_kodu: string; anahtar_ozet: string | null; ayarlar: Record<string, unknown>; istek_acik: boolean; olusturma: number; son_gorulme: number }
/** yayin: yanıttan sonra bu hesapların kişisel kanalına gönderilecek olay (index.ts yayınlar) */
export type Yanit = { durum: number; govde: unknown; yayin?: { uidler: string[]; event: string; payload: unknown } };
const tamam = (govde: unknown): Yanit => ({ durum: 200, govde });
const hata = (durum: number, error: string): Yanit => ({ durum, govde: { error } });

const rastgele = (n: number) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
const kodUret = (n = 6) => Array.from({ length: n }, () => KOD_HARF[rastgele(KOD_HARF.length)]).join('');
const adTemiz = (s: unknown) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);
const cift = (x: string, y: string): [string, string] => (x < y ? [x, y] : [y, x]);
const sayi = (h: Hesap) => ({ ...h, olusturma: Number(h.olusturma), son_gorulme: Number(h.son_gorulme) });

export async function hesapAl(uid: string): Promise<Hesap | undefined> { const [h] = await sql<Hesap>`select * from hesap where uid = ${uid}`; return h && sayi(h); }
export async function uidBul(kimlik: string): Promise<string | null> { const [h] = await sql<{ uid: string }>`select uid from hesap where kimlik = ${kimlik}`; return h?.uid || null; }
export async function arkadasMi(x: string, y: string) { const [a, b] = cift(x, y); const [r] = await sql`select 1 from arkadas where a = ${a} and b = ${b} and durum = 'kabul'`; return !!r; }

async function hesapKur(uid: string, ad: string): Promise<Hesap> {
  const z = Date.now(), kimlik = await kimlikUret(uid);
  for (let i = 0; i < 10; i++) {
    const [h] = await sql<Hesap>`insert into hesap (uid, kimlik, ad, renk, arkadas_kodu, olusturma, son_gorulme)
      values (${uid}, ${kimlik}, ${ad || 'Oyuncu'}, ${RENKLER[rastgele(RENKLER.length)]}, ${kodUret()}, ${z}, ${z}) on conflict do nothing returning *`;
    if (h) return sayi(h);
  }
  throw new Error('hesap kurulamadı');
}

/** Çevrimiçi işareti (20 sn'de bir yazılır; izolat içi önbellek) */
const sonYaz = new Map<string, number>();
export async function gorundu(uid: string) {
  const z = Date.now();
  if (z - (sonYaz.get(uid) || 0) < 20_000) return;
  sonYaz.set(uid, z); if (sonYaz.size > 5000) sonYaz.clear();
  await sql`update hesap set son_gorulme = ${z} where uid = ${uid}`;
}

export async function bildirimYaz(uid: string, n: { type: string; title: string; message: string; deepLinkUrl?: string; dedupeKey?: string }) {
  await sql`insert into bildirim (uid, tur, baslik, mesaj, baglanti, anahtar, zaman)
    select ${uid}, ${n.type}, ${n.title.slice(0, 80)}, ${n.message.slice(0, 240)}, ${n.deepLinkUrl || null}, ${n.dedupeKey || null}, ${Date.now()}
    where exists (select 1 from hesap where uid = ${uid})
    on conflict (uid, anahtar) where anahtar is not null do update set baslik = excluded.baslik, mesaj = excluded.mesaj, zaman = excluded.zaman, okundu = false`;
  await sql`delete from bildirim where uid = ${uid} and id not in (select id from bildirim where uid = ${uid} order by id desc limit 50)`;
}

/** Jeton → uid (hesap kaydı varsa) */
export async function jetonUid(jeton: string): Promise<{ uid: string; h: Hesap } | null> {
  const v = await jetonDogrula(jeton);
  if (!v) return null;
  const h = await hesapAl(v.uid);
  return h ? { uid: v.uid, h } : null;
}

const cevrimici = (h: Hesap) => Date.now() - h.son_gorulme < CEVRIMICI_MS;
const profil = (h: Hesap) => ({ kimlik: h.kimlik, ad: h.ad, renk: h.renk, arkadasKodu: h.arkadas_kodu, istekAcik: h.istek_acik, anahtarVar: !!h.anahtar_ozet, olusturma: h.olusturma, ayarlar: h.ayarlar || {} });
const kisi = (h: Hesap) => ({ kimlik: h.kimlik, ad: h.ad, renk: h.renk, cevrimici: cevrimici(h), sonGorulme: h.son_gorulme });

async function arkadasListesi(uid: string) {
  const satirlar = await sql<Hesap & { durum: string; gonderen: string }>`select h.*, a.durum, a.gonderen from arkadas a
    join hesap h on h.uid = case when a.a = ${uid} then a.b else a.a end where a.a = ${uid} or a.b = ${uid} order by a.zaman desc`;
  const arkadaslar: ReturnType<typeof kisi>[] = [], gelen: ReturnType<typeof kisi>[] = [], giden: ReturnType<typeof kisi>[] = [];
  for (const s of satirlar) {
    const k = kisi(sayi(s));
    if (s.durum === 'kabul') arkadaslar.push(k); else (s.gonderen === uid ? giden : gelen).push(k);
  }
  arkadaslar.sort((x, y) => Number(y.cevrimici) - Number(x.cevrimici) || x.ad.localeCompare(y.ad, 'tr'));
  return { arkadaslar, gelen, giden };
}

/* Hız sınırı: izolat içi (Edge izolatları kısa ömürlü olduğundan kaba bir set; asıl koruma RLS + jeton) */
const sinir = new Map<string, { n: number; z: number }>();
function hizSinir(anahtar: string, n: number, ms: number) {
  const z = Date.now(), s = sinir.get(anahtar);
  if (!s || z - s.z > ms) { sinir.set(anahtar, { n: 1, z }); if (sinir.size > 20000) sinir.clear(); return true; }
  return ++s.n <= n;
}

/** /hesap/*, /bildirim/*, /arkadas/* yolları */
export async function hesapYolu(yontem: string, yol: string, govde: Record<string, any>, jeton: string, ip: string): Promise<Yanit | null> {
  if (yontem === 'POST' && yol === '/hesap/oturum') {
    let k = await jetonUid(jeton || String(govde.jeton || ''));
    let h = k?.h;
    if (!h) {
      if (!hizSinir('kur:' + ip, Number(Deno.env.get('HESAP_KUR_SINIR')) || 20, 3_600_000)) return hata(429, 'Çok fazla yeni hesap; biraz bekle.');
      h = await hesapKur(yeniUid(), adTemiz(govde.ad));
    }
    await gorundu(h.uid);
    return tamam({ jeton: await jetonUret(h.uid, h.ad), profil: profil(h) });
  }
  if (yontem === 'POST' && yol === '/hesap/geri-yukle') {
    if (!hizSinir('geri:' + ip, 10, 600_000)) return hata(429, 'Çok fazla deneme; 10 dakika sonra yeniden dene.');
    const ham = String(govde.anahtar || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/(.{4})(?=.)/g, '$1-');
    const [h] = await sql<Hesap>`select * from hesap where anahtar_ozet = ${await ozet(ham)}`;
    if (!h) return hata(404, 'Anahtar tanınmadı.');
    await gorundu(h.uid);
    return tamam({ jeton: await jetonUret(h.uid, h.ad), profil: profil(sayi(h)) });
  }
  if (yontem === 'POST' && yol === '/hesap/cikis') return tamam({ ok: true });

  const yetkili = /^\/(hesap|bildirim|arkadas|sohbet|profil|siralama)(\/|$)/.test(yol);
  if (!yetkili) return null;
  const k = await jetonUid(jeton);
  if (!k) return hata(401, 'Oturum yok.');
  const uid = k.uid;
  await gorundu(uid);

  const ek = await profilEkYolu(yontem, yol, govde, uid, uidBul);
  if (ek) return ek;
  if (yontem === 'GET' && yol === '/hesap') return tamam({ profil: profil(k.h) });
  if (yontem === 'PATCH' && yol === '/hesap') {
    const b = govde;
    if (b.ad !== undefined) { const ad = adTemiz(b.ad); if (ad.length < 2) return hata(400, 'Ad en az 2 harf olmalı.'); await sql`update hesap set ad = ${ad} where uid = ${uid}`; }
    if (b.renk !== undefined) { if (!/^#[0-9a-f]{6}$/i.test(String(b.renk))) return hata(400, 'Renk geçersiz.'); await sql`update hesap set renk = ${String(b.renk)} where uid = ${uid}`; }
    if (b.istekAcik !== undefined) await sql`update hesap set istek_acik = ${!!b.istekAcik} where uid = ${uid}`;
    if (b.ayarlar !== undefined) {
      const s = JSON.stringify(b.ayarlar ?? {});
      if (typeof b.ayarlar !== 'object' || Array.isArray(b.ayarlar) || s.length > AYAR_MAKS) return hata(400, 'Ayarlar geçersiz.');
      await sql`update hesap set ayarlar = ${sql.json(b.ayarlar)} where uid = ${uid}`;
    }
    const h = (await hesapAl(uid))!;
    return tamam({ profil: profil(h), jeton: await jetonUret(h.uid, h.ad) });
  }
  if (yontem === 'POST' && yol === '/hesap/anahtar') {
    const ham = Array.from({ length: 4 }, () => kodUret(4)).join('-');
    await sql`update hesap set anahtar_ozet = ${await ozet(ham)} where uid = ${uid}`;
    return tamam({ anahtar: ham });
  }
  if (yontem === 'GET' && yol === '/hesap/nabiz') {
    const bildirimler = await sql`select id, tur, baslik, mesaj, baglanti, zaman from bildirim where uid = ${uid} and not okundu order by id desc limit 20`;
    const [{ n }] = await sql<{ n: number }>`select count(*)::int n from arkadas where (a = ${uid} or b = ${uid}) and durum = 'istek' and gonderen <> ${uid}`;
    const cevrimiciArkadas = (await arkadasListesi(uid)).arkadaslar.filter((a) => a.cevrimici).length;
    return tamam({ bildirimler: bildirimler.map((x) => ({ ...x, id: Number(x.id), zaman: Number(x.zaman) })), istek: n, cevrimiciArkadas, sohbetOkunmamis: await sohbetOkunmamis(uid) });
  }
  if (yontem === 'POST' && yol === '/bildirim/okundu') {
    const idler = Array.isArray(govde.idler) ? govde.idler.map(Number).filter(Number.isFinite).slice(0, 50) : null;
    if (idler?.length) await sql`update bildirim set okundu = true where uid = ${uid} and id = any(${idler}::bigint[])`;
    else await sql`update bildirim set okundu = true where uid = ${uid}`;
    return tamam({ ok: true });
  }
  if (yontem === 'GET' && yol === '/arkadas') return tamam({ ...(await arkadasListesi(uid)), kodum: k.h.arkadas_kodu });
  if (yontem === 'POST' && yol === '/arkadas/ekle') {
    if (!hizSinir('ekle:' + uid, 30, 3_600_000)) return hata(429, 'Çok fazla istek gönderdin; biraz bekle.');
    const kod = String(govde.kod || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const [hedef] = kod ? await sql<Hesap>`select * from hesap where arkadas_kodu = ${kod}`
      : govde.kimlik ? await sql<Hesap>`select * from hesap where kimlik = ${String(govde.kimlik)}` : [];
    if (!hedef) return hata(404, 'Bu koda ait oyuncu yok.');
    if (hedef.uid === uid) return hata(400, 'Kendi kodun bu.');
    const [a, b] = cift(uid, hedef.uid);
    const [var_] = await sql<{ gonderen: string; durum: string }>`select gonderen, durum from arkadas where a = ${a} and b = ${b}`;
    if (var_?.durum === 'kabul') return tamam({ ok: true, durum: 'kabul', mesaj: `${hedef.ad} zaten arkadaşın.` });
    if (var_ && var_.gonderen !== uid) {
      await sql`update arkadas set durum = 'kabul', zaman = ${Date.now()} where a = ${a} and b = ${b}`;
      await bildirimYaz(hedef.uid, { type: 'arkadas', title: 'Yeni arkadaş', message: `${k.h.ad} isteğini kabul etti.`, deepLinkUrl: '/arkadaslar' });
      return tamam({ ok: true, durum: 'kabul', mesaj: `${hedef.ad} ile artık arkadaşsınız.` });
    }
    if (var_) return tamam({ ok: true, durum: 'istek', mesaj: 'İstek zaten gönderildi.' });
    const izin = await istekKontrol(uid, hedef.uid);
    if (izin) return hata(403, izin);
    await sql`insert into arkadas (a, b, gonderen, durum, zaman) values (${a}, ${b}, ${uid}, 'istek', ${Date.now()}) on conflict do nothing`;
    await bildirimYaz(hedef.uid, { type: 'arkadas', title: 'Arkadaşlık isteği', message: `${k.h.ad} seni arkadaş olarak eklemek istiyor.`, deepLinkUrl: '/arkadaslar', dedupeKey: `istek:${uid}` });
    return tamam({ ok: true, durum: 'istek', mesaj: `${hedef.ad} adlı oyuncuya istek gönderildi.` });
  }
  if (yontem === 'POST' && yol === '/arkadas/yanit') {
    const o = await uidBul(String(govde.kimlik || ''));
    if (!o) return hata(404, 'Oyuncu bulunamadı.');
    const [a, b] = cift(uid, o);
    const [s] = await sql<{ gonderen: string; durum: string }>`select gonderen, durum from arkadas where a = ${a} and b = ${b}`;
    if (!s || s.durum !== 'istek' || s.gonderen === uid) return hata(404, 'Bekleyen istek yok.');
    if (govde.kabul) {
      await sql`update arkadas set durum = 'kabul', zaman = ${Date.now()} where a = ${a} and b = ${b}`;
      await bildirimYaz(o, { type: 'arkadas', title: 'Yeni arkadaş', message: `${k.h.ad} isteğini kabul etti.`, deepLinkUrl: '/arkadaslar' });
    } else await sql`delete from arkadas where a = ${a} and b = ${b}`;
    return tamam({ ok: true, ...(await arkadasListesi(uid)) });
  }
  if (yontem === 'POST' && yol === '/arkadas/sil') {
    const o = await uidBul(String(govde.kimlik || ''));
    if (o) { const [a, b] = cift(uid, o); await sql`delete from arkadas where a = ${a} and b = ${b}`; }
    return tamam({ ok: true, ...(await arkadasListesi(uid)) });
  }
  if (yol === '/sohbet' || yol.startsWith('/sohbet/')) return sohbetYolu(yontem, yol, govde, uid, k.h);
  return hata(404, 'Yol yok.');
}

/* ------------------------------------------------------------------ sohbet (oyun dışı) ------------------------------------------------------------------ */

type MesajSatir = { id: number | string; metin: string; zaman: number | string; kimlik: string; ad: string; renk: string };
const mesajGorunum = (m: MesajSatir) => ({ id: String(m.id), uid: m.kimlik, ad: m.ad, renk: m.renk, metin: m.metin, zaman: Number(m.zaman) });
const metinTemiz = (x: unknown) => { const t = String(x ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim(); return t.length >= 1 && t.length <= 1000 ? t : ''; };
const rastgeleId = (on: string) => { const a = new Uint8Array(9); crypto.getRandomValues(a); return on + btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
async function uyeMi(id: string, uid: string) { const [r] = await sql`select 1 from sohbet_uye where sohbet_id = ${id} and uid = ${uid}`; return !!r; }
async function uyeUidleri(id: string) { return (await sql<{ uid: string }>`select uid from sohbet_uye where sohbet_id = ${id}`).map((r) => r.uid); }

async function kisiSohbeti(x: string, y: string): Promise<string> {
  const [a, b] = cift(x, y), ikili = `${a}:${b}`, z = Date.now();
  const [yeni] = await sql<{ id: string }>`insert into sohbet (id, tur, ikili, olusturma, guncel) values (${rastgeleId('k')}, 'kisi', ${ikili}, ${z}, ${z})
    on conflict (ikili) do nothing returning id`;
  if (yeni) { await sql`insert into sohbet_uye (sohbet_id, uid) values (${yeni.id}, ${a}), (${yeni.id}, ${b}) on conflict do nothing`; return yeni.id; }
  const [var_] = await sql<{ id: string }>`select id from sohbet where ikili = ${ikili}`;
  return var_.id;
}

async function sohbetOkunmamis(uid: string): Promise<number> {
  const [{ n }] = await sql<{ n: number }>`select count(*)::int n from sohbet_mesaj m join sohbet_uye u on u.sohbet_id = m.sohbet_id
    where u.uid = ${uid} and m.uid <> ${uid} and m.zaman > u.okundu`;
  return n;
}

async function sohbetListesi(uid: string) {
  const satir = await sql<{ id: string; tur: 'kisi' | 'grup'; ad: string | null; renk: string | null; guncel: number; okundu: number }>`
    select s.id, s.tur, s.ad, s.renk, s.guncel, u.okundu from sohbet s join sohbet_uye u on u.sohbet_id = s.id where u.uid = ${uid} order by s.guncel desc limit 200`;
  if (!satir.length) return [];
  const idler = satir.map((s) => s.id);
  const uyeler = await sql<{ sohbet_id: string; uid: string; kimlik: string; ad: string; renk: string }>`
    select u.sohbet_id, h.uid, h.kimlik, h.ad, h.renk from sohbet_uye u join hesap h on h.uid = u.uid where u.sohbet_id = any(${idler}::text[])`;
  const sonlar = await sql<{ sohbet_id: string; metin: string; zaman: number; kimlik: string }>`
    select distinct on (m.sohbet_id) m.sohbet_id, m.metin, m.zaman, h.kimlik from sohbet_mesaj m join hesap h on h.uid = m.uid
    where m.sohbet_id = any(${idler}::text[]) order by m.sohbet_id, m.zaman desc, m.id desc`;
  const sayilar = await sql<{ sohbet_id: string; n: number }>`
    select m.sohbet_id, count(*)::int n from sohbet_mesaj m join sohbet_uye u on u.sohbet_id = m.sohbet_id and u.uid = ${uid}
    where m.sohbet_id = any(${idler}::text[]) and m.uid <> ${uid} and m.zaman > u.okundu group by m.sohbet_id`;
  return satir.map((s) => {
    const u = uyeler.filter((x) => x.sohbet_id === s.id);
    const o = s.tur === 'kisi' ? u.find((x) => x.uid !== uid) : undefined;
    const sm = sonlar.find((x) => x.sohbet_id === s.id);
    return {
      id: s.id, tur: s.tur, ad: o?.ad || s.ad || 'Sohbet', renk: o?.renk || s.renk || '#5cc8f2',
      uyeler: u.map((x) => ({ uid: x.kimlik, ad: x.ad, renk: x.renk })),
      son: sm ? { metin: sm.metin, zaman: Number(sm.zaman), uid: sm.kimlik } : null,
      okunmamis: sayilar.find((x) => x.sohbet_id === s.id)?.n || 0,
    };
  });
}

async function sohbetYolu(yontem: string, yol: string, govde: Record<string, any>, uid: string, ben: Hesap): Promise<Yanit> {
  if (yontem === 'GET' && yol === '/sohbet') return tamam({ sohbetler: await sohbetListesi(uid) });
  if (yontem === 'POST' && yol === '/sohbet/gonder') {
    if (!hizSinir('sohbet:' + uid, 30, 60_000)) return hata(429, 'Çok hızlı yazıyorsun; biraz bekle.');
    const metin = metinTemiz(govde.metin);
    if (!metin) return hata(400, 'Mesaj boş ya da çok uzun (en çok 1000 harf).');
    let id = govde.id ? String(govde.id) : '';
    if (id) {
      if (!(await uyeMi(id, uid))) return hata(403, 'Bu sohbete erişimin yok.');
      // birebir sohbet: karşı taraf hâlâ arkadaş olmalı, engel olmamalı
      const [s] = await sql<{ tur: string }>`select tur from sohbet where id = ${id}`;
      if (s?.tur === 'kisi') {
        const [o] = await sql<{ uid: string }>`select uid from sohbet_uye where sohbet_id = ${id} and uid <> ${uid}`;
        if (o && (await engelliMi(uid, o.uid))) return hata(403, 'Bu oyuncuyla artık mesajlaşamazsın.');
        if (o && !(await arkadasMi(uid, o.uid))) return hata(403, 'Yalnız arkadaşlarınla sohbet edebilirsin.');
      }
    }
    else {
      const o = await uidBul(String(govde.kime || ''));
      if (!o || o === uid) return hata(404, 'Oyuncu bulunamadı.');
      if (!(await arkadasMi(uid, o)) || (await engelliMi(uid, o))) return hata(403, 'Yalnız arkadaşlarınla sohbet edebilirsin.');
      id = await kisiSohbeti(uid, o);
    }
    const z = Date.now();
    const [m] = await sql<{ id: number }>`insert into sohbet_mesaj (sohbet_id, uid, metin, zaman) values (${id}, ${uid}, ${metin}, ${z}) returning id`;
    await sql`update sohbet set guncel = ${z} where id = ${id}`;
    await sql`update sohbet_uye set okundu = ${z} where sohbet_id = ${id} and uid = ${uid}`;
    return { ...tamam({ sohbetId: id, mesaj: mesajGorunum({ id: m.id, metin, zaman: z, kimlik: ben.kimlik, ad: ben.ad, renk: ben.renk }) }), yayin: { uidler: await uyeUidleri(id), event: 'sohbet', payload: { id } } };
  }
  if (yontem === 'POST' && yol === '/sohbet/grup') {
    if (!hizSinir('grup:' + uid, 20, 3_600_000)) return hata(429, 'Çok fazla grup kurdun; biraz bekle.');
    const ad = String(govde.ad ?? '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!ad) return hata(400, 'Grup adı gerekli.');
    const liste = Array.isArray(govde.uyeler) ? [...new Set(govde.uyeler.map(String))] as string[] : [];
    if (!liste.length || liste.length > 30) return hata(400, 'Gruba 1–30 arkadaş ekle.');
    const uidler: string[] = [];
    for (const k of liste) { const o = await uidBul(k); if (!o || o === uid || !(await arkadasMi(uid, o))) return hata(403, 'Gruba yalnız arkadaşlarını ekleyebilirsin.'); uidler.push(o); }
    const id = rastgeleId('g'), z = Date.now();
    await sql`insert into sohbet (id, tur, ad, renk, kurucu, olusturma, guncel) values (${id}, 'grup', ${ad}, ${RENKLER[rastgele(RENKLER.length)]}, ${uid}, ${z}, ${z})`;
    await sql`insert into sohbet_uye (sohbet_id, uid, okundu) values (${id}, ${uid}, ${z}) on conflict do nothing`;
    for (const o of uidler) await sql`insert into sohbet_uye (sohbet_id, uid) values (${id}, ${o}) on conflict do nothing`;
    return { ...tamam({ id }), yayin: { uidler, event: 'sohbet', payload: { id } } };
  }
  if (yontem === 'POST' && yol === '/sohbet/okundu') {
    const id = String(govde.id || '');
    if (!(await uyeMi(id, uid))) return hata(403, 'Bu sohbete erişimin yok.');
    await sql`update sohbet_uye set okundu = ${Date.now()} where sohbet_id = ${id} and uid = ${uid}`;
    return tamam({ ok: true });
  }
  const m = yol.match(/^\/sohbet\/([A-Za-z0-9_-]{1,40})$/);
  if (yontem === 'GET' && m) {
    const id = m[1];
    if (!(await uyeMi(id, uid))) return hata(403, 'Bu sohbete erişimin yok.');
    const once = Number(govde.once) || Number.MAX_SAFE_INTEGER;
    const satir = await sql<MesajSatir>`select m.id, m.metin, m.zaman, h.kimlik, h.ad, h.renk from sohbet_mesaj m join hesap h on h.uid = m.uid
      where m.sohbet_id = ${id} and m.zaman < ${once} order by m.zaman desc, m.id desc limit 50`;
    return tamam({ mesajlar: satir.reverse().map(mesajGorunum) });
  }
  return hata(404, 'Yol yok.');
}
