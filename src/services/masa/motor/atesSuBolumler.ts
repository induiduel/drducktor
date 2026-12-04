/**
 * Ateş ve Su bölümleri (özgün; 24×14 kare). Harf anlamları:
 *   #  duvar · boşluk hava · L lav · W su · Z zehir (sıvı yüzeyi karenin 0,3 altında)
 *   a/s  Kor (ateş) ve Damla (su) başlangıcı · A/S  Kor'un ve Damla'nın kapısı · r/b  Kor'un (kırmızı) ve Damla'nın (mavi) elması
 *   k  itilebilir kutu · T  ağır taş (yavaş itilir, terazide 2 sayılır)
 * Nesneler: düğme ve kol bir `hedef`i etkin yapar; geçit (gecitler) hedef etkinken açılır (`ters`: etkinken kapanır);
 * dus: üstüne basılınca düşen tahta · diken: alt yüzü dikenli (değen biter; çoğu zaman oto ile inip kalkan ezici).
 * platform hedef etkinken (dx, dy) kadar kayar, `oto` verilirse kendi kendine gidip gelir (bir yön `oto` sn).
 * Her bölüm atesSu.sinama.ts'te betikli bir çözümle baştan sona oynanır.
 */
export interface AtesSuBolum {
  ad: string;
  ipucu: string;
  harita: string[];
  dugmeler: { x: number; y: number; hedef: string }[];
  kollar: { x: number; y: number; hedef: string; acik?: boolean }[];
  gecitler: { id: string; x: number; y: number; w: number; h: number; ters?: boolean }[];
  platformlar: { x: number; y: number; w: number; h: number; dx: number; dy: number; hedef?: string; oto?: number; dus?: boolean; diken?: boolean }[];
  /** Tahterevalli ya da makara: A ve B tablalarının orta (o = 0) konumu; o = 1'de A genlik kadar iner, B kalkar. bas: başlangıç o */
  teraziler?: { tip: 'tahterevalli' | 'makara'; a: { x: number; y: number }; b: { x: number; y: number }; w: number; genlik: number; bas?: number }[];
  /** Anahtar: dokunan alır; hedef kalıcı etkin olur */
  anahtarlar?: { x: number; y: number; hedef: string }[];
}

