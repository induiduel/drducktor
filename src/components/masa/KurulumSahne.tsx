/**
 * Kurulum sahnesi: her oyunun kurulum ekranının başında, seçimlere göre canlı değişen küçük masa görünümü.
 * Kart oyunları çuhada kartlarla, okey/domino ahşap masada ıstakalarla, tahta oyunları kendi tahtasıyla,
 * parti/bilgi oyunları kendi ortamında (Kurt Adam gece, kelime oyunları kâğıt) çizilir. Koltuklar seçilen
 * bot sayısına ya da arkadaş masasına göre dizilir; eşli/takımlı oyunlarda ortaklar aynı renkte görünür.
 */
import type { CSSProperties } from 'react';
import { OYUNCU_SINIR, type OyunTur } from '../../services/masa/tipler';

export type SahneTuru = 'cuha' | 'uno' | 'istaka' | 'domino' | 'go' | 'xox' | 'cizgi' | 'tavla' | 'gece' | 'kagit' | 'sahne' | 'harita' | 'dort' | 'mangala' | 'dama' | 'satranc' | 'kilit';

const SAHNE: Record<OyunTur, SahneTuru> = {
  yedili: 'istaka', takim: 'istaka', yuzbir: 'istaka', duz: 'istaka', remi: 'istaka', kastet: 'istaka', domino: 'domino',
  uno: 'uno', pisti: 'cuha', batak: 'cuha', king: 'cuha', gozkarari: 'sahne',
  go: 'go', xox: 'xox', cizgi: 'cizgi', tavla: 'tavla', dama: 'dama', satranc: 'satranc',
  kurtgecesi: 'gece', kelimezinciri: 'kagit', isimsehir: 'kagit', tabu: 'sahne', cizbil: 'kagit', zincir: 'kagit',
  bilgi: 'sahne', yabanci: 'sahne', harita: 'harita',
  emoji: 'sahne', yakin: 'sahne', blof: 'cuha', kelimeavi: 'kagit', minik: 'sahne',
  sessizsira: 'cuha', frekans: 'sahne', hikaye: 'kagit', kilitli: 'kilit',
  dortbagla: 'dort', mangala: 'mangala', sayi: 'kagit', agac: 'sahne', hediye: 'sahne', atessu: 'sahne',
};

const ALT_YAZI: Record<SahneTuru, string> = {
  cuha: 'Yeşil çuha, 52’lik deste', uno: 'Renkli deste, hızlı el', istaka: 'Ahşap masa, ıstakalar hazır', domino: 'Taşlar yüzüstü karıştırıldı',
  go: 'Tahta ve taşlar', xox: 'Izgara çizildi', cizgi: 'Yarış yolu çizildi', tavla: 'Pullar dizildi',
  gece: 'Köyde gece çöküyor…', kagit: 'Kâğıt kalem hazır', sahne: 'Sahne ışıkları yandı', harita: 'Harita açıldı',
  dort: 'Pullar hazır', mangala: 'Kuyularda dörder taş', dama: 'Taşlar dizildi', satranc: 'Taşlar yerinde', kilit: 'Kapı kilitli, ipuçları dağıtıldı',
};

export interface SahneSecim { tur: OyunTur; kip: 'bot' | 'arkadas'; botN: number; esli?: boolean; renk?: string }

/** Koltuk listesi: Sen + botlar (ya da arkadaş masasında boş koltuklar) */
function koltuklar({ tur, kip, botN }: SahneSecim): { ad: string; tip: 'sen' | 'bot' | 'bos' }[] {
  const [, enCok] = OYUNCU_SINIR[tur];
  if (kip === 'bot') return [{ ad: 'Sen', tip: 'sen' }, ...Array.from({ length: botN }, (_, i) => ({ ad: `Bot ${i + 1}`, tip: 'bot' as const }))];
  const bos = Math.max(1, Math.min(enCok, 6) - 1);
  return [{ ad: 'Sen', tip: 'sen' }, ...Array.from({ length: bos }, () => ({ ad: 'Arkadaş', tip: 'bos' as const }))];
}

