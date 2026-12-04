/**
 * Genişletilmiş profil, arkadaş bulma, engelleme ve sıralama (Postgres) — sunucu/profilEk.ts'nin Edge karşılığı.
 * Şema: supabase/migrations/20261206000000_profil_siralama.sql. Kurallar: src/services/hesap/profilKurallari.ts.
 */
import { sql } from './vt.ts';
import {
  adParcaTemiz, avatarTemiz, cocukMu, dogumYiliGecerli, elPuani, epostaGecerli, epostaTemiz, gizlilikTemiz, haftaBasi, haftaNo,
  istekIzni, istekKimTemiz, kadiHata, kadiTemiz, siralamaKur, surePuanlari, type Gizlilik, type IstekKim,
} from '../src/services/hesap/profilKurallari.ts';

type Yanit = { durum: number; govde: unknown };
const tamam = (govde: unknown): Yanit => ({ durum: 200, govde });
const hata = (durum: number, error: string, alan?: string): Yanit => ({ durum, govde: alan ? { error, alan } : { error } });

interface Ek { uid: string; kimlik: string; ad: string; renk: string; arkadas_kodu: string; kullanici_adi: string | null; soyad: string; eposta: string; dogum_yili: number | null; avatar: string; gizlilik: Gizlilik | null; istek_kim: string; istek_acik: boolean; ebeveyn_onay: boolean; son_gorulme: number | string }
async function ekAl(uid: string): Promise<Ek | undefined> { const [h] = await sql<Ek>`select * from hesap where uid = ${uid}`; return h; }
const buYil = () => new Date().getFullYear();
const etkinIstekKim = (acik: boolean, k: string): IstekKim => { const x = istekKimTemiz(k); return !acik ? 'kimse' : x === 'kimse' ? 'herkes' : x; };
const cift = (x: string, y: string): [string, string] => (x < y ? [x, y] : [y, x]);

function profilEk(h: Ek) {
  return {
    ad: h.ad, soyad: h.soyad || '', kullaniciAdi: h.kullanici_adi || '', eposta: h.eposta || '', dogumYili: h.dogum_yili ?? null,
    avatar: avatarTemiz(h.avatar), gizlilik: gizlilikTemiz(h.gizlilik), istekKim: etkinIstekKim(h.istek_acik, h.istek_kim), arkadasKodu: h.arkadas_kodu,
    cocuk: cocukMu(h.dogum_yili, buYil()), ebeveynOnay: !!h.ebeveyn_onay,
  };
}
function gorunenKisi(h: Ek, arkadas: boolean) {
  const g = gizlilikTemiz(h.gizlilik);
  const adSoyad = g.adSoyad && h.soyad ? `${h.ad} ${h.soyad}` : h.ad;
  return {
    kimlik: h.kimlik, ad: arkadas || g.adSoyad ? adSoyad : h.ad, kullaniciAdi: h.kullanici_adi || '', renk: h.renk, avatar: avatarTemiz(h.avatar),
    cevrimici: g.cevrimici && Date.now() - Number(h.son_gorulme) < 90_000,
  };
}
export async function engelliMi(x: string, y: string) {
  const [r] = await sql`select 1 from engel where (uid = ${x} and hedef = ${y}) or (uid = ${y} and hedef = ${x})`; return !!r;
}
async function ortakMasa(x: string, y: string) {
  const [r] = await sql`select 1 from mac_uye a join mac_uye b on b.mac_id = a.mac_id where a.uid = ${x} and b.uid = ${y} limit 1`; return !!r;
}
async function iliski(uid: string, o: string): Promise<'kabul' | 'istek' | 'gelen' | 'yok'> {
  const [a, b] = cift(uid, o);
  const [s] = await sql<{ gonderen: string; durum: string }>`select gonderen, durum from arkadas where a = ${a} and b = ${b}`;
  return !s ? 'yok' : s.durum === 'kabul' ? 'kabul' : s.gonderen === uid ? 'istek' : 'gelen';
}

/** hesapPg.ts /arkadas/ekle bunu çağırır: engel, istek tercihi, ebeveyn onayı */
export async function istekKontrol(uid: string, hedefUid: string): Promise<string | null> {
  const [h, ben] = await Promise.all([ekAl(hedefUid), ekAl(uid)]);
  if (!h || !ben) return 'Oyuncu bulunamadı.';
  if (cocukMu(ben.dogum_yili, buYil()) && !ben.ebeveyn_onay) return 'Arkadaş eklemek için ebeveyn onayı gerekiyor.';
  return istekIzni({
    engelli: await engelliMi(uid, hedefUid), istekKim: etkinIstekKim(h.istek_acik, h.istek_kim), ortakMasa: await ortakMasa(uid, hedefUid),
    cocukOnaysiz: cocukMu(h.dogum_yili, buYil()) && !h.ebeveyn_onay,
  });
}

