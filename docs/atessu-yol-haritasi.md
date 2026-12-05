# Ateş ve Su — hikâye haritası yol haritası

Hedef: **200 hikâye haritası + 700 yan bölüm**. Bugün 13 bölüm, 3 bölge ve altyapı var. Bu belge, oraya nasıl gidileceğini anlatıyor.

## Bugün olanlar (altyapı)
- `motor/atesSuHarita.ts`: bölgeler (`BOLGELER`), duraklar (`egitim` | `hikaye` | `yan`), açılma kuralı (`onceki` + `elmas` eşiği), ödüller (para, can, teçhizat, harita parçası), yardımcılar (`durakAcikMi`, `acikDuraklar`, `bolgeBasi`, `kilitNedeni`).
- Motor (`atesSu.ts`): `ilerleme` alanı (durak, bitenler, para, can, can kipi, teçhizat, parça). `sec` artık `{ durak }` da alır ve kilidi denetler; `canKipi` hamlesi isteğe bağlı canları açar/kapar. Ödül yalnız ilk bitirişte verilir. Eski kayıtlar `ilerlemeAl` ile açılır.
- Eğitim balonları: bölümde `balonlar`, çizim `components/masa/atessu/atesSuBalon.ts`.
- Harita arayüzü: `AtesSuHarita.tsx` + `styles/masa/atessu-harita.css`.

## Hikâye yayı (Profesör Kurum)
| Perde | Bölgeler | Hikâye | Doruk |
|---|---|---|---|
| 1. Kaçış | 1–4 | Kor ve Damla laboratuvardan kaçtıklarını öğrenir; ilk parçalar | Orman canavarı (kovalamaca bölümü) |
| 2. İz | 5–10 | Profesörün eski yardımcıları, terk edilmiş deney istasyonları | Vadide sahte laboratuvar (tuzak) |
| 3. Karşı koyma | 11–16 | Canavarların aslında zararsız olduğu ortaya çıkar; kurtarma görevleri | Profesörün makinesi ilk kez görünür |
| 4. Laboratuvar | 17–20 | Bütün parçalar birleşir; laboratuvarın katları | Profesörle çok aşamalı son (bulmaca-patron, dövüş yok) |

Her bölge ≈10 hikâye + ≈35 yan bölüm → 20 bölge × 10 = **200 hikâye**, 20 × 35 = **700 yan**. Her bölgenin sonunda bir harita parçası; parça sayısı laboratuvarın üstündeki sisi kaldırır.

## Bölgeler ve tanıtılan düzenekler
| # | Bölge (biyom) | Yeni düzenek |
|---|---|---|
| 1 | Kıvılcım Ormanı | sıvılar, düğme, kol, kutu |
| 2 | Kuru Vadi | makara, ağır taş, asılı ezici, düşen tahta |
| 3 | Yankı Mağaraları | ışınlayıcı, boru, böcek, halat/direk |
| 4 | Buz Gölü | kayan zemin; Damla suyu dondurup köprü yapar |
| 5 | Kül Çölü | kum fırtınası (görüş), Kor'un ısıttığı hava balonu |
| 6 | Saat Kulesi | zamanlı dişliler, ritim kapıları |
| 7 | Mantar Bataklığı | zıplatan mantar, yapışkan çamur |
| 8 | Bulut Adaları | rüzgâr akıntıları, kırılgan bulut |
| 9 | Ayna Tapınağı | ışık huzmesi + ayna çevirme |
| 10 | Volkan | yükselen lav (kovalamaca), Damla buharı |
| 11–16 | Kanalizasyon, Fabrika, Sera, Kütüphane, Kristal Maden, Tren | taşıma bandı, mıknatıs, büyüyen sarmaşık, itilebilir kitap rafı, renk kristali, hareketli vagon |
| 17–20 | Laboratuvar katları | önceki her düzeneğin birleşimi + profesörün makinesi |

