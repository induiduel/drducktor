/**
 * Ateş ve Su — ara sahneler (canlı, konuşan hikâye anlatımı). Hikâye: docs/atessu-hikaye.md.
 *
 * Bir sahne: arka plan + sahnedeki karakterler + sırayla oynanan adımlar. Her adımda bir karakter konuşur;
 * isteğe bağlı ifade ve hareket verir. `rehber` dolu adım, oyuncuya ne yapacağını söyleyen ipucu kartı da gösterir.
 * Saf veri; oynatıcı: components/masa/atessu/AtesSuSahne.tsx.
 */

export type SahneKarakter = 'kor' | 'damla' | 'ducktor' | 'vak' | 'lili' | 'isilti' | 'kuzgun' | 'dalga' | PatronKarakter;
/** Patronlar (çizim: atesSuCanavarCiz; ifade 'kizgin'/'kahkaha' saldırı pozu, 'mutlu' arınmış hâl) */
export type PatronKarakter = 'donukKugu' | 'magmaOrdegi' | 'kondukturGolem';
export const PATRON_KARAKTER: PatronKarakter[] = ['donukKugu', 'magmaOrdegi', 'kondukturGolem'];
export type Ifade = 'normal' | 'mutlu' | 'korku' | 'kizgin' | 'saskin' | 'kahkaha' | 'uzgun';
export type Hareket = 'gir' | 'cik' | 'zipla' | 'titre' | 'yaklas' | 'uzaklas' | 'don';
export type Arka = 'gece' | 'lab' | 'orman' | 'vadi' | 'magara' | 'kapi' | 'deniz';

export interface SahneAdim {
  kim: SahneKarakter;
  metin: string;
  ifade?: Ifade;
  hareket?: Hareket;
  /** oyuncuya yol gösteren kısa ipucu (sahnenin altında kart olarak) */
  rehber?: string;
  /** ekran sarsıntısı (gök gürültüsü, patlama) */
  sars?: boolean;
}

export interface Sahne {
  id: string;
  baslik: string;
  arka: Arka;
  /** sahnede baştan duranlar: x 0–1 (sol–sağ) */
  oyuncular: { kim: SahneKarakter; x: number; yon?: 1 | -1; gizli?: boolean }[];
  adimlar: SahneAdim[];
}

export const KARAKTER_AD: Record<SahneKarakter, string> = {
  kor: 'Kor', damla: 'Damla', ducktor: 'Dr. Ducktor', vak: 'Vak', lili: 'Kâhin Lili', isilti: 'Işıltı', kuzgun: '???', dalga: 'Su Kraliçesi Dalga',
  donukKugu: 'Donuk Kuğu', magmaOrdegi: 'Magma Ördeği', kondukturGolem: 'Kondüktör Golem',
};

