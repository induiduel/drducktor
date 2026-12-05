/**
 * Taş Masası kabuğunun ortak parçaları: yaprak (kipli pencere), onay, bildirim, avatar, oyun çizimleri, konfeti, skor tablosu.
 * Renkler `.mk` kökünde tanımlıdır (styles/masa/kabuk.css); siteden renk devralınmaz.
 */
import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Bot, Crown, X } from 'lucide-react';
import { lockScroll, unlockScroll } from '../../utils/scrollLock';
import { VARSAYILAN_RENKLER, type Ceza, type OdaGorunum, type OyunTur, type Tas, type UnoKart, type UnoYuz } from '../../services/masa/tipler';
import { azHareket } from './ortak';
import { TasGorsel } from './okey/Tas';
import { KartGorsel } from './uno/Kart';

/* ---------------- metin yardımcıları ---------------- */

/** İşaretli puan: +12 · −7 · 0 (gerçek eksi işareti) */
export const puanYaz = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0');
/** Okey taşıyla oynanan oyunlar (taş rengi/teması seçilir); kart ve tahta oyunları değil */
export const tasMi = (tur: OyunTur) => !(['uno', 'pisti', 'tavla', 'batak', 'kelimezinciri', 'kurtgecesi', 'go', 'cizgi', 'xox', 'tabu', 'cizbil', 'bilgi', 'harita', 'yabanci', 'isimsehir', 'zincir', 'dortbagla', 'mangala', 'sayi', 'king', 'gozkarari', 'dama', 'satranc', 'sessizsira', 'frekans', 'hikaye', 'kilitli', 'emoji', 'yakin', 'blof', 'kelimeavi', 'minik', 'agac', 'hediye', 'atessu'] as string[]).includes(tur);
export const birim = (tur: OyunTur) => (tur === 'uno' || tur === 'pisti' || tur === 'batak' || tur === 'king' || tur === 'gozkarari' || tur === 'blof' ? 'kart' : tur === 'tavla' ? 'pul' : tur === 'cizgi' ? 'kare' : tur === 'xox' ? 'işaret' : tur === 'tabu' ? 'kart' : tur === 'cizbil' || tur === 'bilgi' || tur === 'harita' || tur === 'yabanci' || tur === 'isimsehir' || tur === 'zincir' || tur === 'kelimezinciri' || tur === 'kurtgecesi' || tur === 'sessizsira' || tur === 'frekans' || tur === 'hikaye' || tur === 'kilitli' || tur === 'emoji' || tur === 'yakin' || tur === 'kelimeavi' || tur === 'minik' ? 'puan' : 'taş');
/** Bot adındaki "(bot)" eki rozetle gösterilir, metinden düşülür */
export const sadeAd = (ad: string) => ad.replace(/\s*\(bot\)$/i, '');

export const TEMA_BILGI: Record<string, { ad: string; aciklama: string }> = {
  klasik: { ad: 'Klasik', aciklama: 'Yeşil keçe, ahşap ıstaka' },
  seker: { ad: 'Şeker Pembe', aciklama: 'Pembe, fiyonklu, şeker tonları' },
  dostlar: { ad: 'Sevimli Dostlar', aciklama: 'Tilki, Kirpi, Bukalemun ve Baykuş; pastel renkler' },
  tropik: { ad: 'Tropik Okyanus', aciklama: 'Okyanus mavisi, tropik yapraklar' },
  gece: { ad: 'Gece Parşömeni', aciklama: 'Parşömen, altın yaldız, gece mavisi' },
};

export const CEZA_BILGI: Record<string, { ad: string; sinif: string; ne: string }> = {
  islek: { ad: 'İşlek taşı işlemedi', sinif: 'is-islek', ne: 'Masadaki bir pere uyan (uca eklenen ya da seriyi bölen) taşı varken taş çekti ya da eli devretti.' },
  per: { ad: 'Açabileceği peri bekletti', sinif: 'is-per', ne: 'Elinde açılabilecek bir per varken taş çekti ya da eli devretti.' },
  islekAtti: { ad: 'İşlek taş attı', sinif: 'is-islek', ne: 'Masadaki bir pere işlenebilecek taşı yere attı.' },
  okeyAtti: { ad: 'Okey attı', sinif: 'is-okey', ne: 'Okey (joker) taşını yere attı.' },
  acmadi: { ad: 'Açamadı', sinif: 'is-per', ne: 'El bittiğinde perlerini açmamıştı.' },
  uno: { ad: 'UNO demedi', sinif: 'is-uno', ne: 'Tek kartı kalınca UNO demedi ve yakalandı: 2 kart çekti.' },
};
export const cezaBilgi = (c: Ceza) => CEZA_BILGI[c.tur] || { ad: c.aciklama || 'Ceza', sinif: 'is-diger', ne: c.aciklama || '' };

/* ---------------- hata sınırı ---------------- */

export class HataSiniri extends React.Component<{ yedek: React.ReactNode | ((sifirla: () => void, hata: string) => React.ReactNode); children: React.ReactNode }, { hata: boolean; ileti: string }> {
  state = { hata: false, ileti: '' };
  static getDerivedStateFromError(e: unknown) { return { hata: true, ileti: e instanceof Error ? `${e.name}: ${e.message}` : String(e) }; }
  componentDidCatch(e: unknown) { console.error('[masa] bileşen hatası', e); }
  render() {
    if (!this.state.hata) return this.props.children;
    const y = this.props.yedek;
    return typeof y === 'function' ? y(() => this.setState({ hata: false, ileti: '' }), this.state.ileti) : y;
  }
}

/* ---------------- örnek taş / kart (masa ajanlarının çizimleri; çökerse sade yedek) ---------------- */

