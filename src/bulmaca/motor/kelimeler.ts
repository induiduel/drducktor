/**
 * Bulmacalar için elle derlenmiş, çocuğa uygun Türkçe kelime listeleri.
 *   TEMALAR  Kelime Avı: kademeye göre temalı gruplar (ilkokul basit, lise ileri terimler)
 *   genelKelimeler()  Kelime Bağla: 3–7 harfli sık kelimeler (büyük harf, tekrarsız)
 * Kelimeler küçük harfle yazılır; büyük harfe çevirme Türkçe kurallarıyla yapılır (i → İ, ı → I).
 */
import type { Kademe } from '../tipler';

export const buyuk = (s: string) => s.toLocaleUpperCase('tr-TR');

export interface Tema { ad: string; kademe: Kademe; kelimeler: string[] }

const T = (ad: string, kademe: Kademe, liste: string): Tema => ({ ad, kademe, kelimeler: liste.split(/\s+/).filter(Boolean).map((k) => buyuk(k.replace(/â/g, 'a'))) });

export const TEMALAR: Tema[] = [
  // ------------------------------------------------ ilkokul
  T('Hayvanlar', 'ilkokul', 'kedi köpek kuş balık aslan kaplan fil zürafa ayı tavşan tavuk inek koyun keçi at eşek kurt tilki maymun yılan kaplumbağa ördek kaz horoz civciv arı karınca kelebek fare sincap kirpi geyik'),
  T('Meyveler', 'ilkokul', 'elma armut muz çilek kiraz üzüm karpuz kavun erik şeftali portakal mandalina limon nar incir ayva kayısı vişne dut kivi ananas'),
  T('Sebzeler', 'ilkokul', 'domates biber patates soğan havuç marul lahana ıspanak bezelye fasulye kabak patlıcan pırasa turp salatalık mısır pancar sarımsak bamya'),
  T('Evimiz', 'ilkokul', 'kapı pencere masa sandalye yatak dolap halı perde lamba ayna kanepe koltuk mutfak banyo salon oda yastık yorgan raf saat'),
  T('Okulda', 'ilkokul', 'kalem silgi defter kitap çanta tahta sıra sınıf öğretmen ödev cetvel boya makas tebeşir harita teneffüs zil karne okul ders'),
  T('Doğa', 'ilkokul', 'ağaç çiçek yaprak dağ deniz göl nehir orman bulut güneş yağmur kar rüzgar taş toprak çimen kum dere tepe gökkuşağı'),
  T('Renkler', 'ilkokul', 'kırmızı mavi sarı yeşil mor turuncu pembe beyaz siyah gri kahverengi lacivert bej'),
  T('Vücudumuz', 'ilkokul', 'baş göz kulak burun ağız diş dil el kol bacak ayak parmak saç yüz omuz diz karın sırt boyun kalp'),
  T('Taşıtlar', 'ilkokul', 'araba otobüs tren uçak gemi bisiklet kamyon taksi metro vapur tramvay motor helikopter roket kayık tekne minibüs'),
  T('Spor', 'ilkokul', 'top futbol basketbol voleybol tenis yüzme koşu kale gol hakem forma raket file atlet güreş judo kayak'),
  T('Meslekler', 'ilkokul', 'doktor öğretmen polis aşçı pilot şoför çiftçi berber terzi itfaiyeci hemşire fırıncı ressam marangoz bahçıvan postacı'),
  T('Mutfak', 'ilkokul', 'tabak kaşık çatal bıçak bardak tencere tava fırın ocak çaydanlık tuz şeker ekmek peynir süt yumurta bal reçel'),
  T('Giysiler', 'ilkokul', 'gömlek pantolon etek elbise ceket mont kazak çorap ayakkabı şapka eldiven atkı bere yelek terlik çizme'),
  T('Hava Durumu', 'ilkokul', 'güneşli bulutlu yağmur kar dolu sis rüzgar fırtına şimşek gökkuşağı soğuk sıcak ayaz serin'),
  T('Denizde', 'ilkokul', 'balık yunus balina ahtapot yengeç midye denizyıldızı martı dalga kum kumsal gemi kayık deniz ada'),
  // ------------------------------------------------ ortaokul
  T('Uzay', 'ortaokul', 'güneş ay dünya mars venüs jüpiter satürn uranüs neptün merkür yıldız gezegen uydu galaksi kuyruklu meteor astronot roket teleskop yörünge'),
  T('Bilim', 'ortaokul', 'deney hücre atom madde enerji kuvvet ısı ışık ses mıknatıs elektrik mikroskop molekül element karışım çözelti basınç sürtünme'),
  T('Coğrafya', 'ortaokul', 'kıta okyanus ova vadi plato yayla ırmak delta körfez boğaz yarımada iklim harita pusula ekvator kutup çöl göl'),
  T('Tarih', 'ortaokul', 'çağ yazı sultan padişah ordu kale savaş antlaşma cumhuriyet meclis kurtuluş zafer millet bayrak marş müze anıt hükümdar'),
  T('Matematik', 'ortaokul', 'sayı toplama çıkarma çarpma bölme kesir ondalık oran yüzde açı üçgen kare daire çember alan çevre hacim denklem'),
  T('Edebiyat', 'ortaokul', 'şiir hikaye masal roman dize kıta uyak redif yazar şair kahraman olay tema başlık paragraf fıkra anı mektup'),
  T('Bitkiler', 'ortaokul', 'kök gövde yaprak çiçek tohum meyve polen fotosentez fidan dal tomurcuk diken sap filiz orman yosun eğrelti'),
  T('Müzik', 'ortaokul', 'nota ritim melodi gitar piyano keman bağlama davul flüt saz ney kanun koro şarkı türkü tempo orkestra marş'),
  T('Sanat', 'ortaokul', 'resim tablo heykel fırça tuval boya palet sergi müze tiyatro sahne oyuncu dans seramik mozaik çizim desen ebru'),
  T('Teknoloji', 'ortaokul', 'bilgisayar ekran klavye fare yazıcı robot internet uygulama kodlama tablet telefon kamera şarj pil sensör batarya'),
  T('Vücut Sistemleri', 'ortaokul', 'kalp akciğer mide böbrek beyin kemik kas damar sinir deri kan bağırsak karaciğer omurga iskelet hücre'),
  T('Meslekler', 'ortaokul', 'mühendis mimar avukat hakim eczacı veteriner gazeteci yazar pilot dişçi kaptan müzisyen aktör çevirmen bilimci'),
  // ------------------------------------------------ lise
  T('Fizik', 'lise', 'kuvvet ivme hız momentum enerji kütle ağırlık basınç dalga frekans genlik optik mercek ayna yansıma kırılma elektrik akım direnç gerilim manyetizma'),
  T('Kimya', 'lise', 'atom proton nötron elektron izotop molekül iyon bileşik karışım asit baz tuz tepkime katalizör çözelti mol periyot element orbital polimer'),
  T('Biyoloji', 'lise', 'hücre çekirdek gen kromozom protein enzim mitoz mayoz evrim ekosistem fotosentez solunum doku organ bakteri virüs hormon ribozom sitoplazma'),
  T('Felsefe', 'lise', 'varlık bilgi ahlak erdem mantık akıl şüphe hakikat özgürlük sanat estetik etik değer düşünce kavram önerme çıkarım diyalektik bilinç'),
  T('Edebiyat', 'lise', 'divan halk tanzimat servetifünun nazım nesir gazel kaside mesnevi koşma mani destan roman öykü deneme eleştiri makale tiyatro üslup imge'),
  T('Ekonomi', 'lise', 'piyasa arz talep fiyat enflasyon faiz kredi bütçe vergi ihracat ithalat üretim tüketim tasarruf yatırım sermaye kâr maliyet borsa ticaret'),
  T('Coğrafya', 'lise', 'enlem boylam iklim erozyon heyelan deprem volkan fay akarsu delta havza nüfus göç kentleşme ekvator tektonik atmosfer biyom muson'),
  T('Tarih', 'lise', 'beylik devlet imparatorluk fetih ıslahat meşrutiyet kongre misak lozan inkılap laiklik saltanat hilafet medeniyet uygarlık sefer antlaşma'),
  T('Matematik', 'lise', 'fonksiyon türev integral limit logaritma matris vektör olasılık permütasyon kombinasyon dizi seri polinom parabol asimptot küme eşitsizlik trigonometri'),
  T('Hukuk ve Toplum', 'lise', 'anayasa yasa hak özgürlük adalet mahkeme seçim meclis demokrasi egemenlik vatandaş sorumluluk kurum yargı yasama yürütme'),
  T('Psikoloji', 'lise', 'algı bellek dikkat öğrenme duygu güdü kişilik zekâ bilinç davranış motivasyon empati stres öz kaygı alışkanlık'),
  T('Sanat Akımları', 'lise', 'klasisizm romantizm realizm natüralizm sembolizm empresyonizm kübizm sürrealizm barok rönesans fütürizm ekspresyonizm minimalizm'),
];

