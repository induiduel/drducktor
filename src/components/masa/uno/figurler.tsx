/**
 * Sevimli Dostlar figürleri — bu siteye özgün karakterler (tanınmış hiçbir karakterden uyarlanmamıştır).
 * Elle çizilmiş satır içi SVG, dosya indirmez. Her figür merkez (0,0), yaklaşık ±32 birim.
 *   Tilki Fındık (kırmızı)      → Hediye Paketi: rakibe 2 kart verir
 *   Kirpi Diken (sarı)          → Diken Siperi: biriken cezayı siler
 *   Bukalemun Renk (yeşil)      → seçilen rengin bütün kartlarını attırır
 *   Fırtına Baykuşu (mor)       → Sağanak: bütün rakipler 1 kart çeker
 * Kart çizimi (Kart.tsx), kural sayfası ve lobi aynı bileşenleri kullanır.
 */
import { useId } from 'react';

export type FigurAd = 'tilki' | 'kirpi' | 'baykus' | 'bukalemun';
export const FIGUR_ADLAR: readonly FigurAd[] = ['tilki', 'kirpi', 'bukalemun', 'baykus'];
export const FIGUR_AD: Record<FigurAd, string> = { tilki: 'Tilki Fındık', kirpi: 'Kirpi Diken', baykus: 'Fırtına Baykuşu', bukalemun: 'Bukalemun Renk' };

const CIZGI = '#2a2226';

/** Tilki Fındık: turuncu, geniş yanaklı baş; koyu uçlu kulaklar, beyaz ağız çevresi, mutlu kapalı gözler, boynunda yeşil atkı */
export function Tilki() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* kulaklar */}
      <path d="M-24 -8 L-20 -33 L-5 -18 Z" fill="#f27a24" stroke={CIZGI} strokeWidth="2.200" />
      <path d="M24 -8 L20 -33 L5 -18 Z" fill="#f27a24" stroke={CIZGI} strokeWidth="2.200" />
      <path d="M-20.500 -30 L-18 -20 L-11 -21 Z M20.500 -30 L18 -20 L11 -21 Z" fill="#3a2418" />
      <path d="M-18 -14 L-17 -24 L-11 -18 Z M18 -14 L17 -24 L11 -18 Z" fill="#ffd9b8" />
      {/* atkı (başın arkasında, aşağıda) */}
      <path d="M-20 18 Q0 28 20 18 L22 25 Q0 35 -22 25 Z" fill="#2fa36b" stroke={CIZGI} strokeWidth="1.800" />
      <path d="M12 26 L16 37 L23 34 L18 24 Z" fill="#2fa36b" stroke={CIZGI} strokeWidth="1.600" />
      <path d="M-14 25 l3 -4 M-6 28 l3 -4 M2 28 l3 -4" stroke="#bff0d6" strokeWidth="1.400" />
      {/* baş: yanaklara doğru sivrilen geniş biçim */}
      <path d="M-26 0 Q-24 -20 0 -21 Q24 -20 26 0 L31 7 Q22 9 18 15 Q9 22 0 22 Q-9 22 -18 15 Q-22 9 -31 7 Z" fill="#f27a24" stroke={CIZGI} strokeWidth="2.200" />
      {/* beyaz ağız çevresi */}
      <path d="M-15 6 Q-8 2 0 7 Q8 2 15 6 Q11 19 0 21 Q-11 19 -15 6 Z" fill="#fff6ec" />
      {/* gözler: mutlu kavis */}
      <path d="M-15 -3 Q-11 -8 -7 -3 M7 -3 Q11 -8 15 -3" fill="none" stroke={CIZGI} strokeWidth="2.400" />
      <ellipse cx="-17" cy="4" rx="3.200" ry="2" fill="#ff9e8a" opacity=".8" />
      <ellipse cx="17" cy="4" rx="3.200" ry="2" fill="#ff9e8a" opacity=".8" />
      {/* burun ve ağız */}
      <path d="M-3.500 7 Q0 5 3.500 7 Q2 10.500 0 10.500 Q-2 10.500 -3.500 7 Z" fill={CIZGI} />
      <path d="M0 10.500 V13 M-4.500 14 Q-2 16 0 13 Q2 16 4.500 14" fill="none" stroke={CIZGI} strokeWidth="1.500" />
      {/* alında fındık */}
      <g transform="translate(0 -12)">
        <ellipse rx="4" ry="4.600" fill="#a8652e" stroke={CIZGI} strokeWidth="1" />
        <path d="M-4 -1.500 Q0 -5 4 -1.500 Q0 -3 -4 -1.500 Z" fill="#6b3f1c" />
      </g>
    </g>
  );
}

