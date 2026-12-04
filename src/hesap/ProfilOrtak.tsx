/** Profil sayfalarında ortak küçük parçalar: ton avatarı (t0–t5 → kategori tonu). */
import type { Avatar } from '../services/hesap/profilKurallari';

const TON: Record<Avatar, string> = { t0: 'okey', t1: 'kart', t2: 'parti', t3: 'zeka', t4: 'minik', t5: 'acik' };

export function TonAvatar({ ad, avatar, boy = 44, cevrimici }: { ad: string; avatar: Avatar; boy?: number; cevrimici?: boolean }) {
  return (
    <span className="a-avatar hx-avatar" data-kat={TON[avatar] || 'okey'} style={{ width: boy, height: boy, fontSize: boy * 0.42 }} aria-hidden="true">
      {(ad || '?').slice(0, 1).toLocaleUpperCase('tr-TR')}
      {cevrimici && <i className="hx-cevrimici" />}
    </span>
  );
}
