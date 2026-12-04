# Arzu Türk · Tasarım Kuralları

Tek doğru kaynak: **Tasarım tuvali** → https://claude.ai/artifact/36MyeZzobYg7jxTtFy3ugR
(Page 1 · Telefon 390×844, Page 2 · Tablet 1180×820). Kodda yapılan her ekran tuvaldeki karşılığıyla
**birebir** ya da daha iyi olmalı; tuvalde olmayan bir ekran önce tuvale çizilir, sonra kodlanır.

Kod tarafı: `src/styles/arayuz/` (jetonlar + temel bileşenler), tema seçimi `src/temalar/arayuz.ts`.

---

## 1. Temalar

| Tema | `data-arayuz` | Kimlik |
|---|---|---|
| **Açık** (varsayılan) | `acik` | Açık gri zemin, beyaz kartlar, tek mavi vurgu, basılabilir düğmeler. Mobil oyun hissi. |
| **Klasik yeşil** | `klasik` | Eski çuha masası: koyu yeşil zemin, altın vurgu. Mevcut kullanıcılar için seçilebilir. |

- Tema `<html data-arayuz="…">` üzerinde durur; kullanıcı seçimi `localStorage('arayuz')` içinde saklanır.
- Oyunlara özgü masa temaları (`data-tema`, `src/temalar/tema.ts`) bundan **bağımsızdır**: arayüz teması
  kabuğu (menü, kartlar, ayarlar), masa teması oyun alanını boyar.
- Yeni renk eklemek = **her iki temaya** da karşılığını eklemek. Tek temada tanımlı jeton yasaktır.

## 2. Renk jetonları

Bileşenler yalnız `--a-*` jetonlarını kullanır; ham hex yalnız jeton dosyasında yazılır.

| Jeton | Açık | Klasik | Kullanım |
|---|---|---|---|
| `--a-zemin` | #F4F6F9 | #0f3d2e | sayfa zemini |
| `--a-yuzey` | #FFFFFF | #16523d | kart, panel |
| `--a-alan` | #ECF0F4 | #0f4c4d | giriş alanı, segment izi, ikincil düğme |
| `--a-cizgi` | #DDE3EA | rgba(255,255,255,.14) | kenar |
| `--a-cizgi-yumusak` | #E9EDF2 | rgba(255,255,255,.08) | liste ayırıcı |
| `--a-yazi` | #121A24 | #f4efe3 | ana yazı |
| `--a-yazi-2` | #384554 | #d6ccb2 | ikincil yazı |
| `--a-yazi-3` | #566475 | #b5ab92 | ipucu, meta (min. 4.5:1 kontrast) |
| `--a-koyu` | #1B2633 | #0b2a20 | kahraman kartı, koyu panel |
| `--a-vurgu` | #1A5FB4 | #e0b04a | birincil eylem, seçili durum |
| `--a-vurgu-golge` | #154E95 | #a87a1c | basılabilir düğmenin alt gölgesi |
| `--a-vurgu-yumusak` | #E1EBF8 | rgba(224,176,74,.18) | seçili çip zemini |
| `--a-vurgu-ustune` | #FFFFFF | #2a1c00 | vurgu üstündeki yazı |
| `--a-ok` / `-yumusak` | #1D6E3E / #DFF0E5 | | başarı, çevrim içi |
| `--a-uyari` / `-yumusak` | #8C500C / #F7E9D3 | | uyarı, süre |
| `--a-hata` / `-yumusak` | #BE3036 / #F9E2E2 | | hata, yasak kelime |
| `--a-mor` / `-yumusak` | #7A3BA0 / #F1E6F8 | | parti, yapay zekâ ipucu |

### Kategori tonları (`data-kat` ile)
| Kategori | zemin / renk |
|---|---|
| okey | #E1EBF8 / #1A5FB4 |
| acik | #D9F2EF / #00706A |
| kart | #F9E2E2 / #BE3036 |
| parti | #F1E6F8 / #7A3BA0 |
| zeka, tahta | #F7E9D3 / #8C500C |
| minik, birlikte | #DFF0E5 / #1D6E3E |
| yilbasi | `--a-sezon-yumusak` / `--a-sezon` |

Kategori tonu yalnız: oyun kartı simgesi, kurulum kahramanı, masa zemini (parti/birlikte) için. Düğmeler
her zaman `--a-vurgu` kullanır (istisna: masa ekranında kategoriye özgü ana eylem).

### Mevsim: Yılbaşı (tuval: Page 3 · Yılbaşı)

İki temanın üstüne ince bir katman. Jetonlar her zaman tanımlıdır (`jetonlar.css`); görünür süsler yalnız
`<html data-mevsim="yilbasi">` iken çizilir. Dönem 1 Aralık – 6 Ocak; Ayarlar › Görünüm › “Yılbaşı süsü” ile kapanır
(alt anahtarlar: Kar yağışı, Günlük karşılama). Kaynak: `src/temalar/mevsim.ts`, `src/kabuk/Mevsim.tsx`, `src/styles/arayuz/mevsim.css`.

