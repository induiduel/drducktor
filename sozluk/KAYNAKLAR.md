# Türkçe Sözlük

Açık kaynaklı Türkçe sözlükleri tek bir sözlükte birleştirir. Her kelimenin biçimi (kök, türemiş, birleşik, deyim, çekimli), türü, köken dili, terim alanı, kullanımı (argo, mecaz, eskimiş…), konu kümesi (yemek-içecek, spor, sağlık…) ve öbür kelimelerle ilişkileri (eş/zıt anlamlı, üst/alt kavram, parça, ilgili) bir arada durur.

```bash
node sozluk/indir.mjs   # kaynakları sozluk/.ham/ altına indirir (~1 GB, depoya girmez)
node sozluk/derle.mjs   # sozluk/sozluk.jsonl.gz ve public/sozluk-oyun.txt üretir
```

- `sozluk.jsonl.gz`: her satır bir madde, tüm meta verisiyle. Alanlar `derle.mjs` başında açıklanmıştır. Oyun modları (ör. yalnız tıp terimleri, yalnız yemek kelimeleri) bu dosyadan süzülür.
- `public/sozluk-oyun.txt`: oyunların kabul ettiği tek kelimelik biçimler. Yerel sunucu diskten okur, Edge siteden indirir; istemci kullanmaz.
- Öğrenen sözlük: sözlükte olmayan bir kelime Kelime Zinciri'nde oylamada en az 3 farklı kişiden kabul alır ve kabul reddin en az iki katıysa sunucu onu sözlüğe katar (`kelime_oy` tablosu; kişi başına bir oy, yazanın ve botların oyu sayılmaz).

Tahmini alanlar: `bicim` "türemiş"/"çekimli" ve `kok`, bilinen bir köke ek eklenmesinden tahmin edilir. `kat`, kaynakların konu etiketlerinden gelir. İkisi de hatalı olabilir.

## Kaynaklar ve lisanslar

| Kısa ad (`kay`) | Kaynak | Ne alındı | Lisans |
|---|---|---|---|
| tdk | [anilyesilkaya/turkce-sozluk](https://github.com/anilyesilkaya/turkce-sozluk) (TDK Güncel Türkçe Sözlük verisinden) | madde başları, tür, terim alanı, kullanım etiketleri | Depo MIT; içerik TDK'ya aittir |
| imla | [CanNuhlar/Turkce-Kelime-Listesi](https://github.com/CanNuhlar/Turkce-Kelime-Listesi) (TDK İmla Kılavuzu) | kelime listesi | Lisans belirtilmemiş |
| wn | [StarlangSoftware/TurkishWordNet](https://github.com/StarlangSoftware/TurkishWordNet) | tür, eş/zıt anlam, üst/alt kavram, parça, konu alanı ve konu sözlükleri | GPL-3.0 |
| mythes | [maidis/mythes-tr](https://github.com/maidis/mythes-tr) | eş anlamlılar | LGPL-2.1 |
| vikisozluk | [kaikki.org](https://kaikki.org/dictionary/Turkish/) (İngilizce Vikisözlük'ün Türkçe maddeleri) | köken dili, konu etiketleri, argo/kaba gibi kullanımlar, ilişkiler, çekimli biçimler | CC BY-SA 4.0 |
| vikipedi | [csariyildiz/turkish-wordlist](https://github.com/csariyildiz/turkish-wordlist) | bilinen bir kökün çekimli biçimleri (yalnız bunlar) | MIT |

Bu klasördeki türetilmiş veri, kaynaklarının lisans koşullarına tabidir: Vikisözlük kısmı için CC BY-SA 4.0 (atıf ve aynı lisansla paylaşım), WordNet kısmı için GPL-3.0. TDK kaynaklı ve lisansı belirtilmemiş listelerin kullanım hakları kaynak sahiplerine aittir.

4Furki4/Turkce-Sozluk projesinin deposunda dışa aktarılmış kelime verisi yok (veriler projenin kendi veritabanında duruyor); bu yüzden alınamadı.
