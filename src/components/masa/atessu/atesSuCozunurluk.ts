/** Uyarlanır çözünürlük: kare süresi uzarsa tuval çözünürlüğü düşer (en az %55), toparlanınca yavaşça geri çıkar.
 * Büyük adımlarla değişir ki tuval her karede yeniden boyutlanmasın. Düşürmek kareyi kısaltmadıysa (darboğaz çizim
 * değil: yüklü işlemci, kısılan sekme) çözünürlük hemen geri gelir ve bir süre yeniden düşürülmez; yoksa oyun boşuna
 * bulanık kalıyordu (K1/K4 #18). */
export const cozunurluk = { k: 1, ort: 16.7, sayac: 0, onceki: 0, bekle: 0, taban: 0, tavan: 1, iyi: 0 };
export function cozunurlukAyarla(kareMs: number, c = cozunurluk) {
  // Tek tük takılmalar (çöp toplama, ağ, ses) ortalamayı şişirip çözünürlüğü düşürmesin: örnek, ortalamanın 1,6 katı + 4 ms ile
  // kırpılır. Sürekli yavaşlıkta ortalama yine (birkaç adımda) gerçek değere çıkar. Eskiden birkaç takılma çözünürlüğü
  // düşürüyor, tuval yeniden ayrılıp arka plan katmanı yeniden üretiliyor, bu da yeni takılma doğuruyordu (kısır döngü).
  c.ort += (Math.min(100, kareMs, c.ort * 1.6 + 4) - c.ort) * 0.05;
  if (++c.sayac < 45) return; // ~0.75 sn'de bir karar
  c.sayac = 0;
  if (c.bekle > 0) c.bekle--;
  if (c.onceki > 0) { // son düşürmenin karşılığı ölçülüyor
    const kazanc = c.ort < c.onceki * 0.85;
    c.onceki = 0;
    // Kazanç yoksa darboğaz çizim değil (ör. iOS düşük güç kipinde 30 fps kısıtı): bu kare süresi "taban" olur ve
    // kare süresi bu tabanın belirgin üstüne çıkmadıkça bir daha düşürülmez. Eskiden ~30 sn sonra yeniden denenip
    // tuval sürekli bulanıklaşıp netleşiyordu (H2).
    if (!kazanc) { c.taban = Math.max(c.taban, c.ort); c.k = 1; c.bekle = 40; return; }
    // Kazanç var: düşürülen düzey bu sahnede yavaştı. Tavan onun altına iner ki çözünürlük oraya geri tırmanıp yeniden
    // düşmesin. Eskiden yavaş telefonda k sürekli 0,85↔1 arasında salınıyor, her adımda tuval yeniden ayrılıp arka plan
    // katmanı yeniden üretiliyordu: ~1 sn'de bir takılma.
    c.tavan = Math.min(c.tavan, c.k + 0.1);
  }
  if (c.ort > Math.max(24, c.taban * 1.3) && c.k > 0.55 && c.bekle === 0) { c.onceki = c.ort; c.k = Math.max(0.55, c.k - 0.15); }
  else if (c.ort < 17.5) {
    if (c.k < c.tavan - 1e-6) { c.k = Math.min(c.tavan, Math.round((c.k + 0.05) * 100) / 100); c.iyi = 0; }
    else if (c.tavan < 1 && ++c.iyi >= 6) { c.iyi = 0; c.tavan = Math.min(1, Math.round((c.tavan + 0.05) * 100) / 100); } // ~4,5 sn rahatsa tavan gevşer
  } else c.iyi = 0;
}
/** Sekme yeniden görünür olunca ortalama sıfırlanır: gizliyken ölçülen kısılmış kareler kararı bozmasın. */
export function cozunurlukSifirla(c = cozunurluk) { c.ort = 16.7; c.sayac = 0; c.onceki = 0; c.k = c.tavan; c.iyi = 0; } // taban/tavan kalır: cihaz aynı (tuval boşuna yeniden boyutlanmaz)