export function TasOrnek({ s, r, renkler, tema = 'klasik', boy = 34, okey, kapali }: { s: number; r: 0 | 1 | 2 | 3; renkler?: readonly string[]; tema?: string; boy?: number; okey?: { s: number; r: 0 | 1 | 2 | 3 }; kapali?: boolean }) {
  const rk = (renkler || VARSAYILAN_RENKLER) as string[];
  const tas: Tas = { id: -1 - s * 4 - r, s, r };
  return (
    <HataSiniri yedek={<span className="mk-tas-yedek" style={{ color: rk[r], width: boy, height: boy * 1.36 }}>{s || '★'}</span>}>
      <TasGorsel tas={tas} renkler={rk} tema={tema} boy={boy} okey={okey} kapali={kapali} />
    </HataSiniri>
  );
}

/** `yuz`: bayraklı kart (Flip koyu yüz, Flex, yalancı…) çizmek için; verilirse renk/deger yok sayılır */
export function KartOrnek({ renk, deger, tema = 'klasik', boy = 46, kapali, yuz }: { renk?: UnoKart['renk']; deger?: UnoKart['deger']; tema?: string; boy?: number; kapali?: boolean; yuz?: UnoYuz }) {
  const kart: UnoKart | undefined = yuz ? { id: -1, ...yuz } : deger ? { id: -1, renk: renk ?? null, deger } : undefined;
  return (
    <HataSiniri yedek={<span className="mk-kart-yedek" style={{ width: boy, height: boy * 1.5 }}>{deger || ''}</span>}>
      <KartGorsel kart={kart} tema={tema} boy={boy} kapali={kapali} />
    </HataSiniri>
  );
}

/* ---------------- yaprak ---------------- */

