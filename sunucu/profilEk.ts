/**
 * Genişletilmiş profil, arkadaş bulma, engelleme ve sıralama (SQLite). Edge karşılığı: edge/profilEkPg.ts.
 * Kurallar src/services/hesap/profilKurallari.ts'de (iki sunucu aynı kuralı kullanır).
 *
 *   GET/PATCH /api/profil            ad soyad, kullanıcı adı, e-posta, doğum yılı, avatar, gizlilik, istek tercihi
 *   GET  /api/profil/kadi?k=          kullanıcı adı uygun mu
 *   GET  /api/arkadas/ara?q=          kullanıcı adı / ad / 6 haneli kodla arama
 *   GET  /api/arkadas/oneri           son masalarından (arkadaş olmayan) oyuncular
 *   GET  /api/arkadas/engel · POST /api/arkadas/engelle · POST /api/arkadas/engel-kaldir
 *   GET  /api/siralama?donem=hafta|tum&oyun=genel|<tur>&arkadas=1
 */
import type express from 'express';
import { db, gorundu, istekUid, uidBul } from './hesap';
import {
  adParcaTemiz, avatarTemiz, cocukMu, dogumYiliGecerli, elPuani, epostaGecerli, epostaTemiz, gizlilikTemiz, haftaBasi, haftaNo,
  istekIzni, istekKimTemiz, kadiHata, kadiTemiz, siralamaKur, surePuanlari, type Gizlilik, type IstekKim,
} from '../src/services/hesap/profilKurallari';

/* ---- şema: eksik sütunları ekle (eski veritabanı bozulmaz). hesap.ts ile döngüsel içe aktarma olduğundan tembel kurulur. ---- */
function semaKur() {
const sutunlar = new Set((db.prepare('pragma table_info(hesap)').all() as { name: string }[]).map((s) => s.name));
const sutun = (ad: string, tanim: string) => { if (!sutunlar.has(ad)) db.exec(`alter table hesap add column ${ad} ${tanim}`); };
sutun('kullanici_adi', 'text');
sutun('soyad', "text not null default ''");
sutun('eposta', "text not null default ''");
sutun('dogum_yili', 'integer');
sutun('avatar', "text not null default 't0'");
sutun('gizlilik', "text not null default '{}'");
sutun('istek_kim', "text not null default 'herkes'");
sutun('ebeveyn_onay', 'integer not null default 0');
db.exec(`
  create unique index if not exists hesap_kadi on hesap(kullanici_adi) where kullanici_adi is not null;
  create table if not exists engel (
    uid text not null references hesap(uid) on delete cascade, hedef text not null references hesap(uid) on delete cascade,
    zaman integer not null, primary key (uid, hedef)
  );
  create index if not exists engel_hedef on engel(hedef);
  create index if not exists mac_el_at on mac_el(at);
  create index if not exists mac_baslangic on mac(baslangic);
`);
}

interface Ek { uid: string; kimlik: string; ad: string; renk: string; arkadas_kodu: string; kullanici_adi: string | null; soyad: string; eposta: string; dogum_yili: number | null; avatar: string; gizlilik: string; istek_kim: string; istek_acik: number; ebeveyn_onay: number; son_gorulme: number }
const ekAl = (uid: string) => db.prepare('select * from hesap where uid = ?').get(uid) as unknown as Ek | undefined;
const gizlilikOku = (h: Ek): Gizlilik => { try { return gizlilikTemiz(JSON.parse(h.gizlilik || '{}')); } catch { return gizlilikTemiz({}); } };
const buYil = () => new Date().getFullYear();

/** İstemciye kendi genişletilmiş profili */
function profilEk(h: Ek) {
  return {
    ad: h.ad, soyad: h.soyad || '', kullaniciAdi: h.kullanici_adi || '', eposta: h.eposta || '', dogumYili: h.dogum_yili ?? null,
    avatar: avatarTemiz(h.avatar), gizlilik: gizlilikOku(h), istekKim: etkinIstekKim(!!h.istek_acik, h.istek_kim), arkadasKodu: h.arkadas_kodu,
    cocuk: cocukMu(h.dogum_yili, buYil()), ebeveynOnay: !!h.ebeveyn_onay,
  };
}

