/** Arkadaşlar: kendi kodun (kopyala/paylaş), kodla ekleme, gelen/giden istekler, çevrimiçi durumlu liste. */
import React, { useEffect, useState } from 'react';
import { Check, Copy, Share2, UserMinus, UserPlus, X } from 'lucide-react';
import { safeJsonFetch } from '../services/api';
import { nabizAt } from './depo';
import { zamanYaz } from './UstCubuk';
import { adr, bagTikla } from '../vitrin/yol';

interface Kisi { kimlik: string; ad: string; renk: string; cevrimici: boolean; sonGorulme: number }
interface Liste { arkadaslar: Kisi[]; gelen: Kisi[]; giden: Kisi[]; kodum?: string }
const JSON_BASLIK = { 'Content-Type': 'application/json' };

export default function Arkadaslar() {
  const [l, setL] = useState<Liste | null>(null);
  const [kodum, setKodum] = useState('');
  const [kod, setKod] = useState('');
  const [mesaj, setMesaj] = useState<{ metin: string; hata?: boolean } | null>(null);
  const [bekle, setBekle] = useState(false);
  const [kopya, setKopya] = useState(false);
  const [silinecek, setSilinecek] = useState<string | null>(null);

  const yukle = async () => {
    const r = await safeJsonFetch<Liste>('/api/arkadas');
    if (r.ok && r.data) { setL(r.data); if (r.data.kodum) setKodum(r.data.kodum); }
    else setL({ arkadaslar: [], gelen: [], giden: [] });
  };
  useEffect(() => { void yukle(); const t = setInterval(() => void yukle(), 30_000); return () => clearInterval(t); }, []);

  const ekle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (kod.length !== 6) return;
    setBekle(true);
    const r = await safeJsonFetch<{ mesaj?: string; error?: string }>('/api/arkadas/ekle', { method: 'POST', headers: JSON_BASLIK, body: JSON.stringify({ kod }) });
    setBekle(false);
    setMesaj(r.ok ? { metin: r.data?.mesaj || 'İstek gönderildi.' } : { metin: r.error || 'Eklenemedi.', hata: true });
    if (r.ok) { setKod(''); void yukle(); }
  };
  const yanit = async (kimlik: string, kabul: boolean) => {
    const r = await safeJsonFetch<Liste>('/api/arkadas/yanit', { method: 'POST', headers: JSON_BASLIK, body: JSON.stringify({ kimlik, kabul }) });
    if (r.ok && r.data) setL((x) => ({ ...x!, ...r.data! }));
    void nabizAt();
  };
  const sil = async (kimlik: string) => {
    setSilinecek(null);
    const r = await safeJsonFetch<Liste>('/api/arkadas/sil', { method: 'POST', headers: JSON_BASLIK, body: JSON.stringify({ kimlik }) });
    if (r.ok && r.data) setL((x) => ({ ...x!, ...r.data! }));
  };
  const paylas = async () => {
    const metin = `Oyun Masası'nda arkadaş kodum: ${kodum}`;
    try {
      if (navigator.share) { await navigator.share({ text: metin, url: location.origin }); return; }
      await navigator.clipboard.writeText(kodum); setKopya(true); setTimeout(() => setKopya(false), 1800);
    } catch { /* vazgeçti */ }
  };

  const cevrimici = l?.arkadaslar.filter((a) => a.cevrimici).length || 0;

  return (
    <div className="hs">
      <header className="hs-bas"><h1>Arkadaşlar</h1><p>Arkadaş ekle, kim çevrimiçi gör, masana çağır. <a href={adr('/arkadaslar/ekle')} onClick={bagTikla}>Kullanıcı adıyla ara, QR ve öneriler →</a></p></header>
      <div className="hs-izgara">
        <section className="vt-kutu hs-kodum">
          <small>Arkadaş kodun</small>
          <div className="hs-kod">{kodum ? kodum.split('').map((c, i) => <span key={i}>{c}</span>) : '······'}</div>
          <button type="button" className="vt-dugme is-ince" onClick={() => void paylas()} disabled={!kodum}>
            {kopya ? <><Check size={16} /> Kopyalandı</> : typeof navigator !== 'undefined' && 'share' in navigator ? <><Share2 size={16} /> Paylaş</> : <><Copy size={16} /> Kopyala</>}
          </button>
        </section>
        <form className="vt-kutu hs-ekle" onSubmit={(e) => void ekle(e)}>
          <label htmlFor="hs-kod"><UserPlus size={16} /> Kodla arkadaş ekle</label>
          <div>
            <input id="hs-kod" className="vt-giris vt-kod-giris" placeholder="K7M2QX" value={kod} maxLength={6} autoComplete="off" spellCheck={false}
              onChange={(e) => { setMesaj(null); setKod(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)); }} />
            <button type="submit" className="vt-dugme is-ana is-ince" disabled={kod.length !== 6 || bekle}>Ekle</button>
          </div>
          {mesaj && <small className={mesaj.hata ? 'hs-hata' : 'hs-tamam'} role="status">{mesaj.metin}</small>}
        </form>
      </div>

      {!!l?.gelen.length && (
        <section className="vt-bolum">
          <h2 className="vt-baslik">Gelen istekler <span className="hs-sayi">{l.gelen.length}</span></h2>
          <ul className="hs-liste">{l.gelen.map((k) => (
            <li key={k.kimlik}><Avatar k={k} /><span className="hs-ad"><b>{k.ad}</b><small>seni eklemek istiyor</small></span>
              <button type="button" className="vt-dugme is-ana is-ince" onClick={() => void yanit(k.kimlik, true)}><Check size={16} /> Kabul</button>
              <button type="button" className="vt-ikon" aria-label={`${k.ad} isteğini reddet`} onClick={() => void yanit(k.kimlik, false)}><X size={18} /></button>
            </li>
          ))}</ul>
        </section>
      )}

      <section className="vt-bolum">
        <h2 className="vt-baslik">Arkadaşların {!!l?.arkadaslar.length && <span className="hs-sayi">{cevrimici} çevrimiçi · {l.arkadaslar.length}</span>}</h2>
        {l === null ? <p className="vt-bos">Yükleniyor…</p> : !l.arkadaslar.length ? (
          <p className="hs-bos">Henüz arkadaşın yok. Kodunu paylaş ya da arkadaşının kodunu yukarıya yaz. Masadayken lobideki <b>Davet et</b> ile arkadaşlarını çağırabilirsin.</p>
        ) : (
          <ul className="hs-liste">{l.arkadaslar.map((k) => (
            <li key={k.kimlik}>
              <Avatar k={k} />
              <span className="hs-ad"><b>{k.ad}</b><small>{k.cevrimici ? <><i className="hs-nokta" /> Çevrimiçi</> : `Son görülme ${zamanYaz(k.sonGorulme)}`}</small></span>
              {silinecek === k.kimlik ? (
                <><button type="button" className="vt-dugme is-ince hs-sil" onClick={() => void sil(k.kimlik)}>Çıkar</button>
                  <button type="button" className="vt-dugme is-ince" onClick={() => setSilinecek(null)}>Vazgeç</button></>
              ) : <button type="button" className="vt-ikon" aria-label={`${k.ad} arkadaşlıktan çıkar`} onClick={() => setSilinecek(k.kimlik)}><UserMinus size={18} /></button>}
            </li>
          ))}</ul>
        )}
      </section>

      {!!l?.giden.length && (
        <section className="vt-bolum">
          <h2 className="vt-baslik">Gönderilen istekler</h2>
          <ul className="hs-liste">{l.giden.map((k) => (
            <li key={k.kimlik}><Avatar k={k} /><span className="hs-ad"><b>{k.ad}</b><small>yanıt bekleniyor</small></span>
              <button type="button" className="vt-dugme is-ince" onClick={() => void sil(k.kimlik)}>Geri al</button></li>
          ))}</ul>
        </section>
      )}
    </div>
  );
}

function Avatar({ k }: { k: Kisi }) {
  return <span className="hs-avatar" style={{ background: k.renk }} aria-hidden="true">{k.ad.slice(0, 1).toLocaleUpperCase('tr-TR')}{k.cevrimici && <i />}</span>;
}
