# Sunucu (Hetzner CX23, Helsinki)

- Uygulama: `/srv/arzuturk`, systemd servisi `arzuturk` (kullanıcı `oyun`, port 5180, `NODE_ENV=production`).
- Gizli değerler: sunucudaki `/srv/arzuturk/gizli/.env` (depoya girmez). Anahtarlar: `KIMLIK_GIZLI`, `RESEND_API_KEY`,
  `EPOSTA_GONDEREN`, `YONETICI_EPOSTALARI`.
- Caddy (`Caddyfile` bu klasörde): HTTPS + HTTP/3; `/api/*` (WebSocket dahil) Node'a, geri kalan `dist/` doğrudan diskten,
  önceden sıkıştırılmış `.br/.gz` kopyalarıyla. Değişince: `scp docs/sunucu/Caddyfile root@SUNUCU:/etc/caddy/ && ssh root@SUNUCU systemctl reload caddy`.
- Yayın: `npm run sunucu:yayinla` (derle → rsync → sıkıştır → gerekirse `npm ci` → yeniden başlat → sağlık denetimi).
- Yedek: her gece 04:17 `data/oyun.db` → `/root/yedek/oyun-<gün>.db` (7 gün döner).
- Güvenlik duvarı: 22/tcp, 80/tcp, 443/tcp, 443/udp. Şifreyle SSH kapalı.