/** Kirpi Diken: sarı-kahve diken tacı, açık yüz, düğme gözler, pembe burun, yanak allığı */
export function Kirpi() {
  const dikenler = Array.from({ length: 11 }, (_, i) => {
    const a = Math.PI * (1.08 + (i / 10) * 0.84); // üst yay boyunca
    const r1 = 22, r2 = 33 + (i % 2 ? -3 : 1);
    const x1 = Math.cos(a - 0.13) * r1, y1 = Math.sin(a - 0.13) * r1 + 2;
    const x2 = Math.cos(a) * r2, y2 = Math.sin(a) * r2 + 2;
    const x3 = Math.cos(a + 0.13) * r1, y3 = Math.sin(a + 0.13) * r1 + 2;
    return `M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} L${x3.toFixed(1)} ${y3.toFixed(1)} Z`;
  });
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <g fill="#c98a1b" stroke="#6b4508" strokeWidth="1.600">{dikenler.map((d, i) => <path key={i} d={d} />)}</g>
      <ellipse cx="0" cy="4" rx="25" ry="21" fill="#e0a632" stroke="#6b4508" strokeWidth="2.200" />
      {/* yüz */}
      <path d="M-19 8 Q-18 -6 0 -7 Q18 -6 19 8 Q16 22 0 24 Q-16 22 -19 8 Z" fill="#fff1d2" stroke="#6b4508" strokeWidth="1.600" />
      <circle cx="-8" cy="5" r="3.400" fill={CIZGI} />
      <circle cx="8" cy="5" r="3.400" fill={CIZGI} />
      <circle cx="-7" cy="3.800" r="1.100" fill="#fff" />
      <circle cx="9" cy="3.800" r="1.100" fill="#fff" />
      <ellipse cx="-14" cy="12" rx="3.400" ry="2.200" fill="#ff9e8a" opacity=".85" />
      <ellipse cx="14" cy="12" rx="3.400" ry="2.200" fill="#ff9e8a" opacity=".85" />
      <ellipse cx="0" cy="12" rx="3.200" ry="2.500" fill="#f06292" stroke={CIZGI} strokeWidth="1" />
      <path d="M-3 17 Q0 19.500 3 17" fill="none" stroke={CIZGI} strokeWidth="1.500" />
      {/* tepede yaprak */}
      <path d="M2 -27 Q10 -34 15 -28 Q9 -24 2 -27 Z" fill="#5fb83a" stroke="#2f6b1a" strokeWidth="1.200" />
    </g>
  );
}

