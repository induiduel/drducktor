/**
 * Zekâ Soruları (6–8 yaş) tek kişilik sayfaları (sunucu gerekmez; motor tarayıcıda çalışır):
 *  /zeka                 merkez: kipler, beceri alanlarına göre soru türleri, sayılar
 *  /zeka/<tur>           türün soruları (zorluk filtreli numaralı ızgara)
 *  /zeka/soru/<kimlik>   tek soru: çöz, cevabı göster, önceki/sonraki
 *  /zeka/oyna/<kip>      Hızlı 10, Hayatta Kal, Deneme 1–3, Günün Soruları (?mod=&z=)
 *  /zeka/seviye[/<no>]   Seviye Yolu (yıldızlar tarayıcıda saklanır)
 * Eski /minik/... adresleri /zeka/...'ya yönlenir. Çok oyunculu: /oyun/minik (masa sunucusu).
 */
import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronRight, Lock, Star, Users } from 'lucide-react';
import { karis, mulberry, ozet } from '../../bulmaca/tipler';
import { minikMotor, KIP_AYAR, type MinikDurum, type MinikGorunum } from '../../services/masa/motor/minik';
import { BECERI_AD, BECERI_TURLER, MINIK_TURLER, TUR_BILGI, modTurler, type Beceri, type MinikKip, type MinikTur, type Zorluk, ZORLUK_ADLARI } from '../../minik/tipler';
import { kova, soruGetir, tumSorular, ZORLUKLAR } from '../../minik/katalog';
import { adr, bagTikla, git } from '../../vitrin/yol';
import MinikTahta, { SoruKart } from './MinikOyun';
import Tanitim from '../../vitrin/tanitim/Tanitim';
import '../../styles/minik.css';

const KOK = '/zeka';
const ZORLUK_AD = ZORLUK_ADLARI;
const ALANLAR = Object.keys(BECERI_AD) as Beceri[];
const Bag = ({ to, children, className, label }: { to: string; children: React.ReactNode; className?: string; label?: string }) => (
  <a href={adr(to)} onClick={bagTikla} className={className} aria-label={label}>{children}</a>
);
const turSay = (t: MinikTur) => ZORLUKLAR.reduce((a, z) => a + kova(t, z).length, 0);

export default function MinikSayfa({ yol }: { yol: string }) {
  const eski = yol === '/minik' || yol.startsWith('/minik/');
  useEffect(() => { if (eski) git(KOK + yol.slice('/minik'.length) + location.search, true); }, [eski, yol]);
  if (eski) return null;
  const p = yol.replace(/\/+$/, '').split('/').slice(2);
  let ic: React.ReactNode;
  if (!p.length) ic = <Merkez />;
  else if (p[0] === 'soru' && p[1]) ic = <TekSoru key={p[1]} id={p[1]} />;
  else if (p[0] === 'oyna' && p[1]) ic = <Oyna key={yol + location.search} kip={p[1] as MinikKip} />;
  else if (p[0] === 'seviye') ic = p[1] ? <SeviyeOyna key={p[1]} no={Number(p[1])} /> : <SeviyeYolu />;
  else if ((MINIK_TURLER as readonly string[]).includes(p[0])) ic = <TurListe key={p[0]} tur={p[0] as MinikTur} />;
  else ic = <p className="mn-bos">Sayfa bulunamadı. <Bag to={KOK}>Zekâ Soruları</Bag></p>;
  return <div className="mn-sayfa">{ic}</div>;
}

/* ------------------------------------------------------------------ merkez ------------------------------------------------------------------ */
const KIP_LISTE: [string, MinikKip][] = [
  ['/oyna/hizli', 'hizli'], ['/oyna/hayatta', 'hayatta'], ['/oyna/gunun', 'gunun'], ['/seviye', 'seviye'],
  ['/oyna/deneme1', 'deneme1'], ['/oyna/deneme2', 'deneme2'], ['/oyna/deneme3', 'deneme3'],
];

