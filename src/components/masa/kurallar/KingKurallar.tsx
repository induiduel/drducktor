import React from 'react';
import { Hand, ListChecks, Spade, Trophy } from 'lucide-react';
import { Akis, Kunye } from './gorsel';
import { KING_CEZALAR, KING_OYUN_AD, KING_OYUN_PUAN } from '../../../services/masa/motor/king';

/** King kuralları (motor `services/masa/motor/king.ts` ile birebir) */
export default function KingKurallar(_: { renkler?: string[] }) {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="king" malzeme="52 kartlık iskambil destesi" amac="20 elin sonunda en yüksek toplam puan" />
      <p className="mk-kural-giris">King 4 kişiyle, 52 kartlık desteyle 20 el oynanır. Herkese 13 kart dağıtılır. Kartların büyüklüğü As, Papaz, Kız, Vale, 10 … 2 sırasıdır; her el (dört kart) ilk atılan rengin en büyüğünü atanındır (koz elinde koz her şeyi keser).</p>
      <h3>Oynanış</h3>
      <Akis adimlar={[
        { ikon: <ListChecks size={18} />, ad: 'Seçim', metin: 'Sırası gelen oyuncu bu elin oyununu seçer: altı cezadan biri ya da koz.' },
        { ikon: <Spade size={18} />, ad: 'İlk kart', metin: 'Seçen ilk kartı atar. Koz seçtiyse koz rengini de o belirler.' },
        { ikon: <Hand size={18} />, ad: 'El al', metin: 'Herkes renge uyar; eli alan bir sonraki ele başlar.' },
        { ikon: <Trophy size={18} />, ad: 'Puan', metin: 'Cezalar eksi, koz elleri artı yazılır; 20 elin toplamı sayılır.' },
      ]} />
      <ul>
        <li>Her oyuncu maçta <b>5 kez</b> seçer: <b>3 ceza</b> ve <b>2 koz</b>. Her ceza maçta en çok <b>2 kez</b> oynanır.</li>
        <li><b>Renge uymak</b> zorunludur.</li>
        <li>Rengin yoksa: koz elinde <b>koz atmak</b> zorunlu (yerde koz varsa geçebiliyorsan geçersin); kupa almazda <b>kupa</b>, rıfkıda <b>♥K</b>, erkek almazda <b>papaz ya da vale</b>, kız almazda <b>kız</b> atmak zorunlu (elinde varsa).</li>
        <li>Kupa almaz ve rıfkıda <b>kupa kırılmadan</b> (biri kupa atmadan) kupayla başlanmaz; koz elinde <b>koz açılmadan</b> kozla başlanmaz. Elinde yalnız o renk kaldıysa başlayabilirsin.</li>
        <li>Ceza kartlarının hepsi çıkınca (rıfkıda ♥K alınınca) el erken biter.</li>
      </ul>
      <h3>Puan</h3>
      <table className="mk-kural-tablo">
        <tbody>
          {[...KING_CEZALAR, 'koz' as const].map((o) => <tr key={o}><td>{KING_OYUN_AD[o]}</td><td>{KING_OYUN_PUAN[o]}</td></tr>)}
        </tbody>
      </table>
      <p>Bir elin bütün cezası: el almaz −650, kupa −390, erkek −480, kız −400, rıfkı −320, son iki −360; koz eli +650.</p>
      <p>Oynayamayacağın kartlar soluk görünür; ipucu seçilecek oyunu ve atılacak kartı önerir.</p>
    </article>
  );
}
