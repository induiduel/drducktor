/**
 * Harita Savaşı masası: gerçek il sınırlarıyla Türkiye haritası (SVG, 81 il; yollar ayrı parça olarak gecikmeli yüklenir).
 * - Oyun alanı yakınlaştırılır; alan dışı iller soluk bağlam olarak çizilir.
 * - Sahip rengi + şekli (renk körlüğü için ●▲■◆), kale ve canları, büyükşehir yıldızı, değer, il adı (ayar).
 * - Sırası olana: seçilebilir (kesikli), saldırılabilir (kırmızı), tahkim edilebilir (yeşil) iller; tıkla ya da Tab+Enter.
 * - Saldırıda hedefe ok, kuşatma sayısı ve %50 jokeri; bölge bonusu şeritte.
 * Kurallar motor/harita.ts.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Castle, Check, Divide, Heart, Send, Shield, Star, Swords } from 'lucide-react';
import type { HaritaGorunum, OdaGorunum } from '../../../services/masa/tipler';
import { masa } from '../../../services/masa/istemci';
import { IL } from '../../../services/masa/motor/harita';
import { sesCal, titret } from '../ortak';
import { sadeAd } from '../kabukOrtak';
import { useOyunAyar } from '../../../oyunlar/ayarlar';
import { anlat } from '../../../ses/anlatici';
import '../../../styles/masa/harita.css';

const RENK = ['#e63946', '#3a86ff', '#f4b400', '#2a9d8f'];
const SEKIL = ['●', '▲', '■', '◆'];
const HARF = ['A', 'B', 'C', 'D'];
const BUYUK_NUFUS = 1_500_000;

type Yollar = Record<string, string>;
type Kutu = { x0: number; y0: number; x1: number; y1: number };
let yolSoz: Promise<{ yol: Yollar; kutu: Record<string, Kutu> }> | null = null;
/** İl yolları (~43 kB sıkıştırılmış) yalnız Harita açılınca yüklenir; sınır kutuları bir kez hesaplanır */
function yollariYukle() {
  return (yolSoz ||= import('./turkiyeYollar.json').then((m) => {
    const yol = (m.default || m) as Yollar;
    const kutu: Record<string, Kutu> = {};
    for (const [p, d] of Object.entries(yol)) {
      const k = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
      for (const s of d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)) { const x = +s[1], y = +s[2]; if (x < k.x0) k.x0 = x; if (x > k.x1) k.x1 = x; if (y < k.y0) k.y0 = y; if (y > k.y1) k.y1 = y; }
      kutu[p] = k;
    }
    return { yol, kutu };
  }));
}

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
  const [veri, setVeri] = useState<Awaited<ReturnType<typeof yollariYukle>> | null>(null);
  const [odak, setOdak] = useState<number | null>(null);
  useEffect(() => { let canli = true; void yollariYukle().then((v) => { if (canli) setVeri(v); }); return () => { canli = false; }; }, []);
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
      else if (o.t === 'bolgeBonus') sesCal(o.o === ben ? 'kazan' : 'tas');
      else if (o.t === 'bolgeAldi' || o.t === 'tahkim') sesCal('tas');
      else if ((o.t === 'secSira' || o.t === 'siraSaldiri') && o.o === ben) { sesCal('sira'); titret(15); }
    }
  }), [ben]);
  useEffect(() => { if (ayar.tikirti && g.soru && g.soru.kimler.includes(ben) && !g.soru.benim && kalan > 0 && kalan <= 3) sesCal('tas'); }, [kalan]); // eslint-disable-line react-hooks/exhaustive-deps

  // Görünüm kutusu: oyun alanının sınırları + pay
  const kutu = useMemo(() => {
    if (!veri) return '0 0 1040 600';
    const k = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    for (const p of g.alan) { const b = veri.kutu[p]; if (!b) continue; k.x0 = Math.min(k.x0, b.x0); k.y0 = Math.min(k.y0, b.y0); k.x1 = Math.max(k.x1, b.x1); k.y1 = Math.max(k.y1, b.y1); }
    const pay = Math.max(k.x1 - k.x0, k.y1 - k.y0) * 0.04;
    return `${(k.x0 - pay).toFixed(0)} ${(k.y0 - pay).toFixed(0)} ${(k.x1 - k.x0 + 2 * pay).toFixed(0)} ${(k.y1 - k.y0 + 2 * pay).toFixed(0)}`;
  }, [veri, g.alan]);
  const olcek = useMemo(() => { const [, , w] = kutu.split(' ').map(Number); return w / 1040; }, [kutu]);

  const sec = new Set(g.secilebilir), hed = new Set(g.hedefler), tah = new Set(g.tahkimler);
  const tikla = (i: number) => {
    if (sec.has(i)) masa.hamle({ t: 'sec', hucre: i });
    else if (hed.has(i)) masa.hamle({ t: 'saldir', hucre: i });
    else if (tah.has(i)) masa.hamle({ t: 'tahkim', hucre: i });
  };
  const alanSet = new Set(g.alan);
  const adlar = !!ayar.adlar || g.alan.length <= 30;
  const hedefOk = useMemo(() => {
    if (!g.hedef) return null;
    const h = g.hucreler[g.hedef.hucre];
    // Saldıranın hedefe komşu illerinden en yakını
    const kaynak = g.hucreler.map((x, i) => ({ x, i })).filter(({ x }) => x.sahip === g.hedef!.saldiran && IL(x.p).k.includes(h.p))
      .map(({ x }) => IL(x.p)).sort((a, b) => Math.hypot(a.x - IL(h.p).x, a.y - IL(h.p).y) - Math.hypot(b.x - IL(h.p).x, b.y - IL(h.p).y))[0];
    return kaynak ? { a: kaynak, b: IL(h.p) } : null;
  }, [g.hedef, g.hucreler]);

  const istem = g.asama === 'sec' ? (g.sira === ben ? `Toprağına komşu bir boş il seç${g.kuyruk.filter((x) => x === ben).length > 1 ? ` (${g.kuyruk.filter((x) => x === ben).length} hakkın var)` : ''}.` : `${ad(g.sira)} il seçiyor…`)
    : g.asama === 'hedef' ? (g.sira === ben ? (g.hedefler.length ? 'Komşu düşman iline saldır ya da kendi sınır ilini tahkim et (+100).' : 'Saldıracak komşun yok: bir sınır ilini tahkim et.') : `${ad(g.sira)} hamlesini düşünüyor…`)
    : g.asama === 'yayilma' ? 'Yayılma sorusu: en yakın tahmin en çok ili alır.'
    : g.asama === 'duello' ? `${ad(g.hedef?.saldiran)} saldırıyor, ${ad(g.hedef?.savunan)} savunuyor — ${g.hedef ? IL(g.hucreler[g.hedef.hucre].p).ad : ''}` : g.asama === 'esitlik' ? 'İkisi de bildi: eşitlik sorusu!'
    : g.asama === 'sonuc' ? g.son?.metin || '' : 'Oyun bitti.';

  const odakH = odak != null ? g.hucreler[odak] : null;

  return (
    <div className="hh">
      <header className="hh-ust">
        <span className="hh-evre">{g.savasta ? <><Swords size={16} /> Savaş {g.savasTur}/{g.savasToplam}</> : 'Yayılma'}</span>
        <p className="hh-istem" aria-live="polite">{istem}</p>
        {g.asama !== 'bitti' && <span className={`hh-sn${kalan <= 5 ? ' is-az' : ''}`} role="timer" aria-label={`${kalan} saniye`}>{kalan}</span>}
      </header>

      <div className="hh-govde">
        <div className="hh-harita-kap">
          {!veri && <div className="hh-yukleniyor" role="status">Harita yükleniyor…</div>}
          <svg className="hh-harita" viewBox={kutu} role="group" aria-label={`Türkiye haritası, oyun alanında ${g.alan.length} il`} style={{ '--k': olcek } as React.CSSProperties}>
            {veri && Object.entries(veri.yol).filter(([p]) => !alanSet.has(Number(p))).map(([p, d]) => <path key={p} d={d} className="hh-dis" />)}
            {veri && g.hucreler.map((h, i) => {
              const k = h.sahip ? no[h.sahip] : -1;
              const tik = sec.has(i) || hed.has(i) || tah.has(i);
              const il = IL(h.p);
              const tur = sec.has(i) ? 'sec' : hed.has(i) ? 'saldir' : tah.has(i) ? 'tahkim' : '';
              return (
                <path key={h.p} d={veri.yol[h.p]}
                  className={`hh-il${tik ? ` is-tik is-${tur}` : ''}${g.hedef?.hucre === i ? ' is-hedef' : ''}${g.son?.hucre === i && g.asama === 'sonuc' ? ' is-son' : ''}${odak === i ? ' is-odak' : ''}`}
                  style={{ fill: k >= 0 ? RENK[k] : undefined }}
                  role={tik ? 'button' : 'img'} tabIndex={tik ? 0 : -1}
                  aria-label={`${il.ad}: ${h.sahip ? `${ad(h.sahip)}${h.kale ? ' başkenti' : ''}, ${h.deger} puan` : 'boş'}${tur === 'sec' ? ' — al' : tur === 'saldir' ? ' — saldır' : tur === 'tahkim' ? ' — tahkim et' : ''}`}
                  onPointerEnter={() => setOdak(i)} onPointerLeave={() => setOdak((x) => (x === i ? null : x))} onFocus={() => setOdak(i)} onBlur={() => setOdak(null)}
                  onClick={() => tik && tikla(i)} onKeyDown={(e) => { if (tik && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tikla(i); } }} />
              );
            })}
            {veri && g.bolgeler.filter((b) => b.sahip).map((b) => (
              <g key={b.b} className="hh-bolge-cerceve">
                {b.iller.map((i) => <path key={i} d={veri.yol[g.hucreler[i].p]} />)}
              </g>
            ))}
            {veri && g.hucreler.map((h, i) => {
              const il = IL(h.p), k = h.sahip ? no[h.sahip] : -1;
              return (
                <g key={h.p} className="hh-etiket" transform={`translate(${il.x} ${il.y}) scale(${Math.max(olcek, 0.22).toFixed(3)})`}>
                  {h.kale && k >= 0 ? (
                    <>
                      <g transform="translate(-9 -14) scale(.9)"><Castle size={20} color="#fff" strokeWidth={2.6} /></g>
                      <g className="hh-can-ikon" transform="translate(-9 9)" aria-hidden="true"><Heart size={8} fill="currentColor" strokeWidth={0} /></g>
                      <text x="3" y="16" className="hh-can" aria-label={`${Math.max(0, g.can[h.sahip!] || 0)} can`}>{Math.max(0, g.can[h.sahip!] || 0)}</text>
                    </>
                  ) : (
                    <>
                      {k >= 0 && <text y={adlar ? -2 : 0} className="hh-sekil">{SEKIL[k]}</text>}
                      {il.n >= BUYUK_NUFUS && <g className="hh-yildiz-ikon" transform="translate(4 -15)" aria-hidden="true"><Star size={10} fill="currentColor" strokeWidth={1.5} /></g>}
                      {k >= 0 && ayar.degerler && <text y={adlar ? 18 : 12} className="hh-deger">{h.deger}</text>}
                    </>
                  )}
                  {adlar && <text y={h.kale ? 26 : k >= 0 ? 8 : 0} className="hh-ad">{il.ad}</text>}
                  {hed.has(i) && <g className="hh-rozet-ikon is-saldir" transform="translate(-17 -16)" aria-hidden="true"><Swords size={11} strokeWidth={3} /></g>}
                  {!hed.has(i) && tah.has(i) && <text x="-11" y="-9" className="hh-rozet is-tahkim">+</text>}
                </g>
              );
            })}
            {hedefOk && (
              <g className="hh-ok" aria-hidden="true" style={{ strokeWidth: 4 * olcek }}>
                <line x1={hedefOk.a.x} y1={hedefOk.a.y} x2={hedefOk.b.x} y2={hedefOk.b.y} />
                <circle cx={hedefOk.b.x} cy={hedefOk.b.y} r={7 * olcek} />
              </g>
            )}
          </svg>
          {odakH && (
            <div className="hh-ipucu" role="status">
              <b>{IL(odakH.p).ad}</b> · {g.bolgeler.find((b) => b.iller.includes(odak!))?.ad}
              {IL(odakH.p).n >= BUYUK_NUFUS && <> · <Star size={11} aria-hidden="true" /> büyükşehir</>}
              <br />{odakH.sahip ? <>{ad(odakH.sahip)}{odakH.kale ? ' · başkent' : ''} · {odakH.deger} puan</> : 'Boş'}
              {hed.has(odak!) && <><br />Kuşatman: {g.hucreler.filter((x) => x.sahip === ben && IL(x.p).k.includes(odakH.p)).length} komşu il</>}
            </div>
          )}
        </div>

        <aside className="hh-yan">
          <ol className="hh-oyuncular" aria-label="Puan durumu">
            {[...g.oyuncular].sort((a, b) => (g.puan[b] || 0) - (g.puan[a] || 0)).map((o) => (
              <li key={o} className={`${o === ben ? 'is-ben' : ''}${g.elenen.includes(o) ? ' is-elendi' : ''}${g.sira === o && ['sec', 'hedef'].includes(g.asama) ? ' is-sira' : ''}`}>
                <i style={{ background: RENK[no[o]] }} aria-hidden="true">{SEKIL[no[o]]}</i>
                <span>{ad(o)}<small className="hh-il-sayi">{g.hucreler.filter((h) => h.sahip === o).length} il</small></span>
                <small><Heart size={11} aria-hidden="true" /> {g.can[o] || 0}</small>
                <b>{g.puan[o] || 0}</b>
              </li>
            ))}
          </ol>
          <ul className="hh-bolgeler" aria-label="Bölge bonusları (+300)">
            {g.bolgeler.map((b) => (
              <li key={b.b} className={b.sahip ? 'is-tam' : ''}>
                <i style={{ background: b.sahip ? RENK[no[b.sahip]] : 'transparent' }} aria-hidden="true">{b.sahip ? SEKIL[no[b.sahip]] : ''}</i>
                <span>{b.ad}</span>
                <small>{b.sahip ? `${ad(b.sahip)} +300` : `${b.iller.length} il`}</small>
              </li>
            ))}
          </ul>
          {g.asama === 'sec' && g.kuyruk.length > 0 && <p className="hh-kuyruk">Seçim sırası: {g.kuyruk.map(ad).join(' → ')}</p>}
          {g.sira === ben && g.asama === 'hedef' && (
            <p className="hh-ipucu-satir"><Swords size={13} aria-hidden="true" /> kırmızı: saldır · <Shield size={13} aria-hidden="true" /> yeşil: tahkim</p>
          )}
        </aside>
      </div>

      {g.asama === 'sec' && g.son?.dogru != null && g.son.cevaplar && (
        <p className="hh-sonuc-satir" aria-live="polite">
          {g.son.metin} · en yakın <b>{ad(g.son.kazanan)}</b> · {Object.entries(g.son.cevaplar).map(([o, c]) => `${ad(o)}: ${c.n !== undefined ? c.n.toLocaleString('tr-TR') : '—'}`).join(' · ')}
        </p>
      )}
      {g.soru && <SoruPanel g={g} ben={ben} ad={ad} />}
      {!g.soru && g.asama === 'sonuc' && (g.son?.cevaplar || g.son?.tahkim) && <SonucPanel g={g} ad={ad} />}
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
  const duello = g.asama === 'duello' && g.hedef;
  return (
    <section className="hh-soru">
      {duello && (
        <div className="hh-duello" aria-label="Düello">
          <span><i style={{ background: RENK[g.oyuncular.indexOf(g.hedef!.saldiran)] }} /> {ad(g.hedef!.saldiran)} <small>saldırıyor · kuşatma {g.hedef!.kusatma[0]}</small></span>
          <b>{IL(g.hucreler[g.hedef!.hucre].p).ad}{g.hucreler[g.hedef!.hucre].kale ? ' (başkent)' : ''}</b>
          <span><i style={{ background: RENK[g.oyuncular.indexOf(g.hedef!.savunan)] }} /> {ad(g.hedef!.savunan)} <small>savunuyor · {g.hedef!.kusatma[1]}</small></span>
        </div>
      )}
      <small className="hh-kat">{q.kategori}{q.tip === 'n' ? ' · sayısal' : ''} · {benimSiram ? 'sen cevaplıyorsun' : `cevaplayan: ${q.kimler.map(ad).join(', ')}`}</small>
      <h2>{q.metin}</h2>
      {q.tip === 'c' && q.siklar ? (
        <>
          <div className="bd-siklar" role="radiogroup" aria-label="Şıklar">
            {q.siklar.map((s, i) => {
              const silik = q.silinen.includes(i);
              return (
                <button key={i} type="button" role="radio" aria-checked={q.benim?.i === i} disabled={!benimSiram || !!q.benim || silik} className={`bd-sik${q.benim?.i === i ? ' is-secili' : ''}${silik ? ' is-silik' : ''}`} onClick={() => masa.hamle({ t: 'cevap', i })}>
                  <i className="bd-harf">{HARF[i]}</i><span>{silik ? '—' : s}</span>
                </button>
              );
            })}
          </div>
          {benimSiram && !q.benim && g.asama === 'duello' && (
            <button type="button" className="mk-dugme hh-joker" disabled={!g.jokerVar} onClick={() => masa.hamle({ t: 'joker' })} title="Maç boyunca bir kez: iki yanlış şık silinir">
              <Divide size={16} /> %50 {g.jokerVar ? '' : '(kullanıldı)'}
            </button>
          )}
        </>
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
      <h2>{s.tahkim ? `${ad(s.kazanan)} tahkim etti` : s.kazanan ? `${ad(s.kazanan)} kazandı` : 'Sonuç'}</h2>
      <p>{s.metin}</p>
      {s.cevaplar && (
        <ul className="hh-cevaplar">
          {Object.entries(s.cevaplar).map(([o, c]) => <li key={o}><b>{ad(o)}</b>: {c.i !== undefined ? HARF[c.i] : c.n !== undefined ? c.n.toLocaleString('tr-TR') : '—'}{c.i !== undefined && s.dogru === c.i ? ' ✓' : ''}</li>)}
        </ul>
      )}
    </section>
  );
}
