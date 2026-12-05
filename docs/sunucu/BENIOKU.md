# Sunucu (Hetzner CX23, Helsinki)

- Uygulama: `/srv/arzuturk`, systemd servisi `arzuturk` (kullanıcı `oyun`, port 5180, `NODE_ENV=production`).
- Gizli değerler: sunucudaki `/srv/arzuturk/gizli/.env` (depoya girmez). Anahtarlar: `KIMLIK_GIZLI`, `RESEND_API_KEY`,
  `EPOSTA_GONDEREN`, `YONETICI_EPOSTALARI`.
- Caddy (`Caddyfile` bu klasörde): HTTPS + HTTP/3; `/api/*` (WebSocket dahil) Node'a, geri kalan `dist/` doğrudan diskten,
  önceden sıkıştırılmış `.br/.gz` kopyalarıyla. Değişince: `scp docs/sunucu/Caddyfile root@SUNUCU:/etc/caddy/ && ssh root@SUNUCU systemctl reload caddy`.
- Otomatik yayın: `main`'e her gönderimde `.github/workflows/sunucu.yml` (lint → test → derle → yükle → yayınla → canlı denetim). Gizliler GitHub Secrets'ta: `YAYIN_SSH_ANAHTARI`, `YAYIN_SUNUCU`, `YAYIN_BILINEN_SUNUCU`.
- Elle yayın: `npm run sunucu:yayinla` (aynı yol).
- Sunucuda `yayin` kullanıcısı (`restrict` anahtarlar) yalnız `/srv/yayin-gelen`'e yükler ve sudo ile yalnız `/usr/local/sbin/arzuturk-yayinla`'yı çalıştırır: kopyala (gizli/, data/ korunur) → sıkıştır → kilit dosyası değiştiyse `npm ci` → yeniden başlat → sağlık denetimi.
- Yedek: her gece 04:17 `data/oyun.db` → `/root/yedek/oyun-<gün>.db` (7 gün döner).
- Güvenlik duvarı: 22/tcp, 80/tcp, 443/tcp, 443/udp. Şifreyle SSH kapalı.

## Yedekler
- Sunucuda her gece 04:17: `/root/yedek/oyun-<haftanın günü>.db` (7 günlük döngü).
- **Sunucu dışı, 2 günde bir 04:40:** `/usr/local/sbin/arzuturk-uzak-yedek` → tutarlı kopya (`.backup`) + bütünlük denetimi + zstd → Oracle sunucusu (MeDSor), `~/yedekler/drducktor/`. Son 15 yedek (~1 ay) tutulur. Hetzner'deki anahtar (`/root/.ssh/oracle_yedek`) Oracle'da `restrict,command=` ile yalnız `~/bin/drducktor-yedek-al` komutunu çalıştırabilir. Günlük: `journalctl -t arzuturk-yedek`.
- Bu bilgisayara elle: `bash scripts/yerel-yedek.sh` → `~/yedekler/drducktor/`.
- Geri yükleme: `zstd -d oyun-….db.zst -o oyun.db`, servisi durdur, `/srv/arzuturk/data/oyun.db` yerine koy (sahibi `oyun`), servisi başlat.

## Sıkılaştırma (2026-12)
- Servis birimi: `docs/sunucu/arzuturk.service` (systemd kum havuzu, yalnız `data/` yazılabilir; `systemd-analyze security` 1.5). Node yalnız 127.0.0.1:5180'i dinler (`HOST`).
- SSH: `/etc/ssh/sshd_config.d/10-sikilastir.conf` (yönlendirmeler kapalı, MaxAuthTries 3). Parola kapalı, fail2ban açık.
- Ağ: `/etc/sysctl.d/90-arzuturk.conf` (BBR + fq, TCP Fast Open, boşta yavaş başlama kapalı, swappiness 10).
- TLS: Let's Encrypt (Caddy kendiliğinden yeniler), yalnız TLS 1.2/1.3, HSTS. `www` → `drducktor.com` 301.
