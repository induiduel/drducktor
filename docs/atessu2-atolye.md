# Ateş ve Su 2 — Bölüm Atölyesi

Kendi bölümünü çizip oyunun gerçek motorunda test etmek ve arkadaşlarınla paylaşmak için
oyun menüsündeki **Bölüm Atölyesi** düğmesini kullan. Atölye, tarif tabanlı bölümlerden
(`tasarim/bolumTarifleri.ts`) bağımsızdır; doğrudan `BolumTanim` üretir.

## Kullanım

1. **Boya / Silgi / Nesne / Alan**: sol paletten fırça seç, tuvale tıkla ya da sürükle.
   Sağ tık ile sil, orta/`Alt`+sol tık ile tuvali kaydır.
   - **Nesne**: tıkla seç; `Shift`/`Ctrl`+tık çoklu seçim yapar; boş alandan sürükleyerek
     dikdörtgenle birden çok nesne seç.
   - **Alan**: hücre dikdörtgeni seçer. Seçili alanı fırçayla doldurabilir, silebilir,
     kopyalayabilirsin.
   - `Ctrl+A`: tüm nesneler, `Delete`: seçileni sil, `Ctrl+C` / `Ctrl+V`: kopyala/yapıştır,
     `Ctrl+Z` / `Ctrl+Y`: geri/ileri al. Ok tuşları seçili nesneleri birlikte taşır.
2. **Haritayı büyüt**: üst araç çubuğundaki `G` (genişlik) ve `Y` (yükseklik)
   kutularına değer yaz, **Uygula**. Yeni alanlar boş bırakılır; en alt satır kayadır.
   Ayrıca **haritanın dışına doğru boya**: tuval sol/üst/alt/sağ yönünde kendiliğinden
   büyür. Böylece boyut kutularına bağlı kalmadan istediğin kadar geniş ve şekilsiz
   alanlar çizebilirsin (üst sınır 600×200).
3. **Düzenek / mekanik**: paletten platform, asansör, köprü, halat, makara, çark;
   akıntı, gelgit, buz, körük, kükürt, düşen kaya, kemik köprü, fener, kabarcık,
   gölge bulutu, dönen salon, lav sörfü, ışınlanma, boru, mıknatıs, sarmaşık, vagon ve
   kırılgan bulut yerleştirilebilir. Klasik Ateş ve Su paketi de hazırdır:
   **diken, testere, sıçrama yayı, taşıma bandı, vantilatör, musluk, yükselen sıvı,
   ışık ve ayna**. Ayrıca **buz bloğu** (`I`) itilebilir cisim olarak boyanabilir.
   Yerleştirilen nesne sağdaki **Seçili** panelinden sayısal olarak düzenlenir; `Delete` ile silinir.
4. **Serbest sınır / şekilsiz harita**: paletten **Sınır duvarı** fırçasıyla görünür kenarı
   kaya olarak çiz. Sonra **Sınır → Dışını gizle**: kapalı duvarın dışındaki boşluklar
   görünmez ama katı bir dış alana (`x`) dönüşür. Oyun motoru bu alanı kaya gibi engeller,
   fakat çizmez; böylece harita dikdörtgen değil, çizdiğin serbest şekil gibi görünür.
   - **Dış (görünmez)** fırçasıyla tek tek dış hücre de boyayabilirsin.
   - **Dış çerçeve** yalnız dikdörtgen bir çerçeve isteyenler içindir.
   - **Alanın çevresi**: “Alan” ile seçtiğin dikdörtgenin yalnız kenarlarını çizer.
   - Kapalı duvar yoksa **Dışını gizle** uyarı verir; önce görünür sınırı tamamla.
5. **Toplu ekle / özelleştir**:
   - **Fırça ayarları**: solda bir düzenek fırçası seçince sağ panelde yeni eklenecek
     nesnenin varsayılan alanları çıkar (`w`, `h`, `grup`, `hiz`, `periyot`, `dx`…).
     Burada değiştirdiğin değer bundan sonra eklenecek bütün nesnelere uygulanır.
   - **İmleçten ekle**: Adet, yön ve aralık vererek fırçayı satır/sütun boyunca çoğalt.
   - **Alanı doldur**: “Alan” ile seçtiğin dikdörtgeni hücre fırçasıyla boya ya da
     düzenek fırçasıyla döşe.
   - **Seçili** panelinde birden çok aynı tür nesne seçiliyken bir alanı değiştirmek
     değişikliği hepsine uygular. Seçilenler birlikte taşınır, çoğaltılır, silinir.
6. **Başlangıç ve kapılar**: tam bir `K` (Kor), bir `D` (Damla), en az bir `f` ve bir `d`
   kapısı gerekir. Bölüm ancak iki karakter de kapıya gelince biter.
7. **Test et**: doğrulama engelleri (eksik başlangıç, havada elmas, erişilemeyen kapı,
   sıvıya yakın sandık vb.) yoksa bölüm oyun motorunda açılır. Bölümü bitirince test
   onaylanır; **Onayla** düğmesi açılır. Her düzenleme eski test/onayı geçersiz kılar.
8. **Kaydet / Kitaplık**: bölüm tarayıcının yerel deposunda saklanır. Kitaplıktan aç,
   sil veya yeni bölüm oluştur.
9. **Paylaş / İçe al**: bölüm JSON'unu kopyala; arkadaşın aynı ekranda **İçe al** ile
   yapıştırıp oynayabilir. Sunucu gerekmez.

## Doğrulama

Atölye, `World` ve `erisilebilir` ile oyunun kendi kurallarını çalıştırır:

- satır uzunlukları ve harita boyutu;
- `x` (dış/görünmez) hücrelerinin motor tarafından katı kaya gibi işlenmesi;
- tam bir Kor/Damla başlangıcı ve iki kapı;
- elmasların zemine oturması ve ilgili karakterce erişilebilmesi;
- sandıkların sıvıdan uzak ve erişilebilir olması;
- kapıların erişilebilir olması.

Uyarılar (ör. hiç elmas olmaması) testi engellemez.

## Dosyalar

- Arayüz ve düzenleyici: `src/atessu2/editor/Atolye.ts`
- Biçim/stil: `src/atessu2/editor/editor.css`
- Test akışı: `src/atessu2/main.ts` (`baslatOzel`, `testBitti`)
