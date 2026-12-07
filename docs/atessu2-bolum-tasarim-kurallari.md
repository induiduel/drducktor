# Ateş ve Su 2 — Bölüm tasarım kuralları (senaryo şeması)

Bu belge, Ateş ve Su 2 için **yeni nesil bölüm üretim standardıdır**. Eski `parça` sistemi
(`docs/atessu2-bolum-yonergesi.md`) yatay bölümleri soldan sağa diziyordu; zorluk düzleşiyor,
bölümler birbirine benziyordu. Yeni standart bölümü **önce çözüm, sonra harita** olarak tanımlar:
senaryo → derleyici → gerçek motor → betikli çözüm → denetim. Izgara hiçbir zaman elle çizilmez.

> Kural özeti: **3+ dikey katman · çapraz doğuş/kapı · en az 4 tetikleyici · nedensellik
> zinciri ≥ 3 · eşzamanlı iş birliği · anti-solo · güvenli doğuş · softlock koruması.**

## 1. İki sistem nasıl birlikte yaşar

| Sistem | Nerede | Ne için |
|---|---|---|
| Eski `parça` sistemi | `tasarim/parcalar.ts`, `bolumTarifleri.ts` | 50 oyunculuk ana kampanya (harita/ilerleme) |
| Yeni `senaryo` sistemi | `tasarim/senaryolar.ts`, `senaryoSemasi.ts`, `senaryoDerle.ts` | 20 serbest **Test** bölümü ve bundan sonraki yeni bölümler |

İki sistem aynı `BolumTanim` sözleşmesini (`levels.ts`) üretir; motor farkı görmez. Test bölümleri
`BOLUMLER` / `HARITA_BOLGELERI` listelerine **karışmaz**; ayrı `TEST_BOLUMLERI` listesinde durur ve
menüdeki **Test** sekmesinden serbestçe açılır (kilit, sıra, ödül ve kayıt yok).

## 2. Tasarım ilkeleri

### 2.1 Önce çözüm
Her senaryo, iki karakterin kare kare komutlarını (`cozum`) içerir. Harita bu betiğin
oynanabildiği geometriden derlenir. "Önce haritayı çiz, sonra çözümünü bul" yasaktır; çözülemeyen
harita üretmenin en pahalı yoludur.

### 2.2 Üç boyut ve çapraz akış
- En az **3 kat** (alt salon / orta seki / zirve). Dikey hareket asansör, köprü veya salınımla olur.
- Doğuş ile kapı **çapraz** olmalı: Kor soldan başlıyorsa sağdaki kapıya, Damla sağdan başlıyorsa
  soldaki kapıya gitmeli. İki karakterin yatay yönü zıt işaretli olmalı.
- Düz "sağa yürü ve bitir" akışı yasak. Rota S/Z biçiminde kırılmalı; karakter en az bir kez
  **başladığı yerden farklı bir konuma** ulaşmalı.
- Kat aralığı 7–11 kare olmalı; 3 kareden yüksek basamaksız çıkıntı bırakma (zıplama 3 kare).

### 2.3 Gerçek iş birliği (anti-solo)
Bir karakterin diğerinin eylemi olmadan ilerleyemediği en az bir **eşzamanlı** an bulunmalı:
- biri asansörde/feribottayken diğeri kolu çeker ya da butonu basılı tutar;
- biri plakada beklerken diğeri köprüden geçer;
- biri sandığı plakaya iterken diğeri kaldırıcıyı çağırır.

Karakterlerin oyun kurucu (etkin komut veren) rolü en az **4 kez** el değiştirmeli. Tek karakterle
bitirilebilen bir bölüm test bölümü sayılmaz; denetleyici `dönüş` ve `grup` ölçütlerini arar.
Ayrıca **gerçek eşzamanlılık** ölçülür: bir karakter düğmeyi/plakayı basılı tutarken diğeri o
grubun platformunda hareket etmelidir. 20 test bölümünün tamamında `gerçek ≥ 1` zorunludur.

### 2.4 Nedensellik zinciri
Her tetikleyici bir hedefe, her hedef bir tetikleyiciye bağlı olmalı. Zincir derinliği en az 3,
hedef **en az 4 ayrı grup** olmalı. "Süs" kol/düğme koyma; yetim tetikleyici derleyicide hata verir.

### 2.5 Softlock koruması
- Her bölümde kapıya giden en az bir yol, tetikleyicilerin **kalıcı** (`kalici: true`) olmasıyla
  açık kalmalı; oyuncu yanlış sırada oynasa bile kilitlenmemeli.
- Asansör/flatform hedefi, karakterin binemeyeceği bir kata park etmemeli.
- Kapılar başlangıçta **hazır açık değildir**; iki karakter de kendi kapısında 0,6 sn durunca biter.
- Düşülen çukurdan çıkış her zaman olmalı; sıvı çukuru ölümcülse kenarında güvenli basamak bırak.

