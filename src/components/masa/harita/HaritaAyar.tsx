/** Harita Hâkimi ayarları: oyun alanı, savaş turu sayısı ve bot gücü */
import type { OdaAyar } from '../../../services/masa/tipler';

export default function HaritaAyar({ ayar, degistir, kilitli }: { ayar: Partial<OdaAyar>; degistir: (a: Partial<OdaAyar>) => void; kilitli?: boolean }) {
  const tur = ayar.haritaTur || 3, guc = ayar.botZorluk || 'orta', alan = ayar.haritaAlan || 'otomatik';
  return (
    <>
      <div className="mk-alan">
        <span className="mk-alan-ad">Oyun alanı</span>
        <div className="mk-dilim" role="radiogroup" aria-label="Oyun alanı">
          {([['otomatik', 'Otomatik'], ['bolge2', '2 bölge'], ['yarim', '4 bölge'], ['tum', 'Tüm Türkiye']] as const).map(([v, ad]) => <button key={v} type="button" role="radio" aria-checked={alan === v} disabled={kilitli} className={alan === v ? 'is-on' : ''} onClick={() => degistir({ haritaAlan: v })}>{ad}</button>)}
        </div>
        <small className="mk-alan-not">{alan === 'otomatik' ? '2 kişide komşu 2 bölge (~20 il), 3–4 kişide 4 bölge (~40 il).' : alan === 'bolge2' ? 'Rastgele komşu 2 coğrafi bölge: kısa ve sıkı maç.' : alan === 'yarim' ? 'Komşu 4 bölge (~40 il): dengeli uzunluk.' : '81 il: uzun, stratejik maç (her yayılma turunda daha çok il).'}</small>
      </div>
      <div className="mk-alan">
        <span className="mk-alan-ad">Savaş turu</span>
        <div className="mk-dilim" role="radiogroup" aria-label="Savaş turu">
          {[2, 3, 4].map((n) => <button key={n} type="button" role="radio" aria-checked={tur === n} disabled={kilitli} className={tur === n ? 'is-on' : ''} onClick={() => degistir({ haritaTur: n })}>{n}</button>)}
        </div>
        <small className="mk-alan-not">Her oyuncu bu kadar saldırı yapar. 3 tur yaklaşık 15–20 dakika sürer.</small>
      </div>
      <div className="mk-alan">
        <span className="mk-alan-ad">Bot gücü</span>
        <div className="mk-dilim" role="radiogroup" aria-label="Bot gücü">
          {([['kolay', 'Kolay'], ['orta', 'Orta'], ['zor', 'Zor']] as const).map(([v, ad]) => <button key={v} type="button" role="radio" aria-checked={guc === v} disabled={kilitli} className={guc === v ? 'is-on' : ''} onClick={() => degistir({ botZorluk: v })}>{ad}</button>)}
        </div>
      </div>
    </>
  );
}
