/** Ağaç Süsleme ve Hediye Avı kuralları (motorlar `agacSusleme.ts`, `hediyeAvi.ts` ile birebir) */
import { Footprints, Gift, Hand, Star, TreePine } from 'lucide-react';
import { Akis, Kunye } from './gorsel';

export function AgacKurallar() {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="agac" malzeme="10 ya da 15 dallı çam, 4 renk süs, 1 yıldız" amac="çama süs asarak en çok puanı toplamak" />
      <p className="mk-kural-giris">Çam üçgen dizilir: tepede 1 dal, altında 2, 3, 4 (ve 5). Her oyuncunun elinde 3 süs vardır; kalanlar torbada.</p>
      <Akis adimlar={[
        { ikon: <Hand size={18} />, ad: 'As', metin: 'Elindeki süslerden birini boş bir dala as.' },
        { ikon: <TreePine size={18} />, ad: 'Çek', metin: 'Torbadan yeni bir süs çek; sıra yandakine geçer.' },
        { ikon: <Star size={18} />, ad: 'Yıldız', metin: 'Son dalı dolduran yıldızı takar.' },
      ]} />
      <h3>Puan</h3>
      <ul>
        <li>Aynı renk her <b>komşu</b> süs +1 (yan, üstteki iki, alttaki iki dal).</li>
        <li>Bir sırayı <b>tek renkle</b> doldurursan +2 (tepe dal sayılmaz).</li>
        <li>Son dalı dolduran <b>yıldızı</b> takar: +3.</li>
      </ul>
      <h3>Bitiş</h3>
      <ul><li>Ağaç dolunca en çok puanı olan kazanır; eşitlikte birden çok kazanan olur.</li></ul>
    </article>
  );
}

export function HediyeKurallar() {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="hediye" malzeme="7×7 karlı bahçe, 8 kar yığını, 9 hediye" amac="rakiplerinden çok hediye toplamak" />
      <p className="mk-kural-giris">Herkes bahçenin bir köşesinden başlar. Hediyeler 3, 2 ya da 1 puandır.</p>
      <Akis adimlar={[
        { ikon: <Footprints size={18} />, ad: 'Yürü', metin: 'Sıran gelince en çok 2 kare yürü (yatay ya da dikey) ya da yerinde kal.' },
        { ikon: <Gift size={18} />, ad: 'Topla', metin: 'Durduğun karedeki hediye senin.' },
      ]} />
      <h3>Engeller</h3>
      <ul>
        <li>Kar yığınlarından geçilmez.</li>
        <li>Başka bir oyuncunun durduğu kareye giremez, üstünden geçemezsin.</li>
      </ul>
      <h3>Bitiş</h3>
      <ul><li>Bütün hediyeler toplanınca ya da 20 tur sonunda en çok puanı olan kazanır.</li></ul>
    </article>
  );
}