async function siralama(uid: string, donem: 'hafta' | 'tum', oyun: string, yalnizArkadas: boolean) {
  const bas = donem === 'hafta' ? haftaBasi(Date.now()) : 0;
  const genel = oyun === 'genel';
  const eller = await sql<{ uid: string; kazandi: boolean }>`select o.uid, o.kazandi from mac_el_oyuncu o join mac_el e on e.id = o.el_id
    where o.uid is not null and not o.bot and e.at >= ${bas} and (${genel} or e.tur = ${oyun})`;
  const oyunP = new Map<string, number>();
  for (const e of eller) oyunP.set(e.uid, (oyunP.get(e.uid) || 0) + elPuani(!!e.kazandi));
  const maclar = await sql<{ uid: string; baslangic: string; guncel: string }>`select u.uid, m.baslangic, m.guncel from mac_uye u join mac m on m.id = u.mac_id
    where m.baslangic >= ${bas} and m.el_sayisi > 0 and (${genel} or m.tur = ${oyun})`;
  const sure = surePuanlari(maclar.map((m) => ({ uid: m.uid, hafta: haftaNo(Number(m.baslangic)), ms: Number(m.guncel) - Number(m.baslangic) })));
  let l = siralamaKur(oyunP, sure);
  const arkadaslar = new Set((await sql<{ o: string }>`select case when a = ${uid} then b else a end o from arkadas where (a = ${uid} or b = ${uid}) and durum = 'kabul'`).map((x) => x.o));
  if (yalnizArkadas) {
    const s = l.filter((x) => x.uid === uid || arkadaslar.has(x.uid));
    l = siralamaKur(new Map(s.map((x) => [x.uid, x.oyunPuani])), new Map(s.map((x) => [x.uid, { puan: x.surePuani, ms: x.sureMs }])));
  }
  const ust = l.slice(0, 50), ben = l.find((x) => x.uid === uid);
  const uidler = [...new Set([...ust.map((x) => x.uid), ...(ben ? [uid] : [])])];
  const hesaplar = new Map((uidler.length ? await sql<Ek>`select * from hesap where uid = any(${uidler}::text[])` : []).map((h) => [h.uid, h]));
  const kart = (x: (typeof l)[number]) => {
    const h = hesaplar.get(x.uid);
    const gizli = !!h && x.uid !== uid && !arkadaslar.has(x.uid) && !gizlilikTemiz(h.gizlilik).siralama;
    return { sira: x.sira, oyunPuani: x.oyunPuani, surePuani: x.surePuani, sureDk: Math.round(x.sureMs / 60_000), toplam: x.toplam, ben: x.uid === uid,
      kisi: !h || gizli ? { kimlik: '', ad: 'Gizli oyuncu', kullaniciAdi: '', renk: '#566475', avatar: 't0', cevrimici: false } : gorunenKisi(h, arkadaslar.has(x.uid)) };
  };
  const oyunlar = await sql<{ tur: string; n: number }>`select e.tur, count(distinct o.uid)::int n from mac_el_oyuncu o join mac_el e on e.id = o.el_id
    where o.uid is not null and not o.bot and e.at >= ${bas} group by e.tur order by n desc limit 30`;
  return { satirlar: ust.map(kart), ben: ben ? kart(ben) : null, oyuncuSayisi: l.length, oyunlar };
}

