/** Oyun sayfasındaki ayrıntılı tanıtım: amaç, kurulum, bir tur adım adım, kazanma ve ipuçları; her bölüm küçük bir sahneyle. */
import type { OyunTur } from '../../services/masa/tipler';
import Sahne from './Sahne';
import { TANITIM } from './veri';
import '../../styles/tanitim.css';

export default function Tanitim({ tur, renk, kurallarAc }: { tur: OyunTur; renk: string; kurallarAc?: () => void }) {
  const t = TANITIM[tur];
  if (!t) return null;
  return (
    <section className="tn" aria-labelledby={`tn-${tur}`}>
      <h2 id={`tn-${tur}`} className="tn-baslik">Oyunu tanı</h2>

      <div className="tn-blok is-amac">
        <div><h3>Amaç</h3><p>{t.amac}</p></div>
        <Sahne g={t.ag} renk={renk} />
      </div>

      <div className="tn-blok">
        <div><h3>Kurulum</h3><ul>{t.kurulum.map((k) => <li key={k}>{k}</li>)}</ul></div>
        {t.kg && <Sahne g={t.kg} renk={renk} />}
      </div>

      <div className="tn-tur">
        <h3>Bir tur adım adım</h3>
        <ol className="tn-adimlar">
          {t.adim.map(([b, m, g], i) => (
            <li key={b}>
              <span className="tn-no" aria-hidden="true">{i + 1}</span>
              <div className="tn-adim-metin"><b>{b}</b><p>{m}</p></div>
              {g && <Sahne g={g} renk={renk} etiket={b} />}
            </li>
          ))}
        </ol>
      </div>

      <div className="tn-blok">
        <div><h3>Kazanma ve puan</h3><ul>{t.kazan.map((k) => <li key={k}>{k}</li>)}</ul></div>
        {t.zg && <Sahne g={t.zg} renk={renk} />}
      </div>

      <div className="tn-ipucu">
        <h3>İpuçları</h3>
        <ul>{t.ipucu.map((k) => <li key={k}>{k}</li>)}</ul>
        {kurallarAc && <button type="button" className="tn-dugme" onClick={kurallarAc}>Bütün kuralları oku</button>}
      </div>
    </section>
  );
}
