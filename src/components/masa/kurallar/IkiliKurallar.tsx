/** Dört Bağla, Mangala, Sayı Bulmaca kuralları (motorlar `dortbagla.ts`, `mangala.ts`, `sayi.ts` ile birebir) */
import { ArrowDownToLine, Gem, Hash, Hand, RefreshCw, Search, Trophy } from 'lucide-react';
import { Akis, Kunye } from './gorsel';
import { SINIR } from '../../../services/masa/motor/sayi';

export function DortKurallar() {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="dortbagla" malzeme="7×6 dikey tahta, kırmızı ve sarı pullar" amac="dört pulunu yan yana getirmek" />
      <p className="mk-kural-giris">İki kişilik dizi oyunu. Pullar yukarıdan bırakılır ve sütunun <b>en alttaki boş yerine</b> düşer.</p>
      <Akis adimlar={[
        { ikon: <ArrowDownToLine size={18} />, ad: 'Pul bırak', metin: 'Dolu olmayan bir sütun seç; pul en alta düşer.' },
        { ikon: <Trophy size={18} />, ad: 'Dörtle', metin: 'Yatay, dikey ya da çapraz dört pul yan yana gelince kazanırsın.' },
      ]} />
      <ul>
        <li><b>Kırmızı başlar</b>; her elde başlayan değişir.</li>
        <li>Dolu sütuna pul bırakılmaz.</li>
        <li>42 yer dolar ve dörtlü çıkmazsa el berabere biter. Kazanan 1 puan alır.</li>
        <li>Bot gücü kurulumda seçilir: <b>kolay</b> sık hata yapar, <b>orta</b> birkaç hamle ileriyi görür, <b>zor</b> yedi hamle derine bakar.</li>
      </ul>
    </article>
  );
}

export function MangalaKurallar() {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="mangala" malzeme="12 kuyu, 2 hazine, 48 taş" amac="hazinende rakibinden çok taş toplamak" />
      <p className="mk-kural-giris">Türk mangalası. Önünde 6 kuyu ve sağında <b>hazinen</b> var; başta her kuyuda 4 taş durur.</p>
      <Akis adimlar={[
        { ikon: <Hand size={18} />, ad: 'Kuyu seç', metin: 'Kendi kuyularından birindeki bütün taşları al.' },
        { ikon: <RefreshCw size={18} />, ad: 'Dağıt', metin: 'İlk taşı aldığın kuyuya bırak, sonra sağa doğru her kuyuya birer taş.' },
        { ikon: <Gem size={18} />, ad: 'Topla', metin: 'Son taşın nereye düştüğüne göre ek hamle ya da taş kaparsın.' },
      ]} />
      <h3>Dağıtma</h3>
      <ul>
        <li>Taşlar saat yönünün tersine dağıtılır: kendi kuyuların, <b>kendi hazinen</b>, rakibin kuyuları… Rakibin hazinesi atlanır.</li>
        <li>İlk taş, taşları aldığın kuyuya geri bırakılır. Kuyuda <b>tek taş</b> varsa o taş yandaki kuyuya geçer.</li>
      </ul>
      <h3>Son taş</h3>
      <ul>
        <li><b>Hazinene düşerse:</b> bir kez daha oynarsın.</li>
        <li><b>Rakibin kuyusuna düşüp sayıyı çift yaparsa</b> (2, 4, 6…): o kuyudaki bütün taşlar hazinene geçer.</li>
        <li><b>Kendi boş kuyuna düşerse</b> ve karşısındaki rakip kuyusunda taş varsa: o taş ve karşıdakilerin hepsi hazinene geçer.</li>
      </ul>
      <h3>Bitiş</h3>
      <ul>
        <li>Bir hamleden sonra oynayanın kuyuları boşalırsa oyun biter ve o oyuncu <b>rakibinin kuyularındaki bütün taşları</b> da alır.</li>
        <li>Rakibin kuyuları yakalamayla boşalırsa oyun yine biter; herkes kendi kuyularında kalanı alır.</li>
        <li>Hazinesinde çok taş olan kazanır (48 taşın 25’i yeter); eşitse berabere.</li>
      </ul>
    </article>
  );
}

export function SayiKurallar() {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="sayi" malzeme="Kâğıt kalem: 4 basamaklı gizli sayı" amac="rakibin sayısını ondan önce bulmak" />
      <p className="mk-kural-giris">İkiniz de gizli bir sayı tutarsınız; sırayla tahmin edip artı-eksi ipuçlarıyla rakibin sayısını daraltırsınız.</p>
      <Akis adimlar={[
        { ikon: <Hash size={18} />, ad: 'Sayı seç', metin: '4 farklı rakam; ilk rakam 0 olamaz. Rakibin görmez.' },
        { ikon: <Search size={18} />, ad: 'Tahmin et', metin: 'Sırayla rakibin sayısını tahmin et, ipucunu oku.' },
        { ikon: <Trophy size={18} />, ad: 'Bul', metin: '+4 alan sayıyı bulmuş olur.' },
      ]} />
      <h3>İpucu</h3>
      <ul>
        <li><b>+n</b>: n rakam hem sayıda var hem doğru yerde.</li>
        <li><b>−n</b>: n rakam sayıda var ama başka yerde.</li>
        <li>Örnek: gizli sayı <b>1234</b>, tahmin <b>1325</b> → 1 doğru yerde (+1), 2 ve 3 yanlış yerde (−2).</li>
        <li>Rakam tuşlarına “Not” açıkken dokunursan kendine not alırsın: bir dokunuş “eledim”, iki dokunuş “var”.</li>
      </ul>
      <h3>Kazanma</h3>
      <ul>
        <li>İlk bulan kazanır. Ama <b>ilk tahmin eden</b> bulursa ikinci oyuncuya <b>son bir hak</b> verilir: o da bulursa berabere.</li>
        <li>Her oyuncunun en çok {SINIR} tahmini var; ikisi de bulamazsa berabere. Teslim olan kaybeder.</li>
        <li>El bitince iki sayı da açılır. Her elde ilk tahmin eden değişir.</li>
      </ul>
    </article>
  );
}
