/**
 * Minik Dâhiler tek kişilik sayfaları (sunucu gerekmez; motor tarayıcıda çalışır, doğru şık yalnız burada istemcide hesaplanır):
 *  /minik                 merkez: kipler, türler ve soru sayıları
 *  /minik/<tur>           türün soruları (zorluk sekmeli, sayfalı, küçük resimli)
 *  /minik/soru/<kimlik>   tek soru: çöz, cevabı gör, önceki/sonraki
 *  /minik/oyna/<kip>      Hızlı 10, Hayatta Kal, Deneme 1–3, Günün Soruları (?mod=&z=)
 *  /minik/seviye[/<no>]   Seviye Yolu (yıldızlar tarayıcıda saklanır)
 * Çok oyunculu Düello: /oyun/minik (masa sunucusu).
 */
import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Lock, Play, Users } from 'lucide-react';
import { minikMotor, KIP_AYAR, type MinikDurum, type MinikGorunum } from '../../services/masa/motor/minik';
import { MINIK_TURLER, TUR_BILGI, type MinikKip, type MinikTur, type Soru, type Zorluk } from '../../minik/tipler';
import { kova, soruGetir, tumSorular, ZORLUKLAR } from '../../minik/katalog';
import { adr, bagTikla } from '../../vitrin/yol';
import MinikTahta, { Baykus, SoruKart } from './MinikOyun';
import Gorsel from './Gorsel';
import Lottie, { hareketAz } from './Lottie';
import '../../styles/minik.css';

const Bag = ({ to, children, className, label }: { to: string; children: React.ReactNode; className?: string; label?: string }) => (
  <a href={adr(to)} onClick={bagTikla} className={className} aria-label={label}>{children}</a>
);
const zorAd = (z: number) => '⭐'.repeat(z);

export default function MinikSayfa({ yol }: { yol: string }) {
  const p = yol.replace(/\/+$/, '').split('/').slice(2); // ['', 'minik', ...]
  let ic: React.ReactNode;
  if (!p.length) ic = <Merkez />;
  else if (p[0] === 'soru' && p[1]) ic = <TekSoru key={p[1]} id={p[1]} />;
  else if (p[0] === 'oyna' && p[1]) ic = <Oyna key={yol + location.search} kip={p[1] as MinikKip} />;
  else if (p[0] === 'seviye') ic = p[1] ? <SeviyeOyna key={p[1]} no={Number(p[1])} /> : <SeviyeYolu />;
  else if ((MINIK_TURLER as readonly string[]).includes(p[0])) ic = <TurListe key={p[0]} tur={p[0] as MinikTur} />;
  else ic = <p className="mn-bos">Sayfa bulunamadı. <Bag to="/minik">Minik Dâhiler</Bag></p>;
  return <div className="mn-sayfa">{ic}</div>;
}

