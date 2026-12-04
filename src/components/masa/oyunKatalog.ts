/** Oyun kataloğu: kategoriler ve sıra. Merkez kartları, kural sekmeleri ve "Nasıl oynanır" kısayolları buradan dizilir. */
import { type OyunTur } from '../../services/masa/tipler';

export interface Kategori { id: string; ad: string; alt: string; turler: OyunTur[] }

/** Sıra: en çok oynanandan az bilinene; her kategoride ilk oyun o ailenin en tanıdığı */
export const KATEGORILER: Kategori[] = [
  { id: 'okey', ad: 'Okey', alt: 'Istakalı klasikler: per aç, taş işle ya da çek-at.', turler: ['yedili', 'takim', 'duz', 'yuzbir'] },
  { id: 'acik', ad: 'Açık masa', alt: 'Taş atılmaz; okey taşları masada dizilir, yeniden kurulur.', turler: ['kastet', 'remi', 'domino'] },
  { id: 'kart', ad: 'Kart oyunları', alt: 'Uno destesi ve 52’lik iskambil.', turler: ['uno', 'pisti', 'batak', 'king', 'gozkarari'] },
  { id: 'parti', ad: 'Parti', alt: 'Kalabalık masalar için takım oyunları.', turler: ['tabu', 'cizbil', 'zincir', 'yabanci', 'kurtgecesi', 'isimsehir', 'emoji', 'yakin', 'blof'] },
  { id: 'zeka', ad: 'Bilgi ve strateji', alt: 'Bilgi yarışmaları ve düellolar.', turler: ['harita', 'bilgi', 'kelimezinciri', 'sayi', 'kelimeavi'] },
  { id: 'tahta', ad: 'Tahta oyunları', alt: 'İki kişilik; arkadaşınla ya da bota karşı.', turler: ['tavla', 'go', 'cizgi', 'xox', 'dortbagla', 'mangala', 'dama', 'satranc'] },
  { id: 'minik', ad: 'Çocuk (6–8 yaş)', alt: 'BİLSEM tarzı resimli zekâ soruları.', turler: ['minik'] },
  { id: 'yilbasi', ad: 'Yılbaşı ve Noel', alt: 'Fındık ile Leblebi’yle mevsimlik oyunlar.', turler: ['agac', 'hediye'] },
  { id: 'birlikte', ad: 'Birlikte', alt: 'Herkes aynı takımda: birlikte kazanır, birlikte kaybedersiniz.', turler: ['atessu', 'sessizsira', 'frekans', 'hikaye', 'kilitli'] },
];
export const OYUN_SIRA: OyunTur[] = KATEGORILER.flatMap((k) => k.turler);
export const kategoriAdi = (tur: OyunTur) => KATEGORILER.find((k) => k.turler.includes(tur))?.ad || 'Oyun';

