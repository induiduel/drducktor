/**
 * Ateş ve Su — ara sahneler (canlı, konuşan hikâye anlatımı). Hikâye: docs/atessu-hikaye.md.
 *
 * Bir sahne: arka plan + sahnedeki karakterler + sırayla oynanan adımlar. Her adımda bir karakter konuşur;
 * isteğe bağlı ifade ve hareket verir. `rehber` dolu adım, oyuncuya ne yapacağını söyleyen ipucu kartı da gösterir.
 * Saf veri; oynatıcı: components/masa/atessu/AtesSuSahne.tsx.
 */

export type SahneKarakter = 'kor' | 'damla' | 'ducktor' | 'vak' | 'lili' | 'isilti' | 'kuzgun';
export type Ifade = 'normal' | 'mutlu' | 'korku' | 'kizgin' | 'saskin' | 'kahkaha' | 'uzgun';
export type Hareket = 'gir' | 'cik' | 'zipla' | 'titre' | 'yaklas' | 'uzaklas' | 'don';
export type Arka = 'gece' | 'lab' | 'orman' | 'vadi' | 'magara' | 'kapi';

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
  kor: 'Kor', damla: 'Damla', ducktor: 'Dr. Ducktor', vak: 'Vak', lili: 'Kâhin Lili', isilti: 'Işıltı', kuzgun: '???',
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

/** Bölge girişi / çıkışı sahnesi (yoksa null: arayüz düz metni gösterir) */
export const bolgeSahnesi = (bolge: string, an: 'giris' | 'cikis'): Sahne | null => SAHNELER[`${bolge}-${an}`] || null;
