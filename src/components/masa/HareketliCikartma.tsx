/**
 * Hareketli çıkartmalar ("GIF"): ağdan bir şey indirmeden, satır içi SVG + CSS ile canlanır.
 * Birkaç kez oynar sonra durur; prefers-reduced-motion'da durağan kare gösterilir (bkz. hareketli.css).
 */
import React from 'react';
import { HAREKETLI_CIKARTMA } from '../../services/masa/tipler';
import '../../styles/masa/hareketli.css';

export type HareketliKimlik = (typeof HAREKETLI_CIKARTMA)[number];

export const HAREKETLI_AD: Record<HareketliKimlik, string> = {
  'h:ordek': 'Dans eden ördek', 'h:kahkaha': 'Kahkaha', 'h:aglama': 'Ağlama', 'h:gg': 'GG', 'h:bravo': 'Bravo',
  'h:ates': 'Alev alev', 'h:dusunce': 'Düşünüyorum', 'h:masa': 'Masayı devir', 'h:kalp': 'Kalp', 'h:hadi': 'Hadi!',
  'h:kart': 'Kart karıştır', 'h:zar': 'Zar at', 'h:tac': 'Kral benim', 'h:roket': 'Roket',
};

export const hareketliMi = (s?: string): s is HareketliKimlik => !!s && (HAREKETLI_CIKARTMA as readonly string[]).includes(s);

const yuz = (ic: React.ReactNode, renk = '#ffcc33') => (
  <>
    <circle cx="32" cy="32" r="24" fill={renk} stroke="#c98a00" strokeWidth="2" />
    {ic}
  </>
);

