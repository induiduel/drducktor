#!/usr/bin/env bash
# Sunucudaki veritabanının tutarlı bir kopyasını (sqlite .backup) alır, sunucuda zstd ile sıkıştırır
# ve bu bilgisayara indirir. Son 12 yedek tutulur. Haftalık zamanlayıcı: docs/sunucu/BENIOKU.md
set -euo pipefail
SUNUCU="${SUNUCU:-root@5.222.66.40}"
HEDEF="${YEDEK_KLASORU:-$HOME/yedekler/drducktor}"
TUT="${YEDEK_TUT:-12}"
mkdir -p "$HEDEF"
ad="oyun-$(date +%Y-%m-%d_%H%M).db.zst"
gecici="$HEDEF/.$ad.parca"
ssh -o BatchMode=yes "$SUNUCU" 'set -e; t=$(mktemp /tmp/yedek-XXXX.db); trap "rm -f $t" EXIT
  sqlite3 /srv/arzuturk/data/oyun.db ".backup $t"; sqlite3 "$t" "pragma integrity_check" | grep -qx ok; zstd -q -19 -c "$t"' > "$gecici"
zstd -q -t "$gecici"
mv "$gecici" "$HEDEF/$ad"
ls -1t "$HEDEF"/oyun-*.db.zst | tail -n +$((TUT + 1)) | xargs -r rm -f
echo "✓ $HEDEF/$ad ($(du -h "$HEDEF/$ad" | cut -f1))"
