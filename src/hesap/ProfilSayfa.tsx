/**
 * Genişletilmiş profil: ad, soyad, benzersiz kullanıcı adı, isteğe bağlı e-posta, doğum yılı (13 yaş altı → Ebeveyn),
 * ton avatarı ve gizlilik anahtarları. Tuval: Page 3 · Yılbaşı › YKayit, YProfilGizlilik, TYKayit.
 */
import { useEffect, useState } from 'react';
import { AtSign, Check, ShieldCheck } from 'lucide-react';
import { AVATARLAR, COCUK_YAS, ISTEK_KIM, cocukMu, kadiHata, kadiTemiz, type Gizlilik, type IstekKim } from '../services/hesap/profilKurallari';
import { adr, bagTikla } from '../vitrin/yol';
import { kadiSor, profilAl, profilYaz, type ProfilEk } from './profilDepo';
import { useProfil } from './depo';
import { Anahtar } from './AyarlarSayfa';
import { TonAvatar } from './ProfilOrtak';
import '../styles/arayuz/hesapEk.css';

const ISTEK_AD: Record<IstekKim, string> = { herkes: 'Herkes', masa: 'Masadakiler', kimse: 'Kimse' };
const GIZ: { k: keyof Gizlilik; ad: string; alt: string }[] = [
  { k: 'cevrimici', ad: 'Çevrimiçi durumum', alt: 'Arkadaşların ne zaman çevrimiçi olduğunu görür' },
  { k: 'adSoyad', ad: 'Ad ve soyadım', alt: 'Kapalıyken başkaları yalnız adını görür' },
  { k: 'siralama', ad: 'Sıralamada görün', alt: 'Kapalıyken arkadaş olmayanlar seni “Gizli oyuncu” görür' },
  { k: 'gecmis', ad: 'Maç geçmişim', alt: 'Arkadaşların son maçlarını görebilir' },
];

