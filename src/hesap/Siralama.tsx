/**
 * Sıralama: genel ya da oyun bazında, bu hafta / tüm zamanlar, arkadaşlar süzgeci; oyun puanı ve süre puanı sütunları,
 * kendi satırın altta sabit. Formül: services/hesap/profilKurallari.ts. Tuval: Page 3 · Yılbaşı › YSiralama, TYSiralama.
 */
import { useEffect, useState } from 'react';
import { Info, Trophy } from 'lucide-react';
import { GALIBIYET_PUANI, KATILIM_PUANI, SURE_HAFTA_TAVAN, SURE_PUAN_DK, type Donem } from '../services/hesap/profilKurallari';
import { OYUN_ADI, type OyunTur } from '../services/masa/tipler';
import { siralamaAl, type SiraSatiri, type Siralama as SiralamaVeri } from './profilDepo';
import { TonAvatar } from './ProfilOrtak';
import '../styles/arayuz/hesapEk.css';

const sureYaz = (dk: number) => (dk >= 60 ? `${Math.floor(dk / 60)} sa ${dk % 60} dk` : `${dk} dk`);

function Satir({ s, sabit }: { s: SiraSatiri; sabit?: boolean }) {
  return (
    <tr className={`${s.ben ? 'is-ben' : ''}${sabit ? ' is-sabit' : ''}`}>
      <td className="hx-sira">{s.sira <= 3 ? <span className={`hx-madalya is-${s.sira}`}>{s.sira}</span> : s.sira}</td>
      <td><span className="hx-kisi-hucre"><TonAvatar ad={s.kisi.ad} avatar={s.kisi.avatar} boy={36} /><span className="hx-kisi"><b>{s.ben ? 'Sen' : s.kisi.ad}</b>{s.kisi.kullaniciAdi && <small>@{s.kisi.kullaniciAdi}</small>}</span></span></td>
      <td className="hx-sayi">{s.oyunPuani}</td>
      <td className="hx-sayi"><span>{s.surePuani}</span><small>{sureYaz(s.sureDk)}</small></td>
      <td className="hx-sayi hx-toplam">{s.toplam}</td>
    </tr>
  );
}

export default function Siralama() {
  const [donem, setDonem] = useState<Donem>('hafta');
  const [oyun, setOyun] = useState('genel');
  const [arkadas, setArkadas] = useState(false);
  const [v, setV] = useState<SiralamaVeri | null>(null);
  const [hata, setHata] = useState('');
  const [formul, setFormul] = useState(false);

  useEffect(() => {
    setV(null); setHata('');
    void siralamaAl(donem, oyun, arkadas).then((r) => (r.ok && r.data ? setV(r.data) : setHata(r.error || 'Sıralama yüklenemedi.')));
  }, [donem, oyun, arkadas]);

  const benListede = v?.ben && v.satirlar.some((s) => s.ben);
  return (
    <div className="hs hx">
      <header className="hs-bas"><h1>Sıralama</h1><p>Kazandıkça ve oynadıkça puan toplarsın. Her pazartesi haftalık sıralama sıfırlanır.</p></header>

      <div className="hx-suzgec">
        <div className="a-segment" role="tablist" aria-label="Dönem">
          <button type="button" role="tab" aria-selected={donem === 'hafta'} onClick={() => setDonem('hafta')}>Bu hafta</button>
          <button type="button" role="tab" aria-selected={donem === 'tum'} onClick={() => setDonem('tum')}>Tüm zamanlar</button>
        </div>
        <div className="hx-cipler" role="group" aria-label="Oyun">
          <button type="button" className="a-cip" aria-pressed={oyun === 'genel'} data-on={oyun === 'genel'} onClick={() => setOyun('genel')}>Genel</button>
          {v?.oyunlar.slice(0, 12).map((o) => <button key={o.tur} type="button" className="a-cip" aria-pressed={oyun === o.tur} data-on={oyun === o.tur} onClick={() => setOyun(o.tur)}>{OYUN_ADI[o.tur as OyunTur] || o.tur}</button>)}
          {oyun !== 'genel' && !v?.oyunlar.some((o) => o.tur === oyun) && <button type="button" className="a-cip" aria-pressed data-on onClick={() => setOyun('genel')}>{OYUN_ADI[oyun as OyunTur] || oyun}</button>}
        </div>
        <label className="vt-ayar hx-arkadas"><span><b>Yalnız arkadaşlarım</b></span><input type="checkbox" role="switch" checked={arkadas} onChange={() => setArkadas(!arkadas)} /></label>
      </div>

      <section className="vt-bolum">
        <button type="button" className="hx-formul-ac" aria-expanded={formul} onClick={() => setFormul(!formul)}><Info size={18} aria-hidden="true" /> Puan nasıl hesaplanır?</button>
        {formul && (
          <div className="a-kart hx-formul">
            <p><b>Toplam = oyun puanı + süre puanı</b></p>
            <ul>
              <li><b>Oyun puanı:</b> kazandığın her el {GALIBIYET_PUANI}, sonuna kadar oynadığın her el {KATILIM_PUANI} puan. Oyunların kendi skorları sayılmaz; her oyun eşit tartılır.</li>
              <li><b>Süre puanı:</b> masada geçen her {SURE_PUAN_DK} dakika 1 puan; haftada en çok {SURE_HAFTA_TAVAN} puan, tek maçta en çok 3 saat sayılır.</li>
              <li>Botlarla oynanan eller de sayılır; botlar sıralamaya girmez. Eşit toplamda oyun puanı çok olan öne geçer.</li>
            </ul>
          </div>
        )}
      </section>

      <section className="vt-bolum">
        <div className="a-kart hx-tablo-kap">
          {hata ? <p className="hs-hata" role="alert">{hata}</p> : !v ? <p className="hx-not" role="status">Yükleniyor…</p> : !v.satirlar.length ? (
            <div className="hx-bos"><Trophy size={32} aria-hidden="true" /><p>{arkadas ? 'Arkadaşların bu dönemde henüz oynamamış.' : 'Bu dönemde henüz puan yok. İlk eli sen oyna!'}</p></div>
          ) : (
            <table className="hx-tablo">
              <caption className="hx-gizli">{v.oyuncuSayisi} oyuncu, {donem === 'hafta' ? 'bu hafta' : 'tüm zamanlar'}</caption>
              <thead><tr><th scope="col">#</th><th scope="col">Oyuncu</th><th scope="col" className="hx-sayi">Oyun</th><th scope="col" className="hx-sayi">Süre</th><th scope="col" className="hx-sayi">Toplam</th></tr></thead>
              <tbody>{v.satirlar.map((s, i) => <Satir key={`${s.kisi.kimlik}-${i}`} s={s} />)}</tbody>
              {v.ben && !benListede && <tfoot><Satir s={v.ben} sabit /></tfoot>}
            </table>
          )}
          {v && !v.ben && v.satirlar.length > 0 && <p className="hx-not hx-ben-yok">Bu dönemde henüz puanın yok; bir el bitir, listeye gir.</p>}
        </div>
      </section>
    </div>
  );
}
