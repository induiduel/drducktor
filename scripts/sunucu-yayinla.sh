#!/usr/bin/env bash
# Elle yayın: yerel çalışma kopyasını derler ve sunucuya yayınlar (otomatik yayınla aynı yol:
# .github/workflows/sunucu.yml). Kullanım: npm run sunucu:yayinla   (SUNUCU ile hedef değiştirilebilir)
# Sunucuda `yayin` kullanıcısı yalnız /srv/yayin-gelen'e yükler; root olarak yalnız arzuturk-yayinla çalışır.
# Gizli bölge (gizli/, data/, .env) gönderilmez: sunucunun kendi gizli/.env'i ve veritabanı korunur.
set -euo pipefail
SUNUCU="${SUNUCU:-yayin@5.222.66.40}"
cd "$(dirname "$0")/.."

echo "› Derleniyor"
npm run build --silent

echo "› Gönderiliyor → $SUNUCU"
rsync -az --delete --no-links \
  --exclude node_modules --exclude .git --exclude .github --exclude gizli --exclude data \
  --exclude '.env' --exclude '.env.*' --exclude '*.key' --exclude '*.pem' \
  --exclude supabase/.temp --exclude tsconfig.tsbuildinfo --exclude .claude --exclude ates-ve-su \
  ./ "$SUNUCU:/srv/yayin-gelen/"

echo "› Sunucuda yayın"
ssh "$SUNUCU" sudo -n /usr/local/sbin/arzuturk-yayinla || echo "! Uzak yayın adımı hata verdi; sağlık denetimiyle sürecek"
# Uzaktaki sıkıştırma adımı seyrek olarak yarışa düşüp yeniden başlatmayı atlayabilir:
# canlı sürüm beklenen commit'e ulaşana dek (en çok 3 kez) yeniden dene.
BEKLENEN="$(git rev-parse --short HEAD)"
for i in 1 2 3; do
  GELEN="$(curl -fsS https://drducktor.com/api/saglik 2>/dev/null | sed -n 's/.*"commit":"\([^"]*\)".*/\1/p' || true)"
  if [ "$GELEN" = "$BEKLENEN" ]; then echo "✓ https://drducktor.com/ ($GELEN)"; exit 0; fi
  echo "! canlı sürüm '$GELEN', beklenen '$BEKLENEN' — yayın yeniden deneniyor ($i/3)"
  ssh "$SUNUCU" sudo -n /usr/local/sbin/arzuturk-yayinla || true
  sleep 3
done
echo "UYARI: canlı sürüm beklenen commit'e ulaşmadı" >&2
exit 1
