/**
 * drducktor "api" Edge Function — tek giriş noktası.
 *   /hesap/*, /arkadas/*, /bildirim/*  → hesapPg.ts
 *   POST /masa {kod?, m}               → masa iletisi (yanıt: isteyenin iletileri; diğerlerine Realtime yayını)
 *   GET  /masa/odalarim | /masa/gecmis[/:id[/el/:no]] | /masa/istatistik, POST /masa/davet
 * Kimlik: `x-jeton` başlığı (kendi HMAC jetonumuz). Gizli değerler yalnız ortam değişkeni / gizli_ayar tablosunda.
 */
import { kanal, kimlikUret } from './jeton.ts';
import { arkadasMi, bildirimYaz, gorundu, hesapYolu, jetonUid, uidBul } from './hesapPg.ts';
import { ebeveynYolu } from './ebeveynPg.ts';
import { yonetimYolu } from './yonetimPg.ts';
import { elAdimlari, gecmis, istatistik, macDetay } from './depoPg.ts';
import { Cakisma, EdgeMasa, kodAdaylari, sozlukHazir, type Istek } from './masaEdge.ts';
import { OYUN_ADI, type OyunTur, type SunucuMesaj } from '../src/services/masa/tipler.ts';
import type { Oda } from '../src/services/masa/cekirdek.ts';
import { sql } from './vt.ts';

const KOKLER = [/^https:\/\/induiduel\.github\.io$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];
function cors(r: Request) {
  const o = r.headers.get('origin') || '';
  return {
    'access-control-allow-origin': KOKLER.some((k) => k.test(o)) ? o : 'https://induiduel.github.io',
    'access-control-allow-headers': 'content-type, x-jeton, authorization, apikey, x-client-info',
    'access-control-allow-methods': 'GET, POST, PATCH, OPTIONS',
    'access-control-max-age': '86400',
    vary: 'origin',
  };
}
const json = (r: Request, durum: number, govde: unknown) => new Response(JSON.stringify(govde), { status: durum, headers: { ...cors(r), 'content-type': 'application/json; charset=utf-8' } });
const temiz = (s: unknown, n: number) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);

/* ---------------- Realtime yayını (sunucu → kişiye özel gizli kanal) ---------------- */
async function yayinla(iletiler: { topic: string; event: string; payload: unknown }[]) {
  if (!iletiler.length) return;
  const url = Deno.env.get('SUPABASE_URL'), anahtar = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anahtar) return;
  try {
    const r = await fetch(`${url}/realtime/v1/api/broadcast`, {
      method: 'POST', headers: { apikey: anahtar, authorization: `Bearer ${anahtar}`, 'content-type': 'application/json' },
      body: JSON.stringify({ messages: iletiler.map((m) => ({ ...m, private: false })) }),
    });
    if (!r.ok) console.warn('[yayın]', r.status, await r.text());
  } catch (e) { console.warn('[yayın]', (e as Error).message); }
}

