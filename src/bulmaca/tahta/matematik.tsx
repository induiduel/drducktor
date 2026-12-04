import React, { useEffect, useState } from 'react';
import { Delete, Lightbulb } from 'lucide-react';
import type { TahtaOzellik } from '../tipler';
import type { MatD, MatH, MatSekil } from '../motor/matematik';
import '../../styles/bulmaca/matematik.css';

const sayi = (v: number | null) => (v == null ? '?' : v < 0 ? `−${-v}` : String(v));

/** Tek örnek şekli: köşelerde sayılar, ortada sonuç */
function Sekil({ bicim, o, soru }: { bicim: MatSekil['bicim']; o: (number | null)[]; soru: boolean }) {
  const merkez = o[o.length - 1];
  const kose = bicim === 'ucgen' ? [[50, 10], [90, 86], [10, 86]] : [[14, 14], [86, 14], [86, 86], [14, 86]];
  const yol = bicim === 'ucgen' ? 'M50 14 L86 82 L14 82 Z' : 'M18 18 H82 V82 H18 Z';
  // üçgende sıra: üst-sol, üst-sağ, alt (sayı dizisi a, b, c) → üst köşe a, sağ alt b, sol alt c
  return (
    <svg className={`bs-mat-sekil${soru ? ' bs-mat-sekil--soru' : ''}`} viewBox="0 0 100 100" role="img"
      aria-label={`${bicim === 'ucgen' ? 'Üçgen' : 'Kare'}: köşeler ${o.slice(0, -1).join(', ')}, ortası ${sayi(merkez)}`}>
      <path d={yol} className="bs-mat-sekil-cizgi" />
      {kose.map(([x, y], k) => (
        <g key={k}>
          <circle cx={x} cy={y} r={12} className="bs-mat-sekil-kose" />
          <text x={x} y={y} className="bs-mat-sekil-yazi">{sayi(o[k])}</text>
        </g>
      ))}
      <text x={50} y={bicim === 'ucgen' ? 62 : 50} className={`bs-mat-sekil-merkez${merkez == null ? ' bs-mat-sekil-merkez--soru' : ''}`}>{sayi(merkez)}</text>
    </svg>
  );
}

/** "3^□" gibi yazımları üst simgeye çevirir */
function usYaz(m: string): React.ReactNode {
  const p = m.split(/(\S+?)\^(\S+)/);
  if (p.length === 1) return m;
  const l: React.ReactNode[] = [];
  for (let i = 0; i < p.length; i += 3) { if (p[i]) l.push(p[i]); if (i + 2 < p.length) l.push(<span key={i}>{p[i + 1]}<sup className="bs-mat-us">{p[i + 2]}</sup></span>); }
  return l;
}

/** Sorudaki □ / ? yerine yazılan cevabı canlı gösterir (üs konumundaysa üst simge olarak) */
function kutuYaz(m: string, giris: string, bitti: boolean): React.ReactNode {
  const p = m.split(/(□|\?)/);
  if (p.length === 1) return usYaz(m);
  return p.map((x, i) => {
    if (x !== '□' && x !== '?') return <React.Fragment key={i}>{usYaz(x.endsWith('^') ? x.slice(0, -1) : x)}</React.Fragment>;
    const us = (p[i - 1] || '').endsWith('^');
    const kutu = <span className={`bs-mat-kutu${giris ? ' is-dolu' : ''}${bitti ? ' is-dogru' : ''}`}>{giris ? giris.replace('-', '−') : x}</span>;
    return us ? <sup key={i} className="bs-mat-us">{kutu}</sup> : <React.Fragment key={i}>{kutu}</React.Fragment>;
  });
}

