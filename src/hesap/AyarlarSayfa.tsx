/** Ayarlar: profil (ad, renk), oyun tercihleri (hesaba yazılır, her cihazda aynı), gizlilik, hesap anahtarı ile taşıma. */
import React, { useEffect, useState } from 'react';
import { Check, Copy, KeyRound, LogIn } from 'lucide-react';
import { safeJsonFetch } from '../services/api';
import { oturumUygula, type Profil } from '../services/auth';
import { masa } from '../services/masa/istemci';
import { tercihYaz, useTercih } from '../components/masa/ortak';
import { ayarKaydet, profilGuncelle, useProfil } from './depo';

const RENKLER = ['#e8b04a', '#e4572e', '#d62839', '#ff8fab', '#9b5de5', '#5cc8f2', '#2a9d8f', '#7fb069', '#f4a261', '#8a5a34'];

export default function AyarlarSayfa() {
  const profil = useProfil();
  if (!profil) return <div className="hs"><p className="vt-bos">Hesap yükleniyor…</p></div>;
  return (
    <div className="hs">
      <header className="hs-bas"><h1>Ayarlar</h1><p>Hesabına kaydedilir; başka cihazda da aynı ayarlarla oynarsın.</p></header>
      <ProfilAyar profil={profil} />
      <section className="vt-bolum"><h2 className="vt-baslik">Oyun</h2><div className="vt-panel"><CihazAyarlari /></div></section>
      <section className="vt-bolum">
        <h2 className="vt-baslik">Gizlilik</h2>
        <div className="vt-panel vt-ayarlar">
          <Anahtar ad="Arkadaşlık istekleri" alt="Kapalıyken kimse sana kodunla istek gönderemez" acik={profil.istekAcik} degis={() => void profilGuncelle({ istekAcik: !profil.istekAcik })} />
        </div>
      </section>
      <HesapTasi profil={profil} />
    </div>
  );
}

function ProfilAyar({ profil }: { profil: Profil }) {
  const [ad, setAd] = useState(profil.ad);
  const [durum, setDurum] = useState<string | null>(null);
  useEffect(() => setAd(profil.ad), [profil.ad]);
  const kaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    const h = await profilGuncelle({ ad });
    setDurum(h || 'Kaydedildi');
    setTimeout(() => setDurum(null), 2000);
  };
  return (
    <section className="vt-bolum">
      <h2 className="vt-baslik">Profil</h2>
      <div className="vt-kutu hs-profil">
        <span className="hs-avatar is-buyuk" style={{ background: profil.renk }} aria-hidden="true">{(ad || '?').slice(0, 1).toLocaleUpperCase('tr-TR')}</span>
        <form onSubmit={(e) => void kaydet(e)} className="hs-profil-form">
          <label htmlFor="hs-ad">Masadaki adın</label>
          <div><input id="hs-ad" className="vt-giris" value={ad} maxLength={20} onChange={(e) => setAd(e.target.value)} autoComplete="nickname" />
            <button type="submit" className="vt-dugme is-ana is-ince" disabled={ad.trim().length < 2 || ad.trim() === profil.ad}>Kaydet</button></div>
          {durum && <small className={durum === 'Kaydedildi' ? 'hs-tamam' : 'hs-hata'} role="status">{durum}</small>}
          <span className="hs-etiket">Renk</span>
          <div className="hs-renkler" role="radiogroup" aria-label="Profil rengi">
            {RENKLER.map((r) => (
              <button key={r} type="button" role="radio" aria-checked={profil.renk === r} aria-label={r} style={{ background: r }} onClick={() => void profilGuncelle({ renk: r })}>
                {profil.renk === r && <Check size={16} />}
              </button>
            ))}
          </div>
        </form>
      </div>
    </section>
  );
}

export function Anahtar({ ad, alt, acik, degis }: { ad: string; alt: string; acik: boolean; degis: () => void }) {
  return (
    <label className="vt-ayar">
      <span><b>{ad}</b><small>{alt}</small></span>
      <input type="checkbox" role="switch" checked={acik} onChange={degis} />
    </label>
  );
}

