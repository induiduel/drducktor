# Ateş ve Su 2 — Bölüm tasarım kural kitabı (senaryo şeması, sürüm 2)

Bu belge **tek başına yeter**: bir insan ya da yapay zekâ ajanı yalnız bunu okuyarak, tek denemede
derlenen, çözülebilen, kilitlenmeyen ve gerçekten **iki kişilik akıl oyunu** olan bir bölüm yazabilmelidir.
Motor dosyalarını (`World.ts`, `Sahne.ts`…) okumak gerekmez; gereken her sayı aşağıdadır ve hepsi
gerçek motorda ölçülmüştür.

> **Tek cümlelik özet:** Önce *fikir*, sonra *bağımlılık tablosu*, sonra *iskelet + parça kartları*,
> en son *betik*. Izgara hiçbir zaman elle çizilmez; koordinatlar §5'teki sözleşmeden **hesaplanır**.

İçindekiler: [1 Neyi düzeltiyoruz](#1-neyi-düzeltiyoruz) · [2 İyi bölüm](#2-iyi-bölüm-nedir) ·
[3 Bulmaca kalıpları](#3-bulmaca-kalıpları) · [4 Bağımlılık tablosu](#4-bağımlılık-tablosu-önce-çözüm) ·
[5 Koordinat sözleşmesi](#5-koordinat-sözleşmesi) · [6 Parça kartları](#6-parça-kartları) ·
[7 Betik](#7-çözüm-betiği) · [8 Kilitlenme](#8-kilitlenme-softlock-kuralları) ·
[9 Zorluk](#9-zorluk-ve-tempo) · [10 Üretim süreci](#10-tek-geçişte-üretim-süreci) ·
[11 Tam örnek](#11-tam-örnek-nöbet-değişimi) · [12 Hata sözlüğü](#12-hata-sözlüğü) · [13 Teslim listesi](#13-teslim-listesi)

---

## 1. Neyi düzeltiyoruz

İlk sürümün kuralları *biçimi* ölçüyordu, *bulmacayı* değil. 20 test bölümünün incelemesi şunları gösterdi:

| Bulgu | Kanıt | Bu sürümdeki karşılığı |
|---|---|---|
| **Mandal kilidi:** kalıcı kol bir asansörü sürerse, kol binilmeden çekildiğinde asansör yukarıda kalır; bölüm baştan başlatılmadan bitmez. | `test5`: Damla 35'teki kolu Kor binmeden çekince platform zirvede kalıyor (benzetimle doğrulandı). 20 bölümün 18'inde var. | §8 K1 — binek platformu **düğme** sürer. Denetleyici `mandal kilidi` uyarısı verir. |
| **Sessiz zaman aşımı:** betikte bir adım hedefe varamazsa 600 kare bekleyip sessizce sürüyordu. | 7 bölümde gizli 10 sn'lik takılma vardı (kapıya `git`, aynalanmamış `bin`). | Denetleyici artık adımı adıyla hata verir; §7 kapı kuralı. |
| **Sahte derinlik:** "bağımlılık derinliği" yalnız grup *sayısıydı*; "dönüş" betikteki komut sırasıydı. | Kol → asansör → kol → asansör dizisi her ölçütü geçiyordu. | §4 bağımlılık tablosu + §3 kalıplar; ölçütler alt sınır, hedef değil. |
| **Tekrar:** 20 bölümün 12'si ayna ya da tek şablonun parametre değişimi. | `aynala()` ×4, `kuleKur()` ×8. | §2 K-tek-fikir; yeni bölümde ayna ve şablon çoğaltma yasak. |
| **Toplanmayan elmas:** betikler elmasların çoğunu almıyordu; alınabildiği kanıtsızdı. | 14 bölümde betik elmasların tamamını almıyor; 8 bölümde 6 elmastan 0–1 tanesini alıyor. | §6 elmas kartı: betik **her** elması toplar. |
| **Yazılmamış koordinat sözleşmesi:** hangi `y`'nin duruş, hangisinin zemin olduğu örneklerden çıkarılıyordu. | Derleme hatalarının çoğu bir kare kaymasıydı. | §5 tek tablo + §6 formüller. |

Eski 20 bölüm oynanır durumdadır ve denetimden geçer; yukarıdaki kusurlar `!` uyarısı olarak listelenir.
**Yeni bölümler katı kipte (`--kati`, `--dosya` ile kendiliğinden) sıfır uyarıyla geçmek zorundadır.**

## 2. İyi bölüm nedir

Bir bölüm, oyuncuya **bir şeyi fark ettirir**. El çabukluğu değil, "ha, demek öyle!" anı ödüllendirilir.

- **K-tek-fikir.** Bölümün tek cümlelik bir fikri vardır ve `ipucu` alanı odur.
  İyi: *"Düğmeyi tutan asansöre binemez."* Kötü: *"Kolları çek, asansörlere bin."* (bu fikir değil, kullanım kılavuzu).
- **K-dört-perde.** Her bölüm dört perdedir; perde başına **en çok bir** yeni şey:
  1. **Öğret** — fikir tehlikesiz, tek adımda gösterilir (alt kat).
  2. **Uygula** — aynı fikir roller değişerek yinelenir (öbür karakter).
  3. **Çevir** — fikir bir kısıtla birleşir: sıra önem kazanır, bir şey "erken" yapılırsa işe yaramaz (orta kat).
  4. **Kapat** — son iş birliği ve çapraz kapılar; yeni kural gelmez (zirve).
- **K-plan-görünür.** Bölüm tek ekrana sığar (en çok 60×30). Oyuncu bütün düzeneği baştan görür; zorluk
  *gizlenmiş bilgiden* değil, *doğru sırayı bulmaktan* gelir.
- **K-asimetri.** Kor ile Damla aynı işi aynalı yapmaz. Biri taşır, öbürü tutar; sonra roller döner.
  Yatay ayna simetrik harita aynı bulmacayı iki kez sordurur — yapma.
- **K-süs-yok.** Her tetikleyicinin bir hedefi, her hedefin çözümde bir işi vardır. Çözümde kullanılmayan
  kol/düğme/kutu konmaz. Bir grubun **tek işi** olur (en çok 6 grup).
- **K-ceza-değil.** Ölüm, bulmacanın kısıtıdır; refleks sınavı değildir. Atlanması gereken havuz en çok
  3 kare, beklenmesi gereken salınım en çok 5 sn'dir. Yanlış hamle oyuncuyu *başa* döndürebilir ama
  *kilitlemez* (§8).
- **K-ikisi-de-gerekli.** Her karakter en az iki kez "öbürü olmadan ilerleyemez" durumuna düşer ve en az
  bir kez öbürünü taşıyan düğmeyi tutar.

**Zekâ nereden gelir?** Üç kaynaktan; bir bölüm en az ikisini kullanır:

| Kaynak | Oyuncunun sorduğu soru | Araç |
|---|---|---|
| **Rol** | "Kim tutacak, kim binecek?" | düğme asansörü, element havuzu |
| **Sıra** | "Önce hangisi? Şimdi bırakırsam ne olur?" | bırakınca dönen platform, köprü + şaft |
| **Kaynak** | "Tek sandık/tek sal var; nerede kalmalı?" | kutu + plaka, feribot |

## 3. Bulmaca kalıpları

Hepsi motorda çalışan bölümlerle doğrulanmıştır. Bir bölüm **2–4 kalıbı zincirler**; aynı kalıbı üçten
fazla yineleme.

| # | Kalıp | Fikir | Parçalar | Kilit notu | Örnek |
|---|---|---|---|---|---|
| P1 | **Tut–bin** | Biri düğmeyi basılı tutar, öbürü yükselir. Tutan binemez. | düğme → dikey asansör | Yok: bırakınca asansör döner. | test21, test9 |
| P2 | **Nöbet değişimi** | Yukarı çıkan, oradaki düğmeyle arkadaşını çıkarır. | P1 ×2, ikinci düğme üst katta | Üstteki düğmeye **partner binmeden basma** (asansör boş çıkar → bırak, tekrar bas; kilit değil). | test21 |
| P3 | **Ağırlık devri** | Sandık plakayı tutar; karakter serbest kalır, köprü açık kalır. | kutu + plaka → köprü | Plaka **duvara dayalı** olmalı (§6.7). | test21, test5 |
| P4 | **Şaft penceresi** | Asansör yukarıdayken şaft "zemindir"; düğme bırakılınca delik olur. Geçiş, tutan bırakmadan yapılmalı. | P1 + yürüyüş yolu şaftın üstünden | Şaft 3 kare: düşen alt kata iner, ölmez. | test21 |
| P5 | **Element kilidi** | Tetikleyici bir sıvının ardında; yalnız o elementin karakteri ulaşır. | 4+ kare lav/su havuzu + arkasında düğme/kol | Öbür karakterin oraya gitmesi gerekmemeli. | test1 |
| P6 | **Feribot** | Tek sal; iki kıyıda aynı gruba bağlı iki düğme. Geçen, öbür kıyıdan arkadaşını çağırır. | yatay `gecit` platform + 2 düğme | Sal bırakılınca başa döner; kilit yok. | test7 |
| P7 | **Çağırma (ters asansör)** | Asansör yukarıda bekler; düğme onu *aşağı* çağırır, bırakınca binenle yükselir. | asansör `y` üstte, `by` altta | Düğme üst katta olmalı (alt kattaki kendi kendini çağıramaz). | test1 |
| P8 | **Kapak** | Kalkık köprü dikey bir duvardır; indirilince hem yol açılır hem geçit olur. | köprü + kalıcı kol | Kalıcı kol yalnız **köprüyü** sürer. | test1 |
| P9 | **Tarife** | Kendi kendine gidip gelen asansör + ona bağlı olmayan bir kapak: doğru anda binmek değil, **önce kapağı açtırmak** gerekir. | salınım asansörü (grup 0) + P8 | Yok. | test1 |

Kalıp zinciri örnekleri (fikir → perdeler):

- *"Tutan binemez"* → P1 (öğret) · P2 (uygula) · P3+P4 (çevir) · P2 (kapat). → §11'deki tam örnek.
- *"Sal tek, kıyı iki"* → P6 (öğret) · P6 ters yön (uygula) · P5+P6 (çevir: düğmelerden biri lavın ardında) · P1 (kapat).
- *"Kapak kimin?"* → P8 (öğret) · P9 (uygula) · P8+P7 (çevir: kapağı açan kol yalnız çağrılan asansörle erişilir) · P2 (kapat).

## 4. Bağımlılık tablosu (önce çözüm)

Harita çizmeden önce bu tabloyu doldur. **Tablo çözümün kendisidir**; geometri ve betik ondan türetilir.
Her satır bir *olaydır*: biri bir şey yapar, bir şey açılır, biri ilerler.

| # | Kim | Ne yapar | Ön koşul (satır no) | Açılan şey (grup) | Kim ilerler → nereye | Erken/yanlış yapılırsa |
|---|---|---|---|---|---|---|
| 1 | Damla | A düğmesini tutar | — | asansör L0 (g1) | Kor → orta sol | Kor binmediyse boş çıkar; bırak, yeniden bas |
| 2 | Kor | B düğmesini tutar | 1 | asansör R0 (g2) | Damla → orta sağ | Damla binmediyse aynı |
| … | | | | | | |

Tabloyu şu kurallarla denetle (hepsi elle, 1 dakikada):

1. **Kapıdan geriye oku.** Son satır iki kapıdır. Her satırın ön koşulu daha üstte olmalı; döngü olmaz.
2. **Zincir derinliği ≥ 3.** En uzun ön koşul zinciri (1 → 2 → 5 → 7 gibi) en az üç halka.
3. **Her karakter hem "tutan" hem "ilerleyen".** "Kim" sütununda iki ad da en az iki kez geçer.
4. **Son sütun boş kalmaz** ve hiçbir hücresinde "bölüm baştan başlatılır" yazmaz. Yazıyorsa parça yanlış
   seçilmiştir (çoğunlukla kalıcı kol → asansör; düğmeyle değiştir).
5. **Her grup tek satırda açılır**, her tetikleyici tabloda geçer (süs yok).
6. **Çevirme satırı işaretli.** En az bir satırda "bunu şundan *önce* yapmalısın" kısıtı vardır (P4, P3 gibi).

## 5. Koordinat sözleşmesi

Izgara `gen × yuk` karedir; `(0,0)` sol üst. `x` sağa, `y` **aşağı** artar. Dış çerçeve (satır `0`,
`yuk−1`; sütun `0`, `gen−1`) derleyicinindir — oraya hiçbir şey yazılmaz. Kullanılabilir hücreler
`x: 1 … gen−2`, `y: 1 … yuk−2`.

**Temel kavram — duruş satırı `D`:** karakterin, elmasın, kolun, kapının durduğu satır. Altındaki
`D+1` satırı o katın **zemin bloğudur**.

| Şey | `y` değeri | Not |
|---|---|---|
| Kat zemini (`katilar`) | `D+1` | `h: 1` (ara katlar), alt katta `h: 2` |
| `katlar[].y` | `D` | bilgi değil; gerçek bir duruş satırı olmalı |
| Doğuş, kapı, elmas, kutu, meşale, canavar | `D` | |
| Kol, düğme, plaka | `D` | altındaki `(x, D+1)` kaya olmalı |
| Asansör `y` / `by` | katın `D+1`'i | üst kenarı zeminle **aynı hizada** durur |
| Köprü `y` | `D+1` | güverte zeminin devamıdır |
| Zemine gömülü sıvı `y` | `D+1` | katının zemin bloğunu oyar |
| Feribot (yatay sal) `y` / `by` | `D` | sal zeminden bir kare yüksektedir; `atla` ile binilir |

**Standart iskelet (önerilen, doğrulanmış):** `gen: 50, yuk: 24`, üç kat.

| Kat | Duruş `D` | Zemin `D+1` | Zemin bloğu |
|---|---|---|---|
| Alt salon | 20 | 21 | `{x:1, y:21, w:48, h:2}` (tek parça, satır 21–22) |
| Orta seki | 11 | 12 | `{y:12, h:1}` parçaları — şaftlar boş bırakılır |
| Zirve | 5 | 6 | `{y:6, h:1}` parçaları — şaftlar boş bırakılır |

Kat aralığı (iki duruş satırı farkı) **6–9 kare** olmalıdır: 3 kareden yüksek hiçbir basamak zıplanarak
çıkılamaz, yani katlar arası yol yalnız senin koyduğun asansördür. Başka boyut gerekiyorsa aynı kuralı
koru: `gen` 40–60, `yuk` 22–30.

**Fizik sayıları** (60 kare = 1 sn; hepsi motorda ölçüldü):

| Olay | Değer | Tasarım sonucu |
|---|---|---|
| Zıplama yüksekliği | 3 kare | 4 karelik basamak duvardır |
| Düz zıplama menzili | 4 kare | **3 kare** genişliğe kadar boşluk/havuz güvenle atlanır; 5+ atlanamaz |
| Yürüme | ≈ 6,5 kare/sn (hücre başına ~9,5 kare) | 40 karelik yol ≈ 6 sn |
| Asansör (`hiz` yok = 96) | 3 kare/sn | 9 karelik kat ≈ 166 kare, 6 karelik kat ≈ 105 kare |
| Köprünün inmesi | ≤ 60 kare | üstünden geçmeden önce 60 kare bekle |
| Salınım asansörü | uçlarda 0,8 sn bekler | tur süresi `2·(mesafe·32/hiz + 0,8)` sn; 9 sn'yi aşmasın |
| Düğme eşiği | 1 kütle | tek karakter yeter; ayrılınca söner |
| Plaka eşiği | 2 kütle | tek karakter **yetmez**; bir kutu ya da iki karakter gerekir |
| Kütleler | karakter 1 · tahta kutu `B` 2 · kütük `k` 2 · taş `T` 4 | `B` suda yüzer, `T` batar |
| Kapı | iki karakter kendi kapısında 0,6 sn | betiğin son adımı kapılardır |
| Betik adım sınırı | 600 kare (10 sn) | daha uzun süren adıma `"en": 900` yaz |

**Sıvılar:** `L` lav (Damla ölür, Kor yürür) · `S` su (Kor ölür, Damla yürür) · `Z` zehir (ikisi de ölür).
Karakterler **birbirinin içinden geçer**; çarpışmaz, birbirini itemez, birbirinin üstüne basamaz.

## 6. Parça kartları

Her kart: **yerleşim formülü → betik formülü → tuzak**. Formüldeki `x`, parçanın sol hücresidir.

### 6.1 Kat ve şaft
- Ara kat zemini parçalıdır: bir asansörün **vardığı** katta, asansörün `x … x+2` sütunları boş bırakılır (şaft).
- Bir asansörün **kalktığı** katta zemin kesilmez; asansör kayanın üstünde aynı hizada bekler.
- Örnek: orta kata `x=6`'da varan ve `x=41`'de varan iki asansör, köprü boşluğu `22–27`:
  `{x:1,y:12,w:5}` `{x:9,y:12,w:13}` `{x:28,y:12,w:13}` `{x:44,y:12,w:5}`.
  Kontrol: her parçanın `x+w`'si bir sonraki boşluğun başıdır (1+5=6 ✓, 9+13=22 ✓, 28+13=41 ✓, 44+5=49=`gen−1` ✓).

### 6.2 Dikey asansör (düğmeyle)
```json
{ "x": 6, "y": 21, "w": 3, "h": 0.5, "bx": 6, "by": 12, "grup": 1, "tur": "asansor" }
```
- `y` = kalkış katının `D+1`, `by` = varış katının `D+1`, `bx = x`. `w: 3, h: 0.5` sabit kalsın.
- Grup etkinken `(bx,by)`'ye gider, **etkinlik bitince `(x,y)`'ye döner**.
- Betik: bin `git(x+1.5)` → partner düğmeye `git(dx+0.5)` → `plat(i, by)` → in `git(...)`.
  `i`, `platformlar` dizisindeki sıra numarasıdır (0'dan başlar; köprüler sayılmaz).
- Tuzak: **önce bin, sonra bas.** Düğmeye partner binmeden basılırsa asansör boş çıkar (betikte `plat` hiç
  bitmez → zaman aşımı hatası).
- Tuzak: binen inmeden düğme bırakılırsa asansör onunla birlikte geri iner. İnen karakter için ayrı bir
  `git` adımı yaz, düğmeyi tutan ancak **ondan sonra** kıpırdasın.

### 6.3 Çağırma asansörü (ters)
Aynı parça, uçlar ters: `y` üst katın `D+1`'i, `by` alt katın `D+1`'i. Şaft yine **üst** katta açılır
(`x … x+2` boş); asansör orada bekleyip boşluğu kapatır. Düğme basılıyken iner, bırakınca
üstündekiyle çıkar. Betik: A üst kattaki düğmeye `git` → B `plat(i, by)` bekler → B `git(x+1.5)` biner →
A düğmeden çekilir (`git`) ve aynı adımda B `plat(i, y)`.

### 6.4 Feribot (yatay sal)
```json
{ "x": 14, "y": 20, "w": 4, "h": 0.5, "bx": 33, "by": 20, "grup": 1, "tur": "gecit" }
```
- `y = by = D` (zeminden bir kare yüksek). Sal iki uçta **kayanın üstünde** durur: göl `x + w … bx − 1`
  sütunlarını geçmez. Sal zemindeki yürüyüşü kesmez sayma; yolu salın `x … x+w` aralığından geçirme, biniş
  hep `atla` iledir. Salın yolu üstünde (satır `D`) düğme, kutu, kapı durmaz.
- Düğme: salı `bx`'e iten **en az bir** düğme, kalkış kıyısında. Karşı kıyıya aynı gruptan ikinci düğme
  yalnız çözüm betiği ona basıyorsa konur (basılmayan düğme süstür, §2).
- Betik: `git(x−1.5)` → `atla(x+2)` (sala atla) → partner düğmede → `bin(i, bx)` → `git(karşı kıyı)`.
  `bin(i, X)`: platformun **sol kenarı** `X`'e gelene dek bekler.
- Saldan iniş: ayrı komut gerekmez, `git(hedef x)` salın ucundan kıyıya yürür.
- Tutan karaktere `dur(1)` yeter: adım, öbür komut (`bin`) bitene dek sürer ve duran karakter düğmede kalır.
  Geçiş 600 kareyi aşacaksa (yol > 28 kare) adıma `"en": 900` yaz.

### 6.5 Köprü / kapak
```json
{ "x": 22, "y": 12, "uz": 3, "yon": 1, "grup": 3 }
```
- `y` = katın `D+1`; `x … x+uz−1` sütunlarında o satır **boş** olmalı (köprü boşluğun üstüne iner).
- Etkin değilken menteşe sütununda (`yon: 1` → `x`, `yon: −1` → `x+uz−1`) `uz` kare yüksekliğinde **dikey
  duvardır**; `y−uz+1 … y` hücreleri kaya olmamalı. Bu yüzden `uz ≤ 3` kullan, uzun boşluğu yan yana
  3'lük parçalarla kapat (aynı grup): 6 karelik boşluk = `x:22` ve `x:25`.
- Boşluk genişliği **5 ya da 6** olsun: 4 ve altı köprüsüz atlanır (bulmaca çöker).
- Köprüyü kutu+plaka ya da **kalıcı kol** sürer. Düğmeyle sürülen köprü "biri tutar öbürü geçer"dir (P1'in yataydaki hâli).

### 6.6 Kol ve düğme
- Kol `{x, y:D, grup, kalici:true}` — karakter hücresinden **yürüyerek geçince** çekilir; kalıcıdır, geri kapanmaz.
  Betik: `git(x+0.5)`. **Kalıcı kol yalnız köprü/kapak sürer** (§8 K1). Bir karakterin rotası, henüz
  çekilmemesi gereken bir kolun hücresinden geçmemelidir.
- Düğme `{x, y:D, grup}` — üstünde durulduğu sürece etkindir. Betik: `git(x+0.5)`; tutan karakter sonraki
  adımlarda komutsuz bırakılır (yerinde durur, basmayı sürdürür).
- Düğmenin üstünden geçmek onu bir an basar (asansör kıpırdar, geri döner): zararsızdır, kaçınmak için
  `atla` yazma.
- Aynı hücreye iki düzenek konmaz; kapının sağında/solunda 2 kare içinde düzenek olmaz; aralarında en az
  2 boş hücre bırak (karakter ikisinin arasında bekleyebilsin).

### 6.7 Kutu ve plaka
```json
"kutular": [{ "x": 46, "y": 11, "tur": "B" }],  "plakalar": [{ "x": 48, "y": 11, "grup": 3 }]
```
- **Plaka duvara dayalıdır:** plakanın öbür yanı kaya ya da dış çerçevedir. Kutu duvara kadar itilir ve
  plakanın üstünde durur; fazla itilemez. Açık alandaki plakadan kutu taşar, duvar dibine sıkışır ve
  geri çekilemez.
- Kutu, plakadan 2 hücre geride başlar; iten karakterin geldiği yön kutunun **arkasıdır**.
- Kutu yürüyüş yolunun üstünde durmaz: plaka çıkmaz bir uçtadır (şaftın ötesindeki dar sahanlık idealdir).
- Betik: `git(kutuX − 1.5·yön)` → `bas(50, yön)`. `bas` süresi bitince durur; duvar kutuyu durdurur.
- Kutu, sıvının 2 sütun yakınına konmaz (denetleyici hatası).

### 6.8 Sıvı havuzu
```json
{ "x": 23, "y": 21, "w": 3, "h": 2, "tur": "Z" }
```
- Sıvı **zemine gömülür**: `y` = katın `D+1`'i; havuz zemin bloğunu oyar. Havuzun altında kaya ya da dış
  çerçeve kalmalı: ara katta zemin `h: 2` yapılıp sıvı `h: 1` yazılır.
- **Derinlik.** İçinden geçilecek (P5) havuz **her katta `h: 1`** olur (alt katta zemin `h: 2` kalır, sıvının
  altında satır 22 kaya kalır). Sıvının içinden zıplama yalnız ~0,7 kare yükselir; `h: 2` havuzdan kendi
  elementi bile çıkamaz. `h: 2` yalnız kimsenin girmeyeceği havuzda (zehir, atlanacak 3'lük tehlike) kullanılır.
- Genişlik `3` → her karakter atlayabilir (tehlike). Genişlik `5+` → yalnız doğru element geçer (P5 kilidi).
  **4 kullanma** (atlanır gibi görünür, atlanmaz).
- Atlama betiği (soldan sağa): `git(x − 0.4)` → `atla(x + w + 0.8)`. Sağdan sola: `git(x + w + 0.4)` → `atla(x − 0.8)`.
  `atla` komutu **verildiği yerde** zıplar; kıyıya önce `git` ile gelinmezse karakter havuza düşer.
- **İçinden geçme betiği (P5).** Doğru element sıvının üstünde yürümez, havuzun dibine iner (`--iz`'de `y`, `D`'den büyük görünür);
  `git` karşı duvarı tırmanamaz. Sağdan sola: `git(x + 0.4)` (havuzun içinde, sol duvarın dibi) → `atla(x − 1.5)`.
  Soldan sağa: `git(x + w − 0.4)` → `atla(x + w + 1.5)`. Havuzun içine düğme, kol, kapı konmaz.
- Elmas, doğuş ve kutu havuzun 2 sütun uzağında durur.

### 6.9 Doğuş, kapı, elmas, meşale
- **Doğuş** `[x, D]`: `x−1 … x+1` altında kaya, yanları ve üstü boş. Pratikte `x ≥ 3`, `x ≤ gen−4`.
- **Kapı** `[x, D]`: altında kaya; bir yanında 2 boş, zeminli hücre. Çapraz kural: Kor soldan başlıyorsa
  kapısı sağda, Damla tersinde. Kapı yalnız sahibine katıdır.
- **Elmas** (3 Kor `r` + 3 Damla `b`): her katta birer tane, **sahibinin çözüm rotası üstünde** ya da en
  çok 4 karelik sapmayla. Betik hepsini toplamak zorundadır (toplanmayan elmas uyarıdır).
- **Tema** (`tema`): `orman` · `magara` · `kuru` · `tapinak` · `karanlik`. Yalnız görünümü değiştirir.
- **Meşale**: zirvede iki uçta birer tane (`x:1` ve `x:gen−2`), yolu kapatmaz.

## 7. Çözüm betiği

`cozum`, adımların dizisidir. Bir adım `{ "k": komut, "d": komut }` biçimindedir; `k` Kor, `d` Damla.
Adım, **iki komut da bitince** biter. Komutsuz karakter yerinde durur (düğmedeyse basmayı sürdürür).
Konumlar kare biriminde karakterin **merkezidir**: bir hücrenin ortası `x + 0.5`.

| Komut | Ne zaman biter | Kullanım |
|---|---|---|
| `["git", X]` | merkez `X`'e 0,12 kare yaklaşıp durunca | yürü; duvardan/kutudan geçmez |
| `["atla", X]` | **hemen** zıplar, `X`'i geçip yere inince | havuz/boşluk; önce kıyıya `git` |
| `["dur", N]` | `N` kare sonra | bekleme (60 = 1 sn) |
| `["bas", N, yön]` | `N` kare boyunca `yön`e (1 sağ, −1 sol) yürür | kutu itme |
| `["plat", i, Y]` | `i`. platformun üst kenarı `Y` satırına gelince | asansör bekleme |
| `["bin", i, X]` | `i`. platformun sol kenarı `X`'e gelince | feribot bekleme |

**Yazım kuralları** (her biri gerçek bir hatadan çıktı):

1. **Tablodan satır satır yaz.** Bağımlılık tablosunun her satırı 2–4 betik adımıdır:
   *bin → bas → `plat` → in*.
2. **Bir adımda tek iş.** İki karakter birbirini beklemiyorsa aynı adıma yazılabilir; bekliyorsa
   ayrı adımlara böl.
3. **Bekleyen `dur(1)` alır.** Biri `plat`/`bin` ile taşınırken tutan karaktere `["dur", 1]` yaz:
   `{ "k": ["plat", 0, 12], "d": ["dur", 1] }`. İş birliği sayacı böyle adımları sayar.
4. **Kapı kuralı.** Kapı sahibine katıdır: karakter kapının içine giremez, yanına yaslanır.
   `git(kapıX + 0.5)` yalnız **son adımda** yazılır (bölüm bittiği için sorun olmaz). Daha önce kapıya
   yaklaştırmak gerekiyorsa soldan `git(kapıX − 0.4)`, sağdan `git(kapıX + 1.4)` yaz.
5. **Son adım** her zaman `{ "k": ["git", korKapi + 0.5], "d": ["git", damlaKapi + 0.5] }`.
6. **Sıra numaraları.** `plat`/`bin`'in `i`'si `platformlar` dizisindeki sıradır. Diziyi bir kez yaz,
   sonra sırayı değiştirme.
7. **Şaftın üstünden yürüme.** Yürüyüş yolu bir şaftı kesiyorsa, o an asansörün orada olduğundan emin ol
   (P4). Emin değilsen rota yanlıştır.
8. **Köprüden önce bekle.** Köprü açıldıktan sonra üstünden geçecek karaktere `dur(60)` ver.
9. **Ölçütler.** Denetleyici betikten şunları sayar; hedefleri `hedefler` alanına *sayılan değerden küçük
   ya da eşit* yaz:
   - `donusSayisi`: tek karakterin etkin olduğu ardışık adımlarda etkin karakter kaç kez değişti (`dur`
     etkin sayılmaz). Alt sınır 4; iyi bölümde 8–12. Elle sayım çoğu kez eksik çıkar: ilk koşuda özet
     satırındaki `dönüş` değerini oku, hedefe onu ya da altını yaz.
   - `isbirligiAni`: iki komutun da dolu olduğu ve birinin `plat`/`bin` olduğu adım sayısı. Alt sınır 1; iyi bölümde 3–4.
   - `bagimlilikDerinligi`: hedef grup sayısı (köprü + salınımsız platform grupları). Alt sınır 4.
   - **Gerçek eşzamanlılık** (ölçülür, beyan edilmez): bir karakter **düğmeyi** tutarken öbürü o grubun
     hareket eden platformunda durmalı. En az 1; P1/P2 kullanan her bölümde kendiliğinden sağlanır.

## 8. Kilitlenme (softlock) kuralları

Kilit: oyuncunun ölmeden, baştan başlatmak zorunda kaldığı durum. **Hiçbir hamle sırası kilide götürmemeli.**

- **K1 — Mandal kuralı.** Kalıcı kol yalnız *açık kalması zararsız* şeyleri sürer: köprü, kapak.
  Üstüne binilen her platformu (asansör, feribot) **düğme, plaka ya da salınım** sürer; böylece bırakılınca
  başa döner. Denetleyici: `mandal kilidi`.
- **K2 — Düşen geri çıkar.** Bir karakter herhangi bir kattan aşağı düşerse (şaft, köprü boşluğu),
  partneriyle birlikte yeniden yukarı çıkabilmelidir. Düğmeli asansörlerde bu kendiliğinden doğrudur:
  herkes alt kata inerse durum başlangıca eşittir. Tabloda her şaft ve boşluk için bunu bir kez düşün.
- **K3 — Sandık sıkışmaz.** Plaka duvara dayalıdır (§6.7). Kutu, karakterin arkasına geçemeyeceği bir
  köşeye *plaka dışında* itilemez. Kutu sıvıya düşemez (2 sütun kuralı).
- **K4 — Tek yön yok.** Bir karakterin geçtiği ve geri dönemeyeceği bir yer varsa, orada yapacağı bütün
  işler o geçişten **sonra** mümkün olmalı. En güvenlisi: tek yönlü geçit koyma.
- **K5 — Ölüm yalnız sıvıdan.** Yeni bölümlerde canavar ve dipsiz çukur kullanma; dış çerçeve kapalıdır.
- **K6 — Grup çakışması yok.** Bir grubu hem kalıcı kol hem düğme sürmez (kol çekilince düğme anlamsızlaşır).

Kilit denetimi tablodaki son sütundur: her satır için "bunu en erken anda, partner hazır değilken
yaparsam ne olur?" sorusunun cevabı "bir şey olmaz" ya da "başa dönülür" olmalı.

## 9. Zorluk ve tempo

Zorluk, **aynı anda akılda tutulması gereken şey sayısıdır**; harita büyüklüğü ya da ölüm sıklığı değildir.

| Zorluk | Kalıp sayısı | Çevirme | Hedef grup | Betik süresi | Ayırt edici |
|---|---|---|---|---|---|
| `orta` | 2 | 1 (basit sıra) | 4 | 20–35 sn | Her perde tek kalıp; yanlış hamlenin bedeli birkaç saniye |
| `zor` | 3 | 1–2 | 5 | 30–50 sn | İki kalıp aynı anda etkin (P3+P4); bir "erken yapma" kısıtı |
| `cokZor` | 4 | 2 | 5–6 | 45–80 sn | Bir kaynak iki işte gerekir (tek sandık iki plaka, tek sal üç geçiş) |

- Bir adımda oyuncunun beklediği süre 3 sn'yi geçmesin (asansör ≤ 9 kare kat).
- Toplam betik süresi 18–95 sn dışına çıkarsa denetleyici uyarır.
- `ad` iki-üç sözcük ve fikri çağrıştırır; `ipucu` tek cümledir, çözümü söylemez, **bakılacak yeri** söyler.

## 10. Tek geçişte üretim süreci

Sırayı bozma; her adımın çıktısı bir sonrakinin girdisidir.

1. **Fikir cümlesi.** §3'ten 2–4 kalıp seç, tek cümleye bağla. → `ad`, `ipucu`.
2. **Bağımlılık tablosu.** §4'ü doldur ve altı kuralla denetle. Kilit sütunu temiz değilse buradan ileri gitme.
3. **İskelet.** §5 standart iskeleti al. Doğuşları alt katta zıt uçlara, kapıları zirvede **çapraz** uçlara koy.
4. **Sütun defteri.** Her kat için bir satır yaz ve tablodaki her şeyi bir sütuna ata. Örnek (orta kat, `D=11`):
   ```
   sütun: 1-5 zemin | 6-8 ŞAFT(L0) | 9-11 asansör L1 kalkış | 14 düğme C | 18 düğme B | 9-21 zemin
          22-27 KÖPRÜ | 28-40 zemin | 36-38 asansör R1 kalkış | 39 elmas b | 41-43 ŞAFT(R0) | 44-48 zemin | 46 kutu | 48 plaka
   ```
   Kontrol: iki şey aynı hücrede değil; düzenekler arası ≥ 2 boş hücre; şaft ve köprü sütunlarında zemin yok.
5. **JSON'u sütun defterinden yaz.** Sıra: `katilar` → `sivilar` → `baslangic/kapilar` → `elmaslar` →
   düzenekler → `platformlar` (sıra numaralarını not et) → `kopruler`. Her değer §6 formülünden gelir.
6. **Betiği tablodan yaz** (§7). Her adımın yanına tablo satır numarasını düşün.
7. **Elle ön denetim** (§13 listesi, 2 dakika).
8. **Denetle:**
   ```bash
   npx tsx scripts/atessu2-senaryo-denetle.ts --dosya taslak.json --ciz --iz
   ```
   `--ciz` sütun cetvelli ızgarayı, `--iz` her adımın kaç karede bittiğini ve iki karakterin vardığı konumu basar.
   `--dosya` katı kiptir: uyarılar da hatadır. Çıktı `✓` ve `1/1` ise bölüm hazırdır.
9. **Hata varsa** §12'ye bak; **yalnız** hatanın gösterdiği değeri düzelt. Geometriyi baştan çizme.
10. **Kaydet:** JSON'u `src/atessu2/tasarim/senaryolar.ts` içine `const TESTn: Senaryo = {…}` olarak ekle,
    `TEST_SENARYOLARI` listesine yaz, `atesSu2.sinama.ts` içindeki bölüm sayısını güncelle;
    `npm run lint`, `npm test`, `npm run build`.

## 11. Tam örnek: Nöbet Değişimi

Fikir: *"Düğmeyi tutan asansöre binemez."* Kalıplar: P1 → P2 → P3+P4 → P2. Bu senaryo bu belgedeki
kurallarla yazıldı ve **ilk denemede** katı kipten geçti (6/6 elmas, 4 gerçek iş birliği anı, 33 sn).

Bağımlılık tablosu:

| # | Kim | Ne yapar | Ön koşul | Açılan | Kim ilerler | Erken yapılırsa |
|---|---|---|---|---|---|---|
| 1 | Damla | zehri atlar, A'yı (20,20) tutar | — | L0 (g1) | Kor → orta sol | boş çıkar, döner |
| 2 | Kor | B'yi (18,11) tutar | 1 | R0 (g2) | Damla → orta sağ | boş çıkar, döner |
| 3 | Damla | sandığı duvardaki plakaya iter | 2 | köprü (g3), kalıcı | ikisi de karşıya geçebilir | zararsız |
| 4 | Damla | **Kor B'yi bırakmadan** şaftın üstünden sola geçer | 2, 3 | — | Damla → köprü tarafı | Kor erken bırakırsa Damla şafttan alt kata iner; başa dönülür *(çevirme)* |
| 5 | Kor | köprüyü geçer, R1'e biner | 3 | — | Kor → R1 üstü | — |
| 6 | Damla | köprüyü geçer, C'yi (14,11) tutar | 4, 5 | R1 (g4) | Kor → zirve sağ | boş çıkar, döner |
| 7 | Kor | zirvede D'yi (43,5) tutar | 6 + Damla L1'de | L1 (g5) | Damla → zirve sol | boş çıkar, döner |
| 8 | ikisi | çapraz kapılar | 7 | — | bitiş | — |

```json
{
  "id": "test21", "ad": "Nöbet Değişimi", "tema": "tapinak", "zorluk": "zor",
  "ipucu": "Düğmeyi tutan asansöre binemez: kim tutacak, kim binecek, sırayla değişin.",
  "gen": 50, "yuk": 24,
  "katlar": [{ "ad": "alt salon", "y": 20, "h": 1 }, { "ad": "orta seki", "y": 11, "h": 1 }, { "ad": "zirve", "y": 5, "h": 1 }],
  "katilar": [
    { "x": 1, "y": 21, "w": 48, "h": 2 },
    { "x": 1, "y": 12, "w": 5, "h": 1 }, { "x": 9, "y": 12, "w": 13, "h": 1 },
    { "x": 28, "y": 12, "w": 13, "h": 1 }, { "x": 44, "y": 12, "w": 5, "h": 1 },
    { "x": 1, "y": 6, "w": 8, "h": 1 }, { "x": 12, "y": 6, "w": 24, "h": 1 }, { "x": 39, "y": 6, "w": 10, "h": 1 }
  ],
  "sivilar": [{ "x": 23, "y": 21, "w": 3, "h": 2, "tur": "Z" }],
  "baslangic": { "kor": [3, 20], "damla": [46, 20] },
  "kapilar": { "kor": [47, 5], "damla": [2, 5] },
  "elmaslar": [
    { "x": 5, "y": 20, "tur": "r" }, { "x": 10, "y": 11, "tur": "r" }, { "x": 45, "y": 5, "tur": "r" },
    { "x": 44, "y": 20, "tur": "b" }, { "x": 39, "y": 11, "tur": "b" }, { "x": 5, "y": 5, "tur": "b" }
  ],
  "mesaleler": [{ "x": 1, "y": 5 }, { "x": 48, "y": 5 }],
  "kutular": [{ "x": 46, "y": 11, "tur": "B" }],
  "plakalar": [{ "x": 48, "y": 11, "grup": 3 }],
  "dugmeler": [
    { "x": 20, "y": 20, "grup": 1 }, { "x": 18, "y": 11, "grup": 2 },
    { "x": 14, "y": 11, "grup": 4 }, { "x": 43, "y": 5, "grup": 5 }
  ],
  "platformlar": [
    { "x": 6,  "y": 21, "w": 3, "h": 0.5, "bx": 6,  "by": 12, "grup": 1, "tur": "asansor" },
    { "x": 41, "y": 21, "w": 3, "h": 0.5, "bx": 41, "by": 12, "grup": 2, "tur": "asansor" },
    { "x": 36, "y": 12, "w": 3, "h": 0.5, "bx": 36, "by": 6,  "grup": 4, "tur": "asansor" },
    { "x": 9,  "y": 12, "w": 3, "h": 0.5, "bx": 9,  "by": 6,  "grup": 5, "tur": "asansor" }
  ],
  "kopruler": [
    { "x": 22, "y": 12, "uz": 3, "yon": 1, "grup": 3 },
    { "x": 25, "y": 12, "uz": 3, "yon": 1, "grup": 3 }
  ],
  "cozum": [
    { "k": ["git", 7.5], "d": ["git", 26.4] },
    { "d": ["atla", 22.2] },
    { "d": ["git", 20.5] },
    { "k": ["plat", 0, 12], "d": ["dur", 1] },
    { "k": ["git", 16.5] },
    { "d": ["git", 22.6] },
    { "d": ["atla", 26.8] },
    { "d": ["git", 42.5] },
    { "k": ["git", 18.5] },
    { "k": ["dur", 1], "d": ["plat", 1, 12] },
    { "d": ["git", 44.5] },
    { "d": ["bas", 50, 1] },
    { "k": ["dur", 60], "d": ["git", 39.5] },
    { "k": ["git", 37.5] },
    { "d": ["git", 14.5] },
    { "k": ["plat", 2, 6], "d": ["dur", 1] },
    { "k": ["git", 41.5] },
    { "d": ["git", 10.5] },
    { "k": ["git", 43.5] },
    { "k": ["dur", 1], "d": ["plat", 3, 6] },
    { "d": ["git", 7.5] },
    { "k": ["git", 47.5], "d": ["git", 2.5] }
  ],
  "hedefler": { "donusSayisi": 8, "bagimlilikDerinligi": 5, "isbirligiAni": 3 }
}
```

Betiğin okunuşu (tablo satırı → adımlar): **1** → adım 0–3 (Kor L0'a biner, Damla havuz kıyısına gelir,
atlar, A'ya basar, Kor yükselir) · **2** → 4–9 (Kor B'nin *yanında* 16.5'te bekler; Damla geri atlar,
R0'a biner; Kor ancak o zaman B'ye basar) · **3** → 10–11 · **4** → 12 (Kor hâlâ B'de, Damla şaftın
üstünden 39.5'e geçer; Kor köprünün inmesini bekler) · **5** → 13 · **6** → 14–15 · **7** → 16–19
(Kor önce platformdan iner; Damla L1'e biner; Kor D'ye basar) · **8** → 20–21 (Damla önce platformdan
iner, sonra Kor düğmeyi bırakıp kapıya yürür).

Derlenen ızgara (`--ciz`; düzenekler ızgarada görünmez):

```
    0         1         2         3         4
    01234567890123456789012345678901234567890123456789
  5 #td..b.......................................r.ft#
  6 #########...########################...###########
 11 #.........r............................b......B..#
 12 ######...#############......#############...######
 20 #..K.r......................................b.D..#
 21 #######################ZZZ########################
```

## 12. Hata sözlüğü

| Denetleyici mesajı | Neden | Düzeltme |
|---|---|---|
| `X (x,y) çakışıyor: '#' üzerine …` | Nesne kayaya yazılmış: `y` olarak `D+1` verilmiş. | `y`'yi duruş satırı `D` yap. |
| `… zemine oturmuyor` / `… havada` | Altındaki `(x, D+1)` kaya değil: şaft, köprü boşluğu ya da yanlış kat. | Sütunu zeminli bir yere kaydır. |
| `doğuşu …: yanı duvar/sıvı` / `altında zemin yok` | Doğuş köşede ya da şaft kenarında. | `x`'i en az 3 hücre içeri al. |
| `kapısı önü … 2 karelik duruş alanı yok` | Kapının iki yanı da dar. | Kapıyı duvardan 2 hücre içeri al (`x: 2` ya da `gen−3` uygundur). |
| `kapısı önü … mekanizma var` | Kapının ±2 hücresinde düğme/kol. | Düzeneği en az 3 hücre uzağa taşı. |
| `köprü … güvertesi kaya içinde` | Köprünün `x…x+uz−1` sütunlarında zemin var. | O sütunları zemin parçasından çıkar. |
| `köprü … kalkık kapağı kaya içinde` | `uz` kat aralığından büyük. | `uz: 3` parçalara böl. |
| `sıvı … tabansız` | Havuzun altında kaya yok. | Zemin `h`'sini artır ya da sıvı `h`'sini azalt. |
| `sıvı … zemini aşıyor` | Sıvı `y`'si `D` verilmiş. | `y: D+1` yap (zemine göm). |
| `yetim hedef` / `yetim tetikleyici` | Grup numarası eşleşmiyor. | Tetikleyici ile hedefin `grup`'unu eşitle; kullanılmayanı sil. |
| `kol … kalıcı değil` | `kalici: true` eksik. | Ekle. |
| `elmas … sıvı kıyısında` / `kutu … sıvıya yakın` | Havuza 2 sütundan yakın. | 2+ sütun uzaklaştır. |
| `(x,y) zeminine ulaşılamaz` | Hiçbir platformun uğramadığı sahanlık. | Sahanlığı bir asansörün varış katına bağla ya da sil. |
| `adım N […] 600 karede bitmedi` | `git` duvara/kapıya/kutuya takıldı; `plat` gelmeyecek asansörü bekliyor (düğme basılı değil); `bin` yanlış `X`. | `--iz` çıktısında o adımın konumlarına bak. Kapıysa §7.4; asansörse düğmeyi tutan karakteri kontrol et; uzun bekleyişse `"en"` ver. |
| `adım N […] 600 karede bitmedi` ve `--iz`'de karakterin `y`'si `D+0.5`'ten büyük | Karakter kendi sıvısının dibinde; `git` havuz duvarını tırmanamıyor ya da havuz `h: 2`. | Havuzu `h: 1` yap; çıkışı `git(duvar dibi)` → `atla` yaz (§6.8 içinden geçme). |
| `adım N […] sırasında ölüm` | Karakter yanlış sıvıya girdi: `atla` kıyıdan verilmedi ya da havuz 4+ kare. | §6.8 atlama formülü. |
| `betik bölümü bitiremedi` | Son adımda biri kapısında değil. | Son adımı §7.5'e göre yaz; `--iz` ile konumlara bak. |
| `dönüş sayısı a < hedef b` vb. | `hedefler` sayılandan büyük yazılmış. | `hedefler`'i ölçülen değere indir **ya da** bölüme iş birliği ekle (alt sınırlar §7.9). |
| `mandal kilidi: platform i` | Binek platformu yalnız kalıcı kol sürüyor. | Kolu düğmeyle değiştir (§8 K1). |
| `betik N elmastan M tanesini topluyor` | Elmas rota dışında. | Elması rotaya taşı ya da betiğe kısa bir `git` sapması ekle. |
| `gerçek eşzamanlı iş birliği yok` | Hiçbir asansör düğmeyle sürülmüyor ya da binen, düğme basılmadan önce binmemiş. | En az bir P1 kur; sıra: bin → bas → `plat`. |
| `doğuş/kapı çapraz değil` | İki karakter aynı yöne gidiyor. | Kapıları yer değiştir. |
| `elmas dengesi` | `r` ve `b` sayıları farklı ya da 3'ten az. | 3 + 3 yap. |

## 13. Teslim listesi

Denetleyiciyi çalıştırmadan önce (elle, 2 dakika):

- [ ] Fikir tek cümle ve `ipucu` o cümle; dört perdenin her biri tabloda işaretli.
- [ ] Bağımlılık tablosunda zincir ≥ 3, iki karakter de en az iki kez "tutan"; kilit sütununda "baştan başlat" yok.
- [ ] Binek platformların hepsi düğme/plaka/salınımla sürülüyor; kalıcı kol yalnız köprüde.
- [ ] Her nesnenin `y`'si §5 tablosundan: duranlar `D`, zemin/asansör/köprü/sıvı `D+1`.
- [ ] Zemin parçaları: `x+w` zinciri boşlukların başına denk geliyor; şaft ve köprü sütunlarında zemin yok.
- [ ] Köprü boşluğu 5–6, parçalar `uz ≤ 3`; atlanacak havuz 3, kilit havuzu 5+.
- [ ] Plaka duvara dayalı; kutu yürüyüş yolunda değil.
- [ ] Doğuşlar alt katta zıt uçlarda, kapılar zirvede çapraz; kapının ±2 hücresinde düzenek yok.
- [ ] 3 + 3 elmas, her biri sahibinin rotasında.
- [ ] Betik: önce bin sonra bas; binen inmeden tutan kıpırdamıyor; kapıya `git(kapıX+0.5)` yalnız son adımda.
- [ ] `plat`/`bin` sıra numaraları `platformlar` dizisiyle aynı.

Denetleyiciden sonra:

- [ ] `--dosya taslak.json` çıktısı `✓` ve `1/1` (katı kip: sıfır uyarı).
- [ ] `--iz` çıktısında hiçbir adım 400 kareyi geçmiyor (oyuncu da o kadar bekler).
- [ ] Bölüm `senaryolar.ts` ve `TEST_SENARYOLARI`'na eklendi; `npm run lint`, `npm test`, `npm run build` yeşil.

---

**İlgili dosyalar:** şema `src/atessu2/tasarim/senaryoSemasi.ts` · derleyici `senaryoDerle.ts` · denetim
`senaryoDenetim.ts` · betik yürütücü `src/atessu2/senaryo.ts` · bölümler `tasarim/senaryolar.ts` ·
komut satırı `scripts/atessu2-senaryo-denetle.ts`. 50 bölümlük ana kampanyanın parça sistemi ayrı
belgededir: [`atessu2-bolum-yonergesi.md`](./atessu2-bolum-yonergesi.md).
