#!/usr/bin/env bash
# Yerel çalışma kopyasını sunucuya gönderir, derler ve yeniden başlatır.
# Kullanım: npm run sunucu:yayinla   (SUNUCU ortam değişkeniyle hedef değiştirilebilir)
# Gizli bölge (gizli/, data/, .env) gönderilmez: sunucunun kendi gizli/.env'i ve veritabanı korunur.
# Caddy dist/ altını doğrudan sunar; .br/.gz kopyaları burada sunucuda üretilir (rsync bunlara dokunmaz).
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
  --exclude '/dist/**.br' --exclude '/dist/**.gz' --exclude .claude --exclude /.kilit.sha1 \
  ./ "$SUNUCU:$HEDEF/"

echo "› Sıkıştırma, bağımlılıklar ve yeniden başlatma"
ssh "$SUNUCU" HEDEF="$HEDEF" bash -s <<'UZAK'
set -euo pipefail
cd "$HEDEF"
# Önceden sıkıştırma: yalnız değişen metin dosyaları; karşılığı kalmayan eski .br/.gz silinir
find dist -type f \( -name '*.br' -o -name '*.gz' \) | while read -r z; do [ -f "${z%.*}" ] || rm -f "$z"; done
find dist -type f -size +1k \( -name '*.js' -o -name '*.css' -o -name '*.html' -o -name '*.json' -o -name '*.txt' -o -name '*.svg' -o -name '*.webmanifest' -o -name '*.mjs' \) \
  | while read -r f; do
      [ "$f.br" -nt "$f" ] || brotli -q 11 -f -k -o "$f.br" "$f"
      [ "$f.gz" -nt "$f" ] || gzip -9 -k -f -n "$f"
    done
chown -R oyun:oyun "$HEDEF"
# Bağımlılıklar yalnız package-lock değişince
if ! sha1sum -c --status .kilit.sha1 2>/dev/null; then
  sudo -u oyun npm ci --ignore-scripts --no-audit --no-fund --silent
  sha1sum package-lock.json > .kilit.sha1
fi
systemctl restart arzuturk
for i in $(seq 30); do curl -fsS http://127.0.0.1:5180/api/saglik && exit 0; sleep 1; done
echo "Sunucu açılmadı:"; journalctl -u arzuturk -n 30 --no-pager; exit 1
UZAK
echo
echo "✓ Yayında: https://drducktor.com/"