/** Cihaz/oyun tercihleri: değişiklik hemen uygulanır ve hesaba yazılır */
export function CihazAyarlari() {
  const t = useTercih();
  const degis = (p: Parameters<typeof tercihYaz>[0]) => { tercihYaz(p); ayarKaydet(); };
  return (
    <div className="vt-ayarlar">
      <Anahtar ad="Ses" alt="Taş, kart ve sıra sesleri" acik={t.ses} degis={() => degis({ ses: !t.ses })} />
      <Anahtar ad="Titreşim" alt="Sıra sende ve cezalarda kısa titreşim" acik={t.titresim} degis={() => degis({ titresim: !t.titresim })} />
      <Anahtar ad="İpuçları" alt="Oynanabilir taş ve kartları vurgula" acik={t.ipucu} degis={() => degis({ ipucu: !t.ipucu })} />
      <Anahtar ad="Otomatik dizme" alt="Çekilen taş ıstakaya kendiliğinden yerleşir" acik={t.otoSira} degis={() => degis({ otoSira: !t.otoSira })} />
      <Anahtar ad="3B masa" alt="Derinlikli görünüm (yavaş cihazlarda kapalı tut)" acik={t.boyut === '3b'} degis={() => degis({ boyut: t.boyut === '3b' ? '2b' : '3b' })} />
      <small className="vt-ayar-not">Her oyunda son seçtiğin bot sayısı, el ve mod da hatırlanır. Masa teması ve deste lobiden seçilir.</small>
    </div>
  );
}

function HesapTasi({ profil }: { profil: Profil }) {
  const [anahtar, setAnahtar] = useState<string | null>(null);
  const [kopya, setKopya] = useState(false);
  const [giris, setGiris] = useState('');
  const [durum, setDurum] = useState<{ m: string; hata?: boolean } | null>(null);
  const [onay, setOnay] = useState(false);

  const uret = async () => {
    setOnay(false);
    const r = await safeJsonFetch<{ anahtar: string }>('/api/hesap/anahtar', { method: 'POST' });
    if (r.ok && r.data) setAnahtar(r.data.anahtar);
  };
  const gir = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await safeJsonFetch<{ jeton: string; profil: Profil }>('/api/hesap/geri-yukle', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ anahtar: giris }) });
    if (!r.ok || !r.data) { setDurum({ m: r.error || 'Anahtar tanınmadı.', hata: true }); return; }
    oturumUygula(r.data);
    masa.kapat(); masa.baglan();
    setGiris(''); setDurum({ m: `Hoş geldin ${r.data.profil.ad}; hesabın bu cihaza taşındı.` });
  };

  return (
    <section className="vt-bolum">
      <h2 className="vt-baslik"><KeyRound size={18} /> Hesabı başka cihaza taşı</h2>
      <div className="hs-izgara">
        <div className="vt-kutu hs-anahtar">
          <p>Hesabın bu tarayıcıda kalıcı olarak saklanır ({new Date(profil.olusturma).toLocaleDateString('tr-TR')} tarihinden beri). Telefonda da aynı hesapla oynamak için bir <b>hesap anahtarı</b> oluştur ve orada gir.</p>
          {anahtar ? (
            <>
              <code className="hs-anahtar-kod">{anahtar}</code>
              <small>Bu anahtar yalnız şimdi gösterilir; güvenli bir yere yaz. Anahtarı bilen hesabına girebilir.</small>
              <button type="button" className="vt-dugme is-ince" onClick={() => { void navigator.clipboard?.writeText(anahtar); setKopya(true); }}>{kopya ? <><Check size={16} /> Kopyalandı</> : <><Copy size={16} /> Kopyala</>}</button>
            </>
          ) : profil.anahtarVar && !onay ? (
            <button type="button" className="vt-dugme is-ince" onClick={() => setOnay(true)}>Yeni anahtar oluştur</button>
          ) : (
            <>
              {onay && <small>Eski anahtar geçersiz olacak.</small>}
              <button type="button" className="vt-dugme is-ana is-ince" onClick={() => void uret()}>Anahtar oluştur</button>
            </>
          )}
        </div>
        <form className="vt-kutu hs-ekle" onSubmit={(e) => void gir(e)}>
          <label htmlFor="hs-anahtar"><LogIn size={16} /> Bu cihazda anahtarla gir</label>
          <div>
            <input id="hs-anahtar" className="vt-giris" placeholder="ABCD-EFGH-JKLM-NPQR" value={giris} autoComplete="off" spellCheck={false} onChange={(e) => { setDurum(null); setGiris(e.target.value.toUpperCase()); }} />
            <button type="submit" className="vt-dugme is-ana is-ince" disabled={giris.replace(/[^A-Z0-9]/g, '').length !== 16}>Gir</button>
          </div>
          <small className="hs-not">Bu cihazdaki mevcut hesaptan çıkılır.</small>
          {durum && <small className={durum.hata ? 'hs-hata' : 'hs-tamam'} role="status">{durum.m}</small>}
        </form>
      </div>
    </section>
  );
}