Kural: her bölgenin ilk 1–2 hikâye durağı **eğitim** (balonlu), yeni düzeneği tek başına gösterir; sonra birleştirir.

## Bölüm üretim araçları (en kritik iş)
900 bölüm elle yazılmaz. Sıra:
1. **Bölüm biçimi v2**: bölümler `veri/atessu/<bolge>/<id>.json`; `BOLUMLER` dizini yerine kimlikli kayıt. `Durak.bolum` sayı yerine kimlik olur (şimdi sayı; geçişte `bolumBul(id)`).
2. **Bölüm düzenleyici** (yalnız geliştirici kipinde `/atessu/duzenle`): kare boyama, nesne yerleştirme, balon ekleme, "oyna" düğmesi, JSON dışa aktarma.
3. **Otomatik çözülebilirlik**: `atesSuOyna.ts` betik koşucusu her bölümün kayıtlı çözümünü CI'da oynar (bugün `atesSu.sinama.ts` bunu 13 bölüm için yapıyor). Düzenleyici çözüm kaydedebilsin (oynanan girdileri betiğe çevirerek).
4. **Arayıcı çözücü**: iki karakterin konum/düğme durumu üstünde sınırlı BFS (kare ızgarası + makro hamle: "git x", "atla"). Yan bölümleri üretmek için yeterli; çözüm bulunamayan bölüm reddedilir.
5. **Yan bölüm üreteci**: tohum + bölge şablonu (parça kütüphanesi: "lav atlama", "düğme nöbeti", "kutu basamak"...) → parçaları yan yana dizip çözücüden geçir → zorluk puanı (adım sayısı, hassas zıplama sayısı). 700 yan bölüm böyle üretilir, elle elenir.
6. **Sayfalı yükleme** (bitti): `node scripts/atessu-dizin.mjs` hafif dizini (`atesSuVeri/dizin.ts`) ve bölge parçalarını (`atesSuVeri/p/<bolge>.ts`, `yan-<bolge>.ts`) üretir; hikâye sırası `veri/atessu-sira.json` (yalnız sona ekle). İstemci gövdeleri `import()` ile bölge bölge yükler (`atesSuYukle.ts`; haritada görünen bölge + komşuları, oyunda bölümün bölgesi); sunucu/edge/sınamalar `atesSuVeri/tum.ts` ile hepsini eşzamanlı görür (Vite bunu `bos.ts` yapar).

## Ekonomi
- **Elmas**: bölüm başına en iyi skor (tekrar oynamak yükseltir); toplamı yan bölümleri açar. Eşik: bölge içindeki ana durakların elmasının ≈%70'i.
- **Para**: hikâye 10–20, yan 20–50. Harcama: teçhizat dükkânı (bölge başında), kostüm/renk (yalnız görünüş), ipucu (bölümün çözüm gösterimi).
- **Can** (isteğe bağlı kip): 3 başlangıç, en çok 9; yan ödül +1. Bitince bölge başı. Çocuk dostu olsun diye **varsayılan kapalı**, para cezası yok.
- **Harita parçası**: her bölgenin son hikâye durağı.

## Teçhizat listesi (öneri; etkiler küçük ve isteğe bağlı)
| Teçhizat | Etki |
|---|---|
| Paslı Pusula | haritada sıradaki durağı parlatır |
| Kaya Eldiveni | ağır taşı %25 hızlı iter |
| Ateşböceği Feneri | karanlık bölümlerde görüş yarıçapı |
| Yaylı Ayakkabı | tek seferlik çift zıplama (bölüm başına 1) |
| Buz Kalkanı | Kor bir kez suya değerse sönmez |
| Yağmurluk | Damla bir kez lava değerse buharlaşmaz |
| Mıknatıslı Kemer | 2 kare yakındaki elmasları çeker |
| Kum Saati | düşen tahtaları 1 sn geç düşürür |
Etkiler motor yerine fizik ayarına (`hazirla` seçenekleri) bağlanır; sunucu otoritesi korunur (teçhizat görünümde, fizik iki istemcide aynı).

