# Ateş ve Su — İyileştirme planı (2026-12-06)

Amaç: oyunu "web sayfası" hissinden profesyonel bir oyuna taşımak. Kaynaklar: kod denetimi, K1/K4 oyuncu raporları, `atessu-kuyruk.md`.
Durum: ✅ bitti · 🔄 sürüyor · ⬜ bekliyor. Öncelik: **Y** yüksek, **O** orta, **D** düşük.

## 0. Bu oturumda yapılanlar
| İş | Durum |
|---|---|
| Oyun açılışta tam ekran (CSS); ilk dokunuş/tuşta gerçek tam ekran + yatay kilit; kullanıcı kapatırsa tercih saklanır (`atessu-tam`) | ✅ `AtesSuMasa.tsx` |
| Hikâye ekranı tam ekran: sahne üstte (en-boy korunur), konuşma paneli altta — yazı karakterlerin ve oyundaki balonların üstüne binmez; büyük, ekrana göre ölçeklenen yazı; 44px dokunma hedefleri; safe-area | ✅ `AtesSuSahne.tsx`, `atessu-sahne.css`, `atessu-tema.css` |
| Hikâye açılırken arka plan ilk kareden opak (eskiden açılış geçişinde oyunun balonu sızıyordu) | ✅ |
| Sahne çiziminde her karede `getComputedStyle` → önbellek | ✅ |
| **H0 (kullanıcı bildirdi):** katı mor düğmeye basınca karakterler, sıvılar ve mekanizmalar kayboluyordu (ör. Direk ve Halat). Kök neden: tam basılmış düğmenin gölge yüksekliği eksiye düşüyor, `yd` eksi yarıçapla `arcTo` çağırıyor, tarayıcı `IndexSizeError` atıyor ve kare her seferinde arka plandan sonra kesiliyordu. `yd` (AtesSuMasa + atesSuMekanizma) artık eksi/sıfır en-boyda çizmiyor; `ciz` hata yakalayıp tuval durumunu sıfırlıyor ve hatayı bir kez günlüğe yazıyor | ✅ tarayıcıda yeniden üretildi ve düzeldiği görüldü |
| H1 dokunmatik `Tus`/`Kol` modül düzeyine taşındı (`DokunTus`, `DokunKol`): yeniden render'da düğme yeniden kurulmuyor, kolun durumu korunuyor | ✅ |
| H2 uyarlanır çözünürlük: kazançsız düşürmeden sonra kare süresi "taban" olur, ×1,3 aşılmadıkça yeniden düşürülmez (salınım bitti); sınama eklendi | ✅ |
| H3 sekme gizlenince müzik duraklar, dönünce sürer | ✅ |
| H4/H5 mobil düzen: cover bölümün %12'sinden fazlasını gizleyecekse (dikey her zaman, 812×375 yatay) bölüm sığdırılır, yakınlaşma kapanır — kapılar artık HUD altında kesilmiyor, yanlardaki boşluk tuşlara kalıyor; dikeyde bölüm üstte, altında "yan çevir" ipucu ve ipucu bandı; yatayda ipucu bandı tuşları örtmesin diye HUD altına; ana/ara menü alçak yatay ekranda iki sütun (H4b) | ✅ 375×812, 812×375, 1280×800'de denendi |

