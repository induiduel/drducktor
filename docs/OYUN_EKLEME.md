# Yeni oyun ekleme adımları

1. **Sözleşme** — `src/services/masa/tipler.ts`: `OyunTur`'a ad, `OYUN_ADI`, `OYUNCU_SINIR`, hamle + görünüm tipleri, gerekiyorsa `OdaAyar` alanları.
2. **Motor** — `src/services/masa/motor/<oyun>.ts`: saf fonksiyonlar (`yeniEl`, `hamle`, `gorunum(oyuncu)`, `botHamle`). Rastgelelik yalnız verilen `rng` ile. Gizli bilgi `gorunum`'da süzülür (sunucu otoritesi).
3. **Sınama** — `motor/<oyun>.sinama.ts` (`node:assert`); `npm test` bulur.
4. **Kayıt** — `motorlar.ts` (MOTORLAR), `sunucu.ts` (`TURLER`, `ayarDuzelt`).
5. **Arayüz** — `src/components/masa/<oyun>/<Oyun>Masa.tsx` + `src/styles/masa/<oyun>.css`; `MasaView.tsx`'te `guvenliLazy` ile yönlendir.
6. **Katalog** — `oyunKatalog.ts` (`KATEGORILER`, `OYUN_CUMLE`), `kabukOrtak.tsx` (`OyunResmi`), `MasaMerkez.tsx` (`BOT_SECENEK`).
7. **Kurallar** — `kurallar/<Oyun>Kurallar.tsx` + `MasaKurallar.tsx` sekmesi.
8. Kapı: `npm run lint && npm test && npm run build`.
