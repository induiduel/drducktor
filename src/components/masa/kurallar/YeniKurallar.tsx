import { Check, Eye, Grid3x3, Hand, Layers, Search, Smile, Target, Timer, Trophy, Type } from 'lucide-react';
import { Akis, Kunye } from './gorsel';

/** Emoji Bilmece kuralları (motor `services/masa/motor/emoji.ts` ile birebir) */
export function EmojiKurallar() {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="emoji" malzeme="emoji bilmeceleri: film/dizi, şarkı, atasözü, deyim" amac="emojileri herkesten önce çözmek" />
      <p className="mk-kural-giris">2–10 kişi (botlarla da). Ekranda yalnız emojiler var: 🦁👑 ne olabilir? Herkes aynı anda yazarak tahmin eder.</p>
      <Akis adimlar={[
        { ikon: <Smile size={18} />, ad: 'Bak', metin: 'Emoji dizisi ve türü (film, şarkı, atasözü, deyim) çıkar; 45 sn süre işler.' },
        { ikon: <Type size={18} />, ad: 'Yaz', metin: 'İstediğin kadar tahmin yaz. Yanlış tahminler herkese görünür; doğru tahmin gizli kalır.' },
        { ikon: <Eye size={18} />, ad: 'İpucu', metin: 'Sürenin %35, %55 ve %75’inde cevabın harflerinden bir kısmı açılır.' },
        { ikon: <Trophy size={18} />, ad: 'Açılış', metin: 'Herkes bilince ya da süre bitince cevap açılır, sonraki bilmeceye geçilir.' },
      ]} />
      <ul>
        <li>Yazım esnektir: büyük/küçük harf, noktalama, boşluk ve Türkçe harfler (ş/s, ı/i, ğ/g…) önemsenmez.</li>
        <li>5 ve daha uzun cevapta <b>tek harf hatası</b> (eksik, fazla ya da yanlış harf) doğru sayılır. İki harf uzaksan yalnız sana “çok yakın!” denir.</li>
      </ul>
      <h3>Puan</h3>
      <table className="mk-kural-tablo"><tbody>
        <tr><td>Doğru bilen</td><td><b>60</b> + kalan süreye göre en çok <b>120</b></td></tr>
        <tr><td>İlk bilen</td><td><b>+30</b></td></tr>
        <tr><td>Açılmış her ipucu kademesi</td><td><b>−10</b> (en az 20 puan)</td></tr>
      </tbody></table>
      <p>Bilmeceler bitince en çok puanı alan kazanır.</p>
    </article>
  );
}

/** Tahmin Yarışı kuralları (motor `services/masa/motor/yakin.ts` ile birebir) */
export function YakinKurallar() {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="yakin" malzeme="sayısal tahmin soruları (Türkiye temalı)" amac="doğru sayıya herkesten yakın tahmin etmek" />
      <p className="mk-kural-giris">2–10 kişi (botlarla da). “Galata Kulesi kaç metre?” Tam bilmek şart değil: en yakın olman yeter.</p>
      <Akis adimlar={[
        { ikon: <Timer size={18} />, ad: 'Tahmin', metin: 'Herkes aynı soruya gizlice bir sayı yazar (15–30 sn). Kimin yazdığı görünür, ne yazdığı görünmez.' },
        { ikon: <Target size={18} />, ad: 'Açılış', metin: 'Doğru cevap sayı doğrusuna iner, tahminler yakınlık sırasıyla dizilir.' },
        { ikon: <Trophy size={18} />, ad: 'Puan', metin: 'Yakınlık sırasına göre puan dağıtılır; son soru çift puandır.' },
      ]} />
      <h3>Puan</h3>
      <table className="mk-kural-tablo"><tbody>
        <tr><td>En yakın</td><td><b>100</b></td></tr>
        <tr><td>2. · 3. · 4. · 5.</td><td><b>60 · 35 · 20 · 10</b> (2 kişide yalnız ilk alır)</td></tr>
        <tr><td>Tam isabet</td><td><b>+50</b></td></tr>
        <tr><td>Doğrunun %10’u içinde</td><td><b>+15</b></td></tr>
      </tbody></table>
      <p>Eşit uzaklıkta önce cevaplayan öndedir. Sorular bitince en çok puanı alan kazanır.</p>
    </article>
  );
}

