/**
 * Zekâ Soruları kurulum/lobi ayarı: kip (açıklamalı liste), soru türleri (Tüm türler + beceri alanları, açılınca tek tek türler), zorluk.
 * Soru türü seçimi `minikMod`'a 'karisik' ya da virgülle ayrılmış türler olarak yazılır (motor: modTurler).
 */
import type { OdaAyar } from '../../services/masa/tipler';
import { BECERI_AD, BECERI_TURLER, KIP_AYAR, MINIK_TURLER, TUR_BILGI, modTurler, type Beceri, type MinikKip, type MinikTur } from '../../minik/tipler';
import '../../styles/minik.css';

const KIPLER: MinikKip[] = ['duello', 'hizli', 'hayatta', 'deneme1', 'deneme2', 'deneme3', 'gunun'];
const ALANLAR = Object.keys(BECERI_AD) as Beceri[];

export default function MinikAyar({ ayar, degistir, kilitli }: { ayar: Partial<OdaAyar>; degistir: (a: Partial<OdaAyar>) => void; kilitli?: boolean }) {
  const kip = (KIPLER as string[]).includes(String(ayar.minikKip)) ? (ayar.minikKip as MinikKip) : 'duello';
  const sabit = kip.startsWith('deneme') || kip === 'gunun';
  const secili = new Set(modTurler(ayar.minikMod));
  const hepsi = secili.size === MINIK_TURLER.length;
  const yaz = (l: Set<MinikTur>) => degistir({ minikMod: !l.size || l.size === MINIK_TURLER.length ? 'karisik' : MINIK_TURLER.filter((t) => l.has(t)).join(',') });
  const alanDurum = (b: Beceri) => { const n = BECERI_TURLER[b].filter((t) => secili.has(t)).length; return n === BECERI_TURLER[b].length ? 'tam' : n ? 'yarim' : 'yok'; };
  const alanSec = (b: Beceri) => {
    if (hepsi) return yaz(new Set(BECERI_TURLER[b]));
    const l = new Set(secili);
    if (alanDurum(b) === 'tam') BECERI_TURLER[b].forEach((t) => l.delete(t)); else BECERI_TURLER[b].forEach((t) => l.add(t));
    yaz(l);
  };
  const turSec = (t: MinikTur) => {
    if (hepsi) return yaz(new Set([t]));
    const l = new Set(secili);
    if (l.has(t)) l.delete(t); else l.add(t);
    yaz(l);
  };

  return (
    <>
      <div className="mk-alan">
        <span className="mk-alan-ad">Kip</span>
        <div className="za-kipler" role="radiogroup" aria-label="Kip">
          {KIPLER.map((k) => (
            <button key={k} type="button" role="radio" aria-checked={kip === k} disabled={kilitli} className={`za-kip${kip === k ? ' is-on' : ''}`} onClick={() => degistir({ minikKip: k })}>
              <b>{KIP_AYAR[k].ad}</b><small>{KIP_AYAR[k].not}</small>
            </button>
          ))}
        </div>
      </div>
      {sabit ? <p className="mk-alan-not">Bu kipte sorular bütün türlerden ve sabit zorluk dağılımıyla gelir.</p> : <>
        <div className="mk-alan">
          <span className="mk-alan-ad">Soru türleri <small className="za-sayac">{hepsi ? 'tümü' : `${secili.size}/${MINIK_TURLER.length}`}</small></span>
          <div className="za-cipler">
            <button type="button" aria-pressed={hepsi} disabled={kilitli} className={`za-cip${hepsi ? ' is-on' : ''}`} onClick={() => yaz(new Set())}>Tüm türler</button>
            {ALANLAR.map((b) => {
              const d = hepsi ? 'yok' : alanDurum(b);
              return <button key={b} type="button" aria-pressed={d === 'tam'} disabled={kilitli} className={`za-cip${d === 'tam' ? ' is-on' : d === 'yarim' ? ' is-yarim' : ''}`} onClick={() => alanSec(b)}>{BECERI_AD[b]}</button>;
            })}
          </div>
          <details className="za-turler">
            <summary>Türleri tek tek seç</summary>
            {ALANLAR.map((b) => (
              <fieldset key={b} className="za-alan">
                <legend>{BECERI_AD[b]}</legend>
                {BECERI_TURLER[b].map((t) => (
                  <label key={t} className="za-tur">
                    <input type="checkbox" checked={!hepsi && secili.has(t)} disabled={kilitli} onChange={() => turSec(t)} /> {TUR_BILGI[t].ad}
                  </label>
                ))}
              </fieldset>
            ))}
          </details>
        </div>
        <div className="mk-alan">
          <span className="mk-alan-ad">Zorluk</span>
          <div className="mk-dilim" role="radiogroup" aria-label="Zorluk">
            {([[1, 'Kolay'], [2, 'Orta'], [3, 'Zor'], [4, 'Uzman']] as const).map(([v, y]) => <button key={v} type="button" role="radio" aria-checked={(ayar.minikZorluk || 1) === v} disabled={kilitli} className={(ayar.minikZorluk || 1) === v ? 'is-on' : ''} onClick={() => degistir({ minikZorluk: v })}>{y}</button>)}
          </div>
        </div>
      </>}
    </>
  );
}
