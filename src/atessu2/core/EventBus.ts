/**
 * Sayısal yüklü olay yolu. Sıcak yolda bellek ayırmaz: olay adları sabit bir sayı kümesidir,
 * yük en çok iki sayıdır; dinleyiciler başta (kurulumda) eklenir.
 */
export const enum Olay {
  Elmas = 0, // a: Kor toplam, b: Damla toplam
  ElmasToplam, // a: Kor bölüm toplamı, b: Damla bölüm toplamı
  Sure, // a: saniye (tamsayı)
  Olum, // a: ölen tür (0 Kor, 1 Damla)
  Bitti, // a: süre (sn), b: toplanan elmas
  Bolum, // a: bölüm sırası
  Yeniden, // bölüm baştan
  Zipla, // a: tür
  Kol, // a: grup, b: 1 açık / 0 kapalı
  Dugme, // a: grup, b: 1 basılı
  Kapida, // a: Kor kapıda (0/1), b: Damla kapıda (0/1)
  Etkin, // dokunmatik tek kişi kipinde yönetilen karakter: a = tür
  Fps, // a: ortalama kare/sn
  Sicrama, // a: x, b: y, c: sıvı türü (Hucre) — bir gövde sıvıya girdi/çıktı
  Buhar, // a: x, b: y, c: güç 0..1 — ateş+su teması, söndürme
  Atis, // a: tür (0 Kor ateş topu, 1 Damla su balonu)
  Patlama, // a: x, b: y, c: mermi türü
  Tutustu, // a: x, b: y — tahta/halat yanmaya başladı
  Sondu, // a: x, b: y — yanan şey söndü
  Kul, // a: x, b: y — yanan şey kül oldu
  Sandik, // a: x, b: y — sandık açıldı
  Aritildi, // a: x, b: y — canavar arındı
  Yandi, // a: x, b: y — meşale yandı
  Kalkan, // a: x, b: y — Taş Deri iksiri ölümcül darbeyi emdi
  Yara, // a: tür, b: kalan can, c: en çok can — can eksildi (can sistemi)
  Etki, // a: tür (1 hava, 2 bulut, 3 buz, 4 akıntı), b: x, c: y — mekanizma koruması/etkisi başladı
  Isinlanma, // a: x, b: y — ışınlanma çemberi kullanıldı
  Sayi,
}

export type Dinleyici = (a: number, b: number, c: number) => void;

export class EventBus {
  private readonly dinleyiciler: Dinleyici[][] = [];
  constructor() {
    for (let i = 0; i < Olay.Sayi; i++) this.dinleyiciler.push([]);
  }
  on(olay: Olay, fn: Dinleyici): void {
    this.dinleyiciler[olay].push(fn);
  }
  emit(olay: Olay, a = 0, b = 0, c = 0): void {
    const l = this.dinleyiciler[olay];
    for (let i = 0; i < l.length; i++) l[i](a, b, c);
  }
}
