/** Lobi: masa kodu + paylaşım, oyuncular, takımlar, ayarlar (yalnız kurucu değiştirir), arkadaş daveti, başlat. */
import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowLeftRight, BookOpen, Bot, Check, Copy, Crown, LogOut, Play, Share2, UserPlus, WifiOff, X } from 'lucide-react';
import { safeJsonFetch } from '../../services/api';
import { masa } from '../../services/masa/istemci';
import { EL_SECENEK, OKEY_TEMALAR, OYUNCU_SINIR, OYUN_ADI, UNO_TEMALAR, VARSAYILAN_RENKLER, unoModTanim, takimli, takimListesi, botsuz, type OdaGorunum, type OyunTur, type OyuncuBilgi, type Takim } from '../../services/masa/tipler';
import { Avatar, KartOrnek, Onay, OyunResmi, TEMA_BILGI, TasOrnek, Yaprak, bildir, sadeAd, tasMi } from './kabukOrtak';
import { TahtaAyar, tahtaMi } from './tahta/ortak';
import { OyunModu, UnoModu } from './ModSecici';
import TabuAyar from './tabu/TabuAyar';
import CizbilAyar from './cizbil/CizbilAyar';
import BilgiAyar from './bilgi/BilgiAyar';
import HaritaAyar from './harita/HaritaAyar';
import YabanciAyar from './yabanci/YabanciAyar';
import KelimeAyar from './kelimezinciri/KelimeAyar';
import YeniOyunAyar, { YENI_OYUN } from './YeniOyunAyar';
import KurtAyar from './kurtgecesi/KurtAyar';
import IsimAyar from './isimsehir/IsimAyar';
import { kategoriAdi, oyuncuYazi } from './oyunKatalog';
import '../../styles/masa/lobi.css';
import type { KuralSekme } from './MasaKurallar';

const PALETLER: { ad: string; renkler: string[] }[] = [
  { ad: 'Klasik', renkler: [...VARSAYILAN_RENKLER] },
  { ad: 'Orman', renkler: ['#b3261e', '#14532d', '#1e3a8a', '#ca8a04'] },
  { ad: 'Şeker', renkler: ['#e91e63', '#6a1b9a', '#0288d1', '#f57c00'] },
  { ad: 'Gece', renkler: ['#9b1c31', '#111827', '#0f766e', '#a16207'] },
  { ad: 'Mercan', renkler: ['#e4572e', '#2b2d42', '#00838f', '#8e44ad'] },
];
const RENK_AD = ['1. renk', '2. renk', '3. renk', '4. renk'];
const FILDISI = '#f4ecd8';

const isik = (hex: string) => {
  const k = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2];
};
/** Fildişi taş üstünde kontrast oranı (≥ 3 okunur) */
const kontrast = (hex: string) => { const a = isik(FILDISI) + 0.05, b = isik(hex) + 0.05; return a > b ? a / b : b / a; };
const fark = (a: string, b: string) => Math.hypot(...[1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)));

