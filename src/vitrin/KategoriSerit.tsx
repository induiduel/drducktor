/**
 * Ana ekranın kategori tanıtım şeridi: yatay kaydırılan büyük kartlar (dokunmatikte kaydır, masaüstünde oklar,
 * klavyede Tab). Kart: simge, ad, kısa tanım, oyun sayısı, ilk 3 oyunun çizimi → dokununca o kategori açılır.
 * Ayrıca "Ne oynasak?" hızlı seçimleri (2 kişilik, kalabalık, botla, hızlı).
 */
import React, { useEffect, useRef, useState } from 'react';
import { Baby, Bot, Brain, ChevronLeft, ChevronRight, Grid3x3, HeartHandshake, LayoutGrid, PartyPopper, Spade, TreePine, UsersRound, Zap, type LucideIcon } from 'lucide-react';
import { BOTSUZ, OYUNCU_SINIR } from '../services/masa/tipler';
import { KATEGORILER, OYUNLAR, type KategoriId, type OyunKarti } from './katalog';
import OyunGorsel from './OyunGorsel';

const IKON: Record<KategoriId, LucideIcon> = { minik: Baby, parti: PartyPopper, birlikte: HeartHandshake, zeka: Brain, okey: LayoutGrid, kart: Spade, tahta: Grid3x3, yilbasi: TreePine };
const TANIT: Record<KategoriId, string> = {
  minik: '6–8 yaş: BİLSEM tarzı resimli zekâ soruları, 18 soru türü.',
  parti: 'Anlat, çiz, blöf yap: kalabalık masaların kahkaha oyunları.',
  birlikte: 'Herkes aynı takımda; birlikte düşün, birlikte kazan.',
  zeka: 'Bilgi yarışmaları ve haritada toprak savaşları.',
  okey: 'Istakalı klasikler: Yedili, 101, Düz Okey ve açık masa oyunları.',
  kart: 'Uno’nun 16 modu ve klasik Pişti.',
  tahta: 'İki kişilik strateji: Go, XOX, Dört Bağla, Mangala.',
  yilbasi: 'Ağaç Süsleme ve Hediye Avı: Fındık ile Leblebi’yle mevsimlik oyunlar.',
};

/** "Ne oynasak?" hızlı seçimleri */
const sureDk = (o: OyunKarti) => { const m = o.sure.match(/(\d+)\s*dk/); return m ? Number(m[1]) : 99; };
export const HIZLI = {
  ikili: { ad: '2 kişilik', renk: '#e76f51', ikon: UsersRound as LucideIcon, suz: (o: OyunKarti) => !!o.tur && OYUNCU_SINIR[o.tur][0] <= 2 },
  kalabalik: { ad: 'Kalabalık (5+)', renk: '#ff6b9a', ikon: PartyPopper as LucideIcon, suz: (o: OyunKarti) => !!o.tur && OYUNCU_SINIR[o.tur][1] >= 5 },
  botla: { ad: 'Botla oyna', renk: '#3a86ff', ikon: Bot as LucideIcon, suz: (o: OyunKarti) => !!o.tur && !BOTSUZ.includes(o.tur) },
  hizli: { ad: 'Hızlı (≤5 dk)', renk: '#2a9d8f', ikon: Zap as LucideIcon, suz: (o: OyunKarti) => !!o.tur && (sureDk(o) <= 5 || !!o.etiket?.includes('Hızlı')) },
} as const;
export type HizliSecim = keyof typeof HIZLI;

export default function KategoriSerit({ sec }: { sec: (k: KategoriId) => void }) {
  const serit = useRef<HTMLDivElement>(null);
  const [kenar, setKenar] = useState({ sol: false, sag: true });
  const guncelle = () => { const s = serit.current; if (!s) return; setKenar({ sol: s.scrollLeft > 8, sag: s.scrollLeft + s.clientWidth < s.scrollWidth - 8 }); };
  useEffect(() => { guncelle(); const s = serit.current; s?.addEventListener('scroll', guncelle, { passive: true }); window.addEventListener('resize', guncelle); return () => { s?.removeEventListener('scroll', guncelle); window.removeEventListener('resize', guncelle); }; }, []);
  const kaydir = (yon: 1 | -1) => { const s = serit.current; if (s) s.scrollBy({ left: yon * Math.min(s.clientWidth * 0.8, 600), behavior: 'smooth' }); };
  return (
    <section className="vt-bolum vt-katserit" aria-labelledby="vt-kat-bas">
      <header className="vt-bolum-bas">
        <h2 id="vt-kat-bas" className="vt-baslik">Kategoriler</h2>
        <span>{KATEGORILER.length} kategori · {OYUNLAR.filter((o) => o.tur).length} oyun hazır, {OYUNLAR.filter((o) => !o.tur).length} oyun yolda</span>
        <span className="vt-katserit-oklar">
          <button type="button" className="vt-ikon" aria-label="Önceki kategoriler" disabled={!kenar.sol} onClick={() => kaydir(-1)}><ChevronLeft size={20} /></button>
          <button type="button" className="vt-ikon" aria-label="Sonraki kategoriler" disabled={!kenar.sag} onClick={() => kaydir(1)}><ChevronRight size={20} /></button>
        </span>
      </header>
      <div className={`vt-katserit-kap${kenar.sol ? ' is-sol' : ''}${kenar.sag ? ' is-sag' : ''}`}>
        <div className="vt-katserit-ic" ref={serit}>
          {KATEGORILER.map((k) => {
            const Ikon = IKON[k.id];
            const oyunlar = OYUNLAR.filter((o) => o.kategori === k.id);
            const hazir = oyunlar.filter((o) => o.tur);
            return (
              <button key={k.id} type="button" className="vt-katkart" style={{ '--k': k.renk } as React.CSSProperties} onClick={() => sec(k.id)} aria-label={`${k.ad}: ${hazir.length} oyun. Göster`}>
                <span className="vt-katkart-ust"><Ikon size={26} aria-hidden="true" /><em>{hazir.length} oyun{oyunlar.length > hazir.length ? ` · +${oyunlar.length - hazir.length} yakında` : ''}</em></span>
                <b>{k.ad}</b>
                <small>{TANIT[k.id]}</small>
                <span className="vt-katkart-resimler" aria-hidden="true">{(hazir.length ? hazir : oyunlar).slice(0, 3).map((o) => <span key={o.id}><OyunGorsel oyun={o} /></span>)}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
