import React from 'react';
import { Gavel, Hand, Spade, Trophy } from 'lucide-react';
import { Akis, Kunye } from './gorsel';

/** Batak kuralları (motor `services/masa/motor/batak.ts` ile birebir) */
export default function BatakKurallar(_: { renkler?: string[] }) {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="batak" malzeme="52 kartlık iskambil destesi" amac="ihalede söylediğin kadar el almak" />
      <p className="mk-kural-giris">İhaleli Batak 2–4 kişiyle, 52 kartlık desteyle oynanır. Kartların büyüklüğü As, Papaz, Kız, Vale, 10 … 2 sırasıdır. Her el (dört kart) en büyük kartı atanındır.</p>
      <h3>Dağıtım</h3>
      <ul>
        <li>4 kişi: herkese 13 kart. 3 kişi: ♣2 çıkarılır, herkese 17 kart. 2 kişi: herkese 13 kart; kalan 26 kart kapalı kalır, oyuna girmez.</li>
      </ul>
      <h3>Oynanış</h3>
      <Akis adimlar={[
        { ikon: <Gavel size={18} />, ad: 'İhale', metin: 'Sırayla kaç el alacağını söylersin ya da pas dersin. Her söz öncekinden büyük olmalı.' },
        { ikon: <Spade size={18} />, ad: 'Koz', metin: 'İhaleyi alan koz rengini seçer ve ilk kartı atar.' },
        { ikon: <Hand size={18} />, ad: 'El al', metin: 'Herkes bir kart atar; en büyük koz, koz yoksa ilk rengin en büyüğü eli alır.' },
        { ikon: <Trophy size={18} />, ad: 'Puan', metin: 'İhaleyi alan sözünü tutturursa aldığı el kadar, tutturamazsa −ihale.' },
      ]} />
      <ul>
        <li><b>İhale</b> en az 5’ten başlar (3 kişide 6). Pas diyen o elde ihaleye dönemez. Herkes pas derse ihale, ilk söz sırasındakine en az sözle kalır.</li>
        <li><b>Renge uymak</b> zorunludur. Uyarken yerdeki en büyük kartı geçebiliyorsan <b>geçmek zorundasın</b> (el kozla kesilmişse gerekmez).</li>
        <li>Yerdeki renk elinde yoksa <b>koz atmak</b> zorundasın; yerde koz varsa ve geçebiliyorsan daha büyük koz atarsın. Koz da yoksa istediğin kartı atarsın.</li>
        <li><b>Koz açılmadan</b> (biri renge uyamayıp koz atmadan) kozla başlanamaz; elinde yalnız koz kaldıysa başlayabilirsin.</li>
        <li>Eli alan bir sonraki ele başlar.</li>
      </ul>
      <h3>Puan</h3>
      <table className="mk-kural-tablo">
        <tbody>
          <tr><td>İhaleyi alan, sözünü tutturursa</td><td>aldığı el sayısı</td></tr>
          <tr><td>İhaleyi alan, tutturamazsa (battı)</td><td>−ihale</td></tr>
          <tr><td>Öbür oyuncular</td><td>aldıkları el sayısı</td></tr>
        </tbody>
      </table>
      <h3>Eşli Batak</h3>
      <ul>
        <li>4 kişide kurulumda ya da lobide <b>Eşli</b> seçilir. Karşılıklı oturanlar ortaktır (1.–3. ve 2.–4. koltuk).</li>
        <li>İhaleyi kim alırsa alsın, sözün tutması için <b>takımın toplam aldığı el</b> sayılır. Tutarsa iki ortak da takımın aldığı el kadar, batarsa ikisi de −ihale puan alır; öbür takım aldığı el kadar.</li>
        <li>Ortağın ihaleyi aldıysa üstüne çıkmak zorunda değilsin; renge uyma ve geçme kuralları tekli oyundakiyle aynıdır.</li>
      </ul>
      <p>Masada oynayamayacağın kartlar soluk görünür; ipucu ihale sözünü ve atılacak kartı önerir.</p>
    </article>
  );
}
