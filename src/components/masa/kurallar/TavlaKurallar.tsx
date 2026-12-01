import React from 'react';
import { Dices, LogOut, Shield, Swords } from 'lucide-react';
import { Akis, Kunye } from './gorsel';

/** Tavla kuralları (motor `services/masa/motor/tavla.ts` ile birebir) */
export default function TavlaKurallar(_: { renkler?: string[] }) {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="tavla" malzeme="tahta, 15’er pul, iki zar" amac="bütün pullarını rakipten önce toplamak" />
      <p className="mk-kural-giris">İki kişiyle oynanır. Herkesin 15 pulu vardır; pullar tahtanın çevresinde karşılıklı yönlerde ilerler. Amaç bütün pullarını <b>kendi evine</b> (son altı hane) getirip rakipten önce <b>toplamak</b>.</p>
      <h3>Oynanış</h3>
      <Akis adimlar={[
        { ikon: <Dices size={18} />, ad: 'Zar at', metin: 'İki zar atılır. Her zar bir pulu o kadar hane ilerletir; ikisi aynı pulla da oynanabilir.' },
        { ikon: <Shield size={18} />, ad: 'Kapı yap', metin: 'İki ya da daha çok pulunun durduğu hane kapıdır; rakip oraya giremez.' },
        { ikon: <Swords size={18} />, ad: 'Kır', metin: 'Rakibin tek pulunun durduğu haneye gelirsen onu kırarsın; pul ortaya (bar) gider.' },
        { ikon: <LogOut size={18} />, ad: 'Topla', metin: 'Bütün pulların evdeyken zarla tahtadan çıkarırsın.' },
      ]} />
      <ul>
        <li><b>Çift</b> gelirse (ör. 4-4) o sayıyı dört kez oynarsın.</li>
        <li>Oynayabildiğin kadar zar oynamak <b>zorunludur</b>. İki zardan yalnız biri oynanabiliyorsa <b>büyüğü</b> oynanır. Hiç oynayamıyorsan sıra geçer.</li>
        <li>Kırık pulun varsa önce onu rakibin evinden oyuna sokmalısın; girene dek başka pul oynayamazsın. Girişteki hane kapıysa giremezsin.</li>
        <li><b>Toplama:</b> zar tam tutuyorsa o hanedeki pul çıkar. Zar büyükse ve daha gerideki hanelerde pulun yoksa en gerideki pul çıkar. Toplarken pulun kırılırsa, eve dönene dek toplayamazsın.</li>
      </ul>
      <h3>Puan</h3>
      <table className="mk-kural-tablo">
        <tbody>
          <tr><td>Oyunu kazanmak</td><td><b>1</b></td></tr>
          <tr><td>Mars: rakip hiç pul toplayamadan bitirmek</td><td><b>2</b></td></tr>
        </tbody>
      </table>
      <p>Maç, seçilen hedef puana (3, 5 ya da 7) ilk ulaşanın olur; hedef seçilmezse el sayısı kadar oynanır. Türk usulünde katlama küpü yoktur.</p>
      <h3>Masada</h3>
      <ul>
        <li>“Zar at”a bas, sonra oynatmak istediğin pula dokun: gidebileceği haneler yeşil yanar. Seçili pula yeniden dokunursan büyük zarı oynar.</li>
        <li><b>Pip</b>: pullarının evden toplam uzaklığı. Küçük olan yarışta öndedir.</li>
        <li>İpucu, kapı kurmayı ve açık pul bırakmamayı gözeten bir hamle önerir.</li>
      </ul>
    </article>
  );
}
