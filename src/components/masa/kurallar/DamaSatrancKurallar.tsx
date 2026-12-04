import React from 'react';
import { Crown, MoveRight, Swords, Trophy } from 'lucide-react';
import { Akis, Kunye } from './gorsel';

/** Dama kuralları (motor `services/masa/motor/dama.ts` ile birebir) */
export function DamaKurallar() {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="dama" malzeme="8×8 tahta, 16’şar taş" amac="rakibin bütün taşlarını almak ya da onu kımıldayamaz bırakmak" />
      <p className="mk-kural-giris">Türk daması iki kişiyle oynanır. Taşlar ikinci ve üçüncü sıralara dizilir; <b>beyaz başlar</b>, sonra sırayla birer hamle yapılır.</p>
      <h3>Oynanış</h3>
      <Akis adimlar={[
        { ikon: <MoveRight size={18} />, ad: 'İlerle', metin: 'Taş bir kare ileri ya da yana gider. Geri ve çapraz gidilmez.' },
        { ikon: <Swords size={18} />, ad: 'Al', metin: 'Önündeki ya da yanındaki rakip taşın arkası boşsa üstünden atlayıp alırsın. Alma zorunludur.' },
        { ikon: <Crown size={18} />, ad: 'Dama ol', metin: 'Hamlesi son sırada biten taş dama olur.' },
        { ikon: <Trophy size={18} />, ad: 'Kazan', metin: 'Taşı biten ya da oynayacak hamlesi kalmayan kaybeder.' },
      ]} />
      <ul>
        <li>Aldıktan sonra yine alabiliyorsan almaya devam edersin; alınan taş hemen tahtadan kalkar.</li>
        <li>Birden çok alma yolu varsa <b>en çok taş alan</b> yolu oynamak zorunludur.</li>
        <li><b>Dama</b> yatay ya da dikey istediği kadar gider; aradaki kareler boşsa uzaktaki taşı alır ve arkasındaki boş karelerden birine konar. Alma sırasında geldiği yöne geri dönemez.</li>
        <li>İki tarafta da yalnız birer dama kalırsa ya da 50 yarım hamle (her taraf 25) boyunca hiç taş alınmaz ve taş (dama olmayan) oynanmazsa oyun berabere biter.</li>
      </ul>
      <h3>Masada</h3>
      <ul>
        <li>Taşına dokun, gidebileceği kareler yanar; birine dokunarak oyna. Alma zorunluyken yalnız alabilen taşlar seçilebilir.</li>
        <li>Son hamle ve alınan taşların yeri tahtada işaretlenir.</li>
        <li>Bota karşı oynarken bot gücünü (kolay, orta, zor) kurulumda seçersin.</li>
      </ul>
    </article>
  );
}

/** Satranç kuralları (motor `services/masa/motor/satranc.ts` ile birebir) */
export function SatrancKurallar() {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="satranc" malzeme="8×8 tahta, 16’şar taş" amac="rakibin şahını mat etmek" />
      <p className="mk-kural-giris">İki kişiyle oynanır; <b>beyaz başlar</b>. Her taşın kendi gidişi vardır. Şahı tehdit altında olan oyuncu (şah çekilen) ilk iş onu kurtarmalıdır; kurtaramıyorsa <b>mat</b> olur ve kaybeder.</p>
      <h3>Taşlar</h3>
      <ul>
        <li><b>Şah (Ş)</b> her yöne bir kare. <b>Vezir (V)</b> her yöne istediği kadar. <b>Kale (K)</b> düz, <b>Fil (F)</b> çapraz istediği kadar.</li>
        <li><b>At (A)</b> “L” biçiminde sıçrar, araya giren taşlar onu durdurmaz.</li>
        <li><b>Piyon</b> bir kare ileri gider (ilk hamlesinde iki kare), çapraz ileri alır. Son sıraya varınca vezir, kale, fil ya da ata <b>terfi</b> eder.</li>
      </ul>
      <h3>Özel hamleler</h3>
      <ul>
        <li><b>Rok:</b> şah ve kale hiç oynamamışsa, aradaki kareler boşsa, şah çekili değilse ve şah tehdit altındaki bir kareden geçmiyorsa şah kaleye doğru iki kare gider, kale onun öbür yanına geçer.</li>
        <li><b>Geçerken alma:</b> rakip piyon iki kare ilerleyip senin piyonunun yanına geldiyse, hemen ardından onu geçtiği karede alabilirsin.</li>
      </ul>
      <h3>Beraberlik</h3>
      <ul>
        <li><b>Pat:</b> sırası gelen oyuncunun şahı çekili değil ama yapacak yasal hamlesi yok.</li>
        <li>Aynı konum <b>üç kez</b> oluşursa, <b>50 hamle</b> boyunca taş alınmaz ve piyon oynanmazsa ya da iki tarafta da mat edecek taş kalmazsa (ör. şah ve fil, şaha karşı) oyun berabere biter.</li>
        <li>Süreli oyunda süresi biten kaybeder; ancak rakibin mat edecek taşı yoksa berabere biter.</li>
      </ul>
      <h3>Masada</h3>
      <ul>
        <li>Taşına dokun, gidebileceği kareler yanar; birine dokunarak oyna. Terfide hangi taşı istediğini seçersin.</li>
        <li>Son hamle ve çekilen şah tahtada işaretlenir; hamle kaydı Türkçe harflerle (Ş V K F A) tutulur.</li>
        <li>Bota karşı oynarken bot gücünü ve süreyi kurulumda seçersin.</li>
      </ul>
    </article>
  );
}
