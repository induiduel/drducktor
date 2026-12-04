/**
 * Tahmin Yarışı masası: soru kartı, sayı kutusu, kim tahmin etti (değerler gizli); açılışta sayı doğrusu animasyonu
 * (tahminler sırayla yerine kayar, doğru cevap iğne gibi iner) ve yakınlık sırası. Kurallar motor/yakin.ts.
 */
import React, { useEffect, useState } from 'react';
import { Check, Send, Sparkles } from 'lucide-react';
import type { OdaGorunum } from '../../../services/masa/tipler';
import type { YakinGorunum } from '../../../services/masa/motor/yakin';
import { masa } from '../../../services/masa/istemci';
import { sesCal, titret } from '../ortak';
import { Avatar } from '../kabukOrtak';
import { PuanSirasi, SureCubuk, useAd, useKalanMs } from '../yeniOrtak';

const RENK = ['#06d6a0', '#118ab2', '#ef476f', '#ffd166', '#8338ec', '#fb8500', '#3a86ff', '#ff006e', '#8ac926', '#adb5bd'];
const sayiYaz = (n: number) => n.toLocaleString('tr-TR', { maximumFractionDigits: 2 });

/** Kullanıcı sayısı: virgül ondalıktır; nokta yalnız ardından tam 3 rakamlı öbekler geliyorsa binlik ayırıcıdır ("1.500" → 1500, "1.5" → 1,5) */
function sayiOku(ham: string): number {
  const s = ham.replace(/\s/g, '');
  if (!s) return NaN;
  if (s.includes(',')) return Number(s.replace(/\./g, '').replace(',', '.'));
  if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) return Number(s.replace(/\./g, ''));
  return Number(s);
}

export default function YakinMasa({ oda }: { oda: OdaGorunum }) {
  const g = (oda.oyun as unknown as YakinGorunum | undefined)?.tur === 'yakin' ? (oda.oyun as unknown as YakinGorunum) : null;
  if (!g) return null;
  return <Masa oda={oda} g={g} />;
}

function Masa({ oda, g }: { oda: OdaGorunum; g: YakinGorunum }) {
  const { oy, ad } = useAd(oda);
  const kalan = useKalanMs(g.bitis);
  const oyuncu = g.oyuncular.includes(oda.ben);
  const [sayi, setSayi] = useState('');
  const kilit = g.asama !== 'soru' || !oyuncu || g.benim !== null || oda.durdu;

  useEffect(() => { setSayi(''); }, [g.no]);
  useEffect(() => masa.olayDinle((olaylar, yeni) => {
    for (const o of olaylar) {
      if (o.t === 'acildi') { const y = yeni.oyun as unknown as YakinGorunum; const k = y.siralama?.find((s) => s.o === oda.ben)?.kazanc || 0; sesCal(k > 0 ? 'kazan' : 'hata'); if (k > 0) titret(20); }
      else if (o.t === 'yeniSoru') sesCal('dagit');
      else if (o.t === 'cevapladi' && o.o !== oda.ben) sesCal('tas');
    }
  }), [oda.ben]);

  const gonder = (e: React.FormEvent) => {
    e.preventDefault();
    const n = sayiOku(sayi);
    if (!sayi.trim() || !Number.isFinite(n) || kilit) return;
    masa.hamle({ t: 'tahmin', n });
  };
  const renk = (o: string) => RENK[Math.max(0, g.oyuncular.indexOf(o)) % RENK.length];

  return (
    <div className="yo yk">
      <header className="yo-ust">
        <span className={`yo-no${g.final ? ' is-final' : ''}`}>{g.final ? <><Sparkles size={14} aria-hidden="true" /> Son soru · ×2</> : `Soru ${g.no}/${g.toplam}`}</span>
        {g.birim && <span className="yo-etiket">{g.birim}</span>}
      </header>
      {g.asama !== 'bitti' && <SureCubuk kalanMs={kalan} sure={g.sure} etiket={g.asama === 'acik' ? 'Sonraki' : undefined} />}

      <section className="yo-kart" aria-live="polite">
        <h2 className="yo-soru">{g.soru}</h2>
        {g.asama === 'soru' ? (
          <>
            <form className="yk-sayi" onSubmit={gonder}>
              <input className="mk-giris" inputMode="decimal" value={g.benim !== null ? sayiYaz(g.benim) : sayi} disabled={kilit} autoComplete="off"
                placeholder="Tahminin" aria-label={`Sayı tahmini (${g.birim})`} onChange={(e) => setSayi(e.target.value.replace(/[^0-9.,-]/g, ''))} />
              {g.birim && <span className="yk-birim">{g.birim}</span>}
              <button type="submit" className="mk-dugme mk-dugme--birincil" disabled={kilit || !sayi.trim()} aria-label="Tahmini gönder"><Send size={18} aria-hidden="true" /></button>
            </form>
            <p className="yo-durum">{g.benim !== null ? `Tahminin gönderildi. ` : ''}{g.cevapladi.length}/{g.oyuncular.length} kişi tahmin etti.</p>
          </>
        ) : g.dogru !== null && g.siralama && <Dogru g={g} renk={renk} ad={ad} oy={oy} />}
      </section>

      <PuanSirasi oda={oda} puan={g.puan} oyuncular={g.oyuncular}
        ek={(o) => (g.asama === 'soru' ? (g.cevapladi.includes(o) ? <Check size={14} aria-label="tahmin etti" /> : null) : g.siralama?.find((s) => s.o === o)?.kazanc ? <em className="yo-arti">+{g.siralama.find((s) => s.o === o)!.kazanc}</em> : null)} />
    </div>
  );
}