export default function KurulumSahne(p: SahneSecim) {
  const sahne = SAHNE[p.tur];
  const kl = koltuklar(p);
  const n = kl.length;
  // Eşli/takımlı: karşılıklı (sıra dizini çift/tek) iki takım
  const takimli = (p.tur === 'batak' && p.esli && n === 4) || (p.tur === 'pisti' && n === 4) || p.tur === 'takim' || (p.tur === 'tabu' && n >= 4);
  const W = 320, H = 150, cx = W / 2, cy = H / 2 + 4, rx = 118, ry = 50;
  const yer = (i: number) => { const a = Math.PI / 2 + (i * 2 * Math.PI) / n; return { x: cx + Math.cos(a) * (rx + 16), y: cy + Math.sin(a) * (ry + 14) }; };

  return (
    <figure className={`mk-ks is-${sahne}`} style={{ '--sr': p.renk || '#1b7572' } as CSSProperties} aria-label={`${n} koltuklu masa: ${kl.map((k) => k.ad).join(', ')}`}>
      <svg viewBox={`0 0 ${W} ${H + 18}`} role="presentation" aria-hidden="true">
        <Zemin sahne={sahne} cx={cx} cy={cy} rx={rx} ry={ry} />
        {kl.map((k, i) => {
          const { x, y } = yer(i);
          const t = takimli ? (i % 2 === 0 ? 'A' : 'B') : '';
          return (
            <g key={i} className={`mk-ks-k is-${k.tip}${t ? ` is-t${t}` : ''}`} style={{ animationDelay: `${i * 70}ms` }} transform={`translate(${x} ${y})`}>
              <circle r="13" />
              <text y="4" textAnchor="middle">{k.tip === 'sen' ? 'S' : k.tip === 'bot' ? '🤖' : '+'}</text>
              {sahne === 'istaka' && <rect className="mk-ks-istaka" x="-16" y={y < cy ? 15 : -22} width="32" height="6" rx="2" />}
            </g>
          );
        })}
      </svg>
      <figcaption>
        <b>{n} koltuk</b> · {ALT_YAZI[sahne]}{takimli ? ' · aynı renk ortak' : ''}
      </figcaption>
    </figure>
  );
}