const OZET: Record<OyunTur, string[]> = {
  minik: ['6–8 yaş için resimli zekâ soruları: örüntü, eksik parça, gölge, ayna, küp, hafıza ve daha fazlası.', 'Herkes aynı anda bir resme dokunur; doğru cevap 10 puan, hızlı olana 5 puana kadar ek. Yanlışta ceza yok.', 'Soru türü, zorluk ve kip (düello, hızlı 10, hayatta kal, deneme sınavı, günün soruları) seçilir.'],
  emoji: ['Ekranda bir emoji dizisi çıkar: film/dizi, şarkı, atasözü ya da deyim. Herkes aynı anda yazarak tahmin eder.', 'Yazım esnektir: büyük/küçük harf, noktalama ve tek harf hatası sorun değil. Süre ilerledikçe harfler açılır.', 'Erken bilen çok puan alır; ilk bilen +30. Bilmeceler bitince en çok puanı alan kazanır.'],
  yakin: ['Herkes aynı sayısal soruyu (Galata Kulesi kaç metre?) gizlice tahmin eder.', 'Süre bitince tahminler açılır ve sayı doğrusunda yakınlığa göre dizilir.', 'En yakın 100, sonrakiler 60 · 35 · 20 · 10; tam isabet +50, %10 içinde kalan +15. Son soru çift puan.'],
  blof: ['Sırayla A, 2, 3 … K istenir. Sıran gelince 1–4 kartı kapalı koyar, “şu kadar <istenen>” dersin; blöf serbest.', 'Öbürleri 6 sn içinde “Yalan!” diyebilir: kartlar açılır; yalansa koyan, doğruysa itiraz eden ortadaki bütün yığını alır.', 'Elini ilk bitiren kazanır (son kartlarına itiraz gelmeyince ya da itiraz boşa çıkınca).'],
  kelimeavi: ['Harf ızgarasında komşu karelerden (çapraz dahil) kelime oluştur; bir kare bir kelimede bir kez, en az 3 harf.', 'Herkes aynı anda bulur; bulduklarını yalnız sen görürsün. Süre bitince kelimeler açılır.', 'Uzun kelime çok puan (3–4 harf 1 … 8+ harf 11). Klasik kural açıksa birden çok kişinin bulduğu kelime 0 puan.'],
  sessizsira: ['Ortak oyun: herkes aynı takımda. Seviye N’de herkese 1–100 arası N gizli sayı düşer.', 'Sıra yok, konuşmak yok: doğru anı sezen en küçük sayısını masaya bırakır.', 'Masadakinden küçük bir sayı birinin elinde kaldıysa 1 can gider. Yıldız: herkes onaylarsa en küçükler açılır.'],
  frekans: ['Ortak oyun. Sıradaki oyuncu iki zıt kavram arasındaki gizli noktayı görür ve tek bir ipucu yazar.', 'Diğerleri ibresini ayarlayıp kilitler; ibrelerin ortalaması takımın tahminidir.', 'Hedefe yakınlığa göre 0–4 puan. Toplamın yarısı ve üstü: kazandınız.'],
  hikaye: ['Ortak oyun. Sırayla hikâyeye birer cümle eklersiniz.', 'Herkesin 2 gizli kelimesi var; kendi cümlelerinde doğal biçimde geçirmeli (ekli hâli de sayılır).', 'Sonda en iyi cümleyi oylayın. Bütün kelimeler yerleştiyse takım kazanır.'],
  kilitli: ['Ortak oyun, bot yok. Herkes bulmacanın farklı parçalarını görür.', 'Parçaları sohbette paylaşın, kodu herkes girebilir. Yanlış kod 45 sn, ipucu 90 sn götürür.', '15 dakikada 3 kilidi açın.'],
  dama: ['2 kişi, 16’şar taş. Beyaz başlar; taş bir kare ileri ya da yana gider, geri gitmez.', 'Alma zorunlu: yatay ya da dikey atlarsın; en çok taş alan yol oynanır.', 'Son sıraya varan taş dama olur ve istediği kadar gider.', 'Taşı biten ya da oynayamayan kaybeder.'],
  satranc: ['2 kişi. Beyaz başlar; amaç rakibin şahını mat etmek.', 'Rok, geçerken alma ve terfi (vezir, kale, fil ya da at) vardır.', 'Pat, üç kez aynı konum, 50 hamle kuralı ve yetersiz taş berabere.', 'Süreli oyunda süresi biten kaybeder.'],
  dortbagla: ['7 sütun, 6 satır. Sırayla bir sütuna pul bırakırsınız; pul en alttaki boş yere düşer.', 'Yatay, dikey ya da çapraz dört pulu yan yana getiren kazanır.', 'Tahta dolar da dizi çıkmazsa berabere.'],
  mangala: ['Her kuyuda 4 taş. Kendi kuyundan taşları al, ilkini aynı kuyuya bırakarak sağa doğru birer dağıt.', 'Son taş hazinene düşerse bir daha oynarsın. Rakip kuyusunu çift yaparsa o kuyunun taşlarını alırsın; kendi boş kuyuna düşerse karşısındakilerle birlikte alırsın.', 'Kuyuları ilk boşalan rakibin kuyularındaki taşları da alır. Hazinesi dolu olan kazanır.'],
  sayi: ['İkiniz de rakamları farklı, 0 ile başlamayan 4 basamaklı gizli bir sayı seçersiniz.', 'Sırayla rakibin sayısını tahmin edin: + doğru yerdeki, − yanlış yerdeki doğru rakamdır.', 'İlk bulan kazanır; ilk oynayan bulursa rakibe son bir hak kalır, o da bulursa berabere.'],
  kelimezinciri: ['Sıran gelince önceki kelimenin son harfiyle başlayan bir kelime yaz (ğ ile biterse ondan önceki harf).', 'En az 3 harf; bu oyunda söylenen kelime tekrar edilmez. Süre her tur kısalır.', 'Konu seçersen (tıp, yemek, spor…) kelimeler o konudan olmalı. Sözlükte ya da konu listesinde olmayan kelimeyi öbür oyuncular oylar; yalnız botlarla oynarken reddedilir. Süresi dolan ya da kelimesi reddedilen bir can kaybeder; son kalan kazanır.'],
  kurtgecesi: ['Herkese gizli bir rol düşer: Kurt, Kâhin, Doktor ya da Köylü. Kurtlar birbirini bilir.', 'Gece kurtlar bir kurban seçer, kâhin birinin kurt olup olmadığını öğrenir, doktor birini korur.', 'Gündüz sohbette tartışın, sonra oylayın: en çok oyu alan idam edilir. Kurtlar ölürse köy, kurtlar çoğalırsa kurtlar kazanır.'],
  tavla: ['2 kişi, 15’er pul. Zar at, pullarını kendi evine doğru ilerlet; çift gelirse dört kez oynarsın.', 'İki pulun durduğu hane kapıdır, rakip oraya giremez. Tek duran pul kırılabilir; kırılan pul önce oyuna girer.', 'Bütün pullar evdeyken toplanır. İlk toplayan 1 puan; rakip hiç toplayamadıysa mars: 2 puan.'],
  king: ['4 kişi, 20 el. Sırası gelen elin oyununu seçer ve ilk kartı atar; herkes 3 ceza ve 2 koz seçer, her ceza maçta en çok 2 kez oynanır.', 'Renge uymak zorunlu. Rengin yoksa koz elinde koz, ceza elinde ceza kartı (kupa, ♥K, papaz/vale, kız) atmak zorunlu.', 'El almaz −50/el, kupa −30, erkek −60, kız −100, rıfkı −320, son iki −180/el; koz +50/el. 20 el sonunda en yüksek toplam kazanır.'],
  gozkarari: ['2–8 kişi, herkes aynı anda oynar. Her iki kartın tam bir ortak simgesi vardır.', 'Ortadaki kartla kendi üst kartının ortak simgesine dokun: ilk doğru dokunan kartı alır.', 'Yanlış dokunuş 1 saniye bekletir. Deste bitince en çok kart toplayan kazanır.'],
  batak: ['2–4 kişi. İhalede kaç el alacağını söylersin; en yüksek sözü veren kozu seçer ve başlar.', 'Renge uymak zorunlu; uyarken yerdeki en büyüğü geçebiliyorsan geçersin. Rengin yoksa koz atarsın.', 'Koz açılmadan kozla başlanmaz. İhaleyi alan sözünü tutturursa aldığı el kadar, tutturamazsa −ihale puan alır; öbürleri aldıkları el kadar.', 'Eşli (4 kişi): karşılıklı oturanlar ortak; ihale takımın toplam eliyle tutar, puanı takım alır.'],
  zincir: ['Herkes aynı anda oynar: önce kendi kelimeni çizersin.', 'Çizimin bir sonraki oyuncuya geçer; o ne olduğunu yazar. Yazı da bir sonrakine geçer; o çizer…', 'Herkes her zincire bir kez katkı yapınca zincirler tek tek gösterilir. Bakalım kelime nereye vardı!', 'Başlangıç kelimesini bilen tahmine ve onu çizene 10’ar puan.'],
  isimsehir: ['Her turda bir harf açılır; seçili kategorilere o harfle başlayan kelimeler yazarsın.', 'Bütün kutuları dolduran “Bitti!” der: herkese 10 saniye kalır.', 'Sonra cevaplar açılır; şehir ve ülke listeyle denetlenir, diğerlerine itiraz edilebilir (çoğunluk geçersiz sayar).', 'Kategoride tek geçerli cevap 20, farklı cevap 10, aynı cevap 5 puan.'],
  yabanci: ['Herkes gizli kelimeyi görür; aranızdaki yabancı görmez (2–3 kişide belki yabancı yoktur!). 12 adaylık listeyi herkes görür.', 'Sırayla tek satır ipucu yazın: yabancıyı ele verecek kadar açık, kelimeyi yabancıya verecek kadar değil.', 'Sonra herkes yabancı sandığını oylar; en çok oyu alan tekse yakalanır.', 'Yakalanan yabancı kelimeyi listeden bilirse yine kazanır. Halk kazanırsa 1 (yabancıyı oylayana 2), yabancı kazanırsa 3 puan.'],
  harita: ['Herkes köşedeki kalesiyle (3 can) başlar.', 'Yayılma: herkese aynı sayısal soru; en yakın 2, sonrakiler 1 bölge seçer. Harita dolunca savaş başlar.', 'Savaş: sırayla komşu düşman bölgesine saldır; ikiniz de aynı soruyu cevaplarsınız, ikiniz de bilirseniz sayısal eşitlik sorusu.', 'Kalesinin canı biten elenir, toprakları saldırana geçer. Turlar bitince en değerli toprak kazanır.'],
  bilgi: ['Herkes aynı soruyu aynı anda cevaplar; cevaplar süre bitince açılır.', 'Doğru cevaba 100 puan, hızlı olana en çok 50 ek puan.', 'Her 5. soru sayısaldır: en yakın tahmin 100 (tam isabet +50), ikinci 50 puan.', 'Sorular bitince en çok puanı alan kazanır. Botlarla da oynanır.'],
  cizbil: ['Sırayla herkes çizer: çizer 3 kelimeden birini seçer, diğerleri yazarak tahmin eder.', 'Erken bilen çok puan alır; çizer, bilen her kişi için puan kazanır.', 'Yanlış tahminler herkese görünür, doğru tahmin gizlenir; bir harf yakınsan “çok yakın” uyarısı gelir.', 'Herkes ayarlanan sayıda çizince en çok puanı alan kazanır.'],
  tabu: ['İki takım sırayla anlatır (2–3 kişide ortak kip: herkes aynı takımda); anlatıcı kartı görür, takım arkadaşları görmez.', 'Kelimeyi yasak kelimeleri kullanmadan anlat. Doğru tahmin +1, Tabu −1, pas 0 (tur başına 3 pas).', 'Karşı takım kartı izler; yasak kelime geçerse TABU basar. Yazılı kipte yasak ipucu kendiliğinden yakalanır.', 'Her takım ayarlanan sayıda anlatınca çok puanlı takım kazanır.'],
  yedili: ['7 taşla başlarsın. En az 3 taşlık per (seri ya da grup) açarsın.', 'Per açtıktan sonra masadaki her pere taş işleyebilirsin; eş taşla uzun seriyi ikiye de bölebilirsin. Sıran gelince masadaki perleri yeniden düzenleyebilirsin; masadan ele taş alınmaz.', 'Açabilecekken ya da işleyebilecekken taş çekmek ve eli devretmek cezadır (−5).', 'Elini bitiren kazanır; diğerleri kalan taşı kadar eksi alır.'],
  takim: ['2–4 oyuncuda kurucunun seçtiği gibi 7 ya da 14, 5–6 oyuncuda 4 taş dağıtılır. Ortağın karşında oturur. Takımdan biri per açınca ikiniz de işleyebilirsiniz.', 'Biriniz elini bitirince takım kazanır.', 'Bir grup 4 taşa tamamlanınca rakip takımın her oyuncusu 1 hediye taş çeker.', 'Açabilecekken ya da işleyebilecekken çekmek ve devretmek cezadır (−5).'],
  yuzbir: ['21 taş dağıtılır; gösterge taşının bir üstü okeydir (joker).', 'Perlerinin toplamı 101 olunca ya da 5 çiftle açarsın.', 'Her tur taş çeker (desteden ya da yandan), sonunda bir taş atarsın.', 'Son taşını atan bitirir: +101. Açamayan −202 alır.'],
  duz: ['14 taş (başlayana 15), gösterge ve okey.', 'Desteden ya da yandan çek, bir taş at.', '14 taş perlere ya da 7 çifte ayrılınca son taşla bitir.', 'Diğerleri −2; okeyle ya da çiftle bitirince −4, ikisi birden −8.'],
  kastet: ['14 taş, gösterge ve okey; taş atılmaz.', 'Ya yere açarsın ya taş çekersin: açan çekemez, çeken açamaz.', 'Masadaki taşlar ortaktır; elindekilerle yeniden dizersin.', '26 seri alanı dolunca çift açılır; bitirene +50.'],
  remi: ['14 taş, 2 joker (sahte okey); taş atılmaz.', 'İlk açılış elinden en az 30 sayı olmalı.', 'Açtıktan sonra masadaki perleri serbestçe yeniden dizersin.', 'İlk bitiren rakiplerin kalanını toplar.'],
  pisti: ['2 ya da 4 oyuncu, 52 kart; dört kişide karşılıklı oturanlar ortak.', 'Yerdeki üst kartla aynı değerde kart ya da Vale atarsan yerdeki bütün kartları alırsın.', 'Yerde tek kart varken aynısıyla alırsan Pişti: 10 puan (Vale’ye Vale 20).', 'As, Vale 1; ♣2 2; ♦10 3; en çok kart +3. En çok puanı toplayan eli alır.'],
  domino: ['Zincirin bir ucuna rengi ya da sayısı tutan taşı koy.', 'Aynı renkten ardışık koyarsan ya da iki uç aynı sayı olursa bir taş daha koyarsın.', 'Koyamıyorsan uyan taş gelene dek çek; geleni hemen koyabilirsin.', 'Eli ilk bitiren rakiplerin el toplamını kazanır.'],
  uno: ['Rengi, sayıyı ya da simgeyi tutturan kartı atarsın; joker her zaman oynanır. Atamıyorsan kart çekersin.', 'Tek kartın kalınca UNO de; unutup yakalanırsan ceza çekersin. Kartlarını ilk bitiren, rakiplerin elindeki kartların puanını alır.', 'Kurucu 16 moddan birini seçer: Klasik, Deluxe, Express, Flip, Hepsi Joker, No Mercy, Extreme, Flex, Takım, Yalancı; ev kuralları (Yığma, 7-0, Atlama, Hızlı, Çek-çek) ve Sevimli Dostlar.', 'Her modun destesi ve kuralları farklıdır: ayarlardaki “Kartları ve kuralları gör” seçili modun bütün kartlarını tek tek tanıtır.'],
  go: ['Siyah başlar; sırayla boş kesişime taş koyarsınız. Özgürlüğü kalmayan grup tahtadan alınır.', 'İntihar yasak; ko ve süperko: tahtayı eski bir dizilişe döndüren hamle yapılamaz.', 'Art arda iki pas → sayım: ölü grupları işaretleyip ikiniz de onaylarsınız.', 'Puan: diri taşlar + çevrili boş noktalar; beyaza komi eklenir. Çok puanlı kazanır.'],
  cizgi: ['Zar atar, çizgini attığın kadar kare kare ilerletirsin; amaç rakibin kale satırına ilk ulaşmak.', 'Önün rakip çizgisiyle kapalıysa yan sütuna geçebilirsin; yan geçiş hakkın sınırlıdır.', 'Yüz yüze gelince (biriniz rakip sahadaysa) iki zar atılır: büyük atan farkı kadar ilerler, küçük atan geriler.', 'Kalesinden başka hücresi kalmayan kapışmayı yine kaybederse kalesi alınır.'],
  xox: ['X başlar; sırayla boş kareye işaret koyarsınız. Her elde başlayan değişir.', '3×3 ve 4×4’te tahta boyu, 5×5’te 4, 6×6’da 5 işaret yan yana dizilince kazanırsın.', 'Yatay, dikey ve çapraz diziler sayılır.', 'Tahta dolar da dizi çıkmazsa el berabere biter.'],
};