## 1. Hatalar
| # | Hata | Kanıt | Öncelik |
|---|---|---|---|
| H1 | `Kol` ve `Tus` bileşenleri render içinde tanımlı → her üst render'da yeniden kurulur; elmas alınınca sürükleme kolu donar, basılı tuş bırakılmış sayılır | `AtesSuMasa.tsx` (~406, ~413) | ✅ |
| H2 | Uyarlanır çözünürlük 30 fps'e kısılmış cihazda (iOS düşük güç) her ~30 sn düşür/yükselt döngüsüne girer → tuval bulanıklaşıp netleşir | `atesSuCozunurluk.ts:14-17` | ✅ |
| H3 | Sekme gizlenince (`visibilitychange`) müzik sürer; iki cihazda karşı taraf "durdu" görür, bildirim yok | `atesSuSes.ts`, `AtesSuMasa.tsx` | ✅ |
| H4 | 812×375 yatay ekranda HUD çakışması (başlık/duraklat/çipler); kırılım noktaları tutarsız (520 vs 560px) | `atessu.css:46`, `AtesSuHarita.tsx:163` | ✅ |
| H4b | 812×375'te ana menü ve duraklat menüsü dikeyde taşıyor (başlık ve alt satır kesik) | `atessu-menu.css` | ✅ |
| H5 | Dikey ekranda tuval çok küçük, ipucu bandı alanın yarısını kapatıyor | `atessu.css:20` | ✅ |
| H6 | Sahne/defter tuvallerinde DPR yok → retinada bulanık | `AtesSuSahne.tsx`, `AtesSuDefter.tsx:110` | O |
| H7 | Tema değişince menü/harita/defter/sahne renk önbellekleri tazelenmez | `AtesSuMenu.tsx:150`, `AtesSuHarita.tsx:180,488`, `AtesSuDefter.tsx:66` | D |
| H8 | Uzak oyuncu ara değeri hızı doğrudan yazıyor → konum zıplaması | `AtesSuMasa.tsx:283-303` | O |
| H9 | `atessu-son-masa` kimliğe bağlı değil (başka hesapla izleyici olur) — K4 N1 | `AtesSuMasa.tsx` | O |
| H10 | `?masatest` yönlendirmede düşüyor — K4 N3 | yönlendirme | D |
| H11 | Lobide yarım masa birikmesi — K1 #14 | `OyunKurulum.tsx` | O |
| H12 | Tanıtım sayfasında bölüm sayısı çelişkili (106/111), zorluk ölçeği 10'luk/5'lik karışık — K4 #7, N8 | `src/vitrin/tanitim/veri.ts:495,506` | D |
| H13 | Bölüm verisinde `zorluk` alanı eksik: `bahce`, `buzkuyu`, `taht` | `veri/atessu/` | O |

## 2. Cihaz uyumluluğu
- **Y** `100dvh` için `100vh` yedeği (eski iOS / Android WebView).
- **Y** Toast ve tüm üst katmanlar `env(safe-area-inset-*)` kullanmalı (çentik). Sahne katmanı ✅.
- **Y** Dikey tutuşta "telefonu çevir" ekranı ya da dikeye özel düzen (tuval tam genişlik, tuşlar altta büyük).
- **O** iOS Safari: Fullscreen API yok → "Ana ekrana ekle" (PWA, `display: fullscreen`, manifest) önerisi; şimdilik CSS tam ekran.
- **O** Dokunmatik algılama `maxTouchPoints` yerine ilk `pointerType==='touch'` ile (dokunmatik dizüstüde tuşlar baştan çıkmasın).
- **O** ≤380px genişlikte iki kişilik tuşlar 48px → yerleşim yeniden; tuş boyutu ayarı.
- **D** Gamepad API desteği (iki kol ile yan yana oyun).

## 3. Performans (kalıcı)
- **Y** Kare başına bellek ayırmayı sıfırla: `konumAl` flatMap'leri, `araDeger` spread'leri, `animYurut` içindeki `new Map`/`filter().slice()`, bağlantı hedefleri için her karede `new Set` → bölüm yüklenince bir kez hesapla, diziler yeniden kullanılsın.
- **Y** `shadowBlur` (~34 yer) ve her karede `createLinearGradient/RadialGradient` → hazır görsele (OffscreenCanvas önbelleği) çevir; ateşböceği ışıltısındaki gibi.
- **Y** Tuval boyutu her kare `clientWidth` okuyarak değil `ResizeObserver` ile; `getContext` ref'te.
- **O** Durağan katman önbellek anahtarı her karede `join` ile kuruluyor → sürüm sayacı.
- **O** Ağ: her pakette tüm dünya yerine fark (değişen nesneler) gönder.
- **O** Ölçüm kapısı: DEV'de kare süresi p95 hedefi ≤ 8 ms (orta mobil); `scripts/` altında uçtan uca ölçüm betiği, her yayında çalışsın.

