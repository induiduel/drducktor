/**
 * Hesap, arkadaşlık, bildirim (Postgres) — sunucu/hesap.ts'nin Edge karşılığı.
 * GitHub Pages farklı kökten çağırdığı için çerez yok: jeton istemcide saklanır, `x-jeton` başlığıyla gelir.
 */
import { sql } from './vt.ts';
import { jetonDogrula, jetonUret, kimlikUret, ozet, yeniUid } from './jeton.ts';

const CEVRIMICI_MS = 90_000;
const KOD_HARF = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const RENKLER = ['#e8b04a', '#e4572e', '#2a9d8f', '#5cc8f2', '#ff8fab', '#7fb069', '#9b5de5', '#f4a261'];
const AYAR_MAKS = 4096;

export interface Hesap { uid: string; kimlik: string; ad: string; renk: string; arkadas_kodu: string; anahtar_ozet: string | null; ayarlar: Record<string, unknown>; istek_acik: boolean; olusturma: number; son_gorulme: number }
export type Yanit = { durum: number; govde: unknown };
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

  const yetkili = /^\/(hesap|bildirim|arkadas)(\/|$)/.test(yol);
  if (!yetkili) return null;
  const k = await jetonUid(jeton);
  if (!k) return hata(401, 'Oturum yok.');
  const uid = k.uid;
  await gorundu(uid);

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
    return tamam({ bildirimler: bildirimler.map((x) => ({ ...x, id: Number(x.id), zaman: Number(x.zaman) })), istek: n, cevrimiciArkadas });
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
    if (!hedef.istek_acik) return hata(403, 'Bu oyuncu arkadaşlık isteklerini kapatmış.');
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
  return hata(404, 'Yol yok.');
}
