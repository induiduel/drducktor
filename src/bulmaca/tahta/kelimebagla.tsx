import { useEffect, useRef, useState } from 'react';
import { Shuffle, Star } from 'lucide-react';
import type { TahtaOzellik } from '../tipler';
import type { KelimeBaglaD, KelimeBaglaH } from '../motor/kelimebagla';
import '../../styles/bulmaca/kelimebagla.css';

const M = 100; // çark merkezi (viewBox 200×200)

type Durum = { tur: 'dogru' | 'bonus' | 'zaten' | 'yanlis'; kelime: string; n: number } | null;

export default function Tahta({ d, oyna, bitti, ipucu, ipucuSira = 0 }: TahtaOzellik<KelimeBaglaD, KelimeBaglaH>) {
  const svg = useRef<SVGSVGElement>(null);
  const [secim, setSecim] = useState<number[]>([]);
  const [suruk, setSuruk] = useState(false);
  const [imlec, setImlec] = useState<[number, number] | null>(null);
  const [durum, setDurum] = useState<Durum>(null);
  const hareketli = useRef(false);

  const k = d.harfler.length;
  const R = k <= 5 ? 64 : 68, r = k <= 5 ? 24 : 21;
  /** Karıştırma yalnız görünümdür (hamle sayılmaz): harf i, çarkta sira.indexOf(i). konumunda */
  const [sira, setSira] = useState<number[]>(() => d.harfler.map((_, i) => i));
  useEffect(() => { setSira(d.harfler.map((_, i) => i)); }, [d.harfler]);
  const karistir = () => {
    setSecim([]);
    setSira((s) => { const a = [...s]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.length > 2 && a.every((v, i) => v === s[i]) ? [...a.slice(1), a[0]] : a; });
  };
  const yer = d.harfler.map((_, i) => { const p = Math.max(0, sira.indexOf(i)); const a = -Math.PI / 2 + (p * 2 * Math.PI) / k; return [M + R * Math.cos(a), M + R * Math.sin(a)] as [number, number]; });
  const yazilan = secim.map((i) => d.harfler[i]).join('');

  useEffect(() => { setSecim([]); }, [d.harfler]);
  useEffect(() => { if (!durum) return; const t = setTimeout(() => setDurum(null), 1100); return () => clearTimeout(t); }, [durum]);

  const nokta = (e: React.PointerEvent): [number, number] | null => {
    const b = svg.current?.getBoundingClientRect(); if (!b) return null;
    return [((e.clientX - b.left) / b.width) * 200, ((e.clientY - b.top) / b.height) * 200];
  };
  const isabet = (p: [number, number]) => yer.findIndex(([x, y]) => (x - p[0]) ** 2 + (y - p[1]) ** 2 <= (r + 6) ** 2);

  const gonder = (kelime: string) => {
    setSecim([]);
    if (kelime.length < 3) { if (kelime.length) setDurum({ tur: 'yanlis', kelime, n: Date.now() }); return; }
    const izg = d.kelimeler.find((w) => w.k === kelime);
    if (izg && !izg.acik) { setDurum({ tur: 'dogru', kelime, n: Date.now() }); oyna({ t: 'yaz', kelime }); return; }
    if (izg || d.bulunanBonus.includes(kelime)) { setDurum({ tur: 'zaten', kelime, n: Date.now() }); return; }
    if (d.bonus.includes(kelime)) { setDurum({ tur: 'bonus', kelime, n: Date.now() }); oyna({ t: 'yaz', kelime }); return; }
    setDurum({ tur: 'yanlis', kelime, n: Date.now() });
  };

  const asagi = (e: React.PointerEvent<SVGSVGElement>) => {
    if (bitti) return;
    const p = nokta(e); if (!p) return;
    const i = isabet(p); if (i < 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    hareketli.current = false;
    setSuruk(true); setImlec(p);
    if (secim.length && secim[secim.length - 1] === i) { gonder(yazilan); setSuruk(false); return; } // son harfe yeniden dokun: gönder
    if (secim.includes(i)) return;
    setSecim([...secim, i]);
  };
  const hareket = (e: React.PointerEvent) => {
    if (!suruk) return;
    const p = nokta(e); if (!p) return;
    setImlec(p);
    const i = isabet(p); if (i < 0) return;
    const son = secim[secim.length - 1];
    if (i === son) return;
    if (secim.length > 1 && secim[secim.length - 2] === i) { hareketli.current = true; setSecim(secim.slice(0, -1)); return; }
    if (!secim.includes(i)) { hareketli.current = true; setSecim([...secim, i]); }
  };
  const birak = () => {
    if (!suruk) return;
    setSuruk(false); setImlec(null);
    if (hareketli.current) gonder(yazilan); // sürükleme bitti; dokunarak seçimde harfler bekler
  };

  /* Klavye: harf yaz (çarktaki ilk kullanılmamış eşi seçilir), Enter gönderir, Backspace siler, Esc temizler */
  const harfSec = (i: number) => {
    if (bitti) return;
    if (secim.length && secim[secim.length - 1] === i) { setSecim(secim.slice(0, -1)); return; }
    if (!secim.includes(i)) setSecim([...secim, i]);
  };
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (bitti || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.key === 'Enter' && secim.length && !(t && t.tagName === 'BUTTON')) { e.preventDefault(); gonder(yazilan); return; }
      if (e.key === 'Backspace' && secim.length) { e.preventDefault(); setSecim(secim.slice(0, -1)); return; }
      if (e.key === 'Escape' && secim.length) { e.preventDefault(); setSecim([]); return; }
      if (e.key.length !== 1) return;
      const h = e.key.toLocaleUpperCase('tr-TR');
      const i = d.harfler.findIndex((x, j) => x.toLocaleUpperCase('tr-TR') === h && !secim.includes(j));
      if (i >= 0) { e.preventDefault(); setSecim([...secim, i]); }
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  });

  // ızgara hücreleri
  const hucre = new Map<string, { h: string; acik: boolean; yeni: number; ipucu: boolean }>();
  d.kelimeler.forEach((w) => {
    const yeni = durum?.tur === 'dogru' && durum.kelime === w.k;
    for (let i = 0; i < w.k.length; i++) {
      const key = `${w.r + (w.yon === 'd' ? i : 0)},${w.c + (w.yon === 'y' ? i : 0)}`;
      const o = hucre.get(key);
      const ip = !bitti && !!ipucu && ipucu.t === 'yaz' && ipucu.kelime === w.k && i <= ipucuSira && !w.acik;
      hucre.set(key, { h: w.k[i], acik: (o?.acik ?? false) || w.acik, yeni: yeni ? i : (o?.yeni ?? -1), ipucu: (o?.ipucu ?? false) || ip });
    }
  });
  const kutular = [];
  for (let rr = 0; rr < d.boy; rr++) for (let cc = 0; cc < d.en; cc++) {
    const h = hucre.get(`${rr},${cc}`);
    if (!h) continue;
    kutular.push(
      <div key={`${rr},${cc}`} className={`bs-kb-kutu${h.acik ? ' bs-kb-acik' : ''}${h.ipucu ? ' bs-kb-ipucu' : ''}${h.yeni >= 0 && h.acik ? ' bs-kb-yeni' : ''}`}
        style={{ gridRow: rr + 1, gridColumn: cc + 1, animationDelay: h.yeni >= 0 ? `${h.yeni * 60}ms` : undefined }}>
        {h.acik || h.ipucu ? h.h : ''}
      </div>,
    );
  }

  const onizleme = yazilan || (durum && durum.tur !== 'dogru' ? durum.kelime : '');
  const sinif = durum?.tur === 'yanlis' ? ' bs-kb-salla' : durum?.tur === 'bonus' ? ' bs-kb-bonus-oldu' : durum?.tur === 'zaten' ? ' bs-kb-zaten' : '';

  return (
    <div className={`bs-kb${bitti ? ' bs-kb-bitti' : ''}`}>
      <div className="bs-kb-izgara" style={{ gridTemplateColumns: `repeat(${d.en}, 1fr)`, gridTemplateRows: `repeat(${d.boy}, 1fr)`, ['--en' as string]: d.en, ['--boy' as string]: d.boy }}>
        {kutular}
      </div>
      <div className="bs-kb-orta">
        <div className="bs-kb-bonus" title="Bonus kelimeler" aria-label={`${d.bulunanBonus.length} bonus kelime`}><Star size={14} aria-hidden="true" /> {d.bulunanBonus.length}</div>
        <div key={durum?.n ?? 0} className={`bs-kb-onizleme${onizleme ? ' bs-kb-dolu' : ''}${sinif}`} aria-live="polite">
          {onizleme}{durum?.tur === 'bonus' && !yazilan ? ' · Bonus!' : durum?.tur === 'zaten' && !yazilan ? ' · Zaten var' : ''}
        </div>
        <button type="button" className="bs-kb-karistir" disabled={bitti} onClick={karistir} aria-label="Harfleri karıştır"><Shuffle size={20} aria-hidden="true" /></button>
      </div>
      <div className="bs-kb-cark-kap">
        <svg ref={svg} className="bs-kb-cark" viewBox="0 0 200 200" aria-hidden="true" onPointerDown={asagi} onPointerMove={hareket} onPointerUp={birak} onPointerCancel={() => { setSuruk(false); setImlec(null); setSecim([]); }}>
          <circle cx={M} cy={M} r={R + r + 6} className="bs-kb-zemin" />
          {secim.length > 1 && <polyline className="bs-kb-cizgi" points={secim.map((i) => yer[i].join(',')).join(' ')} />}
          {suruk && imlec && secim.length > 0 && <line className="bs-kb-cizgi" x1={yer[secim[secim.length - 1]][0]} y1={yer[secim[secim.length - 1]][1]} x2={imlec[0]} y2={imlec[1]} />}
          {d.harfler.map((h, i) => (
            <g key={`${i}-${h}-${d.kar}-${sira.indexOf(i)}`} className={`bs-kb-harf${secim.includes(i) ? ' bs-kb-secili' : ''}`} style={{ transformOrigin: `${yer[i][0]}px ${yer[i][1]}px` }}>
              <circle cx={yer[i][0]} cy={yer[i][1]} r={r} />
              <text x={yer[i][0]} y={yer[i][1]} dy="0.36em" textAnchor="middle">{h}</text>
            </g>
          ))}
        </svg>
        {secim.length > 0 && !suruk && (
          <div className="bs-kb-tus">
            <button type="button" onClick={() => setSecim([])}>Sil</button>
            <button type="button" className="bs-kb-gonder" onClick={() => gonder(yazilan)}>Gönder</button>
          </div>
        )}
      </div>
        <div className="bs-kb-harfler" role="group" aria-label="Harfler (klavyeden de yazabilirsin)">
          {sira.map((i) => (
            <button key={i} type="button" className={`bs-kb-harf-tus${secim.includes(i) ? ' is-on' : ''}`} disabled={bitti}
              aria-pressed={secim.includes(i)} aria-label={`${d.harfler[i]}${secim.includes(i) ? `, ${secim.indexOf(i) + 1}. seçili` : ''}`} onClick={() => harfSec(i)}>{d.harfler[i]}</button>
          ))}
        </div>
    </div>
  );
}
