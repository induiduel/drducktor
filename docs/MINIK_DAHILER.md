# Zekâ Soruları (6–8 yaş)

Eski adı “Minik Dâhiler”. **Tek oyun**: BİLSEM tarzı (Bilim ve Sanat Merkezleri ön değerlendirmesi) **resimli zekâ soruları**;
18 soru türü oyunun içindeki konulardır, ayrı oyun değildir (vitrinde tek kart, kategori “Çocuk (6–8 yaş)”). Sorular **özgündür**: gerçek sınav
soruları kopyalanmaz; tohumlu üreteçlerle yordamsal üretilir ve kalıcı kimlikle kataloglanır. Okuma neredeyse yoktur;
her sorunun ses düğmesi soru cümlesini tarayıcının Türkçe sesiyle (Web Speech API, `tr-TR`) okur.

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
  (Bilgi Düellosu gibi). Doğru: **10 + hıza göre en çok 5** puan; yanlışta ceza yok. Sonda 1–3 yıldız ve beceri alanı raporu.
- Ayarlar (`OdaAyar`): `minikMod` (`karisik` ya da virgülle ayrılmış türler, ör. `golge,ayna,kup`; `modTurler` çözer), `minikZorluk` (1–3), `minikKip`, `minikSorular` (yalnız tek kişilik seviye yolu).
- Doğru şık sunucuda kalır; görünüm açılışa dek `dogru`yu ve hafıza aşaması bitince `ezber`i göstermez.
- Sorular: `src/minik/` — `tipler.ts` (sözleşme, tür bilgileri, kipler), `uretec.ts` (18 üreteç), `katalog.ts`
  (kalıcı kimlik, eş soru eleme), `veri.ts` (fotoğraf/emoji verisi, benzerlik ilişkileri — elle yazılmış).
- Çizim: `src/components/minik/` — `Gorsel.tsx` (SVG/fotoğraf/emoji), `MinikOyun.tsx` (ortak oyun yüzü, bitiş ve rapor),
  `MinikMasa.tsx` (çok oyunculu), `MinikSayfa.tsx` (tek kişilik sayfalar), `MinikAyar.tsx` (kurulum: kip listesi, “Tüm türler” + beceri alanı çipleri, tek tek tür seçimi, zorluk), `Lottie.tsx` (tembel Lottie), `ses.ts`.

### Soru kataloğu

Her soru kalıcı bir kimlik taşır: `oruntu-2-0037` = Örüntü, zorluk 2, 38. soru (sıra 0’dan). Katalog her (tür, zorluk) kovası için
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

- `/oyun/minik`: vitrin kartı; çok oyunculu kurulum (kip, soru türleri, zorluk, bot gücü).
- `/zeka` merkez (kipler + beceri alanlarına göre türler ve soru sayıları) · `/zeka/<tur>` zorluk filtreli numaralı soru ızgarası
  · `/zeka/soru/<kimlik>` tek soru (yol izi: tür › zorluk › sıra › kimlik; cevabı göster, önceki/sonraki)
  · `/zeka/oyna/<kip>?mod=&z=` tek kişilik kipler · `/zeka/seviye[/<no>]` seviye yolu. Tek kişilik sayfalar sunucu istemez.
- Eski `/minik/...` adresleri aynı yolla `/zeka/...`’ya yönlenir.

## 3. Soru türleri (18), beceri alanlarına göre

Arayüzdeki gruplama `TUR_BILGI[tur].beceri` ile `BECERI_TURLER`’den gelir (`src/minik/tipler.ts`). Kimliklerdeki tür anahtarları
(`oruntu`, `benzerlik`, `labirent`…) kalıcıdır; yalnız görünen adlar değişti.

### Akıl yürütme

| Tür (anahtar) | Alt türler / zorluk |
|---|---|
| Örüntü (`oruntu`) | renk/şekil AB (1) · ABC, AAB, boyut, dönme (2) · iki özellik farklı devirde, sayı artışı, dönme+renk (3) |
| Matris (Eksik Parça) (`matris`) | satır/sütun kuralı (1) · iki Latin kuralı (2) · üç özellik ya da “üçüncü sütun = toplam” (3) |
| Terazi (Denge) (`terazi`) | 2 terazi en ağır (1) · 3 terazi en ağır/en hafif (2) · denge: “kaç tane eder?” (3) |
| Benzetme (İlişki) (`benzerlik`) | nerede yaşar (1) · ne yer (2) · karışık + başka ilişki tuzağı (3). Soru: “Kuş → kuş yuvası. Köpek nerede yaşar?” |

### Görsel-uzamsal

