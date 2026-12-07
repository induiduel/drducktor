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
ssh "$SUNUCU" sudo -n /usr/local/sbin/arzuturk-yayinla
echo "✓ https://drducktor.com/"
