# ADR-0001: Ateş ve Su mekanik eklenti sistemi

## Durum
Kabul edildi (commit `8257fa9`)

## Tarih
2026-12-05

## Bağlam

### Sorun
Ateş ve Su'nun bütün düzenekleri (geçit, platform, tahterevalli, yay, rüzgâr, ışınlayıcı, böcek, canavar, sarmaşık, testi…)
tek bir fizik dosyasında, `atesSuFizik.ts` içindeki `adim` işlevinde sırayla yürütülüyor (~750 satır). Yol haritası
(`docs/atessu-kuyruk.md`) Diyar IV–X için onlarca yeni düzenek öngörüyor. Her yeni düzenek bugün şunları gerektiriyor:
`Dunya` arayüzüne alan eklemek, `yeniDunya` ve `dunyaKopya`'yı güncellemek, `adim`'e satır eklemek, ağ paketine (`Paket.w`)
alan eklemek ve iki yönlü eşitlemeyi elle yazmak. Bu, çekirdeği büyütüyor ve paralel çalışan oturumlar arasında aynı satırlarda
çakışma doğuruyor.

### Kısıtlar
- Fizik **belirlenimci** kalmalı: aynı girdi → aynı sonuç (iki cihaz aynı dünyayı görür; sınamalar betikle oynar). `Math.random` yok.
- Durum **düz JSON** olmalı (ağdan gönderilir, `structuredClone` ile kopyalanır).
- Mevcut bölümler ve betikli çözümler bozulmamalı (`atesSu.sinama.ts`).
- Ek paket yok; mimari kuralı: motor `src/services/masa/motor/` altında saf modül (AGENTS.md §2).

### Gereksinimler
- Yeni düzenek tek dosyada: fizik davranışı + kendi durumu (+ isteğe bağlı çizimi).
- Yalnız ilgili bölümlerde çalışabilmeli.
- Durumu otomatik kopyalanmalı ve iki cihaz arasında eşitlenmeli.
- Kare başına ek maliyet ihmal edilebilir olmalı (60 adım/sn).

## Karar

Çekirdeğe iki kayıt noktası eklenir; düzenek bunlara kendini kaydeder.