## 4. Arayüz / oyun hissi
- **Y** HUD sadeleştirme ve ölçekleme (yatay telefon), tüm düğmeler ≥44px.
- **Y** Oyun içi balon (`atesSuBalon.ts`): çok satırlı balonların HUD/ipucu bandıyla çakışmaması, ekran kenarına yaslanma; yazı boyu ekrana göre.
- **O** Dükkân, toast, ara menü, bölüm sonu ekranları tarayıcıda hiç görülmedi → gözden geçir (A3).
- **O** Geçişler: ekranlar arası tutarlı solma, yükleme ekranı → menü → harita akışında ani sıçramalar.
- **O** Ses: müzik dosyası yok (`MUZIK` boş) — en az menü/harita/oyun için 3 parça; ses efektlerinde ses düzeyi ayarı.
- **D** Erişilebilirlik: renk körü deseni (ateş/su havuzlarına doku), sesli balon (iş 18).

## 5. Oynanış ve bölüm uzunluğu
Bulgu: 251 bölümün 249'u **24×14 tek ekran**; hikâye bölümü çözüm ortancası ~5 sn hareket (23 betik adımı), yan bölüm ~11 sn. Bölümler kısa ve refleks ağırlıklı.
- **Y** Kayan kamera ile geniş haritalar: yeni hedef boyut 40–64 × 14–24 kare; bölüm 2–4 "oda"dan oluşsun, her oda bir fikir, son oda iki fikri birleştirsin. Motorda kamera takibi (iki karakteri birlikte izleyen, gerekirse uzaklaşan) şart.
- **Y** Hedef oynama süresi: kolay 1–2 dk, orta 2–4 dk, zor 4–7 dk (ölü/deneme dahil). Çözüm betiğinden süre ölçen sınama eklensin.
- **Y** Çok kısa bölümler yeniden tasarlanmalı: `obsidyen-ocagi`, `obsidyen-kaplumbaga`, `ejder-kalbi`, `kaya-yagmuru`, `demirci-golem`, `ates-kelebegi`, `magma-baligi`, `kul-yagmuru`, `mercan-kapisi`.
- **Y** Boş bölümler (hava oranı ≥0,84): `buzkuyu/kutup-suyu`, `derinlik/fener-baligi`, `gemi/egik-guverte`, `magara/konduktor-golem`, `mercan/hava-kabarcigi`, `vadi/asili-tuzaklar`, `yosun/yosun-tarlasi`.
- **O** Yan bölümlerde aynı çözümü paylaşan 22 bölüm (6 küme, ör. `yan-kuru-25/55/85`) → üreteçte çözüm imzası tekilliği zorunlu.
- **O** Yeni dinamikler: zaman baskısı olmayan "kontrol noktası" (uzun haritada ölünce baştan değil), isteğe bağlı yıldız hedefleri (süre / tüm elmas / ölmeden), gizli oda, iki karakterin rol değiştirdiği (taşıma, ip, ağırlık) bulmacalar, bölüm içi kısa anlatı anı.
- **O** Zorluk eğrisi: bölge içinde eğitim → orta → zor → doruk; `zorluk` her bölümde zorunlu, sınama denetlesin.

