/**
 * Ateş ve Su — oyun içi ana menü ve ara (duraklatma) menüsü. İkisi aynı çerçeveyi paylaşır:
 * obsidyen taş kart, solda kor ışığı, sağda su ışığı, ortada canlı çizilmiş Kor ve Damla (atesSuKarakterCiz).
 * Menü yalnız istemci katmanıdır: bölüm seçimi (`sec`) ve can kipi (`canKipi`) yine hamleyle sunucuya gider.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Flame, Droplet, Gamepad2, Heart, Users, Map as HaritaSimge, Maximize2, Minimize2, Play, Settings, Home, RotateCcw, Music, Volume2, Sparkles, Gauge } from 'lucide-react';
import type { AtesSuGorunum } from '../../../services/masa/tipler';
import { masa } from '../../../services/masa/istemci';
import { bolumBilgi, bolumSira } from '../../../services/masa/motor/atesSuBolumler';
import { CAN_BAS, DURAKLAR, durakBolgesi, ILK_DURAK } from '../../../services/masa/motor/atesSuHarita';
import { KARAKTER_CIZ } from './atesSuKarakterCiz';
import { yerlestir } from './atesSuCizOrtak';
import { cevrimIste, sonMasaSil } from './atesSuGorulen';
import { git } from '../../../vitrin/yol';
import { muzikVar, sesAyar, sesAyarla } from './atesSuSes';
import { KADEME_ACIKLAMA, KADEME_AD, KADEMELER, kalite, kaliteAyarla, type Kademe } from './atesSuKalite';
import { fpsKayitAcik } from './atesSuFpsKayit';
import '../../../styles/masa/atessu-menu.css';

export type MenuEkran = 'ana' | 'ara';
const ANA_DURAK = new Set(DURAKLAR.filter((d) => d.tur !== 'yan').map((d) => d.id));

interface Ozellik {
  tur: MenuEkran;
  g: AtesSuGorunum;
  kurucu: boolean;
  /** dokunmatikte tuş/kol seçimi gösterilir */
  dokunmatik: boolean;
  kontrol: 'tus' | 'kol';
  onKontrol: () => void;
  tam: boolean;
  onTam: () => void;
  onDevam: () => void;
  onHarita: () => void;
  onAnaMenu: () => void;
  onBastan: () => void;
  /** bu masanın kodu (son masa önerisi bu masayı göstermez) */
  kod: string;
}

