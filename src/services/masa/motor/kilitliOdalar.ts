/**
 * Kilitli Oda bölümleri (özgün). Her oda 3 bulmaca; her bulmacada 4 ipucu parçası vardır.
 * Parça j, j % n numaralı oyuncuya gider (n = oyuncu sayısı; 5–6 kişide fazla oyuncular bir parçanın kopyasını alır).
 * Tasarım kuralı: A (0) ne yapılacağını söyler, B (1) ve D (3) veri taşır, C (2) yardımcı ya da şaşırtmacadır.
 * 2 kişide A+C bir oyuncuda, B+D öbüründe olur: tek başına kimse çözemez, konuşmak gerekir.
 * Yeni oda eklemek: bu listeye aynı biçimde nesne ekle (cevap büyük/küçük harf ve Türkçe harf duyarsız karşılaştırılır).
 */
export interface KilitliBulmaca { baslik: string; parcalar: [string, string, string, string]; cevap: string; ipucu: string; bicim: string }
export interface KilitliOdaTanim { id: string; ad: string; giris: string; bulmacalar: [KilitliBulmaca, KilitliBulmaca, KilitliBulmaca] }

const ALFABE = 'A1 B2 C3 Ç4 D5 E6 F7 G8 Ğ9 H10 I11 İ12 J13 K14 L15 M16 N17 O18 Ö19 P20 R21 S22 Ş23 T24 U25 Ü26 V27 Y28 Z29';