| Jeton | Açık | Klasik | Kullanım |
|---|---|---|---|
| `--a-sezon` | #B42330 | #FF9A8E | mevsim vurgusu, `data-kat="yilbasi"` rengi |
| `--a-sezon-yumusak` | #FBE6E4 | rgba(255,154,142,.16) | rozet/kart zemini |
| `--a-cam` / `--a-cam-yumusak` | #1E6B48 / #DDF0E4 | #9ED9B6 / rgba(158,217,182,.14) | çam, ağaç zemini |
| `--a-isik` | #E2A21B | #F3C969 | ışık dizisi, yıldız, seçilebilir kare |
| `--a-kar` | #FFFFFF | #f4efe3 | kar, bahçe karesi |
| `--a-sezon-zemin` | #FFF6F1 | #134a37 | Yılbaşı masaları zemini |
| `--a-sus-k/a/m/g` | kırmızı/altın/mavi/gümüş | açık tonları | Ağaç Süsleme süsleri |
| `--a-kedi` / `--a-fare` | #E07A2E / #9AA0A8 | #F0A060 / #C4C9D0 | Fındık ve Leblebi |

Bileşenler:
- **Işık dizisi** `.ms-isik`: üstte 14px, `pointer-events: none`, 16 ampul (`--a-sezon`, `--a-isik`, `--a-cam` sırayla). Masada çizilmez.
- **Kar** `.ms-kar`: açılışta 4 sn, sonra durur; `prefers-reduced-motion` altında hiç yağmaz.
- **Karşılama** `.ms-selam`: günde bir kez, zemin `--a-sezon-yumusak`; kapat düğmesi 44×44.
- **Karakterler** `Findik`, `Leblebi` (`components/masa/yilbasi/Karakterler.tsx`): özgün kedi (kırmızı atkı) ve fare (yeşil bere),
  kalın kontur, yumuşak hatlar. Var olan bir çizgi film ikilisine benzetilmez.
- **Yılbaşı masaları** `.yb-*` (`styles/masa/yilbasi.css`): zemin `--a-sezon-zemin`, ağaç dalı ve bahçe karesi ≥ 44px.

### Profil, arkadaş ekle, sıralama (`styles/arayuz/hesapEk.css`, `.hx-*`)
- Ton avatarı: `t0…t5` → `data-kat` okey, kart, parti, zeka, minik, acik.
- Sıralama tablosu: `#`, Oyuncu, Oyun, Süre, Toplam; sayılar `tabular-nums`, sağa yaslı. Kendi satırın `--a-vurgu-yumusak`;
  ilk 50’de değilsen altta yapışkan satır. Formül (`services/hesap/profilKurallari.ts`): kazanılan el 10, oynanan el 2;
  her 2 dk masada 1 süre puanı, haftada en çok 300, tek maçta en çok 3 saat.

## 3. Yazı

- Yazı tipi: **Plus Jakarta Sans** 400/600/700/800; kod ve masa kodları **JetBrains Mono**.
- Ölçek (px): 11 rozet · 12 meta · 13 çip · 14 gövde-küçük · 15 gövde · 16 başlık-küçük · 18 kart başlığı ·
  22 bölüm · 26–30 ekran başlığı · 38 masa kelimesi. Satır yüksekliği gövdede 1.45.
- Ağırlık: gövde 400–600, etiket/düğme 700–800. Başlıkta `letter-spacing: -0.02em`.
- Bölüm etiketi: 12px, 800, büyük harf, `letter-spacing: .06em`, `--a-yazi-3`.
- Sayılar (skor, süre): `font-variant-numeric: tabular-nums`.

## 4. Boşluk, köşe, gölge

- Boşluk ölçeği: 4 · 6 · 8 · 10 · 12 · 16 · 20 · 24 · 32. Telefon kenar boşluğu 16, tablet 24.
- Köşe: çip 999 · küçük düğme 12 · düğme/giriş 16 · kart 20 · büyük kart 24–28 · alt sayfa 28 (üst köşeler).
- Gölge yok denecek kadar az: kartlar düz; **basılabilir** öğeler `0 4px 0 <koyu ton>` alt gölge taşır,
  basınca `translateY(2px)` ve gölge 2px'e iner.
- Kenar yerine `box-shadow: inset 0 0 0 1px var(--a-cizgi)` tercih edilir (yerleşimi kaydırmaz).

## 5. Bileşenler (sınıf adları `src/styles/arayuz/bilesen.css`)

