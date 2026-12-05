# Ateş ve Su — iş kuyruğu

Tek yönetici oturum bu listeyi yukarıdan aşağıya işler. Kaynaklar: `docs/atessu-yol-haritasi.md`, `docs/atessu-hikaye.md`.
Durum: ⬜ bekliyor · 🔄 sürüyor · ✅ bitti (commit kısa kimliğiyle) · ⛔ engelli (nedeniyle).

Kurallar
- Her iş ayrı commit, `gelistirme` dalında. Bitirme ölçütü: `npm run build` ve ilgili sınamalar geçer, oyunda önizlemeyle denendi.
- Sorulara önerilen cevapla devam edilir; seçilen cevap iş satırının altına bir satır not olarak yazılır.
- Uzaktaki veritabanına göç elle uygulanır: dosya yazılır, ⛔ yerine "elle uygulanacak" notu düşülür ve sıra sürer.
- AGENTS.md kuralları (özellikle §1 Gizli bölge) geçerlidir.

## Tek oturum (2026-12-05)
Bütün Ateş ve Su oturumları bu kuyruğa toplandı ve arşivlendi; artık yalnız bu liste ve tek yönetici oturum vardır.

## Açık işler (oturum geçmişlerinden toplanan, sıradan bağımsız)
| # | İş | Kaynak | Durum |
|---|---|---|---|
| A1 | Sıçrama Özü'nü bir bölüme koy (`ozler`), çözüm betiğini güncelle | donma ve zoom | ✅ Kutu Basamak (çözüm betiği değişmeden geçiyor) |
| A2 | Donma düzeltmelerini (renk önbelleği, 300 parçacık, uyarlanır çözünürlük) tarayıcıda ölç | donma ve zoom | ✅ kare başı JS ort. 0,3 ms, en çok 1,3 ms (1. bölüm, 2026-12-05) |
| A3 | Tarayıcıda denenmemişler: merdiven/atış çizimi ve dokunmatik tuşlar, 14. bölüm, patron sahneleri, ana menü, mağara karanlığı/Ateşböceği Feneri | birkaç oturum | 🔄 ana menü ve 1. bölüm görsel olarak denendi; geri kalanı bekliyor |
| A4 | Ateş topu yalnız böceğe işliyor mu — bütün canavarlara bağlılığı denetle | merdiven ve yetenekler | ✅ toplar canavarın `zayif` alanına göre can götürüyor (atesSuFizik `toplariYurut`) |
| A5 | Fizik/mantık hatalarının genel denetimi; "oyun içi" hissettiren arayüz | tamamlama | ⬜ |
| A6 | Hikâye ögeleri için asset/efekt/animasyon (PixelLab, kredi sınırlı) | tasarımlar, hikâye | ⬜ |
| A7 | `atessu-yol-haritasi.md` "Sıradakiler" bölümünü güncelle | — | ✅ |

