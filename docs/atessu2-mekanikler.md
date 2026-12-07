# Ateş ve Su 2 — klasik mekanik paketi

Orjinal Ateş ve Su oyunlarındaki ek düzenekler, sıvı mekanikleri ve nesneler bu pakette
oyun motoruna bağlıdır. Hepsi bölüm verisinde (`BolumTanim.mekanik`) veya **Bölüm Atölyesi**
paletinde kullanılabilir; her biri kendi sınamasıyla (`src/atessu2/mekanik.sinama.ts`) doğrulanır.

## Yeni mekanizmalar

| Alan | Ne yapar | Önemli alanlar |
|---|---|---|
| `dikenler` | Değen karakteri öldürür. `grup` verilirse yalnız o grup etkinken çıkar. | `x,y,genislik,yukseklik,yon('yukari'\|'asagi'\|'sol'\|'sag'),grup` |
| `testereler` | İki nokta arasında gidip gelen döner bıçak; değeni öldürür. | `x,y,yon('yatay'\|'dikey'),menzil,periyot,faz,yaricap` |
| `yaylar` | Üstüne basan karakteri yukarı fırlatır (sıçrama tahtası). | `x,y,guc` (px/sn) |
| `bantlar` | Katı taşıma bandı; üstündekileri kaydırır. Negatif `dx` ters yöndür. | `x,y,genislik,dx,grup` |
| `vantilatorler` | Alanındaki karakter/cisimleri sürekli iter. `grup` ile açılır/kapanır. | `x,y,genislik,yukseklik,yon,guc,grup` |
| `musluklar` | Grup etkinken lav/su salar; altındaki havuzu doldurur, kapanınca boşalır. | `x,y,genislik,tur('L'\|'S'),grup,hiz` |
| `taskinlar` | Sıvı yüzeyi `alt` satırından `ust` satırına yükselir (kovalamaca). | `tur('L'\|'S'\|'Z'),x,genislik,ust,alt,sure,faz,dongu,hedef` |
| `isiklar` | Işık huzmesi 45° aynalarda yansır; alıcıya ulaşınca hedefi açar. | `x,y,yon,hedef,alici{x,y},aynalar[{x,y,egik:'/'\|'\\'}]` |

Ortak kural: koordinatlar **kare birimi**, sol üst köşedir. `guc` dışındaki süreler saniyedir.
`grup` 1–8 arası düğme/kol/plaka gruplarıdır; `grup:2` gibi hedefler mekanizma hedeflerini açar.

## Yeni nesne: buz bloğu

Haritada **`I`** karakteri itilebilir buz bloğu üretir (`Cisim.Buz`):

- suda yüzer, kayar (düşük sürtünme), taş gibi ağır değildir;
- lavda veya ateş perdesinde erir, birkaç saniye sonra buharlaşır;
- ateş topu erimeyi hızlandırır.

## Dinamik sıvılar

`musluk` ve `taskin` ızgaraya yazmaz; `World.ekSiviler` içinde ayrı bölge tutar. Böylece
bölüm yeniden başlatıldığında tek `sifirla()` ile geri alınır, sahne yeniden kurulmaz.
Fizik (`siviNokta`, `batmaHesapla`) bu bölgeleri de okur; yanlış sıvıya giren karakter
klasik kurala göre ölür.

## Örnek veri

```json
{
  "mekanik": {
    "dikenler": [{ "x": 12, "y": 20, "grup": 2 }],
    "musluklar": [{ "x": 20, "y": 15, "genislik": 3, "tur": "S", "grup": 1 }],
    "taskinlar": [{ "tur": "L", "ust": 5, "alt": 21, "sure": 18, "dongu": true }],
    "isiklar": [{
      "x": 3, "y": 12, "yon": "sag", "hedef": "grup:2",
      "alici": { "x": 9, "y": 8 },
      "aynalar": [{ "x": 9, "y": 12, "egik": "/" }]
    }]
  }
}
```

## Sınama

```bash
npx tsx src/atessu2/mekanik.sinama.ts
```

Sınama; ölüm, fırlatma, taşıma, kaldırma, dolum, taşkın, ışık hedefi, buz erimesi ve
belirlenimcilik davranışlarını gerçek `World` üzerinde çalıştırır.