/** Sayı doğrusu: tahminler yakından uzağa sırayla iner, doğru cevap işaretlenir */
function Dogru({ g, renk, ad, oy }: { g: YakinGorunum; renk: (o: string) => string; ad: (id: string) => string; oy: Record<string, { ad: string; bot?: boolean; foto?: string }> }) {
  const dogru = g.dogru!;
  const l = g.siralama!;
  const degerler = [dogru, ...l.map((s) => s.n)];
  let min = Math.min(...degerler), max = Math.max(...degerler);
  if (min === max) { min -= 1; max += 1; }
  const pay = (max - min) * 0.08;
  min -= pay; max += pay;
  const x = (n: number) => ((n - min) / (max - min)) * 100;
  return (
    <>
      <div className="yk-dogru-yazi">Doğru cevap: <b>{sayiYaz(dogru)}</b> {g.birim}</div>
      <div className="yk-cizgi" role="img" aria-label={`Sayı doğrusu: doğru ${sayiYaz(dogru)}; ${l.map((s) => `${ad(s.o)} ${sayiYaz(s.n)}`).join(', ')}`}>
        <i className="yk-eksen" />
        <span className="yk-igne" style={{ left: `${x(dogru)}%` }}><i className="yk-igne-ok"><Check size={12} strokeWidth={3} aria-label="Doğru cevap" /></i></span>
        {[...l].reverse().map((s, i) => (
          <span key={s.o} className="yk-nokta" style={{ left: `${x(s.n)}%`, background: renk(s.o), animationDelay: `${(l.length - 1 - i) * 0.25 + 0.3}s`, top: `${8 + ((l.length - 1 - i) % 3) * 16}px` }} title={`${ad(s.o)}: ${sayiYaz(s.n)}`}>
            {(oy[s.o]?.ad || '?').slice(0, 1).toLocaleUpperCase('tr-TR')}
          </span>
        ))}
      </div>
      <ol className="yk-sira">
        {l.map((s, i) => (
          <li key={s.o} style={{ animationDelay: `${i * 0.12 + 0.4}s` }}>
            <i style={{ background: renk(s.o) }}>{i + 1}</i>
            <Avatar ad={oy[s.o]?.ad || '?'} id={s.o} bot={oy[s.o]?.bot} boy={22} />
            <span className="yk-ad">{ad(s.o)}</span><b>{sayiYaz(s.n)}</b>
            <small>{s.fark === 0 ? 'tam isabet!' : `${sayiYaz(s.fark)} fark`}</small>
            {s.kazanc > 0 && <em className="yo-arti">+{s.kazanc}</em>}
          </li>
        ))}
        {!l.length && <li>Kimse tahmin etmedi.</li>}
      </ol>
    </>
  );
}
