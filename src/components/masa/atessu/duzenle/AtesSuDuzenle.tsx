/**
 * Ateş ve Su bölüm düzenleyicisi — yalnız geliştirici kipinde (`/atessu/duzenle`, Vitrin.tsx'te import.meta.env.DEV ile tembel yüklenir;
 * üretim paketine girmez). Kare boyama, nesne yerleştirme (eklenti düzenekleri dahil), eğitim balonu, "oyna" (gerçek fizik ve çizim),
 * v2 JSON dışa/içe aktarma ve çözüm kaydı (oynanan girdiler → atesSuOyna betiği → bölümün `cozum` alanı).
 * Taslak tarayıcıda (localStorage) saklanır; dosyaya yazmak için "İndir" ile `veri/atessu/<bolge>/<id>.json` yerine konur.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { ANA_IDLER, bolumBilgi, type AtesSuBolum } from '../../../../services/masa/motor/atesSuBolumler';
import { bolumYukle } from '../../../../services/masa/motor/atesSuYukle';
import {
  bolumDogrula, bolumJson, bolumOku, bosBolum, boyutla, HARFLER, kareBoya, katmanBul, KATMANLAR, nesneAlan, nesneBul, nesneEkle, nesneler, nesneSil, nesneYaz, type Secim,
} from '../../../../services/masa/motor/atesSuDuzenle';
import { girdiBetik, oynat } from '../../../../services/masa/motor/atesSuOyna';
import { CANAVARLAR } from '../../../../services/masa/motor/atesSuCanavar';
import { oyunCizimi } from '../AtesSuMasa';
import { izgaraCiz, type Jeton } from './duzenleCiz';
import AtesSuDuzenleOyna from './AtesSuDuzenleOyna';
import '../../../../styles/masa/atessu-duzenle.css';

type Arac = { tur: 'boya'; c: string } | { tur: 'nesne'; anahtar: string } | { tur: 'sec' };
const TASLAK = 'atessu-duzenle-taslak';

function taslakOku(): AtesSuBolum {
  try { const m = localStorage.getItem(TASLAK); if (m) return bolumOku(m); } catch { /* bozuk taslak: boş bölümle başla */ }
  return bosBolum();
}