/* ---------------- masa ---------------- */
type Satir = { kod: string; veri: any; surum: number };
async function masaIstek(q: Istek, hedefKod: string | null): Promise<{ ben: SunucuMesaj[]; tik: Record<string, number>; benKod: string | null }> {
  for (let deneme = 0; deneme < 6; deneme++) {
    const kodlar = new Set<string>();
    if (q.kod) kodlar.add(q.kod);
    if (hedefKod) for (const k of kodAdaylari(hedefKod)) kodlar.add(k);
    const satirlar: Satir[] = kodlar.size ? await sql<Satir>`select kod, veri, surum from masa_oda where kod = any(${[...kodlar]}::text[])` : [];
    if (q.m.t === 'kur') satirlar.push(...(await sql<Satir>`select kod, veri, surum from masa_oda where veri->>'kurucu' = ${q.kimlik} and asama <> 'bitti' and not (kod = any(${[...kodlar]}::text[]))`));
    const masa = new EdgeMasa();
    masa.yukle(satirlar);
    // Başarısızsa depo "yüklenmedi" der; çekirdek o elde kalıcı kayıt yazmaz
    try { await masa.ilerlemeHazirla(q.m); } catch (e) { console.warn('[Masa] kalıcı ilerleme okunamadı:', (e as Error)?.message); }
    const s = masa.isleIstek(q);
    try { await masa.yaz(); }
    catch (e) {
      if (e instanceof Cakisma) { await new Promise((r) => setTimeout(r, 15 + Math.random() * 40 * (deneme + 1))); continue; }
      throw e;
    }
    const simdi = Date.now();
    const giden = await Promise.all([...s.diger].map(async ([uid, l]) => ({ topic: await kanal('u', uid), event: 'm', payload: { l, tik: s.tik, s: simdi } })));
    await yayinla(giden);
    return { ben: s.ben, tik: s.tik, benKod: s.benKod };
  }
  return { ben: [{ t: 'hata', mesaj: 'Masa çok yoğun; hamleni yeniden dene.', kod: 'hamle' } as SunucuMesaj], tik: {}, benKod: q.kod };
}

async function masaYolu(r: Request, yontem: string, yol: string, govde: Record<string, any>, jeton: string): Promise<Response | null> {
  if (!yol.startsWith('/masa')) return null;
  const k = await jetonUid(jeton);
  if (!k) return json(r, 401, { error: 'Giriş gerekli.' });
  const uid = k.uid, kimlik = await kimlikUret(uid);
  await gorundu(uid);

  if (yontem === 'POST' && yol === '/masa') {
    const m = govde.m;
    if (!m || typeof m !== 'object' || typeof m.t !== 'string') return json(r, 400, { error: 'İleti geçersiz.' });
    const s = Date.now();
    if (m.t === 'gir') return json(r, 200, { l: [{ t: 'girdi', ben: kimlik, ad: temiz(m.ad, 24) || k.h.ad }], kanal: await kanal('u', uid), s });
    const kod = typeof govde.kod === 'string' && /^[A-Z0-9]{5}$/.test(govde.kod) ? govde.kod : null;
    if (m.t === 'ping' && !kod) return json(r, 200, { l: [{ t: 'pong', z: Number(m.z) || 0, s }], s });
    const ad = temiz(govde.ad, 24) || k.h.ad || 'Oyuncu';
    const hedef = m.t === 'katil' ? String(m.kod || '').toUpperCase().replace(/[^A-Z0-9]/g, '') : null;
    const sonuc = await masaIstek({ uid, kimlik, ad, kod, m }, hedef && hedef.length === 5 ? hedef : null);
    return json(r, 200, { l: sonuc.ben, tik: sonuc.tik, kod: sonuc.benKod, odaKanal: sonuc.benKod ? await kanal('o', sonuc.benKod) : null, s: Date.now() });
  }
  if (yontem === 'GET' && yol === '/masa/odalarim') {
    const l = await sql<{ veri: Oda }>`select veri from masa_oda where asama <> 'bitti' and veri->'oyuncular' @> ${sql.json([{ id: kimlik }])} order by guncel desc limit 20`;
    return json(r, 200, { ogeler: EdgeMasa.ozetle(l.map((x) => x.veri), kimlik) });
  }
  if (yontem === 'GET' && yol === '/masa/istatistik') return json(r, 200, await istatistik(uid));
  if (yontem === 'GET' && yol === '/masa/gecmis') return json(r, 200, { maclar: await gecmis(uid, Math.max(0, Number(new URL(r.url).searchParams.get('sayfa')) || 0)), ben: kimlik });
  let e = yol.match(/^\/masa\/gecmis\/([A-Za-z0-9-]{1,60})$/);
  if (yontem === 'GET' && e) { const m = await macDetay(uid, e[1]); return m ? json(r, 200, { ...m, ben: kimlik }) : json(r, 404, { error: 'Maç bulunamadı.' }); }
  e = yol.match(/^\/masa\/gecmis\/([A-Za-z0-9-]{1,60})\/el\/(\d{1,4})$/);
  if (yontem === 'GET' && e) { const a = await elAdimlari(uid, e[1], Number(e[2])); return a ? json(r, 200, { adimlar: a }) : json(r, 404, { error: 'El bulunamadı.' }); }
  if (yontem === 'POST' && yol === '/masa/davet') {
    const kod = String(govde.kod || '').toUpperCase();
    const [s] = await sql<{ veri: Oda }>`select veri from masa_oda where kod = ${kod}`;
    const oda = s?.veri;
    if (!oda || !oda.oyuncular.some((x) => x.id === kimlik)) return json(r, 404, { error: 'Masa bulunamadı.' });
    const hedef = await uidBul(String(govde.kimlik || ''));
    if (!hedef || hedef === uid) return json(r, 404, { error: 'Kişi bulunamadı.' });
    if (!(await arkadasMi(uid, hedef))) return json(r, 403, { error: 'Yalnız arkadaşlarını davet edebilirsin.' });
    const ad = oda.oyuncular.find((x) => x.id === kimlik)?.ad || 'Arkadaşın';
    const tur = oda.tur as OyunTur;
    await bildirimYaz(hedef, {
      type: 'davet', title: `${OYUN_ADI[tur]} daveti`, message: `${ad} seni ${OYUN_ADI[tur]} masasına çağırıyor (kod ${kod}).`,
      deepLinkUrl: `/?masa=${kod}`, dedupeKey: `masa:${kimlik}:${kod}:${await kimlikUret(hedef)}`,
    });
    await yayinla([{ topic: await kanal('u', hedef), event: 'bildirim', payload: {} }]);
    return json(r, 200, { ok: true });
  }
  return json(r, 404, { error: 'Yol yok.' });
}

