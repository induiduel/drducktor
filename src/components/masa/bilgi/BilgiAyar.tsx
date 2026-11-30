/** Bilgi Düellosu ayarları (kurulum ve lobi): soru sayısı, soru süresi, kategoriler (çoklu; boş = karışık) */
import type { OdaAyar } from '../../../services/masa/tipler';
import { KATEGORI_AD, SORU_OZET, type Kategori } from '../../../services/masa/motor/soruKategori';

export default function BilgiAyar({ ayar, degistir, kilitli }: { ayar: Partial<OdaAyar>; degistir: (a: Partial<OdaAyar>) => void; kilitli?: boolean }) {
  const soru = ayar.bilgiSoru || 10, sure = ayar.bilgiSure || 15, kat = (ayar.bilgiKategori || []) as Kategori[];
  const cevir = (k: Kategori) => degistir({ bilgiKategori: kat.includes(k) ? kat.filter((x) => x !== k) : [...kat, k] });
  return (
    <>
      <div className="mk-alan">
        <span className="mk-alan-ad">Soru sayısı</span>
        <div className="mk-dilim" role="radiogroup" aria-label="Soru sayısı">
          {[10, 15, 20].map((n) => <button key={n} type="button" role="radio" aria-checked={soru === n} disabled={kilitli} className={soru === n ? 'is-on' : ''} onClick={() => degistir({ bilgiSoru: n })}>{n}</button>)}
        </div>
        <small className="mk-alan-not">Her 5. soru sayısaldır: en yakın tahmin kazanır.</small>
      </div>
      <div className="mk-alan">
        <span className="mk-alan-ad">Zorluk</span>
        <div className="mk-dilim" role="radiogroup" aria-label="Zorluk">
          {([['artan', 'Artan'], ['karisik', 'Karışık'], ['kolay', 'Kolay'], ['orta', 'Orta'], ['zor', 'Zor']] as const).map(([v, ad]) => <button key={v} type="button" role="radio" aria-checked={(ayar.bilgiZorluk || 'artan') === v} disabled={kilitli} className={(ayar.bilgiZorluk || 'artan') === v ? 'is-on' : ''} onClick={() => degistir({ bilgiZorluk: v })}>{ad}</button>)}
        </div>
        <small className="mk-alan-not">{(ayar.bilgiZorluk || 'artan') === 'artan' ? 'Kolayla başlar, ortadan geçer, zorla biter.' : `Banka: ${SORU_OZET.zorluk.join(' kolay / ').replace(/ \/ (\d+)$/, ' / $1')} kolay–orta–zor çoktan seçmeli soru.`}</small>
      </div>
      <div className="mk-alan">
        <span className="mk-alan-ad">Soru süresi</span>
        <div className="mk-dilim" role="radiogroup" aria-label="Soru süresi">
          {[10, 15, 20].map((n) => <button key={n} type="button" role="radio" aria-checked={sure === n} disabled={kilitli} className={sure === n ? 'is-on' : ''} onClick={() => degistir({ bilgiSure: n })}>{n} sn</button>)}
        </div>
      </div>
      <div className="mk-alan">
        <span className="mk-alan-ad">Bot gücü</span>
        <div className="mk-dilim" role="radiogroup" aria-label="Bot gücü">
          {([['kolay', 'Kolay'], ['orta', 'Orta'], ['zor', 'Zor']] as const).map(([v, ad]) => <button key={v} type="button" role="radio" aria-checked={(ayar.botZorluk || 'orta') === v} disabled={kilitli} className={(ayar.botZorluk || 'orta') === v ? 'is-on' : ''} onClick={() => degistir({ botZorluk: v })}>{ad}</button>)}
        </div>
        <small className="mk-alan-not">Botlar zor sorularda daha sık yanılır; sayısal sorularda gücüne göre sapar.</small>
      </div>
      <div className="mk-alan">
        <span className="mk-alan-ad">Kategoriler</span>
        <div className="tb-paketler" role="group" aria-label="Kategoriler">
          {(Object.keys(KATEGORI_AD) as Kategori[]).map((k) => (
            <button key={k} type="button" aria-pressed={kat.includes(k)} disabled={kilitli} className={`tb-paket${kat.includes(k) ? ' is-on' : ''}`} onClick={() => cevir(k)}><b>{KATEGORI_AD[k]}</b></button>
          ))}
        </div>
        <small className="mk-alan-not">{kat.length ? `${kat.length} kategori seçili.` : 'Hiçbiri seçili değil: bütün kategorilerden karışık gelir.'}</small>
      </div>
    </>
  );
}