export default function ProfilSayfa() {
  const temel = useProfil();
  const [p, setP] = useState<ProfilEk | null>(null);
  const [form, setForm] = useState({ soyad: '', kullaniciAdi: '', eposta: '', dogumYili: '' });
  const [kadi, setKadi] = useState<{ durum: 'bos' | 'bakiliyor' | 'uygun' | 'hata'; mesaj?: string }>({ durum: 'bos' });
  const [durum, setDurum] = useState<{ m: string; hata?: boolean } | null>(null);
  const buYil = new Date().getFullYear();

  useEffect(() => {
    void profilAl().then((r) => {
      if (!r.ok || !r.data) { setDurum({ m: r.error || 'Profil yüklenemedi.', hata: true }); return; }
      const x = r.data.profil; setP(x);
      setForm({ soyad: x.soyad, kullaniciAdi: x.kullaniciAdi, eposta: x.eposta, dogumYili: x.dogumYili ? String(x.dogumYili) : '' });
    });
  }, []);

  // kullanıcı adı: yazarken biçim, durunca sunucuda benzersizlik
  useEffect(() => {
    const k = kadiTemiz(form.kullaniciAdi);
    if (!k || k === p?.kullaniciAdi) { setKadi({ durum: 'bos' }); return; }
    const e = kadiHata(k);
    if (e) { setKadi({ durum: 'hata', mesaj: e }); return; }
    setKadi({ durum: 'bakiliyor' });
    const z = setTimeout(() => void kadiSor(k).then((r) => setKadi(r.ok && r.data?.uygun ? { durum: 'uygun', mesaj: `@${k} uygun` } : { durum: 'hata', mesaj: r.data?.error || r.error || 'Denetlenemedi.' })), 400);
    return () => clearTimeout(z);
  }, [form.kullaniciAdi, p?.kullaniciAdi]);

  if (!p) return <div className="hs hx"><p className="vt-bos" role="status">{durum?.m || 'Profil yükleniyor…'}</p></div>;

  const yil = Number(form.dogumYili);
  const cocuk = form.dogumYili.length === 4 && cocukMu(yil, buYil);
  const yaz = async (ek: Parameters<typeof profilYaz>[0]) => {
    const r = await profilYaz(ek);
    if (r.ok && r.data) { setP(r.data.profil); setDurum({ m: 'Kaydedildi' }); setTimeout(() => setDurum(null), 2000); }
    else setDurum({ m: r.error || 'Kaydedilemedi.', hata: true });
  };
  const kaydet = (e: React.FormEvent) => {
    e.preventDefault();
    if (kadi.durum === 'hata' || kadi.durum === 'bakiliyor') return;
    void yaz({ soyad: form.soyad, kullaniciAdi: kadiTemiz(form.kullaniciAdi) || undefined, eposta: form.eposta, dogumYili: form.dogumYili ? yil : null });
  };

  return (
    <div className="hs hx">
      <header className="hs-bas"><h1>Profilim</h1><p>Arkadaşların seni kullanıcı adınla bulur. E-posta isteğe bağlıdır ve kimseye gösterilmez.</p></header>

      <section className="vt-bolum">
        <h2 className="vt-baslik">Kimlik</h2>
        <form className="a-kart hx-form" onSubmit={kaydet} noValidate>
          <div className="hx-ust">
            <TonAvatar ad={temel?.ad || p.ad} avatar={p.avatar} boy={64} />
            <div className="hx-ton" role="radiogroup" aria-label="Avatar tonu">
              {AVATARLAR.map((a) => (
                <button key={a} type="button" role="radio" aria-checked={p.avatar === a} className="hx-ton-sec" onClick={() => void yaz({ avatar: a })} aria-label={`Ton ${a.slice(1)}`}>
                  <TonAvatar ad={temel?.ad || p.ad} avatar={a} boy={40} />{p.avatar === a && <Check className="hx-ton-tik" size={16} aria-hidden="true" />}
                </button>
              ))}
            </div>
          </div>
          <div className="hx-alanlar">
            <label className="hx-alan"><span>Ad</span><input className="vt-giris" value={temel?.ad || p.ad} readOnly aria-describedby="hx-ad-not" /><small id="hx-ad-not">Masadaki adını Ayarlar › Profil’den değiştir.</small></label>
            <label className="hx-alan"><span>Soyad</span><input className="vt-giris" value={form.soyad} maxLength={30} autoComplete="family-name" onChange={(e) => setForm({ ...form, soyad: e.target.value })} /></label>
            <label className="hx-alan is-genis"><span>Kullanıcı adı</span>
              <span className="hx-onek"><AtSign size={16} aria-hidden="true" /><input className="vt-giris" value={form.kullaniciAdi} maxLength={20} autoCapitalize="none" autoComplete="username" spellCheck={false}
                aria-invalid={kadi.durum === 'hata'} aria-describedby="hx-kadi-not" onChange={(e) => setForm({ ...form, kullaniciAdi: e.target.value })} /></span>
              <small id="hx-kadi-not" className={kadi.durum === 'hata' ? 'hs-hata' : kadi.durum === 'uygun' ? 'hs-tamam' : ''} aria-live="polite">
                {kadi.durum === 'bakiliyor' ? 'Bakılıyor…' : kadi.mesaj || '3–20 karakter: küçük harf, rakam ve _'}</small>
            </label>
            <label className="hx-alan"><span>E-posta <em>(isteğe bağlı)</em></span><input className="vt-giris" type="email" inputMode="email" value={form.eposta} maxLength={120} autoComplete="email" onChange={(e) => setForm({ ...form, eposta: e.target.value })} /></label>
            <label className="hx-alan"><span>Doğum yılı</span><input className="vt-giris" inputMode="numeric" pattern="[0-9]*" value={form.dogumYili} maxLength={4} placeholder={String(buYil - 20)}
              onChange={(e) => setForm({ ...form, dogumYili: e.target.value.replace(/\D/g, '').slice(0, 4) })} /></label>
          </div>
          {cocuk && (
            <div className="hx-cocuk" role="note">
              <ShieldCheck size={20} aria-hidden="true" />
              <span>{COCUK_YAS} yaşından küçüksen hesabını bir ebeveyn onaylamalı. Onaya kadar arkadaşlık istekleri ve sohbet kapalı kalır.</span>
              <a className="a-dugme is-ince" href={adr('/ebeveyn')} onClick={bagTikla}>Ebeveyn bağla</a>
            </div>
          )}
          <div className="hx-kaydet">
            {durum && <small className={durum.hata ? 'hs-hata' : 'hs-tamam'} role="status">{durum.m}</small>}
            <button type="submit" className="a-dugme is-ana" disabled={kadi.durum === 'hata' || kadi.durum === 'bakiliyor'}>Kaydet</button>
          </div>
        </form>
      </section>

      <section className="vt-bolum">
        <h2 className="vt-baslik">Gizlilik</h2>
        <div className="vt-panel">
          {GIZ.map((g) => <Anahtar key={g.k} ad={g.ad} alt={g.alt} acik={p.gizlilik[g.k]} degis={() => void yaz({ gizlilik: { ...p.gizlilik, [g.k]: !p.gizlilik[g.k] } })} />)}
        </div>
        <h3 className="hx-alt-baslik" id="hx-istek">Kimler arkadaşlık isteği gönderebilir?</h3>
        <div className="a-segment" role="tablist" aria-labelledby="hx-istek">
          {ISTEK_KIM.map((k) => <button key={k} type="button" role="tab" aria-selected={p.istekKim === k} onClick={() => void yaz({ istekKim: k })}>{ISTEK_AD[k]}</button>)}
        </div>
        <p className="hx-not">“Masadakiler”: yalnız seninle aynı masada oynamış kişiler. Engellediklerin hiçbir zaman istek gönderemez.</p>
      </section>
    </div>
  );
}
