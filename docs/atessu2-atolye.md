# Ateş ve Su 2 — Bölüm Atölyesi

Kendi bölümünü çizip oyunun gerçek motorunda test etmek ve arkadaşlarınla paylaşmak için
oyun menüsündeki **Bölüm Atölyesi** düğmesini kullan. Atölye, tarif tabanlı bölümlerden
(`tasarim/bolumTarifleri.ts`) bağımsızdır; doğrudan `BolumTanim` üretir.

## Kullanım

1. **Boyа / Silgi / Seç**: sol paletten fırça seç, tuvale tıkla ya da sürükle.
   Sağ tık veya `Shift`+sol tık siler. Orta/`Alt`+sol tık ile tuvali kaydır.
2. **Haritayı büyüt**: üst araç çubuğundaki `G` (genişlik) ve `Y` (yükseklik)
   kutularına değer yaz, **Uygula**. Yeni alanlar boş bırakılır; en alt satır kayadır.
3. **Düzenek / mekanik**: paletten platform, asansör, köprü, halat, makara, çark;
   akıntı, gelgit, buz, körük, kükürt, düşen kaya, kemik köprü, fener, kabarcık,
   gölge bulutu, dönen salon, lav sörfü, ışınlanma, boru, mıknatıs, sarmaşık, vagon ve
   kırılgan bulut yerleştirilebilir. Yerleştirilen nesne sağdaki **Seçili** panelinden
   sayısal olarak düzenlenir; `Delete` ile silinir.
4. **Başlangıç ve kapılar**: tam bir `K` (Kor), bir `D` (Damla), en az bir `f` ve bir `d`
   kapısı gerekir. Bölüm ancak iki karakter de kapıya gelince biter.
5. **Test et**: doğrulama engelleri (eksik başlangıç, havada elmas, erişilemeyen kapı,
   sıvıya yakın sandık vb.) yoksa bölüm oyun motorunda açılır. Bölümü bitirince test
   onaylanır; **Onayla** düğmesi açılır. Her düzenleme eski test/onayı geçersiz kılar.
6. **Kaydet / Kitaplık**: bölüm tarayıcının yerel deposunda saklanır. Kitaplıktan aç,
   sil veya yeni bölüm oluştur.
7. **Paylaş / İçe al**: bölüm JSON'unu kopyala; arkadaşın aynı ekranda **İçe al** ile
   yapıştırıp oynayabilir. Sunucu gerekmez.

## Doğrulama

Atölye, `World` ve `erisilebilir` ile oyunun kendi kurallarını çalıştırır:

- satır uzunlukları ve harita boyutu;
- tam bir Kor/Damla başlangıcı ve iki kapı;
- elmasların zemine oturması ve ilgili karakterce erişilebilmesi;
- sandıkların sıvıdan uzak ve erişilebilir olması;
- kapıların erişilebilir olması.

Uyarılar (ör. hiç elmas olmaması) testi engellemez.

## Dosyalar

- Arayüz ve düzenleyici: `src/atessu2/editor/Atolye.ts`
- Biçim/stil: `src/atessu2/editor/editor.css`
- Test akışı: `src/atessu2/main.ts` (`baslatOzel`, `testBitti`)
