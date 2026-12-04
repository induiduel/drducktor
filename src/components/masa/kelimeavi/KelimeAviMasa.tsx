/**
 * Kelime Bulmaca masası: harf ızgarası (dokun ya da parmağını sürükle; komşu kareler, çapraz dahil), yazarak da gönderilebilir,
 * bulduğun kelimeler, ötekilerin kelime sayısı; tur sonunda herkesin listesi (ortak kelimeler işaretli) ve kaçan kelimeler.
 * Kurallar motor/kelimeAvi.ts.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Delete, Send } from 'lucide-react';
import type { OdaGorunum } from '../../../services/masa/tipler';
import type { AvGorunum } from '../../../services/masa/motor/kelimeAvi';
import { masa, useMasa } from '../../../services/masa/istemci';
import { sesCal, titret } from '../ortak';
import { PuanSirasi, SureCubuk, useAd, useKalanMs } from '../yeniOrtak';

const komsu = (b: number, i: number, j: number) => i !== j && Math.abs(Math.floor(i / b) - Math.floor(j / b)) <= 1 && Math.abs((i % b) - (j % b)) <= 1;
const puanOf = (w: string) => { const n = [...w].length; return n <= 4 ? 1 : n === 5 ? 2 : n === 6 ? 3 : n === 7 ? 5 : 11; };

export default function KelimeAviMasa({ oda }: { oda: OdaGorunum }) {
  const g = (oda.oyun as unknown as AvGorunum | undefined)?.tur === 'kelimeavi' ? (oda.oyun as unknown as AvGorunum) : null;
  if (!g) return null;
  return <Masa oda={oda} g={g} />;
}

function Masa({ oda, g }: { oda: OdaGorunum; g: AvGorunum }) {
  const { ad } = useAd(oda);
  const { hata } = useMasa();
  const kalan = useKalanMs(g.bitis);
  const oyuncu = g.oyuncular.includes(oda.ben);
  const oyunda = g.asama === 'oyun' && oyuncu && oda.asama === 'oyun' && !oda.durdu;
  const [yol, setYol] = useState<number[]>([]);
  const [yazi, setYazi] = useState('');
  const [sars, setSars] = useState(0);
  const [red, setRed] = useState('');
  const [son, setSon] = useState<{ w: string; puan: number } | null>(null);
  const surukle = useRef(false);
  const izgara = useRef<HTMLDivElement>(null);

  useEffect(() => { setYol([]); setYazi(''); setSon(null); setRed(''); }, [g.tur_, g.izgara.join('')]);
  useEffect(() => masa.olayDinle((olaylar) => {
    for (const o of olaylar) {
      if (o.t === 'kelimem') { sesCal('kazan'); titret(15); setSon({ w: String(o.kelime), puan: Number(o.puan) }); setRed(''); }
      else if (o.t === 'acildi') sesCal('dagit');
      else if (o.t === 'yeniTur') sesCal('dagit');
    }
  }), []);
  const sonHata = useRef(hata?.at ?? 0);
  useEffect(() => { if (hata && hata.at !== sonHata.current) { sonHata.current = hata.at; setSars((n) => n + 1); setRed(hata.mesaj); setSon(null); titret(30); } }, [hata]);
  useEffect(() => { if (!sars) return; const t = setTimeout(() => setSars(0), 320); return () => clearTimeout(t); }, [sars]);

  const kelime = yazi || yol.map((i) => g.izgara[i]).join('');
  const ekle = (i: number) => {
    if (!oyunda) return;
    setYazi('');
    setYol((y) => {
      if (y[y.length - 1] === i) return y.slice(0, -1); // son kareye yeniden dokun: geri al
      if (y.includes(i)) return y;
      if (y.length && !komsu(g.boyut, y[y.length - 1], i)) return [i]; // komşu değil: yeniden başla
      return [...y, i];
    });
  };
  const gonder = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!oyunda || [...kelime].length < 3) return;
    if (g.benim.some((k) => k.w === kelime.toLocaleLowerCase('tr-TR'))) { setSars((n) => n + 1); setRed(`“${kelime.toLocaleLowerCase('tr-TR')}” zaten listende.`); setSon(null); setYol([]); setYazi(''); return; }
    masa.hamle({ t: 'kelime', kelime });
    setYol([]); setYazi('');
  };
  // Parmakla sürükleme: üstünden geçilen kare eklenir, bırakınca gönderilir
  const hucre = (e: React.PointerEvent) => {
    const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
    const i = el?.closest<HTMLElement>('[data-i]')?.dataset.i;
    return i === undefined ? null : Number(i);
  };
  const bas = useRef<number | null>(null);
  const basla = (e: React.PointerEvent) => {
    if (!oyunda || (e.pointerType === 'mouse' && e.button !== 0)) return;
    surukle.current = false;
    bas.current = hucre(e);
    (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
  };
  const gezin = (e: React.PointerEvent) => {
    if (!oyunda || bas.current === null) return;
    const i = hucre(e);
    if (i === null || i === bas.current && !surukle.current) return;
    if (!surukle.current) {
      if (!komsu(g.boyut, bas.current, i)) return;
      surukle.current = true;
      setYazi(''); setYol([bas.current, i]);
      return;
    }
    setYol((y) => (!y.length || y.includes(i) || !komsu(g.boyut, y[y.length - 1], i) ? y : [...y, i]));
  };
  const birak = () => { bas.current = null; if (surukle.current) { setTimeout(() => { surukle.current = false; gonderRef.current(); }, 0); } };
  const gonderRef = useRef(gonder);
  gonderRef.current = gonder;

  const ozel = new Set(yol);
  const yazilan = yazi.toLocaleLowerCase('tr-TR');

  return (
    <div className="yo av">
      <header className="yo-ust">
        <span className="yo-no">Tur {g.tur_}/{g.turSayisi}</span>
        <span className="yo-etiket">{g.boyut}×{g.boyut}{g.tekil ? ' · ortak kelime 0' : ''}</span>
      </header>
      {g.asama !== 'bitti' && <SureCubuk kalanMs={kalan} sure={g.sure} etiket={g.asama === 'acik' ? 'Sonraki tur' : undefined} />}

      <div className={`av-izgara is-${g.boyut}${oyunda ? '' : ' is-kilit'}`} ref={izgara} role="grid" aria-label="Harf ızgarası"
        onPointerDown={basla} onPointerMove={gezin} onPointerUp={birak} onPointerCancel={() => { surukle.current = false; bas.current = null; }}>
        {g.izgara.map((h, i) => (
          <button key={i} type="button" data-i={i} className={`av-harf${ozel.has(i) ? ' is-secili' : ''}${yol[yol.length - 1] === i ? ' is-son' : ''}`}
            disabled={!oyunda} onClick={() => { if (!surukle.current) ekle(i); }} aria-label={`${h.toLocaleUpperCase('tr-TR')}, satır ${Math.floor(i / g.boyut) + 1} sütun ${(i % g.boyut) + 1}`} aria-pressed={ozel.has(i)}>
            {h.toLocaleUpperCase('tr-TR')}
          </button>
        ))}
      </div>

      {oyunda && (
        <form className={`yo-yaz${sars ? ' is-sars' : ''}`} onSubmit={gonder}>
          <input className="mk-giris av-giris" value={yazi ? yazi : kelime.toLocaleUpperCase('tr-TR')} onChange={(e) => { setYol([]); setYazi(e.target.value.replace(/\s/g, '').toLocaleUpperCase('tr-TR')); }}
            maxLength={25} placeholder="Kareye dokun ya da yaz" aria-label="Kelime" autoComplete="off" autoCapitalize="characters" spellCheck={false} enterKeyHint="send" />
          <button type="button" className="mk-dugme" aria-label="Temizle" disabled={!kelime} onClick={() => { setYol([]); setYazi(''); }}><Delete size={18} aria-hidden="true" /></button>
          <button type="submit" className="mk-dugme mk-dugme--birincil" aria-label="Kelimeyi gönder" disabled={[...kelime].length < 3}><Send size={18} aria-hidden="true" /></button>
        </form>
      )}
      {oyunda && son && <p className="yo-not is-iyi" role="status">“{son.w}” listene girdi (+{son.puan}{g.tekil ? ', başkası da bulmazsa' : ''}).</p>}
      {oyunda && <p className={`yo-not av-red${red ? ' is-red' : ''}`} role="status">{red}</p>}
      {oyunda && yazilan && [...yazilan].length >= 3 && <p className="yo-not">{[...yazilan].length} harf · {puanOf(yazilan)} puan</p>}

      {g.asama === 'oyun' ? (
        <section className="av-listem" aria-label="Bulduğun kelimeler">
          <h3>Bulduğun kelimeler ({g.benim.length})</h3>
          <ul>{[...g.benim].reverse().map((k) => <li key={k.w}>{k.w}<small>{k.puan}</small></li>)}</ul>
          {!g.benim.length && <p className="yo-not">Henüz yok. Komşu harflerden en az 3 harfli kelime kur.</p>}
        </section>
      ) : g.acilis && (
        <section className="av-acilis" aria-label="Tur sonucu">
          {g.oyuncular.map((o) => (
            <div key={o} className={`av-oyuncu${o === oda.ben ? ' is-ben' : ''}`}>
              <h3>{ad(o)} <em className="yo-arti">+{g.turKazanc?.[o] || 0}</em></h3>
              <ul>{(g.acilis![o] || []).map((k) => <li key={k.w} className={k.ortak ? 'is-ortak' : ''} title={k.ortak ? 'Başka oyuncu da buldu' : undefined}>{k.w}<small>{k.puan}</small></li>)}</ul>
              {!(g.acilis![o] || []).length && <p className="yo-not">Kelime yok.</p>}
            </div>
          ))}
          {!!g.kacan?.length && <div className="av-kacan"><h3>Kimsenin bulamadıkları</h3><p>{g.kacan.join(' · ')}</p></div>}
        </section>
      )}

      <PuanSirasi oda={oda} puan={g.puan} oyuncular={g.oyuncular}
        ek={(o) => (g.asama === 'oyun' ? <small className="yo-ek">{g.sayi[o] || 0} kelime</small> : g.turKazanc ? <em className="yo-arti">+{g.turKazanc[o] || 0}</em> : null)} />
    </div>
  );
}