Deno.serve(async (r: Request) => {
  await sozlukHazir;
  if (r.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(r) });
  try {
    const url = new URL(r.url);
    const yol = url.pathname.replace(/^\/functions\/v1/, '').replace(/^\/api(?=\/|$)/, '') || '/';
    if (yol === '/saglik') return json(r, 200, { ok: true, vt: 'postgres' });
    let govde: Record<string, any> = {};
    if (r.method === 'POST' || r.method === 'PATCH') {
      const ham = await r.text();
      if (ham.length > 32_768) return json(r, 413, { error: 'İstek çok büyük.' });
      try { govde = ham ? JSON.parse(ham) : {}; } catch { return json(r, 400, { error: 'JSON geçersiz.' }); }
      if (!govde || typeof govde !== 'object' || Array.isArray(govde)) govde = {};
    }
    if (r.method === 'GET') govde = Object.fromEntries(new URL(r.url).searchParams);
    const jeton = r.headers.get('x-jeton') || '';
    const ip = (r.headers.get('x-forwarded-for') || '').split(',')[0].trim();
    // /yonetim, /bayraklar, /ebeveyn ve korunan sohbet/arkadaş yolları (engel, bayrak, ebeveyn ayarı) önce
    const h = (await yonetimYolu(r.method, yol, govde, jeton)) || (await ebeveynYolu(r.method, yol, govde, jeton)) || (await hesapYolu(r.method, yol, govde, jeton, ip));
    if (h) {
      if (h.yayin) await yayinla(await Promise.all(h.yayin.uidler.map(async (u) => ({ topic: await kanal('u', u), event: h.yayin!.event, payload: h.yayin!.payload }))));
      return json(r, h.durum, h.govde);
    }
    const m = await masaYolu(r, r.method, yol, govde, jeton);
    if (m) return m;
    return json(r, 404, { error: 'Yol yok.' });
  } catch (e) {
    console.error('[api]', (e as Error)?.stack || e);
    return json(r, 500, { error: 'Sunucu hatası.' });
  }
});