interface Arkadas { kimlik: string; ad: string; foto?: string }

export default function MasaLobi({ oda, baglanti, kurallarAc }: { oda: OdaGorunum; baglanti: string; kurallarAc: (s?: KuralSekme) => void }) {
  const kurucu = oda.kurucu === oda.ben;
  const [enAz, enCok] = OYUNCU_SINIR[oda.tur];
  const okey = tasMi(oda.tur);
  const tahta = tahtaMi(oda.tur);
  const [kopyalandi, setKopyalandi] = useState(false);
  const [davet, setDavet] = useState(false);
  const [cikis, setCikis] = useState(false);
  const [taslak, setTaslak] = useState<string[]>(oda.ayar.renkler);
  const gonderZaman = useRef<any>(null);
  const baglantiAdres = `${window.location.origin}/sorular/oyunlar?masa=${oda.kod}`;

  // Sunucudaki renkler değişince (başka cihaz / palet) taslak ona uzlaşır
  const sunucuRenk = oda.ayar.renkler.join();
  useEffect(() => { setTaslak(oda.ayar.renkler); }, [sunucuRenk]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => clearTimeout(gonderZaman.current), []);

  const ayniVar = new Set(taslak.map((r) => r.toLowerCase())).size < 4;
  const yakin = !ayniVar && taslak.some((a, i) => taslak.some((b, j) => j > i && fark(a, b) < 70));
  const soluk = taslak.map((r) => kontrast(r) < 2.6);
  const renkYaz = (yeni: string[], hemen = false) => {
    setTaslak(yeni);
    clearTimeout(gonderZaman.current);
    if (new Set(yeni.map((r) => r.toLowerCase())).size < 4) return; // sunucu özdeş renkleri kabul etmez
    gonderZaman.current = setTimeout(() => masa.ayar({ renkler: yeni }), hemen ? 0 : 220);
  };

  const kopyala = async (metin: string) => {
    try { await navigator.clipboard.writeText(metin); }
    catch {
      const a = document.createElement('textarea');
      a.value = metin; a.style.position = 'fixed'; a.style.opacity = '0';
      document.body.appendChild(a); a.select();
      try { document.execCommand('copy'); } catch { /* yok */ }
      a.remove();
    }
    setKopyalandi(true);
    setTimeout(() => setKopyalandi(false), 1600);
  };
  const paylas = async () => {
    const veri = { title: `${OYUN_ADI[oda.tur]} masası`, text: `${OYUN_ADI[oda.tur]} masama gel! Kod: ${oda.kod}`, url: baglantiAdres };
    if (navigator.share) { try { await navigator.share(veri); } catch { /* vazgeçildi */ } }
    else { await kopyala(baglantiAdres); bildir('Bağlantı kopyalandı.', 'iyi'); }
  };

  const takimlar = takimListesi(oda.tur, oda.ayar);
  const uyeler = (t: Takim) => oda.oyuncular.filter((o) => (o.takim || 'A') === t);
  const A = uyeler('A'), B = oda.oyuncular.filter((o) => o.takim !== 'A' && !(takimlar.includes('C') && o.takim === 'C'));
  const sonrakiTakim = (t?: Takim) => takimlar[(takimlar.indexOf(t || 'A') + 1) % takimlar.length];
  const neden = oda.oyuncular.length < enAz ? `En az ${enAz} oyuncu gerekir: arkadaşını çağır ya da bot ekle.`
    : oda.oyuncular.length > enCok ? `En çok ${enCok} oyuncu oynayabilir.`
    : oda.tur === 'takim' && (!A.length || A.length !== B.length) ? `Takımlar eşit olmalı (şu an A ${A.length} – B ${B.length}).` : oda.tur === 'tabu' && takimlar.length === 3 && oda.oyuncular.length >= 4 && takimlar.some((t) => uyeler(t).length < 2) ? `Her takımda en az 2 kişi olmalı (şu an ${takimlar.map((t) => `${t} ${uyeler(t).length}`).join(' – ')}).` : '';
  const dolu = oda.oyuncular.length >= enCok;

  const oyuncuSatir = (o: OyuncuBilgi) => (
    <li key={o.id} className={`mk-oyuncu${o.id === oda.ben ? ' is-ben' : ''}`}>
      <Avatar ad={o.ad} foto={o.foto} bot={o.bot} id={o.id} boy={40} tac={o.id === oda.kurucu} />
      <span className="mk-oyuncu-ad">
        <b>{sadeAd(o.ad)}{o.id === oda.ben && <em>sen</em>}</b>
        <small>
          {o.id === oda.kurucu && <i className="mk-rozet is-altin"><Crown size={12} /> Kurucu</i>}
          {o.bot ? <i className="mk-rozet"><Bot size={12} /> Bot</i> : o.bagli ? <i className="mk-durum is-bagli">Bağlı</i> : <i className="mk-durum is-kopuk">Bağlantı koptu</i>}
        </small>
      </span>
      {takimli(oda.tur) && (kurucu || o.id === oda.ben) && (
        <button type="button" className="mk-ikon-dugme" onClick={() => masa.takim(sonrakiTakim(o.takim), o.id === oda.ben ? undefined : o.id)} aria-label={`${sadeAd(o.ad)}: ${sonrakiTakim(o.takim)} takımına geçir`}>
          <ArrowLeftRight size={18} />
        </button>
      )}
      {kurucu && o.id !== oda.ben && (
        <button type="button" className="mk-ikon-dugme" onClick={() => masa.cikar(o.id)} aria-label={`${sadeAd(o.ad)} masadan çıkar`}><X size={18} /></button>
      )}
    </li>
  );
  const boslar = (n: number) => Array.from({ length: Math.max(0, n) }, (_, i) => <li key={`bos-${i}`} className="mk-oyuncu is-bos"><span className="mk-avatar is-bos" /><span className="mk-oyuncu-ad"><b>Boş koltuk</b></span></li>);
  const temalar: readonly string[] = okey ? OKEY_TEMALAR : UNO_TEMALAR;

  return (
    <div className="mk mk-lobi" data-tema={oda.ayar.tema}>
      <header className="mk-lobi-bas">
        <div className="mk-lobi-kimlik">
          <span className="mk-lobi-resim"><OyunResmi tur={oda.tur} /></span>
          <div>
            <span className="mk-ust-etiket">Lobi · {kategoriAdi(oda.tur)} · {oyuncuYazi(OYUNCU_SINIR[oda.tur])}</span>
            <h1>{OYUN_ADI[oda.tur]}</h1>
          </div>
        </div>
        <button type="button" className="mk-dugme is-soluk" onClick={() => setCikis(true)}><LogOut size={18} /> Masadan ayrıl</button>
      </header>

      {baglanti !== 'hazir' && <div className="mk-uyari" role="status"><p><WifiOff size={16} /> Yeniden bağlanılıyor…</p></div>}

      <section className="mk-kod-pano">
        <span className="mk-kod-etiket">Masa kodu</span>
        <div className="mk-kod" aria-label={`Masa kodu ${oda.kod.split('').join(' ')}`}>{oda.kod.split('').map((h, i) => <span key={i}>{h}</span>)}</div>
        <div className="mk-kod-dugmeler">
          <button type="button" className="mk-dugme is-ana" onClick={() => void kopyala(oda.kod)}>{kopyalandi ? <Check size={18} /> : <Copy size={18} />} {kopyalandi ? 'Kopyalandı' : 'Kodu kopyala'}</button>
          <button type="button" className="mk-dugme is-acik" onClick={() => void paylas()}><Share2 size={18} /> Bağlantıyı paylaş</button>
        </div>
        <p>Arkadaşların Oyunlar sayfasında “Kodla katıl”a bu kodu yazar ya da bağlantıya dokunur.</p>
      </section>

      <div className="mk-lobi-izgara">
        <section className="mk-pano">
          <div className="mk-pano-bas">
            <h2>Oyuncular <small>{oda.oyuncular.length}/{enCok}</small></h2>
            <div className="mk-pano-dugmeler">
              {kurucu && !botsuz(oda.tur) && <button type="button" className="mk-cip" onClick={() => masa.botEkle()} disabled={dolu}><Bot size={16} /> Bot ekle</button>}
              <button type="button" className="mk-cip" onClick={() => setDavet(true)} disabled={dolu}><UserPlus size={16} /> Arkadaş davet et</button>
            </div>
          </div>
          {takimli(oda.tur) ? (
            <div className="mk-takimlar">
              {takimlar.map((t) => {
                const l = t === 'B' ? B : uyeler(t);
                return (
                  <div key={t} className={`mk-takim is-${t}`}>
                    <h3><i className={`mk-takim-nokta is-${t}`}>{t}</i> {t} takımı <small>{l.length} kişi</small></h3>
                    <ul className="mk-oyuncular">{l.map(oyuncuSatir)}{!l.length && <li className="mk-oyuncu is-bos"><span className="mk-oyuncu-ad"><b>Henüz kimse yok</b></span></li>}</ul>
                  </div>
                );
              })}
            </div>
          ) : (
            <ul className="mk-oyuncular">{oda.oyuncular.map(oyuncuSatir)}{boslar(Math.min(enCok, Math.max(enAz, oda.oyuncular.length + 1)) - oda.oyuncular.length)}</ul>
          )}
          {takimli(oda.tur) && <p className="mk-alan-not">Herkes kendi takımını değiştirebilir; kurucu herkesinkini.{oda.tur === 'takim' ? ' Ortaklar masada karşılıklı oturur.' : ' 2–3 kişide ya da bir takımda 2 kişiden az varsa ortak kip oynanır: herkes aynı takımda, sırayla anlatır, birlikte puan toplar.'}</p>}
        </section>

        <section className="mk-pano">
          <div className="mk-pano-bas">
            <h2>Ayarlar</h2>
            {!kurucu && <small className="mk-salt">Yalnız kurucu değiştirir</small>}
          </div>

          {oda.tur !== 'king' && <div className="mk-alan">
            <span className="mk-alan-ad">Kaç el oynanacak</span>
            <div className="mk-dilim" role="radiogroup" aria-label="El sayısı">
              {EL_SECENEK.map((n) => (
                <button key={n} type="button" role="radio" aria-checked={oda.ayar.elSayisi === n} disabled={!kurucu} className={oda.ayar.elSayisi === n ? 'is-on' : ''} onClick={() => masa.ayar({ elSayisi: n })}>{n === 0 ? 'Bitirene dek' : n}</button>
              ))}
            </div>
            {oda.ayar.elSayisi === 0 && <small className="mk-alan-not">Maç, kurucu menüden “Oyunu bitir” diyene dek sürer.</small>}
            {oda.tur === 'uno' && unoModTanim(oda.ayar.unoMod).hedef > 0 && <small className="mk-alan-not">Bu modda maç <b>{unoModTanim(oda.ayar.unoMod).hedef} puana</b> ulaşılınca da biter.</small>}
          </div>}

          {tahta && <TahtaAyar tur={oda.tur} ayar={oda.ayar} degistir={(a) => masa.ayar(a)} kilitli={!kurucu} />}

          {oda.tur === 'uno' && <UnoModu mod={oda.ayar.unoMod ?? 'klasik'} sec={(m) => masa.ayar({ unoMod: m })} kilitli={!kurucu} oyuncuSayisi={oda.oyuncular.length} kurallarAc={(m) => kurallarAc(`uno:${m}`)} tema={oda.ayar.tema} />}

          {oda.tur === 'isimsehir' && <IsimAyar ayar={oda.ayar} degistir={(a) => masa.ayar(a)} kilitli={!kurucu} />}
          {oda.tur === 'yabanci' && <YabanciAyar ayar={oda.ayar} degistir={(a) => masa.ayar(a)} kilitli={!kurucu} />}
          {oda.tur === 'kelimezinciri' && <KelimeAyar ayar={oda.ayar} degistir={(a) => masa.ayar(a)} kilitli={!kurucu} />}
          {oda.tur === 'kurtgecesi' && <KurtAyar ayar={oda.ayar} degistir={(a) => masa.ayar(a)} kilitli={!kurucu} />}
          {YENI_OYUN.includes(oda.tur) && <YeniOyunAyar tur={oda.tur} ayar={oda.ayar} degistir={(a) => masa.ayar(a)} kilitli={!kurucu} />}
          {oda.tur === 'harita' && <HaritaAyar ayar={oda.ayar} degistir={(a) => masa.ayar(a)} kilitli={!kurucu} />}
          {oda.tur === 'bilgi' && <BilgiAyar ayar={oda.ayar} degistir={(a) => masa.ayar(a)} kilitli={!kurucu} />}
          {oda.tur === 'cizbil' && <CizbilAyar ayar={oda.ayar} degistir={(a) => masa.ayar(a)} kilitli={!kurucu} />}
          {oda.tur === 'tabu' && <TabuAyar ayar={oda.ayar} degistir={(a) => masa.ayar(a)} kilitli={!kurucu} />}

          {((!tahta && !botsuz(oda.tur) && oda.tur !== 'bilgi' && oda.tur !== 'harita' && !YENI_OYUN.includes(oda.tur)) || oda.tur === 'go') && <OyunModu tur={oda.tur} asistan={oda.ayar.asistan} sec={(a) => masa.ayar({ asistan: a })} kilitli={!kurucu} />}

          {oda.tur === 'takim' && (
            <div className="mk-alan">
              <span className="mk-alan-ad">Kişi başı taş</span>
              {oda.oyuncular.length >= 5 ? (
                <small className="mk-alan-not">5–6 oyunculu masada herkese <b>4 taş</b> dağıtılır.</small>
              ) : (
                <>
                  <div className="mk-dilim" role="radiogroup" aria-label="Kişi başı taş">
                    {([7, 14] as const).map((n) => (
                      <button key={n} type="button" role="radio" aria-checked={oda.ayar.tasSayisi === n} disabled={!kurucu} className={oda.ayar.tasSayisi === n ? 'is-on' : ''} onClick={() => masa.ayar({ tasSayisi: n })}>{n} taş</button>
                    ))}
                  </div>
                  <small className="mk-alan-not">2–4 oyuncuda kurucu seçer. Masa 5–6 kişiye çıkarsa herkese 4 taş dağıtılır.</small>
                </>
              )}
            </div>
          )}

          {oda.tur === 'batak' && (
            <div className="mk-alan">
              <span className="mk-alan-ad">Oyun</span>
              <div className="mk-dilim" role="radiogroup" aria-label="Tekli ya da eşli">
                {([false, true] as const).map((e) => (
                  <button key={String(e)} type="button" role="radio" aria-checked={(oda.ayar.batakEsli === true) === e} disabled={!kurucu} className={(oda.ayar.batakEsli === true) === e ? 'is-on' : ''} onClick={() => masa.ayar({ batakEsli: e })}>{e ? 'Eşli' : 'Tekli'}</button>
                ))}
              </div>
              <small className="mk-alan-not">{oda.ayar.batakEsli ? (oda.oyuncular.length === 4 ? 'Karşılıklı oturanlar ortak (1.–3. ve 2.–4. koltuk). İhalede ikinizin aldığı el sayılır.' : 'Eşli oyun 4 kişiyle oynanır; masa 4 kişi değilse tekli oynanır.') : 'Herkes kendi için oynar.'}</small>
            </div>
          )}
          {(oda.tur === 'pisti' || oda.tur === 'domino' || oda.tur === 'tavla') && (() => {
            const anahtar = oda.tur === 'pisti' ? 'pistiHedef' : oda.tur === 'tavla' ? 'tavlaHedef' : 'dominoHedef';
            const deger = (oda.ayar[anahtar] as number | undefined) || 0;
            return (
              <div className="mk-alan">
                <span className="mk-alan-ad">Hedef puan</span>
                <div className="mk-dilim" role="radiogroup" aria-label="Hedef puan">
                  {[0, ...(oda.tur === 'pisti' ? [101, 151] : oda.tur === 'tavla' ? [3, 5, 7] : [100, 200])].map((n) => (
                    <button key={n} type="button" role="radio" aria-checked={deger === n} disabled={!kurucu} className={deger === n ? 'is-on' : ''} onClick={() => masa.ayar({ [anahtar]: n })}>{n === 0 ? 'Yok' : n}</button>
                  ))}
                </div>
                <small className="mk-alan-not">{deger ? `Toplamda ${deger} puana ilk ulaşan maçı kazanır.` : 'Maç el sayısıyla biter.'}</small>
              </div>
            );
          })()}
          {/* Pişti kendi kart görünümünü kullanır: Uno/okey temaları burada anlamsız */}
          {!tahta && oda.tur !== 'pisti' && oda.tur !== 'tavla' && oda.tur !== 'batak' && oda.tur !== 'kelimezinciri' && oda.tur !== 'kurtgecesi' && oda.tur !== 'king' && oda.tur !== 'gozkarari' && !YENI_OYUN.includes(oda.tur) && <div className="mk-alan">
            <span className="mk-alan-ad">Tema</span>
            <div className="mk-temalar" role="radiogroup" aria-label="Tema">
              {temalar.map((t) => (
                <button key={t} type="button" role="radio" aria-checked={oda.ayar.tema === t} disabled={!kurucu} className={`mk-tema is-${t}${oda.ayar.tema === t ? ' is-on' : ''}`} onClick={() => masa.ayar({ tema: t })}>
                  <span className="mk-tema-onizleme">
                    {okey ? (
                      <><TasOrnek s={7} r={0} renkler={taslak} tema={t} boy={26} /><TasOrnek s={8} r={2} renkler={taslak} tema={t} boy={26} /><TasOrnek s={0} r={0} renkler={taslak} tema={t} boy={26} kapali /></>
                    ) : (
                      <><KartOrnek renk="k" deger="7" tema={t} boy={30} /><KartOrnek deger="joker" tema={t} boy={30} /><KartOrnek tema={t} boy={30} kapali /></>
                    )}
                  </span>
                  <b>{TEMA_BILGI[t]?.ad || t}</b>
                  <small>{TEMA_BILGI[t]?.aciklama}</small>
                </button>
              ))}
            </div>
          </div>}

          {okey && (
            <div className="mk-alan">
              <span className="mk-alan-ad">Taş renkleri</span>
              <div className="mk-renk-onizleme" aria-label="Taş önizlemesi">
                {[0, 1, 2, 3].map((r) => <TasOrnek key={r} s={[5, 11, 1, 13][r]} r={r as 0 | 1 | 2 | 3} renkler={taslak} tema={oda.ayar.tema} boy={40} />)}
              </div>
              {kurucu && (
                <>
                  <div className="mk-paletler" role="group" aria-label="Hazır paletler">
                    {PALETLER.map((p) => {
                      const secili = p.renkler.join() === taslak.join();
                      return (
                        <button key={p.ad} type="button" className={`mk-palet${secili ? ' is-on' : ''}`} aria-pressed={secili} onClick={() => renkYaz(p.renkler, true)}>
                          <span>{p.renkler.map((r) => <i key={r} style={{ background: r }} />)}</span>{p.ad}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mk-renkler">
                    {taslak.map((r, i) => (
                      <label key={i} className={`mk-renk${soluk[i] ? ' is-uyari' : ''}`}>
                        <input type="color" value={r} aria-label={`${RENK_AD[i]} seç`} onChange={(e) => renkYaz(taslak.map((x, j) => (j === i ? e.target.value.toLowerCase() : x)))} />
                        <span>{RENK_AD[i]}</span>
                      </label>
                    ))}
                  </div>
                  {ayniVar && <p className="mk-ipucu is-hata"><AlertTriangle size={16} /> Dört renk birbirinden farklı olmalı; aynı renk iki kez seçili olduğu için değişiklik uygulanmadı.</p>}
                  {yakin && <p className="mk-ipucu is-uyari"><AlertTriangle size={16} /> İki renk birbirine çok yakın; masada karışabilir.</p>}
                  {soluk.some(Boolean) && <p className="mk-ipucu is-uyari"><AlertTriangle size={16} /> {soluk.map((s, i) => (s ? RENK_AD[i] : '')).filter(Boolean).join(', ')} fildişi taşın üstünde zor okunur; daha koyu bir ton seç.</p>}
                </>
              )}
            </div>
          )}
        </section>
      </div>

      <section className="mk-pano mk-ozet">
        <div className="mk-pano-bas">
          <h2><BookOpen size={18} /> Kısaca {OYUN_ADI[oda.tur]}</h2>
          <button type="button" className="mk-cip" onClick={() => kurallarAc(oda.tur === 'uno' ? `uno:${oda.ayar.unoMod ?? 'klasik'}` : oda.tur)}>Tüm kurallar</button>
        </div>
        <ol className="mk-adimlar">{OZET[oda.tur].map((s) => <li key={s}>{s}</li>)}</ol>
      </section>

      <footer className="mk-lobi-alt">
        {kurucu ? (
          <>
            <p className={neden ? 'is-uyari' : ''}>{neden || `${oda.oyuncular.length} oyuncu hazır. ${oda.ayar.elSayisi ? `${oda.ayar.elSayisi} el oynanacak.` : 'Sen bitirene dek oynanacak.'}`}</p>
            <button type="button" className="mk-dugme is-ana is-buyuk" disabled={!!neden} onClick={() => masa.baslat()}><Play size={20} /> Oyunu başlat</button>
          </>
        ) : (
          <p><span className="mk-donen" /> Kurucunun oyunu başlatması bekleniyor…</p>
        )}
      </footer>

      <DavetYapragi ac={davet} kapat={() => setDavet(false)} kod={oda.kod} masadakiler={oda.oyuncular.map((o) => o.id)} />
      <Onay ac={cikis} kapat={() => setCikis(false)} baslik="Masadan ayrıl" onayAd="Ayrıl" tehlike onay={() => masa.cik()}
        metin={kurucu && oda.oyuncular.some((o) => !o.bot && o.id !== oda.ben) ? 'Koltuğun boşalır ve kuruculuk masadaki başka bir oyuncuya geçer.' : kurucu ? 'Masada başka oyuncu yok; ayrılırsan masa kapanır.' : 'Koltuğun boşalır. Oyun başlamadıysa aynı kodla yeniden katılabilirsin.'} />
    </div>
  );
}

export function DavetYapragi({ ac, kapat, kod, masadakiler }: { ac: boolean; kapat: () => void; kod: string; masadakiler: string[] }) {
  const [liste, setListe] = useState<Arkadas[] | null>(null);
  const [durum, setDurum] = useState<Record<string, 'gidiyor' | 'gitti' | string>>({});
  useEffect(() => {
    if (!ac) return;
    let canli = true;
    void safeJsonFetch<{ arkadaslar: Arkadas[] }>('/api/arkadas').then((r) => { if (canli) setListe(r.ok && Array.isArray(r.data?.arkadaslar) ? r.data!.arkadaslar : []); });
    return () => { canli = false; };
  }, [ac]);
  const cagir = async (k: string) => {
    setDurum((d) => ({ ...d, [k]: 'gidiyor' }));
    const r = await safeJsonFetch<{ ok?: boolean; error?: string }>('/api/masa/davet', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kimlik: k, kod }) });
    setDurum((d) => ({ ...d, [k]: r.ok ? 'gitti' : (r.data?.error || r.error || 'Davet gönderilemedi.') }));
  };
  return (
    <Yaprak ac={ac} kapat={kapat} baslik="Arkadaş davet et">
      {liste === null ? <p className="mk-bos">Arkadaşların yükleniyor…</p> : !liste.length ? (
        <p className="mk-bos">Henüz arkadaşın yok. Masa kodunu ya da bağlantıyı paylaşarak herkesi çağırabilirsin.</p>
      ) : (
        <ul className="mk-davet">
          {liste.map((a) => {
            const d = durum[a.kimlik], masada = masadakiler.includes(a.kimlik);
            return (
              <li key={a.kimlik}>
                <Avatar ad={a.ad} foto={a.foto} id={a.kimlik} boy={40} />
                <span className="mk-davet-ad"><b>{a.ad}</b>{d && d !== 'gidiyor' && d !== 'gitti' && <small className="is-hata">{d}</small>}{d === 'gitti' && <small>Bildirim gönderildi</small>}</span>
                {masada ? <i className="mk-rozet is-iyi">Masada</i> : (
                  <button type="button" className="mk-dugme is-ana" disabled={d === 'gidiyor' || d === 'gitti'} onClick={() => void cagir(a.kimlik)}>{d === 'gitti' ? <><Check size={16} /> Gitti</> : 'Davet et'}</button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Yaprak>
  );
}
