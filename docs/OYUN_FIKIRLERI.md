# Oyun fikirleri ve çok oyunculu geliştirme planı

Öncelik: **birlikte oynanınca eğlenen** oyunlar. **Her oyun 2 kişiyle de oynanabilir olmalı** (küçük masa kipi: ortak kip, sırayla rol, belki-yabancı gibi), en çok 10 oyuncu (sunucu odası ve arayüz bu sınıra göre tasarlanır).
Katalog: `src/vitrin/katalog.ts` (yakında kartları burada). Tema fikirleri: `docs/TEMALAR.md`.

## 0. Bütün oyunlar için ortak kurallar (her yeni oyun bunları sağlamadan açılmaz)

**Erişilebilirlik ve anlaşılırlık**
- Her eylem klavye ile yapılabilir; odak halkası görünür; dokunma hedefi ≥ 44×44 px.
- Renk tek başına bilgi taşımaz: takım/oyuncu rengi + harf/simge (A/B, ✓/✗). Karşıtlık WCAG AA (metin 4.5:1).
- Süre, sıra, puan değişimleri `aria-live` ile duyurulur; `prefers-reduced-motion` açıkken animasyon kapanır.
- İlk kez oynayana 3 adımlık "nasıl oynanır" kartı; kurallar sayfası her oyunda (şema + örnek).
- Ekranda "şimdi ne yapmalıyım?" satırı her an bir cümle (ör. "Sıra sende: boş kareye dokun").

**Mobil yerleşim**
- Oyun alanı `container-type: size` ile ölçeklenir (yatay/dikey, katlanır ekran, iPad bölünmüş görünüm).
- Eylem düğmeleri başparmak bölgesinde (alt şerit, `env(safe-area-inset-bottom)`); klavye açıldığında giriş kutusu görünür kalır (`interactive-widget=resizes-content`).
- 10 oyunculu masada oyuncu şeridi yatay kayar, avatarlar küçülür ama ad + durum okunur kalır.

**Çok oyunculu dayanıklılık (sunucu otoritesi — mevcut altyapı)**
- Sunucu kuralları uygular, istemci yalnız görünümü çizer; gizli bilgi (el, kart) `gorunum()` içinde süzülür.
- Kopan oyuncu 60 sn içinde aynı koltuğa döner; dönmezse bot devralır (bot olan oyunlarda) ya da sırası atlanır.
- Oyun ortasında gelen izleyici olur; kurucu boş/bot koltuğu ona verebilir.
- Süreli oyunlarda saat sunucudadır (`sureSonu`), istemci saat farkını `pong` ile düzeltir.
- Her oyun motorunun `*.sinama.ts` dosyası: kurallar + rastgele tam oyun benzetimi + "durum düz JSON".

**Takip edilebilir tasarım (güncellemelere açık)**
- Her oyun: `motor/<oyun>.ts` + `components/masa/<oyun>/` + `styles/masa/<oyun>.css` + `styles/temalar/<oyun>.css`. Ortak parçalar (`OyuncuSerit`, sayaç, sohbet, sonuç) kopyalanmaz, paylaşılır.
- Görünüm sözleşmesi `tipler.ts`'te; arayüz yalnız sözleşmeye bakar → motor değişse de ekran kırılmaz.

## 1. Parti oyunları

### Tabu — ✅ oynanabilir (4–10 kişi)
Yapılanlar: yazılı/sesli kip, yasak kelime kök eşleşmesiyle kendiliğinden yakalanır, karşı takım TABU düğmesi, pas hakkı, sunucu saatli tur, 3 kişisel tema, 214 kart, 13 sınama.
Çok oyunculu geliştirmeler:
- [x] **Kart paketleri**: Genel (214), Türkiye (40), Spor (30), Bilim (25), Çocuk (30); kurucu birden çok seçer. Kalan: oyuncuların kart önerisi (onaylı).
- [ ] **Sesli kip için tarayıcı içi ses**: WebRTC (oda başına SFU gerekmez, ≤10 kişi için mesh yeter); bas-konuş düğmesi; düşük bağlantıda kapatılabilir.
- [ ] **Takım karıştır** ve **adil takım** düğmesi (lobide).
- [ ] Tahmin kutusunda "yakın!" ipucu (1 harf farkı) — yalnız tahminciye.
- [ ] Tur sonu özeti: bilinen/kaçan kelimeler, en hızlı tahmin, MVP.
- [ ] 3 takım kipi (6–10 kişi): sıra A→B→C, gözcüler iki rakip takım.

