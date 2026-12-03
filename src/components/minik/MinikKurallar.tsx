/** Minik Dâhiler kuralları (motor `services/masa/motor/minik.ts` ile birebir): akış, puan, kipler ve 18 soru türü örnek resimle. */
import { Clock, Eye, Hand, Star } from 'lucide-react';
import { Akis, Kunye } from '../masa/kurallar/gorsel';
import { KIP_AYAR } from '../../services/masa/motor/minik';
import { MINIK_KIPLER, MINIK_TURLER, TUR_BILGI } from '../../minik/tipler';
import { kova } from '../../minik/katalog';
import Gorsel from './Gorsel';
import '../../styles/minik.css';

export default function MinikKurallar() {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="minik" malzeme="resimli zekâ soruları (18 tür, 2000+ özgün soru)" amac="resimlere bakıp doğru olanı bulmak" />
      <p className="mk-kural-giris">6–8 yaş için. Okumak gerekmez: her sorunun yanında 🔊 düğmesi soruyu sesli okur. Tek başına, botlarla ya da 8 kişiye kadar arkadaşlarla oynanır.</p>
      <Akis adimlar={[
        { ikon: <Eye size={18} />, ad: 'Bak', metin: 'Soru ve resimler çıkar. Hafıza sorularında resimler birkaç saniye görünüp kaybolur.' },
        { ikon: <Hand size={18} />, ad: 'Dokun', metin: 'Doğru olduğunu düşündüğün büyük resme dokun. Herkes aynı anda cevaplar.' },
        { ikon: <Clock size={18} />, ad: 'Açılış', metin: 'Herkes cevaplayınca ya da süre bitince doğru cevap yeşil yanar.' },
        { ikon: <Star size={18} />, ad: 'Yıldız', metin: 'Oyun sonunda doğru sayına göre 1–3 yıldız. Denemek bile bir yıldız!' },
      ]} />
      <h3>Puan</h3>
      <table className="mk-kural-tablo"><tbody>
        <tr><td>Doğru cevap</td><td><b>10</b> + hızına göre en çok <b>5</b></td></tr>
        <tr><td>Yanlış ya da boş</td><td>0 (ceza yok; Hayatta Kal’da bir can gider)</td></tr>
      </tbody></table>
      <h3>Kipler</h3>
      <ul>{MINIK_KIPLER.map((k) => <li key={k}><b>{KIP_AYAR[k].ad}</b>: {KIP_AYAR[k].not}{k === 'seviye' ? ' (yalnız tek kişilik sayfada)' : ''}</li>)}</ul>
      <h3>Soru türleri</h3>
      <div className="mn-kural-turler">
        {MINIK_TURLER.map((t) => {
          const s = kova(t, 1)[0];
          const ornek = s?.sahne[0] || s?.ezber?.[0] || s?.secenek[s.d];
          return (
            <section key={t} className="mn-kural-tur" style={{ borderColor: TUR_BILGI[t].renk }}>
              <span className="mn-kural-ornek" aria-hidden="true"><span className="mn-kucuk-ic">{ornek ? <Gorsel g={ornek} /> : TUR_BILGI[t].emoji}</span></span>
              <span><b>{TUR_BILGI[t].emoji} {TUR_BILGI[t].ad}</b><small>{TUR_BILGI[t].kisa} {TUR_BILGI[t].ornek}.</small></span>
            </section>
          );
        })}
      </div>
    </article>
  );
}
