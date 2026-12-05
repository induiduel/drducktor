/**
 * Giriş ve kayıt: e-posta → 6 haneli kod → şifre belirle (bir kez; sonra kod beklemeden e-posta + şifreyle girilir)
 * → (yeni ya da eksik hesapta) profil: ad, soyad, kullanıcı adı, yaş, renk. Şifre unutulursa kodla girilip yenisi konur. Bilgiler sunucuya yazılır (/api/hesap: ad·renk, /api/profil: soyad·kullanıcı adı·doğum yılı).
 * Eski yol: hesap anahtarıyla taşıma (küçük bağlantı).
 */
import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, Mail, TriangleAlert } from 'lucide-react';
import { safeJsonFetch } from '../services/api';
import { oturumUygula, profilOku, type Profil } from '../services/auth';
import { masa } from '../services/masa/istemci';
import { kadiTemiz, KADI_EN_AZ } from '../services/hesap/profilKurallari';
import { profilGuncelle, useProfil } from './depo';
import { kadiSor, profilAl, profilYaz } from './profilDepo';
import { git } from '../vitrin/yol';
import { girisTamam } from './girisDurum';
import '../styles/arayuz/bildirim.css';

/** Profil rengi hesaba hex olarak yazılır (veri, tema rengi değil) */
const RENKLER: [string, string][] = [['Mavi', '#1A5FB4'], ['Kırmızı', '#BE3036'], ['Yeşil', '#1D6E3E'], ['Mor', '#7A3BA0'], ['Turuncu', '#8C500C'], ['Camgöbeği', '#00706A']];
const bitir = () => { girisTamam(); git('/'); };
const JSON_POST = { method: 'POST', headers: { 'Content-Type': 'application/json' } } as const;
const BU_YIL = new Date().getFullYear();
const ADIM_NO: Record<string, number> = { eposta: 1, sifre: 0, kod: 2, sifreBelir: 3, profil: 4, anahtar: 0 };

type Adim = 'eposta' | 'sifre' | 'kod' | 'sifreBelir' | 'profil' | 'anahtar';
const SIFRE_EN_AZ = 8;