/** Başkasına görünen kart (gizlilik süzgeçli) */
function gorunenKisi(h: Ek, arkadas: boolean) {
  const g = gizlilikOku(h);
  const adSoyad = g.adSoyad && h.soyad ? `${h.ad} ${h.soyad}` : h.ad;
  return {
    kimlik: h.kimlik, ad: arkadas || g.adSoyad ? adSoyad : h.ad, kullaniciAdi: h.kullanici_adi || '', renk: h.renk, avatar: avatarTemiz(h.avatar),
    cevrimici: g.cevrimici && Date.now() - h.son_gorulme < 90_000,
  };
}

const cift = (x: string, y: string): [string, string] => (x < y ? [x, y] : [y, x]);
export function engelliMi(x: string, y: string): boolean {
  return !!db.prepare('select 1 from engel where (uid = ? and hedef = ?) or (uid = ? and hedef = ?)').get(x, y, y, x);
}
function ortakMasa(x: string, y: string): boolean {
  return !!db.prepare('select 1 from mac_uye a join mac_uye b on b.mac_id = a.mac_id where a.uid = ? and b.uid = ? limit 1').get(x, y);
}
function iliski(uid: string, o: string): 'kabul' | 'istek' | 'gelen' | 'yok' {
  const [a, b] = cift(uid, o);
  const s = db.prepare('select gonderen, durum from arkadas where a = ? and b = ?').get(a, b) as { gonderen: string; durum: string } | undefined;
  return !s ? 'yok' : s.durum === 'kabul' ? 'kabul' : s.gonderen === uid ? 'istek' : 'gelen';
}

/** Eski Ayarlar anahtarı (istek_acik) kapalıysa kimse; açıksa yeni tercih (kimse kalmışsa herkes) */
const etkinIstekKim = (acik: boolean, k: string): IstekKim => { const x = istekKimTemiz(k); return !acik ? 'kimse' : x === 'kimse' ? 'herkes' : x; };

/** Mevcut /api/arkadas/ekle bunu çağırır: engel, istek tercihi, ebeveyn onayı */
export function istekKontrol(uid: string, hedefUid: string): string | null {
  const h = ekAl(hedefUid), ben = ekAl(uid);
  if (!h || !ben) return 'Oyuncu bulunamadı.';
  const benCocuk = cocukMu(ben.dogum_yili, buYil()) && !ben.ebeveyn_onay;
  if (benCocuk) return 'Arkadaş eklemek için ebeveyn onayı gerekiyor.';
  return istekIzni({
    engelli: engelliMi(uid, hedefUid), istekKim: etkinIstekKim(!!h.istek_acik, h.istek_kim), ortakMasa: ortakMasa(uid, hedefUid),
    cocukOnaysiz: cocukMu(h.dogum_yili, buYil()) && !h.ebeveyn_onay,
  });
}

/** Sıralama hesabı (iki sunucuda aynı biçim) */
function siralama(uid: string, donem: 'hafta' | 'tum', oyun: string, yalnizArkadas: boolean) {
  const bas = donem === 'hafta' ? haftaBasi(Date.now()) : 0;
  const turSart = oyun === 'genel' ? '' : ' and e.tur = ?';
  const turSartM = oyun === 'genel' ? '' : ' and m.tur = ?';
  const ek = oyun === 'genel' ? [] : [oyun];
  const eller = db.prepare(`select o.uid, o.kazandi from mac_el_oyuncu o join mac_el e on e.id = o.el_id
    where o.uid is not null and o.bot = 0 and e.at >= ?${turSart}`).all(bas, ...ek) as { uid: string; kazandi: number }[];
  const oyunP = new Map<string, number>();
  for (const e of eller) oyunP.set(e.uid, (oyunP.get(e.uid) || 0) + elPuani(!!e.kazandi));
  const maclar = db.prepare(`select u.uid, m.baslangic, m.guncel from mac_uye u join mac m on m.id = u.mac_id
    where m.baslangic >= ? and m.el_sayisi > 0${turSartM}`).all(bas, ...ek) as { uid: string; baslangic: number; guncel: number }[];
  const sure = surePuanlari(maclar.map((m) => ({ uid: m.uid, hafta: haftaNo(m.baslangic), ms: m.guncel - m.baslangic })));
  let l = siralamaKur(oyunP, sure);
  const arkadaslar = new Set((db.prepare(`select case when a = ? then b else a end o from arkadas where (a = ? or b = ?) and durum = 'kabul'`).all(uid, uid, uid) as { o: string }[]).map((x) => x.o));
  if (yalnizArkadas) { l = siralamaKur(new Map(l.filter((x) => x.uid === uid || arkadaslar.has(x.uid)).map((x) => [x.uid, x.oyunPuani])), new Map(l.filter((x) => x.uid === uid || arkadaslar.has(x.uid)).map((x) => [x.uid, { puan: x.surePuani, ms: x.sureMs }]))); }
  const kart = (x: (typeof l)[number]) => {
    const h = ekAl(x.uid);
    const gizli = !!h && x.uid !== uid && !arkadaslar.has(x.uid) && !gizlilikOku(h).siralama;
    return { sira: x.sira, oyunPuani: x.oyunPuani, surePuani: x.surePuani, sureDk: Math.round(x.sureMs / 60_000), toplam: x.toplam, ben: x.uid === uid,
      kisi: !h || gizli ? { kimlik: '', ad: 'Gizli oyuncu', kullaniciAdi: '', renk: '#566475', avatar: 't0', cevrimici: false } : gorunenKisi(h, arkadaslar.has(x.uid)) };
  };
  const ben = l.find((x) => x.uid === uid);
  const oyunlar = db.prepare(`select e.tur, count(distinct o.uid) n from mac_el_oyuncu o join mac_el e on e.id = o.el_id where o.uid is not null and o.bot = 0 and e.at >= ? group by e.tur order by n desc limit 30`).all(bas) as { tur: string; n: number }[];
  return { satirlar: l.slice(0, 50).map(kart), ben: ben ? kart(ben) : null, oyuncuSayisi: l.length, oyunlar };
}