/** /profil*, /siralama, /arkadas/(ara|oneri|engel*) — kimlik doğrulanmış uid ile */
export async function profilEkYolu(yontem: string, yol: string, govde: Record<string, any>, uid: string, uidBul: (k: string) => Promise<string | null>): Promise<Yanit | null> {
  if (yontem === 'GET' && yol === '/profil') return tamam({ profil: profilEk((await ekAl(uid))!) });
  if (yontem === 'PATCH' && yol === '/profil') {
    const b = govde;
    if (b.soyad !== undefined) await sql`update hesap set soyad = ${adParcaTemiz(b.soyad)} where uid = ${uid}`;
    if (b.kullaniciAdi !== undefined) {
      const k = kadiTemiz(b.kullaniciAdi), e = kadiHata(k);
      if (e) return hata(400, e, 'kullaniciAdi');
      const [sahip] = await sql<{ uid: string }>`select uid from hesap where kullanici_adi = ${k}`;
      if (sahip && sahip.uid !== uid) return hata(409, 'Bu kullanıcı adı alınmış.', 'kullaniciAdi');
      try { await sql`update hesap set kullanici_adi = ${k} where uid = ${uid}`; } catch { return hata(409, 'Bu kullanıcı adı alınmış.', 'kullaniciAdi'); }
    }
    if (b.eposta !== undefined) {
      const e = epostaTemiz(b.eposta);
      if (!epostaGecerli(e)) return hata(400, 'E-posta geçersiz.', 'eposta');
      await sql`update hesap set eposta = ${e} where uid = ${uid}`;
    }
    if (b.dogumYili !== undefined) {
      const y = b.dogumYili === null ? null : Number(b.dogumYili);
      if (y !== null && !dogumYiliGecerli(y, buYil())) return hata(400, 'Doğum yılı geçersiz.', 'dogumYili');
      await sql`update hesap set dogum_yili = ${y} where uid = ${uid}`;
    }
    if (b.avatar !== undefined) await sql`update hesap set avatar = ${avatarTemiz(b.avatar)} where uid = ${uid}`;
    if (b.gizlilik !== undefined) await sql`update hesap set gizlilik = ${sql.json(gizlilikTemiz(b.gizlilik) as unknown as Record<string, boolean>)} where uid = ${uid}`;
    if (b.istekKim !== undefined) { const k = istekKimTemiz(b.istekKim); await sql`update hesap set istek_kim = ${k}, istek_acik = ${k !== 'kimse'} where uid = ${uid}`; }
    return tamam({ profil: profilEk((await ekAl(uid))!) });
  }
  if (yontem === 'GET' && yol === '/profil/kadi') {
    const k = kadiTemiz(govde.k), e = kadiHata(k);
    if (e) return tamam({ uygun: false, kadi: k, error: e });
    const [sahip] = await sql<{ uid: string }>`select uid from hesap where kullanici_adi = ${k}`;
    return tamam({ uygun: !sahip || sahip.uid === uid, kadi: k, error: sahip && sahip.uid !== uid ? 'Bu kullanıcı adı alınmış.' : undefined });
  }
  if (yontem === 'GET' && yol === '/arkadas/ara') {
    const ham = String(govde.q || '').trim(), kod = ham.toUpperCase().replace(/[^A-Z0-9]/g, ''), k = kadiTemiz(ham);
    if (k.length < 2 && kod.length !== 6) return tamam({ sonuclar: [] });
    const desen = k.replace(/[\\%_]/g, (c) => '\\' + c) + '%';
    const satirlar = await sql<Ek>`select * from hesap where uid <> ${uid} and (kullanici_adi like ${desen} or arkadas_kodu = ${kod})
      and uid not in (select hedef from engel where uid = ${uid}) and uid not in (select uid from engel where hedef = ${uid})
      order by case when kullanici_adi = ${k} or arkadas_kodu = ${kod} then 0 else 1 end, kullanici_adi limit 12`;
    const sonuclar = [];
    for (const h of satirlar) { const d = await iliski(uid, h.uid); sonuclar.push({ ...gorunenKisi(h, d === 'kabul'), durum: d, izin: d === 'yok' ? await istekKontrol(uid, h.uid) : null }); }
    return tamam({ sonuclar });
  }
  if (yontem === 'GET' && yol === '/arkadas/oneri') {
    const satirlar = await sql<{ uid: string; z: string; tur: string }>`select b.uid, max(m.guncel) z, (array_agg(m.tur order by m.guncel desc))[1] tur
      from mac_uye a join mac_uye b on b.mac_id = a.mac_id and b.uid <> a.uid join mac m on m.id = a.mac_id
      where a.uid = ${uid} and m.guncel > ${Date.now() - 30 * 86_400_000} group by b.uid order by z desc limit 20`;
    const oneriler = [];
    for (const s of satirlar) {
      if ((await iliski(uid, s.uid)) !== 'yok' || (await engelliMi(uid, s.uid))) continue;
      const h = await ekAl(s.uid); if (!h) continue;
      oneriler.push({ ...gorunenKisi(h, false), tur: s.tur, zaman: Number(s.z), izin: await istekKontrol(uid, s.uid) });
      if (oneriler.length >= 8) break;
    }
    return tamam({ oneriler });
  }
  if (yontem === 'GET' && yol === '/arkadas/engel') {
    const l = await sql<Ek>`select h.* from engel e join hesap h on h.uid = e.hedef where e.uid = ${uid} order by e.zaman desc`;
    return tamam({ engelliler: l.map((h) => gorunenKisi(h, false)) });
  }
  if (yontem === 'POST' && yol === '/arkadas/engelle') {
    const o = await uidBul(String(govde.kimlik || ''));
    if (!o || o === uid) return hata(404, 'Oyuncu bulunamadı.');
    const [a, b] = cift(uid, o);
    await sql`delete from arkadas where a = ${a} and b = ${b}`;
    await sql`insert into engel (uid, hedef, zaman) values (${uid}, ${o}, ${Date.now()}) on conflict do nothing`;
    return tamam({ ok: true });
  }
  if (yontem === 'POST' && yol === '/arkadas/engel-kaldir') {
    const o = await uidBul(String(govde.kimlik || ''));
    if (o) await sql`delete from engel where uid = ${uid} and hedef = ${o}`;
    return tamam({ ok: true });
  }
  if (yontem === 'GET' && yol === '/siralama') {
    const donem = govde.donem === 'tum' ? 'tum' : 'hafta';
    const oyun = /^[a-z0-9]{1,20}$/.test(String(govde.oyun || '')) ? String(govde.oyun) : 'genel';
    return tamam(await siralama(uid, donem, oyun, govde.arkadas === '1'));
  }
  return null;
}
