/** İsim Şehir ayarları: kategoriler (en az 3) ve tur sayısı */
import type { OdaAyar } from '../../../services/masa/tipler';
import { ISIM_KATEGORI, VARSAYILAN_KAT } from '../../../services/masa/motor/isimsehir';

export default function IsimAyar({ ayar, degistir, kilitli }: { ayar: Partial<OdaAyar>; degistir: (a: Partial<OdaAyar>) => void; kilitli?: boolean }) {
  const kat = ayar.isimKategori?.length ? ayar.isimKategori : VARSAYILAN_KAT, tur = ayar.isimTur || 5;
  const cevir = (k: string) => { const y = kat.includes(k) ? kat.filter((x) => x !== k) : [...kat, k]; if (y.length >= 3) degistir({ isimKategori: y }); };
  return (
    <>
      <div className="mk-alan">
        <span className="mk-alan-ad">Kategoriler</span>
        <div className="tb-paketler" role="group" aria-label="Kategoriler">
          {Object.entries(ISIM_KATEGORI).map(([k, ad]) => <button key={k} type="button" aria-pressed={kat.includes(k)} disabled={kilitli} className={`tb-paket${kat.includes(k) ? ' is-on' : ''}`} onClick={() => cevir(k)}><b>{ad}</b>{(k === 'sehir' || k === 'ulke') && <small>listeyle denetlenir</small>}</button>)}
        </div>
        <small className="mk-alan-not">En az 3 kategori. Şu an {kat.length} seçili.</small>
      </div>
      <div className="mk-alan">
        <span className="mk-alan-ad">Tur (harf) sayısı</span>
        <div className="mk-dilim" role="radiogroup" aria-label="Tur sayısı">
          {[3, 5, 7].map((n) => <button key={n} type="button" role="radio" aria-checked={tur === n} disabled={kilitli} className={tur === n ? 'is-on' : ''} onClick={() => degistir({ isimTur: n })}>{n}</button>)}
        </div>
      </div>
    </>
  );
}