export default function AtesSuMenu(o: Ozellik) {
  const { tur, g } = o;
  const h = g.harita;
  const [ayar, setAyar] = useState(false);
  const ilk = useRef<HTMLButtonElement>(null);
  useEffect(() => { ilk.current?.focus(); }, [tur, ayar]);
  // Esc: ayarlardan geri, ara menüde oyuna dön (ana menüde bir şey yapmaz)
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (ayar) setAyar(false); else if (tur === 'ara') o.onDevam();
    };
    addEventListener('keydown', f, true);
    return () => removeEventListener('keydown', f, true);
  }, [ayar, tur, o]);

  const durak = DURAKLAR.find((d) => d.id === h.durak);
  const bolge = durakBolgesi(h.durak);
  const yeni = h.durak === ILK_DURAK && h.bitti.length === 0 && !g.olum; // bir kez bile denendiyse "Devam et"
  const kip = g.yerel ? 'ayni' : 'cevrim';

  return (
    <div className={`asm is-${tur}`} role="dialog" aria-modal="true" aria-label={tur === 'ana' ? 'Ateş ve Su ana menü' : 'Oyun duraklatıldı'}>
      <div className="asm-kart">
        <Ikili />
        <header className="asm-baslik">
          {tur === 'ana'
            ? <h2><span className="is-kor">Ateş</span> <i>ve</i> <span className="is-damla">Su</span></h2>
            : <h2>Duraklatıldı</h2>}
          <p>{tur === 'ana' ? 'Profesörün İzinde' : `${bolumSira(g.bolum) < 0 ? 'Yan bölüm' : `Bölüm ${bolumSira(g.bolum) + 1}`} · ${bolumBilgi(g.bolum)?.ad || ''}`}</p>
        </header>

        {ayar ? (
          <section className="asm-govde" aria-label="Ayarlar">
            <h3 className="asm-ara-baslik">Ayarlar</h3>
            <Kipler g={g} kurucu={o.kurucu} />
            <div className="asm-satir">
              <span><Maximize2 size={16} aria-hidden="true" /> Tam ekran</span>
              <button type="button" className="asm-anahtar" aria-pressed={o.tam} onClick={o.onTam}>{o.tam ? <><Minimize2 size={15} /> Açık</> : 'Kapalı'}</button>
            </div>
            {o.dokunmatik && (
              <div className="asm-satir">
                <span><Gamepad2 size={16} aria-hidden="true" /> Dokunmatik denetim</span>
                <button type="button" className="asm-anahtar" aria-pressed={o.kontrol === 'kol'} onClick={o.onKontrol}>{o.kontrol === 'kol' ? 'Kol' : 'Tuşlar'}</button>
              </div>
            )}
            <KaliteAyari />
            <OlcumAyari />
            <SesAyarlari />
            <p className="asm-not">{g.yerel ? 'Kor: W A S D, atış E · Damla: oklar, atış Enter' : 'Yürü: ← → ya da A D · Zıpla: ↑ ya da W · Atış: E ya da Enter'} · Duraklat: Esc</p>
            <button ref={ilk} type="button" className="asm-dugme" onClick={() => setAyar(false)}><ArrowLeft size={18} /> Geri</button>
          </section>
        ) : tur === 'ana' ? (
          <section className="asm-govde">
            <nav className="asm-liste" aria-label="Menü">
              <button ref={ilk} type="button" className="asm-dugme is-birincil" onClick={o.onDevam}>
                <Play size={18} /> {yeni ? 'Maceraya başla' : 'Devam et'}
                {!yeni && durak && <small>{bolge ? `${bolge.ad} · ` : ''}{durak.ad}</small>}
              </button>
              <button type="button" className="asm-dugme" onClick={o.onHarita}><HaritaSimge size={18} /> Haritadan bölüm seç</button>
              <button type="button" className="asm-dugme" onClick={() => setAyar(true)}><Settings size={18} /> Ayarlar</button>
              <button type="button" className="asm-dugme" onClick={() => kipDegis(g.yerel)}><Users size={18} /> {g.yerel ? 'Arkadaşla çevrim içi oyna' : 'Oyun kipini değiştir'}
                <small>{g.yerel ? 'Yeni arkadaşla sıfırdan ya da bir arkadaşla kaldığın yerden' : 'Aynı ekran ya da başka bir arkadaş'}</small></button>
            </nav>
            {!yeni && <p className="asm-not asm-hikaye">Hikâye: {h.bitti.filter((id) => ANA_DURAK.has(id)).length}/{ANA_DURAK.size} bölüm{bolge ? ` · ${bolge.ad}` : ''}</p>}
            {/* birincil eylem önce: kip ayarları altta (yatay telefonda "Devam et" ekranın altında kalıyordu) */}
            <Kipler g={g} kurucu={o.kurucu} />
            {!o.kurucu && <p className="asm-not">Bölümü ve kipi masayı kuran seçer; sen “Devam et” ile katıl.</p>}
          </section>
        ) : (
          <nav className="asm-govde asm-liste" aria-label="Ara menü">
            <button ref={ilk} type="button" className="asm-dugme is-birincil" onClick={o.onDevam}><Play size={18} /> Devam</button>
            <button type="button" className="asm-dugme" onClick={o.onBastan}><RotateCcw size={18} /> Bölümü baştan</button>
            <button type="button" className="asm-dugme" onClick={o.onHarita}><HaritaSimge size={18} /> Haritaya dön</button>
            <button type="button" className="asm-dugme" onClick={() => setAyar(true)}><Settings size={18} /> Ayarlar</button>
            <button type="button" className="asm-dugme" onClick={o.onAnaMenu}><Home size={18} /> Ana menü</button>
            <p className="asm-not">{g.yerel ? 'Kor: W A S D, atış E · Damla: oklar, atış Enter' : 'Yürü: ← → ya da A D · Zıpla: ↑ ya da W · Atış: E ya da Enter'}</p>
          </nav>
        )}
        <p className="asm-kip-alt" aria-hidden="true">{kip === 'ayni' ? 'Aynı ekranda iki kişi' : 'Çevrim içi iki kişi'}{h.canKipi ? ` · ${h.can} can` : ''}</p>
      </div>
    </div>
  );
}

/** Açılış menüsüne dön (ilerleme hesapta / cihazda durur); aynı ekrandan gelindiyse arkadaş bölümü açık gelir */
function kipDegis(yerel: boolean) {
  if (yerel) cevrimIste();
  sonMasaSil();
  git('/oyun/atessu', true);
  masa.cik();
}