function Merkez() {
  const toplam = useMemo(() => MINIK_TURLER.reduce((a, t) => a + turSay(t), 0), []);
  return (
    <>
      <Bag to="/" className="vt-geri"><ArrowLeft size={18} /> Oyunlar</Bag>
      <header className="mn-bas">
        <h1>Zekâ Soruları <small>6–8 yaş</small></h1>
        <p>BİLSEM tarzı resimli sorular: {ALANLAR.length} beceri alanı, {MINIK_TURLER.length} soru türü, {toplam} soru. Sorular sesli okunabilir.</p>
      </header>

      <section className="mn-bolum" aria-labelledby="mn-kip-b">
        <h2 id="mn-kip-b">Kipler</h2>
        <ul className="mn-satirlar">
          {KIP_LISTE.map(([to, k]) => (
            <li key={k}><Bag to={KOK + to} className="mn-satir">
              <span><b>{KIP_AYAR[k].ad}</b><small>{KIP_AYAR[k].not}</small></span>
              <ChevronRight size={18} aria-hidden="true" />
            </Bag></li>
          ))}
          <li><Bag to="/oyun/minik" className="mn-satir">
            <span><b><Users size={15} aria-hidden="true" /> Arkadaşlarla oyna</b><small>1–8 kişi; herkes aynı soruyu aynı anda cevaplar. Botlarla da oynanır.</small></span>
            <ChevronRight size={18} aria-hidden="true" />
          </Bag></li>
        </ul>
      </section>

      <section className="mn-bolum" aria-labelledby="mn-tur-b">
        <h2 id="mn-tur-b">Soru türleri</h2>
        <div className="mn-alanlar">
          {ALANLAR.map((b) => (
            <div key={b} className="mn-alan">
              <h3>{BECERI_AD[b]} <small>{BECERI_TURLER[b].reduce((a, t) => a + turSay(t), 0)} soru</small></h3>
              <ul className="mn-satirlar is-sik">
                {BECERI_TURLER[b].map((t) => (
                  <li key={t}><Bag to={`${KOK}/${t}`} className="mn-satir">
                    <span><b>{TUR_BILGI[t].ad}</b></span><em>{turSay(t)}</em><ChevronRight size={16} aria-hidden="true" />
                  </Bag></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
      <Tanitim tur="minik" renk="#4c6ef5" />
    </>
  );
}

/* ------------------------------------------------------------------ tür sayfası ------------------------------------------------------------------ */
function TurListe({ tur }: { tur: MinikTur }) {
  const q = new URLSearchParams(location.search);
  const [z, setZ] = useState<Zorluk>(([1, 2, 3, 4] as const).find((x) => x === Number(q.get('z'))) || 1);
  const l = kova(tur, z);
  const b = TUR_BILGI[tur];
  const zSec = (x: Zorluk) => { setZ(x); history.replaceState(history.state, '', adr(`${KOK}/${tur}?z=${x}`)); };
  return (
    <>
      <nav className="mn-yol-iz" aria-label="Konum"><Bag to={KOK}>Zekâ Soruları</Bag><ChevronRight size={14} aria-hidden="true" /><span>{BECERI_AD[b.beceri]}</span></nav>
      <header className="mn-bas">
        <h1>{b.ad}</h1>
        <p>{b.aciklama}</p>
      </header>
      <div className="mn-arac">
        <div className="mn-dilim" role="radiogroup" aria-label="Zorluk">
          {ZORLUKLAR.map((x) => <button key={x} type="button" role="radio" aria-checked={z === x} className={z === x ? 'is-on' : ''} onClick={() => zSec(x)}>{ZORLUK_AD[x - 1]} <small>{kova(tur, x).length}</small></button>)}
        </div>
        <Bag to={`${KOK}/oyna/hizli?mod=${tur}&z=${z}`} className="mn-dugme">10 soru çöz</Bag>
      </div>
      <ol className="mn-numaralar" aria-label={`${b.ad}, ${ZORLUK_AD[z - 1]}: ${l.length} soru`}>
        {l.map((s, i) => <li key={s.id}><Bag to={`${KOK}/soru/${s.id}`} label={`Soru ${i + 1}`}>{i + 1}</Bag></li>)}
      </ol>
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
  if (!s) return <p className="mn-bos">Soru bulunamadı. <Bag to={KOK}>Zekâ Soruları</Bag></p>;
  const i = liste.findIndex((x) => x.id === s.id);
  const onceki = liste[i - 1], sonraki = liste[i + 1];
  const no = Number(s.id.slice(-4)) + 1;
  const acik = secim !== null;
  const b = TUR_BILGI[s.tur];
  return (
    <>
      <nav className="mn-yol-iz" aria-label="Konum">
        <Bag to={KOK}>Zekâ Soruları</Bag><ChevronRight size={14} aria-hidden="true" />
        <Bag to={`${KOK}/${s.tur}?z=${s.z}`}>{b.ad}</Bag><ChevronRight size={14} aria-hidden="true" />
        <span>{ZORLUK_AD[s.z - 1]} · {no}/{kova(s.tur, s.z).length}</span>
        <code className="mn-kimlik">{s.id}</code>
      </nav>
      <SoruKart soru={s} ezberde={ezber} secim={secim} benim={secim} dogru={acik ? s.d : null} kilit={acik || ezber} sec={setSecim} />
      <p className="mn-durum" role="status">{!acik ? (ezber ? 'Resimlere iyi bak.' : '') : secim === -1 ? 'Doğru cevap yeşil işaretli.' : secim === s.d ? 'Doğru.' : 'Yanlış. Doğru cevap yeşil işaretli.'}</p>
      <div className="mn-gezinti">
        {onceki ? <Bag to={`${KOK}/soru/${onceki.id}`} className="mn-dugme is-ikinci" label="Önceki soru"><ArrowLeft size={18} /> Önceki</Bag> : <span />}
        {acik ? <button type="button" className="mn-dugme is-ikinci" onClick={() => { setSecim(null); setEzber(!!s.ezber); }}>Tekrar çöz</button>
          : <button type="button" className="mn-dugme is-ikinci" onClick={() => setSecim(-1)}>Cevabı göster</button>}
        {sonraki ? <Bag to={`${KOK}/soru/${sonraki.id}`} className="mn-dugme" label="Sonraki soru">Sonraki <ArrowRight size={18} /></Bag> : <span />}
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
    if (s == null || document.hidden) return;
    const t = setTimeout(() => setD((x) => (x === d ? uygula(x, { t: 'sureBitti' }) : x)), Math.max(0, s - Date.now()) + 40);
    return () => clearTimeout(t);
  }, [d]);
  // Sekme gizliyken süre durur: geri gelince bitiş, gizli kalınan süre kadar ileri kayar
  useEffect(() => {
    let gizlendi = document.hidden ? Date.now() : 0;
    const f = () => {
      if (document.hidden) { gizlendi = Date.now(); return; }
      if (!gizlendi) return;
      const ms = Date.now() - gizlendi; gizlendi = 0;
      setD((x) => (x.asama === 'bitti' ? x : (minikMotor.saatKaydir!(x, ms) as MinikDurum)));
    };
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, []);
  const g = minikMotor.gorunum(d, 'ben') as MinikGorunum;
  return {
    g, gonder: (i: number) => setD((x) => uygula(x, { t: 'cevap', i })),
    ileri: () => setD((x) => (x.asama === 'acik' || x.asama === 'ezber' ? uygula({ ...x, bitis: Date.now() }, { t: 'sureBitti' }) : x)),
    yeniden: () => setD(minikMotor.elBaslat({ oyuncular: [{ id: 'ben' }], elNo: 1, baslayan: 0, rng: Math.random, ayar }) as MinikDurum),
  };
}

function YerelOyun({ ayar, baslik, geri, bitince, sonraki }: { ayar: Record<string, unknown>; baslik: string; geri: string; bitince?: (g: MinikGorunum) => void; sonraki?: string }) {
  const { g, gonder, ileri, yeniden } = useYerelOyun(ayar);
  useEffect(() => { if (g.asama === 'bitti') bitince?.(g); }, [g.asama]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <nav className="mn-yol-iz" aria-label="Konum"><Bag to={geri}><ArrowLeft size={14} aria-hidden="true" /> Geri</Bag><span>{baslik}</span></nav>
      <MinikTahta g={g} ben="ben" gonder={gonder} saat={Date.now} ad={() => 'Sen'} tekKisi
        sonButon={<div className="mn-gezinti">
          {sonraki && <Bag to={sonraki} className="mn-dugme">Sonraki seviye <ArrowRight size={18} aria-hidden="true" /></Bag>}
          <button type="button" className={`mn-dugme${sonraki ? ' is-ikinci' : ''}`} onClick={yeniden}>Yeniden başla</button>
          <Bag to={geri} className="mn-dugme is-ikinci">Bitir</Bag>
        </div>} />
      {g.asama === 'acik' && <div className="mn-gezinti"><button type="button" className="mn-dugme" onClick={ileri} autoFocus>Sonraki <ArrowRight size={18} /></button></div>}
    </>
  );
}

function Oyna({ kip }: { kip: MinikKip }) {
  if (!(kip in KIP_AYAR) || kip === 'seviye' || kip === 'duello') return <p className="mn-bos">Bilinmeyen kip. <Bag to={KOK}>Zekâ Soruları</Bag></p>;
  const q = new URLSearchParams(location.search);
  const mod = q.get('mod') || 'karisik';
  const z = Number(q.get('z')) || 1;
  const turler = modTurler(mod);
  const tur = turler.length === 1 ? TUR_BILGI[turler[0]].ad : 'Tüm türler';
  const geri = turler.length === 1 ? `${KOK}/${turler[0]}?z=${z}` : KOK;
  return <YerelOyun ayar={{ minikKip: kip, minikMod: mod, minikZorluk: z }} baslik={`${KIP_AYAR[kip].ad}${kip === 'hizli' || kip === 'hayatta' ? ` · ${tur} · ${ZORLUK_AD[z - 1] || ''}` : ''}`} geri={geri} />;
}

/* ------------------------------------------------------------------ seviye yolu ------------------------------------------------------------------ */
const SEVIYE_ANAHTAR = 'minik.seviye';
/** 54 seviye: 18 tür × 3 zorluk; her seviye o kovadan 5 sabit soru */
// Kayıtlı ilerleme seviye numarasına bağlı: ilk 18 türün 1–3. seviyeleri eski sırada kalır, yeniler (yeni türler ve Uzman) sona eklenir
const ESKI_TUR = MINIK_TURLER.slice(0, 18), YENI_TUR = MINIK_TURLER.slice(18);
export const SEVIYELER = [
  ...([1, 2, 3] as Zorluk[]).flatMap((z) => ESKI_TUR.map((tur) => ({ tur, z }))),
  ...([1, 2, 3] as Zorluk[]).flatMap((z) => YENI_TUR.map((tur) => ({ tur, z }))),
  ...MINIK_TURLER.map((tur) => ({ tur, z: 4 as Zorluk })),
].filter((s) => kova(s.tur, s.z).length >= 5);
export function seviyeSorulari(no: number): string[] {
  const s = SEVIYELER[no]; if (!s) return [];
  const l = kova(s.tur, s.z);
  // Tohumlu karıştırma: aynı seviye her yerde aynı 5 farklı soruyu verir (eski (i*7+no) % n formülü yineliyordu)
  return karis(mulberry(ozet(`zeka-seviye:${s.tur}-${s.z}`)), l).slice(0, 5).map((x) => x.id);
}
/** İlerleme anahtarı dizi sırasına değil, seviyenin kendisine bağlı: `${tur}-${z}` */
const seviyeAnahtar = (no: number) => { const s = SEVIYELER[no]; return s ? `${s.tur}-${s.z}` : String(no); };
function yildizOku(): Record<string, number> {
  try {
    const ham = JSON.parse(localStorage.getItem(SEVIYE_ANAHTAR) || '{}') as Record<string, number>;
    // Göç: eski kayıt seviye numarasıyla tutuluyordu ("12": 3) → tür-zorluk anahtarına taşı
    let degisti = false;
    const l: Record<string, number> = {};
    for (const [k, v] of Object.entries(ham)) {
      if (/^\d+$/.test(k)) { const a = seviyeAnahtar(Number(k)); l[a] = Math.max(l[a] || 0, Number(v) || 0); degisti = true; } else l[k] = Math.max(l[k] || 0, Number(v) || 0);
    }
    if (degisti) localStorage.setItem(SEVIYE_ANAHTAR, JSON.stringify(l));
    return l;
  } catch { return {}; }
}
const yildizAl = (l: Record<string, number>, no: number) => l[seviyeAnahtar(no)] || 0;
function yildizYaz(no: number, y: number) { try { const l = yildizOku(); const a = seviyeAnahtar(no); l[a] = Math.max(l[a] || 0, y); localStorage.setItem(SEVIYE_ANAHTAR, JSON.stringify(l)); } catch { /* yok */ } }
const acikMi = (no: number, l: Record<string, number>) => no === 0 || yildizAl(l, no - 1) >= 1;

function SeviyeYolu() {
  const l = yildizOku();
  const toplam = Object.values(l).reduce((a, b) => a + b, 0);
  return (
    <>
      <nav className="mn-yol-iz" aria-label="Konum"><Bag to={KOK}>Zekâ Soruları</Bag></nav>
      <header className="mn-bas"><h1>Seviye Yolu</h1><p>{SEVIYELER.length} seviye, her biri 5 soru. Bir seviyeden en az 1 yıldız alınca sonraki açılır. Toplam: {toplam} yıldız.</p></header>
      {ZORLUKLAR.map((z) => (
        <section key={z} className="mn-bolum">
          <h2>{ZORLUK_AD[z - 1]}</h2>
          <ol className="mn-seviyeler">
            {SEVIYELER.map((s, i) => ({ s, i })).filter(({ s }) => s.z === z).map(({ s, i }) => {
              const acik = acikMi(i, l);
              const y = yildizAl(l, i);
              const ic = <><b>{i + 1}</b><span>{TUR_BILGI[s.tur].ad}</span><small aria-hidden="true">{acik ? [1, 2, 3].map((k) => <Star key={k} size={12} fill={k <= y ? 'currentColor' : 'none'} />) : <Lock size={12} />}</small></>;
              return <li key={i}>{acik
                ? <Bag to={`${KOK}/seviye/${i}`} className="mn-seviye" label={`Seviye ${i + 1}: ${TUR_BILGI[s.tur].ad}, ${y} yıldız`}>{ic}</Bag>
                : <span className="mn-seviye is-kilitli" aria-label={`Seviye ${i + 1} kilitli`}>{ic}</span>}</li>;
            })}
          </ol>
        </section>
      ))}
    </>
  );
}
function SeviyeOyna({ no }: { no: number }) {
  const s = SEVIYELER[no];
  if (!s || !acikMi(no, yildizOku())) return <p className="mn-bos">Bu seviye henüz kilitli. <Bag to={`${KOK}/seviye`}>Seviye Yolu</Bag></p>;
  return <YerelOyun ayar={{ minikKip: 'seviye', minikSorular: seviyeSorulari(no) }} baslik={`Seviye ${no + 1} · ${TUR_BILGI[s.tur].ad}`} geri={`${KOK}/seviye`}
    bitince={(g) => yildizYaz(no, g.yildiz?.ben ?? 1)} sonraki={SEVIYELER[no + 1] ? `${KOK}/seviye/${no + 1}` : undefined} />;
}