/** Yalancı kuralları (motor `services/masa/motor/blof.ts` ile birebir) */
export function BlofKurallar() {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="blof" malzeme="52’lik deste" amac="elindeki kartları ilk bitirmek" />
      <p className="mk-kural-giris">2–8 kişi (botlarla da). 3+ kişide bütün deste dağıtılır; 2 kişide herkese 13 kart, kalanı kimse görmeden oyun dışında kalır.</p>
      <Akis adimlar={[
        { ikon: <Layers size={18} />, ad: 'Koy', metin: 'Sıra A, 2, 3 … 10, J, Q, K diye ilerler. Sıran gelince 1–4 kartı kapalı koyar, “2 tane 7” gibi istenen değeri söylersin.' },
        { ikon: <Hand size={18} />, ad: 'Yalan!', metin: 'Öbürleri 6 sn içinde “Yalan!” diyebilir ya da geçer. İlk diyen itiraz eder.', bag: 'sonra' },
        { ikon: <Eye size={18} />, ad: 'Açılış', metin: 'Kartlar açılır: biri bile söylenen değerde değilse koyan, hepsi doğruysa itiraz eden ortadaki bütün yığını alır.' },
      ]} />
      <ul>
        <li>Blöf serbesttir: istenen değerden kartın yoksa da (ya da varsa da) istediğin kartları koyabilirsin.</li>
        <li>Kimse itiraz etmezse kartlar yığında kalır; sıra ve istenen değer bir ilerler.</li>
        <li>Son kartlarını koyduğunda itiraz gelmezse ya da itiraz boşa çıkarsa kazanırsın.</li>
        <li>Sıran 30 sn içinde oynamazsan elindeki ilk kart kendiliğinden konur.</li>
        <li>Bir değerden destede 4 kart vardır: elindekilerle söylenenin toplamı 4’ü aşıyorsa yalan kesindir. Botlar da böyle sayar!</li>
      </ul>
      <h3>Puan</h3>
      <table className="mk-kural-tablo"><tbody>
        <tr><td>Kazanan</td><td>öbürlerinin elindeki kart sayısı kadar <b>artı</b></td></tr>
        <tr><td>Öbürleri</td><td>elindeki kart kadar <b>eksi</b></td></tr>
      </tbody></table>
    </article>
  );
}

/** Kelime Bulmaca kuralları (motor `services/masa/motor/kelimeAvi.ts` ile birebir) */
export function KelimeAviKurallar() {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="kelimeavi" malzeme="4×4 ya da 5×5 harf ızgarası" amac="süre bitmeden en çok ve en uzun kelimeyi bulmak" />
      <p className="mk-kural-giris">2–6 kişi (botlarla da). Harfler Türkçedeki sıklıklarına göre dağılır. Herkes aynı ızgarada, aynı anda avlanır.</p>
      <Akis adimlar={[
        { ikon: <Grid3x3 size={18} />, ad: 'Çiz', metin: 'Komşu karelerden (yan, alt-üst, çapraz) art arda geçerek kelime kur. Bir kare bir kelimede bir kez kullanılır.' },
        { ikon: <Search size={18} />, ad: 'Gönder', metin: 'Kareye dokunarak ya da yazarak gönder. Sözlükte olan ve ızgarada çizilebilen kelime listene girer.' },
        { ikon: <Check size={18} />, ad: 'Açılış', metin: 'Süre bitince herkesin listesi ve kimsenin bulamadığı uzun kelimeler açılır.' },
      ]} />
      <ul>
        <li>Kelime en az 3 harf olmalı. Çekimli biçimler de (kitaplar, evde) sözlükteyse geçer.</li>
        <li>Bulduğun kelimeleri yalnız sen görürsün; öbürleri yalnız kaç kelime bulduğunu görür.</li>
        <li><b>Klasik kural</b> (kurulumda kapatılabilir): birden çok oyuncunun bulduğu kelime kimseye puan getirmez.</li>
        <li>Tur sayısı kadar yeni ızgara oynanır; toplamda en çok puanı alan kazanır.</li>
      </ul>
      <h3>Puan</h3>
      <table className="mk-kural-tablo"><tbody>
        <tr><td>3–4 harf</td><td><b>1</b></td></tr>
        <tr><td>5 harf</td><td><b>2</b></td></tr>
        <tr><td>6 harf</td><td><b>3</b></td></tr>
        <tr><td>7 harf</td><td><b>5</b></td></tr>
        <tr><td>8 ve daha uzun</td><td><b>11</b></td></tr>
      </tbody></table>
    </article>
  );
}