export default function AtesSuDuzenle() {
  const [b, setB] = useState<AtesSuBolum>(taslakOku);
  const [arac, setArac] = useState<Arac>({ tur: 'boya', c: '#' });
  const [secim, setSecim] = useState<Secim | null>(null);
  const [hedef, setHedef] = useState('d1');
  const [oyna, setOyna] = useState(false);
  const [mesaj, setMesaj] = useState('');
  const [nesneMetin, setNesneMetin] = useState('');
  const [iceMetin, setIceMetin] = useState('');
  const gecmis = useRef<AtesSuBolum[]>([]);
  const ileri = useRef<AtesSuBolum[]>([]);
  const tuval = useRef<HTMLCanvasElement>(null);
  const imlec = useRef<{ i: number; j: number } | null>(null);
  const surukle = useRef<{ bas: { x: number; y: number }; son: { x: number; y: number }; ilk: AtesSuBolum } | null>(null);
  const [taslakAlan, setTaslakAlan] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const renk = useMemo<Jeton>(() => { const r = oyunCizimi.renkOku() as Record<string, string>; return (j) => r[j] ?? '#888'; }, []);

  /** değişiklik: geri alma yığınına eski hâli koyar (sürüklemede yalnız ilk adımda) */
  const degis = (y: AtesSuBolum, kaydet = true) => {
    if (kaydet) { gecmis.current.push(b); if (gecmis.current.length > 200) gecmis.current.shift(); ileri.current = []; }
    setB(y);
  };
  const geriAl = () => { const o = gecmis.current.pop(); if (o) { ileri.current.push(b); setB(o); setSecim(null); } };
  const yinele = () => { const o = ileri.current.pop(); if (o) { gecmis.current.push(b); setB(o); setSecim(null); } };

  useEffect(() => { try { localStorage.setItem(TASLAK, bolumJson(b)); } catch { /* depo dolu: taslak saklanmaz */ } }, [b]);
  useEffect(() => { document.title = `Düzenle: ${b.ad}`; }, [b.ad]);
  const secili = secim ? nesneler(b, secim.anahtar)[secim.i] : undefined;
  useEffect(() => { setNesneMetin(secili ? JSON.stringify(secili, null, 1) : ''); }, [secim, secili]);

  const ciz = () => { if (tuval.current) izgaraCiz(tuval.current, b, renk, secim, imlec.current, taslakAlan); };
  useEffect(ciz);
  useEffect(() => { const f = () => ciz(); addEventListener('resize', f); return () => removeEventListener('resize', f); });

  // klavye: geri al / yinele / sil (oyun açıkken ve yazı alanındayken değil)
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (oyna || (e.target as HTMLElement)?.closest?.('input, textarea, select')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) yinele(); else geriAl(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); yinele(); }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && secim) { e.preventDefault(); degis(nesneSil(b, secim)); setSecim(null); }
    };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  });

  const nokta = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), K = r.width / b.harita[0].length;
    return { x: (e.clientX - r.left) / K, y: (e.clientY - r.top) / K };
  };
  const kare = (p: { x: number; y: number }) => ({ x: Math.floor(p.x), y: Math.floor(p.y) });

  const bas = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = nokta(e), q = kare(p);
    surukle.current = { bas: q, son: q, ilk: b };
    if (arac.tur === 'boya') degis(kareBoya(b, q.x, q.y, e.button === 2 ? ' ' : arac.c));
    else if (arac.tur === 'sec') setSecim(nesneBul(b, p.x, p.y));
    else if (katmanBul(arac.anahtar)?.alan) setTaslakAlan({ x: q.x, y: q.y, w: 1, h: 1 });
  };
  const kay = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const q = kare(nokta(e));
    imlec.current = { i: q.x, j: q.y };
    const s = surukle.current;
    if (!s) { ciz(); return; }
    if (q.x === s.son.x && q.y === s.son.y) return;
    s.son = q;
    if (arac.tur === 'boya') degis(kareBoya(b, q.x, q.y, e.buttons === 2 ? ' ' : arac.c), false);
    else if (arac.tur === 'sec' && secim) degis(nesneYaz(s.ilk, secim, kaydir(nesneler(s.ilk, secim.anahtar)[secim.i], q.x - s.bas.x, q.y - s.bas.y)), s.ilk === b);
    else if (arac.tur === 'nesne' && katmanBul(arac.anahtar)?.alan) setTaslakAlan({ x: Math.min(s.bas.x, q.x), y: Math.min(s.bas.y, q.y), w: Math.abs(q.x - s.bas.x) + 1, h: Math.abs(q.y - s.bas.y) + 1 });
    else ciz();
  };
  const birak = () => {
    const s = surukle.current;
    surukle.current = null; setTaslakAlan(null);
    if (!s || arac.tur !== 'nesne') return;
    const k = katmanBul(arac.anahtar)!;
    const r = nesneEkle(b, k.anahtar, k.yeni(s.bas, s.son, hedef));
    degis(r.b); setSecim(r.secim);
  };

  const nesneUygula = () => {
    if (!secim) return;
    try { degis(nesneYaz(b, secim, JSON.parse(nesneMetin))); setMesaj('Nesne güncellendi.'); } catch (e) { setMesaj(`Nesne JSON hatası: ${(e as Error).message}`); }
  };
  const alanYaz = (anahtar: keyof AtesSuBolum, v: unknown) => degis({ ...b, [anahtar]: v === '' ? undefined : v } as AtesSuBolum);

  const metin = useMemo(() => bolumJson(b), [b]);
  const sorunlar = useMemo(() => bolumDogrula(b), [b]);
  const indir = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([metin], { type: 'application/json' }));
    a.download = `${b.id}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const kopyala = () => { navigator.clipboard.writeText(metin).then(() => setMesaj('JSON panoya kopyalandı.'), () => setMesaj('Pano izni yok; metni alttaki kutudan kopyala.')); };
  const iceAl = (m: string) => {
    try { degis(bolumOku(m)); setSecim(null); setIceMetin(''); setMesaj('Bölüm içe aktarıldı.'); } catch (e) { setMesaj(`İçe aktarma hatası: ${(e as Error).message}`); }
  };
  const dosyaAc = (f: File | undefined) => { if (f) void f.text().then(iceAl); };

  const cozumKaydet = (kayit: [number, number][]) => {
    const cozum = girdiBetik(kayit);
    const r = oynat({ ...b, cozum }, cozum);
    degis({ ...b, cozum });
    setOyna(false);
    setMesaj(r.bitti && !r.d.olum ? `Çözüm kaydedildi (${cozum.length} adım, ${kayit.length} kare) ve betikle doğrulandı.` : 'Çözüm kaydedildi ama betikle oynanınca bitmedi — bölümü yeniden dene.');
  };
  const cozumDene = () => {
    if (!b.cozum) return;
    const r = oynat(b, b.cozum);
    setMesaj(r.bitti && !r.d.olum ? 'Kayıtlı çözüm bölümü bitiriyor.' : `Kayıtlı çözüm bitmiyor${r.d.olum ? ` (${r.d.olum.kim}: ${r.d.olum.neden})` : ''}.`);
  };

  if (oyna) return <AtesSuDuzenleOyna bolum={b} kapat={() => setOyna(false)} kaydet={cozumKaydet} />;

  const g = b.harita[0].length, y = b.harita.length;
  return (
    <div className="asdz">
      <header className="asdz-ust">
        <b>Ateş ve Su · bölüm düzenleyici</b>
        <select aria-label="Bölüm aç" value="" onChange={(e) => { const v = e.target.value; if (!v) return; if (v === '+') { degis(bosBolum()); setSecim(null); return; } bolumYukle(v).then((x) => { if (x) { degis(structuredClone(x)); setSecim(null); } }, () => setMesaj('Bölüm yüklenemedi.')); }}>
          <option value="">Bölüm aç…</option>
          <option value="+">+ Yeni boş bölüm</option>
          {ANA_IDLER.map((id) => <option key={id} value={id}>{bolumBilgi(id)?.ad} ({id})</option>)}
        </select>
        <button type="button" onClick={geriAl} disabled={!gecmis.current.length}>Geri al</button>
        <button type="button" onClick={yinele} disabled={!ileri.current.length}>Yinele</button>
        <button type="button" className="is-ana" onClick={() => setOyna(true)} disabled={sorunlar.some((s) => s.includes('tam bir tane'))}>▶ Oyna</button>
        {mesaj && <span className="asdz-mesaj" role="status">{mesaj}</span>}
      </header>

      <div className="asdz-govde">
        <aside className="asdz-araclar" aria-label="Araçlar">
          <h3>Seç / taşı</h3>
          <button type="button" aria-pressed={arac.tur === 'sec'} onClick={() => setArac({ tur: 'sec' })}>Seç (sürükle: taşı, Del: sil)</button>
          <h3>Kare boya <small>(sağ tık: sil)</small></h3>
          <div className="asdz-harfler">
            {HARFLER.map((h) => (
              <button type="button" key={h.c} title={h.ad} aria-label={h.ad} aria-pressed={arac.tur === 'boya' && arac.c === h.c} onClick={() => setArac({ tur: 'boya', c: h.c })}>
                <code>{h.c === ' ' ? '␣' : h.c}</code> {h.ad}
              </button>
            ))}
          </div>
          <h3>Nesne yerleştir</h3>
          <label>Hedef <input value={hedef} onChange={(e) => setHedef(e.target.value)} size={6} /></label>
          {KATMANLAR.map((k) => (
            <button type="button" key={k.anahtar} aria-pressed={arac.tur === 'nesne' && arac.anahtar === k.anahtar} onClick={() => setArac({ tur: 'nesne', anahtar: k.anahtar })}>
              {k.ad}{k.alan ? ' ▭' : ''} <small>({nesneler(b, k.anahtar).length})</small>
            </button>
          ))}
        </aside>

        <main className="asdz-orta">
          <canvas ref={tuval} className="asdz-tuval" onPointerDown={bas} onPointerMove={kay} onPointerUp={birak} onPointerCancel={birak}
            onPointerLeave={() => { imlec.current = null; ciz(); }} onContextMenu={(e) => e.preventDefault()} />
          {sorunlar.length > 0 && <ul className="asdz-sorun">{sorunlar.map((s) => <li key={s}>{s}</li>)}</ul>}
          <p className="asdz-not">Kor: WASD + E (atış) · Damla: oklar + Enter. ▭ işaretli nesneler sürükleyerek çizilir. Taslak tarayıcıda kendiliğinden saklanır.</p>
        </main>

        <aside className="asdz-panel">
          <h3>Bölüm</h3>
          <label>Kimlik <input value={b.id} onChange={(e) => alanYaz('id', e.target.value.trim())} /></label>
          <label>Ad <input value={b.ad} onChange={(e) => alanYaz('ad', e.target.value)} /></label>
          <label>İpucu <textarea rows={2} value={b.ipucu} onChange={(e) => alanYaz('ipucu', e.target.value)} /></label>
          <label>Tema
            <select value={b.tema ?? ''} onChange={(e) => alanYaz('tema', e.target.value)}>
              <option value="">(sıraya göre)</option><option value="orman">orman</option><option value="kuru">kuru</option><option value="magara">mağara</option>
            </select>
          </label>
          <label>Ayrı düşme (sn) <input type="number" min={0} value={b.ayri?.sure ?? ''} onChange={(e) => alanYaz('ayri', e.target.value ? { sure: Number(e.target.value) } : '')} /></label>
          <div className="asdz-boyut">
            <label>En <input type="number" value={g} onChange={(e) => degis(boyutla(b, Number(e.target.value), y))} /></label>
            <label>Boy <input type="number" value={y} onChange={(e) => degis(boyutla(b, g, Number(e.target.value)))} /></label>
          </div>

          <h3>Seçili nesne</h3>
          {secim && secili ? (
            <>
              <p className="asdz-not">{katmanBul(secim.anahtar)?.ad} #{secim.i + 1}{secim.anahtar === 'canavarlar' ? ` · kimlikler: ${Object.keys(CANAVARLAR).join(', ')}` : ''}</p>
              <textarea className="asdz-kod" rows={7} value={nesneMetin} onChange={(e) => setNesneMetin(e.target.value)} aria-label="Seçili nesnenin JSON'u" />
              <div className="asdz-sira">
                <button type="button" onClick={nesneUygula}>Uygula</button>
                <button type="button" onClick={() => { degis(nesneSil(b, secim)); setSecim(null); }}>Sil</button>
              </div>
            </>
          ) : <p className="asdz-not">Yok. "Seç" aracıyla bir nesneye tıkla.</p>}

          <h3>Çözüm</h3>
          <p className="asdz-not">{b.cozum ? `${b.cozum.length} adımlık kayıtlı çözüm var.` : 'Kayıtlı çözüm yok: "Oyna"da bölümü bitirip kaydet.'}</p>
          {b.cozum && <div className="asdz-sira"><button type="button" onClick={cozumDene}>Çözümü doğrula</button><button type="button" onClick={() => alanYaz('cozum', '')}>Çözümü sil</button></div>}

          <h3>JSON (v2)</h3>
          <div className="asdz-sira">
            <button type="button" onClick={indir}>İndir</button>
            <button type="button" onClick={kopyala}>Panoya kopyala</button>
            <label className="asdz-dosya">Dosyadan… <input type="file" accept=".json,application/json" onChange={(e) => { dosyaAc(e.target.files?.[0]); e.target.value = ''; }} /></label>
          </div>
          <textarea className="asdz-kod" rows={5} placeholder="İçe aktarmak için JSON yapıştır" value={iceMetin} onChange={(e) => setIceMetin(e.target.value)} aria-label="İçe aktarılacak JSON" />
          <button type="button" onClick={() => iceAl(iceMetin)} disabled={!iceMetin.trim()}>İçe aktar</button>
          <details><summary>Çıktı</summary><pre className="asdz-kod">{metin}</pre></details>
        </aside>
      </div>
    </div>
  );
}

/** Nesneyi (dx, dy) kare kaydırır: x/y, iki uç (a/b), boru alanı ve böcek sınırları birlikte */
function kaydir(n: Record<string, unknown>, dx: number, dy: number): Record<string, unknown> {
  const o = structuredClone(n) as Record<string, unknown>;
  const it = (p: unknown) => { const q = p as { x?: number; y?: number }; if (q && typeof q.x === 'number') q.x += dx; if (q && typeof q.y === 'number') q.y += dy; };
  if (typeof o.x === 'number') o.x += dx;
  if (typeof o.y === 'number') o.y += dy;
  if (o.a && o.b && typeof o.a === 'object') { it(o.a); it(o.b); }
  if (o.alan && typeof o.alan === 'object') it(o.alan);
  if (typeof o.min === 'number') o.min += dx;
  if (typeof o.max === 'number') o.max += dx;
  return nesneAlan(o) ? o : n;
}
