/**
 * Bulmacalar (tek kişilik, tarayıcıda çalışır; sunucu gerekmez):
 *  /bulmaca                 merkez: günlük mücadele, kademe seçimi, bulmaca türleri
 *  /bulmaca/gunluk          günlük mücadele takvimi (seri, ayın zor günleri)
 *  /bulmaca/gunluk/oyna     bugünün bulmacası
 *  /bulmaca/<tür>           seviye haritası (İlkokul 1–30, Ortaokul 31–60, Lise 61–90)
 *  /bulmaca/<tür>/<seviye>  oyun: geri al, sıfırla, ipucu, süre, yıldız
 * Her türün motoru ve tahtası src/bulmaca/ altında; kabuk hepsini aynı biçimde yürütür.
 */
import NasilPanel from './NasilPanel';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, Flame, Lightbulb, Lock, Puzzle, RotateCcw, Star, Timer, Type, Undo2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { adr, bagTikla, git } from '../../vitrin/yol';
import { BULMACA_KARTLAR, KELIME_KARTLAR, gunlukSecim, kartBul, kokBul, modulYukle } from '../../bulmaca/kayit';
import { baglam, KADEME_AD, kademeSeviye, KADEMELER, kademeBul, seviyeSayisi, type BulmacaModul, type Kademe } from '../../bulmaca/tipler';
import { acikMi, bugun, gunlukKaydet, gunlukler, seri, toplamYildiz, yildizHesap, yildizKaydet, yildizlar } from '../../bulmaca/ilerleme';
import '../../styles/bulmaca.css';

const KOK = '/bulmaca';
const Bag = ({ to, children, className, label, autoFocus }: { to: string; children: React.ReactNode; className?: string; label?: string; autoFocus?: boolean }) => (
  <a href={adr(to)} onClick={bagTikla} className={className} aria-label={label} autoFocus={autoFocus}>{children}</a>
);
const kademeAlt = (k: Kademe, ks: number) => { const i = KADEMELER.indexOf(k); return `${i * ks + 1}–${(i + 1) * ks}. seviye`; };
const KADEME_ANAHTAR = 'bulmaca.kademe';
const kademeOku = (): Kademe => (KADEMELER as string[]).includes(localStorage.getItem(KADEME_ANAHTAR) || '') ? (localStorage.getItem(KADEME_ANAHTAR) as Kademe) : 'ilkokul';

export default function BulmacaSayfa({ yol }: { yol: string }) {
  const parca = yol.replace(/\/+$/, '').split('/');
  const kelime = parca[1] === 'kelime', p = parca.slice(2);
  const tur = p[0] && kartBul(p[0]) && kokBul(p[0]) === `/${parca[1]}` ? p[0] : '';
  let ic: React.ReactNode;
  if (!p.length) ic = <Merkez key={parca[1]} kelime={kelime} />;
  else if (!kelime && p[0] === 'gunluk') ic = p[1] === 'oyna' ? <GunlukOyna key={bugun()} /> : <Takvim />;
  else if (tur && !p[1]) ic = <Seviyeler key={tur} id={tur} />;
  else if (tur && Number(p[1]) >= 1 && Number(p[1]) <= seviyeSayisi(tur)) ic = <SeviyeOyna key={yol} id={p[0]} seviye={Number(p[1])} />;
  else ic = <p className="bl-bos">Sayfa bulunamadı. <Bag to={kelime ? '/kelime' : KOK}>{kelime ? 'Kelime Oyunları' : 'Bulmacalar'}</Bag></p>;
  return <div className={`bl-sayfa${kelime ? ' is-kelime' : ''}`}>{ic}</div>;
}

