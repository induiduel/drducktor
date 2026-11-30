/**
 * Harita Hâkimi masası: altıgen harita (SVG), oyuncu rengi + şekli (renk körlüğü için ●▲■◆), kaleler ve canları,
 * sırası olana seçilebilir/saldırılabilir bölgeler (tıkla ya da Tab+Enter), alt panelde evreye göre soru / bilgi.
 * Kurallar motor/harita.ts.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Castle, Check, Heart, Send, Swords } from 'lucide-react';
import type { HaritaGorunum, OdaGorunum } from '../../../services/masa/tipler';
import { masa } from '../../../services/masa/istemci';
import { sesCal, titret } from '../ortak';
import { sadeAd } from '../kabukOrtak';
import { useOyunAyar } from '../../../oyunlar/ayarlar';
import { anlat } from '../../../ses/anlatici';
import '../../../styles/masa/harita.css';

const RENK = ['#e63946', '#3a86ff', '#f4b400', '#2a9d8f'];
const SEKIL = ['●', '▲', '■', '◆'];
const HARF = ['A', 'B', 'C', 'D'];
const R = 30; // altıgen yarıçapı
const W = Math.sqrt(3) * R;

export default function HaritaMasa({ oda }: { oda: OdaGorunum }) {
  const g = oda.oyun?.tur === 'harita' ? (oda.oyun as HaritaGorunum) : null;
  if (!g) return null;
  return <Masa oda={oda} g={g} />;
}

function useKalan(bitis: number) {
  const [simdi, setSimdi] = useState(() => masa.sunucuSaat());
  useEffect(() => { const t = setInterval(() => setSimdi(masa.sunucuSaat()), 250); return () => clearInterval(t); }, [bitis]);
  return Math.max(0, Math.ceil((bitis - simdi) / 1000));
}

function Masa({ oda, g }: { oda: OdaGorunum; g: HaritaGorunum }) {
  const ayar = useOyunAyar('harita');
  const kalan = useKalan(g.bitis);
  const no = useMemo(() => Object.fromEntries(g.oyuncular.map((o, i) => [o, i])), [g.oyuncular]);
  const ad = (id?: string | null) => (id ? sadeAd(oda.oyuncular.find((o) => o.id === id)?.ad || '?') : '');
  const ben = oda.ben;

  useEffect(() => masa.olayDinle((olaylar) => {
    for (const o of olaylar) {
      const ANL: Record<string, string> = { fethetti: 'harita.fetih', kaleVuruldu: 'harita.kale', savundu: 'harita.savundu', elendi: 'harita.elendi', esitlik: 'harita.esitlik', yeniSoru: 'harita.yayilma' };
      if (ANL[o.t]) void anlat(ANL[o.t], 1500);
      if ((o.t === 'secSira' || o.t === 'siraSaldiri') && o.o === ben) void anlat(o.t === 'secSira' ? 'harita.bolge_sec' : 'harita.saldir', 6000);
      if (o.t === 'fethetti' || o.t === 'kaleVuruldu') { sesCal(o.o === ben ? 'kazan' : 'ceza'); if (o.o !== ben) titret([20, 40, 20]); }
      else if (o.t === 'savundu') sesCal(o.o === ben ? 'kazan' : 'hata');
      else if (o.t === 'elendi') sesCal(o.o === ben ? 'kaybet' : 'kazan');
      else if (o.t === 'bolgeAldi') sesCal('tas');
      else if ((o.t === 'secSira' || o.t === 'siraSaldiri') && o.o === ben) { sesCal('sira'); titret(15); }
    }
  }), [ben]);
  useEffect(() => { if (ayar.tikirti && g.soru && g.soru.kimler.includes(ben) && !g.soru.benim && kalan > 0 && kalan <= 3) sesCal('tas'); }, [kalan]); // eslint-disable-line react-hooks/exhaustive-deps

  const tiklanir = new Set([...g.secilebilir, ...g.hedefler]);
  const tikla = (i: number) => {
    if (g.secilebilir.includes(i)) masa.hamle({ t: 'sec', hucre: i });
    else if (g.hedefler.includes(i)) masa.hamle({ t: 'saldir', hucre: i });
  };
  const merkez = (i: number) => {
    const x = i % g.sutun, y = Math.floor(i / g.sutun);
    return { cx: W / 2 + x * W + (y % 2 ? W / 2 : 0) + 4, cy: R + y * R * 1.5 + 4 };
  };
  const genislik = g.sutun * W + W / 2 + 8, yukseklik = R * 2 + (g.satir - 1) * R * 1.5 + 8;
  const yol = (cx: number, cy: number, r = R - 1.5) => Array.from({ length: 6 }, (_, k) => { const a = (Math.PI / 3) * k - Math.PI / 2; return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`; }).join(' ');

  const istem = g.asama === 'sec' ? (g.sira === ben ? 'Toprağına komşu bir boş bölge seç.' : `${ad(g.sira)} bölge seçiyor…`)
    : g.asama === 'hedef' ? (g.sira === ben ? 'Saldıracağın komşu düşman bölgesini seç.' : `${ad(g.sira)} saldıracak bölgeyi seçiyor…`)
    : g.asama === 'yayilma' ? 'Yayılma sorusu: en yakın tahmin en çok bölgeyi alır.'
    : g.asama === 'duello' ? `${ad(g.hedef?.saldiran)} ⚔ ${ad(g.hedef?.savunan)}` : g.asama === 'esitlik' ? 'İkisi de bildi: eşitlik sorusu!'
    : g.asama === 'sonuc' ? g.son?.metin || '' : 'Oyun bitti.';

  return (
    <div className="hh">
      <header className="hh-ust">
        <span className="hh-evre">{g.savasta ? <><Swords size={16} /> Savaş {g.savasTur}/{g.savasToplam}</> : 'Yayılma'}</span>
        <p className="hh-istem" aria-live="polite">{istem}</p>
        {g.asama !== 'bitti' && <span className={`hh-sn${kalan <= 5 ? ' is-az' : ''}`} role="timer" aria-label={`${kalan} saniye`}>{kalan}</span>}
      </header>

      <div className="hh-govde">
        <svg className="hh-harita" viewBox={`0 0 ${genislik} ${yukseklik}`} role="group" aria-label="Harita">
          {g.hucreler.map((h, i) => {
            const { cx, cy } = merkez(i);
            const k = h.sahip ? no[h.sahip] : -1;
            const t = tiklanir.has(i);
            const hedefte = g.hedef?.hucre === i;
            return (
              <g key={i} className={`hh-hucre${t ? ' is-tik' : ''}${hedefte ? ' is-hedef' : ''}${g.son?.hucre === i && g.asama === 'sonuc' ? ' is-son' : ''}`}
                role={t ? 'button' : 'img'} tabIndex={t ? 0 : -1}
                aria-label={`${i + 1}. bölge: ${h.sahip ? `${ad(h.sahip)}${h.kale ? ' kalesi' : ''}, ${h.deger} puan` : 'boş'}${t ? (g.hedefler.includes(i) ? ' — saldır' : ' — seç') : ''}`}
                onClick={() => t && tikla(i)} onKeyDown={(e) => { if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tikla(i); } }}>
                <polygon points={yol(cx, cy)} fill={k >= 0 ? RENK[k] : 'var(--hh-bos)'} />
                {k >= 0 && !h.kale && <text x={cx} y={cy - 4} className="hh-sekil">{SEKIL[k]}</text>}
                {k >= 0 && !h.kale && ayar.degerler && <text x={cx} y={cy + 13} className="hh-deger">{h.deger}</text>}
                {h.kale && k >= 0 && (
                  <g transform={`translate(${cx - 10} ${cy - 15})`}>
                    <Castle size={20} color="#fff" strokeWidth={2.4} />
                    <text x="10" y="32" className="hh-can">{'♥'.repeat(Math.max(0, g.can[h.sahip!] || 0))}</text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>

        <aside className="hh-yan">
          <ol className="hh-oyuncular" aria-label="Puan durumu">
            {[...g.oyuncular].sort((a, b) => (g.puan[b] || 0) - (g.puan[a] || 0)).map((o) => (
              <li key={o} className={`${o === ben ? 'is-ben' : ''}${g.elenen.includes(o) ? ' is-elendi' : ''}${g.sira === o && ['sec', 'hedef'].includes(g.asama) ? ' is-sira' : ''}`}>
                <i style={{ background: RENK[no[o]] }} aria-hidden="true">{SEKIL[no[o]]}</i>
                <span>{ad(o)}</span>
                <small><Heart size={11} aria-hidden="true" /> {g.can[o] || 0}</small>
                <b>{g.puan[o] || 0}</b>
              </li>
            ))}
          </ol>
          {g.asama === 'sec' && g.kuyruk.length > 0 && <p className="hh-kuyruk">Seçim sırası: {g.kuyruk.map(ad).join(' → ')}</p>}
        </aside>
      </div>

      {g.asama === 'sec' && g.son?.dogru != null && g.son.cevaplar && (
        <p className="hh-sonuc-satir" aria-live="polite">
          {g.son.metin} · en yakın <b>{ad(g.son.kazanan)}</b> · {Object.entries(g.son.cevaplar).map(([o, c]) => `${ad(o)}: ${c.n !== undefined ? c.n.toLocaleString('tr-TR') : '—'}`).join(' · ')}
        </p>
      )}
      {g.soru && <SoruPanel g={g} ben={ben} ad={ad} />}
      {!g.soru && g.asama === 'sonuc' && g.son?.cevaplar && <SonucPanel g={g} ad={ad} />}
    </div>
  );
}

function SoruPanel({ g, ben, ad }: { g: HaritaGorunum; ben: string; ad: (id?: string | null) => string }) {
  const q = g.soru!;
  const benimSiram = q.kimler.includes(ben);
  const [sayi, setSayi] = useState('');
  useEffect(() => setSayi(''), [q.metin]);
  const gonderSayi = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(sayi.replace(/\./g, '').replace(',', '.'));
    if (sayi.trim() && Number.isFinite(n)) masa.hamle({ t: 'cevap', n });
  };
  return (
    <section className="hh-soru">
      <small className="hh-kat">{q.kategori}{q.tip === 'n' ? ' · sayısal' : ''} · {benimSiram ? 'sen cevaplıyorsun' : `cevaplayan: ${q.kimler.map(ad).join(', ')}`}</small>
      <h2>{q.metin}</h2>
      {q.tip === 'c' && q.siklar ? (
        <div className="bd-siklar" role="radiogroup" aria-label="Şıklar">
          {q.siklar.map((s, i) => (
            <button key={i} type="button" role="radio" aria-checked={q.benim?.i === i} disabled={!benimSiram || !!q.benim} className={`bd-sik${q.benim?.i === i ? ' is-secili' : ''}`} onClick={() => masa.hamle({ t: 'cevap', i })}>
              <i className="bd-harf">{HARF[i]}</i><span>{s}</span>
            </button>
          ))}
        </div>
      ) : benimSiram ? (
        <form className="bd-sayi" onSubmit={gonderSayi}>
          <input className="mk-giris" inputMode="decimal" value={q.benim?.n !== undefined ? String(q.benim.n) : sayi} disabled={!!q.benim} placeholder="Tahminin" aria-label="Sayı tahmini" autoComplete="off"
            onChange={(e) => setSayi(e.target.value.replace(/[^0-9.,-]/g, ''))} />
          {q.birim && <span className="bd-birim">{q.birim}</span>}
          <button type="submit" className="mk-dugme is-ana" disabled={!!q.benim || !sayi.trim()}><Send size={18} /> Gönder</button>
        </form>
      ) : null}
      <p className="bd-durum" role="status">{q.benim ? <><Check size={14} /> Cevabın gönderildi. </> : null}{q.cevapladi.length}/{q.kimler.length} cevapladı</p>
    </section>
  );
}

function SonucPanel({ g, ad }: { g: HaritaGorunum; ad: (id?: string | null) => string }) {
  const s = g.son!;
  return (
    <section className="hh-soru is-sonuc" aria-live="polite">
      <h2>{s.kazanan ? `${ad(s.kazanan)} kazandı` : 'Sonuç'}</h2>
      <p>{s.metin}</p>
      <ul className="hh-cevaplar">
        {Object.entries(s.cevaplar || {}).map(([o, c]) => <li key={o}><b>{ad(o)}</b>: {c.i !== undefined ? HARF[c.i] : c.n !== undefined ? c.n.toLocaleString('tr-TR') : '—'}{c.i !== undefined && s.dogru === c.i ? ' ✓' : ''}</li>)}
      </ul>
    </section>
  );
}