### 2.6 Güvenli doğuş ve yosun/meşale yerleşimi
- Doğuşun altında 3 düz kare zemin, yanlarında duvar/sıvı olmamalı, üstünde tavan boşluğu kalmalı.
- Yosun ve meşale **kaya kenarına** oturur; sıvı içine, doğuşun/kapının önüne ve zorunlu geçide
  konmaz. Görsel katman fiziksel değildir; yine de yolu kapatan yosun "yanlış yere konmuş" sayılır.
- Kapı önünde en az 2 kare duruş alanı bırak.
- Alt salonun dış çerçevesi tamamen kapalı olmalı (derleyici kapatır; kenar deliği açma).

## 3. Fizik sabitleri ve eşikler

| Sabit | Değer | Tasarım sonucu |
|---|---|---|
| `TILE` | 32 px | Koordinatlar kare biriminde |
| Zıplama yüksekliği | ~3 kare | 3 kareden yüksek basamak çıkılamaz |
| Düz zıplama menzili | ~4,5 kare | 5 karelik boşluk köprüsüz geçilemez |
| Basma plakası eşiği | 2 kütle | Tek karakter (1) yetmez; kutu (2) ya da iki karakter gerekir |
| Düğme eşiği | 1 kütle | Tek karakter basılı tutabilir; bırakınca söner |
| Kutu kütlesi | 2 | Plakayı tek başına tutar |
| Taş blok kütlesi | 4 | Plakayı tutar, batar |
| Kapı beklemesi | 0,6 sn | Çözüm betiğinin sonunda 60 kare kuyruk gerekir |

## 4. Senaryo şeması (`response_schema`)

Yapay zekâdan istenen JSON, `tasarim/senaryoSemasi.ts` içindeki `SENARYO_SEMASI`
(JSON Schema draft-2020-12) ile doğrulanır. Asgari alanlar:

```json
{
  "id": "test21",
  "ad": "Kırık Merdiven",
  "tema": "tapinak",
  "zorluk": "zor",
  "ipucu": "Kolu çeken, asansörü bekleyen değildir.",
  "gen": 50,
  "yuk": 24,
  "katlar": [
    { "ad": "alt salon", "y": 20, "h": 1 },
    { "ad": "orta seki", "y": 11, "h": 1 },
    { "ad": "zirve", "y": 5, "h": 1 }
  ],
  "katilar": [{ "x": 1, "y": 21, "w": 48, "h": 2 }],
  "sivilar": [{ "x": 20, "y": 20, "w": 5, "h": 2, "tur": "Z" }],
  "baslangic": { "kor": [3, 20], "damla": [46, 20] },
  "kapilar": { "kor": [47, 5], "damla": [2, 5] },
  "elmaslar": [{ "x": 10, "y": 20, "tur": "r" }],
  "kollar": [{ "x": 42, "y": 20, "grup": 1, "kalici": true }],
  "platformlar": [
    { "x": 6, "y": 21, "w": 3, "h": 0.5, "bx": 6, "by": 12, "grup": 1, "tur": "asansor" }
  ],
  "cozum": [{ "k": ["git", 7.5], "d": ["dur", 1] }],
  "hedefler": { "donusSayisi": 4, "bagimlilikDerinligi": 4, "isbirligiAni": 2 }
}
```

Şema kuralları:
- `id` `^test[0-9]+$`, `gen` 30–96, `yuk` 18–48, `katlar` en az 3.
- `katilar` dış çerçeveyi çizmez; derleyici kapatır.
- `sivilar` altında mutlaka kaya olmalı (tabansız sıvı hata).
- `platformlar` `tur`: `asansor` | `gecit` | `tas`; `salinim: true` ise kendi kendine gider gelir.
- `kollar` `kalici` değilse karakter sola geçerken kapanır; test bölümlerinde kalıcı kullan.
  **Düğme anlıktır** (bırakınca söner), **kol kalıcıdır** (bir kez açılınca kapanmaz).
- Düzenek grupları **1–8** arasındadır; 0 yalnızca `salinim` platformları için serbesttir.
- Kapı çerçevesi yalnızca **kendi sahibine** katıdır; partner, arkadaki kendi kapısına giderken
  diğerinin kapısının içinden geçebilir. Butonlar/plakalar katı değildir; kutu üstlerine oturabilir.
- `cozum` komutları: `git`, `atla`, `dur`, `bas`, `plat`, `bin`, `at`. Konumlar kare biriminde
  karakter **merkezi**dir. `plat(i, y)` platformun üst kenarını bekler; `bin(i, x)` yatay feribotun
  gelmesini bekler.
- `hedefler` beyanı denetlenir: `donusSayisi` (≥4), `bagimlilikDerinligi` (≥3, testlerde 4–6),
  `isbirligiAni` (≥1).

## 5. Derleyici ve denetleyici

