/** Oyun kartı görseli: oynanabilir oyunlarda masa modülünün SVG çizimi, yakında olanlarda harf rozeti. Dosya indirmez. */
import { OyunResmi } from '../components/masa/kabukOrtak';
import type { OyunKarti } from './katalog';

export default function OyunGorsel({ oyun }: { oyun: OyunKarti }) {
  if (oyun.simge) return <svg className="mk-oyun-resim" viewBox="0 0 132 84" aria-hidden="true"><circle cx="66" cy="42" r="32" fill="rgba(255,255,255,.22)" /><text x="66" y="56" textAnchor="middle" fontSize="40">{oyun.simge}</text></svg>;
  if (oyun.tur) return <OyunResmi tur={oyun.tur} />;
  return (
    <svg className="mk-oyun-resim" viewBox="0 0 132 84" aria-hidden="true">
      <circle cx="66" cy="42" r="28" fill="rgba(255,255,255,.12)" />
      <text x="66" y="54" textAnchor="middle" fontSize="34" fontWeight="800" fill="rgba(255,255,255,.85)" fontFamily="Georgia, serif">{oyun.ad.slice(0, 1)}</text>
    </svg>
  );
}
