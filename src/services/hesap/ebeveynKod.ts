/**
 * Ebeveyn bağlama kodu: 8 karakter, karışmayan harf ve rakamlar (0/O, 1/I/L yok) → 31^8 ≈ 8,5×10^11 olasılık.
 * 10 dakika geçerli. Denemeler veritabanında sayılır: sınır kullanıcı başına, site geneli yalnız uyarı (sunucu/ebeveyn.ts, edge/ebeveynPg.ts).
 */
export const KOD_ABECE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const KOD_UZUNLUK = 8;
/** 10 dakikada kullanıcı başına en çok yanlış deneme */
export const DENEME_KISI = 10;
/** 10 dakikada bütün sitedeki deneme bu sayıya ulaşınca uyarı yazılır ve yeni hesaplar durdurulur (eski hesaplar kilitlenmez) */
export const DENEME_GENEL = 200;
/** Site geneli sınırın kapsadığı yeni hesap yaşı */
export const YENI_HESAP_MS = 24 * 3_600_000;
export const DENEME_PENCERE_MS = 10 * 60_000;

/** Rastgele kod; `rastgele` kriptografik bayt verir */
export function kodUret(rastgele: (n: number) => Uint8Array): string {
  let k = '';
  while (k.length < KOD_UZUNLUK) {
    for (const b of rastgele(16)) {
      if (b < 248 && k.length < KOD_UZUNLUK) k += KOD_ABECE[b % KOD_ABECE.length]; // 248 = 31×8: eşit dağılım
    }
  }
  return k;
}

/** Yazılanı kod biçimine getirir: büyük harf; boşluk, tire ve abecede olmayan karakterler atılır */
export function kodTemiz(s: unknown): string {
  return String(s ?? '').toLocaleUpperCase('en-US').split('').filter((h) => KOD_ABECE.includes(h)).join('').slice(0, KOD_UZUNLUK);
}
