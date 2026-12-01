/** Kelime Zinciri ayarları: konu modu, can ve başlangıç süresi */
import { KELIME_KONULARI, type OdaAyar } from '../../../services/masa/tipler';

export default function KelimeAyar({ ayar, degistir, kilitli }: { ayar: Partial<OdaAyar>; degistir: (a: Partial<OdaAyar>) => void; kilitli?: boolean }) {
  const can = ayar.kelimeCan || 2, sure = ayar.kelimeSure || 15;
  const konu = ayar.kelimeKonu || '';
  const secili = KELIME_KONULARI.find((k) => k.id === konu);
  return (
    <>
      <div className="mk-alan">
        <span className="mk-alan-ad">Konu</span>
        <div className="mk-dilim kz-konular" role="radiogroup" aria-label="Konu">
          <button type="button" role="radio" aria-checked={!konu} disabled={kilitli} className={!konu ? 'is-on' : ''} onClick={() => degistir({ kelimeKonu: '' })}>🔤 Serbest</button>
          {KELIME_KONULARI.map((k) => <button key={k.id} type="button" role="radio" aria-checked={konu === k.id} disabled={kilitli} className={konu === k.id ? 'is-on' : ''} onClick={() => degistir({ kelimeKonu: k.id })}>{k.ikon} {k.ad}</button>)}
        </div>
        <small className="mk-alan-not">{secili ? `Her kelime “${secili.ad}” konusundan olmalı. Listede olmayanı öbür oyuncular oylar; o harfle kelime kalmadıysa harf serbest kalır.` : 'Türkçede kullanılan her kelime geçer.'}</small>
      </div>
      <div className="mk-alan">
        <span className="mk-alan-ad">Can</span>
        <div className="mk-dilim" role="radiogroup" aria-label="Can">
          {[1, 2, 3].map((n) => <button key={n} type="button" role="radio" aria-checked={can === n} disabled={kilitli} className={can === n ? 'is-on' : ''} onClick={() => degistir({ kelimeCan: n })}>{n}</button>)}
        </div>
      </div>
      <div className="mk-alan">
        <span className="mk-alan-ad">Başlangıç süresi</span>
        <div className="mk-dilim" role="radiogroup" aria-label="Başlangıç süresi">
          {[20, 15, 10].map((n) => <button key={n} type="button" role="radio" aria-checked={sure === n} disabled={kilitli} className={sure === n ? 'is-on' : ''} onClick={() => degistir({ kelimeSure: n })}>{n} sn</button>)}
        </div>
        <small className="mk-alan-not">Her tam turda 1 saniye kısalır (en az 6 sn).</small>
      </div>
    </>
  );
}