## 6. Yeni bölüm kontrol listesi (aynı hatalar tekrarlanmasın)
Her yeni ya da yeniden tasarlanan bölüm, birleştirmeden önce:
1. `zorluk` alanı var ve bölgenin eğrisine uyuyor.
2. Kayıtlı `cozum` var, sınamada oynatılıp geçiyor; çözücü bulamıyorsa `ELLE_COZUM` gerekçesi yazılı.
3. Çözüm süresi hedef aralıkta (§5), en az iki ayrı "fikir" içeriyor; iki karakter birbirine gerçekten ihtiyaç duyuyor.
4. Her elmas/sandık erişilebilir (`atesSuOdul.sinama.ts`), hava oranı < 0,80, boş köşe yok.
5. Çözüm imzası başka bir bölümle aynı değil (yan bölümler dahil); düzen aynalama/kaydırma kopyası değil.
6. Oyun içi balonlar ve ipucu HUD ile çakışmıyor; 812×375 ve 375×812'de denendi.
7. Yeni çizim kodu karede bellek ayırmıyor, `shadowBlur`/gradient önbellekli; DEV kare ölçümü hedefte.
8. Çizim yardımcıları eksi/sıfır boyutla çağrılabilir: yarıçap ve en-boy her zaman sınırlanır (H0 dersi); yeni mekanizma her durumunda (basılı/açık/kapalı) tarayıcıda denenir, konsolda hata yok.
9. Hikâye sahnesi varsa satırlar ≤ ~140 karakter (panelde en çok 3–4 satır).

## 7. Önerilen sıra
1. ~~H1–H3~~ ✅; sırada: her bölümü her mekanizma durumuyla sahte tuvalde çizen bir sınama (eksi yarıçap / NaN yakalar) → 2. Mobil düzen: H4, H5, dvh/safe-area, dikey ekran → 3. Performans §3 Y maddeleri + ölçüm kapısı → 4. Kayan kamera + geniş harita altyapısı → 5. Kısa/boş bölümlerin yeniden tasarımı (§6 listesiyle) → 6. Arayüz §4 ve ses → 7. Yan bölüm tekillik + yeni dinamikler.


## Performans ölçümü (`npm run atessu:fps`)
`scripts/atessu-fps.mjs` her bölgeden bir bölümü kayıtlı çözümüyle `sinama/atessu-fps.html` sayfasında gerçek oyun çizimiyle oynatır
(başsız Chromium, sunucu gerekmez). "İş" = bir karede fizik + canlandırma + çizim süresi. `--esik 16` ile yayın kapısı olur.

2026-12-06 (Faz 0–2 sonrası, af82f72):
- **Mobil** (444×259 @1,25, CPU 4× yavaş, dokunmatik kademe): iş p95 ortanca **8,3 ms**, en kötü 13,1 ms (Akıntı) → tüm bölgeler 60 fps bütçesinde (16,7 ms).
- **Masaüstü** (1280×720 @2 = 2560×1440 piksel): iş p95 ortanca 16,8 ms, en kötü 23,8 ms (Derinlik). Başsız Chromium GPU'suz
  (yazılımla boyar), bu yüzden büyük tuvalde dolgu ölçüme biner; gerçek masaüstü GPU'sunda daha düşük olmalı. Fizik her yerde ≤ 0,6 ms.
- Toplam piksel tavanı (1920×1080) sonrası **masaüstü**: iş p95 ortanca **11,8 ms**, en kötü 15,8 ms (Mezarlık) → tüm bölgeler 60 fps bütçesinde.

- **GPU ile ölçüm** (2026-12-06; betik artık varsayılan olarak donanım GPU'su kullanır, telefonlar da Canvas'ı GPU ile çizer;
  eski GPU'suz ölçüm `--gpusuz`): Görsel kademede telefon (812×375 @3) ve tablet (1180×820 @2), CPU 4× yavaş: karede ana iş
  parçacığı işi p95 ortanca **2,1 ms**, en kötü 3,2 ms; kare süresi her bölgede 16,7 ms (60 fps). Sürekli çizim darboğaz değil;
  gerçek cihazdaki donmalar tek seferlik işlerden: katman/tuval yeniden üretimi, yakınlaşmada görsel önbellek yeniden ayırma,
  takılmaların çözünürlüğü düşürüp yeni takılma doğurması (hepsi giderildi). Gerçek cihazda ölçmek için oyun adresine `?perf`.
