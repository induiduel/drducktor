/**
 * Ateş ve Su — Macera Defteri: hikâyenin bütün ögelerini canlı (animasyonlu) gösteren galeri.
 * Sekmeler: Karakterler · Canavarlar · Malzemeler · İksirler · Eşyalar. Her kart küçük bir tuval; tek rAF hepsini çizer.
 * Efektler (iksir köpüğü, kıvılcım, buhar, arınma) atesSuEfekt.ts fiziğiyle canlı yürür.
 */
import { useEffect, useRef, useState } from 'react';
import { BookOpen, X } from 'lucide-react';
import { CANAVARLAR, CANAVAR_SIRASI, KARAKTERLER } from '../../../services/masa/motor/atesSuCanavar';
import { IKSIRLER, MALZEMELER, MALZEME_SIRASI } from '../../../services/masa/motor/atesSuSimya';
import { efektAdim, YAYICI, type Efekt } from '../../../services/masa/motor/atesSuEfekt';
import { yerlestir, type CizOpt, type Cizici } from './atesSuCizOrtak';
import { KARAKTER_CIZ, DUCKTOR_IFADELER } from './atesSuKarakterCiz';
import { canavarCiz } from './atesSuCanavarCiz';
import { ESYA_CIZ, iksirCiz, MALZEME_CIZ, sandikCiz } from './atesSuEsyaCiz';
import { efektCiz } from './atesSuEfektCiz';
import '../../../styles/masa/atessu-defter.css';
import '../../../styles/masa/atessu-tema.css';

type Sekme = 'karakter' | 'canavar' | 'malzeme' | 'iksir' | 'esya';
const SEKME_AD: Record<Sekme, string> = { karakter: 'Karakterler', canavar: 'Canavarlar', malzeme: 'Malzemeler', iksir: 'İksirler', esya: 'Eşyalar' };

/** Kartın çizim tarifi: çizici + boy oranı + isteğe bağlı efekt yayıcısı (kare birimi = kart yüksekliğinin 1/4'ü) */
interface Kart { id: string; ad: string; alt: string; aciklama: string; ciz: Cizici; boy?: number; opt?: Partial<CizOpt>; yay?: (r: () => number, t: number) => Efekt[] }

const BOS: Cizici = () => {};
/** Canavar çizicileri oyun ölçeğinde çizer (100 birim = 2,2 kare; patronlar tam 100). Galeride hepsini karta sığacak boya getir. */
function galeriOlcek(id: string) {
  const c = CANAVARLAR[id], hf = c.patron ? 1 : c.boy[1] / 2.2, wf = hf * c.boy[0] / c.boy[1];
  return Math.min(0.62 / hf, 0.88 / wf);
}
const ESYA_AD: Record<string, string> = {
  karaKazan: 'Kara Kazan', vakMektubu: 'Vak\'ın mektubu', ducktorAfisi: 'Ducktor\'un afişi', defter: 'Ducktor\'un defteri',
  haritaParcasi: 'Harita parçası', simyaTezgahi: 'Simya tezgâhı', mekanikOrdek: 'Mekanik Ördek Laboratuvarı',
};