1. **Fizik eklentisi** — `src/services/masa/motor/atesSuEklenti.ts`
   - `eklentiKaydet({ ad, etkin?, kur?, adim? })`
   - `yeniDunya` sonunda `eklentiKur` → etkin eklentilerin ilk durumu `d.ek[ad]` altına yazılır.
   - `adim` sonunda (ölüm yoksa, `d.t++`'dan hemen önce) `eklentiYurut` → kayıt sırasıyla çalışır; ölüm olursa durur.
   - Sonradan kaydedilen eklenti ilk adımda durumunu kurar; aynı adla yeniden kayıt eskisinin yerine geçer.
2. **Çizim eklentisi** — `src/components/masa/atessu/atesSuCizimEklenti.ts`
   - `cizimKaydet({ ad, katman: 'arka' | 'on', ciz })`; `ciz` dünya biriminde, kamera dönüşümü hazırken çağrılır.
   - `'arka'`: figür/canavar/karakterlerden önce · `'on'`: efekt parçacıklarından önce.
3. **Eşitleme** — `Dunya.ek` ev oyuncusunun paketinde (`Paket.w.ek`) gider; karşı taraf olduğu gibi alır.
   `dunyaKopya` `ek`'i `structuredClone` ile kopyalar.

### Mimari şeması
```
   düzenek dosyası (ör. buzZemin.ts)
     ├─ eklentiKaydet({...})  ─────────►  atesSuEklenti (kayıt dizisi)
     └─ cizimKaydet({...})   ─────────►  atesSuCizimEklenti (kayıt dizisi)

   yeniDunya(h) ──► eklentiKur ──► d.ek[ad] = kur(h, d)
   adim(h,d,g)  ──► …çekirdek düzenekler… ──► eklentiYurut ──► adim(h,d,g,d.ek[ad])
   ciz(...)     ──► …zemin… ──► cizimEklentileri('arka') ──► karakterler ──► cizimEklentileri('on') ──► efektler
   ağ (ev)      ──► Paket.w.ek = d.ek ──► misafir: s.d.ek = p.w.ek
```

### Temel arayüzler
```ts
export interface Eklenti<S = unknown> {
  ad: string;
  etkin?: (h: Hazir) => boolean;
  kur?: (h: Hazir, d: Dunya) => S;
  adim?: (h: Hazir, d: Dunya, giris: Record<Kim, number>, durum: S, yerel: Kim[]) => void;
}
export interface CizimEklenti {
  ad: string;
  katman: 'arka' | 'on';
  ciz: (x: CanvasRenderingContext2D, h: Hazir, d: Dunya, renk: (jeton: string) => string, zaman: number, durum: unknown) => void;
}
// Dunya'ya eklenen alan
ek?: Record<string, unknown>;
```

## Düşünülen alternatifler

### Alternatif 1: Her düzeneği çekirdeğe eklemeye devam etmek
- **Açıklama**: Bugünkü yol; `Dunya`'ya alan, `adim`'e satır, pakete alan.
- **Artıları**: Tipler tam; okuyan her şeyi tek yerde görür.
- **Eksileri**: Dosya büyür; her düzenek 5–6 yere dokunur; paralel oturumlar aynı satırlarda çakışır; eşitleme unutulabilir.
- **Reddedilme nedeni**: Diyar IV–X ölçeğinde sürdürülemez.

### Alternatif 2: Tam ECS (varlık–bileşen–sistem) motoru
- **Açıklama**: Bütün nesneler varlık, davranışlar sistem; çekirdek yeniden yazılır.
- **Artıları**: En esnek yapı; sorgu ve paralel sistemler.
- **Eksileri**: Bütün fizik ve çizimin yeniden yazılması; betikli çözümlerin kırılma riski; ağ paketi biçiminin değişmesi; haftalarca iş.
- **Reddedilme nedeni**: Kazanç bugünkü ölçekte maliyeti karşılamıyor; eklenti sistemi ileride ECS'e geçişi engellemiyor.

### Alternatif 3: Hazır fizik motoru (Matter.js, Planck)
- **Açıklama**: Katı cisim fiziği kütüphanesi.
- **Artıları**: Hazır çarpışma, eklem, eğim.
- **Eksileri**: Kayan nokta belirlenimciliği cihazlar arasında garanti değil; platform hissi (koyote, basamak, kenar yardımı) yeniden kurulmalı; paket boyutu.
- **Reddedilme nedeni**: Belirlenimcilik ve oyun hissi kısıtlarıyla çelişiyor.

## Sonuçlar

### Olumlu
- Yeni düzenek tek dosya; çekirdeğe dokunmaz, paralel çalışmada çakışma azalır.
- Kopyalama ve ağ eşitlemesi kendiliğinden.
- Bölüm bazında açma/kapama (`etkin`).

### Olumsuz
- `d.ek` içeriği `unknown`; tip güvenliği eklentinin kendi genel tipine (`Eklenti<S>`) kalır.
- Eklentiler çekirdek düzeneklerden **sonra** çalışır; çekirdek çarpışmaya (`katilar`) katı nesne eklemek için henüz kanca yok.
- Misafir cihaz `ek`'i ev paketinden olduğu gibi alır (ara değer yok); hızlı hareket eden eklenti nesneleri misafirde 20/sn'de sıçrayabilir.

### Riskler
- **Belirlenimsiz eklenti** (`Math.random`, `Date.now`) iki cihazı ayrıştırır → kural dosya başında yazılı; eklenti sınamaları aynı girdiyle iki kez oynatıp karşılaştırmalı.
- **Kayıt sırası** davranışı etkiler → sıra = içe aktarma sırası; eklentiler tek bir dizin modülünden sırayla içe aktarılmalı.
- **Büyük `ek` durumu** paketi şişirir → eklenti durumu küçük tutulmalı (sayılar, kısa diziler).

## Performans etkisi
- **İşlemci**: Eklenti yokken adım başına bir boş dizi dolaşımı (ihmal edilebilir). Eklenti başına bir `etkin(h)` çağrısı.
- **Bellek**: Yalnız eklentilerin kendi durumu.
- **Yükleme süresi**: Etkisiz (yeni bağımlılık yok).
- **Ağ**: Ev paketine `ek` alanı; eklenti yoksa gönderilmez.

## Geçiş planı
Mevcut düzenekler yerinde kalır. Yeni düzenekler eklenti olarak yazılır. Bir çekirdek düzenek
büyük bir değişiklik gerektirdiğinde eklentiye taşınması değerlendirilir (önce sınaması yazılır, betikli çözümler geçmeli).
Gerekirse ikinci adım: `katilar` için "ek katı kutular" kancası (`katiEkle(h, d) => Kutu[]`).

## Doğrulama ölçütleri
- `atesSuFizik.sinama.ts`: kayıt, ilk durum, her adımda çalışma, `etkin=false` iken dokunmama, kopya bağımsızlığı — geçiyor.
- Bütün bölümlerin betikli çözümleri eklenti kancasıyla da geçiyor.
- İlk gerçek düzenek eklenti olarak yazıldığında çekirdek dosyaya dokunmadan çalışmalı ve iki cihazda aynı sonucu vermeli.

## İlgili kararlar
- Aynı commit grubunda: değişken zıplama ve ara değerli çizim (`ee9fe36`).
- `docs/atessu-yol-haritasi.md`, `docs/atessu-kuyruk.md` (yeni diyarlar ve düzenekler).