/* ------------------------------------------------------------------ merkez ------------------------------------------------------------------ */
function Merkez({ kelime }: { kelime: boolean }) {
  const KARTLAR = kelime ? KELIME_KARTLAR : BULMACA_KARTLAR;
  const ks = kademeSeviye(KARTLAR[0].id), toplam = ks * KADEMELER.length;
  const [kademe, setKademe] = useState<Kademe>(kademeOku);
  const kademeSec = (k: Kademe) => { setKademe(k); try { localStorage.setItem(KADEME_ANAHTAR, k); } catch { /* yok */ } };
  const gun = bugun(), g = gunlukSecim(gun), gk = kartBul(g.id)!;
  const cozuldu = (gunlukler()[gun] || 0) > 0, s = seri();
  const ilk = KADEMELER.indexOf(kademe) * ks + 1;
  return (
    <>
      <Bag to="/" className="vt-geri"><ArrowLeft size={18} /> Oyunlar</Bag>
      <header className="bl-bas">
        <h1>{kelime ? 'Kelime Oyunları' : 'Bulmacalar'}</h1>
        <p>{kelime ? `${KARTLAR.length} kelime oyunu, her birinde ${toplam} seviye. Harf çarkı ve kelime avı; ilkokuldan liseye adım adım zorlaşır.` : `${KARTLAR.length} bulmaca türü, her birinde ${toplam} seviye. İlkokuldan liseye adım adım zorlaşır.`}</p>
        <Bag to={kelime ? KOK : '/kelime'} className="bl-dugme is-ince bl-bolum-gec">{kelime ? <><Puzzle size={16} aria-hidden="true" /> Bulmacalar</> : <><Type size={16} aria-hidden="true" /> Kelime Oyunları</>} <ChevronRight size={16} /></Bag>
      </header>

      {!kelime && <section className="bl-gunluk" data-kat={gk.kat} style={{ '--r': gk.renk } as React.CSSProperties}>
        <div className="bl-gunluk-sol">
          <span className="bl-etiket"><CalendarDays size={14} /> Günlük Mücadele{g.zor && <b className="bl-zor">Zor gün</b>}</span>
          <h2><gk.Ikon size={20} aria-hidden="true" /> {gk.ad} <small>· {g.seviye}. seviye</small></h2>
          <p>{s > 0 ? <><Flame size={15} /> {s} günlük seri</> : 'Her gün yeni bir bulmaca. Seriyi başlat.'}</p>
        </div>
        <div className="bl-gunluk-sag">
          <Bag to={`${KOK}/gunluk/oyna`} className="bl-dugme">{cozuldu ? 'Yeniden oyna' : 'Bugünü oyna'}</Bag>
          <Bag to={`${KOK}/gunluk`} className="bl-dugme is-ince">Takvim</Bag>
        </div>
      </section>}

      <div className="bl-kademe" role="radiogroup" aria-label="Düzey">
        {KADEMELER.map((k) => (
          <button key={k} type="button" role="radio" aria-checked={kademe === k} className={kademe === k ? 'is-on' : ''} onClick={() => kademeSec(k)}>
            <b>{KADEME_AD[k]}</b><small>{kademeAlt(k, ks)}</small>
          </button>
        ))}
      </div>

      <ul className="bl-kartlar">
        {KARTLAR.map((b, i) => {
          const l = yildizlar(b.id);
          const kSeviyeler = Array.from({ length: ks }, (_, j) => ilk + j);
          const kYildiz = kSeviyeler.reduce((t, n) => t + (l[n] || 0), 0);
          const devam = kSeviyeler.find((n) => !l[n] && acikMi(l, n, ks)) || ilk;
          return (
            <motion.li key={b.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
              <div className="bl-kart" data-kat={b.kat} style={{ '--r': b.renk } as React.CSSProperties}>
                <Bag to={`${kokBul(b.id)}/${b.id}`} className="bl-kart-ust" label={`${b.ad}: seviyeler`}>
                  <span className="bl-simge" aria-hidden="true"><b.Ikon size={24} /></span>
                  <span className="bl-kart-metin"><b>{b.ad}</b><small>{b.kisa}</small></span>
                </Bag>
                <div className="bl-kart-alt">
                  <span className="bl-cip">{b.beceri}</span>
                  <span className="bl-ilerleme" aria-label={`${KADEME_AD[kademe]}: ${kYildiz} / ${ks * 3} yıldız`}>
                    <i style={{ width: `${(kYildiz / (ks * 3)) * 100}%` }} />
                  </span>
                  <span className="bl-yildiz-say"><Star size={13} /> {kYildiz}</span>
                  <Bag to={`${kokBul(b.id)}/${b.id}/${devam}`} className="bl-oyna" label={`${b.ad}, ${devam}. seviyeyi oyna`}>{devam === ilk && !l[ilk] ? 'Başla' : `${devam}. seviye`}</Bag>
                </div>
              </div>
            </motion.li>
          );
        })}
      </ul>
    </>
  );
}

/* ------------------------------------------------------------------ seviye haritası ------------------------------------------------------------------ */
function Seviyeler({ id }: { id: string }) {
  const b = kartBul(id)!;
  const l = yildizlar(id);
  const ks = kademeSeviye(id), toplam = seviyeSayisi(id), kok = kokBul(id);
  const BOLUM = 50, bolumSay = Math.ceil(ks / BOLUM);
  const ilkAcik = () => [...Array(toplam)].map((_, i) => i + 1).find((n) => acikMi(l, n, ks) && !l[n]);
  const [kademe, setKademe] = useState<Kademe>(() => { const a = ilkAcik(); return a && Object.keys(l).length ? kademeBul(a, id) : kademeOku(); });
  const ilk = KADEMELER.indexOf(kademe) * ks + 1;
  const [bolum, setBolum] = useState(() => { const a = ilkAcik(); return a && a >= ilk && a < ilk + ks ? Math.floor((a - ilk) / BOLUM) : 0; });
  const bas = ilk + bolum * BOLUM, adet = Math.min(BOLUM, ks - bolum * BOLUM);
  return (
    <>
      <Bag to={kok} className="vt-geri"><ArrowLeft size={18} /> {kok === KOK ? 'Bulmacalar' : 'Kelime Oyunları'}</Bag>
      <header className="bl-bas is-tur" data-kat={b.kat} style={{ '--r': b.renk } as React.CSSProperties}>
        <span className="bl-simge is-buyuk" aria-hidden="true"><b.Ikon size={32} /></span>
        <div><h1>{b.ad}</h1><p>{b.kisa}</p><p className="bl-soluk"><Star size={14} /> {toplamYildiz(l)} / {toplam * 3}</p></div>
      </header>
      <NasilPanel id={id} renk={b.renk} acik={!Object.keys(l).length} />
      <div className="bl-kademe is-ince" role="tablist" aria-label="Düzey">
        {KADEMELER.map((k) => <button key={k} type="button" role="tab" aria-selected={kademe === k} className={kademe === k ? 'is-on' : ''} onClick={() => { setKademe(k); setBolum(0); }}><b>{KADEME_AD[k]}</b></button>)}
      </div>
      {bolumSay > 1 && (
        <div className="bl-bolumler" role="tablist" aria-label="Bölüm">
          {Array.from({ length: bolumSay }, (_, i) => {
            const a = ilk + i * BOLUM, z = Math.min(ilk + ks - 1, a + BOLUM - 1);
            const yz = Array.from({ length: z - a + 1 }, (_, j) => l[a + j] || 0).reduce((t, x) => t + x, 0);
            return <button key={i} type="button" role="tab" aria-selected={bolum === i} className={bolum === i ? 'is-on' : ''} onClick={() => setBolum(i)}><b>{a}–{z}</b><small>★ {yz}</small></button>;
          })}
        </div>
      )}
      <ol className="bl-seviyeler" style={{ '--r': b.renk } as React.CSSProperties}>
        {Array.from({ length: adet }, (_, j) => bas + j).map((n) => {
          const y = l[n] || 0, acik = acikMi(l, n, ks);
          return (
            <li key={n}>
              {acik ? (
                <Bag to={`${kok}/${id}/${n}`} className={`bl-seviye${y ? ' is-cozuldu' : ''}`} label={`Seviye ${n}, ${y} yıldız`}>
                  <b>{n}</b><span className="bl-yildizlar" aria-hidden="true">{[1, 2, 3].map((k) => <i key={k} className={k <= y ? 'is-dolu' : ''}>★</i>)}</span>
                </Bag>
              ) : <span className="bl-seviye is-kilitli" aria-label={`Seviye ${n}, kilitli`}><Lock size={16} /></span>}
            </li>
          );
        })}
      </ol>
      <p className="bl-soluk bl-not">Bir seviyeden en az 1 yıldız alınca sonraki açılır. Her düzeyin ilk seviyesi hep açık.</p>
    </>
  );
}

/* ------------------------------------------------------------------ oyun ------------------------------------------------------------------ */
function useModul(id: string) {
  const [m, setM] = useState<BulmacaModul | null>(null);
  const [hata, setHata] = useState(false);
  useEffect(() => { let canli = true; modulYukle(id)?.then((x) => canli && setM(x)).catch(() => canli && setHata(true)); return () => { canli = false; }; }, [id]);
  return { m, hata };
}

function SeviyeOyna({ id, seviye }: { id: string; seviye: number }) {
  const l = yildizlar(id);
  const kok = kokBul(id);
  if (!acikMi(l, seviye, kademeSeviye(id))) return <p className="bl-bos">Bu seviye henüz kilitli. <Bag to={`${kok}/${id}`}>Seviyeler</Bag></p>;
  return (
    <Oyun id={id} seviye={seviye} geri={`${kok}/${id}`}
      bitince={(y) => yildizKaydet(id, seviye, y)}
      sonraki={seviye < seviyeSayisi(id) ? `${kok}/${id}/${seviye + 1}` : undefined} />
  );
}

function GunlukOyna() {
  const gun = bugun(), g = gunlukSecim(gun);
  return <Oyun id={g.id} seviye={g.seviye} ek={`gun:${gun}`} baslik={`Günlük Mücadele · ${gun.split('-').reverse().join('.')}`} geri={`${KOK}/gunluk`} bitince={(y) => gunlukKaydet(gun, y)} />;
}

const sureYazi = (ms: number) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

function Oyun({ id, seviye, ek = '', baslik, geri, bitince, sonraki }: { id: string; seviye: number; ek?: string; baslik?: string; geri: string; bitince: (y: number) => void; sonraki?: string }) {
  const { m, hata } = useModul(id);
  const b = kartBul(id)!;
  if (hata) return <p className="bl-bos">Bulmaca yüklenemedi. Bağlantını denetleyip sayfayı yenile.</p>;
  if (!m) return <div className="bl-yukleniyor" aria-busy="true"><span className="bl-simge is-buyuk" aria-hidden="true"><b.Ikon size={32} /></span><p>Bulmaca hazırlanıyor…</p></div>;
  return <OyunIc m={m} id={id} seviye={seviye} ek={ek} baslik={baslik} geri={geri} bitince={bitince} sonraki={sonraki} />;
}

/** Yarım kalan seviye: geçmiş, ipucu sayısı ve geçen süre her hamlede saklanır; kazanınca silinir */
interface Kayitli { gecmis: unknown[]; ipucuSay: number; sure: number }
const oyunAnahtar = (id: string, seviye: number, ek: string) => `bulmaca.oyun.${id}.${seviye}${ek}`;
function oyunOku(anahtar: string, ilkJson: string): Kayitli | null {
  try {
    const k = JSON.parse(localStorage.getItem(anahtar) || 'null') as Kayitli | null;
    if (!k || !Array.isArray(k.gecmis) || !k.gecmis.length || JSON.stringify(k.gecmis[0]) !== ilkJson) return null;
    return { gecmis: k.gecmis, ipucuSay: Number(k.ipucuSay) || 0, sure: Number(k.sure) || 0 };
  } catch { return null; }
}
const oyunYaz = (anahtar: string, k: Kayitli) => { try { localStorage.setItem(anahtar, JSON.stringify(k)); } catch { /* dolu */ } };
const oyunSil = (anahtar: string) => { try { localStorage.removeItem(anahtar); } catch { /* yok */ } };

function OyunIc({ m, id, seviye, ek, baslik, geri, bitince, sonraki }: { m: BulmacaModul; id: string; seviye: number; ek: string; baslik?: string; geri: string; bitince: (y: number) => void; sonraki?: string }) {
  const b = kartBul(id)!;
  const { motor, Tahta } = m;
  const ilk = useMemo(() => motor.uret(baglam(id, seviye, ek)), [motor, id, seviye, ek]);
  const ilkJson = useMemo(() => JSON.stringify(ilk), [ilk]);
  const anahtar = oyunAnahtar(id, seviye, ek);
  const [kayitli] = useState(() => { const k = oyunOku(anahtar, ilkJson); return k && !motor.bitti(k.gecmis[k.gecmis.length - 1]) ? k : null; });
  const [gecmis, setGecmis] = useState<unknown[]>(() => kayitli?.gecmis ?? [ilk]);
  const [ipucuSay, setIpucuSay] = useState(kayitli?.ipucuSay ?? 0);
  const [ipucuH, setIpucuH] = useState<unknown>(null);
  const [ipucuSira, setIpucuSira] = useState(0);
  const [sure, setSure] = useState(kayitli?.sure ?? 0);
  const [sonuc, setSonuc] = useState<{ y: number; sure: number } | null>(null);
  const d = gecmis[gecmis.length - 1];
  // Sıfırla başlangıç durumunu geçmişe ekler; hamle sayısı son başlangıç durumundan sonrası
  const hamle = useMemo(() => {
    for (let i = gecmis.length - 1; i >= 0; i--) if (gecmis[i] === ilk || JSON.stringify(gecmis[i]) === ilkJson) return gecmis.length - 1 - i;
    return gecmis.length - 1;
  }, [gecmis, ilk, ilkJson]);
  const basta = hamle === 0;
  const hedef = motor.hedefHamle?.(ilk);
  const bitti = motor.bitti(d);
  const geriAlVar = !motor.geriAlYok;

  // Süre: sekme gizliyken durur
  const son = useRef(Date.now());
  const sureRef = useRef(sure); sureRef.current = sure;
  useEffect(() => {
    if (bitti) return;
    son.current = Date.now();
    const tik = () => { const n = Date.now(); if (!document.hidden) setSure((s) => s + (n - son.current)); son.current = n; };
    const gorunum = () => {
      const n = Date.now();
      if (document.hidden) { const s = sureRef.current + (n - son.current); setSure(s); sureRef.current = s; kaydet(); }
      son.current = n;
    };
    const t = setInterval(tik, 1000);
    document.addEventListener('visibilitychange', gorunum);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', gorunum); };
  }, [bitti]); // eslint-disable-line react-hooks/exhaustive-deps

  // Kayıt: her hamlede ve sekme gizlenince
  const durum = useRef({ gecmis, ipucuSay }); durum.current = { gecmis, ipucuSay };
  const kaydet = () => {
    const g = durum.current;
    if (g.gecmis.length < 2 && !g.ipucuSay) { oyunSil(anahtar); return; }
    oyunYaz(anahtar, { gecmis: g.gecmis, ipucuSay: g.ipucuSay, sure: sureRef.current });
  };
  useEffect(() => { if (!bitti) kaydet(); }, [gecmis, ipucuSay]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!bitti || sonuc) return;
    oyunSil(anahtar);
    const y = yildizHesap(hamle, ipucuSay, hedef);
    bitince(y);
    const s = sureRef.current;
    const t = setTimeout(() => setSonuc({ y, sure: s }), 450); // tahtadaki son animasyon görünsün
    return () => clearTimeout(t);
  }, [bitti]); // eslint-disable-line react-hooks/exhaustive-deps

  const oyna = useCallback((h: unknown) => {
    setGecmis((g) => { const yeni = motor.hamle(g[g.length - 1], h); return yeni === null ? g : [...g, yeni]; });
    setIpucuH(null); setIpucuSira(0);
  }, [motor]);
  const geriAl = () => { if (geriAlVar && gecmis.length > 1 && !bitti) { setGecmis((g) => g.slice(0, -1)); setIpucuH(null); setIpucuSira(0); } };
  const sifirla = () => { if (!basta) setGecmis((g) => [...g, ilk]); setIpucuH(null); setIpucuSira(0); };
  const ipucu = () => {
    const h = motor.ipucu?.(d) ?? null;
    if (h === null) return;
    const ayni = ipucuH !== null && JSON.stringify(h) === JSON.stringify(ipucuH);
    if (!ayni) { setIpucuH(h); setIpucuSira(0); setIpucuSay((n) => n + 1); return; }
    // Aynı ipucu: yalnız daha fazlasını açıyorsa sayılır
    if (ipucuSira + 1 < (motor.ipucuDerin ?? 1)) { setIpucuSira((n) => n + 1); setIpucuSay((n) => n + 1); }
  };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (sonuc && e.key === 'Escape') { e.preventDefault(); setSonuc(null); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); geriAl(); }
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  });

  const yeniden = () => { setSonuc(null); setGecmis([ilk]); setIpucuH(null); setIpucuSira(0); setIpucuSay(0); setSure(0); sureRef.current = 0; oyunSil(anahtar); };
  const ozetYazi = motor.ozet?.(ilk);
  return (
    <div className="bl-oyun" data-kat={b.kat} style={{ '--r': b.renk } as React.CSSProperties}>
      <header className="bl-oyun-ust">
        <Bag to={geri} className="bl-ikon-dugme" label="Geri"><ChevronLeft size={22} /></Bag>
        <div className="bl-oyun-baslik">
          <h1>{baslik || `${b.ad} · Seviye ${seviye}`}</h1>
          <p><span className="bl-cip is-kademe">{KADEME_AD[kademeBul(seviye, id)]}</span>{ozetYazi && <span>{ozetYazi}</span>}</p>
        </div>
        <span className="bl-sayaclar">
          <span title="Hamle"><b key={hamle} className={hamle ? 'is-zipla' : ''}>{hamle}</b>{hedef !== undefined && <small>/{hedef}</small>} hamle</span>
          <span title="Süre"><Timer size={14} /> {sureYazi(sonuc ? sonuc.sure : sure)}</span>
        </span>
      </header>

      <div className={`bl-tahta-alan${bitti ? ' is-bitti' : ''}`}>
        <Tahta d={d} oyna={oyna} bitti={bitti} ipucu={ipucuH} ipucuSira={ipucuSira} />
      </div>

      <nav className="bl-arac" aria-label="Bulmaca araçları">
        {geriAlVar && <button type="button" onClick={geriAl} disabled={gecmis.length < 2 || bitti}><Undo2 size={18} /> Geri al</button>}
        <button type="button" onClick={sifirla} disabled={basta || bitti}><RotateCcw size={18} /> Sıfırla</button>
        {motor.ipucu && <button type="button" className="is-ipucu" onClick={ipucu} disabled={bitti}><Lightbulb size={18} /> İpucu{ipucuSay ? ` (${ipucuSay})` : ''}</button>}
      </nav>

      <NasilPanel id={id} renk={b.renk} acik={seviye === 1 && !ek} />

      <AnimatePresence>
        {sonuc && <Konfeti key="k" adet={sonuc.y * 22} />}
        {sonuc && (
          <motion.div className="bl-sonuc-perde" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => { if (e.target === e.currentTarget) setSonuc(null); }}>
            <motion.div className="bl-sonuc" role="dialog" aria-modal="true" aria-labelledby="bl-sonuc-b" initial={{ scale: 0.85, y: 30 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}>
              <h2 id="bl-sonuc-b">Çözdün!</h2>
              <div className="bl-sonuc-yildiz" aria-label={`${sonuc.y} yıldız`}>
                {[1, 2, 3].map((k) => <span key={k} className={k <= sonuc.y ? 'is-dolu' : ''} style={{ animationDelay: `${0.15 + k * 0.18}s` }}><Star size={44} /></span>)}
              </div>
              <p>{hamle} hamle · {sureYazi(sonuc.sure)}{ipucuSay ? ` · ${ipucuSay} ipucu` : ''}</p>
              {sonuc.y < 3 && <p className="bl-soluk">{ipucuSay ? 'İpucusuz çöz, üç yıldızı al.' : hedef !== undefined ? `${hedef} hamlede çöz, üç yıldızı al.` : ''}</p>}
              <div className="bl-sonuc-dugmeler">
                {sonraki && <Bag to={sonraki} className="bl-dugme" autoFocus>Sonraki seviye <ChevronRight size={18} /></Bag>}
                <button type="button" className="bl-dugme is-ince" onClick={yeniden} autoFocus={!sonraki}>Yeniden oyna</button>
                <Bag to={geri} className="bl-dugme is-ince">{sonraki ? 'Seviyeler' : 'Takvim'}</Bag>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const KONFETI_RENK = ['var(--a-isik)', 'var(--a-vurgu)', 'var(--a-ok)', 'var(--a-hata)', 'var(--a-mor)', 'var(--a-camgobegi)', 'var(--a-uyari)'];
/** Yıldız sayısıyla artan konfeti yağmuru (salt CSS; hareket azaltma tercihinde gizli) */
function Konfeti({ adet }: { adet: number }) {
  const l = useMemo(() => Array.from({ length: adet }, (_, i) => ({
    x: `${Math.random() * 100}%`, s: `${(Math.random() - 0.5) * 220}px`, r: `${(Math.random() * 3 - 1.5) * 360}deg`,
    t: `${1.6 + Math.random() * 1.4}s`, g: `${Math.random() * 0.5}s`, c: KONFETI_RENK[i % KONFETI_RENK.length],
  })), [adet]);
  return <div className="bl-konfeti" aria-hidden="true">{l.map((k, i) => <i key={i} style={{ '--x': k.x, '--s': k.s, '--r': k.r, '--t': k.t, '--g': k.g, '--c': k.c } as React.CSSProperties} />)}</div>;
}

/* ------------------------------------------------------------------ günlük takvim ------------------------------------------------------------------ */
const GUNLER = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'];
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
function Takvim() {
  const bu = new Date();
  const [ay, setAy] = useState(() => new Date(bu.getFullYear(), bu.getMonth(), 1));
  const l = gunlukler(), s = seri(l), gun = bugun();
  const gunSay = new Date(ay.getFullYear(), ay.getMonth() + 1, 0).getDate();
  const bosluk = (ay.getDay() + 6) % 7;
  const ayGunleri = Array.from({ length: gunSay }, (_, i) => bugun(+new Date(ay.getFullYear(), ay.getMonth(), i + 1)));
  const cozulen = ayGunleri.filter((g) => l[g]).length;
  const buAy = ay.getFullYear() === bu.getFullYear() && ay.getMonth() === bu.getMonth();
  return (
    <>
      <Bag to={KOK} className="vt-geri"><ArrowLeft size={18} /> Bulmacalar</Bag>
      <header className="bl-bas is-orta">
        <h1>Günlük Mücadele</h1>
        <p><Flame size={16} /> {s} günlük seri · Bu ay {cozulen}/{gunSay}</p>
      </header>
      <section className="bl-takvim">
        <div className="bl-takvim-ust">
          <button type="button" className="bl-ikon-dugme" aria-label="Önceki ay" onClick={() => setAy(new Date(ay.getFullYear(), ay.getMonth() - 1, 1))}><ChevronLeft size={20} /></button>
          <h2>{AYLAR[ay.getMonth()]} {ay.getFullYear()}</h2>
          <button type="button" className="bl-ikon-dugme" aria-label="Sonraki ay" disabled={buAy} onClick={() => setAy(new Date(ay.getFullYear(), ay.getMonth() + 1, 1))}><ChevronRight size={20} /></button>
        </div>
        <div className="bl-takvim-izgara">
          {GUNLER.map((g) => <span key={g} className="bl-takvim-gun-ad">{g}</span>)}
          {Array.from({ length: bosluk }, (_, i) => <span key={`b${i}`} />)}
          {ayGunleri.map((g, i) => {
            const y = l[g] || 0, sec_ = gunlukSecim(g), gelecek = g > gun;
            const kart = kartBul(sec_.id)!;
            return (
              <span key={g} className={`bl-takvim-gun${y ? ' is-cozuldu' : ''}${g === gun ? ' is-bugun' : ''}${gelecek ? ' is-gelecek' : ''}`} title={`${kart.ad}${sec_.zor ? ' · zor gün' : ''}`}>
                <b>{i + 1}</b>
                {y ? <small aria-label={`${y} yıldız`}>{'★'.repeat(y)}</small> : <small aria-hidden="true">{gelecek ? '' : <kart.Ikon size={14} />}</small>}
                {sec_.zor && <i className="bl-takvim-zor" aria-label="zor gün" />}
              </span>
            );
          })}
        </div>
        <p className="bl-soluk bl-not">Ayın 10, 20 ve 30. günleri lise düzeyinde zor bulmaca gelir. Her gün herkese aynı bulmaca.</p>
        {buAy && <Bag to={`${KOK}/gunluk/oyna`} className="bl-dugme is-genis">{l[gun] ? 'Bugünü yeniden oyna' : 'Bugünü oyna'}</Bag>}
      </section>
    </>
  );
}

/** Ana sayfadan merkez sayfaya yönlendirme yardımcısı */
export const bulmacaAc = () => git(KOK);