function kartlar(s: Sekme, ifade: string, canDurum: 'normal' | 'saldiri' | 'dost'): Kart[] {
  switch (s) {
    case 'karakter': return KARAKTERLER.map((k) => ({
      id: k.id, ad: k.ad, alt: k.rol, aciklama: `${k.aciklama} “${k.soz}”`, ciz: KARAKTER_CIZ[k.id as keyof typeof KARAKTER_CIZ] || BOS,
      boy: k.id === 'ducktor' ? 0.82 : k.id === 'lili' ? 0.72 : 0.55, opt: k.id === 'ducktor' ? { ifade } : {},
      yay: k.id === 'kor' ? (r) => YAYICI.kivilcim(0, -1.6, r, 1) : k.id === 'ducktor' ? (r) => YAYICI.kopuk(1.05, -2.2, r, ifade === 'iyi' ? '--a-isik' : '--a-zehir', 1) : undefined,
    }));
    case 'canavar': return CANAVAR_SIRASI.map((id) => {
      const c = CANAVARLAR[id];
      return { id, ad: c.ad, alt: `${c.patron ? 'Patron · ' : ''}zayıf: ${{ ates: 'ateş', su: 'su', ikisi: 'ikisi de', yok: 'ışık' }[c.zayif]}`, aciklama: c.aciklama,
        ciz: (x, o) => canavarCiz(x, id, o), boy: galeriOlcek(id), opt: { dost: canDurum === 'dost', saldiri: canDurum === 'saldiri' },
        yay: canDurum === 'dost' ? (r, t) => (t % 2.5 < 0.02 ? YAYICI.arinma(0, -1.5, r) : []) : id === 'magmaOrdegi' ? (r) => YAYICI.kul(0, -2.5, r, 1) : undefined };
    });
    case 'malzeme': return [...MALZEME_SIRASI.map((id) => ({ id, ad: MALZEMELER[id].ad, alt: { ates: 'Ateş sınıfı', su: 'Su sınıfı', oz: 'Öz sınıfı' }[MALZEMELER[id].sinif] + (MALZEMELER[id].nadirlik === 'nadir' ? ' · nadir' : ''), aciklama: MALZEMELER[id].aciklama, ciz: MALZEME_CIZ[id] || BOS, boy: 0.5 })),
      { id: 'yonca', ad: 'Yonca', alt: 'Şans bitkisi', aciklama: 'Toplayınca sandık şansı artar; dört yapraklısı doğrudan +1 can.', ciz: MALZEME_CIZ.yonca || BOS, boy: 0.5 },
      { id: 'yonca4', ad: 'Dört Yapraklı Yonca', alt: 'Çok nadir', aciklama: 'Bulana doğrudan +1 can.', ciz: MALZEME_CIZ.yonca || BOS, boy: 0.5, opt: { ifade: 'dort' }, yay: (r, t) => (t % 1.6 < 0.02 ? YAYICI.yildiz(0, -1.2, r, 4) : []) }];
    case 'iksir': return IKSIRLER.map((k) => ({ id: k.id, ad: k.ad, alt: k.uretilir ? Object.entries(k.tarif).map(([m, n]) => `${MALZEMELER[m]?.ad || (m === 'yonca' ? 'Yonca' : m)} ×${n}`).join(' + ') : 'Yalnız hikâyede',
      aciklama: k.etki, ciz: (x, o) => iksirCiz(x, k, o), boy: 0.55, yay: (r) => YAYICI.kopuk(0, -2.3, r, k.renk, 1) }));
    case 'esya': return [
      ...(['tahta', 'gumus', 'altin', 'lanetli'] as const).map((tur) => ({ id: `sandik-${tur}`, ad: { tahta: 'Tahta sandık', gumus: 'Gümüş sandık', altin: 'Altın sandık', lanetli: 'Lanetli sandık' }[tur],
        alt: 'Hazine', aciklama: { tahta: 'Her bölümde 0–2; para ve sık malzeme.', gumus: 'Gizli alanlarda; ikisi birlikte açar.', altin: 'Patron sonrası; can ve bölge malzemesi.', lanetli: 'Ducktor\'un tuzağı: yarı ganimet, yarı küçük kötülük.' }[tur],
        ciz: (x: CanvasRenderingContext2D, o: CizOpt) => sandikCiz(x, tur, { ...o, acik: Math.max(0, Math.sin(o.t * 1.2)) }), boy: 0.5,
        yay: (r: () => number, t: number) => (Math.sin(t * 1.2) > 0.9 && t % 0.2 < 0.02 ? (tur === 'lanetli' ? YAYICI.duman(0, -1.4, r, 1, '--a-magara-2') : YAYICI.yildiz(0, -1.4, r, 2)) : []) })),
      ...Object.keys(ESYA_AD).map((id) => ({ id, ad: ESYA_AD[id], alt: 'Hikâye ögesi', aciklama: '', ciz: ESYA_CIZ[id] || BOS, boy: id === 'mekanikOrdek' || id === 'karaKazan' ? 0.8 : 0.55,
        yay: id === 'karaKazan' || id === 'simyaTezgahi' ? (r: () => number) => [...YAYICI.kopuk(0, -2.6, r, '--a-zehir', 1), ...(Math.random() < 0.3 ? YAYICI.buhar(0, -3, r, 1) : [])] : undefined })),
    ];
  }
}

function renkCoz(): (j: string) => string {
  const cs = getComputedStyle(document.documentElement), bel = new Map<string, string>();
  return (j) => { if (!j.startsWith('--')) return j; let v = bel.get(j); if (v === undefined) { v = cs.getPropertyValue(j).trim() || '#888'; bel.set(j, v); } return v; };
}

function KartTuval({ k, kayit }: { k: Kart; kayit: (c: HTMLCanvasElement | null, k: Kart) => void }) {
  return <canvas ref={(c) => kayit(c, k)} className="asd-tuval" aria-hidden="true" />;
}