export const OYUN_CUMLE: Record<OyunTur, string> = {
  agac: 'Çama sırayla süs as: aynı renkleri yan yana getir, sırayı tek renkle doldur, son dalı takıp yıldızı kap. 2–4 kişi.',
  atessu: 'Kor lavdan, Damla sudan geçer: düğmeye basıp kolu çekerek birbirinize yol açın, ikiniz de kapıya varın. 2 kişi, gerçek zamanlı ya da aynı cihazda.',
  hediye: 'Karlı bahçede iki adım yürü, hediyeleri rakibinden önce topla. Fındık ile Leblebi’nin yılbaşı kovalamacası. 2–4 kişi.',
  minik: '6–8 yaş için BİLSEM tarzı resimli zekâ soruları: 18 soru türü, deneme sınavları ve beceri raporu. Tek başına, botlarla ya da arkadaşlarla.',
  yedili: 'Yedi taşla başla, per aç, masadaki perlere işle; elini ilk bitiren kazanır.',
  takim: 'Yedili’nin eşli hâli: karşındaki ortağınla aynı perlere işle, birlikte bitir.',
  duz: 'Çek, at, elini perlere ya da yedi çifte ayırıp son taşla bitir: herkesin bildiği okey.',
  yuzbir: 'Okeyli klasik: 101 sayıyla ya da beş çiftle aç, taşlarını erit, son taşını at.',
  kastet: 'Taş atmadan açtıkça aç; masadaki taşları elindekilerle yeniden dizdiğin ortak masa okeyi.',
  remi: 'Elinden 30 ile aç, sonra masadaki bütün perleri yeniden kur; ilk bitiren kazanır.',
  domino: 'Okey taşlarıyla domino: rengi ya da sayısı tutan taşı zincire ekle, ardışık koyup ek hamle kazan.',
  uno: 'Rengi ya da sayıyı tuttur, kartlarını bitir. Klasik, Flip, No Mercy, Extreme, Yalancı, Takım ve daha fazlası: 16 mod.',
  pisti: 'Yerdeki kartı eşle, Vale ile topla, tek karta pişti yap: klasik Pişti 2 ya da 4 kişiyle.',
  kelimezinciri: 'Önceki kelimenin son harfiyle yeni kelime söyle; süre her tur kısalır, tekrar eden ya da duran can yakar. 2–10 kişi.',
  kurtgecesi: 'Gece kurtlar avlanır, kâhin bakar, doktor korur; gündüz köy tartışıp oylar. Gizli roller, 4–12 kişi (botlarla).',
  king: 'Yirmi el: her oyuncu üç ceza, iki koz seçer. El almaz, kupa almaz, erkek, kız, rıfkı, son iki ve koz. 4 kişi, botlarla da.',
  gozkarari: 'Ortadaki kartla kendi kartının tek ortak simgesini ilk gören kapar. Yanlış dokunuş bir saniye bekletir. 2–8 kişi.',
  batak: 'İhaleyi al, kozu seç, sözünü tuttur: renge uy, büyükse geç, yoksa kes. 2–4 kişi.',
  tavla: 'Zarı at, pulları kapı kapı ilerlet, açık pulu kır, hepsini topla. Mars iki sayar.',
  go: 'Ahşap tahtada alan kapma: taşlarla çevir, grupları al. 9×9, 13×13, 19×19; handikap ve süre.',
  cizgi: 'Zar at, çizgini kare kare rakibin kalesine sür. Yüz yüze gelince iki zarla kapışma.',
  zincir: 'Çiz, yaz, çiz, yaz… Herkes aynı anda; sonunda zincirler açılır ve kelimenin nereye vardığını görürsünüz. 2–10 kişi.',
  isimsehir: 'Harf açılır, süre başlar: isim, şehir, ülke, hayvan… Aynı cevabı yazanın puanı yarıya düşer. 2–10 kişi.',
  yabanci: 'Herkes kelimeyi bilir, biri bilmez. İpuçlarından casusu bulun; casus da kelimeyi çaksın. 2–10 kişi; küçük masada belki casus yok!',
  harita: "Türkiye'nin 81 ilinde bilgiyle toprak kap, komşuna saldır, başkentini koru, bölgeleri topla. 2–4 kişi, botlarla da.",
  bilgi: 'Herkes aynı soruyu aynı anda cevaplar; hızlı ve doğru olan kazanır. Botlarla ya da 10 kişiye kadar arkadaşla.',
  cizbil: 'Sırayla biri çizer, herkes yazarak tahmin eder; erken bilen çok puan alır. 2–10 kişi.',
  tabu: 'Takımına kelimeyi anlat ama yasak kelimeleri söyleme! Yazılı ya da sesli; 2–3 kişide ortak kip, 4–10 kişide takımlar.',
  emoji: 'Film, şarkı, atasözü ya da deyim yalnız emojiyle: herkes aynı anda tahmin eder, harfler zamanla açılır, erken bilen kazanır. 2–10 kişi.',
  yakin: 'Galata Kulesi kaç metre? Herkes gizlice tahmin eder, tahminler sayı doğrusunda açılır; en yakın en çok puanı alır. 2–10 kişi.',
  blof: 'Kartını kapalı koy, istenen değer olduğunu söyle; inanırlarsa geçer, “Yalan!” diyen haklıysa yığın senin. Elini ilk bitiren kazanır. 2–8 kişi.',
  kelimeavi: 'Harf ızgarasında komşu karelerden kelime avla; süre bitince kelimeler açılır, uzun ve kimsenin bulamadığı kelime çok puan getirir. 2–6 kişi.',
  sessizsira: 'Konuşmadan, sırasız: herkes gizli sayılarını hep birlikte küçükten büyüğe masaya bırakır. Seviye atladıkça sayı artar. 2–8 kişi, botlarla da.',
  frekans: 'İki zıt kavram arasında gizli bir nokta: ipucuyla takımını oraya yaklaştır, ibrelerin ortalaması puanı belirler. 2–10 kişi, botlarla da.',
  hikaye: 'Sırayla birer cümle yazın; herkesin iki gizli kelimesi var. Hikâye bitmeden hepsini doğal biçimde yerleştirin. 2–8 kişi.',
  kilitli: 'Herkes farklı ipucu parçası görür; konuşarak üç şifreyi çözün, süre bitmeden odadan çıkın. 2–6 kişi.',
  dama: 'Türk daması: taşlar düz ilerler, alma zorunlu, en çok alan yol oynanır; son sıraya varan dama olur.',
  satranc: 'Klasik satranç: rok, geçerken alma, terfi; bota karşı üç zorlukta, istersen süreli.',
  xox: 'Klasik üçlü dizi; 4×4’ten 6×6’ya büyük tahtalarda dörtlü, beşli dizi.',
  dortbagla: 'Pulu sütuna bırak, dört tanesini yan yana, üst üste ya da çapraz diz.',
  mangala: 'Kuyulardan taş dağıt, çift yap kap, hazineni doldur: Türk mangalası.',
  sayi: 'Rakibin gizli sayısını artı-eksi ipuçlarıyla senden önce bul.',
};

export const oyuncuYazi = ([enAz, enCok]: readonly [number, number]) => (enAz === enCok ? `${enAz} oyuncu` : `${enAz}–${enCok} oyuncu`);
