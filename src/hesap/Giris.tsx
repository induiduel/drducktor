/** Giriş (tuval: Giris.dc.html): e-postaya gelen kodla kayıt/giriş, ad + renk seçimi ya da hesap anahtarıyla taşıma. Şifre yok. */
import React, { useState } from 'react';
import { Mail, TriangleAlert } from 'lucide-react';
import { safeJsonFetch } from '../services/api';
import { oturumUygula, type Profil } from '../services/auth';
import { masa } from '../services/masa/istemci';
import { profilGuncelle, useProfil } from './depo';
import { git } from '../vitrin/yol';
import { girisTamam } from './girisDurum';
import '../styles/arayuz/bildirim.css';

/** Profil rengi hesaba hex olarak yazılır (veri, tema rengi değil) */
const RENKLER: [string, string][] = [['Mavi', '#1A5FB4'], ['Kırmızı', '#BE3036'], ['Yeşil', '#1D6E3E'], ['Mor', '#7A3BA0'], ['Turuncu', '#8C500C'], ['Camgöbeği', '#00706A']];
const bitir = () => { girisTamam(); git('/'); };

export default function Giris() {
  const profil = useProfil();
  const [sekme, setSekme] = useState<'eposta' | 'yeni' | 'tasi'>(profil?.eposta ? 'yeni' : 'eposta');
  const [eposta, setEposta] = useState(profil?.eposta || '');
  const [kod, setKod] = useState('');
  const [kodGitti, setKodGitti] = useState(false);
  const [ad, setAd] = useState(profil?.ad || '');
  const [renk, setRenk] = useState(() => RENKLER.find(([, r]) => r.toLowerCase() === profil?.renk?.toLowerCase())?.[1] || RENKLER[0][1]);
  const [anahtar, setAnahtar] = useState('');
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);

  const gonder = async (e: React.SyntheticEvent) => {
    e.preventDefault(); setHata(''); setBekle(true);
    if (sekme === 'eposta') {
      const json = { method: 'POST', headers: { 'Content-Type': 'application/json' } } as const;
      if (!kodGitti) {
        const r = await safeJsonFetch<{ ok: boolean }>('/api/hesap/eposta/kod', { ...json, body: JSON.stringify({ eposta: eposta.trim() }) });
        setBekle(false);
        if (!r.ok) { setHata(r.error || 'Kod gönderilemedi.'); return; }
        setKodGitti(true); return;
      }
      const r = await safeJsonFetch<{ jeton: string; profil: Profil; yeni: boolean }>('/api/hesap/eposta/dogrula', { ...json, body: JSON.stringify({ eposta: eposta.trim(), kod: kod.trim(), ad: ad.trim() }) });
      setBekle(false);
      if (!r.ok || !r.data) { setHata(r.error || 'Kod doğrulanamadı.'); return; }
      oturumUygula(r.data); masa.kapat(); masa.baglan();
      if (r.data.yeni && (!r.data.profil.ad || r.data.profil.ad === 'Oyuncu')) { setSekme('yeni'); setAd(''); return; }
      bitir();
    } else if (sekme === 'yeni') {
      const a = ad.trim();
      if (a.length < 2) { setHata('Adın en az 2 harf olsun.'); setBekle(false); return; }
      const h = await profilGuncelle({ ad: a, renk });
      setBekle(false);
      if (h) { setHata(h); return; }
      bitir();
    } else {
      const r = await safeJsonFetch<{ jeton: string; profil: Profil }>('/api/hesap/geri-yukle', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ anahtar: anahtar.trim() }) });
      setBekle(false);
      if (!r.ok || !r.data) { setHata(r.error || 'Anahtar tanınmadı.'); return; }
      oturumUygula(r.data); masa.kapat(); masa.baglan();
      bitir();
    }
  };
  const bas = (ad.trim() || '?').slice(0, 1).toLocaleUpperCase('tr-TR');

  return (
    <main className="gr">
      <section className="gr-kahraman">
        <div className="gr-taslar" aria-hidden="true"><span>7</span><span>8</span><span>9</span></div>
        <h1>Masaya hoş geldin</h1>
        <p>40 oyun, arkadaşlarınla ya da botlarla. Şifre yok; adını yaz, otur.</p>
      </section>
      <form className="gr-icerik" onSubmit={gonder}>
        <div className="a-segment" role="tablist" aria-label="Giriş yolu">
          <button type="button" role="tab" aria-selected={sekme === 'eposta'} className={sekme === 'eposta' ? 'is-on' : ''} onClick={() => { setSekme('eposta'); setHata(''); }}>E-posta</button>
          <button type="button" role="tab" aria-selected={sekme === 'yeni'} className={sekme === 'yeni' ? 'is-on' : ''} onClick={() => { setSekme('yeni'); setHata(''); }}>Yeni oyuncu</button>
          <button type="button" role="tab" aria-selected={sekme === 'tasi'} className={sekme === 'tasi' ? 'is-on' : ''} onClick={() => { setSekme('tasi'); setHata(''); }}>Hesabımı taşı</button>
        </div>
        {sekme === 'eposta' ? (
          kodGitti ? (
            <>
              <p className="gr-not"><b>{eposta.trim()}</b> adresine 6 haneli bir kod gönderdik. Gelmediyse gereksiz klasörüne bak.</p>
              <input className="gr-giris is-mono" value={kod} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" aria-label="Giriş kodu" autoFocus onChange={(e) => setKod(e.target.value.replace(/\D/g, '').slice(0, 6))} />
              <button type="button" className="gr-misafir" onClick={() => { setKodGitti(false); setKod(''); setHata(''); }}>Başka adres kullan ya da yeni kod iste</button>
            </>
          ) : (
            <>
              <p className="gr-not">E-postanı yaz, sana bir giriş kodu gönderelim. Hesabın yoksa açılır; varsa her cihazda aynı hesapla oynarsın.</p>
              <label className="gr-alan"><span className="gr-etiket">E-posta</span>
                <input className="gr-giris" type="email" value={eposta} placeholder="ornek@mail.com" autoComplete="email" inputMode="email" onChange={(e) => setEposta(e.target.value)} /></label>
            </>
          )
        ) : sekme === 'yeni' ? (
          <>
            <label className="gr-alan"><span className="gr-etiket">Masadaki adın</span>
              <input className="gr-giris" value={ad} maxLength={16} placeholder="Örn. Arzu" autoComplete="nickname" onChange={(e) => setAd(e.target.value.slice(0, 16))} /></label>
            <div className="gr-alan"><span className="gr-etiket" id="gr-renk">Rengin</span>
              <div className="gr-renkler" role="radiogroup" aria-labelledby="gr-renk">
                {RENKLER.map(([n, r]) => <button key={r} type="button" role="radio" aria-checked={renk === r} aria-label={n} className="gr-renk" style={{ background: r }} onClick={() => setRenk(r)} />)}
              </div></div>
            <div className="gr-onizleme"><span style={{ background: renk }}>{bas}</span><span><b>{ad.trim() || 'Adın burada görünür'}</b><small>Arkadaş kodun girişten sonra verilir</small></span></div>
          </>
        ) : (
          <>
            <p className="gr-not">Eski cihazında Ayarlar → Hesabı taşı bölümündeki <b>hesap anahtarını</b> buraya yaz. Maçların, arkadaşların ve ayarların gelir.</p>
            <input className="gr-giris is-mono" value={anahtar} onChange={(e) => setAnahtar(e.target.value)} placeholder="XXXX-XXXX-XXXX" aria-label="Hesap anahtarı" autoComplete="off" spellCheck={false} />
            <span className="gr-uyari"><TriangleAlert size={18} aria-hidden="true" />Anahtarı kimseyle paylaşma; hesabına erişim verir.</span>
          </>
        )}
        {hata && <span className="gr-hata" role="alert">{hata}</span>}
        <div className="gr-bosluk" />
        <button type="submit" className="a-dugme is-ana" disabled={bekle || (sekme === 'tasi' && !anahtar.trim()) || (sekme === 'eposta' && (kodGitti ? kod.length !== 6 : !eposta.includes('@')))}>
          {sekme === 'eposta' ? (kodGitti ? 'Giriş yap' : <><Mail size={18} aria-hidden="true" /> Kod gönder</>) : sekme === 'yeni' ? 'Masaya otur' : 'Hesabı getir'}</button>
        <button type="button" className="gr-misafir" onClick={bitir}>Misafir olarak göz at</button>
      </form>
    </main>
  );
}