/** Kipli pencere: telefonda alttan yaprak, geniş ekranda ortada; `tam` = tam sayfa. Gövdeye taşınır (site kabuğunun üstünde). */
export function Yaprak({ ac, kapat, baslik, children, tam, genis, alt, tema }: {
  ac: boolean; kapat: () => void; baslik: React.ReactNode; children: React.ReactNode; tam?: boolean; genis?: boolean; alt?: React.ReactNode; tema?: string;
}) {
  const kutu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ac) return;
    lockScroll();
    const tus = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); kapat(); } };
    window.addEventListener('keydown', tus);
    const t = setTimeout(() => kutu.current?.focus({ preventScroll: true }), 30);
    return () => { unlockScroll(); window.removeEventListener('keydown', tus); clearTimeout(t); };
  }, [ac]); // eslint-disable-line react-hooks/exhaustive-deps
  if (typeof document === 'undefined') return null;
  const az = azHareket();
  return createPortal(
    <AnimatePresence>
      {ac && (
        <motion.div className={`mk mk-yaprak-kok${tam ? ' is-tam' : ''}`} data-tema={tema} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
          <div className="mk-yaprak-perde" onClick={kapat} />
          <motion.div
            ref={kutu} className={`mk-yaprak${genis ? ' is-genis' : ''}`} role="dialog" aria-modal="true" tabIndex={-1}
            initial={az ? false : { y: 28, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={az ? undefined : { y: 20 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
          >
            <header className="mk-yaprak-bas">
              <h2>{baslik}</h2>
              <button type="button" className="mk-ikon-dugme" onClick={kapat} aria-label="Kapat"><X size={20} /></button>
            </header>
            <div className="mk-yaprak-govde">{children}</div>
            {alt && <footer className="mk-yaprak-alt">{alt}</footer>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export function Onay({ ac, kapat, baslik, metin, onayAd, tehlike, onay }: { ac: boolean; kapat: () => void; baslik: string; metin: React.ReactNode; onayAd: string; tehlike?: boolean; onay: () => void }) {
  return (
    <Yaprak ac={ac} kapat={kapat} baslik={baslik} alt={
      <>
        <button type="button" className="mk-dugme is-soluk" onClick={kapat}>Vazgeç</button>
        <button type="button" className={`mk-dugme ${tehlike ? 'is-tehlike' : 'is-ana'}`} onClick={() => { kapat(); onay(); }}>{onayAd}</button>
      </>
    }>
      <p className="mk-onay-metin">{metin}</p>
    </Yaprak>
  );
}

/* ---------------- bildirim ---------------- */

interface Bildirim { id: number; metin: string; tur: 'bilgi' | 'hata' | 'iyi' }
let bildirimler: Bildirim[] = [];
let bildirimNo = 0;
const bildirimAbone = new Set<() => void>();
const bildirimYay = () => bildirimAbone.forEach((f) => f());
/** Kısa süreli bildirim (aynı metin art arda yinelenmez) */
export function bildir(metin: string, tur: Bildirim['tur'] = 'bilgi', ms = 3000) {
  if (!metin || bildirimler.some((b) => b.metin === metin)) return;
  const id = ++bildirimNo;
  bildirimler = [...bildirimler.slice(-2), { id, metin, tur }];
  bildirimYay();
  setTimeout(() => { bildirimler = bildirimler.filter((b) => b.id !== id); bildirimYay(); }, ms);
}
export function Bildirimler() {
  const liste = useSyncExternalStore((f) => { bildirimAbone.add(f); return () => { bildirimAbone.delete(f); }; }, () => bildirimler, () => bildirimler);
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="mk mk-bildirimler" role="status" aria-live="polite">
      <AnimatePresence>
        {liste.map((b) => (
          <motion.div key={b.id} layout="position" className={`mk-bildirim is-${b.tur}`} initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
            {b.metin}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>,
    document.body,
  );
}

/* ---------------- avatar ---------------- */

const AVATAR_TON = ['#c2410c', '#0f766e', '#7c3aed', '#be185d', '#1d4ed8', '#4d7c0f', '#b45309', '#0e7490'];
export function Avatar({ ad, foto, bot, id, boy = 36, tac }: { ad: string; foto?: string; bot?: boolean; id?: string; boy?: number; tac?: boolean }) {
  const anahtar = id || ad;
  let h = 0;
  for (let i = 0; i < anahtar.length; i++) h = (h * 31 + anahtar.charCodeAt(i)) >>> 0;
  const harf = sadeAd(ad).trim().slice(0, 1).toLocaleUpperCase('tr-TR') || '?';
  return (
    <span className="mk-avatar" style={{ width: boy, height: boy, fontSize: boy * 0.44, background: bot ? '#3b4a4a' : AVATAR_TON[h % AVATAR_TON.length] }} aria-hidden="true">
      {foto && !bot ? <img src={foto} alt="" loading="lazy" /> : bot ? <Bot size={boy * 0.56} /> : harf}
      {tac && <i className="mk-avatar-tac"><Crown size={Math.max(11, boy * 0.34)} /></i>}
    </span>
  );
}

/* ---------------- oyun çizimleri (özgün, küçük SVG) ---------------- */

const tasCiz = (x: number, y: number, don: number, sayi: string, renk: string, k: number) => (
  <g key={k} transform={`translate(${x} ${y}) rotate(${don})`}>
    <rect x="-17" y="-24" width="34" height="48" rx="6" fill="#0003" transform="translate(1.5 3)" />
    <rect x="-17" y="-24" width="34" height="48" rx="6" fill="#f7f0de" stroke="#d9cba8" />
    <text x="0" y="1" textAnchor="middle" fontSize={sayi.length > 2 ? 15 : 20} fontWeight="800" fill={renk} fontFamily="inherit">{sayi}</text>
    <circle cx="0" cy="13" r="3.2" fill="none" stroke={renk} strokeWidth="1.6" />
  </g>
);
const kartCiz = (x: number, y: number, don: number, renk: string, sayi: string, k: number) => (
  <g key={k} transform={`translate(${x} ${y}) rotate(${don})`}>
    <rect x="-18" y="-27" width="36" height="54" rx="6" fill="#0003" transform="translate(1.5 3)" />
    <rect x="-18" y="-27" width="36" height="54" rx="6" fill="#fff" />
    <rect x="-15" y="-24" width="30" height="48" rx="4" fill={renk} />
    <ellipse cx="0" cy="0" rx="10" ry="16" fill="#fff" transform="rotate(24)" />
    <text x="0" y="7" textAnchor="middle" fontSize="19" fontWeight="900" fill={renk} fontFamily="inherit">{sayi}</text>
  </g>
);
export function OyunResmi({ tur }: { tur: OyunTur }) {
  return (
    <svg className="mk-oyun-resim" viewBox="0 0 132 84" aria-hidden="true">
      {tur === 'yedili' && [tasCiz(38, 44, -12, '5', '#1f6feb', 0), tasCiz(66, 40, 0, '6', '#1f6feb', 1), tasCiz(94, 44, 12, '7', '#1f6feb', 2)]}
      {tur === 'takim' && [
        tasCiz(30, 46, -8, '9', '#d62839', 0), tasCiz(54, 40, 4, '9', '#1d1d1f', 1),
        <path key="b" d="M62 14c8-8 20-8 28 0" fill="none" stroke="#f3c74f" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 6" />,
        tasCiz(80, 40, -4, '9', '#1f6feb', 2), tasCiz(104, 46, 8, '9', '#e8a400', 3),
      ]}
      {tur === 'yuzbir' && [
        tasCiz(34, 46, -10, '12', '#d62839', 0), tasCiz(98, 46, 10, '13', '#d62839', 2), tasCiz(66, 40, 0, '101', '#1d1d1f', 1),
        <path key="y" d="M66 4l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" fill="#f3c74f" />,
      ]}
      {tur === 'duz' && [tasCiz(38, 44, -12, '3', '#d62839', 0), tasCiz(66, 40, 0, '3', '#1f6feb', 1), tasCiz(94, 44, 12, '3', '#1d1d1f', 2)]}
      {tur === 'kastet' && [tasCiz(30, 46, -8, '5', '#1d1d1f', 0), tasCiz(54, 40, -2, '6', '#1d1d1f', 1), tasCiz(78, 40, 2, '7', '#1d1d1f', 2), tasCiz(102, 46, 8, '8', '#1d1d1f', 3)]}
      {tur === 'remi' && [tasCiz(38, 44, -12, '10', '#e8a400', 0), tasCiz(66, 40, 0, '11', '#e8a400', 1), tasCiz(94, 44, 12, '12', '#e8a400', 2)]}
      {/* zincir: sayısı tutan, rengi tutan, sayısı tutan (taşlar üst üste binmesin diye küçültülür) */}
      {tur === 'domino' && (
        <g transform="translate(66 42) scale(.8) translate(-66 -42)">
          {[tasCiz(9, 42, 0, '4', '#d62839', 0), tasCiz(47, 42, 0, '4', '#1f6feb', 1), tasCiz(85, 42, 0, '9', '#1f6feb', 2), tasCiz(123, 42, 0, '9', '#e8a400', 3)]}
        </g>
      )}
      {tur === 'pisti' && [kartCiz(48, 44, -10, '#1d1d1f', 'J', 0), kartCiz(84, 44, 10, '#d62839', 'J', 1)]}
      {tur === 'kelimezinciri' && (
        <g fontFamily="system-ui, sans-serif" fontWeight="900" fontSize="15" textAnchor="middle">
          {[['KİTA', 36, 30, '#fffaf0', '#0b6e7f'], ['P', 66, 30, '#ffd166', '#1d2b2a'], ['ORTAKAL', 70, 62, '#fffaf0', '#0b6e7f']].map(([t, x, y, z, r], i) => (
            <g key={i}><rect x={(x as number) - (t as string).length * 6} y={(y as number) - 15} width={(t as string).length * 12} height="22" rx="6" fill={z as string} /><text x={x as number} y={(y as number) + 1} fill={r as string}>{t}</text></g>
          ))}
          <path d="M76 36 Q86 44 76 48" fill="none" stroke="#ffd166" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {tur === 'emoji' && (
        <g fontSize="30" textAnchor="middle" fontFamily="'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif">
          <rect x="16" y="14" width="100" height="44" rx="12" fill="#fffaf0" /><text x="66" y="48">🦁👑</text>
          <rect x="44" y="62" width="44" height="14" rx="7" fill="#ffb703" /><text x="66" y="73" fontSize="10" fontWeight="900" fill="#1d2b2a" fontFamily="system-ui, sans-serif">_ S _ A N</text>
        </g>
      )}
      {tur === 'yakin' && (
        <g>
          <path d="M14 56H118" stroke="#fffaf0" strokeWidth="3" strokeLinecap="round" />
          {[20, 46, 72, 98, 116].map((x) => <path key={x} d={`M${x} 52v8`} stroke="#fffaf0" strokeWidth="2" />)}
          <path d="M66 22v34" stroke="#ffd166" strokeWidth="3" strokeDasharray="3 3" /><circle cx="66" cy="18" r="7" fill="#ffd166" />
          <circle cx="58" cy="44" r="6" fill="#06d6a0" /><circle cx="84" cy="44" r="6" fill="#ef476f" /><circle cx="34" cy="44" r="6" fill="#118ab2" />
        </g>
      )}
      {tur === 'blof' && [kartCiz(44, 46, -12, '#1d1d1f', '?', 0), kartCiz(66, 42, 0, '#1d1d1f', '?', 1), kartCiz(88, 46, 12, '#d62839', 'A', 2)]}
      {tur === 'minik' && (
        /* 3×3 matris sorusu: satır kuralı şekil, sütun kuralı renk; son hücre boş */
        <g>
          <rect x="40" y="4" width="52" height="76" rx="6" fill="#fff" opacity=".95" />
          {[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => {
            const x = 44 + c * 16, y = 10 + r * 23, renk = ['#3b5bdb', '#e8590c', '#2b8a3e'][c];
            if (r === 2 && c === 2) return <g key="s"><rect x={x} y={y} width="12" height="12" rx="2" fill="none" stroke="#adb5bd" strokeDasharray="2 2" /><text x={x + 6} y={y + 10} textAnchor="middle" fontSize="10" fontWeight="700" fill="#868e96">?</text></g>;
            return r === 0 ? <circle key={`${r}${c}`} cx={x + 6} cy={y + 6} r="6" fill={renk} /> : r === 1 ? <rect key={`${r}${c}`} x={x} y={y} width="12" height="12" rx="1.5" fill={renk} /> : <path key={`${r}${c}`} d={`M${x + 6} ${y}l6 12h-12z`} fill={renk} />;
          }))}
        </g>
      )}
      {tur === 'kelimeavi' && (
        <g fontFamily="system-ui, sans-serif" fontWeight="900" fontSize="13" textAnchor="middle">
          {'KALEMİTAŞOYUNRBE'.split('').map((h, i) => { const x = 38 + (i % 4) * 19, y = 6 + Math.floor(i / 4) * 19; const yol = [0, 1, 2, 3].includes(i); return <g key={i}><rect x={x} y={y} width="17" height="17" rx="4" fill={yol ? '#ffd166' : '#fffaf0'} /><text x={x + 8.5} y={y + 13} fill="#1d2b2a">{h}</text></g>; })}
        </g>
      )}
      {tur === 'sessizsira' && (
        <g fontFamily="inherit" fontWeight="900" textAnchor="middle">
          {[[30, 58, '7', -8], [56, 50, '23', -3], [82, 44, '58', 3], [106, 36, '91', 8]].map(([x, y, s, a], i) => (
            <g key={i} transform={`rotate(${a} ${x} ${y})`}><rect x={(x as number) - 11} y={(y as number) - 16} width="22" height="30" rx="4" fill="#fffaf0" stroke="#1d4426" strokeWidth="1.5" /><text x={x as number} y={(y as number) + 4} fontSize="11" fill="#1d4426">{s}</text></g>
          ))}
          <path d="M22 78 Q66 66 114 50" fill="none" stroke="#ffd166" strokeWidth="2" strokeDasharray="3 4" />
        </g>
      )}
      {tur === 'frekans' && (
        <g>
          <path d="M18 66 A48 48 0 0 1 114 66" fill="none" stroke="#8ecae6" strokeWidth="12" />
          <path d="M70 19 A48 48 0 0 1 92 26" fill="none" stroke="#fb8500" strokeWidth="12" />
          <path d="M66 66 L84 26" stroke="#e63946" strokeWidth="4" strokeLinecap="round" /><circle cx="66" cy="66" r="6" fill="#1d2b2a" />
        </g>
      )}
      {tur === 'hikaye' && (
        <g>
          <path d="M66 18 C52 10 32 10 18 16 V72 C32 66 52 66 66 74 C80 66 100 66 114 72 V16 C100 10 80 10 66 18Z" fill="#fffaf0" stroke="#2b2d42" strokeWidth="2" />
          <path d="M66 18 V74" stroke="#2b2d42" strokeWidth="1.5" />
          {[28, 38, 48, 58].map((y) => <g key={y}><line x1="26" x2="58" y1={y} y2={y} stroke="#2b2d42" strokeOpacity=".3" /><line x1="74" x2="106" y1={y} y2={y} stroke="#2b2d42" strokeOpacity=".3" /></g>)}
          <rect x="78" y="34" width="24" height="9" rx="3" fill="#ffd166" />
        </g>
      )}
      {tur === 'kilitli' && (
        <g>
          <rect x="34" y="10" width="64" height="68" rx="4" fill="#7a4a2a" stroke="#2a2226" strokeWidth="2" />
          <rect x="56" y="40" width="22" height="18" rx="3" fill="#ffd166" stroke="#2a2226" strokeWidth="1.5" />
          <path d="M60 40 v-6 a7 7 0 0 1 14 0 v6" fill="none" stroke="#2a2226" strokeWidth="3" />
          <circle cx="67" cy="49" r="2.5" fill="#2a2226" />
          <text x="108" y="30" fontSize="16" fontWeight="900" fill="#2a9d8f" fontFamily="inherit">?</text>
        </g>
      )}
      {tur === 'kurtgecesi' && (
        <g>
          <circle cx="98" cy="22" r="12" fill="#fef3c7" /><circle cx="103" cy="18" r="10" fill="#1b2140" />
          <path d="M30 74 L46 36 L54 50 L60 30 L70 52 L78 40 L96 74 Z" fill="#3d405b" />
          <path d="M48 58 l6 -10 l4 8 l4 -8 l6 10 l-4 10 h-12z" fill="#9ca3af" /><circle cx="55" cy="58" r="1.6" fill="#fef3c7" /><circle cx="61" cy="58" r="1.6" fill="#fef3c7" />
        </g>
      )}
      {tur === 'king' && [kartCiz(40, 44, -14, '#d62839', 'K', 0), kartCiz(66, 40, 0, '#1d1d1f', 'Q', 1), kartCiz(92, 44, 14, '#d62839', 'J', 2)]}
      {tur === 'gozkarari' && (
        <g fontSize="13" textAnchor="middle" dominantBaseline="central">
          <circle cx="46" cy="42" r="30" fill="#fffdf7" stroke="#ef476f" strokeWidth="3" /><circle cx="90" cy="42" r="30" fill="#fffdf7" stroke="#3a86ff" strokeWidth="3" />
          {[['🍎', 34, 30], ['⭐', 56, 32], ['🐢', 40, 54], ['🔑', 66, 50], ['🌙', 100, 30], ['🐝', 104, 54], ['🔑', 82, 34]].map(([e, x, y], i) => <text key={i} x={x as number} y={y as number}>{e}</text>)}
        </g>
      )}
      {tur === 'batak' && [kartCiz(40, 44, -14, '#1d1d1f', 'A', 0), kartCiz(66, 40, 0, '#d62839', 'K', 1), kartCiz(92, 44, 14, '#1d1d1f', 'Q', 2)]}
      {tur === 'tavla' && (
        <g>
          <rect x="18" y="6" width="96" height="72" rx="6" fill="#6b3d1f" />
          <rect x="24" y="10" width="40" height="64" fill="#e8cf9f" /><rect x="68" y="10" width="40" height="64" fill="#e8cf9f" />
          {[0, 1, 2, 3].map((k) => <g key={k}><path d={`M${24 + k * 10} 10h10l-5 26z`} fill={k % 2 ? '#2f4a3a' : '#9b3a22'} /><path d={`M${68 + k * 10} 74h10l-5 -26z`} fill={k % 2 ? '#9b3a22' : '#2f4a3a'} /></g>)}
          <circle cx="73" cy="66" r="5" fill="#f6efe0" stroke="#8c7a5a" /><circle cx="73" cy="57" r="5" fill="#f6efe0" stroke="#8c7a5a" /><circle cx="29" cy="18" r="5" fill="#2a1a12" />
          <rect x="40" y="44" width="12" height="12" rx="2" fill="#fffdf7" stroke="#333" /><circle cx="46" cy="50" r="1.6" />
        </g>
      )}
      {tur === 'uno' && [kartCiz(38, 44, -16, '#d8323c', '7', 0), kartCiz(66, 40, 0, '#f2b417', '2', 1), kartCiz(94, 44, 16, '#2a6fdb', '9', 2)]}
      {tur === 'go' && (
        <g>
          <rect x="26" y="8" width="80" height="68" rx="6" fill="#ddb065" stroke="#6b4a22" strokeWidth="2.5" />
          {[0, 1, 2, 3, 4].map((k) => <g key={k} stroke="#2a1c0c" strokeWidth="1"><line x1="36" x2="96" y1={16 + k * 13} y2={16 + k * 13} /><line y1="16" y2="68" x1={36 + k * 15} x2={36 + k * 15} /></g>)}
          {[[51, 29, '#111'], [66, 42, '#f4f1ea'], [66, 29, '#111'], [81, 42, '#f4f1ea'], [51, 42, '#111']].map(([x, y, r], i) => <circle key={i} cx={x as number} cy={y as number} r="6" fill={r as string} stroke="#000" strokeOpacity=".3" />)}
        </g>
      )}
      {tur === 'cizgi' && (
        <g>
          <rect x="40" y="4" width="52" height="76" rx="5" fill="#fdfaf2" stroke="#7aa3c9" strokeWidth="2" />
          <path d="M57 74V52H66V36" stroke="#e4572e" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M75 10V30" stroke="#2563eb" strokeWidth="5" strokeLinecap="round" fill="none" />
          <line x1="40" x2="92" y1="42" y2="42" stroke="#1d2b2a" strokeDasharray="4 3" opacity=".5" />
          <rect x="96" y="48" width="26" height="26" rx="6" fill="#fffaf0" stroke="#c9bfa6" strokeWidth="2" /><circle cx="103" cy="55" r="2.6" /><circle cx="115" cy="67" r="2.6" /><circle cx="109" cy="61" r="2.6" />
        </g>
      )}
      {tur === 'zincir' && (
        <g>
          {[[18, 'K'], [52, '~'], [86, '?']].map(([x, s], i) => (
            <g key={i}><rect x={x as number} y="22" width="30" height="40" rx="4" fill="#fff" stroke="#d9cba8" strokeWidth="2" transform={`rotate(${(i - 1) * 6} ${(x as number) + 15} 42)`} />
              <text x={(x as number) + 15} y="48" textAnchor="middle" fontSize="16" fontWeight="900" fill={['#e63946', '#3a86ff', '#2a9d8f'][i]} fontFamily="inherit">{s as string}</text></g>
          ))}
          <path d="M48 42h4M82 42h4" stroke="#ffd166" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {tur === 'isimsehir' && (
        <g>
          <rect x="26" y="10" width="80" height="66" rx="5" fill="#fffef8" stroke="#2b4c7e" strokeWidth="2" />
          {[24, 38, 52, 66].map((y) => <line key={y} x1="30" x2="102" y1={y} y2={y} stroke="#2b4c7e" strokeOpacity=".25" />)}
          <line x1="58" x2="58" y1="12" y2="74" stroke="#d43c3c" strokeOpacity=".5" />
          <circle cx="44" cy="44" r="15" fill="#f4a261" stroke="#8a4a00" strokeWidth="2" />
          <text x="44" y="50" textAnchor="middle" fontSize="18" fontWeight="900" fill="#fff" fontFamily="inherit">K</text>
          <text x="80" y="35" textAnchor="middle" fontSize="9" fontWeight="700" fill="#2b4c7e" fontFamily="inherit">Kars</text>
          <text x="80" y="62" textAnchor="middle" fontSize="9" fontWeight="700" fill="#2b4c7e" fontFamily="inherit">Kedi</text>
        </g>
      )}
      {tur === 'yabanci' && (
        <g>
          {[30, 52, 80, 102].map((x, i) => <g key={x}><circle cx={x} cy="34" r="10" fill={i === 2 ? '#3d405b' : '#f4d6a5'} stroke="#2a2226" strokeWidth="1.5" /><path d={`M${x - 15} 70 q15 -26 30 0z`} fill={i === 2 ? '#3d405b' : '#e76f51'} stroke="#2a2226" strokeWidth="1.5" /></g>)}
          <text x="80" y="39" textAnchor="middle" fontSize="13" fontWeight="900" fill="#ffd166" fontFamily="inherit">?</text>
          <circle cx="102" cy="18" r="9" fill="none" stroke="#fff" strokeWidth="3" /><path d="M108 25l8 8" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      )}
      {tur === 'harita' && (
        <g strokeWidth="1.5" stroke="#0b2a3a">
          {[[38, 22, '#e63946'], [58, 22, '#e63946'], [78, 22, '#3a86ff'], [28, 40, '#e63946'], [48, 40, '#ffd166'], [68, 40, '#3a86ff'], [88, 40, '#3a86ff'], [38, 58, '#ffd166'], [58, 58, '#ffd166'], [78, 58, '#2a9d8f']].map(([x, y, r], i) => (
            <path key={i} d={`M${x} ${(y as number) - 11}l9.5 5.5v11l-9.5 5.5l-9.5-5.5v-11z`} fill={r as string} />
          ))}
          <path d="M58 6v12M58 6l9 3l-9 3" fill="#fff" stroke="#fff" strokeWidth="2" />
        </g>
      )}
      {tur === 'bilgi' && (
        <g>
          {[0, 1, 2, 3].map((i) => <rect key={i} x={24 + (i % 2) * 44} y={26 + Math.floor(i / 2) * 26} width="40" height="20" rx="6" fill={i === 2 ? '#22c55e' : '#fffaf0'} stroke={i === 2 ? '#15803d' : '#d9cba8'} strokeWidth="2" />)}
          <rect x="24" y="4" width="84" height="18" rx="6" fill="#0077b6" />
          <text x="66" y="17" textAnchor="middle" fontSize="12" fontWeight="900" fill="#fff" fontFamily="inherit">?</text>
          <path d="M38 62l4 4 8-8" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      )}
      {tur === 'cizbil' && (
        <g>
          <rect x="22" y="10" width="78" height="62" rx="6" fill="#fff" stroke="#d9cba8" strokeWidth="2" />
          <path d="M34 54 Q44 22 58 40 T84 28" fill="none" stroke="#3a86ff" strokeWidth="4" strokeLinecap="round" />
          <circle cx="46" cy="30" r="7" fill="none" stroke="#e63946" strokeWidth="3.5" />
          <g transform="translate(98 58) rotate(40)"><rect x="-4" y="-26" width="8" height="30" rx="2" fill="#ffd166" stroke="#8a5a00" strokeWidth="1.5" /><path d="M-4 4 L0 12 L4 4 Z" fill="#f4d6a5" stroke="#8a5a00" strokeWidth="1.2" /><rect x="-4" y="-30" width="8" height="5" rx="1.5" fill="#ff8fab" /></g>
          <text x="40" y="80" fontSize="12" fontWeight="900" fill="#fff" fontFamily="inherit">?!</text>
        </g>
      )}
      {tur === 'tabu' && (
        <g>
          <rect x="34" y="8" width="64" height="70" rx="8" fill="#fffaf0" stroke="#7c3aed" strokeWidth="3" transform="rotate(-6 66 43)" />
          <g transform="rotate(-6 66 43)">
            <rect x="34" y="8" width="64" height="18" rx="8" fill="#7c3aed" />
            <text x="66" y="21" textAnchor="middle" fontSize="11" fontWeight="900" fill="#fff" fontFamily="inherit">KELİME</text>
            {[36, 47, 58, 69].map((y) => <rect key={y} x="44" y={y - 4} width="44" height="5" rx="2.5" fill="#d9cba8" />)}
          </g>
          <circle cx="104" cy="22" r="13" fill="#e4572e" stroke="#fff" strokeWidth="2.5" />
          <path d="M98 16l12 12M110 16l-12 12" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {(tur === 'dama' || tur === 'satranc') && (
        <g>
          <rect x="30" y="4" width="76" height="76" rx="5" fill="#6b3d1f" />
          {Array.from({ length: 16 }, (_, i) => <rect key={i} x={34 + (i % 4) * 17} y={8 + Math.floor(i / 4) * 17} width="17" height="17" fill={(i + Math.floor(i / 4)) % 2 ? '#8a5a34' : '#ecd9b4'} />)}
          {tur === 'dama'
            ? [[42, 33, '#f6efe0'], [59, 33, '#f6efe0'], [76, 50, '#2a1a12'], [93, 67, '#2a1a12']].map(([x, y, r], i) => <circle key={i} cx={x as number} cy={y as number} r="6.5" fill={r as string} stroke="#000" strokeOpacity=".35" />)
            : <><text x="51" y="40" textAnchor="middle" fontSize="24" fill="#f6efe0" stroke="#2a1a12" strokeWidth="1">♞</text><text x="85" y="72" textAnchor="middle" fontSize="24" fill="#2a1a12">♛</text></>}
        </g>
      )}
      {tur === 'xox' && (
        <g strokeLinecap="round" fill="none">
          <rect x="34" y="6" width="72" height="72" rx="8" fill="#fffaf0" stroke="none" />
          <g stroke="#3b3b3b" strokeOpacity=".55" strokeWidth="2.5"><line x1="58" x2="58" y1="12" y2="72" /><line x1="82" x2="82" y1="12" y2="72" /><line x1="40" x2="100" y1="30" y2="30" /><line x1="40" x2="100" y1="54" y2="54" /></g>
          <g stroke="#c2410c" strokeWidth="4"><path d="M41 13l11 11M52 13l-11 11M65 37l11 11M76 37l-11 11M89 61l11 11M100 61l-11 11" /></g>
          <circle cx="94" cy="18" r="6.5" stroke="#1d4ed8" strokeWidth="3.5" /><circle cx="46" cy="66" r="6.5" stroke="#1d4ed8" strokeWidth="3.5" />
          <line x1="40" y1="12" x2="100" y2="72" stroke="#111" strokeOpacity=".7" strokeWidth="3" />
        </g>
      )}
      {tur === 'dortbagla' && (
        <g>
          <rect x="30" y="6" width="72" height="72" rx="8" fill="#1f4fa8" />
          {Array.from({ length: 16 }, (_, i) => { const x = i % 4, y = Math.floor(i / 4); const r = [12, 9, 6, 3].includes(i) ? '#d62839' : [13, 14, 10].includes(i) ? '#f2c230' : '#0f2a5c';
            return <circle key={i} cx={43 + x * 15.5} cy={19 + y * 15.5} r="6" fill={r} />; })}
          <line x1="43" y1="65.5" x2="89.5" y2="19" stroke="#fff" strokeOpacity=".8" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {tur === 'agac' && (
        <g>
          <path d="M66 8 L104 70 H28 Z" fill="#1e6b48" />
          <path d="M66 8 L90 48 H42 Z" fill="#2b8a5e" />
          <rect x="60" y="70" width="12" height="10" rx="2" fill="#7a4b26" />
          {[[66, 30, '#e2a21b'], [56, 46, '#b42330'], [76, 46, '#3a86ff'], [48, 62, '#c9ccd6'], [66, 62, '#b42330'], [84, 62, '#e2a21b']].map(([x, y, c], i) => <circle key={i} cx={x as number} cy={y as number} r="4.5" fill={c as string} />)}
          <path d="M66 2 l2.4 5 5.4.6-4 3.7 1.1 5.3-4.9-2.7-4.9 2.7 1.1-5.3-4-3.7 5.4-.6z" fill="#f3c969" />
        </g>
      )}
      {tur === 'atessu' && (
        <g>
          <rect x="10" y="10" width="112" height="64" rx="8" fill="#26303d" />
          <rect x="10" y="60" width="112" height="14" fill="#5b6675" /><rect x="28" y="60" width="26" height="6" fill="#ef6a2c" /><rect x="78" y="60" width="26" height="6" fill="#3b8fd9" />
          <path d="M44 56 c-10 0 -12 -10 -6 -18 c2 4 4 4 5 1 c1 -6 5 -10 8 -12 c-1 8 6 10 4 20 c-1 6 -5 9 -11 9z" fill="#ef6a2c" />
          <path d="M88 56 c-8 0 -11 -6 -9 -12 c2 -6 9 -14 9 -18 c0 4 7 12 9 18 c2 6 -1 12 -9 12z" fill="#3b8fd9" />
          <circle cx="42" cy="46" r="1.8" fill="#26303d" /><circle cx="48" cy="46" r="1.8" fill="#26303d" /><circle cx="85" cy="46" r="1.8" fill="#fff" /><circle cx="91" cy="46" r="1.8" fill="#fff" />
        </g>
      )}
      {tur === 'hediye' && (
        <g>
          <rect x="14" y="10" width="104" height="64" rx="8" fill="#eaf2f6" />
          {[[40, 26], [86, 52], [60, 58]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="10" ry="6" fill="#ffffff" stroke="#c4d6e0" />)}
          <rect x="54" y="22" width="24" height="20" rx="3" fill="#b42330" /><rect x="64" y="22" width="4" height="20" fill="#f3c969" /><rect x="54" y="30" width="24" height="4" fill="#f3c969" />
          <rect x="92" y="18" width="16" height="14" rx="2" fill="#1e6b48" /><rect x="98.5" y="18" width="3" height="14" fill="#f3c969" />
          <circle cx="26" cy="62" r="7" fill="#e07a2e" /><circle cx="106" cy="62" r="6" fill="#9aa0a8" />
        </g>
      )}
      {tur === 'mangala' && (
        <g>
          <rect x="8" y="16" width="116" height="52" rx="24" fill="#a8743f" />
          <ellipse cx="20" cy="42" rx="7" ry="18" fill="#6e4520" /><ellipse cx="112" cy="42" rx="7" ry="18" fill="#6e4520" />
          {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={37 + (i % 6) * 11.6} cy={i < 6 ? 31 : 53} r="5" fill="#6e4520" />)}
          {[[37, 31], [48.6, 53], [60.2, 31], [83.4, 53], [95, 31]].map(([x, y], i) => <circle key={`t${i}`} cx={x} cy={y} r="2" fill={['#e9e2d0', '#7fb3d5', '#e8a0a0'][i % 3]} />)}
        </g>
      )}
      {tur === 'sayi' && (
        <g fontFamily="inherit" fontWeight="900" textAnchor="middle">
          {['4', '7', '1', '9'].map((n, i) => <g key={i}><rect x={22 + i * 23} y="14" width="20" height="28" rx="5" fill="#fffdf7" stroke="#0c6e93" strokeWidth="2" /><text x={32 + i * 23} y="35" fontSize="17" fill="#0c3c52">{n}</text></g>)}
          <rect x="30" y="52" width="32" height="20" rx="10" fill="#2a9d8f" /><text x="46" y="67" fontSize="13" fill="#fff">+2</text>
          <rect x="70" y="52" width="32" height="20" rx="10" fill="#e76f51" /><text x="86" y="67" fontSize="13" fill="#fff">−1</text>
        </g>
      )}
    </svg>
  );
}

/* ---------------- konfeti (tuval; ~90 parça, kendiliğinden biter) ---------------- */

export function Konfeti({ renkler = ['#f3c74f', '#f6efdf', '#e4572e', '#2ec4b6', '#ff8fab'], adet = 90 }: { renkler?: string[]; adet?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c || azHareket()) return;
    const kap = c.parentElement!;
    const olcek = Math.min(2, window.devicePixelRatio || 1);
    const w = kap.clientWidth, h = kap.clientHeight;
    c.width = w * olcek; c.height = h * olcek;
    const g = c.getContext('2d');
    if (!g) return;
    g.scale(olcek, olcek);
    const p = Array.from({ length: adet }, (_, i) => {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.9, hiz = 5 + Math.random() * 9;
      return { x: w / 2 + (Math.random() - 0.5) * 60, y: h * 0.42, vx: Math.cos(a) * hiz, vy: Math.sin(a) * hiz - 3, d: Math.random() * 6.28, vd: (Math.random() - 0.5) * 0.4, b: 5 + Math.random() * 6, r: renkler[i % renkler.length] };
    });
    let kare = 0, id = 0;
    const ciz = () => {
      g.clearRect(0, 0, w, h);
      kare++;
      const sol = Math.max(0, 1 - Math.max(0, kare - 110) / 50);
      for (const q of p) {
        q.vy += 0.24; q.vx *= 0.985; q.x += q.vx; q.y += q.vy; q.d += q.vd;
        g.save(); g.globalAlpha = sol; g.translate(q.x, q.y); g.rotate(q.d); g.fillStyle = q.r;
        g.fillRect(-q.b / 2, -q.b / 3, q.b, q.b * 0.62); g.restore();
      }
      if (kare < 160) id = requestAnimationFrame(ciz); else g.clearRect(0, 0, w, h);
    };
    id = requestAnimationFrame(ciz);
    return () => cancelAnimationFrame(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={ref} className="mk-konfeti" aria-hidden="true" />;
}

/** 0'dan hedefe sayan sayaç (az hareket tercihinde anında) */
export function useSayac(hedef: number, sure = 900, gecikme = 0) {
  const [d, setD] = useState(azHareket() ? hedef : 0);
  useEffect(() => {
    if (azHareket()) { setD(hedef); return; }
    let id = 0;
    const t0 = performance.now() + gecikme;
    const adim = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / sure));
      setD(Math.round(hedef * (1 - (1 - k) ** 3)));
      if (k < 1) id = requestAnimationFrame(adim);
    };
    id = requestAnimationFrame(adim);
    return () => cancelAnimationFrame(id);
  }, [hedef, sure, gecikme]);
  return d;
}

/* ---------------- skor tablosu (oyuncular × eller) ---------------- */

export function SkorTablo({ oda }: { oda: OdaGorunum }) {
  const sirali = [...oda.oyuncular].sort((a, b) => (oda.skor[b.id] || 0) - (oda.skor[a.id] || 0));
  if (!oda.eller.length) return <p className="mk-bos">Henüz tamamlanan el yok. İlk el bitince puanlar burada görünür.</p>;
  return (
    <div className="mk-skor-kaydir">
      <table className="mk-skor">
        <thead>
          <tr>
            <th scope="col">Oyuncu</th>
            {oda.eller.map((e) => <th key={e.no} scope="col">{e.no}. el</th>)}
            <th scope="col">Toplam</th>
          </tr>
        </thead>
        <tbody>
          {sirali.map((o) => (
            <tr key={o.id} className={o.id === oda.ben ? 'is-ben' : ''}>
              <th scope="row">
                <span className="mk-skor-ad">{sadeAd(o.ad)}{o.id === oda.ben && <em>sen</em>}{o.takim && <i className={`mk-takim-nokta is-${o.takim}`}>{o.takim}</i>}</span>
              </th>
              {oda.eller.map((e) => {
                const p = e.puanlar[o.id];
                return <td key={e.no} className={e.kazananlar.includes(o.id) ? 'is-kazanan' : p < 0 ? 'is-eksi' : ''}>{p === undefined ? '–' : puanYaz(p)}</td>;
              })}
              <td className="mk-skor-toplam">{puanYaz(oda.skor[o.id] || 0)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