export const BOLUMLER: AtesSuBolum[] = [
  {
    ad: 'Kıvılcım ile Damla',
    ipucu: 'Kor lavdan, Damla sudan geçer. Öbürünün havuzunun üstünden atla; yeşil zehre ikiniz de girmeyin.',
    harita: [
      '########################',
      '#                      #',
      '#                      #',
      '# A S                  #',
      '#######   r     b      #',
      '#      #####  #####    #',
      '#                    ###',
      '#                      #',
      '#                  ##  #',
      '#  b     r             #',
      '#                ###   #',
      '#as                    #',
      '#####LL####WW####ZZ#####',
      '########################',
    ],
    dugmeler: [], kollar: [], gecitler: [], platformlar: [],
  },
  {
    ad: 'Nöbetçi Düğmeler',
    ipucu: 'Biriniz düğmede beklerken öbürü geçidi geçer; sonra yer değiştirin.',
    harita: [
      '########################',
      '#                      #',
      '#                      #',
      '#   A  S         rb    #',
      '########LL##WW#####    #',
      '#                      #',
      '#                    ###',
      '#                      #',
      '#                  ##  #',
      '#    r                 #',
      '#                    ###',
      '#as                    #',
      '########################',
      '########################',
    ],
    dugmeler: [{ x: 9, y: 11, hedef: 'g' }, { x: 15, y: 11, hedef: 'g' }],
    kollar: [],
    gecitler: [{ id: 'g', x: 12, y: 8, w: 1, h: 4 }],
    platformlar: [],
  },
  {
    ad: 'Kutu Basamak',
    ipucu: 'Kutuyu yüksek duvarın dibine it, üstüne çıkıp atla. Yukarıdaki kolu sağa iterek kapı önündeki geçidi aç.',
    harita: [
      '########################',
      '#                      #',
      '#                      #',
      '#  A  S                #',
      '#######   b  r         #',
      '#      ####WW##LL###   #',
      '#                      #',
      '#                    ###',
      '#                      #',
      '#           ############',
      '#           ############',
      '#as   k     ############',
      '########################',
      '########################',
    ],
    dugmeler: [],
    kollar: [{ x: 15, y: 8, hedef: 'k' }],
    gecitler: [{ id: 'k', x: 7, y: 1, w: 1, h: 4 }],
    platformlar: [],
  },
  {
    ad: 'İki Asansör',
    ipucu: 'Alttaki düğme sol asansörü, üstteki düğme sağ asansörü kaldırır. Biri basar, öbürü biner.',
    harita: [
      '########################',
      '#                      #',
      '#                      #',
      '#     b        r   A  S#',
      '##########    ##########',
      '#                      #',
      '#                      #',
      '#                      #',
      '#                      #',
      '#                      #',
      '#                      #',
      '#as  r  b              #',
      '#############ZZZ########',
      '########################',
    ],
    dugmeler: [{ x: 7, y: 11, hedef: 'e1' }, { x: 17, y: 3, hedef: 'e2' }],
    kollar: [],
    gecitler: [],
    platformlar: [
      { x: 10, y: 11.7, w: 2, h: 0.3, dx: 0, dy: -7.7, hedef: 'e1' },
      { x: 12, y: 11.7, w: 2, h: 0.3, dx: 0, dy: -7.7, hedef: 'e2' },
    ],
  },
  {
    ad: 'Zehir Gölü',
    ipucu: 'Gidip gelen sala binip gölü geçin. Kutuyu düğmeye itin: kapı önündeki geçit açık kalsın.',
    harita: [
      '########################',
      '#                      #',
      '#       r   b          #',
      '# A S                  #',
      '#######LL##WW##ZZ##    #',
      '#                      #',
      '#                    ###',
      '#                      #',
      '#                  ##  #',
      '#         r  b         #',
      '#                    ###',
      '#as              k     #',
      '#######ZZZZZZZZZZ#######',
      '########################',
    ],
    dugmeler: [{ x: 20, y: 11, hedef: 'g' }],
    kollar: [],
    gecitler: [{ id: 'g', x: 5, y: 1, w: 1, h: 3 }],
    platformlar: [{ x: 7, y: 11.7, w: 3, h: 0.3, dx: 7, dy: 0, oto: 3 }],
  },
  {
    ad: 'Tahterevalli ve Anahtar',
    ipucu: 'Damla tahtanın sağ ucuna binsin. Kor taşı sol uca itince Damla yükselir; anahtarı alınca Kor’un geçidi açılır.',
    harita: [
      '########################',
      '#                      #',
      '#        A S    b      #',
      '#      ############    #',
      '#   ##               ###',
      '# r                    #',
      '###               ######',
      '###  a T               #',
      '#########              #',
      '#########              #',
      '#########              #',
      '#########        s     #',
      '###################WW###',
      '########################',
    ],
    dugmeler: [], kollar: [],
    gecitler: [{ id: 'k', x: 3, y: 1, w: 1, h: 5 }],
    platformlar: [],
    teraziler: [{ tip: 'tahterevalli', a: { x: 9, y: 9.85 }, b: { x: 13, y: 9.85 }, w: 3, genlik: 1.85, bas: -1 }],
    anahtarlar: [{ x: 21, y: 5, hedef: 'k' }],
  },
  {
    ad: 'Makara ve Taş',
    ipucu: 'Kor sağdaki kefeye binsin; Damla taşı soldaki kefeye itsin. Kor yükselip anahtarı alınca Damla’ya köprü kalkar.',
    harita: [
      '########################',
      '#                      #',
      '#                      #',
      '#                      #',
      '#                      #',
      '#sT     b     r     A S#',
      '####         ###########',
      '####                   #',
      '####                   #',
      '####                   #',
      '####                   #',
      '####    a              #',
      '##############LLL#######',
      '########################',
    ],
    dugmeler: [], kollar: [], gecitler: [],
    platformlar: [{ x: 6, y: 9, w: 4, h: 0.3, dx: 0, dy: -3, hedef: 'k' }],
    teraziler: [{ tip: 'makara', a: { x: 4, y: 8.85 }, b: { x: 10, y: 8.85 }, w: 2, genlik: 2.85, bas: -1 }],
    anahtarlar: [{ x: 16, y: 5, hedef: 'k' }],
  },
  {
    ad: 'Asılı Tuzaklar',
    ipucu: 'Tahtalar üstünde durunca düşer: oyalanmadan atla. Dikenli ezici kalkınca altından geç.',
    harita: [
      '########################',
      '#                      #',
      '#                      #',
      '#                      #',
      '#                      #',
      '#                      #',
      '#                      #',
      '#                      #',
      '#                      #',
      '#     r       b        #',
      '#                      #',
      '#as                 A S#',
      '#####ZZZZZZZZZZZZ#######',
      '########################',
    ],
    dugmeler: [], kollar: [], gecitler: [],
    platformlar: [
      { x: 5.5, y: 11, w: 2, h: 0.3, dx: 0, dy: 0, dus: true },
      { x: 9.5, y: 11, w: 2, h: 0.3, dx: 0, dy: 0, dus: true },
      { x: 13.5, y: 11, w: 2, h: 0.3, dx: 0, dy: 0, dus: true },
      { x: 17.6, y: 4, w: 1.8, h: 0.6, dx: 0, dy: 6.4, oto: 1.5, diken: true },
    ],
  },
];
