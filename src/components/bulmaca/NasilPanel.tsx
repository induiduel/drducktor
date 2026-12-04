/** Bulmaca ve kelime oyunu sayfalarında "Nasıl oynanır": adımlar + küçük, çözülmüş bir örnek çizim. */
import React from 'react';
import { ChevronDown } from 'lucide-react';
import '../../styles/tanitim.css';

const M = '#1d2b2a', S = '#8a8270', K = '#fffdf8', R = '#f7f3ea', C = 'rgba(29,43,42,.18)';
const T = ({ x, y, c, b = 12, k = M, w = 700 }: { x: number; y: number; c: React.ReactNode; b?: number; k?: string; w?: number }) => (
  <text x={x} y={y} fontSize={b} fill={k} fontWeight={w} textAnchor="middle" fontFamily="system-ui, sans-serif">{c}</text>
);
/** n×m ızgara; hucre(r,c) içerik döndürür */
function Izgara({ n, m = n, x0 = 20, y0 = 10, h = 22, hucre, kalin }: { n: number; m?: number; x0?: number; y0?: number; h?: number; hucre?: (r: number, c: number, x: number, y: number) => React.ReactNode; kalin?: number }) {
  return <g>
    <rect x={x0} y={y0} width={m * h} height={n * h} fill={K} stroke={C} />
    {Array.from({ length: n }, (_, r) => Array.from({ length: m }, (_, c) => <g key={r + '-' + c}>{hucre?.(r, c, x0 + c * h, y0 + r * h)}</g>))}
    {Array.from({ length: m + 1 }, (_, i) => <line key={'v' + i} x1={x0 + i * h} y1={y0} x2={x0 + i * h} y2={y0 + n * h} stroke={kalin && i % kalin === 0 ? M : C} strokeWidth={kalin && i % kalin === 0 ? 1.6 : 1} />)}
    {Array.from({ length: n + 1 }, (_, i) => <line key={'h' + i} x1={x0} y1={y0 + i * h} x2={x0 + m * h} y2={y0 + i * h} stroke={kalin && i % kalin === 0 ? M : C} strokeWidth={kalin && i % kalin === 0 ? 1.6 : 1} />)}
  </g>;
}