export function profilEkYollari(app: express.Express) {
  semaKur();
  const kim = (req: express.Request, res: express.Response) => {
    const uid = istekUid(req);
    if (!uid) { res.status(401).json({ error: 'Oturum yok.' }); return null; }
    gorundu(uid);
    return uid;
  };
  app.get('/api/profil', (req, res) => { const uid = kim(req, res); if (uid) res.json({ profil: profilEk(ekAl(uid)!) }); });

  app.patch('/api/profil', (req, res) => {
    const uid = kim(req, res); if (!uid) return;
    const b = req.body || {};
    if (b.soyad !== undefined) db.prepare('update hesap set soyad = ? where uid = ?').run(adParcaTemiz(b.soyad), uid);
    if (b.kullaniciAdi !== undefined) {
      const k = kadiTemiz(b.kullaniciAdi), e = kadiHata(k);
      if (e) return res.status(400).json({ error: e, alan: 'kullaniciAdi' });
      const sahip = db.prepare('select uid from hesap where kullanici_adi = ?').get(k) as { uid: string } | undefined;
      if (sahip && sahip.uid !== uid) return res.status(409).json({ error: 'Bu kullanıcı adı alınmış.', alan: 'kullaniciAdi' });
      db.prepare('update hesap set kullanici_adi = ? where uid = ?').run(k, uid);
    }
    if (b.eposta !== undefined) {
      const e = epostaTemiz(b.eposta);
      if (!epostaGecerli(e)) return res.status(400).json({ error: 'E-posta geçersiz.', alan: 'eposta' });
      db.prepare('update hesap set eposta = ? where uid = ?').run(e, uid);
    }
    if (b.dogumYili !== undefined) {
      const y = b.dogumYili === null ? null : Number(b.dogumYili);
      if (y !== null && !dogumYiliGecerli(y, buYil())) return res.status(400).json({ error: 'Doğum yılı geçersiz.', alan: 'dogumYili' });
      db.prepare('update hesap set dogum_yili = ? where uid = ?').run(y, uid);
    }
    if (b.avatar !== undefined) db.prepare('update hesap set avatar = ? where uid = ?').run(avatarTemiz(b.avatar), uid);
    if (b.gizlilik !== undefined) db.prepare('update hesap set gizlilik = ? where uid = ?').run(JSON.stringify(gizlilikTemiz(b.gizlilik)), uid);
    if (b.istekKim !== undefined) {
      const k: IstekKim = istekKimTemiz(b.istekKim);
      db.prepare('update hesap set istek_kim = ?, istek_acik = ? where uid = ?').run(k, k === 'kimse' ? 0 : 1, uid);
    }
    res.json({ profil: profilEk(ekAl(uid)!) });
  });

  app.get('/api/profil/kadi', (req, res) => {
    const uid = kim(req, res); if (!uid) return;
    const k = kadiTemiz(req.query.k), e = kadiHata(k);
    if (e) return res.json({ uygun: false, kadi: k, error: e });
    const sahip = db.prepare('select uid from hesap where kullanici_adi = ?').get(k) as { uid: string } | undefined;
    res.json({ uygun: !sahip || sahip.uid === uid, kadi: k, error: sahip && sahip.uid !== uid ? 'Bu kullanıcı adı alınmış.' : undefined });
  });

  app.get('/api/arkadas/ara', (req, res) => {
    const uid = kim(req, res); if (!uid) return;
    const ham = String(req.query.q || '').trim();
    const kod = ham.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const k = kadiTemiz(ham);
    if (k.length < 2 && kod.length !== 6) return res.json({ sonuclar: [] });
    const satirlar = db.prepare(`select * from hesap where uid <> ? and (kullanici_adi like ? escape '\\' or arkadas_kodu = ?)
      and uid not in (select hedef from engel where uid = ?) and uid not in (select uid from engel where hedef = ?)
      order by case when kullanici_adi = ? then 0 when arkadas_kodu = ? then 0 else 1 end, kullanici_adi limit 12`)
      .all(uid, k.replace(/[\\%_]/g, (c) => '\\' + c) + '%', kod, uid, uid, k, kod) as unknown as Ek[];
    res.json({ sonuclar: satirlar.map((h) => { const d = iliski(uid, h.uid); return { ...gorunenKisi(h, d === 'kabul'), durum: d, izin: d === 'yok' ? istekKontrol(uid, h.uid) : null }; }) });
  });

  app.get('/api/arkadas/oneri', (req, res) => {
    const uid = kim(req, res); if (!uid) return;
    const satirlar = db.prepare(`select b.uid, max(m.guncel) z, m.tur from mac_uye a join mac_uye b on b.mac_id = a.mac_id and b.uid <> a.uid
      join mac m on m.id = a.mac_id where a.uid = ? and m.guncel > ? group by b.uid order by z desc limit 20`).all(uid, Date.now() - 30 * 86_400_000) as { uid: string; z: number; tur: string }[];
    const sonuc = [];
    for (const s of satirlar) {
      if (iliski(uid, s.uid) !== 'yok' || engelliMi(uid, s.uid)) continue;
      const h = ekAl(s.uid); if (!h) continue;
      sonuc.push({ ...gorunenKisi(h, false), tur: s.tur, zaman: s.z, izin: istekKontrol(uid, s.uid) });
      if (sonuc.length >= 8) break;
    }
    res.json({ oneriler: sonuc });
  });

  app.get('/api/arkadas/engel', (req, res) => {
    const uid = kim(req, res); if (!uid) return;
    const l = db.prepare('select h.* from engel e join hesap h on h.uid = e.hedef where e.uid = ? order by e.zaman desc').all(uid) as unknown as Ek[];
    res.json({ engelliler: l.map((h) => gorunenKisi(h, false)) });
  });
  app.post('/api/arkadas/engelle', (req, res) => {
    const uid = kim(req, res); if (!uid) return;
    const o = uidBul(String(req.body?.kimlik || ''));
    if (!o || o === uid) return res.status(404).json({ error: 'Oyuncu bulunamadı.' });
    const [a, b] = cift(uid, o);
    db.prepare('delete from arkadas where a = ? and b = ?').run(a, b);
    db.prepare('insert or ignore into engel (uid, hedef, zaman) values (?, ?, ?)').run(uid, o, Date.now());
    res.json({ ok: true });
  });
  app.post('/api/arkadas/engel-kaldir', (req, res) => {
    const uid = kim(req, res); if (!uid) return;
    const o = uidBul(String(req.body?.kimlik || ''));
    if (o) db.prepare('delete from engel where uid = ? and hedef = ?').run(uid, o);
    res.json({ ok: true });
  });

  app.get('/api/siralama', (req, res) => {
    const uid = kim(req, res); if (!uid) return;
    const donem = req.query.donem === 'tum' ? 'tum' : 'hafta';
    const oyun = /^[a-z0-9]{1,20}$/.test(String(req.query.oyun || '')) ? String(req.query.oyun) : 'genel';
    res.json(siralama(uid, donem, oyun, req.query.arkadas === '1'));
  });
}

