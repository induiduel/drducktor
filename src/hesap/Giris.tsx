/** Giriş (tuval: Giris.dc.html): ilk açılışta ad + renk seçimi ya da hesap anahtarıyla taşıma. Şifre yok. */
import React, { useState } from 'react';
import { TriangleAlert } from 'lucide-react';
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
  const [sekme, setSekme] = useState<'yeni' | 'tasi'>('yeni');
  const [ad, setAd] = useState(profil?.ad || '');
  const [renk, setRenk] = useState(() => RENKLER.find(([, r]) => r.toLowerCase() === profil?.renk?.toLowerCase())?.[1] || RENKLER[0][1]);
  const [anahtar, setAnahtar] = useState('');
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);

  const gonder = async (e: React.SyntheticEvent) => {
    e.preventDefault(); setHata(''); setBekle(true);
    if (sekme === 'yeni') {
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
          <button type="button" role="tab" aria-selected={sekme === 'yeni'} className={sekme === 'yeni' ? 'is-on' : ''} onClick={() => { setSekme('yeni'); setHata(''); }}>Yeni oyuncu</button>
          <button type="button" role="tab" aria-selected={sekme === 'tasi'} className={sekme === 'tasi' ? 'is-on' : ''} onClick={() => { setSekme('tasi'); setHata(''); }}>Hesabımı taşı</button>
        </div>
        {sekme === 'yeni' ? (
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
        <button type="submit" className="a-dugme is-ana" disabled={bekle || (sekme === 'tasi' && !anahtar.trim())}>{sekme === 'yeni' ? 'Masaya otur' : 'Hesabı getir'}</button>
        <button type="button" className="gr-misafir" onClick={bitir}>Misafir olarak göz at</button>
      </form>
    </main>
  );
}
