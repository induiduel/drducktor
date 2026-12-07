# Ateş ve Su 2 — Bölüm tasarım yönergesi (ajanlar için)

> **Yeni nesil bölümler (Test sekmesi, senaryo şeması):** Bu belge 50 bölümlük ana kampanyanın
> parça sistemini anlatır. Dikey/çapraz, senaryodan derlenen 20 serbest test bölümü ve yeni
> bölüm üretim standardı için bkz. [`atessu2-bolum-tasarim-kurallari.md`](./atessu2-bolum-tasarim-kurallari.md).

Bu yönerge, bir yapay zekâ ajanının **az token harcayarak, hatasız ve çözülebilir** bölüm eklemesi içindir.
Izgara elle çizilmez: bölüm, sınanmış **parçaların** (bulmaca yapı taşları) sırasıdır. Her parça kendi ızgarasını,
düzeneklerini ve **çözüm betiğini** taşır. Bu yüzden derlenen her bölüm baştan çözülebilir ve betikle kanıtlanır.

## 1. İş akışı (5 adım)

1. `npx tsx scripts/atessu2-bolum-denetle.ts --parcalar` → parça kataloğunu oku (tek satır/parça).
2. `src/atessu2/tasarim/bolumTarifleri.ts` dosyasına bir satır ekle:
   ```ts
   { id: 'vadi4', ad: 'Kızıl Basamaklar', tema: 'kuru', zorluk: 'orta', parcalar: ['tas', 'baca', 'tepe:2'] },
   ```
3. `src/atessu2/harita.ts` → ilgili bölgenin `bolumler` listesine id'yi ekle (koordinat yazılmaz, harita kendini çizer).
4. Önce diske yazmadan dene: `npx tsx scripts/atessu2-bolum-denetle.ts --tarif '{…}'`. Sonra `… denetle.ts vadi4`.
5. `npx tsx src/atessu2/atesSu2.sinama.ts` → hepsi geçmeli. Görmek istersen: `… denetle.ts --ciz vadi4`.

Okunması gereken dosyalar yalnız bunlar. `World.ts`, `Sahne.ts` gibi motor dosyalarını bölüm eklemek için **okuma** (token israfı).

## 2. Denetleyici neyi garanti eder

- **Çözülebilirlik:** derlenen betik bölümü ölmeden bitirir.
- **Fizik ve yerleşim:**
  - hiçbir elmas ya da sandık havada durmaz;
  - sandık sıvıya en az iki kare uzaktır;
  - elmas sıvının içinde ya da kıyısında değildir.
- **Erişim:** her elmasa, sandığa, kapıya ve **her açık zemine** bir karakter ulaşabilir. Zıplama yüksekliği 3 kare, düz zıplamada menzil 4 karedir.
- **Zorluk:** beyan edilen zorluk, parçalardan hesaplanan puanla uyuşur.
- **Dağılım:** bütün listenin zorluk dağılımı hedefe yakındır.

## 3. Zorluk

| Zorluk   | Puan   | Tipik yapı                                           | Hedef pay (50 bölüm) |
|----------|--------|------------------------------------------------------|----------------------|
| `kolay`  | 0–8    | 2–4 basit parça (sıvılar, taş, tepe)                 | 0 (kullanılmaz)      |
| `orta`   | 8–18   | 8–9 parça; iki-üç düzenek bulmacası                  | ~%54                 |
| `zor`    | 18–30  | 9–10 parça; zincirli bulmacalar, karanlık bölümler   | ~%40                 |
| `cokZor` | 30+    | 11–12 parça; bölge finali, bütün düzenekler bir arada | ~%6                  |

Parça puanları: `sivilar` 1, `tas` 1, `tepe:n` 1 + (n−1)·0,5, `plaka`/`perde`/`asansor`/`baca`/`kopru`/`canavar` 2, `halat` 3.

**Eğlence kuralları:**
- Aynı parçayı bir bölümde iki kez kullanma.
- Art arda iki bölüm aynı parça sırasıyla başlamasın.
- Her bölümde en az bir **iş birliği anı** olsun: plaka, kopru, asansor, baca ya da halat.
- Bir bölgenin ilk bölümü bölgenin yeni aracını tanıtır. Örneğin Kuru Vadi'de ilk parça `baca` olur.
- Zor bölümde bir dinlenme parçası bulunsun (`tepe:1`, `sivilar`).
- Uzunluk zorlukla artar: orta 100–150, zor 150–260, çok zor 270–320 sütun (klasik ekranın 2–6 katı).
- Her bölge 10 bölümdür; 5 bölge × 10 = 50 çok oyunculu eğlence bölümü. Bölümler tek başına ya da çevrimiçi iki kişi oynanır.
- **Her bölümde iki karakter de etkin olmalı:** bir iş birliği anı (plaka/asansör/kemik köprü/ikiliPlaka) zorunludur. Tek karakterle bitirilebilen bölüm tasarlama.