/** Bukalemun Renk: yeşil yan profil baş, kule göz (sarmal bebek), kıvrık kuyruk, sırtta renk değiştiren bantlar */
export function Bukalemun() {
  const kirp = `bk-${useId().replace(/:/g, '')}`;
  const bant = ['#f0483e', '#ff9a2e', '#ffd53d', '#3d9bf0', '#9a5fe0'];
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* kıvrık kuyruk */}
      <path d="M20 14 Q32 14 32 4 Q32 -5 24 -5 Q18 -5 18 1 Q18 6 23 6 Q26 6 26 3" fill="none" stroke="#2c9a5a" strokeWidth="5.500" />
      <path d="M20 14 Q32 14 32 4 Q32 -5 24 -5 Q18 -5 18 1 Q18 6 23 6 Q26 6 26 3" fill="none" stroke="#155c33" strokeWidth="1.200" strokeDasharray="0" opacity=".35" />
      {/* gövde + baş */}
      <path d="M-30 6 Q-30 -12 -14 -20 L-4 -26 Q2 -20 6 -18 Q22 -16 24 0 Q25 16 6 20 Q-14 24 -26 16 Q-30 12 -30 6 Z" fill="#3fbf6f" stroke="#155c33" strokeWidth="2.200" />
      {/* sırtta renk bantları (gövdeye kırpılır) */}
      <clipPath id={kirp}><path d="M-30 6 Q-30 -12 -14 -20 L-4 -26 Q2 -20 6 -18 Q22 -16 24 0 Q25 16 6 20 Q-14 24 -26 16 Q-30 12 -30 6 Z" /></clipPath>
      <g clipPath={`url(#${kirp})`}>{bant.map((c, i) => (
        <path key={c} d={`M${-2 + i * 5} -18 Q${1 + i * 5} ${-6 + (i % 2) * 2} ${-1 + i * 5} 8`} fill="none" stroke={c} strokeWidth="3.200" opacity=".85" />
      ))}</g>
      {/* tepe ibiği */}
      <path d="M-14 -20 L-4 -26 L-6 -18 Z" fill="#2c9a5a" stroke="#155c33" strokeWidth="1.400" />
      {/* kule göz */}
      <circle cx="-14" cy="-4" r="9.500" fill="#7fd99a" stroke="#155c33" strokeWidth="2" />
      <circle cx="-14" cy="-4" r="5.200" fill="#fff" stroke="#155c33" strokeWidth="1.200" />
      <path d="M-14 -4 m0 -3 a3 3 0 1 1 -2.800 2 a1.800 1.800 0 1 1 1.800 1" fill="none" stroke={CIZGI} strokeWidth="1.400" />
      {/* gülümseme ağız çizgisi */}
      <path d="M-29 8 Q-18 14 -6 9" fill="none" stroke="#155c33" strokeWidth="1.800" />
      <ellipse cx="-20" cy="12" rx="3.200" ry="2" fill="#ff9e8a" opacity=".8" />
      {/* ayak */}
      <path d="M-6 19 q-3 7 2 8 M6 19 q3 7 -2 8" fill="none" stroke="#155c33" strokeWidth="2.200" />
    </g>
  );
}

/** Fırtına Baykuşu: mor yuvarlak gövde, kulak tüyleri, sarı halkalı iri gözler, turuncu gaga, kanat tüyleri; başında minik bulut */
export function Baykus() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* bulut ve damlalar */}
      <g transform="translate(16 -27)">
        <path d="M-10 3 Q-12 -4 -5 -4 Q-3 -10 4 -8 Q11 -9 10 -2 Q14 0 10 4 Z" fill="#e8e3ff" stroke="#4a3b7a" strokeWidth="1.300" />
        <path d="M-4 7 l-1.500 3 M2 7 l-1.500 3 M8 7 l-1.500 3" stroke="#5cc8f2" strokeWidth="1.600" />
      </g>
      {/* kulak tüyleri */}
      <path d="M-22 -10 L-25 -28 L-11 -18 Z M22 -10 L25 -28 L11 -18 Z" fill="#7b4fd6" stroke="#2f1c5c" strokeWidth="2" />
      {/* gövde */}
      <ellipse cx="0" cy="3" rx="25" ry="27" fill="#8d5be8" stroke="#2f1c5c" strokeWidth="2.200" />
      {/* göğüs tüyleri */}
      <path d="M-12 14 Q0 8 12 14 Q10 28 0 29 Q-10 28 -12 14 Z" fill="#c3a6ff" />
      <path d="M-6 17 q2 2 4 0 M2 17 q2 2 4 0 M-2 22 q2 2 4 0" fill="none" stroke="#7b4fd6" strokeWidth="1.200" />
      {/* kanatlar */}
      <path d="M-25 2 Q-31 14 -21 24 Q-20 12 -25 2 Z M25 2 Q31 14 21 24 Q20 12 25 2 Z" fill="#6a3fc4" stroke="#2f1c5c" strokeWidth="1.600" />
      {/* gözler */}
      <circle cx="-9.500" cy="-4" r="8.500" fill="#ffd53d" stroke="#2f1c5c" strokeWidth="1.800" />
      <circle cx="9.500" cy="-4" r="8.500" fill="#ffd53d" stroke="#2f1c5c" strokeWidth="1.800" />
      <circle cx="-9.500" cy="-4" r="5.400" fill="#fff" />
      <circle cx="9.500" cy="-4" r="5.400" fill="#fff" />
      <circle cx="-8.500" cy="-3.500" r="3.200" fill={CIZGI} />
      <circle cx="10.500" cy="-3.500" r="3.200" fill={CIZGI} />
      <circle cx="-7.500" cy="-5" r="1.100" fill="#fff" />
      <circle cx="11.500" cy="-5" r="1.100" fill="#fff" />
      {/* gaga */}
      <path d="M-3.500 4 L3.500 4 L0 10 Z" fill="#ff9a2e" stroke="#8a4a00" strokeWidth="1.200" />
      {/* ayaklar */}
      <path d="M-8 29 v3 m-2 0 h4 M8 29 v3 m-2 0 h4" stroke="#ff9a2e" strokeWidth="2" />
    </g>
  );
}