export default function Tahta({ d, oyna, bitti, ipucu: ipucuH, ipucuSira = 0 }: TahtaOzellik<MatD, MatH>) {
  // İlk ipucu yalnız kuralı gösterir; rakamlar ancak ikinci basışta
  const ipucu = ipucuH && ipucuSira > 0 ? ipucuH : null;
  const [giris, setGiris] = useState('');
  const [salla, setSalla] = useState(0);

  // yeni bulmacada ya da yanlış denemede giriş temizlenir
  useEffect(() => { setGiris(''); }, [d.satirlar, d.sekil]);
  useEffect(() => { if (d.yanlis) { setGiris(''); setSalla((s) => s + 1); } }, [d.yanlis]);

  const ekle = (k: string) => {
    if (bitti) return;
    if (k === 'sil') return setGiris((g) => g.slice(0, -1));
    if (k === '-') return setGiris((g) => (g.startsWith('-') ? g.slice(1) : `-${g}`));
    if (k === 'gir') { if (/^-?\d+$/.test(giris)) oyna({ t: 'cevap', deger: giris }); return; }
    setGiris((g) => (g.replace('-', '').length >= 9 ? g : g === '0' ? k : g === '-0' ? `-${k}` : g + k));
  };

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (bitti || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      const k = e.key;
      if (/^\d$/.test(k)) ekle(k);
      else if (k === 'Backspace') ekle('sil');
      else if (k === '-' || k === 'Subtract') ekle('-');
      else if (k === 'Enter') ekle('gir');
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  });

  const gosterilen = bitti ? (d.giris ?? String(d.cevap)) : giris;
  const ipucuRakam = ipucu ? ipucu.deger.replace('-', '')[giris.replace('-', '').length] ?? null : null;
  const ipucuEksi = !!ipucu && ipucu.deger.startsWith('-') && !giris.startsWith('-');
  const ipucuGir = !!ipucu && giris === ipucu.deger;
  const TUS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '-', '0', 'sil'];

  return (
    <div className={`bs-mat${bitti ? ' bs-mat--bitti' : ''}`}>
      <div className="bs-mat-kart">
        <p className="bs-mat-baslik">{d.baslik}</p>
        {d.sekil && (
          <div className={`bs-mat-sekiller bs-mat-sekiller--${d.sekil.bicim}`}>
            {d.sekil.ornekler.map((o, k) => <Sekil key={k} bicim={d.sekil!.bicim} o={o} soru={k === d.sekil!.ornekler.length - 1} />)}
          </div>
        )}
        {d.satirlar.map((s, k) => (
          <p key={k} className={`bs-mat-satir${k === d.satirlar.length - 1 && d.satirlar.length > 1 ? ' bs-mat-satir--soru' : ''}`}>{k === d.satirlar.length - 1 ? kutuYaz(s, gosterilen, bitti) : usYaz(s)}</p>
        ))}
        {ipucuH && !bitti && <p className="bs-mat-kural" role="status"><Lightbulb size={18} aria-hidden="true" /> {d.kural}{ipucuSira > 0 ? ` · Cevap: ${String(d.cevap).replace('-', '−')}` : ''}</p>}
      </div>

      <div key={salla} className={`bs-mat-ekran${salla ? ' bs-mat-ekran--yanlis' : ''}${bitti ? ' bs-mat-ekran--dogru' : ''}`} aria-live="polite">
        {gosterilen ? gosterilen.replace('-', '−') : <span className="bs-mat-ekran-bos">Cevabın</span>}
        {d.yanlis > 0 && !bitti && <span className="bs-mat-deneme">{d.yanlis} yanlış</span>}
      </div>

      <div className="bs-mat-tuslar">
        {TUS.map((k) => {
          const vurgu = (k === '-' && ipucuEksi) || (!ipucuEksi && ipucuRakam === k) || (k === 'sil' && !!ipucu && !ipucu.deger.startsWith(giris || '\u0000') && !!giris);
          return (
            <button key={k} type="button" disabled={bitti} onClick={() => ekle(k)} aria-label={k === 'sil' ? 'Sil' : k === '-' ? 'İşaret değiştir' : k}
              className={`bs-mat-tus${k === 'sil' || k === '-' ? ' bs-mat-tus--islem' : ''}${vurgu ? ' bs-mat-tus--ipucu' : ''}`}>
              {k === 'sil' ? <Delete size={22} aria-hidden="true" /> : k === '-' ? '±' : k}
            </button>
          );
        })}
        <button type="button" disabled={bitti || !/^-?\d+$/.test(giris)} onClick={() => ekle('gir')}
          aria-label="Cevabı gönder" className={`bs-mat-tus bs-mat-tus--gir${ipucuGir ? ' bs-mat-tus--ipucu' : ''}`}>GİR</button>
      </div>
    </div>
  );
}