## 4. Bölgeler (eski Ateş ve Su'dan)

Her haritanın bölgeleri vardır. Her bölgenin kendi coğrafyası, aletleri, düşmanları ve yapıları bulunur. Bir bölgeye yalnız ona uyan parçaları koy.

| Bölge (id)                      | Tema               | Coğrafya ve yapılar                          | Aletler (parçalar)               | Düşmanlar             | Malzeme (simya)     |
|---------------------------------|--------------------|----------------------------------------------|----------------------------------|-----------------------|---------------------|
| Kıvılcım Ormanı (`orman`)       | orman              | yosunlu taş, kökler, sıvı çukurları, lav gölü | sivilar, tas, tepe, plaka, kopru, perde, halat, akinti, sarmasik, buz | —            | Kor Tozu, Çiy, Yonca |
| Kuru Vadi (`vadi`)              | kuru / tapinak     | çatlak toprak, kızgın kaya, makineler        | baca, asansor, tas, perde, plaka, kopru, canavar, koruk, kukurt, egikGuverte, buz | kıvılcım böceği | Çatlak Toprak     |
| Yankı Mağaraları (`magara`)     | magara / karanlik  | zifiri karanlık, kristal, kuyular            | canavar, asansor, kopru, halat, baca, sivilar, isinlanma, boru, dusenKaya, kemikKopru, fenerBaligi, sarmasik | kül akrebi     | Yankı Kristali      |
| Sisli Bataklık (`bataklik`)     | magara / karanlik  | gelgit havuzları, sis, lav ırmağı           | gelgit, kirilganBulut, lavSurfu, golgeBulutu, havaKabarcigi, bataklik (bileşik) | sis yarasası | Çiy, Yonca          |
| Demirci Ocağı (`ocak`)          | kuru / karanlik    | maden rayları, mıknatıslar, kemik mezarlığı  | vagon, miknatis, kemikKopru, donenSalon, ocak (bileşik) | maden canavarı | Çatlak Toprak, Yankı Kristali |

Tema adları: `orman`, `tapinak`, `kuru`, `magara`, `karanlik`. Karanlık bölümde `karanlik: true` yaz; o zaman meşaleler ve ışıklar önem kazanır.

## 5. Hikâye temposu

- Hikâye **her bölümde gösterilmez.** Bir bölgeye ilk girişte, bölgenin `giris` metni bir kez gösterilir. Bölgeler 10 bölümlük olduğundan hikâye bölge başına bir kez gelir.
- Çok oyunculu modda hikâye kartı gösterilmez; iki oyuncu doğrudan bölüme girer.
- Bölüm tarifindeki `ipucu` en çok bir kısa cümledir. Yalnız bölüm ilk kez oynanırken gösterilir; yeni bir aleti tanıtmıyorsa boş bırak.
- Ana hikâye `docs/atessu-hikaye.md` dosyasındadır: Dr. Ducktor, kaçan Kor ile Damla, harita parçaları. Bölge `giris` metni bu çizgiyi bir adım ilerletir, 2–3 cümleyi geçmez.

## 6. Yeni parça eklemek (bulmaca tasarımı)

Yeni bir bulmaca mekaniği gerekirse `src/atessu2/tasarim/parcalar.ts` dosyasına ekle. Kurallar:

- `bos(w)` ile başla ve yalnız `0..w-1` sütunlarına yaz.
- Giriş (`x=0`) ve çıkış (`x=w-1`) sütunlarında zemin satırı 14 boş, satır 15 kaya olsun. Yüksek bir çıkıntıda bitirme: sonraki parçanın çukuruna düşülür.
- Düzenek grupları:
  - `plaka` gruplarını derleyici verir (`b.grup`);
  - kol `6` → grup 2, düğme `3` → grup 3 sabittir;
  - bir bölümde bu iki parçayı birer kez kullan.