function Zemin({ sahne, cx, cy, rx, ry }: { sahne: SahneTuru; cx: number; cy: number; rx: number; ry: number }) {
  const oval = <ellipse className="mk-ks-masa" cx={cx} cy={cy} rx={rx} ry={ry} />;
  switch (sahne) {
    case 'cuha':
    case 'uno':
      return (
        <g>{oval}
          {[-1, 0, 1].map((i) => <rect key={i} className={`mk-ks-kart${sahne === 'uno' ? ' is-uno' : ''}`} x={cx - 11 + i * 16} y={cy - 16} width="22" height="32" rx="3" transform={`rotate(${i * 12} ${cx + i * 16} ${cy + 40})`} style={{ animationDelay: `${(i + 1) * 120}ms` }} />)}
        </g>
      );
    case 'istaka':
      return <g>{oval}<rect className="mk-ks-tas" x={cx - 9} y={cy - 12} width="18" height="24" rx="3" /><text className="mk-ks-tas-y" x={cx} y={cy + 5} textAnchor="middle">7</text></g>;
    case 'domino':
      return <g>{oval}{[0, 1, 2].map((i) => <rect key={i} className="mk-ks-domino" x={cx - 40 + i * 28} y={cy - 8} width="24" height="14" rx="2" style={{ animationDelay: `${i * 140}ms` }} />)}</g>;
    case 'go':
      return (
        <g><rect className="mk-ks-tahta" x={cx - 52} y={cy - 46} width="104" height="92" rx="4" />
          {Array.from({ length: 7 }, (_, i) => <g key={i} className="mk-ks-cizgi"><line x1={cx - 42} x2={cx + 42} y1={cy - 36 + i * 12} y2={cy - 36 + i * 12} /><line y1={cy - 36} y2={cy + 36} x1={cx - 36 + i * 12} x2={cx - 36 + i * 12} /></g>)}
          <circle className="mk-ks-siyah" cx={cx - 12} cy={cy} r="5" /><circle className="mk-ks-beyaz" cx={cx + 12} cy={cy - 12} r="5" />
        </g>
      );
    case 'xox':
      return (
        <g className="mk-ks-cizgi is-kalin">
          <line x1={cx - 15} x2={cx - 15} y1={cy - 44} y2={cy + 44} /><line x1={cx + 15} x2={cx + 15} y1={cy - 44} y2={cy + 44} />
          <line x1={cx - 44} x2={cx + 44} y1={cy - 15} y2={cy - 15} /><line x1={cx - 44} x2={cx + 44} y1={cy + 15} y2={cy + 15} />
          <text className="mk-ks-x" x={cx - 30} y={cy - 22} textAnchor="middle">X</text><text className="mk-ks-o" x={cx} y={cy + 6} textAnchor="middle">O</text>
        </g>
      );
    case 'cizgi':
      return <g><rect className="mk-ks-tahta is-acik" x={cx - 80} y={cy - 40} width="160" height="80" rx="6" /><path className="mk-ks-yol" d={`M${cx - 70} ${cy + 26} C ${cx - 30} ${cy - 50}, ${cx + 20} ${cy + 50}, ${cx + 70} ${cy - 26}`} /></g>;
    case 'tavla':
      return (
        <g><rect className="mk-ks-tahta" x={cx - 90} y={cy - 46} width="180" height="92" rx="5" />
          {Array.from({ length: 12 }, (_, i) => { const x = cx - 84 + i * 14 + (i >= 6 ? 6 : 0); return <g key={i}><path className={i % 2 ? 'mk-ks-ucgen' : 'mk-ks-ucgen is-koyu'} d={`M${x} ${cy - 44} l7 34 l7 -34z`} /><path className={i % 2 ? 'mk-ks-ucgen is-koyu' : 'mk-ks-ucgen'} d={`M${x} ${cy + 44} l7 -34 l7 34z`} /></g>; })}
          <circle className="mk-ks-beyaz" cx={cx - 70} cy={cy + 36} r="5" /><circle className="mk-ks-siyah" cx={cx + 70} cy={cy - 36} r="5" />
        </g>
      );
    case 'dama':
    case 'satranc':
      return (
        <g><rect className="mk-ks-tahta" x={cx - 48} y={cy - 48} width="96" height="96" rx="4" />
          {Array.from({ length: 64 }, (_, i) => { const r = Math.floor(i / 8), c = i % 8; return (r + c) % 2 ? <rect key={i} className="mk-ks-ucgen is-koyu" x={cx - 44 + c * 11} y={cy - 44 + r * 11} width="11" height="11" /> : null; })}
          {sahne === 'dama'
            ? [1, 2, 5, 6].flatMap((r) => [1, 4, 6].map((c) => <circle key={`${r}${c}`} className={r < 4 ? 'mk-ks-siyah' : 'mk-ks-beyaz'} cx={cx - 38.5 + c * 11} cy={cy - 38.5 + r * 11} r="4.2" />))
            : <><text className="mk-ks-emoji" x={cx - 16} y={cy + 6} textAnchor="middle">♞</text><text className="mk-ks-emoji" x={cx + 16} y={cy + 6} textAnchor="middle">♛</text></>}
        </g>
      );
    case 'dort':
      return (
        <g><rect className="mk-ks-dort" x={cx - 56} y={cy - 46} width="112" height="92" rx="8" />
          {Array.from({ length: 24 }, (_, i) => { const x = i % 6, y = Math.floor(i / 6); const v = [20, 21, 15, 14, 22].indexOf(i);
            return <circle key={i} className={v < 0 ? 'mk-ks-dort-bos' : v % 2 ? 'mk-ks-dort-s' : 'mk-ks-dort-k'} cx={cx - 42 + x * 17} cy={cy - 30 + y * 20} r="7" />; })}
        </g>
      );
    case 'mangala':
      return (
        <g><rect className="mk-ks-tahta" x={cx - 96} y={cy - 36} width="192" height="72" rx="30" />
          <ellipse className="mk-ks-kuyu" cx={cx - 82} cy={cy} rx="9" ry="26" /><ellipse className="mk-ks-kuyu" cx={cx + 82} cy={cy} rx="9" ry="26" />
          {Array.from({ length: 12 }, (_, i) => <circle key={i} className="mk-ks-kuyu" cx={cx - 55 + (i % 6) * 22} cy={cy + (i < 6 ? -16 : 16)} r="9" />)}
          {Array.from({ length: 12 }, (_, i) => <circle key={i} className="mk-ks-cakil" cx={cx - 57 + (i % 6) * 22 + (i % 2) * 4} cy={cy + (i < 6 ? -17 : 15)} r="2.6" />)}
        </g>
      );
    case 'gece':
      return <g>{oval}<circle className="mk-ks-ay" cx={cx + 60} cy={cy - 30} r="12" /><text className="mk-ks-emoji" x={cx} y={cy + 8} textAnchor="middle">🐺</text></g>;
    case 'kagit':
      return <g><rect className="mk-ks-kagit" x={cx - 60} y={cy - 38} width="120" height="76" rx="3" transform={`rotate(-3 ${cx} ${cy})`} />{[0, 1, 2].map((i) => <line key={i} className="mk-ks-satir" x1={cx - 46} x2={cx + 30 - i * 14} y1={cy - 18 + i * 16} y2={cy - 18 + i * 16} style={{ animationDelay: `${i * 200}ms` }} />)}</g>;
    case 'kilit':
      return <g>{oval}<text className="mk-ks-emoji" x={cx} y={cy + 8} textAnchor="middle">🔐</text></g>;
    case 'harita':
      return <g>{oval}<path className="mk-ks-ulke" d={`M${cx - 50} ${cy} q20 -30 50 -14 q30 -20 46 10 q-10 26 -46 20 q-34 12 -50 -16z`} /></g>;
    default:
      return <g>{oval}<text className="mk-ks-emoji" x={cx} y={cy + 8} textAnchor="middle">🎤</text></g>;
  }
}
