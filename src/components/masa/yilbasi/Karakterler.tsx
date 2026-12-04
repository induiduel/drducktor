/**
 * Fındık (turuncu tekir kedi, kırmızı atkı) ve Leblebi (gri fare, yeşil bere): özgün, 1940'lar çizgi film havasında
 * yumuşak hatlı ikili. Tuval: Page 3 · Yılbaşı › YKarakter. Renkler --a-kedi, --a-fare, --a-sezon, --a-cam jetonlarından.
 */
export function Findik({ boy = 64, baslik = 'Fındık' }: { boy?: number; baslik?: string }) {
  return (
    <svg className="yb-karakter" width={boy} height={boy} viewBox="0 0 64 64" role="img" aria-label={baslik}>
      <path d="M14 22 L18 6 L28 16 Z M50 22 L46 6 L36 16 Z" fill="var(--a-kedi)" stroke="var(--a-yazi)" strokeWidth="2" strokeLinejoin="round" />
      <ellipse cx="32" cy="28" rx="20" ry="17" fill="var(--a-kedi)" stroke="var(--a-yazi)" strokeWidth="2" />
      <path d="M24 14 q2 4 0 7 M32 12 v7 M40 14 q-2 4 0 7" stroke="var(--a-yazi)" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity=".55" />
      <ellipse cx="32" cy="33" rx="9" ry="6.5" fill="var(--a-kar)" />
      <ellipse cx="25" cy="26" rx="3" ry="4" fill="var(--a-yazi)" /><ellipse cx="39" cy="26" rx="3" ry="4" fill="var(--a-yazi)" />
      <circle cx="26" cy="24.6" r="1" fill="var(--a-kar)" /><circle cx="40" cy="24.6" r="1" fill="var(--a-kar)" />
      <path d="M30 31 h4 l-2 2.4 z" fill="var(--a-sezon)" />
      <path d="M32 33.4 q-3 3 -6 1 M32 33.4 q3 3 6 1" stroke="var(--a-yazi)" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <path d="M12 30 h-8 M12 34 l-7 2 M52 30 h8 M52 34 l7 2" stroke="var(--a-yazi)" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M14 44 q18 8 36 0 l-2 6 q-16 6 -32 0 z" fill="var(--a-sezon)" stroke="var(--a-yazi)" strokeWidth="2" strokeLinejoin="round" />
      <path d="M40 48 l4 12 l5 -2 l-3 -11" fill="var(--a-sezon)" stroke="var(--a-yazi)" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export function Leblebi({ boy = 64, baslik = 'Leblebi' }: { boy?: number; baslik?: string }) {
  return (
    <svg className="yb-karakter" width={boy} height={boy} viewBox="0 0 64 64" role="img" aria-label={baslik}>
      <circle cx="14" cy="26" r="10" fill="var(--a-fare)" stroke="var(--a-yazi)" strokeWidth="2" /><circle cx="14" cy="26" r="5.5" fill="var(--a-sezon-yumusak)" />
      <circle cx="50" cy="26" r="10" fill="var(--a-fare)" stroke="var(--a-yazi)" strokeWidth="2" /><circle cx="50" cy="26" r="5.5" fill="var(--a-sezon-yumusak)" />
      <path d="M18 34 q14 -16 28 0 q0 16 -14 22 q-14 -6 -14 -22 z" fill="var(--a-fare)" stroke="var(--a-yazi)" strokeWidth="2" strokeLinejoin="round" />
      <path d="M20 22 q12 -18 24 0 z" fill="var(--a-cam)" stroke="var(--a-yazi)" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="32" cy="7" r="3.5" fill="var(--a-kar)" stroke="var(--a-yazi)" strokeWidth="1.6" />
      <path d="M19 22 h26" stroke="var(--a-kar)" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="27" cy="34" rx="2.6" ry="3.4" fill="var(--a-yazi)" /><ellipse cx="37" cy="34" rx="2.6" ry="3.4" fill="var(--a-yazi)" />
      <circle cx="27.8" cy="32.8" r=".9" fill="var(--a-kar)" /><circle cx="37.8" cy="32.8" r=".9" fill="var(--a-kar)" />
      <circle cx="32" cy="45" r="2.6" fill="var(--a-sezon)" stroke="var(--a-yazi)" strokeWidth="1.2" />
      <path d="M29 44 h-10 M29 46.5 l-9 3 M35 44 h10 M35 46.5 l9 3" stroke="var(--a-yazi)" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M29 50 q3 2 6 0" stroke="var(--a-yazi)" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/** Oyuncu sırasına göre karakter: çift sıralar Fındık, tek sıralar Leblebi */
export function Karakter({ no, boy = 32 }: { no: number; boy?: number }) {
  return no % 2 === 0 ? <Findik boy={boy} /> : <Leblebi boy={boy} />;
}
