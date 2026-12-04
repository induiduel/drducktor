/**
 * Emoji Bilmece masası: emoji kartı, açılan harf kalıbı, süre, tahmin kutusu, herkese açık yanlış tahminler, bilenler ve puanlar.
 * Kurallar motor/emoji.ts.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Check, Send, Sparkles } from 'lucide-react';
import type { OdaGorunum } from '../../../services/masa/tipler';
import type { EmojiGorunum } from '../../../services/masa/motor/emoji';
import { masa, useMasa } from '../../../services/masa/istemci';
import { sesCal, titret } from '../ortak';
import { PuanSirasi, SureCubuk, useAd, useKalanMs } from '../yeniOrtak';

export default function EmojiMasa({ oda }: { oda: OdaGorunum }) {
  const g = (oda.oyun as unknown as EmojiGorunum | undefined)?.tur === 'emoji' ? (oda.oyun as unknown as EmojiGorunum) : null;
  if (!g) return null;
  return <Masa oda={oda} g={g} />;
}

function Masa({ oda, g }: { oda: OdaGorunum; g: EmojiGorunum }) {
  const { ad } = useAd(oda);
  const { hata } = useMasa();
  const kalan = useKalanMs(g.bitis);
  const oyuncu = g.oyuncular.includes(oda.ben);
  const [yazi, setYazi] = useState('');
  const [yakin, setYakin] = useState(false);
  const [sars, setSars] = useState(0);
  const giris = useRef<HTMLInputElement>(null);
  const akis = useRef<HTMLUListElement>(null);
  const yazabilir = g.asama === 'soru' && oyuncu && !g.bildim && oda.asama === 'oyun' && !oda.durdu;

  useEffect(() => {
    setYazi(''); setYakin(false);
    if (!oyuncu) return;
    const t = setTimeout(() => giris.current?.focus(), 60);
    return () => clearTimeout(t);
  }, [g.no, oyuncu]);
  useEffect(() => masa.olayDinle((olaylar) => {
    for (const o of olaylar) {
      if (o.t === 'bildi') { if (o.o === oda.ben) { sesCal('kazan'); titret(25); } else sesCal('tas'); }
      else if (o.t === 'yakin') { setYakin(true); sesCal('sira'); }
      else if (o.t === 'tahmin' && o.o === oda.ben) setSars((n) => n + 1);
      else if (o.t === 'ipucu') sesCal('dagit');
      else if (o.t === 'yeniSoru') sesCal('dagit');
    }
  }), [oda.ben]);
  useEffect(() => { akis.current?.scrollTo({ top: akis.current.scrollHeight }); }, [g.tahminler.length]);
  const sonHata = useRef(hata?.at ?? 0);
  useEffect(() => { if (hata && hata.at !== sonHata.current) { sonHata.current = hata.at; setSars((n) => n + 1); } }, [hata]);
  useEffect(() => { if (!sars) return; const t = setTimeout(() => setSars(0), 320); return () => clearTimeout(t); }, [sars]);

  const gonder = (e: React.FormEvent) => {
    e.preventDefault();
    const m = yazi.trim();
    if (!m || !yazabilir) return;
    masa.hamle({ t: 'tahmin', metin: m });
    setYazi(''); setYakin(false);
  };
  const bilenler = new Map(g.bilenler.map((b, i) => [b.o, { ...b, sira: i }]));

  return (
    <div className="yo em">
      <header className="yo-ust">
        <span className="yo-no">Bilmece {g.no}/{g.toplam}</span>
        <span className="yo-etiket">{g.kategori}</span>
      </header>
      {g.asama !== 'bitti' && <SureCubuk kalanMs={kalan} sure={g.sure} etiket={g.asama === 'acik' ? 'Sonraki' : undefined} />}

      <section className="yo-kart em-kart" aria-live="polite">
        <p className="em-emoji" role="img" aria-label={`Emoji bilmece: ${g.emoji}`} key={g.no}>{g.emoji}</p>
        <p className={`em-kalip${g.cevap ? ' is-acik' : ''}`} aria-label={g.cevap ? `Cevap: ${g.cevap}` : `İpucu: ${g.ipucu.replace(/_/g, ' boş ')}`}>
          {[...(g.cevap ?? g.ipucu)].map((h, i) => (h === ' ' ? <span key={i} className="em-bosluk" /> : <span key={i} className={h === '_' ? 'em-harf is-gizli' : 'em-harf'}>{h === '_' ? '' : h.toLocaleUpperCase('tr-TR')}</span>))}
        </p>
        {g.asama === 'acik' && <p className="yo-durum">{g.bilenler.length ? `${g.bilenler.length} kişi bildi.` : 'Kimse bilemedi!'}</p>}
        {g.bildim && g.asama === 'soru' && <p className="yo-durum is-iyi"><Check size={16} aria-hidden="true" /> Bildin! +{bilenler.get(oda.ben)?.puan}. Ötekileri bekle.</p>}
      </section>

      {yazabilir && (
        <form className={`yo-yaz${sars ? ' is-sars' : ''}`} onSubmit={gonder}>
          <input ref={giris} className="mk-giris" value={yazi} onChange={(e) => setYazi(e.target.value)} maxLength={80} placeholder="Tahminin…" aria-label="Tahmin" autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="send" />
          <button type="submit" className="mk-dugme mk-dugme--birincil" disabled={!yazi.trim()} aria-label="Tahmini gönder"><Send size={18} aria-hidden="true" /></button>
        </form>
      )}
      {yakin && yazabilir && <p className="yo-not is-yakin" role="status"><Sparkles size={14} aria-hidden="true" /> Çok yakın!</p>}

      {g.tahminler.length > 0 && (
        <ul className="em-tahminler" ref={akis} aria-label="Tahminler">
          {g.tahminler.map((t, i) => <li key={i}><span>{ad(t.o)}</span>{t.metin}</li>)}
        </ul>
      )}

      <PuanSirasi oda={oda} puan={g.puan} oyuncular={g.oyuncular} vurgu={(o) => bilenler.has(o)}
        ek={(o) => (bilenler.has(o) ? <em className="yo-arti">{bilenler.get(o)!.sira === 0 ? '★ ' : ''}+{bilenler.get(o)!.puan}</em> : null)} />
    </div>
  );
}
