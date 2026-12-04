/**
 * Çiz Bil masası. Çizer: tuvale parmak/fare/kalemle çizer; çizgiler ~80 ms'lik parçalarla akış kanalından gider
 * (masa.akis). Diğerleri: tuvali canlı izler, tahmin yazar. Tuval 1000×750 mantıksal birim; her ekranda orantılı.
 * Kurallar motor/cizbil.ts. Erişilebilirlik: tahmin kutusu, araçlar ve kelime seçimi klavyeyle; süre/bilenler aria-live.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eraser, Paintbrush, Send, Trash2, Undo2 } from 'lucide-react';
import type { CizbilGorunum, CizCizgi, OdaGorunum } from '../../../services/masa/tipler';
import { masa } from '../../../services/masa/istemci';
import { CIZ_KALINLIK, CIZ_RENKLER } from '../../../services/masa/motor/cizbil';
import { sesCal, titret } from '../ortak';
import { sadeAd } from '../kabukOrtak';
import { useOyunAyar } from '../../../oyunlar/ayarlar';
import { anlat } from '../../../ses/anlatici';
import '../../../styles/masa/cizbil.css';

const G = 1000, Y = 750; // mantıksal tuval
const RENK_AD = ['Siyah', 'Kırmızı', 'Turuncu', 'Sarı', 'Yeşil', 'Mavi', 'Mor', 'Kahverengi', 'Silgi'];

export default function CizbilMasa({ oda }: { oda: OdaGorunum }) {
  const g = oda.oyun?.tur === 'cizbil' ? (oda.oyun as CizbilGorunum) : null;
  if (!g) return null;
  return <Masa oda={oda} g={g} />;
}

function useKalan(bitis: number) {
  const [simdi, setSimdi] = useState(() => masa.sunucuSaat());
  useEffect(() => { const t = setInterval(() => setSimdi(masa.sunucuSaat()), 250); return () => clearInterval(t); }, [bitis]);
  return Math.max(0, Math.ceil((bitis - simdi) / 1000));
}

function Masa({ oda, g }: { oda: OdaGorunum; g: CizbilGorunum }) {
  const ad = useMemo(() => Object.fromEntries(oda.oyuncular.map((o) => [o.id, sadeAd(o.ad)])), [oda.oyuncular]);
  const ayar = useOyunAyar('cizbil');
  const kalan = useKalan(g.bitis);
  const [yakin, setYakin] = useState(false);
  const [duyuru, setDuyuru] = useState('');
  const yakinZaman = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (yakinZaman.current) clearTimeout(yakinZaman.current); }, []);

  useEffect(() => masa.olayDinle((olaylar) => {
    for (const o of olaylar) {
      if (o.t === 'bildi') { void anlat(o.o === oda.ben ? 'cizbil.bildin' : 'cizbil.biri_bildi', 1500); sesCal(o.o === oda.ben ? 'kazan' : 'isle'); if (o.o === oda.ben) titret(20); setDuyuru(`${ad[o.o as string] || 'Biri'} bildi!`); }
      else if (o.t === 'yakin') { void anlat('cizbil.cok_yakin'); setYakin(true); if (yakinZaman.current) clearTimeout(yakinZaman.current); yakinZaman.current = setTimeout(() => setYakin(false), 1800); }
      else if (o.t === 'turBitti') setDuyuru(`Kelime: ${String(o.kelime)}`);
      else if (o.t === 'cizimBasladi') { sesCal('dagit'); if (o.o === oda.ben) void anlat('cizbil.ciz'); }
      else if (o.t === 'harfAcildi') sesCal('tas');
      else if (o.t === 'tahmin' && ayar.tahminSesi && o.o !== oda.ben) sesCal('tas');
    }
  }), [oda.ben, ad, ayar.tahminSesi]);
  useEffect(() => { if (kalan > 0 && kalan <= 5 && g.asama === 'ciz') sesCal('tas'); }, [kalan, g.asama]);

  const siraliOyuncu = [...g.oyuncular].sort((a, b) => (g.puan[b] || 0) - (g.puan[a] || 0));
  const cizer = g.rol === 'cizer';

  return (
    <div className={`cb${ayar.solak ? ' is-solak' : ''}`}>
      <header className="cb-ust">
        <div className="cb-kelime" aria-live="polite">
          {g.asama === 'sec' ? <span className="cb-bilgi">{cizer ? 'Bir kelime seç' : `${ad[g.cizer]} kelime seçiyor…`}</span>
            : g.kelime ? <b className="cb-acik">{g.kelime}</b>
            : g.maske ? <b className="cb-maske" aria-label={`${g.maske.replace(/ /g, '').length} harf`}>{g.maske.split('').map((c, i) => <i key={i} className={c === ' ' ? 'is-bosluk' : ''}>{c === ' ' ? '' : '_'}</i>)}</b> : null}
          <small>{g.cizimNo}/{g.cizimToplam}. çizim</small>
        </div>
        <div className={`cb-sure${kalan <= 10 ? ' is-az' : ''}`} role="timer" aria-label={`${kalan} saniye`}>{kalan}</div>
      </header>

      <ol className="cb-oyuncular" aria-label="Puan durumu">
        {siraliOyuncu.map((o) => (
          <li key={o} className={`${o === g.cizer ? 'is-cizer' : ''}${g.bilenler.includes(o) ? ' is-bildi' : ''}${o === oda.ben ? ' is-ben' : ''}`}>
            {o === g.cizer && <Paintbrush size={12} aria-label="çiziyor" />}<span>{ad[o]}</span><b>{g.puan[o] || 0}</b>
          </li>
        ))}
      </ol>

      <div className="cb-govde">
        <Tuval g={g} cizer={cizer && g.asama === 'ciz'} />
        {g.asama === 'sec' && cizer && (
          <div className="cb-sec" role="dialog" aria-label="Kelime seç">
            <b>Ne çizeceksin?</b>
            <div>{g.secenekler.map((k, i) => <button key={k} type="button" className="mk-dugme is-ana" onClick={() => masa.hamle({ t: 'sec', i })}>{k}{g.secenekler.length === 3 && <small>{['kolay', 'orta', 'zor · ×1,5'][i]}</small>}</button>)}</div>
          </div>
        )}
        {duyuru && <Duyuru metin={duyuru} bitti={() => setDuyuru('')} />}
      </div>

      {g.asama === 'ciz' && !cizer && g.rol !== 'izleyici' && <TahminKutusu g={g} yakin={yakin} />}
      <Akis g={g} ad={ad} ben={oda.ben} />
    </div>
  );
}

function Duyuru({ metin, bitti }: { metin: string; bitti: () => void }) {
  // Yalnız metin değişince yeniden say (üst bileşen saniyede birkaç kez çizilir; bitti her seferinde yeni işlev)
  const son = useRef(bitti); son.current = bitti;
  useEffect(() => { const t = setTimeout(() => son.current(), 2200); return () => clearTimeout(t); }, [metin]);
  return <div className="cb-duyuru" role="status">{metin}</div>;
}

/* ------------------------------------------------------------------ tuval ------------------------------------------------------------------ */