| Bileşen | Sınıf | Kural |
|---|---|---|
| Birincil düğme | `.a-dugme.is-ana` | min 52px yükseklik, 16 köşe, alt gölge. Ekranda **bir** tane. |
| İkincil düğme | `.a-dugme` | `--a-alan` zemin, gölgesiz. |
| Simge düğmesi | `.a-ikon` | 44×44 daire, beyaz zemin. Mutlaka `aria-label`. |
| Çip | `.a-cip` (+`.is-on`) | 36px, 999 köşe; seçili = koyu ya da vurgu dolgu. |
| Segment sekme | `.a-segment` | `--a-alan` iz, seçili sekme beyaz; `role="tablist"`. |
| Anahtar | `.a-anahtar` | 48×28, açık = vurgu. Gerçek `<input type=checkbox role=switch>`. |
| Kart | `.a-kart` | `--a-yuzey`, 20 köşe, 16 iç boşluk. |
| Kahraman | `.a-kahraman` | `--a-koyu` zemin, beyaz yazı, 24 köşe; ekran başına en çok bir. |
| Liste satırı | `.a-satir` | min 56px, ayırıcı `--a-cizgi-yumusak`. |
| Rozet | `.a-rozet` | 11px 800, yumuşak ton zemin + koyu ton yazı. |
| Avatar | `.a-avatar` | daire, baş harfler, kategori tonu; çevrim içi noktası `--a-ok`. |
| Alt sekme çubuğu | `.a-alt-cubuk` | telefon; 5 öğe, güvenli alan boşluğu. |
| Yan menü | `.a-yan-menu` | tablet; 236px, aynı öğeler. |
| Alt sayfa | `.a-alt-sayfa` | masa eylemleri/el; 28 üst köşe, beyaz. |

## 6. Kaplar ve yerleşim

- Uygulama kabuğu `.a-kabuk` bir **container** (`container-type: inline-size; container-name: kabuk`).
  Kırılımlar ekrana değil kaba göre: `@container kabuk (min-width: 760px)` → tablet düzeni
  (yan menü + içerik), altı → telefon düzeni (alt sekme çubuğu).
- Telefon: tek sütun, kaydırılan içerik, sabit alt çubuk. Tablet: yan menü + 1–2 sütun ızgara;
  sohbet ve kurulum ekranları **iki bölme** (liste | ayrıntı).
- Masa ekranları tam ekran; alt çubuk gizlenir, çıkış üst soldaki `.a-ikon` ile.
  Tablette yardım paneli sağda, **açılır kapanır** (kapalıyken 72px ray).
- Bölümler flex çocuğuysa `flex: none` (taşma hatası dersi). Uzun metin `min-width: 0` + satır kırma.

## 7. Simge, hareket, erişilebilirlik

- Simgeler satır içi SVG, `stroke-width: 2`, `stroke-linecap: round`, 20–24px. **Emoji yok.**
- Hareket 120–200ms, `ease-out`; yalnız `transform`/`opacity`. `prefers-reduced-motion` altında kapatılır.
- Dokunma hedefi ≥ 44×44. Odak: `outline: 3px solid var(--a-vurgu); outline-offset: 2px`.
- Renk tek başına anlam taşımaz (seçili taş hem yükselir hem çerçevelenir).
- Canlı durum metinleri (`sıra sende`, skor) `aria-live="polite"`.

## 8. Yeni öğe / sayfa eklerken kontrol listesi

1. **Önce tuval.** Telefon ve tablet artboard'unu tuvale ekle (`canvas.json` ızgarasına).
2. Var olan bileşenle çözülüyorsa yeni bileşen yazma. Yeni bileşen gerekiyorsa §5 tablosuna ekle.
3. Yalnız `--a-*` jetonları; yeni jeton gerekiyorsa §2'ye **iki temalı** ekle.
4. Ekran başına bir birincil düğme, bir kahraman. Kategori tonu süs değil, kimlik içindir.
5. İki temada da bak: Açık ve Klasik yeşil. Klasikte kontrast 4.5:1'i tutuyor mu?
6. 390px ve 1180px'te ve arada (760px) kır; taşan metin, kesilen düğme yok.
7. Klavye ile gez, ekran okuyucu etiketlerini kontrol et.
8. `impeccable detect` çalıştır; `npm run lint && npm test && npm run build` geçmeden commit yok.

9. **Oyun alanında okunurluk:** Oyuncunun yazdığı/seçtiği her değer (sayı, harf, taş) çizgi, yol,
   vurgu ya da zemin rengiyle **aynı renkte olamaz** ve bunların **altında kalamaz**. Değer kendi
   rozetinde (beyaz zemin + renkli halka) ve en üst katmanda durur. Her ekranda dolu bir tahtayla
   ekran görüntüsü alıp bak: boş tahtada sorun görünmez. (Ders: Sayı Yolu'nda yeşil sayı yeşil yolda kayboldu.)

### Yasaklar
- Ham hex/rgba bileşen CSS'inde. Gradyan yazı. Cam efekti kartlarda. Emoji simge.
- Kart içinde kart. Ekranda iki birincil düğme. 44px'ten küçük dokunma hedefi.
- Yalnız bir temada çalışan renk. Tuvalde karşılığı olmayan yeni ekran.