- Betik komutları `senaryo.ts` başında anlatılır: `git`, `atla`, `dur`, `bas`, `plat`, `at`, `bin`. Konumlar `o + yerel sütun` biçimindedir.
  `bin` (platform eşitlemesi) `['bin', -1, x]` biçiminde kullanılırsa konumu x'e en yakın platformu bulur; birleşik parçalarda platform sırası kaydığında güvenlidir.
- Yeni mekanizmalar `src/atessu2/mekanik/` altında yaşar; her biri `mekanikKaydet` ile kendini kaydeder ve `tanim.ts`teki `MekanikVeri` alanından beslenir.
  Bölüm parçası `ek: () => ({ mekanik: { <alan>: [...] } })` döndürür. Denetleyici, alanın gerçekten kullanıldığını ve çözüldüğünü sınar.
  Bileşik parçalar `birlestir([...])` yardımcısıyla alt parçaları yan yana dizerek yazılır (bkz. `kule`, `ocak`, `bataklik`).
- Etkileşilebilir ögeler: `BolumTarifi.etkilesimler` ile bölüme tüccar (`tuccar`), can çeşmesi (`cesme`) ve tabela (`tabela`) konur.
  Tüccar malzeme karşılığı iksir alıp satar (`etkilesim.ts`: `IKSIR_FIYAT`); çeşme canı doldurur; can sistemi `BolumTarifi.can` ile açılır (vars. 1 = klasik).
- Elmas zemine oturur ve sıvıdan en az bir kare uzak durur. Sandık bir kaide üstünde, zıplamayla alınacak yerde olur.
- `etiket` listesindeki düzenek, sınamada gerçekten çalışmak zorundadır: `parçalar:` sınaması bunu her parça için tek başına doğrular.
- Puanı dürüst ver: 1 basit engel, 2 tek düzenekli bulmaca, 3 zincirli bulmaca.

## 7. Sık hatalar

| Belirti (denetleyici)          | Neden ve çözüm                                                                   |
|--------------------------------|----------------------------------------------------------------------------------|
| `bilinmeyen parça`             | Ad yanlış yazılmış; `--parcalar` ile bak.                                        |
| `zorluk 'orta' ama puan 3`     | Parça ekle ya da zorluğu `kolay` yap.                                            |
| `betik bölümü bitiremedi`      | Yalnız yeni bir parçada olur: parçanın kendi betiğini ve giriş/çıkış satırlarını düzelt. |
| `zeminine ulaşılamaz`          | Parçada 3 kareden yüksek, basamaksız çıkıntı var.                                |
| `sandık sıvıya yakın`          | Sandığı sıvıdan en az 2 sütun uzağa al.                                          |

## 8. Çevrimiçi eşli oynama (kilit adım)

- Sunucu: `src/services/at2canli/sunucu.ts` → `/api/at2/ws` (masa WebSocket altyapısına bağlı, ayrı düşük gecikmeli kanal).
  Oda 4 karakterlik kodla kurulur; en çok 2 koltuk (0 = Kor, 1 = Damla). Sunucu oyun durumu taşımaz.
- İstemci: `src/atessu2/canli/ag.ts` (taşıma) + `src/atessu2/canli/ortak.ts` (kilit adım).
  Her istemci aynı bölüm verisini ve aynı girdileri aynı sırayla uygular; ağdan yalnız 1 baytlık girdi geçer.
  Girdi bitleri: 1 sol · 2 sağ · 4 zıpla · 8 atış · 16 zıplama kenarı.
- Gecikme: sunucu iki oyuncunun ping'ini TOPLAR (A→sunucu + sunucu→B) ve iki tarafa TEK ortak değer (3–14 tik) gönderir. Eskiden her istemci yalnız kendi ping'inin yarısını kullanıyordu; bu, sürekli takılmaya ve girdilerin sonradan oynamasına yol açıyordu.
  Her 120 tikte kaba durum özeti karşılaştırılır; fark varsa oda kurucusu "Baştan başla" ile yeniler.
- Bölüm seçimi ve başlatma oda kurucusundadır; iki oyuncu da hazır olunca başlar.
- Sekme gizlenince istemci `mola` gönderir; iki taraf da bekler, sekme dönünce birlikte sürer.
  Menü → Çevrimiçi sekmesi; `?oda=KOD` bağlantısı doğrudan odaya sokar.
- Çevrimiçi modda tüccar/çeşme etkileşimi kapalıdır (yerel duraklatma iki tarafın senkronunu bozar).