/** Can kipi anahtarı (kişi sayısı masa kurulurken belirlenir; menünün altında yazar) */
function Kipler({ g, kurucu }: { g: AtesSuGorunum; kurucu: boolean }) {
  const h = g.harita;
  return (
    <div className="asm-kipler">
      <div className={`asm-satir asm-can${kurucu ? '' : ' is-kapali'}`}>
        <span><Heart size={16} aria-hidden="true" /> Can kipi<small>{CAN_BAS} can; bitince bölge başına</small></span>
        <button type="button" className="asm-anahtar" aria-pressed={h.canKipi} disabled={!kurucu} onClick={() => masa.hamle({ t: 'canKipi', acik: !h.canKipi })}>{h.canKipi ? 'Açık' : 'Kapalı'}</button>
      </div>
    </div>
  );
}

/** Canlı Kor ve Damla: sol kor, sağ damla; hareket azaltılmışsa durağan */
export function Ikili() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const cs = getComputedStyle(c), renk = (j: string) => (j.startsWith('--') ? cs.getPropertyValue(j).trim() || '#888' : j);
    const az = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const tur = (simdi: number) => {
      const w = c.clientWidth, hh = c.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
      if (c.width !== Math.round(w * dpr) || c.height !== Math.round(hh * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(hh * dpr); }
      const x = c.getContext('2d');
      if (x && w) {
        const t = az ? 0 : simdi / 1000, boy = Math.min(hh * 1.4, w * 0.5);
        x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, hh);
        yerlestir(x, KARAKTER_CIZ.kor, w * 0.3, hh * 0.92 - (az ? 0 : Math.abs(Math.sin(t * 2.2)) * hh * 0.05), boy, { t, renk, yon: 1 });
        yerlestir(x, KARAKTER_CIZ.damla, w * 0.7, hh * 0.92 - (az ? 0 : Math.abs(Math.sin(t * 2.2 + 1.4)) * hh * 0.05), boy, { t, renk, yon: -1 });
      }
      if (!az) raf = requestAnimationFrame(tur);
    };
    raf = requestAnimationFrame(tur);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="asm-ikili" aria-hidden="true">
      <Flame className="asm-simge is-kor" size={22} />
      <canvas ref={ref} />
      <Droplet className="asm-simge is-damla" size={22} />
    </div>
  );
}

/** Görüntü kalitesi kademesi: Görsel → Dengeli → Performans (cihazda saklanır, oyun bir sonraki karede uygular) */
function KaliteAyari() {
  const [k, setK] = useState<Kademe>(kalite.kademe);
  const sonraki = () => { const y = KADEMELER[(KADEMELER.indexOf(k) + 1) % KADEMELER.length]; kaliteAyarla(y); setK(y); };
  return (
    <div className="asm-satir">
      <span><Sparkles size={16} aria-hidden="true" /> Görüntü kalitesi<small>{KADEME_ACIKLAMA[k]}</small></span>
      <button type="button" className="asm-anahtar" aria-label={`Görüntü kalitesi: ${KADEME_AD[k]}, değiştir`} onClick={sonraki}>{KADEME_AD[k]}</button>
    </div>
  );
}

/** Performans ölçümü (FPS kaydedici, atesSuFpsKayit): açılınca sayfa yenilenir, ekranda gösterge çıkar ve rapor sunucuya gider */
function OlcumAyari() {
  const acik = fpsKayitAcik();
  const degis = () => { try { localStorage.setItem('atessu-perf', acik ? '0' : '1'); } catch { /* gizli kip */ } location.reload(); };
  return (
    <div className="asm-satir">
      <span><Gauge size={16} aria-hidden="true" /> Performans ölçümü<small>FPS ve takılmaları kaydeder, geliştiriciye yollar</small></span>
      <button type="button" className="asm-anahtar" aria-pressed={acik} onClick={degis}>{acik ? 'Açık' : 'Kapalı'}</button>
    </div>
  );
}

/** Ses efektleri ve müzik anahtarları (cihazda saklanır) */
function SesAyarlari() {
  const [, yenile] = useState(0);
  const degis = (k: 'efekt' | 'muzik') => { sesAyarla({ [k]: !sesAyar[k] }); yenile((n) => n + 1); };
  return (
    <>
      <div className="asm-satir">
        <span><Volume2 size={16} aria-hidden="true" /> Ses efektleri</span>
        <button type="button" className="asm-anahtar" aria-pressed={sesAyar.efekt} onClick={() => degis('efekt')}>{sesAyar.efekt ? 'Açık' : 'Kapalı'}</button>
      </div>
      {muzikVar() && <div className="asm-satir">
        <span><Music size={16} aria-hidden="true" /> Müzik</span>
        <button type="button" className="asm-anahtar" aria-pressed={sesAyar.muzik} onClick={() => degis('muzik')}>{sesAyar.muzik ? 'Açık' : 'Kapalı'}</button>
      </div>}
    </>
  );
}