export default function Giris() {
  const profil = useProfil();
  const [adim, setAdim] = useState<Adim>('eposta');
  const [eposta, setEposta] = useState(profil?.eposta || '');
  const [kod, setKod] = useState('');
  const [anahtar, setAnahtar] = useState('');
  const [sifre, setSifre] = useState('');
  const [sifre2, setSifre2] = useState('');
  const [sifirla, setSifirla] = useState(false);
  const [sifreIzni, setSifreIzni] = useState('');
  const [ad, setAd] = useState('');
  const [soyad, setSoyad] = useState('');
  const [kadi, setKadi] = useState('');
  const [kadiDurum, setKadiDurum] = useState<{ uygun: boolean; mesaj?: string } | null>(null);
  const [yas, setYas] = useState('');
  const [renk, setRenk] = useState(RENKLER[0][1]);
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);

  /* Kullanıcı adı müsait mi (yazmayı bırakınca sor) */
  useEffect(() => {
    if (adim !== 'profil') return;
    const k = kadiTemiz(kadi);
    if (k.length < KADI_EN_AZ) { setKadiDurum(null); return; }
    const t = setTimeout(async () => {
      const r = await kadiSor(k);
      if (r.ok && r.data) setKadiDurum({ uygun: r.data.uygun, mesaj: r.data.error });
    }, 350);
    return () => clearTimeout(t);
  }, [kadi, adim]);

  const git_ = (a: Adim) => { setAdim(a); setHata(''); };

  const kodIste = async () => {
    const r = await safeJsonFetch<{ ok: boolean }>('/api/hesap/eposta/kod', { ...JSON_POST, body: JSON.stringify({ eposta: eposta.trim() }) });
    if (!r.ok) { setHata(r.error || 'Kod gönderilemedi.'); return; }
    setKod(''); git_('kod');
  };

  const kodDogrula = async () => {
    const r = await safeJsonFetch<{ jeton: string; profil: Profil; yeni: boolean; sifreIzni?: string }>('/api/hesap/eposta/dogrula', { ...JSON_POST, body: JSON.stringify({ eposta: eposta.trim(), kod }) });
    if (!r.ok || !r.data) { setHata(r.error || 'Kod doğrulanamadı.'); return; }
    oturumUygula(r.data); masa.kapat(); masa.baglan();
    setSifreIzni(r.data.sifreIzni || '');
    if (!r.data.profil.sifreVar || sifirla) { setSifre(''); setSifre2(''); git_('sifreBelir'); return; }
    await devam();
  };

  const sifreyleGir = async () => {
    const r = await safeJsonFetch<{ jeton: string; profil: Profil }>('/api/hesap/eposta/giris', { ...JSON_POST, body: JSON.stringify({ eposta: eposta.trim(), sifre }) });
    if (!r.ok || !r.data) { setHata(r.error || 'E-posta ya da şifre yanlış.'); return; }
    oturumUygula(r.data); masa.kapat(); masa.baglan();
    await devam();
  };

  const sifreKaydet = async () => {
    if (sifre.length < SIFRE_EN_AZ) return setHata(`Şifre en az ${SIFRE_EN_AZ} karakter olsun.`);
    if (sifre !== sifre2) return setHata('Şifreler aynı değil.');
    const r = await safeJsonFetch<{ jeton?: string; profil: Profil }>('/api/hesap/sifre', { ...JSON_POST, body: JSON.stringify({ sifre, sifreIzni }) });
    if (!r.ok || !r.data) return setHata(r.error || 'Şifre kaydedilemedi.');
    oturumUygula(r.data); setSifirla(false);
    await devam();
  };

  /** Girişten sonra: profil eksikse profil adımı, değilse bitir */
  const devam = async () => {
    /* Eksik bilgi varsa profil adımına geç; mevcut değerlerle doldur */
    const p = await profilAl();
    const ek = p.ok ? p.data?.profil : undefined;
    const eksik = !ek || !ek.kullaniciAdi || !ek.soyad || !ek.dogumYili || !ek.ad || ek.ad === 'Oyuncu';
    if (!eksik) { bitir(); return; }
    setAd(ek?.ad && ek.ad !== 'Oyuncu' ? ek.ad : '');
    setSoyad(ek?.soyad || '');
    setKadi(ek?.kullaniciAdi || '');
    setYas(ek?.dogumYili ? String(BU_YIL - ek.dogumYili) : '');
    const r0 = RENKLER.find(([, x]) => x.toLowerCase() === profilOku()?.renk?.toLowerCase());
    if (r0) setRenk(r0[1]);
    git_('profil');
  };

  const profilKaydet = async () => {
    const a = ad.trim(), s = soyad.trim(), k = kadiTemiz(kadi), y = Number(yas);
    if (a.length < 2) return setHata('Adın en az 2 harf olsun.');
    if (s.length < 2) return setHata('Soyadın en az 2 harf olsun.');
    if (k.length < KADI_EN_AZ) return setHata(`Kullanıcı adı en az ${KADI_EN_AZ} karakter olsun.`);
    if (kadiDurum && !kadiDurum.uygun) return setHata(kadiDurum.mesaj || 'Bu kullanıcı adı alınmış.');
    if (!Number.isInteger(y) || y < 3 || y > 100) return setHata('Yaşını 3 ile 100 arasında bir sayı olarak yaz.');
    const h = await profilGuncelle({ ad: a, renk });
    if (h) return setHata(h);
    const r = await profilYaz({ soyad: s, kullaniciAdi: k, dogumYili: BU_YIL - y });
    if (!r.ok) return setHata(r.error || 'Bilgiler kaydedilemedi.');
    bitir();
  };

  const anahtarlaGir = async () => {
    const r = await safeJsonFetch<{ jeton: string; profil: Profil }>('/api/hesap/geri-yukle', { ...JSON_POST, body: JSON.stringify({ anahtar: anahtar.trim() }) });
    if (!r.ok || !r.data) { setHata(r.error || 'Anahtar tanınmadı.'); return; }
    oturumUygula(r.data); masa.kapat(); masa.baglan();
    bitir();
  };

  const gonder = async (e: React.SyntheticEvent) => {
    e.preventDefault(); setHata(''); setBekle(true);
    try {
      if (adim === 'eposta') await kodIste();
      else if (adim === 'sifre') await sifreyleGir();
      else if (adim === 'kod') await kodDogrula();
      else if (adim === 'sifreBelir') await sifreKaydet();
      else if (adim === 'profil') await profilKaydet();
      else await anahtarlaGir();
    } finally { setBekle(false); }
  };

  const kapali = bekle
    || (adim === 'eposta' && !/^\S+@\S+\.\S+$/.test(eposta.trim()))
    || (adim === 'sifre' && !sifre)
    || (adim === 'sifreBelir' && (!sifre || !sifre2))
    || (adim === 'kod' && kod.length !== 6)
    || (adim === 'anahtar' && !anahtar.trim());
  const dugme = { eposta: 'Kod gönder', sifre: 'Giriş yap', kod: 'Devam et', sifreBelir: 'Şifreyi kaydet', profil: 'Kaydı tamamla', anahtar: 'Hesabı getir' }[adim];
  const baslik = { eposta: 'Giriş yap ya da kaydol', sifre: 'Şifrenle gir', kod: 'Kodu gir', sifreBelir: sifirla ? 'Yeni şifre belirle' : 'Şifre belirle', profil: 'Profilini tamamla', anahtar: 'Hesap anahtarıyla gir' }[adim];
  const bas = (ad.trim() || '?').slice(0, 1).toLocaleUpperCase('tr-TR');

  return (
    <main className="gr">
      <div className="gr-kart">
        <header className="gr-kahraman">
          <div className="gr-taslar" aria-hidden="true"><span>7</span><span>8</span><span>9</span></div>
          <h1>Masaya hoş geldin</h1>
          <p>40 oyun, arkadaşlarınla ya da botlarla.</p>
        </header>
        <form className="gr-icerik" onSubmit={gonder} noValidate>
          <div className="gr-baslik">
            {(adim === 'kod' || adim === 'sifre' || adim === 'anahtar') && (
              <button type="button" className="gr-geri" aria-label="Geri" onClick={() => git_('eposta')}><ArrowLeft size={20} /></button>
            )}
            <h2>{baslik}</h2>
            {ADIM_NO[adim] > 0 && <span className="gr-adim" aria-label={`Adım ${ADIM_NO[adim]} / 4`}>{ADIM_NO[adim]}/4</span>}
          </div>

          {adim === 'eposta' && (
            <>
              <p className="gr-not">E-postana bir giriş kodu gönderelim. Hesabın yoksa açılır; varsa her cihazda aynı hesapla oynarsın. Şifre belirlediysen kod beklemeden şifrenle gir.</p>
              <label className="gr-alan"><span className="gr-etiket">E-posta</span>
                <input className="gr-giris" type="email" value={eposta} placeholder="ornek@mail.com" autoComplete="email" inputMode="email" autoFocus onChange={(e) => setEposta(e.target.value)} /></label>
            </>
          )}

          {adim === 'kod' && (
            <>
              <p className="gr-not"><b>{eposta.trim()}</b> adresine 6 haneli bir kod gönderdik. Gelmediyse gereksiz klasörüne bak.</p>
              <input className="gr-giris is-mono is-kod" value={kod} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="••••••" aria-label="Giriş kodu" autoFocus onChange={(e) => setKod(e.target.value.replace(/\D/g, '').slice(0, 6))} />
              <button type="button" className="gr-misafir" disabled={bekle} onClick={() => { setHata(''); setBekle(true); void kodIste().finally(() => setBekle(false)); }}>Kodu yeniden gönder</button>
            </>
          )}

          {adim === 'sifre' && (
            <>
              <p className="gr-not"><b>{eposta.trim()}</b> hesabının şifresini yaz.</p>
              <input className="gr-giris" type="password" value={sifre} autoComplete="current-password" aria-label="Şifre" autoFocus onChange={(e) => setSifre(e.target.value)} />
              <input type="email" value={eposta} autoComplete="username" readOnly hidden />
              <button type="button" className="gr-misafir" disabled={bekle} onClick={() => { setHata(''); setSifirla(true); setBekle(true); void kodIste().finally(() => setBekle(false)); }}>Şifremi unuttum, kod gönder</button>
            </>
          )}

          {adim === 'sifreBelir' && (
            <>
              <p className="gr-not">Bir dahaki sefere kod beklemeden <b>{eposta.trim()}</b> ve bu şifreyle girersin. En az {SIFRE_EN_AZ} karakter.</p>
              <input type="email" value={eposta} autoComplete="username" readOnly hidden />
              <label className="gr-alan"><span className="gr-etiket">Şifre</span>
                <input className="gr-giris" type="password" value={sifre} autoComplete="new-password" autoFocus onChange={(e) => setSifre(e.target.value)} /></label>
              <label className="gr-alan"><span className="gr-etiket">Şifre (tekrar)</span>
                <input className="gr-giris" type="password" value={sifre2} autoComplete="new-password" onChange={(e) => setSifre2(e.target.value)} /></label>
              {!sifirla && <button type="button" className="gr-misafir is-soluk" disabled={bekle} onClick={() => { setHata(''); setBekle(true); void devam().finally(() => setBekle(false)); }}>Şimdilik geç</button>}
            </>
          )}

          {adim === 'profil' && (
            <>
              <div className="gr-ikili">
                <label className="gr-alan"><span className="gr-etiket">Ad</span>
                  <input className="gr-giris" value={ad} maxLength={20} autoComplete="given-name" autoFocus onChange={(e) => setAd(e.target.value)} /></label>
                <label className="gr-alan"><span className="gr-etiket">Soyad</span>
                  <input className="gr-giris" value={soyad} maxLength={30} autoComplete="family-name" onChange={(e) => setSoyad(e.target.value)} /></label>
              </div>
              <div className="gr-ikili is-genis">
                <label className="gr-alan"><span className="gr-etiket">Kullanıcı adı</span>
                  <span className="gr-kadi">
                    <span aria-hidden="true">@</span>
                    <input className="gr-giris" value={kadi} maxLength={20} autoComplete="username" spellCheck={false} placeholder="arzu_23" onChange={(e) => setKadi(kadiTemiz(e.target.value))} />
                    {kadiDurum?.uygun && <Check size={18} className="gr-kadi-tamam" aria-label="Uygun" />}
                  </span>
                  {kadiDurum && !kadiDurum.uygun && <small className="gr-hata">{kadiDurum.mesaj || 'Bu kullanıcı adı alınmış.'}</small>}
                </label>
                <label className="gr-alan"><span className="gr-etiket">Yaş</span>
                  <input className="gr-giris" value={yas} inputMode="numeric" maxLength={3} placeholder="18" onChange={(e) => setYas(e.target.value.replace(/\D/g, '').slice(0, 3))} /></label>
              </div>
              <div className="gr-alan"><span className="gr-etiket" id="gr-renk">Rengin</span>
                <div className="gr-renkler" role="radiogroup" aria-labelledby="gr-renk">
                  {RENKLER.map(([n, r]) => <button key={r} type="button" role="radio" aria-checked={renk === r} aria-label={n} className="gr-renk" style={{ background: r }} onClick={() => setRenk(r)} />)}
                  <span className="gr-onizleme-mini" style={{ background: renk }} aria-hidden="true">{bas}</span>
                </div></div>
              <small className="gr-dipnot">Masada adın ve kullanıcı adın görünür; soyadın ve yaşın gizli kalır.</small>
            </>
          )}

          {adim === 'anahtar' && (
            <>
              <p className="gr-not">Eski cihazında Ayarlar → Hesabı taşı bölümündeki <b>hesap anahtarını</b> yaz.</p>
              <input className="gr-giris is-mono" value={anahtar} onChange={(e) => setAnahtar(e.target.value)} placeholder="XXXX-XXXX-XXXX" aria-label="Hesap anahtarı" autoComplete="off" spellCheck={false} autoFocus />
              <span className="gr-uyari"><TriangleAlert size={18} aria-hidden="true" />Anahtarı kimseyle paylaşma; hesabına erişim verir.</span>
            </>
          )}

          {hata && <span className="gr-hata" role="alert">{hata}</span>}

          <button type="submit" className="a-dugme is-ana" disabled={kapali}>
            {adim === 'eposta' && <Mail size={18} aria-hidden="true" />}{bekle ? 'Bekle…' : dugme}
          </button>

          {adim === 'eposta' && (
            <div className="gr-altlar">
              <button type="button" className="gr-misafir" disabled={!/^\S+@\S+\.\S+$/.test(eposta.trim())} onClick={() => { setSifre(''); setSifirla(false); git_('sifre'); }}>Şifremle gir</button>
              <button type="button" className="gr-misafir" onClick={() => git_('anahtar')}>Hesap anahtarım var</button>
              <button type="button" className="gr-misafir is-soluk" onClick={bitir}>Misafir olarak göz at</button>
            </div>
          )}
        </form>
      </div>
    </main>
  );
}