## Aşamalar
1. **A0 (bitti)** altyapı + 13 bölüm haritada.
2. **A1** bölüm biçimi v2 (JSON + kimlik) ve düzenleyici; bölge 1–2'yi 10'ar hikâyeye tamamla. Hesaba kalıcı ilerleme (Supabase tablo `atessu_ilerleme`, kişi başı; masa bitince birleştir — yeni göç dosyası, uzaktaki veritabanına elle uygulanır).
3. **A2** çözücü + yan üreteç; bölge 1–4 için 140 yan bölüm. Dükkân ve teçhizat etkileri.
4. **A3** bölgeler 5–10 (yeni düzenekler), kovalamaca bölümleri, bölge sonu ara sahneleri (kısa resimli anlatı + sesli anlatıcı `ses/senaryolar.json`).
5. **A4** bölgeler 11–20, laboratuvar ve son; başarımlar, haftalık "günün yan bölümü".

## Ek öneriler
- **Tek kişilik kip**: iki karakteri sırayla yönetme (Sekme ile değiş) — yan bölümlerin çoğu tek kişiyle de oynanabilsin.
- **Yıldız sistemi**: elmas + süre + ölümsüz → 3 yıldız; elmas eşiği yerine yıldız eşiği daha anlaşılır olabilir.
- **Erişilebilirlik**: balon metinleri sesli okunabilsin (mevcut anlatıcı altyapısı), renk körü için sıvılarda desen.
- **Haritada karakter yürüyüşü**: durak seçince Kor ve Damla yol boyunca yürür (SVG `getPointAtLength`).
- **Paylaşılan ilerleme**: iki oyuncu farklı ilerlemedeyse masa, *ikisinin de açtığı* durakları açık sayar.
- **Bölüm yorum/oy**: üretilmiş yan bölümler için "beğendim" sinyali; düşük puanlılar havuzdan çıkar.
- **Hile sınırı**: elmas zaten bölümdeki gerçek sayıyla sınırlı; para/can motor içinde hesaplanır, istemci bildirmez.

## İsteklerin yol haritası (Aralık 2026)
| # | İstek | Durum |
|---|---|---|
| 1 | Hikâye: Dr. Ducktor, Kor/Damla, simya, can/ruh, açık uçlu son (`docs/atessu-hikaye.md`) | ✅ |
| 2 | Envanter + sandıklar (malzeme, can, para) | ✅ |
| 3 | Simya tezgâhı ve tarifler | ✅ |
| 4 | Dört yapraklı yonca (şans, sandık iyileştirme, Altın Yonca) | ✅ |
| 5 | Genişletilmiş hikâye: 11 diyar, 110 bölge (belgede) | ✅ belge · ⏳ oyunda 3 bölge oynanır |
| 6 | Konuşan, hareketli ara sahneler + Işıltı rehberi | ✅ |
| 7 | Dr. Ducktor çiziminin düzeltilmesi | ✅ |
| 8 | Daha çok sahne (bütün duraklar, kamplar, bölge giriş/çıkış) | ✅ |
| 9 | Ayrı düşme bölümleri (bağ çubuğu) | ✅ Çatlak Mağara, Yarık Vadi, Ayna Kuyusu… |
| 10 | İksir etkileri (Taş Deri, Bağ, Tüy, Yankı/Çift Ses, Arınma, Gölge Pelerini, Dönüşüm) | ✅ |
| 11 | Canlıya alma | ✅ main'e gönderildi |

### Sıradakiler (kalan)
- Diyar IV ve sonrası: belgedeki 110 bölgenin oyuna aktarılması (her bölge 10–50 bölüm).
- Güncel iş listesi: `docs/atessu-kuyruk.md` (tek kaynak). Barınak, mektuplar, toast ve ara hikâyeler bitti.