/** Ada göre figür <g>'si (merkez 0,0) */
export function FigurG({ ad }: { ad: FigurAd }) {
  if (ad === 'tilki') return <Tilki />;
  if (ad === 'kirpi') return <Kirpi />;
  if (ad === 'bukalemun') return <Bukalemun />;
  return <Baykus />;
}

/** Tek başına figür (kural sayfası, lobi): kare SVG */
export function Figur({ ad, boy = 56, className }: { ad: FigurAd; boy?: number; className?: string }) {
  return (
    <svg className={className} width={boy} height={boy} viewBox="-38 -40 76 76" role="img" aria-label={FIGUR_AD[ad]} focusable="false">
      <FigurG ad={ad} />
    </svg>
  );
}

/** Karakter kartının etki simgesi (merkez 0,0; ±9): hediye paketi, dikenli kalkan, renk sarmalı, yağmur bulutu */
export function EtkiSimge({ ad }: { ad: FigurAd }) {
  if (ad === 'tilki') {
    return (
      <g stroke="#7a1226" strokeWidth="1.200" strokeLinejoin="round">
        <rect x="-8" y="-3" width="16" height="11" rx="1.500" fill="#ff8f5a" />
        <rect x="-9.500" y="-6.500" width="19" height="5" rx="1.500" fill="#f27a24" />
        <rect x="-1.800" y="-6.500" width="3.600" height="14.500" fill="#2fa36b" stroke="none" />
        <path d="M0 -6.500 C-3 -11 -8 -10 -6 -7 Z M0 -6.500 C3 -11 8 -10 6 -7 Z" fill="#2fa36b" />
      </g>
    );
  }
  if (ad === 'kirpi') {
    return (
      <g strokeLinejoin="round">
        <path d="M-7 -6 L-9 -10 L-4 -7.500 L0 -11 L4 -7.500 L9 -10 L7 -6 Q8 5 0 10 Q-8 5 -7 -6 Z" fill="#ffc928" stroke="#6b4508" strokeWidth="1.500" />
        <path d="M-3.500 0 L-1 3 L4 -3" fill="none" stroke="#6b4508" strokeWidth="1.800" strokeLinecap="round" />
      </g>
    );
  }
  if (ad === 'baykus') {
    return (
      <g strokeLinejoin="round">
        <path d="M-8 1 Q-10 -5 -4 -5 Q-2 -10 3 -8 Q9 -9 8 -3 Q11 -1 8 2 Z" fill="#e8e3ff" stroke="#3a1d55" strokeWidth="1.300" />
        <path d="M-4 4.500 l-1.500 3.500 M1 4.500 l-1.500 3.500 M6 4.500 l-1.500 3.500" stroke="#3d9bf0" strokeWidth="1.700" strokeLinecap="round" />
      </g>
    );
  }
  return (
    <g fill="none" strokeLinecap="round">
      {['#f0483e', '#ffd53d', '#3fc56b', '#3d9bf0'].map((c, i) => (
        <path key={c} d={`M0 0 m${(-8 + i * 1.5).toFixed(1)} 0 a${(8 - i * 1.5).toFixed(1)} ${(8 - i * 1.5).toFixed(1)} 0 1 1 ${((8 - i * 1.5) * 2).toFixed(1)} 0`} stroke={c} strokeWidth="2.200" transform={`rotate(${i * 25})`} />
      ))}
      <circle r="2" fill="#155c33" />
    </g>
  );
}