/* ------------------------------------------------------------------ merkez ------------------------------------------------------------------ */
function Merkez() {
  const [z, setZ] = useState<Zorluk>(1);
  const az = hareketAz();
  const say = useMemo(() => Object.fromEntries(MINIK_TURLER.map((t) => [t, ZORLUKLAR.reduce((a, zz) => a + kova(t, zz).length, 0)])), []);
  const toplam = Object.values(say).reduce((a, b) => a + b, 0);
  const KIPLER: [string, string, string, string][] = [
    ['/minik/oyna/hizli', '⚡', 'Hızlı 10', '10 soru, 20’şer saniye'],
    ['/minik/oyna/hayatta', '❤️', 'Hayatta Kal', '3 canla en uzağa'],
    ['/minik/oyna/gunun', '📅', 'Günün Soruları', 'Bugünün 5 sorusu'],
    ['/minik/seviye', '🗺️', 'Seviye Yolu', 'Yıldız topla, seviye aç'],
    ['/minik/oyna/deneme1', '📝', 'Deneme · 1. sınıf', '40 soru + rapor'],
    ['/minik/oyna/deneme2', '📝', 'Deneme · 2. sınıf', '60 soru + rapor'],
    ['/minik/oyna/deneme3', '📝', 'Deneme · 3. sınıf', '70 soru + rapor'],
  ];
  return (
    <>
      <Bag to="/" className="vt-geri"><ArrowLeft size={18} /> Oyunlar</Bag>
      <header className="mn-merkez-bas">
        <Baykus konus="Merhaba! Ben Baykuş Bilge. Birlikte bulmaca çözelim mi?" />
        <div>
          <h1>Minik Dâhiler</h1>
          <p>6–8 yaş için resimli zekâ oyunları. {toplam} soru, {MINIK_TURLER.length} tür. Okumak gerekmez: 🔊 soruyu okur.</p>
          <Bag to="/oyun/minik" className="mn-dugme is-ikinci"><Users size={18} /> Arkadaşlarla düello</Bag>
        </div>
      </header>
      <h2 className="mn-baslik">Oyun kipleri</h2>
      <div className="mn-kipler">
        {KIPLER.map(([to, e, ad, alt], i) => (
          <motion.a key={to} href={adr(to)} onClick={bagTikla} className="mn-kip-kart" initial={az ? false : { y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: i * 0.05 }}>
            <span aria-hidden="true">{e}</span><b>{ad}</b><small>{alt}</small>
          </motion.a>
        ))}
      </div>
      <h2 className="mn-baslik">Soru türleri</h2>
      <div className="mn-zorluk" role="radiogroup" aria-label="Hızlı oyun zorluğu">
        {ZORLUKLAR.map((x) => <button key={x} type="button" role="radio" aria-checked={z === x} className={z === x ? 'is-on' : ''} onClick={() => setZ(x)}>{zorAd(x)} {['Kolay', 'Orta', 'Zor'][x - 1]}</button>)}
      </div>
      <div className="mn-turler">
        {MINIK_TURLER.map((t, i) => (
          <motion.div key={t} className="mn-tur-kart" style={{ '--r': TUR_BILGI[t].renk } as React.CSSProperties} initial={az ? false : { scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: i * 0.03 }}>
            <Bag to={`/minik/${t}`} className="mn-tur-ust" label={`${TUR_BILGI[t].ad}: ${say[t]} soru`}><span className="mn-tur-emoji" aria-hidden="true">{TUR_BILGI[t].emoji}</span><b>{TUR_BILGI[t].ad}</b><small>{say[t]} soru</small></Bag>
            <Bag to={`/minik/oyna/hizli?mod=${t}&z=${z}`} className="mn-tur-oyna" label={`${TUR_BILGI[t].ad} oyna`}><Play size={16} fill="currentColor" /> Oyna</Bag>
          </motion.div>
        ))}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ tür listesi ------------------------------------------------------------------ */
const SAYFA = 24;
function Kucuk({ s }: { s: Soru }) {
  const g = s.sahne[0] || s.ezber?.[0] || s.secenek[0];
  return <span className="mn-kucuk" aria-hidden="true"><span className="mn-kucuk-ic"><Gorsel g={g} /></span></span>;
}
function TurListe({ tur }: { tur: MinikTur }) {
  const q = new URLSearchParams(location.search);
  const [z, setZ] = useState<Zorluk>(([1, 2, 3] as const).find((x) => x === Number(q.get('z'))) || 1);
  const [sayfa, setSayfa] = useState(Math.max(0, Number(q.get('s')) || 0));
  const l = kova(tur, z);
  const sayfaSay = Math.ceil(l.length / SAYFA);
  const b = TUR_BILGI[tur];
  return (
    <>
      <Bag to="/minik" className="vt-geri"><ArrowLeft size={18} /> Minik Dâhiler</Bag>
      <header className="mn-liste-bas" style={{ '--r': b.renk } as React.CSSProperties}>
        <span className="mn-tur-emoji" aria-hidden="true">{b.emoji}</span>
        <div><h1>{b.ad}</h1><p>{b.kisa} {b.ornek}.</p></div>
        <Bag to={`/minik/oyna/hizli?mod=${tur}&z=${z}`} className="mn-dugme"><Play size={18} fill="currentColor" /> Hızlı 10</Bag>
      </header>
      <div className="mn-zorluk" role="tablist" aria-label="Zorluk">
        {ZORLUKLAR.map((x) => <button key={x} type="button" role="tab" aria-selected={z === x} className={z === x ? 'is-on' : ''} onClick={() => { setZ(x); setSayfa(0); }}>{zorAd(x)} ({kova(tur, x).length})</button>)}
      </div>
      <ul className="mn-liste">
        {l.slice(sayfa * SAYFA, (sayfa + 1) * SAYFA).map((s, i) => (
          <li key={s.id}><Bag to={`/minik/soru/${s.id}`} className="mn-liste-oge" label={`Soru ${sayfa * SAYFA + i + 1}`}><Kucuk s={s} /><span>#{sayfa * SAYFA + i + 1}</span></Bag></li>
        ))}
      </ul>
      {sayfaSay > 1 && (
        <nav className="mn-sayfalar" aria-label="Sayfalar">
          {Array.from({ length: sayfaSay }, (_, i) => <button key={i} type="button" aria-current={i === sayfa ? 'page' : undefined} className={i === sayfa ? 'is-on' : ''} onClick={() => setSayfa(i)}>{i + 1}</button>)}
        </nav>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ tek soru ------------------------------------------------------------------ */
function TekSoru({ id }: { id: string }) {
  const s = soruGetir(id);
  const [secim, setSecim] = useState<number | null>(null);
  const [ezber, setEzber] = useState(!!s?.ezber);
  useEffect(() => { if (!ezber || !s?.ezber) return; const t = setTimeout(() => setEzber(false), 2500 + s.ezber.length * 900); return () => clearTimeout(t); }, [ezber, s]);
  const liste = useMemo(() => tumSorular(), []);
  if (!s) return <p className="mn-bos">Soru bulunamadı. <Bag to="/minik">Minik Dâhiler</Bag></p>;
  const i = liste.findIndex((x) => x.id === s.id);
  const onceki = liste[i - 1], sonraki = liste[i + 1];
  const no = Number(s.id.slice(-4)) + 1;
  const acik = secim !== null;
  return (
    <>
      <nav className="mn-ust-yol">
        <Bag to={`/minik/${s.tur}?z=${s.z}&s=${Math.floor((no - 1) / SAYFA)}`} className="vt-geri"><ArrowLeft size={18} /> {TUR_BILGI[s.tur].ad}</Bag>
        <span className="mn-kimlik">{zorAd(s.z)} · #{no} · <code>{s.id}</code></span>
      </nav>
      <SoruKart soru={s} ezberde={ezber} secim={secim} benim={secim} dogru={acik ? s.d : null} kilit={acik || ezber} sec={setSecim} />
      <p className="mn-durum" role="status">{!acik ? (ezber ? 'Resimleri aklında tut!' : 'Bir resme dokun.') : secim === s.d ? 'Harika! Doğru bildin.' : 'Doğru cevap yeşil olan. Bir daha dene!'}</p>
      {acik && secim === s.d && <Lottie src="/lottie/dogru.json" className="mn-tek-lottie" />}
      <div className="mn-gezinti">
        {onceki ? <Bag to={`/minik/soru/${onceki.id}`} className="mn-dugme is-ikinci"><ArrowLeft size={18} /> Önceki</Bag> : <span />}
        {acik ? <button type="button" className="mn-dugme is-ikinci" onClick={() => { setSecim(null); setEzber(!!s.ezber); }}>Tekrar</button>
          : <button type="button" className="mn-dugme is-ikinci" onClick={() => setSecim(-1)}>Cevabı göster</button>}
        {sonraki ? <Bag to={`/minik/soru/${sonraki.id}`} className="mn-dugme">Sonraki <ArrowRight size={18} /></Bag> : <span />}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ tek kişilik oyun (motor tarayıcıda) ------------------------------------------------------------------ */
const uygula = (d: MinikDurum, h: object): MinikDurum => { const r = minikMotor.uygula(d, 'ben', { ...h, z: Date.now() }, Math.random); return 'hata' in r ? d : (r.durum as MinikDurum); };

function useYerelOyun(ayar: Record<string, unknown>) {
  const [d, setD] = useState<MinikDurum>(() => minikMotor.elBaslat({ oyuncular: [{ id: 'ben' }], elNo: 1, baslayan: 0, rng: Math.random, ayar }) as MinikDurum);
  useEffect(() => {
    const s = minikMotor.sureSonu!(d);
    if (s == null) return;
    const t = setTimeout(() => setD((x) => (x === d ? uygula(x, { t: 'sureBitti' }) : x)), Math.max(0, s - Date.now()) + 40);
    return () => clearTimeout(t);
  }, [d]);
  const g = minikMotor.gorunum(d, 'ben') as MinikGorunum;
  return {
    g, gonder: (i: number) => setD((x) => uygula(x, { t: 'cevap', i })),
    ileri: () => setD((x) => (x.asama === 'acik' || x.asama === 'ezber' ? uygula({ ...x, bitis: Date.now() }, { t: 'sureBitti' }) : x)),
    yeniden: () => setD(minikMotor.elBaslat({ oyuncular: [{ id: 'ben' }], elNo: 1, baslayan: 0, rng: Math.random, ayar }) as MinikDurum),
  };
}

function YerelOyun({ ayar, baslik, geri, bitince }: { ayar: Record<string, unknown>; baslik: string; geri: string; bitince?: (g: MinikGorunum) => void }) {
  const { g, gonder, ileri, yeniden } = useYerelOyun(ayar);
  useEffect(() => { if (g.asama === 'bitti') bitince?.(g); }, [g.asama]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <nav className="mn-ust-yol"><Bag to={geri} className="vt-geri"><ArrowLeft size={18} /> Geri</Bag><span className="mn-kimlik">{baslik}</span></nav>
      <MinikTahta g={g} ben="ben" gonder={gonder} saat={Date.now} ad={() => 'Sen'} tekKisi
        sonButon={<div className="mn-gezinti"><button type="button" className="mn-dugme" onClick={yeniden}>Yeniden oyna</button><Bag to={geri} className="mn-dugme is-ikinci">Bitir</Bag></div>} />
      {g.asama === 'acik' && <div className="mn-gezinti"><button type="button" className="mn-dugme" onClick={ileri} autoFocus>Sonraki <ArrowRight size={18} /></button></div>}
    </>
  );
}

function Oyna({ kip }: { kip: MinikKip }) {
  if (!(kip in KIP_AYAR) || kip === 'seviye' || kip === 'duello') return <p className="mn-bos">Bilinmeyen kip. <Bag to="/minik">Minik Dâhiler</Bag></p>;
  const q = new URLSearchParams(location.search);
  const mod = q.get('mod') || 'karisik';
  const z = Number(q.get('z')) || 1;
  const tur = (MINIK_TURLER as readonly string[]).includes(mod) ? TUR_BILGI[mod as MinikTur].ad : 'Karışık';
  return <YerelOyun ayar={{ minikKip: kip, minikMod: mod, minikZorluk: z }} baslik={`${KIP_AYAR[kip].ad}${kip === 'hizli' || kip === 'hayatta' ? ` · ${tur} · ${zorAd(z)}` : ''}`} geri="/minik" />;
}

/* ------------------------------------------------------------------ seviye yolu ------------------------------------------------------------------ */
const SEVIYE_ANAHTAR = 'minik.seviye';
/** 54 seviye: 18 tür × 3 zorluk; her seviye o kovadan 5 sabit soru */
export const SEVIYELER = ZORLUKLAR.flatMap((z) => MINIK_TURLER.map((tur) => ({ tur, z })));
export function seviyeSorulari(no: number): string[] {
  const s = SEVIYELER[no]; if (!s) return [];
  const l = kova(s.tur, s.z);
  return [0, 1, 2, 3, 4].map((i) => l[(i * 7 + no) % l.length].id);
}
function yildizOku(): Record<number, number> { try { return JSON.parse(localStorage.getItem(SEVIYE_ANAHTAR) || '{}'); } catch { return {}; } }
function yildizYaz(no: number, y: number) { try { const l = yildizOku(); l[no] = Math.max(l[no] || 0, y); localStorage.setItem(SEVIYE_ANAHTAR, JSON.stringify(l)); } catch { /* yok */ } }
const acikMi = (no: number, l: Record<number, number>) => no === 0 || (l[no - 1] || 0) >= 1;

function SeviyeYolu() {
  const l = yildizOku();
  const toplam = Object.values(l).reduce((a, b) => a + b, 0);
  return (
    <>
      <Bag to="/minik" className="vt-geri"><ArrowLeft size={18} /> Minik Dâhiler</Bag>
      <header className="mn-merkez-bas"><Baykus konus={`${toplam} yıldızın var! Her seviyede en az bir yıldız al, sonraki açılsın.`} kucuk /><div><h1>Seviye Yolu</h1><p>{SEVIYELER.length} seviye · her biri 5 soru.</p></div></header>
      <ol className="mn-yol">
        {SEVIYELER.map((s, i) => {
          const acik = acikMi(i, l);
          return (
            <li key={i} className={`${acik ? '' : 'is-kilitli'}${i % 2 ? ' is-sag' : ''}`}>
              {acik ? <Bag to={`/minik/seviye/${i}`} className="mn-yol-dugum" label={`Seviye ${i + 1}: ${TUR_BILGI[s.tur].ad}, ${l[i] || 0} yıldız`}>
                <span aria-hidden="true">{TUR_BILGI[s.tur].emoji}</span><b>{i + 1}</b><small>{'★'.repeat(l[i] || 0)}{'☆'.repeat(3 - (l[i] || 0))}</small>
              </Bag> : <span className="mn-yol-dugum" aria-label={`Seviye ${i + 1} kilitli`}><Lock size={18} aria-hidden="true" /><b>{i + 1}</b></span>}
            </li>
          );
        })}
      </ol>
    </>
  );
}
function SeviyeOyna({ no }: { no: number }) {
  const s = SEVIYELER[no];
  if (!s || !acikMi(no, yildizOku())) return <p className="mn-bos">Bu seviye henüz kilitli. <Bag to="/minik/seviye">Seviye Yolu</Bag></p>;
  return <YerelOyun ayar={{ minikKip: 'seviye', minikSorular: seviyeSorulari(no) }} baslik={`Seviye ${no + 1} · ${TUR_BILGI[s.tur].ad}`} geri="/minik/seviye"
    bitince={(g) => yildizYaz(no, g.yildiz?.ben ?? 1)} />;
}
