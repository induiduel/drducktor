/**
 * Aynı Frekans kavram çiftleri (özgün liste). Biçim: "Sol uç|Sağ uç|sola yakın,ortada,sağa yakın".
 * Üç örnek kelime botlar içindir: ipucu verirken hedefin yerine göre birini seçer, tahmin ederken ipucunu bunlarla eşler.
 */
const HAM = `Soğuk|Sıcak|buzdolabı,bahar,fırın
Ucuz|Pahalı|simit,ayakkabı,yat
Yavaş|Hızlı|kaplumbağa,bisiklet,uçak
Küçük|Büyük|karınca,kedi,fil
Sessiz|Gürültülü|kütüphane,kafe,konser
Eski|Yeni|tarihî çeşme,geçen yılın telefonu,bugün çıkan oyun
Kolay|Zor|çay demlemek,araba sürmek,beyin ameliyatı
Tatlı|Tuzlu|baklava,peynirli poğaça,turşu
Yumuşak|Sert|yastık,ekmek,taş
Hafif|Ağır|tüy,valiz,buzdolabı
Güvenli|Tehlikeli|yatak,bisiklet,yanardağ
Sağlıklı|Sağlıksız|brokoli,makarna,cips
Sıkıcı|Heyecanlı|bekleme salonu,piknik,lunapark
Kısa|Uzun|kibrit,cetvel,köprü
Yakın|Uzak|bakkal,komşu şehir,Ay
Karanlık|Aydınlık|mağara,akşamüstü,güneşli öğle
Doğal|Yapay|orman,park,plastik çiçek
Basit|Karmaşık|kaşık,saat,uçak motoru
Kuru|Islak|çöl,nemli havlu,deniz
Düşük|Yüksek|bodrum,ikinci kat,Everest
Ciddi|Komik|cenaze,toplantı,palyaço
Kötü film|İyi film|tekrar izlemem,idare eder,başyapıt
Az bilinen|Çok bilinen|komşunun kedisi,mahalle bakkalı,Atatürk
Gereksiz|Vazgeçilmez|süs biblosu,şemsiye,su
Çirkin|Güzel|kurbağa,serçe,tavus kuşu
Eğlenceli iş|Angarya|oyun oynamak,yemek yapmak,bulaşık
Kırsal|Kentsel|köy,kasaba,metropol
Erken|Geç|şafak,öğle,gece yarısı
Tembel|Çalışkan|kedi,memur,karınca
Korkak|Cesur|tavşan,köpek,aslan
Sakin|Öfkeli|meditasyon,trafik,kavga
Yaşlı|Genç|dede,anne,bebek
Fakir|Zengin|öğrenci,memur,milyoner
Kirli|Temiz|çamur,kullanılmış tabak,ameliyathane
Zayıf|Güçlü|çiçek,insan,ayı
Geçici|Kalıcı|köpük,boya,dövme
Mutsuz|Mutlu|yağmurlu pazartesi,sıradan gün,bayram sabahı
Romantik|Romantik değil|gün batımı,sinema,vergi dairesi
Sağduyulu|Çılgın|muhasebeci,turist,dublör
Yaz|Kış|karpuz,yağmurluk,kar
Gündüz|Gece|kahvaltı,akşam yemeği,yıldızlar
Kara|Deniz|dağ,kumsal,balina
Sıvı|Katı|su,bal,demir
Organik|Endüstriyel|bahçe domatesi,konserve,fabrika
İçe dönük|Dışa dönük|kitap kurdu,öğretmen,sunucu
Popüler|Az tutulan|futbol,okçuluk,taş dikme
Ev işi|Dış iş|ütü,market,inşaat
Anlamlı|Anlamsız|sevgi,dedikodu,saçmalık
Abartılı|Sade|gelinlik,gömlek,tişört
Klasik|Modern|kervansaray,apartman,gökdelen
Bilim|Sanat|deney,mimari,şiir
Akıllıca|Aptalca|kemer takmak,fal baktırmak,ateşle oynamak
Gerçek|Hayal|ekmek,ejderha masalı,tek boynuzlu at
Tarihî|Güncel|Osmanlı,doksanlar,dünkü haber
Kuzey|Güney|Karadeniz,İç Anadolu,Akdeniz
Yerli|Yabancı|ayran,makarna,suşi
Sabah insanı|Gece kuşu|fırıncı,öğrenci,barmen
Kalabalık|Tenha|metrobüs,park,ıssız ada
Uysal|Vahşi|kuzu,köpek,kurt
Sevimli|Ürkütücü|yavru kedi,yarasa,örümcek
Kibar|Kaba|beyefendi,taksici,holigan
Hijyenik|Pis|eczane,otobüs,çöplük
Pratik|Kullanışsız|cep bıçağı,şemsiye,çikolata çaydanlık
Şehir içi|Uzun yol|bisiklet,tren,uçak
Tanıdık|Yabancı|annem,iş arkadaşı,turist
Nazik hayvan|Yırtıcı hayvan|inek,tilki,köpek balığı
Yumuşak ses|Sert ses|fısıltı,konuşma,davul
Rahat|Rahatsız|koltuk,tabure,çivili yatak
Sevilen sebze|Sevilmeyen sebze|patates,pırasa,bamya
Kahvaltılık|Akşam yemeği|peynir,çorba,kebap
Ekonomik araba|Lüks araba|şehir arabası,aile arabası,limuzin
Az kalori|Çok kalori|salatalık,pilav,baklava
Gizli|Açık|şifre,adres,reklam panosu
Masum|Suçlu|bebek,şüpheli,hırsız
Mütevazı|Kibirli|derviş,müdür,diktatör
Gerçekçi|Hayalci|mühendis,şair,masal yazarı
Az zararlı|Çok zararlı|kahve,şeker,sigara
Eğitici|Eğlendirici|belgesel,yarışma,çizgi film
Kısa süreli|Uzun süreli|hapşırık,film,maraton
Ayık|Uykulu|alarm sesi,öğleden sonra,gece üçü
Taze|Bayat|sıcak ekmek,dünkü pide,geçen haftanın simidi
Acı|Tatlı|biber,portakal,lokum
Kokusuz|Kokulu|su,çay,sarımsak
Düzenli|Dağınık|kütüphane,mutfak,çocuk odası
Sıradan|Olağanüstü|salı günü,doğum günü,güneş tutulması
Kişisel|Toplumsal|günlük,aile,seçim
Mantıklı|Duygusal|matematik,mektup,ağıt
Riskli yatırım|Güvenli yatırım|kumar,borsa,altın
Ağır yemek|Hafif yemek|kelle paça,mantı,cacık
Huzurlu|Stresli|tatil,iş günü,sınav sabahı
Gösterişli|Mütevazı ev|saray,apartman dairesi,çadır
Kolay hayvan bakımı|Zor hayvan bakımı|balık,kedi,at
Sessiz meslek|Gürültülü meslek|kütüphaneci,garson,inşaat işçisi
Herkes yapar|Kimse yapmaz|diş fırçalamak,maraton koşmak,Ay'a gitmek
Unutulmaz|Unutulur|düğün,salı akşamı,dünkü öğle yemeği
Azıcık|Bir sürü|tutam,kâse,kamyon dolusu
İnce|Kalın|iplik,kalem,ağaç gövdesi
Dar|Geniş|sokak,cadde,otoban
Kısa ömürlü|Uzun ömürlü|sinek,köpek,kaplumbağa
Düz|Kıvırcık|ip,dalga,kuzu yünü
Mat|Parlak|kâğıt,boya,elmas
Tek kişilik|Kalabalık|solitaire,satranç,düğün halayı
Yeraltı|Gökyüzü|metro,köprü,uçak
Doğu|Batı|Kars,Ankara,İzmir
Önemsiz|Hayati|toka,anahtar,kalp
Sporcu|Hareketsiz|maratoncu,yürüyüşçü,koltuk patatesi
İyi koku|Kötü koku|gül,ter,lağım
Eski usul|Teknolojik|daktilo,televizyon,akıllı saat
Kalabalık şehir|Küçük kasaba|İstanbul,Eskişehir,köy
Çocuklar sever|Yetişkinler sever|şeker,pizza,kahve
Kısa kelime|Uzun kelime|ev,kalem,gerçekleştirilemeyecek
Güvenilir|Güvenilmez|köpek,kedi,dedikoducu
Bilinen gerçek|Komplo teorisi|dünya yuvarlak,uzaylılar,düz dünya
Kendiliğinden|Planlı|hapşırık,piknik,düğün
Tatlı uyku|Kâbus|bebek uykusu,şekerleme,uçurumdan düşmek
Ödül|Ceza|madalya,uyarı,hapis
Az şekerli|Çok şekerli|sade kahve,meyve suyu,pamuk şeker
Yumuşak iklim|Sert iklim|Antalya,Ankara,Sibirya
Sabırsız|Sabırlı|çocuk,yetişkin,balıkçı
Yalnız|Sosyal|deniz feneri bekçisi,öğretmen,parti organizatörü
Sıradan hediye|Harika hediye|çorap,kitap,araba
Kolay söylenir|Zor söylenir|anne,kelebek,Şemsipaşa pasajı`;

export interface FrekansCift { sol: string; sag: string; kelimeler: [string, string, string] }

export const FREKANS_CIFTLER: FrekansCift[] = HAM.split('\n').map((s) => {
  const [sol, sag, k] = s.split('|');
  const [a, b, c] = k.split(',');
  return { sol, sag, kelimeler: [a, b, c] };
});