export const SAHNELER: Record<string, Sahne> = {
  onsoz: {
    id: 'onsoz', baslik: 'Gece Yarısı Deneyi', arka: 'lab',
    oyuncular: [{ kim: 'ducktor', x: 0.5, yon: 1 }, { kim: 'kor', x: 0.28, gizli: true }, { kim: 'damla', x: 0.72, yon: -1, gizli: true }, { kim: 'vak', x: 0.9, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'ducktor', metin: 'Fırtınalı bir gece… tam simya havası! Yaşam Özü hazır.', ifade: 'kahkaha', sars: true },
      { kim: 'ducktor', metin: 'Bir damla lav… bir damla yağmur… ve bir kaşık yasaklı öz!', ifade: 'mutlu', hareket: 'zipla' },
      { kim: 'kor', metin: 'Neredeyim? Neden her şey bu kadar… sıcak? Aaa, sıcak olan benim!', ifade: 'saskin', hareket: 'gir' },
      { kim: 'damla', metin: 'Ben de buradayım. Sakin ol, kıvılcım. Önce etrafa bakalım.', ifade: 'saskin', hareket: 'gir' },
      { kim: 'ducktor', metin: 'Vak vak vak! Ah, pardon. Ha ha ha! Siz benim ordumun ilk askerlerisiniz!', ifade: 'kahkaha', hareket: 'titre' },
      { kim: 'vak', metin: 'Psst! Kapıyı… kazara açık bıraktım. Kazara! Koşun!', ifade: 'korku', hareket: 'gir' },
      { kim: 'kor', metin: 'Plan mı? Plan şu: koş!', ifade: 'mutlu', hareket: 'cik' },
      { kim: 'damla', metin: 'Bekle beni! Birlikte gitmeliyiz.', hareket: 'cik' },
      { kim: 'ducktor', metin: 'Kaçabilirsiniz ama ben olmadan yaşayamazsınız! Özünüz tükenecek!', ifade: 'kizgin', sars: true },
    ],
  },
  'orman-giris': {
    id: 'orman-giris', baslik: 'Kıvılcım Ormanı', arka: 'orman',
    oyuncular: [{ kim: 'kor', x: 0.3 }, { kim: 'damla', x: 0.45 }, { kim: 'isilti', x: 0.75, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'damla', metin: 'Kaçtık… ama burası karanlık. Hangi yöne gideceğiz?', ifade: 'korku' },
      { kim: 'isilti', metin: 'Bzzzt! Merhaba! Ben Işıltı, bu ormanın ateşböceğiyim. Yolu ben gösteririm!', ifade: 'mutlu', hareket: 'gir' },
      { kim: 'kor', metin: 'Uçan bir kıvılcım mı? Akrabam olabilir!', ifade: 'mutlu', hareket: 'zipla' },
      { kim: 'isilti', metin: 'Dikkat edin: turuncu lav Kor\'a dokunmaz, Damla\'yı söndürür. Mavi su tam tersi.', rehber: 'Kor lavdan, Damla sudan geçer. Yeşil zehirden ikiniz de uzak durun.' },
      { kim: 'isilti', metin: 'Takılırsanız yanınızda uçarım; parladığım yere bakın!', rehber: 'Bölümde Işıltı sizi elmaslara ve kapılara götürür.' },
      { kim: 'damla', metin: 'Tamam. Birlikte, adım adım.', ifade: 'mutlu' },
    ],
  },
  'orman-cikis': {
    id: 'orman-cikis', baslik: 'İlk harita parçası', arka: 'orman',
    oyuncular: [{ kim: 'kor', x: 0.3 }, { kim: 'damla', x: 0.5 }, { kim: 'isilti', x: 0.7, yon: -1 }],
    adimlar: [
      { kim: 'kor', metin: 'Bak! Ağaçta yırtık bir kâğıt var… bir dağ ve bir duman çizgisi!', ifade: 'saskin', hareket: 'zipla' },
      { kim: 'damla', metin: 'Bir harita parçası. Ducktor\'un laboratuvarını gösteriyor olabilir.', ifade: 'normal' },
      { kim: 'isilti', metin: 'Ben ormandan çıkamam ama size bir şey söyleyeyim: Vadide makaralara dikkat!', rehber: 'Sıradaki bölge: Kuru Vadi. Makaralar ve asılı tuzaklar var.' },
      { kim: 'kor', metin: 'Teşekkürler, Işıltı! Seni hiç unutmayacağız!', ifade: 'mutlu', hareket: 'cik' },
    ],
  },
  'vadi-giris': {
    id: 'vadi-giris', baslik: 'Kuru Vadi', arka: 'vadi',
    oyuncular: [{ kim: 'kor', x: 0.25 }, { kim: 'damla', x: 0.4 }, { kim: 'vak', x: 0.85, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'damla', metin: 'Toprak çatlamış… burada biraz kuruyorum.', ifade: 'uzgun' },
      { kim: 'kor', metin: 'Duvarda bir afiş var: "Kayıp deney! Bulana ödül." Bu… biz miyiz?', ifade: 'saskin' },
      { kim: 'vak', metin: '(fısıltı) Afişleri Ducktor astı. Köylüler sizi arıyor. Makaraları kullanın!', ifade: 'korku', hareket: 'gir' },
      { kim: 'vak', metin: 'Biri ağır taşı tablaya koysun, öbürü yukarı çıksın. Ben… ben gitmeliyim!', rehber: 'Makara: bir taraf inince öbürü kalkar. Taşları ve kutuları ağırlık olarak kullanın.', hareket: 'cik' },
      { kim: 'kor', metin: 'Ducktor\'un yardımcısı bize mi yardım ediyor?', ifade: 'saskin' },
    ],
  },
  'vadi-cikis': {
    id: 'vadi-cikis', baslik: 'Kulübedeki parça', arka: 'vadi',
    oyuncular: [{ kim: 'kor', x: 0.35 }, { kim: 'damla', x: 0.55 }],
    adimlar: [
      { kim: 'damla', metin: 'Eski kulübede ikinci parça! Yol dağa doğru kıvrılıyor.', ifade: 'mutlu', hareket: 'zipla' },
      { kim: 'kor', metin: 'Ve bir kuzgun tüyü… mor renkte. Garip.', ifade: 'saskin', rehber: 'Sıradaki bölge: Yankı Mağaraları. Işınlayıcılar ve borular.' },
    ],
  },
  'magara-giris': {
    id: 'magara-giris', baslik: 'Yankı Mağaraları', arka: 'magara',
    oyuncular: [{ kim: 'kor', x: 0.3 }, { kim: 'damla', x: 0.45 }, { kim: 'lili', x: 0.78, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'kor', metin: 'Merhabaaa! …abaaa …baaa. Burası kendini tekrar ediyor!', ifade: 'mutlu' },
      { kim: 'lili', metin: 'Ateş suyu söndürmez, su ateşi boğmaz; ikisi birlikte buhar olur.', ifade: 'normal', hareket: 'gir' },
      { kim: 'damla', metin: 'Siz kimsiniz?', ifade: 'saskin' },
      { kim: 'lili', metin: 'Bir zamanlar Ducktor\'a simya öğreten yaşlı bir kurbağa. Defterini burada düşürmüş.', rehber: 'Simya tezgâhı açıldı! Sandıklardan çıkan malzemelerle haritada iksir yapın.' },
      { kim: 'lili', metin: 'Sarı ışınlayıcılar sizi uzağa taşır. Biri girerken öbürü düğmeyi tutsun.', rehber: 'Işınlayıcı: girdiğin kapıdan eşinden çıkarsın.' },
      { kim: 'kor', metin: 'Bir iksirle canımızı geri kazanabilir miyiz?', ifade: 'saskin' },
      { kim: 'lili', metin: 'Bedelsiz öz yoktur, küçük kıvılcım. Ama paylaşılanı tükenmez.', ifade: 'mutlu', hareket: 'cik' },
    ],
  },
  'magara-cikis': {
    id: 'magara-cikis', baslik: 'Laboratuvarın kapısı', arka: 'kapi',
    oyuncular: [{ kim: 'kor', x: 0.3 }, { kim: 'damla', x: 0.45 }, { kim: 'ducktor', x: 0.8, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'damla', metin: 'Üç parça birleşti… işte laboratuvarın kapısı!', ifade: 'saskin', sars: true },
      { kim: 'ducktor', metin: 'Demek geldiniz. Ama bu kapının ardındaki, sandığınızdan çok daha büyük.', ifade: 'kizgin', hareket: 'gir' },
      { kim: 'kor', metin: 'Birlikteyiz. Korkmuyoruz!', ifade: 'kizgin', hareket: 'yaklas' },
      { kim: 'ducktor', metin: 'Vak vak… göreceğiz.', ifade: 'kahkaha', hareket: 'cik' },
    ],
  },
  /* ---------------- patron sahneleri: arenaya gelişte (`durak-<id>`) ve patron yenilince (`yenik-<id>`) ---------------- */
  'durak-op': {
    id: 'durak-op', baslik: 'Donuk Kuğu', arka: 'orman',
    oyuncular: [{ kim: 'kor', x: 0.22 }, { kim: 'damla', x: 0.36 }, { kim: 'donukKugu', x: 0.78, yon: -1, gizli: true }, { kim: 'ducktor', x: 0.95, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'damla', metin: 'Brrr… ormanın çıkışı buz tuttu. Yazın ortasında buz mu olur?', ifade: 'saskin' },
      { kim: 'donukKugu', metin: 'KİİİİK!', ifade: 'kizgin', hareket: 'gir', sars: true },
      { kim: 'ducktor', metin: 'Size ilk eserimi tanıştırayım: Donuk Kuğu! Kanatları gölleri bile dondurur. Vak vak!', ifade: 'kahkaha', hareket: 'gir' },
      { kim: 'kor', metin: 'Buzsa… ben de ateşim! Ama doğrudan üstüne atlarsam sönerim.', ifade: 'kizgin', hareket: 'yaklas' },
      { kim: 'damla', metin: 'Bak, şurada bir lav gölü var. Sen lavda yüzebilirsin, kuğu yüzemez!', ifade: 'normal',
        rehber: 'Kor lav gölüne girsin: kuğu Kor\'un peşinden lava düşünce kapının geçidi açılır.' },
      { kim: 'ducktor', metin: 'Kuğum asla düşmez! Haydi, yakala onları!', ifade: 'kizgin', hareket: 'cik' },
    ],
  },
  'yenik-op': {
    id: 'yenik-op', baslik: 'Eriyen buz', arka: 'orman',
    oyuncular: [{ kim: 'kor', x: 0.25 }, { kim: 'damla', x: 0.4 }, { kim: 'donukKugu', x: 0.75, yon: -1 }],
    adimlar: [
      { kim: 'donukKugu', metin: 'Kiik… kiik…', ifade: 'mutlu', sars: true },
      { kim: 'damla', metin: 'Buz tacı eriyor. Bak, artık bize kızgın bakmıyor… korkmuş gibi.', ifade: 'saskin', hareket: 'yaklas' },
      { kim: 'kor', metin: 'Ducktor onu da bizim gibi bir şişeden çıkarmış olmalı. O da bir deney.', ifade: 'uzgun' },
      { kim: 'donukKugu', metin: 'Kiik!', ifade: 'mutlu', hareket: 'zipla' },
      { kim: 'damla', metin: 'Git, gölüne dön. Artık kimse seni zorlamayacak.', ifade: 'mutlu' },
      { kim: 'donukKugu', metin: 'Kiik… teşekkür ederim.', ifade: 'mutlu', hareket: 'cik' },
    ],
  },
  'durak-vp': {
    id: 'durak-vp', baslik: 'Magma Ördeği', arka: 'vadi',
    oyuncular: [{ kim: 'kor', x: 0.22 }, { kim: 'damla', x: 0.36 }, { kim: 'magmaOrdegi', x: 0.78, yon: -1, gizli: true }, { kim: 'vak', x: 0.06, gizli: true }],
    adimlar: [
      { kim: 'kor', metin: 'Yer sallanıyor! Bu sefer ben bile sıcak buldum.', ifade: 'korku', sars: true },
      { kim: 'magmaOrdegi', metin: 'VAAAK!', ifade: 'kizgin', hareket: 'gir', sars: true },
      { kim: 'vak', metin: 'Psst! O Magma Ördeği, Ducktor\'un vadi bekçisi. Adım attığı yer lava döner!', ifade: 'korku', hareket: 'gir' },
      { kim: 'damla', metin: 'Lavdan yapılmışsa… suyu hiç sevmez. Ben suda kalırım, o peşimden gelir!', ifade: 'normal', hareket: 'yaklas',
        rehber: 'Damla su havuzunda beklesin: ördek Damla\'nın peşinden suya düşünce kapının geçidi açılır.' },
      { kim: 'vak', metin: 'Dikkat edin… ve bana söylediğimi Ducktor\'a söylemeyin!', ifade: 'korku', hareket: 'cik' },
    ],
  },
  'yenik-vp': {
    id: 'yenik-vp', baslik: 'Sönen magma', arka: 'vadi',
    oyuncular: [{ kim: 'kor', x: 0.25 }, { kim: 'damla', x: 0.4 }, { kim: 'magmaOrdegi', x: 0.75, yon: -1 }],
    adimlar: [
      { kim: 'magmaOrdegi', metin: 'Fısss…', ifade: 'mutlu', sars: true },
      { kim: 'kor', metin: 'Çatlaklarındaki ateş söndü. Artık sadece kocaman, sıcacık bir ördek.', ifade: 'saskin', hareket: 'yaklas' },
      { kim: 'damla', metin: 'Üşüyor gibi. Kor, biraz yanına otur, ısıt onu.', ifade: 'mutlu' },
      { kim: 'magmaOrdegi', metin: 'Vak.', ifade: 'mutlu', hareket: 'zipla' },
      { kim: 'kor', metin: 'Ducktor bu canavarları korkutarak yönetiyor. Biz onu durduracağız.', ifade: 'kizgin' },
    ],
  },
  'durak-mp': {
    id: 'durak-mp', baslik: 'Kondüktör Golem', arka: 'magara',
    oyuncular: [{ kim: 'kor', x: 0.22 }, { kim: 'damla', x: 0.36 }, { kim: 'kondukturGolem', x: 0.78, yon: -1, gizli: true }, { kim: 'ducktor', x: 0.95, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'damla', metin: 'Raylar… mağaranın içinde tren mi var?', ifade: 'saskin' },
      { kim: 'kondukturGolem', metin: 'DÜÜÜT! Biletler lütfen!', ifade: 'kizgin', hareket: 'gir', sars: true },
      { kim: 'ducktor', metin: 'Kondüktör Golem! Kömür ve demir. Ne ateş ne su işler ona. Vak vak vak!', ifade: 'kahkaha', hareket: 'gir' },
      { kim: 'kor', metin: 'Ne ateş ne su… ama yerde bir kapak var, altı zehir dolu!', ifade: 'saskin', hareket: 'yaklas' },
      { kim: 'damla', metin: 'Biri düğmeye basıp kapağı açsın, öbürü golemi kapağın üstüne çeksin. Birlikte!', ifade: 'normal',
        rehber: 'Biriniz düğmede beklesin, öbürü golemi zehir çukurunun kapağına çeksin; kapak açılınca golem düşer.' },
      { kim: 'ducktor', metin: 'Birlikte mi? Ha! Birlik, simyada hiç işe yaramaz!', ifade: 'kizgin', hareket: 'cik' },
    ],
  },
  'yenik-mp': {
    id: 'yenik-mp', baslik: 'Son durak', arka: 'magara',
    oyuncular: [{ kim: 'kor', x: 0.22 }, { kim: 'damla', x: 0.36 }, { kim: 'kondukturGolem', x: 0.66, yon: -1 }, { kim: 'ducktor', x: 0.9, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'kondukturGolem', metin: 'Düt… düt… son durak.', ifade: 'mutlu', sars: true },
      { kim: 'ducktor', metin: 'Olamaz! En güçlü eserim… iki küçük damlaya mı yenildi?', ifade: 'kizgin', hareket: 'gir', sars: true },
      { kim: 'damla', metin: 'Bir kıvılcım ile bir damlaya. Birlikte.', ifade: 'mutlu', hareket: 'yaklas' },
      { kim: 'ducktor', metin: '…Birlik. Lili de hep böyle derdi.', ifade: 'uzgun' },
      { kim: 'ducktor', metin: 'Laboratuvarda görüşürüz! Orada size yardım edecek kimse olmayacak!', ifade: 'kizgin', hareket: 'cik' },
      { kim: 'kor', metin: 'Biz birbirimize yardım ederiz. Hep.', ifade: 'kizgin', hareket: 'zipla' },
    ],
  },
  /* ---------------- durak sahneleri: bir durağa ilk gelişte (anahtar `durak-<id>`) ---------------- */
  'durak-o4': {
    id: 'durak-o4', baslik: 'İki Asansör', arka: 'orman',
    oyuncular: [{ kim: 'kor', x: 0.3 }, { kim: 'damla', x: 0.48 }, { kim: 'isilti', x: 0.72, yon: -1 }],
    adimlar: [
      { kim: 'kor', metin: 'Şu platformlar kendi kendine mi kalkıyor?', ifade: 'saskin' },
      { kim: 'isilti', metin: 'Düğmeye basan kalırsa asansör kalkar. Biri basar, öbürü biner!', ifade: 'mutlu', hareket: 'zipla', rehber: 'Düğme yalnız üstünde biri dururken çalışır. Sırayla birbirinizi taşıyın.' },
      { kim: 'damla', metin: 'Önce ben basayım, sen yukarı çık. Sonra sen beni çek.', ifade: 'normal' },
      { kim: 'kor', metin: 'Takım işi! Bunu sevdim.', ifade: 'mutlu', hareket: 'zipla' },
    ],
  },
  'durak-o5': {
    id: 'durak-o5', baslik: 'Zehir Gölü', arka: 'orman',
    oyuncular: [{ kim: 'kor', x: 0.25 }, { kim: 'damla', x: 0.42 }, { kim: 'ducktor', x: 0.82, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'damla', metin: 'Bu göl yeşil… ve köpürüyor. Burada zehir var.', ifade: 'korku' },
      { kim: 'ducktor', metin: '(radyodan cızırtılı ses) Alo, alo! Deneklerim beni duyuyor mu? Göle hoş geldiniz!', ifade: 'kahkaha', hareket: 'gir', sars: true },
      { kim: 'ducktor', metin: 'Biraz zehir dökmüştüm. Kazara! Vak vak!', ifade: 'kahkaha', hareket: 'titre' },
      { kim: 'kor', metin: 'Hiç komik değil!', ifade: 'kizgin', hareket: 'yaklas' },
      { kim: 'ducktor', metin: 'Bakalım ikiniz birlikte karşıya geçebilecek misiniz…', ifade: 'normal', hareket: 'cik', rehber: 'Yeşil zehir ikinizi de bitirir. Kutuları basamak yapın, birbirinizi bekleyin.' },
    ],
  },
  'kamp-orman': {
    id: 'kamp-orman', baslik: 'Kamp ateşi', arka: 'gece',
    oyuncular: [{ kim: 'kor', x: 0.38 }, { kim: 'damla', x: 0.62, yon: -1 }],
    adimlar: [
      { kim: 'damla', metin: 'Uyuyamıyorum. Ducktor "özünüz tükenecek" demişti… doğru mu acaba?', ifade: 'uzgun' },
      { kim: 'kor', metin: 'Bilmiyorum. Ama sen yanımdayken alevim daha parlak yanıyor. Bunu biliyorum.', ifade: 'normal' },
      { kim: 'damla', metin: 'Garip. Ben de seninleyken daha az soğuk hissediyorum.', ifade: 'mutlu' },
      { kim: 'kor', metin: 'Ateşle su… arkadaş olmamalıydık. Ama işte buradayız!', ifade: 'mutlu', hareket: 'zipla' },
      { kim: 'damla', metin: 'Söz ver: ne olursa olsun birbirimizi bulacağız.', ifade: 'normal', hareket: 'yaklas' },
      { kim: 'kor', metin: 'Söz! Kıvılcım sözü!', ifade: 'mutlu' },
    ],
  },
  'durak-o6': {
    id: 'durak-o6', baslik: 'Vak\'ın ilk mektubu', arka: 'orman',
    oyuncular: [{ kim: 'kor', x: 0.3 }, { kim: 'damla', x: 0.5 }, { kim: 'vak', x: 0.8, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'kor', metin: 'Tahterevallinin dibinde bir zarf var. "Kor ve Damla\'ya" yazıyor!', ifade: 'saskin', hareket: 'zipla' },
      { kim: 'vak', metin: '(mektup) Sevgili kaçaklar, Ducktor her gece kazanının başında birine fısıldıyor. Ama odada kimse yok…', ifade: 'korku', hareket: 'gir' },
      { kim: 'vak', metin: '(mektup) Mor tüyler görürseniz dikkat edin. İmza: V.', hareket: 'cik', rehber: 'Vak\'ın mektuplarını toplayın: hepsi bulununca gizli bir sahne açılır.' },
      { kim: 'damla', metin: 'Mor tüyler… Ormanın kenarında bir tane görmüştüm.', ifade: 'saskin' },
    ],
  },
  'durak-v1': {
    id: 'durak-v1', baslik: 'Makara ve Taş', arka: 'vadi',
    oyuncular: [{ kim: 'kor', x: 0.3 }, { kim: 'damla', x: 0.47 }],
    adimlar: [
      { kim: 'kor', metin: 'Bu taş çok ağır! İtmeye çalışıyorum ama… hıııh!', ifade: 'kizgin', hareket: 'titre' },
      { kim: 'damla', metin: 'İtmek yerine makaraya koyalım. Taş inerken öbür tabla beni yukarı çıkarır.', ifade: 'normal', rehber: 'Ağır taş terazide iki kutu sayılır. Tablaya koyun, karşı tarafa binin.' },
      { kim: 'kor', metin: 'Sen hep düşünüyorsun, ben hep itiyorum. İyi bir takımız!', ifade: 'mutlu' },
    ],
  },
  'durak-v2': {
    id: 'durak-v2', baslik: 'Asılı Tuzaklar', arka: 'vadi',
    oyuncular: [{ kim: 'kor', x: 0.3 }, { kim: 'damla', x: 0.47 }, { kim: 'ducktor', x: 0.82, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'damla', metin: 'Yukarıda kocaman taş blokları sallanıyor…', ifade: 'korku' },
      { kim: 'ducktor', metin: 'Ezici tuzaklarım! Ritmi bozmayın, yoksa… şlak! Ha ha!', ifade: 'kahkaha', hareket: 'gir', sars: true },
      { kim: 'ducktor', metin: 'Hem, kulübedeki parçayı asla bulamayacaksınız.', ifade: 'kizgin', hareket: 'cik' },
      { kim: 'kor', metin: 'Bir parça mı dedi? Demek ki orada bir parça var!', ifade: 'mutlu', hareket: 'zipla', rehber: 'Ezicilerin inip kalkma ritmini izleyin; kalktığında altından koşun.' },
    ],
  },
  'kamp-vadi': {
    id: 'kamp-vadi', baslik: 'Kamp ateşi', arka: 'gece',
    oyuncular: [{ kim: 'kor', x: 0.36 }, { kim: 'damla', x: 0.6, yon: -1 }, { kim: 'vak', x: 0.88, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'kor', metin: 'Damla, bugün az kalsın kuruyordun. Bir daha böyle şeyi tek başına yapma.', ifade: 'uzgun' },
      { kim: 'damla', metin: 'Sen de lava atlamadan önce bana sor. Anlaştık mı?', ifade: 'normal' },
      { kim: 'vak', metin: 'Ş-şey… merhaba. Ateşinize ısınabilir miyim? Ducktor beni dışarıda bıraktı.', ifade: 'korku', hareket: 'gir' },
      { kim: 'damla', metin: 'Gel otur, Vak. Neden ona yardım ediyorsun?', ifade: 'saskin' },
      { kim: 'vak', metin: 'Eskiden iyi biriydi. Kardeşini kaybettikten sonra değişti. Gece kazanla konuşuyor…', ifade: 'uzgun' },
      { kim: 'vak', metin: 'Ben gitmeliyim! Beni görmediniz!', ifade: 'korku', hareket: 'cik' },
    ],
  },
  'durak-v3': {
    id: 'durak-v3', baslik: 'Rüzgâr Sandığı', arka: 'vadi',
    oyuncular: [{ kim: 'kor', x: 0.32 }, { kim: 'damla', x: 0.5 }],
    adimlar: [
      { kim: 'damla', metin: 'Rüzgâr bu sandığı kayalara sıkıştırmış. İçinde bir şey parlıyor.', ifade: 'saskin' },
      { kim: 'kor', metin: 'Gümüş bir sandık! Bunu açmak için ikimiz gerekiyoruz.', ifade: 'mutlu', hareket: 'zipla', rehber: 'Gümüş sandıklardan nadir malzeme ve iksir çıkabilir. Yonca bulursanız sandık bir kat iyileşir.' },
    ],
  },
  'durak-m1': {
    id: 'durak-m1', baslik: 'Işınlayıcı', arka: 'magara',
    oyuncular: [{ kim: 'kor', x: 0.28 }, { kim: 'damla', x: 0.45 }],
    adimlar: [
      { kim: 'kor', metin: 'Bu sarı halkaya girersem ne olur?', ifade: 'saskin' },
      { kim: 'damla', metin: 'Dur! Önce ben deneyeyim… Vay! Mağaranın öbür ucundayım!', ifade: 'saskin', hareket: 'uzaklas' },
      { kim: 'kor', metin: 'Bekle beni! Yalnız bırakma!', ifade: 'korku', hareket: 'zipla', rehber: 'Aynı renkteki iki ışınlayıcı birbirine bağlıdır. Birinden girip öbüründen çıkarsınız.' },
    ],
  },
  'durak-m3': {
    id: 'durak-m3', baslik: 'Boru, Sal ve Böcek', arka: 'magara',
    oyuncular: [{ kim: 'kor', x: 0.3 }, { kim: 'damla', x: 0.47 }, { kim: 'lili', x: 0.8, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'damla', metin: 'İleride bir şey kıpırdıyor… kocaman bir böcek!', ifade: 'korku', hareket: 'titre' },
      { kim: 'lili', metin: 'Korkmayın. O da Ducktor\'un kazanından çıktı. Yalnızca korkmuş.', ifade: 'normal', hareket: 'gir' },
      { kim: 'lili', metin: 'Üstüne zıplarsanız sersemler. Ona dokunmayın ama: dokunanı yakar.', rehber: 'Böceğin yanından değil, üstünden geçin. Boru lavı söndürür, sandık suda yüzer.' },
      { kim: 'kor', metin: 'Bir gün onu da kurtarabilir miyiz?', ifade: 'uzgun' },
      { kim: 'lili', metin: 'Arınma iksiriyle… belki. Ama o tarif henüz size göre değil.', ifade: 'mutlu', hareket: 'cik' },
    ],
  },
  'durak-m5': {
    id: 'durak-m5', baslik: 'Çatlak Mağara', arka: 'magara',
    oyuncular: [{ kim: 'kor', x: 0.42 }, { kim: 'damla', x: 0.56 }, { kim: 'ducktor', x: 0.88, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'damla', metin: 'Duydun mu? Yerin altından bir gümbürtü geliyor…', ifade: 'korku' },
      { kim: 'ducktor', metin: '(yankılanan ses) Birlikte güçlüsünüz, öyle mi? Bakalım ayrıyken ne yapacaksınız!', ifade: 'kahkaha', hareket: 'gir', sars: true },
      { kim: 'kor', metin: 'Yer yarılıyor! Damla, elimi tut!', ifade: 'korku', hareket: 'uzaklas', sars: true },
      { kim: 'damla', metin: 'Kor! Aramıza bir duvar çıktı!', ifade: 'korku', hareket: 'uzaklas' },
      { kim: 'ducktor', metin: 'Aynı özden doğdunuz. Ayrı kaldıkça özünüz söner… tik tak, vak vak!', ifade: 'kahkaha', hareket: 'cik' },
      { kim: 'kor', metin: 'Duvarın içinden sesini duyuyorum. Sen benim kapımı aç, ben seninkini!', ifade: 'kizgin', rehber: 'Ayrı düşme: üstteki bağ çubuğu siz uzakken azalır, yakınken dolar. Biterse ikiniz de düşersiniz. Bağ İksiri azalmayı yavaşlatır.' },
      { kim: 'damla', metin: 'Yukarıda buluşalım. Söz vermiştik, hatırladın mı?', ifade: 'mutlu' },
    ],
  },
  'durak-v4': {
    id: 'durak-v4', baslik: 'Yarık Vadi', arka: 'vadi',
    oyuncular: [{ kim: 'kor', x: 0.4 }, { kim: 'damla', x: 0.55 }, { kim: 'vak', x: 0.88, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'kor', metin: 'Toprak titriyor… vadi ortadan ikiye ayrılıyor!', ifade: 'korku', sars: true, hareket: 'uzaklas' },
      { kim: 'damla', metin: 'Kor! Yarığın öbür yanında kaldım!', ifade: 'korku', hareket: 'uzaklas' },
      { kim: 'vak', metin: 'Bu Ducktor\'un deprem iksiri! Aranızda nöbet düğmeleri var: biri basılı tutarken öbürü geçer!', ifade: 'korku', hareket: 'gir' },
      { kim: 'vak', metin: 'Düğmeyi bırakırsanız kapak yeniden kapanır. Birbirinizi bekleyin!', hareket: 'cik', rehber: 'Düğme yalnız üstünde dururken çalışır. Kor aşağıda basılı tutsun, Damla tırmansın; sonra Damla yukarıdaki düğmeye bassın.' },
      { kim: 'kor', metin: 'Sen tırman, ben buradayım. Bağımız kopmadan yetiş!', ifade: 'kizgin' },
    ],
  },
  'durak-m6': {
    id: 'durak-m6', baslik: 'Ayna Kuyusu', arka: 'magara',
    oyuncular: [{ kim: 'kor', x: 0.3 }, { kim: 'damla', x: 0.7, yon: -1 }, { kim: 'lili', x: 0.5, gizli: true }],
    adimlar: [
      { kim: 'damla', metin: 'Yine ayrıldık… ama bak, iki yanda da aynı sarı halka var.', ifade: 'saskin' },
      { kim: 'lili', metin: 'Ayna kuyusu. Bir yandan giren öbür yandan çıkar. Ama dikkat: orada senin olmayan sular var.', ifade: 'normal', hareket: 'gir' },
      { kim: 'kor', metin: 'Yani Damla\'nın tarafına geçersem lav yerine suyla mı karşılaşırım? Brr.', ifade: 'korku' },
      { kim: 'lili', metin: 'Yer değiştirin, birbirinizin yolunu açın. Bağ, adım adım değil, kalp kalbe kurulur.', hareket: 'cik', rehber: 'Işınlayıcı sizi öbür yarıya taşır. Kendi sıvınız olmayan havuzlardan atlayın; bağ çubuğuna göz kulak olun.' },
    ],
  },
  'durak-o1': {
    id: 'durak-o1', baslik: 'İlk adımlar', arka: 'orman',
    oyuncular: [{ kim: 'kor', x: 0.35 }, { kim: 'damla', x: 0.5 }, { kim: 'isilti', x: 0.75, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'kor', metin: 'Ayaklarım kendiliğinden kıvılcım saçıyor! Bu orman ne kadar büyük…', ifade: 'saskin' },
      { kim: 'isilti', metin: 'Önce yürümeyi, zıplamayı öğrenin. Ben her köşede bekleyeceğim!', hareket: 'gir', ifade: 'mutlu', rehber: 'Kor: W A D · Damla: ok tuşları. Tablette ekrandaki düğmeler.' },
      { kim: 'damla', metin: 'Kapılarımız en yukarıda. Hadi, ilk tırmanış!', ifade: 'mutlu', hareket: 'zipla' },
    ],
  },
  'durak-o2': {
    id: 'durak-o2', baslik: 'Nöbetçi Düğmeler', arka: 'orman',
    oyuncular: [{ kim: 'kor', x: 0.35 }, { kim: 'damla', x: 0.5 }],
    adimlar: [
      { kim: 'damla', metin: 'Şu taş kapı yalnız biri düğmede dururken açılıyor.', ifade: 'saskin' },
      { kim: 'kor', metin: 'O zaman nöbet bende! Sen geç, sonra yer değiştiririz.', ifade: 'mutlu', rehber: 'Düğme bırakılınca geçit kapanır. Birbirinizi bekleyin.' },
    ],
  },
  'durak-o3': {
    id: 'durak-o3', baslik: 'Kutu Basamak', arka: 'orman',
    oyuncular: [{ kim: 'kor', x: 0.35 }, { kim: 'damla', x: 0.5 }, { kim: 'isilti', x: 0.75, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'kor', metin: 'Bu duvar çok yüksek! Zıplasam da yetmiyor.', ifade: 'kizgin', hareket: 'zipla' },
      { kim: 'isilti', metin: 'Yanındaki kutuyu it! Kutular basamak olur.', hareket: 'gir', rehber: 'Kutuyu duvarın dibine itin, üstüne çıkıp atlayın. Kollar geçitleri kalıcı açar.' },
      { kim: 'damla', metin: 'İlk sandığımız da burada bir yerde!', ifade: 'mutlu' },
    ],
  },
  'durak-o7': {
    id: 'durak-o7', baslik: 'Merdiven, Sarmaşık ve Testi', arka: 'orman',
    oyuncular: [{ kim: 'kor', x: 0.35 }, { kim: 'damla', x: 0.5 }, { kim: 'lili', x: 0.8, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'lili', metin: 'Ateşini top gibi fırlatabilirsin, küçük kıvılcım. Damla da suyunu.', hareket: 'gir' },
      { kim: 'kor', metin: 'Ben mi? Fırlatmak mı? Harika!', ifade: 'mutlu', hareket: 'zipla', rehber: 'Kor ateş topuyla böcek ve sarmaşık yakar; Damla su topuyla testiyi doldurur. Dolu testi ağır düğmeye basar.' },
      { kim: 'damla', metin: 'Testiyi dolduralım, ağır düğme ancak böyle iner.', ifade: 'normal' },
    ],
  },
  'durak-o8': {
    id: 'durak-o8', baslik: 'Ateşböceği Patikası', arka: 'orman',
    oyuncular: [{ kim: 'kor', x: 0.35 }, { kim: 'damla', x: 0.5 }, { kim: 'isilti', x: 0.75, yon: -1 }],
    adimlar: [
      { kim: 'isilti', metin: 'Burası benim evim! Akrabalarım yolu aydınlatır, siz de zikzak tırmanın.', ifade: 'mutlu' },
      { kim: 'damla', metin: 'Her basamakta başka bir havuz var…', ifade: 'korku', rehber: 'Kendi sıvınızda yürüyün; öbürünün sıvısından ve zehirden atlayın.' },
      { kim: 'kor', metin: 'Sen benim lavımdan atla, ben senin suyundan. Anlaştık!', ifade: 'mutlu' },
    ],
  },
  'durak-o9': {
    id: 'durak-o9', baslik: 'Sandık Nöbetçi', arka: 'orman',
    oyuncular: [{ kim: 'kor', x: 0.35 }, { kim: 'damla', x: 0.5 }],
    adimlar: [
      { kim: 'kor', metin: 'Yine düğme nöbeti mi? Ben beklemekten sıkıldım!', ifade: 'kizgin' },
      { kim: 'damla', metin: 'Bekleme o zaman. Sandığı düğmeye it, nöbeti o tutsun.', ifade: 'mutlu', rehber: 'Kutu ya da sandık düğmenin üstünde kaldıkça geçit açık kalır.' },
    ],
  },
  'durak-o10': {
    id: 'durak-o10', baslik: 'Sal ve Asansör', arka: 'orman',
    oyuncular: [{ kim: 'kor', x: 0.35 }, { kim: 'damla', x: 0.5 }, { kim: 'vak', x: 0.85, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'vak', metin: '(fısıltı) Gölün öbür yanında tek kişilik bir asansör var. Ducktor kendine yapmış!', hareket: 'gir', ifade: 'korku' },
      { kim: 'vak', metin: 'Salla geçin, sonra asansöre sırayla binin.', hareket: 'cik', rehber: 'Sal ikinizi birden taşır; asansör tek kişilik. Biri çıksın, asansör dönünce öbürü binsin.' },
      { kim: 'kor', metin: 'Vak bize hep yardım ediyor… ama neden saklanıyor?', ifade: 'saskin' },
    ],
  },
  'kamp-magara': {
    id: 'kamp-magara', baslik: 'Kamp ateşi', arka: 'gece',
    oyuncular: [{ kim: 'kor', x: 0.36 }, { kim: 'damla', x: 0.6, yon: -1 }, { kim: 'lili', x: 0.86, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'damla', metin: 'Mağarada yıldız yok. Ama senin alevin yetiyor.', ifade: 'mutlu' },
      { kim: 'kor', metin: 'Lili, Ducktor neden bizi yarattı?', ifade: 'uzgun' },
      { kim: 'lili', metin: 'Kaybettiği birini geri getirmek için. Ama Yaşam Özü kimseyi geri getirmez; yalnızca yeni bir şey doğurur.', hareket: 'gir' },
      { kim: 'damla', metin: 'Yani biz… onun yanlışlıkla yaptığı bir iyilik miyiz?', ifade: 'saskin' },
      { kim: 'lili', metin: 'Bedelsiz öz yoktur. Ama sizinki paylaşıldı; o yüzden tükenmez.', ifade: 'mutlu' },
    ],
  },
  'durak-m2': {
    id: 'durak-m2', baslik: 'Yankı Hazinesi', arka: 'magara',
    oyuncular: [{ kim: 'kor', x: 0.35 }, { kim: 'damla', x: 0.5 }],
    adimlar: [
      { kim: 'kor', metin: 'Hazineeeee… zineee… neee! Mağara bile heyecanlı!', ifade: 'mutlu', hareket: 'zipla' },
      { kim: 'damla', metin: 'Altın bir sandık! Ama yolu dikenli. Yavaş ve birlikte.', ifade: 'normal', rehber: 'Altın sandıktan kesin can çıkar. Yonca bulursanız sandık daha da iyileşir.' },
    ],
  },
  'durak-v5': {
    id: 'durak-v5', baslik: 'Yay Basamakları', arka: 'vadi',
    oyuncular: [{ kim: 'kor', x: 0.35 }, { kim: 'damla', x: 0.5 }],
    adimlar: [
      { kim: 'kor', metin: 'Yay! Üstüne basınca uçuyormuşum! Vuuu!', ifade: 'mutlu', hareket: 'zipla' },
      { kim: 'damla', metin: 'Havadayken yön ver, çıkıntıya kon. Uçup gitme!', ifade: 'korku', rehber: 'Yay sizi fırlatır; havadayken sola/sağa yönelip çıkıntıya inin.' },
    ],
  },
  'durak-v6': {
    id: 'durak-v6', baslik: 'Kol Takası', arka: 'vadi',
    oyuncular: [{ kim: 'kor', x: 0.35 }, { kim: 'damla', x: 0.5 }],
    adimlar: [
      { kim: 'damla', metin: 'Düğme geçidi açıyor, arkadaki kol da açık tutuyor. Akıllıca.', ifade: 'saskin' },
      { kim: 'kor', metin: 'Ben düğmeye basayım, sen kolu it. Sonra beni beklersin, değil mi?', ifade: 'normal', rehber: 'Biri düğmede beklerken öbürü geçip arkadaki kolu itsin: geçit kalıcı açılır.' },
      { kim: 'damla', metin: 'Her zaman.', ifade: 'mutlu' },
    ],
  },
  'durak-v7': {
    id: 'durak-v7', baslik: 'Çöken Köprü', arka: 'vadi',
    oyuncular: [{ kim: 'kor', x: 0.3 }, { kim: 'damla', x: 0.45 }, { kim: 'ducktor', x: 0.86, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'ducktor', metin: '(megafon) Bu köprüyü ben yaptım. Çok sağlam! …Değil. Vak vak!', hareket: 'gir', ifade: 'kahkaha', sars: true },
      { kim: 'kor', metin: 'Tahtalar titriyor! Durmadan koşmalıyız!', ifade: 'korku', rehber: 'Sarı tahtalar basınca düşer: tahtadan tahtaya durmadan atlayın. Düşen tahta bir süre sonra geri gelir.' },
      { kim: 'ducktor', metin: 'Düşerseniz… beni hatırlayın!', hareket: 'cik', ifade: 'kahkaha' },
    ],
  },
  'durak-v8': {
    id: 'durak-v8', baslik: 'Rüzgâr Bacası', arka: 'vadi',
    oyuncular: [{ kim: 'kor', x: 0.35 }, { kim: 'damla', x: 0.5 }],
    adimlar: [
      { kim: 'damla', metin: 'Yerden sıcak rüzgâr yükseliyor. Tüy gibi taşır bizi!', ifade: 'mutlu' },
      { kim: 'kor', metin: 'Ama tepede bir kapak var. Biri aşağıda basmalı.', ifade: 'saskin', rehber: 'Biri düğmede beklerken öbürü rüzgârla yükselip yukarıdaki kolu itsin: kapak açık kalır.' },
    ],
  },
  'durak-v9': {
    id: 'durak-v9', baslik: 'Böcek Yuvası', arka: 'vadi',
    oyuncular: [{ kim: 'kor', x: 0.35 }, { kim: 'damla', x: 0.5 }, { kim: 'lili', x: 0.85, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'damla', metin: 'Her yer böcek dolu! Bunlar da mı Ducktor’un?', ifade: 'korku', hareket: 'titre' },
      { kim: 'lili', metin: 'Kazanından kaçan kıvılcımlar. Kor, ateş topun onları sakinleştirir.', hareket: 'gir', rehber: 'Kor ateş topuyla böcekleri yakar. Anahtarı alan kapıların önündeki geçidi açar.' },
      { kim: 'kor', metin: 'Sakinleştirmek… tamam. Nazikçe ateş!', ifade: 'mutlu' },
    ],
  },
  'durak-v10': {
    id: 'durak-v10', baslik: 'Vadi Kapısı', arka: 'vadi',
    oyuncular: [{ kim: 'kor', x: 0.35 }, { kim: 'damla', x: 0.5 }, { kim: 'vak', x: 0.85, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'vak', metin: 'Bu kapıdan sonra dağlar başlıyor. Mağaralar… Ducktor oralarda bir şey saklıyor.', hareket: 'gir', ifade: 'korku' },
      { kim: 'vak', metin: 'Sal tek kişilik. Sırayla!', hareket: 'cik', rehber: 'Sandığı düğmeye itin, geçit açılır. Sal bir seferde bir kişi taşır.' },
      { kim: 'damla', metin: 'Teşekkürler, Vak. Bir gün sana da biz yardım edeceğiz.', ifade: 'mutlu' },
    ],
  },
  'durak-v11': {
    id: 'durak-v11', baslik: 'Ayna Vadisi', arka: 'vadi',
    oyuncular: [{ kim: 'kor', x: 0.3 }, { kim: 'damla', x: 0.7, yon: -1 }],
    adimlar: [
      { kim: 'kor', metin: 'Vadi tam ortadan ikiye bölünmüş, bir ayna gibi!', ifade: 'saskin' },
      { kim: 'damla', metin: 'Sen benim yansımam gibisin. Aynı adımlar, ters yönler.', ifade: 'mutlu', rehber: 'Kor sol yandan, Damla sağ yandan tırmansın; tepede buluşun.' },
      { kim: 'kor', metin: 'Tepede görüşürüz, yansıma!', ifade: 'mutlu', hareket: 'zipla' },
    ],
  },
  'durak-m4': {
    id: 'durak-m4', baslik: 'Laboratuvar Kapısı', arka: 'kapi',
    oyuncular: [{ kim: 'kor', x: 0.3 }, { kim: 'damla', x: 0.47 }, { kim: 'vak', x: 0.85, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'kor', metin: 'İşte o kapı. Arkasında Ducktor var.', ifade: 'kizgin' },
      { kim: 'vak', metin: 'Durun! İçeride kazanlar kaynıyor. Kor\'un ateşi lazım, Damla\'nın suyu da!', ifade: 'korku', hareket: 'gir' },
      { kim: 'vak', metin: 'Biriniz düğmeyi tutarken öbürü geçsin. Ayrı düşmeyin… lütfen.', ifade: 'uzgun', hareket: 'cik', rehber: 'Son bölüm: önceki bütün düzenekler birlikte. Acele etmeyin, birbirinizi bekleyin.' },
      { kim: 'damla', metin: 'Hazır mısın, kıvılcım?', ifade: 'normal' },
      { kim: 'kor', metin: 'Seninle her zaman.', ifade: 'mutlu', hareket: 'yaklas' },
    ],
  },

  /* ---------------- olay sahneleri: ilk kez olunca ---------------- */
  'ilk-yonca': {
    id: 'ilk-yonca', baslik: 'Şans yoncası', arka: 'orman',
    oyuncular: [{ kim: 'kor', x: 0.32 }, { kim: 'damla', x: 0.5 }, { kim: 'isilti', x: 0.75, yon: -1 }],
    adimlar: [
      { kim: 'kor', metin: 'Dört yapraklı bir yonca! Bu şans getirir mi?', ifade: 'mutlu', hareket: 'zipla' },
      { kim: 'isilti', metin: 'Getirir! Yonca bulduğunuz bölümde sandıklar daha cömert olur.', ifade: 'mutlu', rehber: 'Yonca bulunan bölümde sandık bir kat iyileşir: tahta → gümüş → altın.' },
      { kim: 'damla', metin: 'Lili\'nin tarifinde de yonca vardı: Bağ İksiri!', ifade: 'saskin', rehber: 'Bağ İksiri: Kor Tozu + Çiy Damlası + Yonca. Ayrı düştüğünüzde bağınız daha geç kopar.' },
    ],
  },
  'ilk-sandik': {
    id: 'ilk-sandik', baslik: 'İlk sandık', arka: 'orman',
    oyuncular: [{ kim: 'kor', x: 0.3 }, { kim: 'damla', x: 0.47 }, { kim: 'isilti', x: 0.72, yon: -1 }],
    adimlar: [
      { kim: 'damla', metin: 'Kapağı gıcırdadı… içinde para ve tuhaf taşlar var!', ifade: 'saskin', hareket: 'zipla' },
      { kim: 'isilti', metin: 'Sandıklar yan yollarda saklanır. Ne kadar uzağa giderseniz içleri o kadar zengin olur.', ifade: 'mutlu', rehber: 'Sandık durağı ilk bitirişte açılır: para, bazen can ve simya malzemesi çıkar.' },
      { kim: 'kor', metin: 'O zaman hiçbir yan yolu atlamıyoruz!', ifade: 'kahkaha' },
    ],
  },
  'ilk-parca': {
    id: 'ilk-parca', baslik: 'Harita parçası', arka: 'gece',
    oyuncular: [{ kim: 'kor', x: 0.3 }, { kim: 'damla', x: 0.48 }, { kim: 'vak', x: 0.75, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'kor', metin: 'Sandığın dibinde katlanmış bir kâğıt var… üstünde laboratuvarın bacası çizili!', ifade: 'saskin' },
      { kim: 'vak', metin: 'Vak! O parça profesörün haritasından. Hepsini bulan, sisin ardını görür.', ifade: 'mutlu', hareket: 'gir' },
      { kim: 'damla', metin: 'Her parça haritadaki sisi biraz daha kaldırıyor. Toplayalım!', ifade: 'mutlu', rehber: 'Harita parçaları haritanın köşesindeki sisi açar; sayaç üst göstergede.' },
    ],
  },
  'ilk-tezgah': {
    id: 'ilk-tezgah', baslik: 'Simya tezgâhı', arka: 'magara',
    oyuncular: [{ kim: 'kor', x: 0.3 }, { kim: 'damla', x: 0.47 }, { kim: 'lili', x: 0.75, yon: -1 }],
    adimlar: [
      { kim: 'lili', metin: 'Sandıktan simya malzemesi çıktı! Gelin, size kazanı göstereyim.', ifade: 'mutlu' },
      { kim: 'lili', metin: 'Biri malzemeyi koyar, öbürü karıştırır. Simya da sizin gibi: iki kişilik.', rehber: 'Haritada "Simya tezgâhı" bölümünden malzemesi yeten tarifi karıştırın.' },
      { kim: 'kor', metin: 'Ruh Kıvılcımı… Kor Tozu üç tane, Çiy Damlası bir tane. Kolaymış!', ifade: 'mutlu' },
      { kim: 'lili', metin: 'Unutmayın: bedelsiz öz yoktur. Her iksir bir şey alır.', ifade: 'normal' },
    ],
  },

  // ---------------------------------------------------------------- Diyar IV — Derinlerin Krallığı (bölge 31–40) ----------------------------------------------------------------
  'kiyi-giris': {
    id: 'kiyi-giris', baslik: 'Diyar IV: Derinlerin Krallığı', arka: 'deniz',
    oyuncular: [{ kim: 'kor', x: 0.25 }, { kim: 'damla', x: 0.42 }, { kim: 'vak', x: 0.78, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'damla', metin: 'Laboratuvarın ardında bir kıyı… Bu tuz kokusunu tanıyorum. Ben buradan geldim, Kor.', ifade: 'saskin' },
      { kim: 'kor', metin: 'Deniz mi? Burası bana hiç iyi gelmiyor. Alevim şimdiden titriyor.', ifade: 'korku', hareket: 'titre' },
      { kim: 'vak', metin: 'Vak! Size yetiştim. Yolda çok şey oldu: kazan patladı, öz parçaları dünyaya saçıldı…', ifade: 'korku', hareket: 'gir' },
      { kim: 'vak', metin: 'Ama bir şey biliyorum: Damla\'nın özü derinlerden geliyor. Kraliçe Dalga orada hüküm sürüyor.', ifade: 'normal' },
      { kim: 'damla', metin: 'O zaman inmeliyiz. Ama Kor\'u suya sokmadan.', ifade: 'normal', rehber: 'Kıyı Mağaraları: gelgit havzaları yavaşça dolup boşalır. Su tepedeyken Kor girerse söner; Damla her an geçer.' },
      { kim: 'kor', metin: 'Plan şu: su çekilince koş. Bu sefer gerçekten bir plan!', ifade: 'mutlu', hareket: 'zipla' },
    ],
  },
  'durak-k3': {
    id: 'durak-k3', baslik: 'Nöbetçi Kaya', arka: 'deniz',
    oyuncular: [{ kim: 'kor', x: 0.3 }, { kim: 'damla', x: 0.48 }],
    adimlar: [
      { kim: 'damla', metin: 'Geçit bir düğmeye bağlı, düğme de havzanın dibinde. Ben suda beklerim.', ifade: 'normal', rehber: 'Damla havzadaki düğmede beklesin; Kor su çekilince geçitten geçip öbür düğmeyi tutsun.' },
      { kim: 'kor', metin: 'Sen suyun dibinde, ben kenarında. Hep böyle mi olacak?', ifade: 'uzgun' },
      { kim: 'damla', metin: 'Hep birlikte olacak. Hadi.', ifade: 'mutlu' },
    ],
  },
  'kiyi-cikis': {
    id: 'kiyi-cikis', baslik: 'Mercan kokan akıntı', arka: 'deniz',
    oyuncular: [{ kim: 'kor', x: 0.28 }, { kim: 'damla', x: 0.45 }, { kim: 'dalga', x: 0.8, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'dalga', metin: 'Kızım… Yağmurla göğe çıkan damlam. Sonunda eve döndün.', ifade: 'mutlu', hareket: 'gir' },
      { kim: 'damla', metin: 'Sen… beni tanıyor musun?', ifade: 'saskin' },
      { kim: 'dalga', metin: 'Bütün sular benim çocuğumdur. Ama o ateş parçası krallığıma giremez.', ifade: 'kizgin' },
      { kim: 'kor', metin: 'Ateş parçası değilim, adım Kor! Ve Damla\'yı bırakmam.', ifade: 'kizgin', hareket: 'zipla' },
      { kim: 'dalga', metin: 'Göreceğiz. Mercan Bahçem seni nefessiz bırakır, küçük kıvılcım.', ifade: 'normal', hareket: 'cik' },
    ],
  },
  'mercan-giris': {
    id: 'mercan-giris', baslik: 'Mercan Bahçesi', arka: 'deniz',
    oyuncular: [{ kim: 'kor', x: 0.3 }, { kim: 'damla', x: 0.47 }, { kim: 'isilti', x: 0.75, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'kor', metin: 'Burada her yer su. Adım atsam sönerim.', ifade: 'korku', hareket: 'titre' },
      { kim: 'isilti', metin: 'Bzzt! Kabarcığımın içinde buraya kadar geldim. Mercanlar hava üfler, görüyor musunuz?', ifade: 'mutlu', hareket: 'gir' },
      { kim: 'isilti', metin: 'Bir kabarcığa değ, Kor: seni sarar ve su sana dokunamaz. Ama hava biter!', rehber: 'Hava kabarcığı: Kor değince içine girer; kabarcık yanıp sönmeye başlayınca hava bitmek üzeredir. Bir sonrakine yetişin.' },
      { kim: 'damla', metin: 'Ben önden gider, kabarcıkları gösteririm.', ifade: 'normal' },
    ],
  },
  'mercan-cikis': {
    id: 'mercan-cikis', baslik: 'Kraliçenin teklifi', arka: 'deniz',
    oyuncular: [{ kim: 'kor', x: 0.22 }, { kim: 'damla', x: 0.45 }, { kim: 'dalga', x: 0.78, yon: -1 }],
    adimlar: [
      { kim: 'dalga', metin: 'Damla, burada kal. İnci Sarayı\'nda hiçbir şey seni buharlaştıramaz.', ifade: 'mutlu' },
      { kim: 'damla', metin: 'Peki Kor? O burada bir saat bile dayanamaz.', ifade: 'uzgun' },
      { kim: 'dalga', metin: 'Ateş ile su birlikte olmaz. Ondan uzaklaştıkça hafifleyeceksin.', ifade: 'normal' },
      { kim: 'kor', metin: 'Biz aynı şişeden doğduk. Ayrılınca ikimiz de sönüyoruz!', ifade: 'kizgin', hareket: 'yaklas' },
      { kim: 'damla', metin: 'Saraya geleceğim, Kraliçe. Ama Kor\'la birlikte.', ifade: 'kizgin', rehber: 'Diyar IV\'ün devamı (Batık Gemi, İnci Sarayı, Dalga\'nın Tahtı) yakında.' },
    ],
  },

  son: {
    id: 'son', baslik: 'Laboratuvar susuyor', arka: 'lab',
    oyuncular: [{ kim: 'kor', x: 0.3 }, { kim: 'damla', x: 0.45 }, { kim: 'ducktor', x: 0.75, yon: -1 }, { kim: 'kuzgun', x: 0.92, yon: -1, gizli: true }],
    adimlar: [
      { kim: 'ducktor', metin: 'Kazanlar söndü… Ben yalnızca bir çıraktım. Kazanı bana o verdi.', ifade: 'uzgun' },
      { kim: 'damla', metin: 'Kim?', ifade: 'saskin' },
      { kim: 'kuzgun', metin: 'Kraa… Yedi öz dağıldı. Oyun daha yeni başlıyor.', hareket: 'gir', sars: true },
      { kim: 'kor', metin: 'Nereye giderse gitsin, onu buluruz. Birlikte.', ifade: 'kizgin', hareket: 'zipla' },
    ],
  },
};

/** Durağa ilk gelişte oynanan sahne */
export const durakSahnesi = (durak: string): Sahne | null => SAHNELER[`durak-${durak}`] || null;
/** Patron yenilince (durağı ilk bitirişte) oynanan sahne */
export const yenikSahnesi = (durak: string): Sahne | null => SAHNELER[`yenik-${durak}`] || null;
/** Bölgenin ortasındaki kamp ateşi sahnesi: bölgenin ilk yarısı bitince */
export const kampSahnesi = (bolge: string): Sahne | null => SAHNELER[`kamp-${bolge}`] || null;

/** Bölge girişi / çıkışı sahnesi (yoksa null: arayüz düz metni gösterir) */
export const bolgeSahnesi = (bolge: string, an: 'giris' | 'cikis'): Sahne | null => SAHNELER[`${bolge}-${an}`] || null;
