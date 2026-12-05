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
