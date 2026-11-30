# Oyun Platformu — Yol Haritası

> Site adı, alan adı, git uzak deposu ve SSH sonra belirlenecek. Kod içinde marka adı geçici olarak **"Oyun Masası"** (tek yer: `index.html`, `public/manifest.webmanifest`, `src/App.tsx`).

## 0. Şu an (Faz 1 — tamam)

MeDSor'daki **Taş Masası** modülü (≈22.5k satır) bu projeye taşındı ve localhost'ta çalışıyor:

| Kategori | Oyunlar |
|---|---|
| Okey | Yedili, Takım Yedili, Düz Okey, 101 |
| Açık masa | Kastet, Remi, Taş Domino |
| Kart | Uno (16 mod, temalar), Pişti |
| Tahta | Go (9/13/19, handikap, süre), Çizgi Yarışı, XOX (3–6) |

Hazır gelenler: oda/kod ile katılma, bota karşı (sunucuda oynayan botlar), gerçek zamanlı WebSocket, kopunca yeniden bağlanıp koltuğa dönme, izleyici + bot koltuğunu devralma, sohbet + çıkartma + tepkiler, kurallar ekranı (görselli), el/maç sonu, istatistik (pg açıkken), Web Audio ile sentez sesler (dosya yok → sıfır indirme), titreşim.

Çalıştırma:
```
npm install
npm run dev        # http://localhost:5180 (Vite + API + WS tek süreçte)
npm test           # motor sınamaları (9 dosya)
npm run lint       # tsc
npm run build && npm start   # üretim kipi
```

## 1. Klasör düzeni

```
index.html               kabuk + açılış ekranı (JS gelmeden görünür)
public/                  manifest, sw.js (çevrimdışı kabuk), ikon/, lottie/
sunucu/index.ts          Express + Vite ara katmanı + WS köprüsü + misafir kimliği
sunucu/masa.sql          PostgreSQL şeması (DATABASE_URL verilince kendiliğinden kurulur)
src/main.tsx, App.tsx    yeni site kabuğu
src/components/masa/     oyun arayüzleri (MeDSor'dan; oyun başına alt klasör)
src/services/masa/       sözleşme (tipler.ts), istemci, sunucu, motor/<oyun>.ts + *.sinama.ts
src/services/*.ts        KÖPRÜLER: auth, api, pgDb, adminAuth, kimlikDogrulama, yonetim16/siteAyar
src/styles/              temel.css (site) + masa/ (oyun stilleri, kendi değişkenleriyle)
docs/                    bu dosya, OYUN_EKLEME.md, TAHTA_OYUNLARI.md
```

Köprüler MeDSor'un servislerinin yerini tutar; masa modülünün içi değiştirilmeden çalışır. Üyelik/veritabanı geldikçe yalnız köprülerin içi değişir.

## 2. Fazlar

### Faz 2 — Yeni kimlik ve tasarım (öncelik)
- [ ] Marka adı/logo gelince tek yerden değiştir.
- [x] **Yeni ana sayfa** (`src/vitrin/`): öne çıkan döngü + "Hızlı oyna", profil/ad, kodla katıl, yarım kalanlar, kategori sekmeleri + arama, oyun kartları (yakında olanlar dahil), uygulama yükle şeridi.
- [ ] Vitrine "arkadaşların çevrimiçi" (üyelik sonrası).
- [x] Rota: `/` vitrin · `/oyun/:id` (bağımlılıksız yönlendirici `src/vitrin/yol.ts`). Kalan: `/masa/:kod` adresi, `/kurallar/:tur`.
- [x] Oyun sayfası: sahne, bilgi, Oyna (kurulum gömülü) / Ayarlar / Kurallar sekmeleri, benzer oyunlar. Kalan: Lottie tanıtım, "3 adımda nasıl oynanır".
- [x] Ayarlar sekmesi: ses, titreşim, ipucu, otomatik dizme, 3B. Kalan: oyuna özel anahtarlar, animasyon hızı, tema önizleme.
- [ ] Açık/koyu tema + yüksek karşıtlık; `prefers-reduced-motion` (zaten `azHareket` var).