| Tür (anahtar) | Alt türler / zorluk |
|---|---|
| Gölge Eşleme (`golge`) | resim → gölge, farklı öbek (1) · benzer şekiller (2) · gölge → resim (3) |
| Ayna Görüntüsü (`ayna`) | ayna görüntüsü 4×4 (1) · 5×5 ya da simetri tamamlama (2) · 6×6 üç renk (3) |
| Küp Sayma (`kup`) | 2×2 (1) · 2×3 (2) · 3×3 gizli destek küpleriyle (3) |
| Parça–Bütün (`parca`) | 2 parça 3×3 (1) · 2 parça 4×4 (2) · 3 parça (3); yanlışlar döşenemez (sınamada doğrulanır) |
| Döndürme (`dondur`) | 90° adım dönmeler; ayna görüntüleri çeldirici |

### Dikkat

| Tür (anahtar) | Alt türler / zorluk |
|---|---|
| Farklı Olanı Bulma (`farkli`) | uzak kategori fotoğrafları (1) · yakın kategori (2) · şekil kuralı (3) |
| Renk–Kelime (Dikkat) (`renk`) | Stroop; çeldirici renk yok (1) · yazının anlamı çeldirici (2) · zemin rengi de çeldirici (3) |
| İp Takibi (`labirent`) | 3 renkli ip (1) · 4 gri ip (2) · 5 ip, çok kesişme (3) |
| Yön Takibi (`yon`) | 3×3, 2 ok (1) · 4×4, 3–4 ok (2) · 5×5, 5–6 ok (3) |
| Fark Bulma (`fark`) | iki resim arasında 1–3 / 1–4 / 2–5 fark sayısı |

### Hafıza

| Tür (anahtar) | Alt türler / zorluk |
|---|---|
| Görsel Hafıza (`hafiza`) | 3 resim (1) · 4–5 (2) · 6, “hangisi resimlerde yoktu?” (3) |

### Sayısal

| Tür (anahtar) | Alt türler / zorluk |
|---|---|
| Sayı–Miktar Eşleme (`sayma`) | sayma (1) · sayı ↔ grup eşleme (2) · kalabalıkta seçici sayma (3) |
| Saat Okuma (`saat`) | tam saat (1) · buçuk (2) · çeyrek ve 5 dakika (3); okuma ya da kurma |
| Para Sayma (`para`) | 1 TL’ler (1) · 50 kr + 5 TL (2) · banknot + kuruş, “hangisinde X TL var?” (3) |

### Soru metni ilkeleri

Kısa, düz, dil bilgisine uygun cümle; 6 yaşındaki çocuğa sesli okunabilir. Ünlem, “Say bakalım!” gibi dolgu ve büyük harfle
vurgu yok. Bir soruda fotoğraf ile emoji karışmaz: üreteçler yalnız diskte fotoğrafı olan adları kullanır (`FOTOLU`, `ILISKI`
çiftleri süzülür); emoji yedeği yalnız veri tasarrufu ya da yükleme hatası içindir.

## 4. Görseller ve animasyon

- **Fotoğraflar:** Wikimedia Commons’tan yalnız CC0 / CC BY / CC BY-SA / kamu malı dosyalar; 320 px kare WebP
  (`public/minik/foto/`, toplam < 2 MB). Kaynak, yazar ve lisans: `public/minik/foto/kaynaklar.json` ve `LISANSLAR.md`.
  Sorular yalnız diskte olan fotoğrafları kullanır; yüklenemeyen fotoğrafın yerine emoji çizilir, veri tasarrufu açıksa yalnız emoji.
- **Gölgeler:** emoji + CSS `filter: brightness(0)`.
- **Lottie:** yalnız soru ekranında küçük doğru/“tekrar” geri bildirimi (`public/lottie/dogru.json`, `tekrar.json`).
  Merkez ve bitiş ekranında maskot, konuşma balonu ya da konfeti yoktur. `prefers-reduced-motion` ya da veri tasarrufunda oynamaz.
- **Hareket:** `motion` ile kart girişleri, açılışta doğru şık nabzı / yanlış şık sallanması, yıldızlar.

## 5. Planlanan soru türleri

- **Nokta birleştirme:** sayıları sırayla birleştirince çıkan resmi tahmin etme (dokunarak çizim).
- **Tangram:** parçaları sürükleyip gölgeyi doldurma.
- **Gerçek labirent:** duvarlı ızgarada parmakla yol çizme (şimdilik “İp Takibi”).
- **Farkı bul (dokunmalı):** iki resimde farkların yerine dokunma.
- **Sıralama hikâyesi:** 3–4 resmi olay sırasına koyma (sözel-görsel akıl yürütme).
- **Sesli yönerge oyunu:** “Kırmızı üçgenin solundakine dokun” (dinleme ve uzamsal dil).
- **Simetri çizimi:** ızgarada ayna yarısını boyama.
- **Kesirli pasta / bardak doldurma:** erken kesir sezgisi.