```bash
# tek bölüm / hepsi
npx tsx scripts/atessu2-senaryo-denetle.ts test5
npx tsx scripts/atessu2-senaryo-denetle.ts            # 20/20 geçmeli
npx tsx scripts/atessu2-senaryo-denetle.ts --ciz test5 # haritayı metin olarak bas
```

Denetim üç katmandır:
1. **Derleme** (`senaryoDerle.ts`): şema doğrulaması, mekanizma/nesne hücresi çakışması, dış çerçeve,
   güvenli doğuş, kapı önü, sıvı tabanı (her sütun), platform hedefi/duruş boşluğu, köprü güvertesi ve
   kalkık kapağı, havada canavar/meşale/kutu, gerçek kat satırı, yetim tetikleyici, grup aralığı ve
   dönüş/iş birliği/derinlik ölçümü. Sıvı bloğu **sessizce kaydırılmaz**; yanlış y hata verir.
   Sıvı yalnız zemine gömülür: bir sıvı hücresinin yanında aynı seviyede yürünebilir zemin varsa
   (havuz zemini aşıyor, kule gibi dikilmiş) derleme hatası verir.
2. **Dünya** (`senaryoDenetim.ts`): `World` yüklenir; elmas/sandık havada mı, her zemine erişim var mı,
   betik ölmeden kapıya varıyor mu?
3. **Sınama** (`atesSu2.sinama.ts`): 20 senaryonun tamamı, çapraz doğuş/kapı, 3+ kat ve gerçek
eşzamanlılık koşuluyla birlikte `npm test` içinde yeniden çalışır. Ayrıca **50 bölümlük ana
kampanya** derleme + yerleşim + betik denetiminden geçirilir.

## 6. Aile şablonları

Aynı mekanikten 20 farklı his çıkarmak için beş aile kullanıldı:

| Aile | Örnek | Ana fikir |
|---|---|---|
| Kule | test1/2, test9–11, test13, test15–17, test19 | Karşılıklı kollar; her karakter kendi asansörüne biner |
| İkiz koridor | test3/4, test12, test18 | Paralel koridorlar; orta duvarı aşamazsın, kolu partnerin çeker |
| Sandık-plaka | test5/6, test15/16 | Kutu (2 kütle) plakayı tutar; köprü/ikinci asansör açılır |
| Feribot | test7/8, test14, test20 | Tek sal, iki kıyıdaki butonlarla iki yönlü; bırakınca geri döner |
| Sıvı süzgeci | test1/3/5/13/19 | Lav/su/zehir bölgeyi böler; yanlış sıvı öldürür |

Yeni bölüm eklerken önce bir aile seç, sonra geometriyi ve betiği birlikte yaz. Aile içinde
kat yüksekliği, kule açıklığı, sıvı türü ve tema değişebilir; mekanik omurga aynı kalır.

## 7. Yapay zekâ üretim hattı

1. Modele bu belge + `senaryoSemasi.ts` + bir örnek senaryo ver.
2. Model `SENARYO_SEMASI` ile uyumlu **tek bir JSON** döndürsün (`response_schema`).
3. JSON'u `senaryolar.ts` içine `const TEST21: Senaryo = {...}` olarak ekle.
4. `scripts/atessu2-senaryo-denetle.ts test21` çalıştır.
5. Hata varsa **yalnız** hatayı düzelt: yerleşim hatası → koordinat; betik hatası → komut;
   ölçüm hatası → tetikleyici/kol ekle. Haritayı elle boyama.
6. Geçince `TEST_SENARYOLARI` listesine ekle; `npm run lint`, `npm test`, `npm run build`.

Modelin ürettiği metni doğrulamadan oyuna koyma: şema yalnız biçimi garanti eder; çözülebilirliği
gerçek motor denetler.

## 8. Teslim öncesi kontrol listesi

- [ ] 3+ kat, 7–11 kare aralık, dış çerçeve kapalı.
- [ ] Doğuş ve kapı çapraz; iki karakterin yönü zıt.
- [ ] En az 4 ayrı hedef grup; her tetikleyicinin hedefi var, her hedefin tetikleyicisi var.
- [ ] En az bir eşzamanlı iş birliği anı; etkin oyuncu ≥4 kez değişiyor.
- [ ] Kollar `kalici`; yanlış sırada softlock yok.
- [ ] Sıvı tabanı sağlam; elmas/sandık havada değil, sıvı kıyısında değil.
- [ ] Yosun/meşale kaya üstünde, yolu kapatmıyor, doğuş/kapı önünde değil.
- [ ] Betik çözümü ölmeden bitiriyor; 60 kare kapı kuyruğu var.
- [ ] `scripts/atessu2-senaryo-denetle.ts` yeşil; `npm test` 26 sınama geçiyor.
- [ ] Test sekmesinde kart var; kilit/sıra/ödül yok.