### Faz 3 — Kalıcılık ve hesaplar
- [ ] PostgreSQL: `DATABASE_URL` + `npm i pg` → odalar sunucu yeniden başlasa da sürer, istatistik açılır (kod hazır).
- [ ] Üyelik: e-posta bağlantısı + Google + Apple girişleri. Misafir hesabı üyeliğe **yükseltilir** (aynı uid, ilerleme kaybolmaz). `services/auth.ts` yüzeyi korunur.
- [ ] Arkadaşlar: istek/kabul, çevrimiçi durumu, davet (sunucuda `arkadas_istek` tablosu bekleniyor; `/api/arkadas` şu an boş döner).
- [ ] Profil: avatar, seviye, başarımlar, oyun bazında istatistik (`MasaIstatistik` hazır).

### Faz 4 — Mobil ve masaüstü kurulum
- [x] PWA: manifest + hizmet işçisi (tarayıcıdan "masaüstüne ekle").
- [ ] PNG ikonlar (192/512/maskable/180) — logo gelince `scripts/ikon-uret` ile.
- [x] "Uygulamayı yükle" şeridi (`beforeinstallprompt`; iOS yönergesi).
- [ ] **Android / iOS / iPad**: Capacitor 8 (MeDSor'da kullanılıyor, deneyim var). `VITE_API_URL` ile uzak sunucuya bağlanır (köprü hazır: `services/api.ts getCustomApiUrl`).
- [ ] Bildirim: Web Push (VAPID) + FCM/APNs → davet ve "sıra sende" (`notifyStudent` köprüsü sunucuda boş bekliyor).

### Faz 5 — Düşük bağlantı ve performans
- [x] Oyun başına tembel yükleme (her masa ayrı parça), React/motion ayrı parçalar, gzip.
- [x] `/assets` 1 yıl değişmez önbellek; hizmet işçisi kabuğu önbellekte tutar.
- [x] Sunucu tam görünüm gönderir, istemci tahmini hamle (`tahmin.ts`) ile beklemeden çizer; artan beklemeli yeniden bağlanma.
- [ ] Brotli ön sıkıştırma (`vite-plugin-compression2`), görseller AVIF/WebP + `srcset`, sprite atlas.
- [ ] WS iletileri için fark (delta) gönderimi — 2G'de büyük masalarda (Uno 8 kişi) faydalı. Önce ölç.
- [ ] Bağlantı kalitesi rozeti zaten var (`gecikme`); "veri tasarrufu" kipi: animasyon/Lottie kapalı, düşük çözünürlüklü varlıklar (`navigator.connection.saveData`).
- [ ] Hedef bütçe: ilk açılış < 150 kB gz JS, LCP < 2.5 s 3G'de.

### Faz 6 — Animasyon ve varlıklar
- [ ] `lottie-web` (light sürümü) kurulu; `public/lottie/` klasörü hazır. Kullanım: kazanma, pişti, okey bitişi, ilk giriş, boş durumlar. Tek ortak bileşen `<Lottie src="/lottie/x.json" />` (görünürken yükle, `saveData`'da çizme).
- [ ] Varlık hattı: SVG kaynak → optimize (svgo) → gerekiyorsa PNG/WebP atlas. Kart/taş zaten CSS+SVG ile çiziliyor (çok hafif, keskin).
- [ ] Tema paketleri (deste, taş, masa örtüsü) ayrı parça olarak; seçilince indirilir.

### Faz 7 — Oyun motoru kararı
Oyunlar 2B, tur tabanlı ve DOM/SVG ile çiziliyor; bu hem en hafif hem en erişilebilir yol. **Genel bir oyun motoru (Phaser vb.) şimdilik kurulmaz** (~1 MB).
Gerçek zamanlı/çok nesneli (fizik, parçacık) bir oyun gelirse o oyuna özel **PixiJS v8** (~100 kB gz, WebGL/WebGPU) tembel yüklenir. Mimari buna hazır: her oyun kendi parçası.

### Faz 8 — Yeni oyunlar (aday liste ve kategori)
Kategori sistemi `components/masa/oyunKatalog.ts → KATEGORILER`. Önerilen genişleme:

| Kategori | Mevcut | Aday yeni oyunlar |
|---|---|---|
| Okey | Yedili, Takım, Düz, 101 | Eşli 101, Çanak okey |
| Açık masa | Kastet, Remi, Domino | Klasik domino (çift-6) |
| Kart | Uno, Pişti | Batak, King, Blackjack (puanla), Maça Kızı (Hearts), Spades, Kuyruk |
| Tahta | Go, Çizgi, XOX | Tavla, Dama (Türk daması), Satranç, Dört Bağla, Reversi, Gomoku, Mangala |
| Kelime/zekâ (yeni) | — | Kelime avı, Sayı bulmaca, Sudoku düellosu |
| Parti (yeni) | — | Çiz-tahmin et, Yalan söyleme (bluff), Hızlı tepki |

Öncelik önerisi: **Tavla → Batak → Dama → Satranç → Dört Bağla → Mangala** (Türkiye'de en çok aranan).

### Faz 9 — Kalite kapıları
- [x] `npm run lint`, `npm test` (motor sınamaları).
- [ ] CI (git uzak depo belirlenince): lint + test + build her itmede.
- [ ] Playwright uçtan uca: iki tarayıcı aynı masaya oturur, bir el oynanır.
- [ ] Yük sınaması: 500 eşzamanlı oda (k6 / artillery ile WS).
- [ ] Hata toplama: istemci `window.onerror` → `/api/hata` (kendi barındırılan, dış servis yok).

### Faz 10 — Yayın
- [ ] Alan adı + TLS (Caddy ya da nginx + certbot), `PORT`, `KIMLIK_GIZLI`, `DATABASE_URL` ortam değişkenleri.
- [ ] pm2/systemd hizmeti; WS için `Upgrade` başlıkları proxy'de açık.
- [ ] Yatay ölçek gerekirse: oda başına yapışkan yönlendirme (oda kodu → süreç) ya da Redis yayın/abone.

## 2b. Kayıt, istatistik, geçmiş (tamam)
- Bütün kalıcı veri `data/oyun.db` (Node yerleşik SQLite; ek kurulum yok). Yedek = bu dosyanın kopyası.
- Hesap/arkadaş/bildirim: `sunucu/hesap.ts`. Masa deposu: `sunucu/depo.ts` (odalar, maçlar, el sonuçları, **her hamle**).
- İstatistik: `GET /api/masa/istatistik` (oyun başına el, kazanma, puan, rakibe göre). Geçmiş: `/api/masa/gecmis[/:id[/el/:no]]` → `/gecmis` sayfası (maç → el → adım adım).
- Gizlilik: geçmişi yalnız o maçta oynamış hesaplar görür; hamle kaydı yalnız herkese açık alanları tutar.
- Uçtan uca betikler: `scripts/istatistik-uctan.mjs`, `scripts/tabu-uctan.mjs`, `scripts/cizbil-uctan.mjs` (sunucu açıkken).
- Oyuna özel ayarlar: `src/oyunlar/ayarlar.ts` (her oyunda yalnız etkili cihaz tercihleri + oyuna özel tercihler).

## 3. Bilinen eksikler (kodlanacaklar)
1. Vitrin + rota + tanıtım/ayar sayfaları (Faz 2) — tasarım kararı bekliyor.
2. PNG ikonlar ve "yükle" düğmesi.
3. Lottie ortak bileşeni ve ilk animasyon seti.
4. Arkadaş/üyelik köprüleri (şu an misafir; davet bağlantısı + kod ile oynama tam çalışıyor).
5. Bildirim köprüsü (`notifyStudent`).
6. Sohbet: küfür süzgeci + şikâyet/engelle (sunucuda yalnız uzunluk/hız sınırı var).
7. Kopyalanan kodda MeDSor'a özgü kalan adlar: `localStorage` anahtarları `medsoru_masa_*` (çalışıyor; marka gelince tek seferlik taşıma ile yeniden adlandırılacak).