function Tuval({ g, cizer }: { g: CizbilGorunum; cizer: boolean }) {
  const tuval = useRef<HTMLCanvasElement>(null);
  const cizgiler = useRef<CizCizgi[]>([]);
  const turId = useRef(-1);
  const [renk, setRenk] = useState(0);
  const [kalin, setKalin] = useState(1);
  const yerel = useRef<{ n: number; bekleyen: number[] } | null>(null);

  const ciz = useCallback(() => {
    const c = tuval.current; if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    const s = c.width / G;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const l of cizgiler.current) {
      ctx.strokeStyle = CIZ_RENKLER[l.r] || '#000'; ctx.lineWidth = l.k * s;
      ctx.beginPath();
      ctx.moveTo(l.p[0] * s, l.p[1] * s);
      if (l.p.length === 2) ctx.lineTo(l.p[0] * s + 0.01, l.p[1] * s);
      for (let i = 2; i < l.p.length; i += 2) ctx.lineTo(l.p[i] * s, l.p[i + 1] * s);
      ctx.stroke();
    }
  }, []);

  // Boyut: kabın genişliğine göre, cihaz piksel oranıyla keskin
  useEffect(() => {
    const c = tuval.current; if (!c) return;
    const boyutla = () => {
      const w = c.clientWidth, dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.round(w * dpr); c.height = Math.round(w * dpr * (Y / G));
      ciz();
    };
    const ro = new ResizeObserver(boyutla); ro.observe(c); boyutla();
    return () => ro.disconnect();
  }, [ciz]);

  // Yeni tur: tuval sıfırlanır; sunucu çizgi sayısı yerelden farklıysa tamamı istenir
  useEffect(() => {
    if (g.turId !== turId.current) {
      turId.current = g.turId; cizgiler.current = []; yerel.current = null;
      const son = masa.sonAkisTam as { id?: number; cizimler?: CizCizgi[] } | null;
      if (son?.id === g.turId && son.cizimler) cizgiler.current = son.cizimler.map((x) => ({ ...x, p: [...x.p] }));
      ciz();
    }
    if (!cizer && g.cizimSayisi !== cizgiler.current.length) masa.akisIste();
    if (cizer && g.cizimSayisi < cizgiler.current.length && !yerel.current) { cizgiler.current.length = g.cizimSayisi; ciz(); } // geri al / temizle
  }, [g.turId, g.cizimSayisi, cizer, ciz]);

  useEffect(() => masa.akisDinle((m) => {
    if (m.t === 'akisTam') {
      const v = m.v as { id: number; cizimler: CizCizgi[] };
      if (v.id !== turId.current || yerel.current) return; // çizer de alır (kopup döndüyse), yalnız çizgi ortasında değil
      cizgiler.current = v.cizimler.map((x) => ({ ...x, p: [...x.p] })); ciz(); return;
    }
    const v = m.v as { id: number; n: number; r: number; k: number; p: number[] };
    if (v.id !== turId.current || cizer) return;
    const l = cizgiler.current;
    if (v.n === l.length) l.push({ r: v.r, k: v.k, p: [...v.p] });
    else if (v.n === l.length - 1) l[v.n].p.push(...v.p);
    else { masa.akisIste(); return; }
    ciz();
  }), [cizer, ciz]);

  // Çizer: işaretçi olayları → yerel çizim + 80 ms'de bir parça gönderimi
  useEffect(() => {
    const c = tuval.current; if (!c || !cizer) return;
    let gonderZaman: ReturnType<typeof setInterval> | null = null;
    const nokta = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      return [Math.round(((e.clientX - r.left) / r.width) * G), Math.round(((e.clientY - r.top) / r.height) * Y)];
    };
    const gonder = () => {
      const y = yerel.current; if (!y || !y.bekleyen.length) return;
      while (y.bekleyen.length) {
        const p = y.bekleyen.splice(0, 240);
        const l = cizgiler.current[y.n];
        masa.akis({ id: turId.current, n: y.n, r: l.r, k: l.k, p });
      }
    };
    const bas = (e: PointerEvent) => {
      if (e.button > 0) return;
      e.preventDefault(); c.setPointerCapture(e.pointerId);
      const [x, y] = nokta(e);
      const n = cizgiler.current.length;
      cizgiler.current.push({ r: renk, k: CIZ_KALINLIK[kalin], p: [x, y] });
      yerel.current = { n, bekleyen: [x, y] };
      ciz(); gonder();
      gonderZaman = setInterval(gonder, 80);
    };
    const tasi = (e: PointerEvent) => {
      const y = yerel.current; if (!y) return;
      const l = cizgiler.current[y.n];
      const olaylar = (e as PointerEvent & { getCoalescedEvents?: () => PointerEvent[] }).getCoalescedEvents?.() || [e];
      for (const ev of olaylar) {
        const [px, py] = nokta(ev);
        const lx = l.p[l.p.length - 2], ly = l.p[l.p.length - 1];
        if (Math.abs(px - lx) + Math.abs(py - ly) < 4) continue; // sık noktaları sadeleştir (bant tasarrufu)
        l.p.push(px, py); y.bekleyen.push(px, py);
      }
      ciz();
    };
    const birak = () => {
      if (!yerel.current) return;
      gonder(); if (gonderZaman) clearInterval(gonderZaman); gonderZaman = null;
      yerel.current = null;
    };
    c.addEventListener('pointerdown', bas); c.addEventListener('pointermove', tasi);
    c.addEventListener('pointerup', birak); c.addEventListener('pointercancel', birak); c.addEventListener('lostpointercapture', birak);
    return () => {
      c.removeEventListener('pointerdown', bas); c.removeEventListener('pointermove', tasi);
      c.removeEventListener('pointerup', birak); c.removeEventListener('pointercancel', birak); c.removeEventListener('lostpointercapture', birak);
      if (gonderZaman) clearInterval(gonderZaman);
    };
  }, [cizer, renk, kalin, ciz]);

  return (
    <div className="cb-tuval-kap">
      <canvas ref={tuval} className={`cb-tuval${cizer ? ' is-cizer' : ''}`} role="img" aria-label={cizer ? 'Çizim tuvali: çizmek için sürükle' : 'Çizerin tuvali'} />
      {cizer && (
        <div className="cb-araclar" role="toolbar" aria-label="Çizim araçları">
          <div className="cb-renkler" role="radiogroup" aria-label="Renk">
            {CIZ_RENKLER.map((r, i) => (
              <button key={r} type="button" role="radio" aria-checked={renk === i} aria-label={RENK_AD[i]} title={RENK_AD[i]} className={`cb-renk${renk === i ? ' is-on' : ''}${i === CIZ_RENKLER.length - 1 ? ' is-silgi' : ''}`} style={{ background: r }} onClick={() => setRenk(i)}>
                {i === CIZ_RENKLER.length - 1 && <Eraser size={16} />}
              </button>
            ))}
          </div>
          <div className="cb-kalinlik" role="radiogroup" aria-label="Kalınlık">
            {CIZ_KALINLIK.map((k, i) => <button key={k} type="button" role="radio" aria-checked={kalin === i} aria-label={`${k} kalınlık`} className={kalin === i ? 'is-on' : ''} onClick={() => setKalin(i)}><i style={{ width: 4 + i * 5, height: 4 + i * 5 }} /></button>)}
          </div>
          <button type="button" className="cb-arac" aria-label="Son çizgiyi geri al" onClick={() => { cizgiler.current.pop(); ciz(); masa.hamle({ t: 'geri' }); }}><Undo2 size={18} /></button>
          <button type="button" className="cb-arac" aria-label="Tuvali temizle" onClick={() => { cizgiler.current = []; ciz(); masa.hamle({ t: 'temizle' }); }}><Trash2 size={18} /></button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ tahmin ------------------------------------------------------------------ */

function TahminKutusu({ g, yakin }: { g: CizbilGorunum; yakin: boolean }) {
  const [metin, setMetin] = useState('');
  const bildi = g.rol === 'bildi';
  const gonder = (e: React.FormEvent) => {
    e.preventDefault();
    const m = metin.trim(); if (!m) return;
    masa.hamle({ t: 'tahmin', metin: m }); setMetin('');
  };
  return (
    <form className="cb-tahmin" onSubmit={gonder}>
      <input className="mk-giris" value={metin} maxLength={40} disabled={bildi} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="send"
        placeholder={bildi ? 'Bildin! Diğerlerini bekle' : 'Tahminini yaz'} aria-label="Tahmin" onChange={(e) => setMetin(e.target.value)} />
      <button type="submit" className="mk-dugme is-ana" disabled={bildi || !metin.trim()} aria-label="Gönder"><Send size={18} /></button>
      {yakin && <span className="cb-yakin" role="status">Çok yakın!</span>}
    </form>
  );
}

function Akis({ g, ad, ben }: { g: CizbilGorunum; ad: Record<string, string>; ben: string }) {
  const kutu = useRef<HTMLDivElement>(null);
  useEffect(() => { kutu.current?.scrollTo({ top: kutu.current.scrollHeight }); }, [g.tahminler.length, g.bilenler.length]);
  return (
    <div className="cb-akis" ref={kutu} aria-live="polite">
      {g.gecmis.length > 0 && <p className="cb-onceki">Önceki: {g.gecmis.map((x) => `${x.kelime} (${x.bilen})`).join(' · ')}</p>}
      {g.tahminler.map((t, i) => <span key={i} className={t.o === ben ? 'is-ben' : ''}><b>{ad[t.o]}:</b> {t.metin}</span>)}
      {g.bilenler.map((o) => <span key={`b-${o}`} className="is-bildi">✓ <b>{ad[o]}</b> bildi</span>)}
    </div>
  );
}
