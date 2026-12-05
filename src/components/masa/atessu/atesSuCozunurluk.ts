/** Uyarlanır çözünürlük: kare süresi uzarsa tuval çözünürlüğü düşer (en az %55), toparlanınca yavaşça geri çıkar.
 * Büyük adımlarla değişir ki tuval her karede yeniden boyutlanmasın. Düşürmek kareyi kısaltmadıysa (darboğaz çizim
 * değil: yüklü işlemci, kısılan sekme) çözünürlük hemen geri gelir ve bir süre yeniden düşürülmez; yoksa oyun boşuna
 * bulanık kalıyordu (K1/K4 #18). */
export const cozunurluk = { k: 1, ort: 16.7, sayac: 0, onceki: 0, bekle: 0 };
export function cozunurlukAyarla(kareMs: number, c = cozunurluk) {
  c.ort += (Math.min(100, kareMs) - c.ort) * 0.05;
  if (++c.sayac < 45) return; // ~0.75 sn'de bir karar
  c.sayac = 0;
  if (c.bekle > 0) c.bekle--;
  if (c.onceki > 0) { // son düşürmenin karşılığı ölçülüyor
    const kazanc = c.ort < c.onceki * 0.85;
    c.onceki = 0;
    if (!kazanc) { c.k = 1; c.bekle = 40; return; } // ~30 sn düşürme yok
  }
  if (c.ort > 24 && c.k > 0.55 && c.bekle === 0) { c.onceki = c.ort; c.k = Math.max(0.55, c.k - 0.15); }
  else if (c.ort < 17.5 && c.k < 1) c.k = Math.min(1, c.k + 0.05);
}
/** Sekme yeniden görünür olunca ortalama sıfırlanır: gizliyken ölçülen kısılmış kareler kararı bozmasın. */
export function cozunurlukSifirla(c = cozunurluk) { c.ort = 16.7; c.sayac = 0; c.onceki = 0; c.k = 1; }
