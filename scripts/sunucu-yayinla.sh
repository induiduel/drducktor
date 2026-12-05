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
  --exclude '/dist/**.br' --exclude '/dist/**.gz' --exclude .claude \
  ./ "$SUNUCU:$HEDEF/"

echo "› Sıkıştırma, bağımlılıklar ve yeniden başlatma"
ssh "$SUNUCU" HEDEF="$HEDEF" bash -s <<'UZAK'
set -euo pipefail
cd "$HEDEF"
chown -R oyun:oyun "$HEDEF"
# Önceden sıkıştırma (oyun kullanıcısı olarak — root, servis kullanıcısının ağacına yazmaz):
# yalnız değişen metin dosyaları; karşılığı kalmayan eski .br/.gz silinir; sembolik bağlar atlanır
sudo -u oyun bash -s <<'SIKISTIR'
set -euo pipefail
cd dist
find . -type f \( -name '*.br' -o -name '*.gz' \) | while read -r z; do [ -f "${z%.*}" ] || rm -f "$z"; done
find . -type f -size +1k \( -name '*.js' -o -name '*.css' -o -name '*.html' -o -name '*.json' -o -name '*.txt' -o -name '*.svg' -o -name '*.webmanifest' -o -name '*.mjs' \) \
  | while read -r f; do
      [ ! -L "$f.br" ] && [ "$f.br" -nt "$f" ] || { rm -f "$f.br"; brotli -q 11 -k -o "$f.br" "$f"; }
      [ ! -L "$f.gz" ] && [ "$f.gz" -nt "$f" ] || { rm -f "$f.gz"; gzip -9 -k -n "$f"; }
    done
SIKISTIR
# Bağımlılıklar yalnız package-lock değişince
if ! sha1sum -c --status /root/.arzuturk-kilit.sha1 2>/dev/null; then
  sudo -u oyun npm ci --ignore-scripts --no-audit --no-fund --silent
  sha1sum "$HEDEF/package-lock.json" > /root/.arzuturk-kilit.sha1
fi
systemctl restart arzuturk
for i in $(seq 30); do curl -fsS http://127.0.0.1:5180/api/saglik && exit 0; sleep 1; done
echo "Sunucu açılmadı:"; journalctl -u arzuturk -n 30 --no-pager; exit 1
UZAK
echo
echo "✓ Yayında: https://drducktor.com/"