/** gomulu: Dünya sayfasının "Defter" sekmesi olarak çizilir (kendi penceresi, kapat düğmesi ve Esc yok) */
export default function AtesSuDefter({ onKapat, gomulu }: { onKapat?: () => void; gomulu?: boolean }) {
  const [sekme, setSekme] = useState<Sekme>('karakter');
  const [ifade, setIfade] = useState<string>('kibirli');
  const [canDurum, setCanDurum] = useState<'normal' | 'saldiri' | 'dost'>('normal');
  const [sec, setSec] = useState(0);
  const tuvaller = useRef(new Map<string, { c: HTMLCanvasElement; k: Kart; e: Efekt[] }>());
  const liste = kartlar(sekme, ifade, canDurum);
  const secili = liste[Math.min(sec, liste.length - 1)];

  // Ekran dışındaki kart tuvalleri çizilmez (kaydırılan ızgarada onlarca tuval var)
  const gorunen = useRef(new WeakSet<Element>());
  const gozcu = useRef<IntersectionObserver | null>(null);
  if (!gozcu.current && typeof IntersectionObserver !== 'undefined') {
    gozcu.current = new IntersectionObserver((girdiler) => { for (const g of girdiler) { if (g.isIntersecting) gorunen.current.add(g.target); else gorunen.current.delete(g.target); } });
  }
  useEffect(() => () => gozcu.current?.disconnect(), []);
  const kayit = (c: HTMLCanvasElement | null, k: Kart) => {
    const m = tuvaller.current, eski = m.get(k.id);
    if (eski && eski.c !== c) gozcu.current?.unobserve(eski.c);
    if (c) { m.set(k.id, { c, k, e: eski?.e || [] }); if (eski?.c !== c) gozcu.current?.observe(c); } else m.delete(k.id);
  };

  useEffect(() => { if (!onKapat) return; const f = (e: KeyboardEvent) => { if (e.key === 'Escape') onKapat(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [onKapat]);

  useEffect(() => {
    const renk = renkCoz(), az = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, once = performance.now(), tohum = 7;
    const r = () => { tohum = (tohum * 16807) % 2147483647; return tohum / 2147483647; };
    const tur = (simdi: number) => {
      const dt = Math.min(0.05, (simdi - once) / 1000); once = simdi;
      const t = az ? 0 : simdi / 1000;
      for (const v of tuvaller.current.values()) {
        const { c, k } = v, w = c.clientWidth, h = c.clientHeight;
        if (!w || !h || (gozcu.current && !gorunen.current.has(c))) continue;
        const dpr = Math.min(2, devicePixelRatio || 1);
        if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
        const x = c.getContext('2d'); if (!x) continue;
        x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
        const kare = h / 4, ayakY = h * 0.9;
        try { yerlestir(x, k.ciz, w / 2, ayakY, h * (k.boy ?? 0.6), { t, renk, ...k.opt }); } catch { /* eksik çizim tüm galeriyi durdurmasın */ }
        if (!az) {
          if (k.yay && r() < 0.35) v.e = v.e.concat(k.yay(r, t));
          v.e = efektAdim(v.e, dt, (_x, y) => y >= 0);
          x.save(); x.translate(w / 2, ayakY); efektCiz(x, v.e, kare, renk); x.restore();
        }
      }
      raf = requestAnimationFrame(tur);
    };
    raf = requestAnimationFrame(tur);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className={`asd${gomulu ? ' is-gomulu' : ''}`} {...(gomulu ? { 'aria-label': 'Macera Defteri' } : { role: 'dialog', 'aria-modal': true, 'aria-label': 'Macera Defteri' })}>
      <div className="asd-kart">
        <header className="asd-ust">
          <h2><BookOpen size={18} /> Macera Defteri</h2>
          <nav className="asd-sekmeler" role="tablist">
            {(Object.keys(SEKME_AD) as Sekme[]).map((s) => (
              <button key={s} type="button" role="tab" aria-selected={sekme === s} className={sekme === s ? 'is-secili' : ''} onClick={() => { setSekme(s); setSec(0); }}>{SEKME_AD[s]}</button>
            ))}
          </nav>
          {onKapat && !gomulu && <button type="button" className="ash-kapat" onClick={onKapat} aria-label="Defteri kapat"><X size={18} /></button>}
        </header>
        {sekme === 'karakter' && (
          <div className="asd-araclar" aria-label="Dr. Ducktor ifadesi">
            Ducktor: {DUCKTOR_IFADELER.map((f) => <button key={f} type="button" className={ifade === f ? 'is-secili' : ''} onClick={() => setIfade(f)}>{{ kibirli: 'Kibirli', kahkaha: 'Kahkaha', kizgin: 'Kızgın', uzgun: 'Üzgün', iyi: 'Arınmış' }[f] || f}</button>)}
          </div>
        )}
        {sekme === 'canavar' && (
          <div className="asd-araclar" aria-label="Canavar durumu">
            {(['normal', 'saldiri', 'dost'] as const).map((d) => <button key={d} type="button" className={canDurum === d ? 'is-secili' : ''} onClick={() => setCanDurum(d)}>{{ normal: 'Gezinti', saldiri: 'Saldırı', dost: 'Arınmış (dost)' }[d]}</button>)}
          </div>
        )}
        <div className="asd-govde">
          <ul className="asd-izgara">
            {liste.map((k, i) => (
              <li key={k.id}>
                <button type="button" className={`asd-oge${i === sec ? ' is-secili' : ''}`} onClick={() => setSec(i)} aria-label={k.ad}>
                  <KartTuval k={k} kayit={kayit} />
                  <span className="asd-ad">{k.ad}</span>
                </button>
              </li>
            ))}
          </ul>
          {secili && (
            <aside className="asd-bilgi" aria-live="polite">
              <KartTuval k={{ ...secili, id: `${secili.id}-buyuk` }} kayit={kayit} />
              <h3>{secili.ad}</h3>
              <p className="ash-etiket">{secili.alt}</p>
              {secili.aciklama && <p>{secili.aciklama}</p>}
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
