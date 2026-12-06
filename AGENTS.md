# Proje kuralları (insanlar ve yapay zekâ ajanları için)

## 1. Gizli bölge — EN ÖNCELİKLİ KURAL
Depo herkese açık yayınlanabilir (GitHub Pages). Bu yüzden gizli hiçbir değer depoya **girmez**.

**Gizli bölge (git'e asla girmez, `.gitignore`'da):**
| Yol | İçerik |
|---|---|
| `gizli/` | **Bütün gizli değerlerin tek yeri.** `gizli/.env` (sunucu ve araç anahtarları), servis hesabı dosyaları, yedekler |
| `.env`, `.env.*` (`.env.example` hariç) | eski düzen; yenisi `gizli/.env` |
| `data/` | yerel veritabanı (`oyun.db`), imza anahtarı (`gizli.anahtar`) |
| `*.key`, `*.pem`, `*.p12`, `supabase/.env`, `supabase/.temp/` | anahtar/sertifika, Supabase CLI yerel durumu |

**Gizli sayılanlar:** Supabase `service_role` / `sb_secret_…` anahtarları, veritabanı parolası ve bağlantı adresi,
`KIMLIK_GIZLI`, GitHub belirteçleri, her türlü API anahtarı, kullanıcı verisi.
**Gizli SAYILMAYANLAR (istemcide durması normaldir):** Supabase proje adresi ve **yayımlanabilir (anon / `sb_publishable_…`) anahtar** —
güvenlik bunlarla değil, veritabanındaki **RLS kurallarıyla** sağlanır. Bunlar `VITE_` önekli değişkenlerdir.

**Uygulama:**
- Yeni gizli değer → `gizli/.env`'e yaz; `.env.example`'a yalnız **boş** satırını ve açıklamasını ekle.
- Kodda gizli değer **yazılmaz**; `process.env.X` ile okunur (sunucu `gizli/.env`'i kendisi yükler).
- `.githooks/pre-commit` her commit'te `scripts/gizli-denetim.mjs` çalıştırır: gizli bölge yolu ya da anahtar kalıbı varsa commit durur.
  Kurulum: `npm install` (prepare betiği `git config core.hooksPath .githooks` yapar). Elle: `npm run gizli:denetle`.
- Denetimi atlamak (`--no-verify`) **yasaktır**. Yanlış alarm ise satıra `gizli-denetim: izinli` yorumu eklenir ve gerekçe commit mesajına yazılır.
- Yayın (GitHub Actions) gizli değerleri yalnız **GitHub Secrets**'tan okur; iş akışı dosyasına değer yazılmaz.
- Kişisel yollar (`/home/...`) ve e-posta gibi kişisel bilgiler koda yazılmaz; yerel araç yolları ortam değişkeniyle verilir (`EMA_PY`, `WHISPER_PY`).

## 2. Mimari
- Oyun kuralları `src/services/masa/motor/<oyun>.ts`: **saf** işlevler (durum düz JSON, girdi değiştirilmez, rastgelelik yalnız `rng`).
  Her motorun `*.sinama.ts` sınaması vardır; `npm test` hepsini çalıştırır.
- Sözleşme `src/services/masa/tipler.ts`; arayüz yalnız görünüme (`gorunum`) bakar. Gizli bilgi görünümde süzülür.
- Yeni oyun: `docs/OYUN_EKLEME.md`. Her oyun **2 kişiyle de** oynanabilir olmalı (küçük masa kipi).
- Soru bankası: `veri/sorular/*.json` → `npm run soru:birlestir`. Sesli anlatıcı: `ses/senaryolar.json` → `npm run ses:uret`, `npm run ses:denetle`.
- Ateş ve Su 2 bölümü eklemek: `docs/atessu2-bolum-yonergesi.md` (tarif satırı + `npx tsx scripts/atessu2-bolum-denetle.ts`); ızgara elle çizilmez.

## 3. Kapılar (commit öncesi)
`npm run lint` · `npm test` · `npm run build` · (sunucu açıkken) `scripts/*-uctan.mjs` uçtan uca betikleri.