export const KILITLI_ODALAR: KilitliOdaTanim[] = [
  {
    id: 'saatci', ad: 'Saatçinin Atölyesi',
    giris: 'Yaşlı saatçinin atölyesinde kapı arkanızdan kilitlendi. Duvarlarda tik tak eden saatler var; hiçbiri doğru değil.',
    bulmacalar: [
      {
        baslik: 'Kasa', bicim: '3 rakam',
        parcalar: [
          'Kasanın üstündeki not: “Üç rakam. Soldan sağa: mavi, kırmızı ve yeşil saatin GERÇEKTE gösterdiği saat.”',
          'Mavi saat 4’ü gösteriyor. Arkasında kazınmış: “Bu saat 2 saat ileri gider.”',
          'Kırmızı saat 7’yi gösteriyor. Etiketi: “Ayarlı, doğru çalışır.”',
          'Yeşil saat 8’i gösteriyor. Çekmecedeki fiş: “Yeşil saat 1 saat geri kalıyor.”',
        ],
        cevap: '279', ipucu: 'İleri giden saatten çıkarın, geri kalan saate ekleyin: mavi 4−2, yeşil 8+1.',
      },
      {
        baslik: 'Dişli kilidi', bicim: '5 harfli kelime',
        parcalar: [
          `Tezgâhtaki kartta alfabe sıralanmış: ${ALFABE}. Altında: “Dişlilerin diş sayısı harf olur.”`,
          'Dişli kutusu: 1. dişlide 29 diş, 2. dişlide 1 diş var.',
          'Duvarda bir yazı: “Zaman her şeyi iyileştirir derler.” (Saatçinin sevdiği söz.)',
          'Kutunun dibinde: 3. dişli 16 dişli, 4. dişli 1 dişli, 5. dişli 17 dişli.',
        ],
        cevap: 'ZAMAN', ipucu: 'Diş sayılarını Türk alfabesindeki sırayla harfe çevirin: 29, 1, 16, 1, 17.',
      },
      {
        baslik: 'Çıkış kapısı', bicim: '4 rakam',
        parcalar: [
          'Kapının üstünde: “Dört rakam: ustanın doğduğu yıl.”',
          'Gazete kupürü: “Usta saatçi, Cumhuriyet’in ilanından tam 7 yıl önce doğdu.”',
          'Ustanın sevdiği sayı 7’ymiş; atölyedeki her şey yedişerli dizilmiş.',
          'Takvim yaprağı: “Cumhuriyet’in ilanı: 29 Ekim 1923.”',
        ],
        cevap: '1916', ipucu: '1923’ten 7 çıkarın.',
      },
    ],
  },
  {
    id: 'kutuphane', ad: 'Kayıp Kütüphane',
    giris: 'Kapanış saati geçti, ışıklar söndü. Kütüphanenin büyük kapısı ancak üç şifreyle açılıyor.',
    bulmacalar: [
      {
        baslik: 'Raf numarası', bicim: 'sayı',
        parcalar: [
          'Kütüphaneci notu: “Şifre, kayıp kitabın durduğu kat ile raf numarasının ÇARPIMI.”',
          'Kat planı: Roman 2. katta, Tarih 3. katta, Şiir 4. katta.',
          'Ödünç fişi: “Kayıp kitap: Osmanlı’da Gündelik Hayat (tarih).”',
          'Raf etiketi listesi: Tarih bölümü 14 numaralı rafta, Roman 9’da, Şiir 21’de.',
        ],
        cevap: '42', ipucu: 'Tarih: 3. kat × 14 numaralı raf.',
      },
      {
        baslik: 'Kitap sırtları', bicim: '4 harfli kelime',
        parcalar: [
          'Okuma masasında not: “Dört kitabın ilk harfleri, sırtlarındaki sayıya göre küçükten büyüğe dizilince şifre olur.”',
          '“Lale Bahçesi” kitabının sırtında 3, “Kumsal Günleri”nin sırtında 1 yazıyor.',
          '“Ebrulu Düşler” kitabının sırtında 4 yazıyor.',
          '“Ateş Yolu” kitabının sırtında 2 yazıyor.',
        ],
        cevap: 'KALE', ipucu: '1 Kumsal, 2 Ateş, 3 Lale, 4 Ebrulu.',
      },
      {
        baslik: 'Okuma salonu', bicim: 'sayı',
        parcalar: [
          'Kapı kilidinde: “Salondaki lamba sayısıyla masa sayısını TOPLA.”',
          'Okuma salonunda 6 masa var.',
          'Tavanda 5 büyük avize asılı. (Avizeler lamba sayılmaz.)',
          'Her masanın üstünde 2 masa lambası var.',
        ],
        cevap: '18', ipucu: '6 masa × 2 lamba = 12; buna 6 masayı ekleyin.',
      },
    ],
  },
  {
    id: 'denizalti', ad: 'Denizaltı',
    giris: 'Eski bir denizaltının kontrol odasındasınız. Kapaklar kilitli, telsiz cızırdıyor. Yüzeye çıkmak için üç kod gerekli.',
    bulmacalar: [
      {
        baslik: 'Oksijen vanası', bicim: '4 rakam',
        parcalar: [
          'Vananın üstünde: “Dört rakam: önce iki basamaklı derinlik (metre), sonra iki basamaklı su sıcaklığı.”',
          'Derinlik göstergesi: 47 metre.',
          'Pusula kuzeydoğuyu gösteriyor; rota 45 derece.',
          'Dış sıcaklık sensörü: su 12 derece.',
        ],
        cevap: '4712', ipucu: 'Derinlik 47, sıcaklık 12. Pusula şaşırtmaca.',
      },
      {
        baslik: 'Telsiz', bicim: '4 harfli kelime',
        parcalar: [
          'Telsizden gelen mesaj (harfler / ile ayrılmış):  ··−  /  −−  /  ··−  /  −',
          'Mors tablosu parçası: M = −−, K = −·−',
          'Mors tablosu parçası: T = −, E = ·',
          'Mors tablosu parçası: U = ··−, A = ·−',
        ],
        cevap: 'UMUT', ipucu: '··− U, −− M, − T.',
      },
      {
        baslik: 'Kaçış kapsülü', bicim: '3 rakam',
        parcalar: [
          'Kapsül paneli: “Üç renkli düğme. Her renk bir rakam. Kod, düğmelerin basılma sırasıdır.”',
          'Panelin kenarında: kırmızı = 3, mavi = 1.',
          'Bakım kartı: sarı = 8.',
          'Kaptanın notu: “Önce sarı, sonra kırmızı, en son mavi.”',
        ],
        cevap: '831', ipucu: 'Sarı 8, kırmızı 3, mavi 1.',
      },
    ],
  },
  {
    id: 'kasif', ad: 'Kâşifin Çadırı',
    giris: 'Bir kâşifin terk edilmiş kamp çadırındasınız. Fırtına yaklaşıyor; telsize ulaşmak için üç kilidi açmalısınız.',
    bulmacalar: [
      {
        baslik: 'Harita sandığı', bicim: 'sayı',
        parcalar: [
          'Sandık kapağı: “Şifre: çadırdan hazineye toplam adım sayısı.”',
          'Harita notu: çadırdan çeşmeye 120 adım.',
          'Harita notu: çeşmeden yaşlı çınara 35 adım.',
          'Harita notu: çınardan hazineye 45 adım.',
        ],
        cevap: '200', ipucu: '120 + 35 + 45.',
      },
      {
        baslik: 'Günlük kilidi', bicim: '4 harfli kelime',
        parcalar: [
          'Günlükte: “Kilit kelimesi, gördüğüm dört hayvanın baş harfleri; sıra, görüldükleri saat.”',
          'Sabah 6’da bir ayı, akşam 19’da bir şahin gördüm.',
          'Öğlen 12’de bir tilki geçti.',
          'Öğleden sonra 15’te bir eşek yük taşıyordu.',
        ],
        cevap: 'ATEŞ', ipucu: 'Ayı (6), tilki (12), eşek (15), şahin (19).',
      },
      {
        baslik: 'Telsiz frekansı', bicim: 'sayı',
        parcalar: [
          'Telsizin üstünde: “Frekans = kamp ateşindeki odun sayısı × 10 + kâşifin kaldığı gece sayısı.”',
          'Kamp ateşinde 9 odun dizili.',
          'Kibrit kutusunda 12 kibrit kalmış.',
          'Günlüğün son sayfası: “Bu çadırda 3. gecem.”',
        ],
        cevap: '93', ipucu: '9 × 10 + 3. Kibritler şaşırtmaca.',
      },
    ],
  },
];
