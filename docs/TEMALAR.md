# Oyun temaları

Tema = oyunun içindeki **bütün ögelerin** (zemin, tahta/kart/taş çizimi, işaretler, sayaç, düğmeler, animasyon ve ses tonu) yeniden tasarlandığı görünüm. Sistem rengi değişimi değildir.

## Altyapı (hazır)
- Kayıt: `src/temalar/tema.ts` → `OYUN_TEMALARI[oyun]` (`durum: 'hazir' | 'plan'`, `masa: true` = lobide kurucu seçer).
- **Kişisel tema**: oyuncu oyun sayfasındaki *Ayarlar → Tema*'dan seçer, hesabına yazılır (her cihazda aynı), yalnız kendi ekranını değiştirir. Oyun kökü `data-tema` alır; `styles/temalar/<oyun>.css` ögeleri yeniden biçimler.
- **Masa teması**: deste/taş seti herkes için aynı olmalıysa (Okey, Uno, Pişti, Domino) `oda.ayar.tema`.
- Kural: tema dosyası ayrı CSS parçasıdır; oyun açılmadan indirilmez. Görsel varlık gerekiyorsa SVG (satır içi) ya da AVIF, tema başına ≤ 60 kB.
- Erişilebilirlik: her tema AA karşıtlığını ve renk+simge kuralını korur; neon temalarda `prefers-reduced-motion` ışımayı kapatır.

## Hazır temalar
| Oyun | Temalar |
|---|---|
| Tabu | Mor Kart · **Gece Kulübü** (neon ışıma, parlayan kart/sayaç) · **Okul Defteri** (kareli kâğıt, el yazısı, üstü çizili yasaklar) |
| XOX | Kâğıt · **Kara Tahta** (tebeşir çizgileri) · **Neon** (parlayan tüp X/O) |
| Uno (masa) | Klasik · Sevimli Dostlar · Tropik Okyanus · Gece Parşömeni |
| Okey (masa) | Klasik · Şeker Pembe |

## Planlanan temalar (her oyun için)
| Oyun | Tema fikirleri |
|---|---|
| Tabu | Stüdyo Yarışması (LED tabela, alkış) · Kamp Ateşi (ahşap tabela kart, kıvılcım) |
| Çiz Bil | Beyaz Kâğıt · Grafiti Duvarı (sprey fırçalar) · Kara Tahta (tebeşir, silgi tozu) · Mağara Duvarı (kömür, toprak boya) |
| Harita Hâkimi | Anadolu (bölge haritası, kale taşları) · Takımada (adalar, köprüler) · Galaksi (gezegenler, uzay üsleri) · Ortaçağ Parşömeni |
| Aramızdaki Yabancı | Casus Filmi (dosya klasörleri, damga) · Uzay Gemisi |
| Kurt Gecesi | Köy (ay ışığı, fener) · Gotik Şato · Kar Kasabası |
| İsim Şehir | Okul Kâğıdı · Gazete Bulmacası |
| Kilitli Oda | Müze Soygunu · Denizaltı · Büyücü Kulesi (özgün) |
| Okey ailesi | Kahvehane (mermer masa, çay bardağı) · Saray (kadife, altın varak) · Gece (koyu ıstaka, ışıklı taşlar) · Minimal |
| Uno | Piksel (8-bit) · Çini (İznik deseni) · Gelecek (holografik) |
| Pişti | Çini Deste (lale/karanfil yüz kartları) · Kumarhane yerine **Bahçe** (yeşil çuha, sarmaşık) |
| Domino | Fildişi (siyah zemin, pirinç çivi) · Ahşap |
| Go | Mermer · Yıldızlı Gece (takımyıldız çizgileri) · Kâğıt (sumi mürekkep) |
| Çizgi Yarışı | Metro Haritası · Yarış Pisti · Nehir (kayıklar) |
| XOX | Kumsal (kuma çizim, deniz kabuğu O) · Buzlu Cam |
| Tavla | Sedef kakmalı · Modern beyaz · Ahşap kahvehane |
| Satranç / Dama | Mermer · Ahşap · Cam · Piksel |

## Özgünlük (telif) durumu
MeDSor'dan gelen ve tanınmış karakterlere benzeyen bütün çizimler **özgün olanlarla değiştirildi** (2026-11-30):
- Uno "Sevimli Dostlar" figürleri → **Tilki Fındık** (hediye), **Kirpi Diken** (siper), **Bukalemun Renk** (rengin hepsini at), **Fırtına Baykuşu** (herkes 1 çeker) — `components/masa/uno/figurler.tsx`.
- Okey "Şeker Pembe" taş arkası ve sahte okey → gülen lolipop (`okey/Tas.tsx SekerYuzu`).
- Uno "Gece Parşömeni" → dörde bölünmüş arma yerine pusula yıldızı, kalkan yerine kemerli pencere, şimşek yerine hilal; renkler lal/kehribar/yosun/gece mavisi, tek altın ikincil.
- İç kimlikler de nötr: okey teması `seker`, Uno temaları `tropik`/`gece`, figürler `tilki/kirpi/bukalemun/baykus`.
Kural: yeni tema ya da karakter tanınmış bir eser/marka/karakterin adını, silüetini veya ayırt edici özelliklerini taşımaz.
