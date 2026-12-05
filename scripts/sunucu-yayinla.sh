#!/usr/bin/env bash
# Yerel çalışma kopyasını sunucuya gönderir, derler ve yeniden başlatır.
# Kullanım: npm run sunucu:yayinla   (SUNUCU ortam değişkeniyle hedef değiştirilebilir)
# Gizli bölge (gizli/, data/, .env) gönderilmez: sunucunun kendi gizli/.env'i ve veritabanı korunur.
set -euo pipefail
SUNUCU="${SUNUCU:-root@5.222.66.40}"
HEDEF=/srv/arzuturk
cd "$(dirname "$0")/.."

echo "› Derleniyor"
npm run build --silent

echo "› Gönderiliyor → $SUNUCU"
rsync -az --delete \
  --exclude node_modules --exclude .git --exclude gizli --exclude data \
  --exclude '.env' --exclude '.env.*' --exclude '*.key' --exclude '*.pem' \
  --exclude supabase/.temp --exclude tsconfig.tsbuildinfo \
  ./ "$SUNUCU:$HEDEF/"

echo "› Bağımlılıklar ve yeniden başlatma"
ssh "$SUNUCU" "set -e; chown -R oyun:oyun $HEDEF; cd $HEDEF; \
  sudo -u oyun npm ci --ignore-scripts --no-audit --no-fund --silent; \
  systemctl restart arzuturk; for i in $(seq 20); do curl -fsS http://127.0.0.1:5180/api/saglik && break; sleep 1; done"
echo
echo "✓ Yayında: https://drducktor.com/"