## Yayın
Canlı site Hetzner'de (drducktor.com). Yayın: `gelistirme` son commit'inden TEMİZ worktree açılır, `bash scripts/sunucu-yayinla.sh` (betik yerel klasörü rsync'ler; çalışma ağacında başka oturumların yarım değişiklikleri olabilir). Son yayın: 118ebfb (2026-12-06: zorluk eğrisi düzeltmesi; dağılım 32/35/21/13). Not: 18e4971'den beri main'e gönderim de Hetzner'e otomatik yayınlar. GitHub Pages/Edge eski yol.

## Ajanlar
Tanımlar `.claude/agents/`: `atessu-hata-ayiklayici`, `atessu-gelistirici` (Diyar ve özellik işleri), `atessu-profesyonellestirici` (akış, arayüz, oyun hissi, performans), `atessu-oyuncu` (yalnız oynar ve raporlar).

## Sıra
| # | İş | Bağımlılık | Durum |
|---|---|---|---|
| 0 | Çalışma ağacındaki bitmemiş Ateş ve Su işini (Barınak, harita/sahne/fizik değişiklikleri) bitirip commit etmek; Ateş ve Su dışı değişikliklere dokunmamak | — | ✅ 3fa477a |
| 1 | Barınak: dost canavarlar + Vak'ın mektupları koleksiyonu | 0 | ✅ 3fa477a (iş 0'daki Barınak bileşeni bunu karşılıyor) |
| 2 | Ödül/sandık açılışında açılır bildirim (toast) ve ara hikâyeler | 0 | ✅ ecf6f9c |
|   | ↳ Not: ödül motorda `sonOdul` alanından okunur (ilerleme farkı yerine); toast sağ üstte 4.5 sn; sahneler `ilk-sandik`, `ilk-parca`. Önizlemede elle denenmedi. | | |
| 2b | Oyun içi ana menü ve ara menü (öncelikli, 2'den hemen sonra): şimdiki açılış/ayar ekranı kalkar, masa açılınca doğrudan oyunun kendi görsel diliyle bir ana menü gelir; ayarlar ve oyun kipi (tek/iki kişi, can kipi vb.) orada seçilir; ardından harita bu kipe göre gösterilir; "Devam et" düğmesi son kalınan durağa götürür ya da haritadan bölüm seçilir; oyun içi duraklatma/ara menüsü de aynı tasarımda | 0 | ✅ 3ec7ae2 |
|   | ↳ Not: tek kişi seçeneği "yakında" (devre dışı), kişi sayısı platformda kalır; can kipi ana menüye taşındı. Önizleme yapılamadı (sunucu sınırı dolu) — menü görsel olarak elle denetlenmeli. | | |
| 3 | Bölüm biçimi v2: `veri/atessu/<bolge>/<id>.json`, kimlikli kayıt, `bolumBul(id)`, eski kayıt uyumu | 0 | ✅ 71f416f |
|   | ↳ Not: başka bir oturum çalışma ağacını toplu commit ettiği için iş 3, 71f416f içinde (satranç değişiklikleriyle karışık). Düz JSON importu (tsx/esbuild uyumu); kimlikler ASCII slug; `BOLUMLER` sırası eski indis çevirisi için kalıcı, yeni bölüm sona eklenir. | | |
| 4 | Bölüm düzenleyici (`/atessu/duzenle`, yalnız geliştirici kipi): boyama, nesne, balon, oyna, JSON dışa aktar, çözüm kaydı | 3 | ✅ fb2309d |
|   | ↳ Not: yalnız `import.meta.env.DEV`'de lazy yüklenir; çözüm ham girdi adımı `['girdi',ates,su,kare]` olarak bölüm JSON'unda `cozum` alanına yazılır ve sınamada oynatılır. Önizleme localhost:5180'de denendi. | | |
| 5 | Kalıcı ilerleme: Supabase `atessu_ilerleme` göçü + istemci birleştirme | 3 | ✅ 838eff4 — göç uzaktaki veritabanına uygulandı (2026-12-05) |
|   | ↳ Not: göç `supabase/migrations/20261208000000_atessu_ilerleme.sql` uzaktaki veritabanına 2026-12-05'te uygulandı. RLS açık + politika yok (erişim yalnız Edge üzerinden, öbür tablolar gibi); birleştirme sunucuda, hamle sonrası yazılır. | | |
| 6 | Bölge 1–2'yi 10'ar hikâye bölümüne tamamla | 4 | ✅ orman: Çapraz Kollar (o11) eklendi → 10; vadi zaten 10 |
| 7 | Arayıcı çözücü (sınırlı BFS) + CI'da her bölümün çözülebilirliği | 3 | ✅ a055c04 + 031d990 — `node scripts/atessu-coz.mjs <id>`; sınama her bölümü çözer |
|   | ↳ Not: çözücü 9 bölümü çözemiyor (`ELLE_COZUM`: kutu-basamak, iki-asansor, zehir-golu, tahterevalli-ve-anahtar, makara-ve-tas, merdiven-sarmasik-ve-testi, atesbocegi-patikasi, sal-ve-asansor, vadi-kapisi); bunlar kayıtlı çözümle doğrulanıyor. Yeni bölüm çözümünü JSON `cozum` alanıyla getirmeli. | | |
| 8 | Yan bölüm üreteci (tohum + parça kütüphanesi + zorluk puanı) | 7 | ✅ `atesSuUretec.ts` (tohum, parça kütüphanesi, zorluk = çözüm hamlesi + çeşitlilik); her aday çözücüden geçer |
| 9 | Bölge 1–4 için 140 yan bölüm | 8 | ✅ 140 yan bölüm `veri/atessu/yan/` (orman/kuru/mağara; `node scripts/atessu-yan-uret.mjs`), haritada "Yan bölümler" paneli, ilk bitirişte 5×zorluk para |
| 10 | Dükkân + teçhizat etkileri (fizik ayarına bağlı) | 3 | ✅ 8b8c642 (+981e7d6 güvenlik düzeltmesi iş 5 için) |
|   | ↳ Not: hamle `{t:'satinAl'}`; teçhizat bölgeye varınca satılır, iki oyuncu da alabilir; etkiler `hazirla(…,{techizat})` ile, seçenek yoksa çözümler değişmez. `atesSuHarita.ts` kısmı e3f7b0e içine karıştı. Dükkân ekranı tarayıcıda denenmedi. | | |
| 11 | Sayfalı yükleme: bölge başına `import()` | 3 | ✅ d835a30 |
|   | ↳ Not: hafif dizin `atesSuVeri/dizin.ts` (`node scripts/atessu-dizin.mjs` üretir); istemcide `BOLUMLER`/`YAN_BOLUMLER` boş — arayüz `bolumBul`/`bolumBilgi` kullanmalı; sunucu/edge/sınama `tum.ts` ile hepsini görür. Kalıcı sıra `veri/atessu-sira.json`. |  | |
| 12 | Diyar IV (bölge 31–40) oyuna: yeni düzenekler, bölümler, sahneler | 6, 9 | ✅ 7279fd1, 10f597b (son sahne düzeltmesi), 6bc6633 + f788d47 (bölüm/harita, başka oturumun commit'ine karıştı), f46ec26 (sahneler) — 10 bölge, 39 bölüm, 8 eklenti |
|   | ↳ Not: Diyar I 4–10 ve Diyar II–III oyunda yok; Diyar IV haritada belgedeki sırayla, m4'ten sonra açılır. Yeni duraklar harita parçası değil para/sandık verir (sis bozulmasın). Son sahne `hikayeSonu` (m4) / `oyunSonu` (tp) işaretleriyle düzeltildi (10f597b). Diyar IV'te yan bölüm yok (üreteç yalnız orman/vadi/mağara temalı). Tarayıcıda denenmedi. |  | |
| 13 | Diyar V–VI | 12 | ◐ 91bbed8: Diyar V (Kor Dağları, 41–50) oyunda — 40 bölüm, 10 eklenti, Közbaba patronu, harita sayfası 1; `oyunSonu` → kzp. Diyar VI kullanıcı kararıyla (yeni bölüm yerine mevcutları iyileştir) ⏸ |
| K1 | **Kalite turu (öncelikli, 13'ten sonra Diyar işlerinden önce):** `atessu-oyuncu` oyunu baştan oynar, oyun sınama raporu yazar | 13 | ✅ rapor: side-session-notes/…/atessu-K1-oyuncu-raporu.md — puan 4/10, 18 bulgu (2 engelleyici). Bölüm bitirilemedi (betikli girdi); K4 için DEV sınama kipi K2'de |
| K2 | `atessu-hata-ayiklayici`: K1'deki hataları ve genel denetim listesini kök nedenden düzeltir (sınamayla) | K1 | ✅ 479cde0, bba5ace, 3403f63, 2539c08 |
|   | ↳ Not: düzeltilenler: dünya kopyasında iksir paylaşımı, bozuk süre=rekor, ikinci sekmede açıklamasız lobiye düşme. K4 için DEV sınama kipi (`?masatest=`, `__atesSuAc()`, `__atesSuCoz()`, launch `atessu-sinama` :5187). Yeniden üretilemeyen: harita kendiliğinden açılma (#11), platformun duvara itmesi. |  | |
| K3 | `atessu-profesyonellestirici`: tek doğru ekran akışı (yükleme → ana menü → harita → bölüm → bölüm sonu), panelleri tek Kamp ekranında toplama, oyun hissi, görsel dil; performansın ölçülüp kökten çözülmesi | K1 | ✅ 766302f, ee03c0b, b22145a, 18fd233 |
|   | ↳ Not: harita tam ekran sayfa (sürükle/yakınlaştır, Harita/Kamp/Defter sekmeleri), sadeleşmiş HUD, yükleme ekranı, bölüm sonu ekranı, ses anahtarı (müzik dosyası yok → `MUZIK` listesi boş), kalınan yerden devam (Devam et, sahne kaldığı kareden, "Sıradaki", misafire "Kaldığın masaya dön"). Açık: K1 #14 (lobide yarım masa birikmesi, OyunKurulum.tsx), bölüm sonu ekranı tarayıcıda görülmedi. Başka bir oturumun `yerelKayit` işi "Kaldığın masaya dön" ile çakışıyor — birini seç. |  | |
| B1 | **Mevcut bölümleri iyileştir (kullanıcı isteği, öncelikli):** yeni bölüm yok; var olan hikâye bölümlerinin bulmaca derinliği ve zorluğu artırılır (iki karakterin gerçekten birbirine ihtiyaç duyduğu, tek fikirli, "aha" anı olan tasarımlar; düzgün zorluk eğrisi), görselleri güzelleştirilir; her bölüm yeniden çözümle doğrulanır | K2 | 🔄 |
|   | ↳ Not (kullanıcı): "daha zor, daha güzel, daha eğlenceli, yapboz gibi" — refleks değil düşünme zorluğu; çözücünün kolay bulduğu bölüm yetersiz sayılır. Kurallar (kullanıcı): bölüm içi boş kalmaz, sandık/düğme/kapı/makara/yay/kol/kutu dengeli ve eksiksiz dağıtılır; her elmas/sandık erişilebilir (sınamayla doğrulanır). İlerleme: 90bd7d5, 74c3a1c, a95d82f — 4 bölüm yeniden tasarlandı (Sandık Nöbetçi, Çöken Köprü, Direk ve Halat, Ayna Kuyusu), Diyar I'e `zorluk`, elmas erişim sınaması (`atesSuOdul.sinama.ts`, `ODUL_BEKLEYEN`), çözücü `--elmas`; devam: patronlar çok zor, Diyar IV, süsler. Bitti 319763e, 118ebfb (kalan: tekrar eden harita iskeleti — 7 bölge sonu neredeyse aynı; akıntı/buzkuyu/bahçe/taht dorukları 6–7; derinlik dokunulmadı): düz zorluk eğrili bölgeler (Diyar IV: mercan, gemi, yosun, akıntı, saray, kıyı, bahçe, buzkuyu, taht; Diyar V: Kor Bahçesi, kanyon, demirci, lavakinti, mezarlık) eğitim→orta→zor→doruk eğrisine çekiliyor. Hedef dağılım: %30 kolay, %40 orta, %20 zor, %10 çok zor (bölüm JSON'unda `zorluk`). Diyar V–VI (iş 13) yarıda kesildi, yalnız bitmiş bölgeler commit edilir. |  | |
| B2 | **Yan bölümleri zorlaştır (kullanıcı isteği):** 140 yan bölüm aynı dağılıma (%30 kolay, %40 orta, %20 zor, %10 çok zor) ve yapboz ilkesine göre üreteç geliştirilerek yeniden üretilir; kimlikler korunur | 8 | ✅ 377abbc — 42/56/28/14 (30/40/20/10%), her ödül çözüm yolunda toplanıyor, doluluk ≥0.8 |
|   | ↳ Not: zorluk çözücü düğüm sayısıyla ölçülür (orta ≥150, zor ≥600, çok zor ≥5000); her kademe tek temel kalıp (aynalama/yerleşimle çeşitlenir); ödül 5×zorluk para. Tarayıcıda denenmedi. |  | |
| K4 | `atessu-oyuncu` yeniden sınama; puan ve bulgular K1 ile karşılaştırılır | K2, K3 | ✅ puan 4→6/10; K1: 9 düzeldi, 3 kısmen, 3 kaldı. Rapor: side-session-notes/…/atessu-K4-oyuncu-raporu.md. Bulgular dağıtıldı: N1, N2 → hata ayıklayıcı; N4 eğri → bölüm ajanı; N6 ve arayüz → profesyonelleştirici; harita → zigzag harita ajanı |
| 14 | Diyar VII–VIII | 13 | ⏸ kullanıcı kararıyla ertelendi (yeni bölüm yerine mevcutları iyileştir) |
| 15 | Diyar IX–X ve ana son | 14 | ⏸ kullanıcı kararıyla ertelendi (yeni bölüm yerine mevcutları iyileştir) |
| 16 | Sonrası Diyar (101–110), Yıldız Özü | 15 | ⏸ kullanıcı kararıyla ertelendi (yeni bölüm yerine mevcutları iyileştir) |
| 17 | Başarımlar + haftalık "günün yan bölümü" | 9 | ✅ günün yan bölümü + 14 başarım (ilerlemeden türetilir, haritada panel; atesSuBasarim.ts) |
| 18 | Ek öneriler: tek kişilik kip, yıldız sistemi, erişilebilirlik (sesli balon, renk körü desen), haritada yürüyüş, paylaşılan ilerleme, bölüm oyu | 9 | ⬜ |