const CIZIM: Record<HareketliKimlik, React.ReactNode> = {
  'h:ordek': (
    <g className="hc-sallan">
      <ellipse cx="30" cy="42" rx="18" ry="12" fill="#ffd43b" />
      <circle cx="40" cy="24" r="10" fill="#ffd43b" />
      <circle cx="43" cy="22" r="2" fill="#222" />
      <path d="M49 25 l9 2 -9 3z" fill="#f08c00" />
      <path className="hc-kanat" d="M22 38 q8 -8 14 2 q-6 6 -14 -2z" fill="#fab005" />
      <path d="M24 54 v6 h-4 M36 54 v6 h4" stroke="#f08c00" strokeWidth="3" fill="none" />
    </g>
  ),
  'h:kahkaha': (
    <g className="hc-titre">
      {yuz(<>
        <path d="M20 25 l6 3 -6 3 M44 25 l-6 3 6 3" stroke="#5c3b00" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d="M18 36 q14 16 28 0z" fill="#7a1f1f" />
        <circle className="hc-damla" cx="12" cy="30" r="3" fill="#4dabf7" />
        <circle className="hc-damla hc-gec" cx="52" cy="30" r="3" fill="#4dabf7" />
      </>)}
    </g>
  ),
  'h:aglama': (
    <g>
      {yuz(<>
        <path d="M20 28 q5 -4 10 0 M34 28 q5 -4 10 0" stroke="#5c3b00" strokeWidth="2.5" fill="none" />
        <path d="M22 46 q10 -8 20 0" stroke="#5c3b00" strokeWidth="3" fill="none" />
        <rect className="hc-akis" x="21" y="30" width="5" height="22" rx="2.5" fill="#4dabf7" />
        <rect className="hc-akis hc-gec" x="38" y="30" width="5" height="22" rx="2.5" fill="#4dabf7" />
      </>)}
    </g>
  ),
  'h:gg': (
    <g className="hc-nabiz">
      <rect x="6" y="14" width="52" height="36" rx="10" fill="#2f9e44" />
      <text x="32" y="41" textAnchor="middle" fontSize="24" fontWeight="900" fill="#fff" fontFamily="system-ui,sans-serif">GG</text>
      <circle className="hc-parilti" cx="54" cy="14" r="4" fill="#ffe066" />
    </g>
  ),
  'h:bravo': (
    <g>
      <g className="hc-alkis-sol"><path d="M14 50 l8 -26 a4 4 0 0 1 7 2 l-3 22z" fill="#ffc078" /></g>
      <g className="hc-alkis-sag"><path d="M50 50 l-8 -26 a4 4 0 0 0 -7 2 l3 22z" fill="#ffa94d" /></g>
      <path className="hc-parilti" d="M32 6 v8 M22 10 l4 6 M42 10 l-4 6" stroke="#fab005" strokeWidth="3" strokeLinecap="round" />
      <text x="32" y="62" textAnchor="middle" fontSize="10" fontWeight="800" fill="#fff" fontFamily="system-ui,sans-serif">BRAVO</text>
    </g>
  ),
  'h:ates': (
    <g className="hc-alev">
      <path d="M32 4 c4 12 18 18 16 34 a16 16 0 0 1 -32 0 c0 -10 8 -14 8 -22 c4 4 6 8 6 12 c4 -6 4 -16 2 -24z" fill="#fa5252" />
      <path d="M32 26 c3 7 10 10 9 18 a9 9 0 0 1 -18 0 c0 -6 6 -9 9 -18z" fill="#ffd43b" />
    </g>
  ),
  'h:dusunce': (
    <g>
      {yuz(<>
        <circle cx="24" cy="28" r="2.5" fill="#5c3b00" /><circle cx="40" cy="26" r="2.5" fill="#5c3b00" />
        <path d="M24 44 h14" stroke="#5c3b00" strokeWidth="3" strokeLinecap="round" />
      </>)}
      <g className="hc-kabarcik"><circle cx="52" cy="10" r="3" fill="#fff" /><circle cx="58" cy="4" r="2" fill="#fff" /><circle cx="47" cy="16" r="1.6" fill="#fff" /></g>
    </g>
  ),
  'h:masa': (
    <g>
      {yuz(<path d="M18 22 l10 4 M46 22 l-10 4 M22 44 h20" stroke="#5c3b00" strokeWidth="3" strokeLinecap="round" />, '#ff8787')}
      <g className="hc-devir"><rect x="4" y="50" width="56" height="6" rx="2" fill="#8d5524" /><rect x="10" y="56" width="4" height="7" fill="#8d5524" /><rect x="50" y="56" width="4" height="7" fill="#8d5524" /></g>
    </g>
  ),
  'h:kalp': (
    <path className="hc-nabiz" d="M32 56 L10 34 a12 12 0 0 1 22 -16 a12 12 0 0 1 22 16z" fill="#e03131" />
  ),
  'h:hadi': (
    <g>
      <circle cx="32" cy="30" r="22" fill="#fff" stroke="#e8590c" strokeWidth="4" />
      <path d="M32 30 v-14" stroke="#222" strokeWidth="3" strokeLinecap="round" />
      <path className="hc-ibre" d="M32 30 h12" stroke="#e03131" strokeWidth="3" strokeLinecap="round" />
      <text x="32" y="63" textAnchor="middle" fontSize="11" fontWeight="900" fill="#ff922b" fontFamily="system-ui,sans-serif">HADİ!</text>
    </g>
  ),
  'h:kart': (
    <g>
      <g className="hc-kart-sol"><rect x="12" y="14" width="24" height="34" rx="4" fill="#fff" stroke="#1971c2" strokeWidth="2" /><text x="24" y="36" textAnchor="middle" fontSize="14" fill="#e03131">♥</text></g>
      <g className="hc-kart-sag"><rect x="28" y="14" width="24" height="34" rx="4" fill="#fff" stroke="#1971c2" strokeWidth="2" /><text x="40" y="36" textAnchor="middle" fontSize="14" fill="#222">♠</text></g>
    </g>
  ),
  'h:zar': (
    <g className="hc-yuvarlan">
      <rect x="14" y="14" width="36" height="36" rx="7" fill="#fff" stroke="#495057" strokeWidth="2" />
      {[[23, 23], [41, 23], [32, 32], [23, 41], [41, 41]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="3.5" fill="#222" />)}
    </g>
  ),
  'h:tac': (
    <g className="hc-sallan">
      <path d="M8 46 l4 -28 12 12 8 -18 8 18 12 -12 4 28z" fill="#fcc419" stroke="#e67700" strokeWidth="2" />
      <rect x="8" y="46" width="48" height="8" rx="2" fill="#f59f00" />
      <circle className="hc-parilti" cx="32" cy="36" r="4" fill="#e03131" />
    </g>
  ),
  'h:roket': (
    <g className="hc-firla">
      <path d="M32 4 c10 8 12 22 8 38 h-16 c-4 -16 -2 -30 8 -38z" fill="#dee2e6" stroke="#495057" strokeWidth="2" />
      <circle cx="32" cy="22" r="5" fill="#4dabf7" />
      <path d="M24 34 l-8 12 h8z M40 34 l8 12 h-8z" fill="#e03131" />
      <path className="hc-alev" d="M26 42 q6 20 12 0z" fill="#ff922b" />
    </g>
  ),
};

/** Tek hareketli çıkartma; `boy` piksel */
export function HareketliCikartma({ s, boy = 56 }: { s: HareketliKimlik; boy?: number }) {
  return (
    <svg className="hc" viewBox="0 0 64 64" width={boy} height={boy} role="img" aria-label={HAREKETLI_AD[s]}>
      {CIZIM[s]}
    </svg>
  );
}