/** 3–7 harfli sık kelimeler (Kelime Bağla). */
const GENEL = `
abi abla acı açık açmak ada adak adam adet adres afet ağa ağaç ağır ağız ağla ağlamak ağrı ahır ahize ahşap ahtapot ahu aile ait akça akıl akıllı
akım akıntı akış akraba akrep aksi akşam aktar aktör ala alan alarm alay albüm alça alçak alem alet alev alfabe alıcı alıç alın alış alim alkış almak
alt altı altın ama amaç aman ambalaj ambar amca ana anahtar anason anı anıt ani anka anla anlam anlamak anne ant antre ara araba aralık arama aramak
ardıç arı arıza arka arkadaş armut aroma arpa arsa arslan artı artık arz asa ası asi asil asker aslan asma aşağı ata ateş atık atış atlas atlet atmak
avcı avlu avuç aya ayak ayaz ayçiçek aydın ayı ayıp ayna ayran ayrı ayva azık azim baba bacak bacı badem bağ bağış bağla bahar bahçe bahis bak bakan
bakır bakış bakmak bal balık balon bamya bando bank banka bant bar bardak barış bas basit baskı basma bastı baş başak başka başla başlık bat batı
bavul bay bayan bayır bayrak bayram baz bazı bebek beceri bedel beden beğeni bek bekçi bekle bel belge beli belki ben bence benek beniz benzin beri
beş beşik beton bey beyaz beyin bez bezelye bezgin bıçak biber biçim bidon bil bilet bilgi bilim bilmek bilye bin bina binek binmek bir birey biri
birim bit bitir bitki biz bize bizim blok bodur boğa boğaz bol bomba bora borç boru bostan boş boy boya boyamak boyun boz bozuk böcek böl bölge bölme
bölmek bölüm börek börülce böyle bucak buçuk bugün buğday bul bulgur bulmak bulut bura burç burun buz buzul bük bülbül büro büyü büyük cacık cadde
cadı cam cami can canlı cari cazip ceket cep cesur cetvel cevap ceviz ceza cılız cıvata cici cilt cimri cin cins cisim civar civciv coşku cömert cuma
cumhur cüce cümle cüzdan çaba çadır çağ çakal çakı çakıl çalı çam çamur çanak çanta çap çapa çare çarşı çatal çatı çay çayır çek çekiç çekim çekmek
çelik çember çene çerçeve çerez çeşit çeşme çete çevre çeyrek çık çıkış çıkmak çınar çıra çiçek çift çiftçi çiğ çile çilek çim çimen çini çivi çiy
çiz çizgi çizme çizmek çoban çocuk çok çorap çorba çökelek çöl çöp çörek çukur çuval dağ daire dakika dal dalga dalmak dam damar damla dana dans dar
dava davul dayı defne defter değer değil dek deli delik deme demek demet demir deneme deniz dere derece deri derin ders dert destek dev devam deve
devir devlet dış dışarı dik diken dikiş dikkat dikmek dil dilek dilim din dinç dinle dip dipnot direk dirsek diş dişi diz dize dizi doğa doğal doğu
doğum dokuz dolap dolar doldur dolma dolu domates don dost doya dök dökmek dönem döner dönüş dört dörtlü dua duman dur durak durmak durum dut duvar
duygu duyu düdük düğme düğün dükkan dünya dürüst düş düşük düz düzen ebe ecza eda edebi efe efendi eğik eğitim eğri ehil ekim ekin ekip ekmek ekran
ekşi ela elbet elbise elçi eldiven elek elem elma elmas emek emin emir emre enerji engel enik enli erik erkek erken erzak esas eser esir eski esnaf
eşek eşi eşik eşit eşya etek etik etki etraf evet evlat evli evrak evren eylül ezan ezber ezgi ezik fakat fakir fal far fare farklı fasulye fayans
fayda fazla fen fener feribot fındık fırça fırın fırsat fırtına fıstık fidan fide fiil fikir fil film fincan firma fiş fitil fiyat fiyonk fizik fok
fon form forma foto fren fular futbol füze gaga garaj gaz gazete gece gel gelecek gelin gelmek gemi gemici gen genç genel geniş gerçek gerdan geri
geyik gez gezegen gezgin gezi gibi gidiş gir girdap giriş girmek gişe git gitar gitmek giysi gizem gizli gofret gol golf göbek göç göğüs gök gökyüzü
göl gölge gömlek gönül gör görmek göster gövde göz gözcü gözde gözlük grup gurur güç güçlü güdük gül gülmek gülüş gümüş gün güneş güney gür güreş
gürültü güven güz güzel haber hacim hafif hafta hak hakem hal hala halat halay halı halk halka hamak hamal hamam hamsi hamur han hane hangar hap hara
harç hardal harf hari harita harman hasat hasret hasta hastane hat hata hatır hatıra hava havan havlu havuç havuz hayal hayat haydi hayır hayran
hayvan hazine hece hedef hediye hekim helva hem hemen hemşire henüz hep her hesap heves heykel hız hızlı hiç hikaye hilal hile hindi his hisse hoca
hokka horon horoz hoş hurma huzur hücre hükümet hüner ılgın ılık ırmak ısı ıslak ıspanak ıssız ışık ızgara içecek içmek iddia iğne ihtiyaç iki ikiz
ikram ilaç ilçe ileri ilet ilgi ilk ilke imza inanç ince inci inek inmek insan ipek ipucu iri irmik isim iskele istek işçi işlem işte iyi izci izin
jeton jilet judo jüri kaba kabak kabin kablo kabuk kaç kaçak kaçmak kadar kader kadın kafa kafes kafile kağıt kahve kakao kaktüs kalça kale kalem
kalın kalıp kalite kalk kalkan kalkmak kalmak kalp kamera kamış kamp kamyon kan kanal kanarya kanat kanepe kano kanun kanyon kap kapa kapak kapalı
kapı kaplan kapsül kaptan kar kara karakol karamel karar karavan kardeş kare karga kargo karın karınca karne karpuz karşı kart kartal karton kartopu
kas kasa kasaba kasım kasırga kask kaş kaşar kaşık kat katar katkı kavak kavanoz kavga kavşak kavun kaya kayak kayık kayısı kaynak kazak kazan kazı
kazmak kebap keçe keçi kedi kekik keklik kel kelebek kelime kemençe kement kemer kemik kenar kent kepçe kere kereviz kermes kerpiç kervan kes kese
kesin kesir keski kesmek kestane keşif keyif kez kıl kılavuz kılıç kımız kına kır kırık kırk kırmızı kısa kısım kış kıta kıvanç kıyı kız kızak kızgın
kızıl kibar kibrit kil kiler kilim kilit kilo kim kimse kimya kip kir kira kiraz kiremit kiriş kirli kirpi kitap koala kocaman koç kodlama koku kol
kolay kolej koli koloni koltuk kolye komedi komşu konak konser konu konuk konut kopuk kopya kor koro korsan koru koş koşmak kova kovala koy koyu
koyun koza köfte kök köken köklü kökten kömür köpek köprü köpük körfez köşe kötü köy kral kraliçe krem kucak kuğu kukla kul kulak kule kum kumaş
kumbara kumru kumsal kundak kundura kupa kupon kur kural kurbağa kurmak kurs kurşun kurt kuru kuruş kuş kuşak kut kutu kutup kuyruk kuyu kuzen kuzey
kuzine kuzu küçük kül küp küre kürek kürk kürsü lagün lahana lakap lale lamba lastik lav leğen leke leylek lezzet lider lif likit liman limon lira
lise liste lobi lokanta lokum lüks maç madalya madde maden mahalle makas makine mal mama mana manav manda mandal mantar mantı manzara marş marul masa
masal maske maskot maşa mat matbaa mavi maya mayıs mayo mektep mektup melek melodi meme memur mendil menekşe merak mercan merkez mermer mesafe mesaj
mesele mesken meslek meşe metin metre metro mevsim meydan meyve mezun mezura mısır mide midye mikrop mikser mil millet mimar mimik minare minder
mineral minik miras mirket misafir misket mit miting mobilya mod moda model molekül mor moral motor mozaik muhtar mum mut mutfak mutlak mutlu muz
müdür mühür mümkün müşteri müze müzik nakış nal nane nar nasıl nasihat nazik neden nefes nehir nem nene nergis nesil nesne neşe neşeli net nine nisan
nişan nohut nokta not nota nöbet numara nur nüfus obje ocak oda odun oğlak oğlan oğul okçu oklava oku okul okuma okumak okur okyanus olay olmak olta
oluk onay onlar onur ora orak oran ordu organ orkide orman orta ortak ortam oruç otel otlak otobüs otogar otur oturmak ova oval oya oyna oynamak oyun
oyuncak oyuncu ozan ozon ödev ödül ödünç öğe öğle öğrenci öğrenim öğün ölç ölçek ölçmek ölçü önce önder önem önlük örgü örnek örs ört örtü örümcek
öte ötücü övgü öykü özel özen özet özgür özlem pabuç paket palamut palmiye palto pamuk panayır pancar panda pankart pano papağan papatya papyon para
parça pardösü parfüm park parlak parmak parola parsel pasta pastane patates patika pazar pazen pazı pedal pek pekmez pelerin pelikan pembe pencere
penguen perde peri pervane petek peynir pırasa pide pikap pil pilav pilot pinpon pipet pipo pire pirinç pirzola pist pişir pişmiş piyade piyano piyes
plaj plak plan planet poğaça polis porsuk posta poşet prens prenses priz program proje puan pul pusula püre radar radyo raf rahat rakam raket ramazan
rampa randevu rapor ray reçel reçete rehber rekor rende renk renkli resim resmi ressam reyhan rıhtım rica robot roket rol roman rota rozet ruh rulo
rüya rüzgar saat sabah sabır sabun saç saçak sade sağ sağlık sahil sahne sakal sakız sakin sakla saksı sal salata salça salı salon sanat sanayi
sandal sandık sanmak sap sar saray sargı sarı sarma sat satır satmak say sayaç sayfa saygı sayı saymak saz sebep sebze seç seçim seçmek seçmen sefa
sefer sehpa sekiz sekme sel selam selvi semer semt sen sene sepet ser serçe sergi serin sert serüven ses sessiz sev sevda sevgi sevinç sevmek seyir
seyyah sıcak sıçan sıfat sıfır sığ sıla sınav sınıf sınır sır sıra sıvı sicim sil silgi silmek simit sincap sinek sinema sipariş sirk sirke sis
sistem site sivil sivri soba sofra soğan soğuk sohbet sokak sol son sonra sor sormak soru sorun soy soylu soyut söyle söz sözcük sözlük spor stat
stok sucuk sulamak sulu sun sunum sus süngü sür süre sürpriz sürü süs süslü süt şahane şahin şaka şal şalgam şanslı şapka şarkı şart şato şehir şeker
şekil şelale şemsiye şenlik şerbet şerit şey şiir şimdi şimşek şirin şiş şişe şövale şubat şube şükür tabak tabela tabiat tablo tabur tabure taç
tahta takı takım takla taksi takvim talep talih tamam tamir tane tanık tara tarak tarhana tarif tarih tarla tart tas tasa tasarı taş taşı taşımak tat
tatil tatlı tatmak tava tavan tavır tavla tavşan tavuk tayfa tayyare taze tebeşir tek teklif tekme tekne tekrar tel telaş telefon tema tembel temel
temiz ten tencere tenis tepe tepki tepsi ter terazi terlik ters tersane tespih teyze tez tıraş tırtıl tilki tip tiyatro tohum tok ton top topaç topla
toprak topuk torba toz tören tren tuğla tur turna turp turşu turta turuncu tut tutmak tuz tuzak tuzlu tüccar tüketim tüm tünel tüp tür türkü türlü
tütün tüy ucuz uçak uçmak uçurtma uçurum ufak ufuk uğur ulaşım ulu ulus umut uslu usta uyarı uydu uygun uyku uyu uyum uyumak uzak uzay uzman uzun
üçgen ülke ülkü ümit ünite ünlü ürün üst üstün ütü ütüle üye üzgün üzüm vadi vagon vahşi vaka vakit vali vapur varlık vatan vazife vazo veda vefa ver
vergi veri vermek vezir vida villa vişne vitamin vites vitrin volkan yaban yabancı yağ yağız yağmur yaka yakın yalı yalın yalnız yamaç yaman yan
yanak yangın yanıt yankı yap yapboz yapı yapmak yaprak yar yara yarar yardım yarı yarım yarın yarış yarışma yas yasa yasak yastık yaş yaşam yaşlı yat
yatak yatırım yatmak yavaş yavru yay yayın yayla yaz yazar yazı yazlık yazmak yel yelek yelken yem yemek yemiş yemlik yenge yengeç yeni yer yeşil
yetenek yıka yıl yılan yıldız yiğit yoğun yoğurt yokuş yol yolcu yonca yorgan yorgun yorum yön yöre yudum yufka yukarı yumak yumruk yumurta yumuşak
yunus yurt yuva yük yüksek yürek yüz yüzey yüzme yüzmek yüzük zafer zam zaman zar zarar zarf zayıf zebra zehir zeka zeki zemin zengin zerdali zevk
zeytin zımba zihin zil zincir zirve ziyaret zor zurna zümrüt
`;

let _genel: string[] | null = null;
export function genelKelimeler(): string[] {
  if (!_genel) _genel = [...new Set(GENEL.split(/\s+/).filter(Boolean).map(buyuk))].filter((k) => k.length >= 3 && k.length <= 7);
  return _genel;
}
