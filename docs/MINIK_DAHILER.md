# Minik Dâhiler (6–8 yaş)

BİLSEM tarzı (Bilim ve Sanat Merkezleri ön değerlendirmesi) **resimli zekâ oyunları**. Sorular **özgündür**: gerçek sınav
soruları kopyalanmaz; tohumlu üreteçlerle yordamsal üretilir ve kalıcı kimlikle kataloglanır. Okuma neredeyse yoktur;
her sorunun 🔊 düğmesi soru cümlesini tarayıcının Türkçe sesiyle (Web Speech API, `tr-TR`) okur.

## 1. Araştırma özeti: BİLSEM ön değerlendirmesi

- **Kimler:** İlkokul 1., 2. ve 3. sınıf öğrencileri; öğretmen gözlemiyle aday gösterilen çocuklar.
- **Nasıl:** Okulda ya da ilçedeki merkezde, **tablet** üzerinde, süreli, çoktan seçmeli bir **genel zihinsel yetenek**
  taraması. Sorular resimli/şekilli; yönerge çoğunlukla sesli ya da görsel verilir, okuma becerisi ölçülmez.
  Ön değerlendirmeyi geçenler bireysel değerlendirmeye (zekâ testi ve gözlem) çağrılır.
- **Ölçülen alanlar (genel kamuya açık tanıtımlardaki soru aileleri):**
  - örüntü tamamlama (şekil, renk, sayı dizileri)
  - matris / eksik parça (satır–sütun kuralları)
  - parça–bütün ilişkisi ve şekil birleştirme
  - görsel dikkat (farklı olanı bulma, farkları görme, kalabalıkta sayma)
  - kısa süreli görsel hafıza
  - gölge / siluet eşleme, ayna görüntüsü ve simetri
  - zihinde döndürme, küp sayma (görünmeyen destek küpleriyle)
  - sayısal akıl yürütme (terazi, sayma, para, saat) ve sözel-görsel akıl yürütme (benzetme/analoji)
- **Bu oyunun yaklaşımı:** Aynı **beceri ailelerini** çocuk dostu, cezasız bir oyunla çalıştırmak. Sonuç bir tanı değildir;
  oyunun “deneme raporu” yalnız hangi beceri ailesinde daha çok pratik yapılabileceğini gösterir.

## 2. Oyun yapısı

- Motor: `src/services/masa/motor/minik.ts` (`OyunTur` = `minik`, 1–8 oyuncu, botlarla da). Herkes aynı anda cevaplar
  (Bilgi Düellosu gibi). Doğru: **10 + hıza göre en çok 5** puan; yanlışta ceza yok. Sonda 1–3 yıldız (denemek bile bir yıldız).
- Ayarlar (`OdaAyar`): `minikMod` (`karisik` ya da tür), `minikZorluk` (1–3), `minikKip`, `minikSorular` (yalnız tek kişilik seviye yolu).
- Doğru şık sunucuda kalır; görünüm açılışa dek `dogru`yu ve hafıza aşaması bitince `ezber`i göstermez.
- Sorular: `src/minik/` — `tipler.ts` (sözleşme, tür bilgileri, kipler), `uretec.ts` (18 üreteç), `katalog.ts`
  (kalıcı kimlik, eş soru eleme), `veri.ts` (fotoğraf/emoji verisi, benzerlik ilişkileri — elle yazılmış).
- Çizim: `src/components/minik/` — `Gorsel.tsx` (SVG/fotoğraf/emoji), `MinikOyun.tsx` (ortak oyun yüzü, bitiş ve rapor),
  `MinikMasa.tsx` (çok oyunculu), `MinikSayfa.tsx` (tek kişilik sayfalar), `Lottie.tsx` (tembel Lottie), `ses.ts`.

### Soru kataloğu

Her soru kalıcı bir kimlik taşır: `oruntu-2-0037` = Örüntü, zorluk 2, 37. soru. Katalog her (tür, zorluk) kovası için
sabit tohumlardan (`minik:<tur>-<z>:<i>`) üretilir; sahne + şık kümesi + doğru şık imzası aynı olan soru (kovalar arasında da)
elenir. Aynı kod sunucuda, tarayıcıda ve sınamada aynı soruyu verir.

**Katalog büyüklüğü: 2141 benzersiz soru** (kova hedefi 40; 18 tür × 3 zorluk). Her türde 106–120 soru.

### Kipler

| Kip | Soru | Süre | Not |
|---|---|---|---|
| Düello | 10 | 30 sn | Çok oyunculu (botlarla da) |
| Hızlı 10 | 10 | 20 sn | |
| Hayatta Kal | en çok 40 | 30 sn | 3 can; her yanlış bir can |
| Deneme Sınavı 1. sınıf | 40 | 45 sn | %70 kolay, %30 orta; beceri raporu |
| Deneme Sınavı 2. sınıf | 60 | 45 sn | kolay → orta → zor; beceri raporu |
| Deneme Sınavı 3. sınıf | 70 | 45 sn | orta ve zor; beceri raporu |
| Günün Soruları | 5 | 40 sn | tarihe göre herkese aynı 5 soru |
| Seviye Yolu | 5 / seviye | 40 sn | 54 seviye; yıldızlar tarayıcıda (`localStorage`) |

### Yollar

