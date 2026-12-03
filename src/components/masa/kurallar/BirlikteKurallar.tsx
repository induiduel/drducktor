/** Ortak (co-op) oyunların kuralları — metinler motorlarla birebir: motor/sessizSira.ts, frekans.ts, hikaye.ts, kilitli.ts */
import { Hand, KeyRound, Lightbulb, Lock, MessageSquare, Pencil, Radio, Star, Timer, Trophy, Vote } from 'lucide-react';
import { Akis, Kunye } from './gorsel';
import { FREKANS_CIFTLER } from '../../../services/masa/motor/frekansCiftler';
/** Oda sayısı elle yazılı: oda verisi (şifreler) istemci paketine girmesin */
const KILITLI_ODA_SAYISI = 4;

export function SessizKurallar() {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="sessizsira" malzeme="1–100 arası sayı destesi, ortak canlar ve yıldızlar" amac="bütün sayıları hep birlikte küçükten büyüğe masaya bırakmak" />
      <p className="mk-kural-giris">2–8 kişi, botlarla da. Herkes aynı takımdadır. Seviye N’de herkese N gizli sayı düşer. <b>Sıra yoktur</b> ve sayılar hakkında konuşulmaz: doğru anı sezersin.</p>
      <Akis adimlar={[
        { ikon: <Hand size={18} />, ad: 'Bırak', metin: 'İstediğin an elindeki en küçük sayıyı masaya bırak.' },
        { ikon: <Timer size={18} />, ad: 'Bekle', metin: 'Sayın büyükse bekle; küçük sayısı olan önce bıraksın.' },
        { ikon: <Trophy size={18} />, ad: 'Geç', metin: 'Bütün eller boşalınca seviye geçilir, sonraki seviyede herkese bir sayı fazla.' },
      ]} />
      <ul>
        <li><b>Hata:</b> masaya bırakılan sayıdan küçük bir sayı hâlâ birinin elindeyse takım <b>1 can</b> kaybeder ve o küçük sayıların hepsi atılır. Can biterse oyun biter.</li>
        <li><b>Yıldız <Star size={14} />:</b> biri önerir, elinde sayı olan herkes onaylarsa herkes en küçük sayısını açık atar (can yakmadan). Birinin sayı bırakması ya da “Vazgeç” öneriyi düşürür.</li>
        <li>Başlangıçta oyuncu sayısı kadar can (en az 2, en çok 5) ve 1 yıldız. 2., 5., 8. seviyeden sonra +1 yıldız (en çok 3); 3., 6., 9. seviyeden sonra +1 can.</li>
        <li>Seviye sayısı: 2 kişide 12, 3 kişide 10, 4+ kişide 8. Hepsi geçilirse takım kazanır.</li>
        <li><b>Botlar</b> son bırakılan sayıyla kendi sayıları arasındaki farka göre bekler: fark büyüdükçe daha uzun. Yıldız önerisini hep onaylarlar.</li>
      </ul>
    </article>
  );
}

export function FrekansKurallar() {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="frekans" malzeme={`${FREKANS_CIFTLER.length} zıt kavram çifti, 0–100 kadran`} amac="ipucuyla takımı gizli noktaya yaklaştırmak" />
      <p className="mk-kural-giris">2–10 kişi, botlarla da. Herkes aynı takımdadır. Tur sayısı oyuncu sayısı kadardır (en az 6, en çok 10); ipucu veren sırayla değişir.</p>
      <Akis adimlar={[
        { ikon: <Radio size={18} />, ad: 'Hedef', metin: 'İpucu veren, iki uç kavram arasındaki gizli hedefi görür.' },
        { ikon: <Pencil size={18} />, ad: 'İpucu', metin: 'Tek bir ipucu yazar (uçlardaki kelimeler yazılamaz, 60 sn).' },
        { ikon: <Lock size={18} />, ad: 'İbre', metin: 'Diğerleri ibresini kaydırıp kilitler (50 sn).' },
      ]} />
      <ul>
        <li><b>Takımın tahmini, kilitlenen ibrelerin ortalamasıdır.</b> Süre dolduğunda kilitlenmemiş ama kaydırılmış ibreler de sayılır. Sesli oynuyorsanız tartışıp aynı yere kilitleyebilirsiniz.</li>
        <li>Puan (ortalama ile hedef arası fark): 4’e kadar <b>4</b>, 9’a kadar <b>3</b>, 15’e kadar <b>2</b>, 22’ye kadar <b>1</b>, daha uzaksa 0.</li>
        <li>Sonda takım puanının en yüksek puana oranı derece verir: %75 “Aynı frekanstasınız!”, %50 “Güçlü sinyal”, %25 “Parazitli hat”, altı “Frekans kayıp”. <b>%50 ve üstü kazanmaktır.</b></li>
        <li><b>Botlar:</b> ipucu verirken her çift için hazır üç örnek kelimeden hedefe uyanı seçer; tahmin ederken ipucunu bu kelimelerle ve “çok / az” gibi küçük bir çağrışım listesiyle eşler, tanımazsa ortaya yakın bir yer seçer.</li>
      </ul>
    </article>
  );
}

