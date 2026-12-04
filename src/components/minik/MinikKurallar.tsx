/** Zekâ Soruları kuralları (motor `services/masa/motor/minik.ts` ile birebir): akış, puan, kipler ve 18 soru türü örnek resimle. */
import { Clock, Eye, Hand, Star } from 'lucide-react';
import { Akis, Kunye } from '../masa/kurallar/gorsel';
import { KIP_AYAR } from '../../services/masa/motor/minik';
import { BECERI_AD, BECERI_TURLER, MINIK_KIPLER, TUR_BILGI, type Beceri } from '../../minik/tipler';
import { kova } from '../../minik/katalog';
import Gorsel from './Gorsel';
import '../../styles/minik.css';

export default function MinikKurallar() {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="minik" malzeme="resimli zekâ soruları (5 beceri alanı, 18 tür, 2000+ özgün soru)" amac="resimlere bakıp doğru olanı bulmak" />
      <p className="mk-kural-giris">6–8 yaş için. Okumak gerekmez: ses düğmesi soruyu sesli okur. Tek başına, botlarla ya da 8 kişiye kadar arkadaşlarla oynanır.</p>
      <Akis adimlar={[
        { ikon: <Eye size={18} />, ad: 'Bak', metin: 'Soru ve resimler çıkar. Hafıza sorularında resimler birkaç saniye görünüp kaybolur.' },
        { ikon: <Hand size={18} />, ad: 'Dokun', metin: 'Doğru olduğunu düşündüğün büyük resme dokun. Herkes aynı anda cevaplar.' },
        { ikon: <Clock size={18} />, ad: 'Açılış', metin: 'Herkes cevaplayınca ya da süre bitince doğru cevap yeşil yanar.' },
        { ikon: <Star size={18} />, ad: 'Yıldız', metin: 'Oyun sonunda doğru sayısına göre 1–3 yıldız ve beceri alanlarına göre rapor.' },
      ]} />
      <h3>Puan</h3>
      <table className="mk-kural-tablo"><tbody>
        <tr><td>Doğru cevap</td><td><b>10</b> + hızına göre en çok <b>5</b></td></tr>
        <tr><td>Yanlış ya da boş</td><td>0 (ceza yok; Hayatta Kal’da bir can gider)</td></tr>
      </tbody></table>
      <h3>Kipler</h3>
      <ul>{MINIK_KIPLER.map((k) => <li key={k}><b>{KIP_AYAR[k].ad}</b>: {KIP_AYAR[k].not}{k === 'seviye' ? ' (yalnız tek kişilik sayfada)' : ''}</li>)}</ul>
      <h3>Soru türleri</h3>
      {(Object.keys(BECERI_AD) as Beceri[]).map((b) => (
        <section key={b}>
          <h4>{BECERI_AD[b]}</h4>
          <div className="mn-kural-turler">
            {BECERI_TURLER[b].map((t) => {
              const s = kova(t, 1)[0];
              const ornek = s?.sahne[0] || s?.ezber?.[0] || s?.secenek[s.d];
              return (
                <div key={t} className="mn-kural-tur">
                  <span className="mn-kural-ornek" aria-hidden="true"><span className="mn-kucuk-ic">{ornek && <Gorsel g={ornek} />}</span></span>
                  <span><b>{TUR_BILGI[t].ad}</b><small>{TUR_BILGI[t].aciklama}</small></span>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </article>
  );
}