### Çiz Bil — ✅ oynanabilir (3–10)
Yapılanlar: kelime seçimi (kolay/orta/zor, zor ×1,5), canlı çizim **akış kanalı** (yalnız diğer oyunculara küçük parçalar; kopup dönene tam çizim), renk/kalınlık/silgi/geri al/temizle, “çok yakın” uyarısı, Türkçe harfsiz tahmin, 179 kelime, 11 sınama + uçtan uca betik.
Telefon Zinciri ✅ ayrı oyun olarak: **Çiz Zinciri** (herkes aynı anda; çizimler akışta yalnız saklanır, iletilmez; sergi). Kalan: Çiz Bil takım kipi, zamanla açılan harf ipucu, çizim tekrarı (geçmişte).
- Sırayla bir kişi çizer, diğerleri yazarak tahmin eder; erken bilen ve çizen puan alır. Kelime seçimi 3 seçenekten.
- Teknik: çizim **vektör vuruş** olarak gönderilir (nokta dizisi, 30 ms'de bir paket, Douglas-Peucker sadeleştirme) → 2G'de bile akıcı; geç katılan tam çizimi tek pakette alır. Geri al / renk / kalınlık / silgi / doldur.
- Kipler: Klasik · Takım · **Telefon Zinciri** (çiz → yaz → çiz… sonunda komik zincir gösterimi) · Hızlı (30 sn).
- Hile önlemi: tahmin = kelime ise sohbet yerine tahmin kutusuna düşer, başkalarına gizlenir.
- Erişilebilirlik: çizemeyen için "kelimeyi tarif et" alternatif hakkı (yazılı ipucu, puan yarı).

### Aramızdaki Yabancı — ✅ oynanabilir (4–10)
Yapılanlar: 4 kelime paketi, gizli kelime + 12 aday, ipucu turları (kelime yazılamaz), oy değiştirilebilir oylama, yakalanan yabancının tahmini, “kelimemi gizle” (basılı tut), 7 sınama.
Kalan: sesli tartışma kipi (süreli serbest konuşma), 2 yabancılı kip (8+ kişi).

#### İlk plan
Herkes aynı yeri/kelimeyi görür, bir kişi görmez. Sırayla soru-cevap, süre sonunda oylama; yabancı yakalanırsa yeri tahmin ederek kurtulabilir. Paketler: Mekânlar, Meslekler, Yiyecekler.

### Kurt Gecesi (5–10)
Gizli roller (kurt, köylü, gözcü, doktor, avcı). Gece eylemleri gizli seçim, gündüz tartışma + oylama. Sunucu anlatıcıdır; ölü oyuncular izleyici sohbetine geçer. Kısa kip: 7 dk.

### İsim Şehir — ✅ oynanabilir (2–10)
Yapılanlar: 8 kategori (en az 3 seçilir), harf tekrarsız, “Bitti!” (+10 sn), 81 il (+yaygın adlar) ve ülke listesiyle kendiliğinden denetim, itiraz çoğunluğu, 20/10/5 puan, kategori kategori sonuç, 7 sınama.
Kalan: hayvan/bitki/eşya için öneri sözlüğü, botlar.

#### İlk plan
Rastgele harf, kategoriler (kurucu seçer), süre. Aynı cevap yarım puan, geçersiz cevaba oyuncular itiraz oylaması. Türkçe sözlük ile ön denetim (şehir/ülke listesi).

### Emoji Bilmece · Kim Daha Yakın? · Blöf — ✅ oynanabilir (botlarla da)
Kısa turlu, sunucu tek soru yayınlar; cevaplar gizli toplanır, aynı anda açılır (oyun hissi: "geri sayım + açılış").
- **Emoji Bilmece (2–10)**: ~170 bilmece (motor/emojiBilmece.ts), esnek eşleşme (Türkçe harf, noktalama, tek harf hatası), zamanla açılan harf ipucu, hız puanı.
- **Kim Daha Yakın? (2–10)**: Bilgi Düellosu sayısal soruları + 80 Türkiye sorusu (motor/yakinSorular.ts), sayı doğrusu açılışı.
- **Blöf (2–8)**: kapalı kart + istenen değer, “Yalan!” itirazı; botlar kart sayar.

## 2. Birlikte (herkes aynı takım)

- **Kilitli Oda (2–6)** — ✅ oynanabilir (4 oda, bot yok): Her oyuncu bulmacanın farklı parçasını görür (asimetrik bilgi); sohbetle şifre çözülür. Bölümler `motor/kilitliOdalar.ts` veri dosyasına eklenir.
- **Sessiz Sıra (2–8)** — ✅ oynanabilir (botlarla da): Herkesin gizli sayıları var; konuşmadan, hep birlikte artan sırada bırakın. Hata = can kaybı. Seviye atladıkça kart artar.
- **Aynı Frekans (2–10)** — ✅ oynanabilir (122 çift, ibre ortalaması; botlarla da): Gizli hedef bir yelpazede; ipucu veren tek kelime söyler, takım ibreyi ayarlar. Yakınlığa göre puan.
- **Ortak Hikâye (2–8)** — ✅ oynanabilir (botlarla da): Sırayla cümle; her oyuncunun gizli 2 kelimesi var, hikâye bitene dek hepsi doğal biçimde geçmeli. Oylamayla "en iyi cümle".

## 3. Bilgi ve strateji

### Harita Hâkimi — ✅ oynanabilir (v1: 2–4 kişi, botlarla da)
Yapılanlar: 24 bölgelik altıgen harita, köşede 3 canlı kale, sayısal yayılma sorusu + sıralı bölge seçimi, komşuya saldırı, çoktan seçmeli düello + sayısal eşitlik, kale düşünce eleme, bölge değeri (200→500), düşünen botlar, renk+şekil (renk körlüğü), 10 sınama + uçtan uca betik.
Kalan (v2): 5–6 kişi ve takım kipi, kategori seçme, yardım kartları (50:50, Seyirciye sor, Kalkan), tema haritaları (Anadolu, Takımada, Galaksi).

#### Özgün tasarım notları (ilk plan)
Özgün ad, özgün harita ve kurallar; tanınmış bir ürünün kopyası değildir.

**Akış**
1. **Toprak seçimi**: Her oyuncu bir başkent alır (kale, 3 can). Harita 15–24 bölge (oyuncu sayısına göre).
2. **Yayılma turları (3 tur)**: Herkese aynı anda **sayısal tahmin sorusu** ("İstanbul Boğazı kaç km?"). En yakın tahmin 2 bölge, ikinci 1 bölge seçer. Seçim sırası yakınlığa göre.
3. **Savaş turları (4–6 tur)**: Sırası gelen komşu bir bölgeye saldırır → saldıran ve savunan **çoktan seçmeli** soruyu aynı anda yanıtlar. İkisi de doğruysa **sayısal eşitlik bozucu** gelir (yakın olan kazanır, eşitse savunan). Kazanan saldırgan bölgeyi alır; başkente saldırı kalenin canını düşürür, can bitince oyuncunun tüm toprakları saldırgana geçer.
4. **Puan**: bölge değeri (kale 1000, sıradan 200/300/400 — tura göre artar). Son turda en yüksek puan kazanır.

**Özgün eklemeler**
- **Kart hakları** (oyun başına 1'er): "50:50", "Seyirciye sor" (diğer oyuncuların seçim dağılımı), "Kalkan" (bir savunmayı otomatik kazan).
- **Kategori seçme**: saldıran, 3 kategoriden birini seçer (stratejik bilgi).
- **Takım kipi**: takım arkadaşları savunmada oylarını birleştirir (çoğunluk), sohbet takım içi.
- **Hızlı kip** (10 dk) ve **Ders kipi** (öğretmen soru paketi yükler — okul kullanımı).

**Teknik**
- Motor: `motor/harita.ts` (durum: bölgeler, sahip, can, soru, cevaplar gizli, zaman). Cevaplar süre bitene kadar sunucuda gizli; aynı anda açılır.
- Soru bankası: `veri/sorular/<kategori>.json` — çoktan seçmeli + sayısal; zorluk, kaynak, son kullanım tarihi (gündem soruları eskimesin). Hedef ilk sürüm: 1500 soru.
- Harita: SVG yolları (`veri/haritalar/*.svg` + komşuluk JSON). Tema başına ayrı harita (Anadolu, Takımada, Galaksi).
- Bot: soru başına zorluk tabanlı doğruluk olasılığı + sayısal tahminde gürültü; saldırı hedefi zayıf komşu.
- Mobil: harita yakınlaştırma (çimdik), soru alt sayfa olarak açılır; harita arkada bulanık, kimin kime saldırdığı ok ile.
- Erişilebilirlik: bölgeler liste görünümüyle de seçilebilir (ekran okuyucu); renkler + desen (çizgili/noktalı).

### Bilgi Düellosu — ✅ oynanabilir (2–10, botlarla da)
161 soru (122 çoktan seçmeli + 39 sayısal, 7 kategori), eşzamanlı gizli cevap, hız bonusu, her 5. soru sayısal, kategori seçimi, düşünme süreli botlar (`Motor.botZamani`), 9 sınama + uçtan uca betik.

### Kelime Avı · Kelime Zinciri · Sayı Bulmaca
Kelime Avı ✅ (2–6): 4×4/5×5 ağırlıklı harf ızgarası, sözlük denetimi, klasik “ortak kelime 0” kuralı (seçmeli), ızgarada önek budamalı arama yapan botlar.
Harita Hâkimi'nin soru bankası ve "aynı anda cevap" altyapısı Bilgi Düellosu'nda da kullanılır (önce bu çıkarsa altyapı hazır olur).

## 4. Mevcut oyunlar için çok oyunculu geliştirmeler

| Oyun | Geliştirme |
|---|---|
| Okey ailesi | Eşli 101 · turnuva (8 kişi, 2 masa → final) · izleyici modunda tüm ellerin açık gösterimi (tekrar) · el geçmişi oynatıcısı |
| Uno | 10 kişi sınırı (şu an 8) · takım kipinde ortak el görme izni · yığma kuralları ayarı · hızlı kip (10 sn sıra süresi) |
| Pişti | Eşli kipte ortak işaretleşme tepkileri · puan sınırına kadar maç |
| Domino | 4 kişi eşli · blok/çekme kipleri |
| Go | 13/19'da gözden geçirme (oyun sonu hamle hamle) · korsan/pair go (2v2) |
| Çizgi Yarışı | 4 kişi (dört kenardan) kipi · engelli harita |
| XOX | Ultimate XOX (9 tahta) · 3–4 kişilik büyük tahta (Gomoku) |
| Hepsi | Rövanş düğmesi · masaya sonradan katılan için "önceki eller" özeti · sesli sohbet (isteğe bağlı) · arkadaş çevrimiçi → tek dokunuşla davet |

## 5. Sıra (iş kuyruğu)
1. ~~Tabu kart paketleri~~ ✅ · Tabu 3 takım kipi
2. ~~Çiz Bil~~ ✅ (akış altyapısı hazır → Telefon Zinciri)
3. Bilgi Düellosu (soru bankası + eşzamanlı cevap altyapısı)
4. Harita Hâkimi (2 ve 3'ün üstüne harita + savaş)
5. Aramızdaki Yabancı, İsim Şehir (kısa, altyapı tekrar kullanır)
6. Tavla, Batak (klasik talep)