interface Bilgi { adim: string[]; alt: string; ciz: (r: string) => React.ReactNode }
const BILGI: Record<string, Bilgi> = {
  sudoku: {
    adim: ['Boş bir kareye dokun, alttaki tuşlardan rakam seç.', 'Her satırda, her sütunda ve her kalın kutuda her rakam yalnız bir kez olur.', 'Çakışan rakamlar kırmızı görünür; ipucu düğmesi bir doğru rakam yerleştirir.', 'Küçük tahtalarla (4×4) başla, 9×9’a doğru büyür.'],
    alt: '4×4 örnek: vurgulu kareye yalnız 3 uyar',
    ciz: (r) => { const v = [[1, 2, 3, 4], [3, 4, 1, 2], [2, 1, 4, 3], [4, 3, 2, 1]]; return <Izgara n={4} x0={76} y0={8} h={22} kalin={2} hucre={(a, b, x, y) => <>{a === 1 && b === 0 && <rect x={x} y={y} width={22} height={22} fill={r} opacity={0.3} />}{(a + b) % 3 !== 1 || (a === 1 && b === 0) ? <T x={x + 11} y={y + 16} c={v[a][b]} k={a === 1 && b === 0 ? r : M} /> : null}</>} />; },
  },
  lamba: {
    adim: ['Bir lambaya basınca o lamba ve dört komşusu yanar ya da söner.', 'Amaç bütün lambaları söndürmek.', 'Aynı lambaya iki kez basmak etkiyi geri alır; hamle sayısını az tut.', 'Üst seviyelerde çapraz kip: köşegen komşular da değişir.'],
    alt: 'Ortaya basınca artı biçimindeki 5 lamba değişir',
    ciz: (r) => <Izgara n={3} x0={87} y0={8} h={28} hucre={(a, b, x, y) => <circle cx={x + 14} cy={y + 14} r={9} fill={(a === 1 || b === 1) ? r : R} stroke={C} />} />,
  },
  sayiyolu: {
    adim: ['Her kareye bir sayı yaz; 1’den en büyük sayıya kadar hepsi bir kez kullanılır.', 'Ardışık sayılar yan yana ya da üst üste olmalı (çapraz olmaz).', 'Hazır verilen sayılar değişmez; yolu onlardan tahmin et.'],
    alt: '1’den 9’a kesintisiz yol',
    ciz: (r) => { const v = [[1, 2, 3], [8, 9, 4], [7, 6, 5]], p = [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [2, 1], [2, 0], [1, 0], [1, 1]]; return <><Izgara n={3} x0={87} y0={8} h={28} hucre={(a, b, x, y) => <T x={x + 14} y={y + 19} c={v[a][b]} k={[1, 5, 9].includes(v[a][b]) ? M : S} />} /><polyline points={p.map(([a, b]) => `${87 + b * 28 + 14},${8 + a * 28 + 14}`).join(' ')} fill="none" stroke={r} strokeWidth={3} opacity={0.45} strokeLinejoin="round" /></>; },
  },
  kaydir: {
    adim: ['Boşluğun yanındaki taşa dokununca taş boşluğa kayar.', 'Boşlukla aynı satır ya da sütundaki taşa dokunursan aradaki taşlar birlikte kayar.', 'Sayıları soldan sağa, yukarıdan aşağı sıraya diz; boşluk en sonda kalsın.'],
    alt: 'Son hamle: 8 sola kayar ve bulmaca çözülür',
    ciz: (r) => { const v = [[1, 2, 3], [4, 5, 6], [7, 0, 8]]; return <g>{v.flatMap((s, a) => s.map((n, b) => n ? <g key={n}><rect x={89 + b * 28} y={8 + a * 28} width={26} height={26} rx={5} fill={n === 8 ? r : K} stroke={C} /><T x={102 + b * 28} y={26 + a * 28} c={n} k={n === 8 ? '#fff' : M} /></g> : <path key="o" d={`M${89 + 2 * 28 - 4} ${8 + 2 * 28 + 13} h-14 m4 -4 l-4 4 l4 4`} stroke={S} fill="none" strokeWidth={1.5} />))}</g>; },
  },
  resim: {
    adim: ['Satır ve sütun başındaki sayılar, art arda boyanacak kare gruplarıdır.', 'Gruplar arasında en az bir boş kare olur.', 'Boş olduğundan emin olduğun kareye çarpı koy.', 'Parmağını sürükleyerek birden çok kare boyayabilirsin.'],
    alt: '“3” tam dolu satır; “1 1” arada boşluklu iki kare',
    ciz: (r) => { const d = [[0, 1, 0], [1, 1, 1], [1, 0, 1]], sat = ['1', '3', '1 1'], sut = ['2', '2', '2']; return <><Izgara n={3} x0={110} y0={22} h={24} hucre={(a, b, x, y) => d[a][b] ? <rect x={x + 1} y={y + 1} width={22} height={22} fill={r} /> : <T x={x + 12} y={y + 17} c="×" k={S} />} />{sat.map((s, i) => <T key={i} x={92} y={39 + i * 24} c={s} b={11} />)}{sut.map((s, i) => <T key={i} x={122 + i * 24} y={16} c={s} b={11} />)}</>; },
  },
  buz: {
    adim: ['Bir bloğa dokunup kaydır ya da ok düğmelerine bas.', 'Blok duvara, kilide ya da başka bloğa çarpana dek kayar: yarı yolda duramaz.', 'Her blok kendi rengindeki hedef karesinde durunca bulmaca çözülür.', 'Kilit aynı renkli blok hedefe oturunca açılır; boya bloğun rengini, ok yönünü değiştirir.'],
    alt: 'Blok sağa itilince duvara dek kayar ve hedefe oturur',
    ciz: (r) => <><Izgara n={3} m={5} x0={64} y0={10} h={22} hucre={(a, b, x, y) => (a === 1 && b === 0 ? <rect x={x + 3} y={y + 3} width={16} height={16} rx={3} fill={r} /> : a === 1 && b === 4 ? <circle cx={x + 11} cy={y + 11} r={7} fill="none" stroke={r} strokeWidth={2} /> : null)} /><path d="M92 43 h80 m-5 -5 l5 5 l-5 5" stroke={S} strokeWidth={1.5} fill="none" strokeDasharray="3 3" /></>,
  },
  matematik: {
    adim: ['Soruyu oku: kutudaki sayı, harfin değeri, dizide sıradaki sayı ya da şekildeki kural.', 'Cevabı tuşlarla yaz; yazdığın sayı kutuya yerleşir.', 'Takılırsan ipucu kuralı gösterir: “Her adımda +3” gibi.', 'İlkokulda dört işlem, lisede denklem sistemi, üs ve kök soruları gelir.'],
    alt: 'Dizi: her adımda +3, sıradaki 14',
    ciz: (r) => <g>{[2, 5, 8, 11].map((n, i) => <g key={n}><rect x={26 + i * 40} y={22} width={32} height={32} rx={6} fill={K} stroke={C} /><T x={42 + i * 40} y={43} c={n} /><T x={62 + i * 40} y={72} c="+3" b={9} k={S} w={600} /></g>)}<rect x={186} y={22} width={32} height={32} rx={6} fill={r} /><T x={202} y={43} c="14" k="#fff" /></g>,
  },
  kelimebagla: {
    adim: ['Çarktaki harfleri parmağını kaldırmadan sırayla birleştir.', 'Yazdığın kelime bulmacada varsa kutulara yerleşir.', 'Bulmacada olmayan gerçek kelimeler bonus sayılır.', 'Harfleri karıştır düğmesi yeni kelimeler görmene yardım eder.'],
    alt: 'A → L → E → M: “ALEM” kutulara yerleşir',
    ciz: (r) => { const h = ['A', 'L', 'E', 'M'], p = [[60, 22], [92, 52], [60, 82], [28, 52]]; return <><circle cx={60} cy={52} r={44} fill={R} stroke={C} /><polyline points={p.map((q) => q.join(',')).join(' ')} fill="none" stroke={r} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" opacity={0.7} />{h.map((c, i) => <g key={c}><circle cx={p[i][0]} cy={p[i][1]} r={12} fill={r} /><T x={p[i][0]} y={p[i][1] + 4} c={c} k="#fff" /></g>)}{h.map((c, i) => <g key={'k' + i}><rect x={132 + i * 24} y={40} width={22} height={24} rx={4} fill={K} stroke={C} /><T x={143 + i * 24} y={57} c={c} /></g>)}</>; },
  },
  kelimeavi: {
    adim: ['Listedeki kelimeler ızgarada düz bir çizgi üzerinde gizli.', 'İlk harften son harfe parmağını sürükle; bulunan kelime işaretlenir.', 'İlkokulda yatay ve dikey; ortaokulda çapraz, lisede ters yönler de var.'],
    alt: '“KEDİ” çapraz gizlenmiş',
    ciz: (r) => { const g = ['KSAL', 'MEOT', 'RUDA', 'BNLİ']; return <><Izgara n={4} x0={76} y0={6} h={22} hucre={(a, b, x, y) => <>{a === b && <rect x={x + 2} y={y + 2} width={18} height={18} rx={9} fill={r} opacity={0.3} />}<T x={x + 11} y={y + 16} c={g[a][b]} /></>} /></>; },
  },
};

export default function NasilPanel({ id, renk, acik }: { id: string; renk: string; acik?: boolean }) {
  const b = BILGI[id];
  if (!b) return null;
  return (
    <details className="bl-nasil" open={acik}>
      <summary><span>Nasıl oynanır?</span><ChevronDown size={18} aria-hidden="true" /></summary>
      <div className="bl-nasil-ic">
        <ol>{b.adim.map((a) => <li key={a}>{a}</li>)}</ol>
        <figure>
          <svg viewBox="0 0 240 104" role="img" aria-label={b.alt} style={{ color: renk }}><rect x={0.5} y={0.5} width={239} height={103} rx={12} fill={R} stroke={C} />{b.ciz('currentColor')}</svg>
          <figcaption>{b.alt}</figcaption>
        </figure>
      </div>
    </details>
  );
}
