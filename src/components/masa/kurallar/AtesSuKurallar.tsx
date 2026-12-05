/** Ateş ve Su kuralları (motor `atesSu.ts`, fizik `atesSuFizik.ts` ile birebir) */
import { DoorOpen, Droplet, Flame, Gem, Keyboard, MoveUp } from 'lucide-react';
import { Akis, Kunye } from './gorsel';

export function AtesSuKurallar() {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="atessu" malzeme="14 bölüm, 2 karakter (Kor ve Damla), elmaslar, düğme, kol, kutu, taş, asansör, tahterevalli, makara, anahtar, tuzaklar, yay, rüzgâr, ışınlayıcı, diken, su borusu, yüzen sandık, devrilen direk, halat köprü, böcekler, canavarlar, merdiven, sarmaşık, testi, ateş ve su topları" amac="ikinizi birlikte kendi kapınıza ulaştırmak" />
      <p className="mk-kural-giris">Gerçek zamanlı oynanır: sıra yok, ikiniz aynı anda koşar ve zıplarsınız. Birlikte kazanır, birlikte baştan başlarsınız.</p>
      <Akis adimlar={[
        { ikon: <Flame size={18} />, ad: 'Kor', metin: 'Lavdan geçer, suda söner.' },
        { ikon: <Droplet size={18} />, ad: 'Damla', metin: 'Sudan geçer, lavda buharlaşır.' },
        { ikon: <Gem size={18} />, ad: 'Elmas', metin: 'Kendi rengindeki elmasları topla.' },
        { ikon: <DoorOpen size={18} />, ad: 'Kapı', metin: 'İkiniz de kendi kapınızda durunca bölüm biter.' },
      ]} />
      <h3>Engeller ve yardımcılar</h3>
      <ul>
        <li>Yeşil <b>zehir</b> ikinizi de bitirir. Biriniz düşerse bölüm baştan başlar.</li>
        <li><b>Düğme</b>: üstünde biri ya da bir kutu durdukça geçit açık kalır, asansör kalkar.</li>
        <li><b>Kol</b>: üstünden geçenin yönüne yatar ve öyle kalır; sağa yatınca etkin olur.</li>
        <li><b>Kutu</b>: yürüyerek itilir; basamak olur ya da düğmeyi basılı tutar.</li>
        <li><b>Taş</b>: kutudan ağır, yavaş itilir; terazide iki kişi sayılır.</li>
        <li><b>Sal</b>: kendi kendine gidip gelir; üstündekini taşır.</li>
        <li><b>Tahterevalli ve makara</b>: iki kefe birbirine bağlı; ağır gelen iner, öbürü kalkar. Eşitse yerinde kalır.</li>
        <li><b>Anahtar</b>: dokunan alır; kilitli geçit açılır ya da köprü kalkar.</li>
        <li><b>Asılı tahta</b>: üstünde durunca titrer ve düşer, sonra yerine döner. <b>Dikenli ezici</b>: altında kalan biter.</li>
        <li><b>Yay</b>: üstüne basan havaya fırlar. <b>Rüzgâr</b>: sütunu boyunca yukarı taşır; tepede yana süzül.</li>
        <li><b>Işınlayıcı</b>: girene eşindeki ışınlayıcıya geçirir. <b>Diken</b>: değen biter; üstünden atla.</li>
        <li><b>Su borusu</b>: düğmesine basınca akan su lavı söndürür; lav kalıcı taşa döner. <b>Sandık</b> suda yüzer, üstüne basılır.</li>
        <li><b>Dik direk</b>: itince devrilir, köprü olur. <b>Halat vidası</b>: dokununca halat öbür vidaya gerilir. Sarı ve mor <b>ışınlayıcılar</b> çift çift çalışır.</li>
        <li><b>Böcek</b>: değen biter; üstüne zıplarsan ezilir.</li>
        <li><b>Dr. Ducktor'un canavarları</b> (Kıvılcım Böceği, Toz Faresi, Cam Yarasa…): yandan değen yakalanır. Üstüne zıplarsan ya da topunla vurursan, zayıf olduğu öğeyse yenilir (ör. Kıvılcım Böceği suya, Cam Yarasa ikisine de zayıf). Cam Yarasa yakınında koşunca uyanır.</li>
        <li><b>Merdiven</b>: yukarı tutarak tırman, aşağı tutarak in; tepesinde durulabilir.</li>
        <li><b>Atış</b>: Kor <b>ateş topu</b> atar — sarmaşığı yakar, böceği yok eder. Damla <b>su topu</b> atar — böceği yavaşlatır, testiyi doldurur.</li>
        <li><b>Testi</b>: kutu gibi itilir; üç su topuyla dolar ve ağırlaşır. <b>Ağır düğme</b> yalnız dolu testi ya da taşla basılır.</li>
        <li>Sıvıların içine yarıya kadar girilir; yanlış sıvıya giren biter.</li>
      </ul>
      <h3><Keyboard size={16} aria-hidden="true" /> Kontroller</h3>
      <ul>
        <li>Bilgisayarda Kor <b>W A S D</b> (atış <b>E</b>), Damla <b>oklar</b> (atış <b>Enter</b>). İki cihazda oynarken ikisi de kendi karakterini yönetir.</li>
        <li>Telefonda ekrandaki sol, sağ ve <MoveUp size={14} aria-hidden="true" /> zıpla/tırman, aşağı (merdivenden in) ve atış tuşları.</li>
        <li><b>Aynı ekranda iki kişi</b> (tablet ya da bilgisayar): kurulumda “Aynı ekranda iki kişi”yi seç. Bilgisayarda Kor W A D, Damla oklar; tablette her kişinin kendi yanında tuş kümesi.</li>
      </ul>
    </article>
  );
}