- `/oyun/minik` (Karışık Deneme) ve `/oyun/minik<tur>` (ör. `/oyun/minikoruntu`): vitrin kartları; kurulumda tür ön seçili.
- `/minik` merkez · `/minik/<tur>` sayfalı soru listesi · `/minik/soru/<kimlik>` tek soru (çöz, cevabı gör, önceki/sonraki)
  · `/minik/oyna/<kip>?mod=&z=` tek kişilik kipler · `/minik/seviye[/<no>]` seviye yolu. Tek kişilik sayfalar sunucu istemez.

## 3. Soru türleri (18)

| # | Tür | Beceri | Alt türler / zorluk |
|---|---|---|---|
| 1 | Örüntü Treni | akıl yürütme | renk/şekil AB (1) · ABC, AAB, boyut, dönme (2) · iki özellik farklı devirde, sayı artışı, dönme+renk (3) |
| 2 | Eksik Parça | akıl yürütme | satır/sütun kuralı (1) · iki Latin kuralı (2) · üç özellik ya da “üçüncü sütun = toplam” (3) |
| 3 | Gölge Avcısı | uzamsal | resim → gölge, farklı öbek (1) · benzer şekiller (2) · gölge → resim (3) |
| 4 | Ayna Ayna | uzamsal | ayna görüntüsü 4×4 (1) · 5×5 ya da simetri tamamlama (2) · 6×6 üç renk (3) |
| 5 | Küp Kulesi | uzamsal | 2×2 (1) · 2×3 (2) · 3×3 gizli destek küpleriyle (3) |
| 6 | Farklı Olanı Bul | dikkat | uzak kategori fotoğrafları (1) · yakın kategori (2) · şekil kuralı (3) |
| 7 | Hafıza Kutusu | hafıza | 3 resim (1) · 4–5 (2) · 6, “hangisi yoktu?” (3) |
| 8 | Renk Tuzağı | dikkat | Stroop; tuzak renk yok (1) · yazının rengi tuzak (2) · zemin rengi de tuzak (3) |
| 9 | Terazi | akıl yürütme | 2 terazi en ağır (1) · 3 terazi en ağır/en hafif (2) · denge: “kaç tane eder?” (3) |
| 10 | Parça-Bütün | uzamsal | 2 parça 3×3 (1) · 2 parça 4×4 (2) · 3 parça (3); yanlışlar döşenemez (sınamada doğrulanır) |
| 11 | Döndür Bakalım | uzamsal | 90° adım dönmeler; ayna görüntüleri tuzak |
| 12 | Benzerlik Köprüsü | akıl yürütme | nerede yaşar (1) · ne yer (2) · karışık + başka ilişki tuzağı (3) |
| 13 | Yol Bulmaca | dikkat | 3 renkli ip (1) · 4 gri ip (2) · 5 ip, çok kesişme (3) |
| 14 | Say Bakalım | sayısal | sayma (1) · sayı ↔ grup eşleme (2) · kalabalıkta seçici sayma (3) |
| 15 | Ok Yolu | dikkat | 3×3, 2 ok (1) · 4×4, 3–4 ok (2) · 5×5, 5–6 ok (3) |
| 16 | Farkı Bul | dikkat | iki resim arasında 1–3 / 1–4 / 2–5 fark sayısı |
| 17 | Saat Kaç? | sayısal | tam saat (1) · buçuk (2) · çeyrek ve 5 dakika (3); okuma ya da kurma |
| 18 | Kumbara | sayısal | 1 TL’ler (1) · 50 kr + 5 TL (2) · banknot + kuruş, “hangisinde X TL var?” (3) |

## 4. Görseller ve animasyon

- **Fotoğraflar:** Wikimedia Commons’tan yalnız CC0 / CC BY / CC BY-SA / kamu malı dosyalar; 320 px kare WebP
  (`public/minik/foto/`, toplam < 2 MB). Kaynak, yazar ve lisans: `public/minik/foto/kaynaklar.json` ve `LISANSLAR.md`.
  Diskte olmayan ya da yüklenemeyen fotoğrafın yerine emoji çizilir; veri tasarrufu açıksa yalnız emoji.
- **Gölgeler:** emoji + CSS `filter: brightness(0)`.
- **Lottie:** `public/lottie/` içindeki dört animasyon elle yazılmıştır (doğru yıldız patlaması, “tekrar dene” sallanması,
  Baykuş Bilge, konfeti). `prefers-reduced-motion` ya da veri tasarrufunda oynamaz.
- **Hareket:** `motion` ile kart girişleri, açılışta doğru şık nabzı / yanlış şık sallanması, yıldızlar.

## 5. Planlanan oyunlar

- **Nokta birleştirme:** sayıları sırayla birleştirince çıkan resmi tahmin etme (dokunarak çizim).
- **Tangram:** parçaları sürükleyip gölgeyi doldurma.
- **Gerçek labirent:** duvarlı ızgarada parmakla yol çizme (şimdilik “Yol Bulmaca” ip takibi).
- **Farkı bul (dokunmalı):** iki resimde farkların yerine dokunma.
- **Sıralama hikâyesi:** 3–4 resmi olay sırasına koyma (sözel-görsel akıl yürütme).
- **Sesli yönerge oyunu:** “Kırmızı üçgenin solundakine dokun” (dinleme ve uzamsal dil).
- **Simetri çizimi:** ızgarada ayna yarısını boyama.
- **Kesirli pasta / bardak doldurma:** erken kesir sezgisi.