export function HikayeKurallar() {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="hikaye" malzeme="Açılış cümlesi, kişi başı 2 gizli kelime" amac="hikâye bitmeden bütün gizli kelimeleri doğal biçimde yerleştirmek" />
      <p className="mk-kural-giris">2–8 kişi, botlarla da. Herkes aynı takımdadır. Cümle sayısı: 2 kişide kişi başı 4, 3–4 kişide 3, 5+ kişide 2.</p>
      <Akis adimlar={[
        { ikon: <Pencil size={18} />, ad: 'Yaz', metin: 'Sıran gelince hikâyeye bir cümle ekle (en az 3 sözcük, 90 sn).' },
        { ikon: <MessageSquare size={18} />, ad: 'Yerleştir', metin: 'Gizli kelimen kendi cümlende geçince ✓ olur.' },
        { ikon: <Vote size={18} />, ad: 'Oyla', metin: 'Sonda herkes en iyi cümleyi oylar (kendi cümlesine değil).' },
      ]} />
      <ul>
        <li>Kelime ekli hâliyle de sayılır: “kitap” → kitabı, kitaplar; “ağaç” → ağacın; “renk” → rengi. Büyük/küçük harf ve şapka önemli değildir.</li>
        <li>Yalnız <b>kendi</b> kelimelerin kendi cümlende sayılır. Kimin hangi kelimeyi yerleştirdiği oyun bitene dek gizlidir; yalnız sayılar görünür.</li>
        <li>Süre dolarsa o cümle boş geçer. Bütün kelimeler yerleşirse <b>takım kazanır</b>.</li>
        <li>Puan: takımın yerleştirdiği kelime sayısı + aldığın oy.</li>
        <li><b>Botlar</b> kelimelerini kalıp cümlelerle yerleştirir, sonra rastgele bir cümleye oy verir.</li>
      </ul>
    </article>
  );
}

export function KilitliKurallar() {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="kilitli" malzeme={`${KILITLI_ODA_SAYISI} oda, her odada 3 kilit`} amac="süre bitmeden üç kilidi açıp odadan çıkmak" />
      <p className="mk-kural-giris">2–6 gerçek oyuncu; bot yoktur. Her bulmacanın 4 ipucu parçası oyunculara dağıtılır: <b>herkes farklı parça görür</b>, kimse tek başına çözemez. Parçaları masa sohbetinde ya da sesli paylaşın.</p>
      <Akis adimlar={[
        { ikon: <MessageSquare size={18} />, ad: 'Paylaş', metin: 'Kendi parçalarını oku, öbürlerine anlat.' },
        { ikon: <KeyRound size={18} />, ad: 'Dene', metin: 'Kodu herkes girebilir; doğruysa sonraki kilide geçilir.' },
        { ikon: <Lightbulb size={18} />, ad: 'İpucu', metin: 'Takılırsanız ipucu açın (bulmaca başına bir).' },
      ]} />
      <ul>
        <li>Süre <b>15 dakika</b>. Yanlış kod <b>45 saniye</b>, ipucu <b>90 saniye</b> götürür.</li>
        <li>Kod büyük/küçük harf ve Türkçe harf duyarsız karşılaştırılır.</li>
        <li>Üç kilit açılırsa takım kazanır; puan kalan saniyenin onda biridir. Oyun bitince bütün parçalar ve cevaplar açılır.</li>
        <li>Her elde başka oda gelir.</li>
      </ul>
    </article>
  );
}
