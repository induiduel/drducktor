import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Dices, Flag, Lightbulb } from 'lucide-react';
import type { OdaGorunum, Olay } from '../../../services/masa/tipler';
import { masa, useMasa } from '../../../services/masa/istemci';
import { haneNo, tavlaOneri, type TavlaAdim, type TavlaGorunum, type TavlaRenk } from '../../../services/masa/motor/tavla';
import { oyuncuAdi, sesCal, titret } from '../ortak';
import { Onay } from '../kabukOrtak';
import '../../../styles/masa/tavla.css';

/* Tahta ölçüleri (SVG birimi). Alt sıra: benim 1–12 numaralı hanelerim (sağdan sola), üst sıra: 13–24 (soldan sağa). */
const W = 34, PAY = 12, BAR = 36, UST = 12, ALT = 388, BOY = 160, R = 15.5;
const SAG = PAY + 6 * W + BAR;
const TOPLA_X = SAG + 6 * W + 8;
const GEN = TOPLA_X + 48;
/** Görüntü konumu (0–23: benim hane numaram − 1) → sütun x'i ve sıra */
function yer(p: number): { x: number; alt: boolean } {
  if (p < 6) return { x: SAG + (5 - p) * W, alt: true };
  if (p < 12) return { x: PAY + (11 - p) * W, alt: true };
  if (p < 18) return { x: PAY + (p - 12) * W, alt: false };
  return { x: SAG + (p - 18) * W, alt: false };
}
const ZAR_NOKTA: Record<number, [number, number][]> = {
  1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

export default function TavlaMasa({ oda }: { oda: OdaGorunum }) {
  const oyun = (oda.oyun as unknown as TavlaGorunum | undefined)?.tur === 'tavla' ? (oda.oyun as unknown as TavlaGorunum) : null;
  return <div className="tv-kok">{oyun && <Masa oda={oda} oyun={oyun} />}</div>;
}

function Masa({ oda, oyun }: { oda: OdaGorunum; oyun: TavlaGorunum }) {
  const { hata } = useMasa();
  const ben = oda.ben;
  const benO = oyun.oyuncular.find((p) => p.id === ben);
  const rakip = oyun.oyuncular.find((p) => p.id !== ben) ?? oyun.oyuncular[1];
  const bak: TavlaRenk = benO?.renk ?? 'A';
  const etkin = oda.asama === 'oyun' && !oda.durdu && !oyun.bitti && !!benO;
  const siraBende = etkin && oyun.sira === ben;
  const asistan = oda.ayar.asistan !== false;
  const [secili, setSecili] = useState<number | null>(null); // kaynak hane dizini (−1 bar)
  const [bekle, setBekle] = useState(false);
  const [oneri, setOneri] = useState<{ k: number; h: number; metin: string } | null>(null);
  const [duyuru, setDuyuru] = useState<{ metin: string; n: number } | null>(null);
  const no = useRef(1);
  const [teslim, setTeslim] = useState(false);
  const [uyari, setUyari] = useState('');

  const p = (i: number) => haneNo(i, bak) - 1; // dizin → görüntü konumu
  const benim = (v: number, r: TavlaRenk) => (r === 'A' ? v > 0 : v < 0);

  useEffect(() => masa.olayDinle((olaylar: Olay[], o: OdaGorunum) => {
    if (o.kod !== oda.kod) return;
    for (const ol of olaylar) {
      const kim = typeof ol.o === 'string' ? ol.o : '';
      if (ol.t === 'zar') sesCal('dagit');
      else if (ol.t === 'oynadi') sesCal(ol.kirdi ? 'ac' : 'tas');
      else if (ol.t === 'kirdi' && kim !== ben) { titret([30, 30]); setDuyuru({ metin: 'Pulun kırıldı!', n: no.current++ }); }
      else if (ol.t === 'oynayamadi') setDuyuru({ metin: `${kim === ben ? 'Oynayacak hamlen yok' : oyuncuAdi(o, kim) + ' oynayamadı'}: sıra geçti`, n: no.current++ });
      else if (ol.t === 'mars') { sesCal('kazan'); setDuyuru({ metin: `${kim === ben ? 'Mars yaptın' : 'Mars oldun'}!`, n: no.current++ }); }
      else if (ol.t === 'sira' && kim === ben) sesCal('sira');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [oda.kod, ben]);
  useEffect(() => { if (!duyuru) return; const t = setTimeout(() => setDuyuru((d) => (d?.n === duyuru.n ? null : d)), 2400); return () => clearTimeout(t); }, [duyuru]);
  const sonHata = useRef(hata?.at ?? 0);
  useEffect(() => { if (hata && hata.at !== sonHata.current) { sonHata.current = hata.at; setBekle(false); titret(30); } }, [hata]);
  const imza = `${oyun.sira}|${oyun.zar?.join('')}|${oyun.n.join(',')}`;
  useEffect(() => { setBekle(false); setOneri(null); setSecili(null); setUyari(''); }, [imza]);

  const yasal = oyun.yasal;
  const kaynaklar = useMemo(() => new Set(yasal.map((a) => a.k)), [yasal]);
  // Kırık pul varsa tek kaynak bar: kendiliğinden seç
  const aktifKaynak = secili ?? (kaynaklar.size === 1 && kaynaklar.has(-1) ? -1 : null);
  const hedefler: TavlaAdim[] = aktifKaynak === null ? [] : yasal.filter((a) => a.k === aktifKaynak);

  const oyna = (a: TavlaAdim) => { if (!siraBende || bekle) return; masa.hamle({ t: 'oyna', k: a.k, z: a.z } as never); setBekle(true); setSecili(null); titret(10); };
  const zarAt = () => { if (!siraBende || bekle || oyun.zar) return; masa.hamle({ t: 'zar' } as never); setBekle(true); };
  const kaynakSec = (k: number) => {
    if (!siraBende || !oyun.zar) return;
    if (!kaynaklar.has(k)) { setSecili(null); return; }
    const adimlar = yasal.filter((a) => a.k === k);
    const hedefSay = new Set(adimlar.map((a) => a.h)).size;
    // Tek hedef varsa ikinci dokunuşa gerek yok. Seçiliye yeniden dokunmak yalnız tek hedef varken oynar;
    // iki zar farklı yerlere götürüyorsa oyuncu hedefi kendisi seçer (en büyük zar kendiliğinden oynanmaz).
    if (secili === k) {
      if (hedefSay === 1) { oyna(adimlar.sort((x, y) => x.z - y.z)[0]); return; }
      setUyari('Bu pul birden çok haneye gidebilir: gideceği haneye dokun.'); sesCal('hata'); return;
    }
    if (adimlar.length === 1 && new Set(yasal.map((a) => a.k)).size === 1) { oyna(adimlar[0]); return; }
    setSecili(k); setUyari(''); sesCal('tas');
  };
  const hedefSec = (h: number) => { const a = hedefler.filter((x) => x.h === h).sort((x, y) => x.z - y.z)[0]; if (a) oyna(a); };
  const ipucu = () => {
    if (!oyun.zar) return;
    const k = { n: oyun.n, bar: { A: 0, B: 0 }, cik: { A: 0, B: 0 } };
    for (const o of oyun.oyuncular) { k.bar[o.renk] = o.bar; k.cik[o.renk] = o.cik; }
    const o = tavlaOneri(k, bak, oyun.zar, 'zor');
    if (!o) return;
    const ilk = o.adimlar[0];
    setOneri({ k: ilk.k, h: ilk.h, metin: `${o.adimlar.map((a) => `${a.k === -1 ? 'Bar' : haneNo(a.k, bak)} → ${a.h === -2 ? 'topla' : haneNo(a.h, bak)}`).join(', ')}. ${o.neden}` });
    setSecili(ilk.k);
  };

  // Pulların çizimi
  const pullar: React.ReactNode[] = [];
  const pulCiz = (anahtar: string, x: number, y: number, r: TavlaRenk, vurgu?: string, yazi?: string, tik?: () => void) => {
    pullar.push(
      <g key={anahtar} className={`tv-pul tv-pul-${r}${vurgu ? ` ${vurgu}` : ''}`} transform={`translate(${x} ${y})`} onClick={tik}>
        <circle r={R} /><circle r={R * 0.62} className="tv-pul-ic" />
        {yazi && <text y="5" textAnchor="middle">{yazi}</text>}
      </g>,
    );
  };
  for (let i = 0; i < 24; i++) {
    const v = oyun.n[i];
    if (!v) continue;
    const r: TavlaRenk = v > 0 ? 'A' : 'B';
    const n = Math.abs(v);
    const { x, alt } = yer(p(i));
    const adim = Math.min(R * 2, (BOY - R * 2) / Math.max(1, n - 1));
    const kaynak = benim(v, bak) && kaynaklar.has(i);
    for (let j = 0; j < Math.min(n, 6); j++) {
      const y = alt ? ALT - R - j * adim : UST + R + j * adim;
      const ust = j === Math.min(n, 6) - 1;
      pulCiz(`${i}-${j}`, x + W / 2, y, r,
        ust && kaynak ? (aktifKaynak === i ? 'is-secili' : 'is-oynar') : ust && oneri?.k === i ? 'is-oneri' : '',
        ust && n > 6 ? String(n) : undefined, undefined);
    }
  }
  // Bar: benim kırıklarım alt yarıda, rakibinkiler üstte
  const barX = PAY + 6 * W + BAR / 2;
  for (const o of oyun.oyuncular) {
    for (let j = 0; j < Math.min(o.bar, 4); j++) {
      const benimki = o.renk === bak;
      const y = benimki ? 250 + j * (R * 1.6) : 150 - j * (R * 1.6);
      const son = j === Math.min(o.bar, 4) - 1;
      const kaynak = benimki && son && kaynaklar.has(-1);
      pulCiz(`bar-${o.renk}-${j}`, barX, y, o.renk, kaynak ? (aktifKaynak === -1 ? 'is-secili' : 'is-oynar') : '', son && o.bar > 4 ? String(o.bar) : undefined, kaynak ? () => kaynakSec(-1) : undefined);
    }
  }
  // Toplanan pullar (kenar)
  const toplananCiz = (r: TavlaRenk, adet: number, alt: boolean) => Array.from({ length: adet }, (_, j) => (
    <rect key={`${r}${j}`} className={`tv-toplanan tv-pul-${r}`} x={TOPLA_X + 4} width="32" height="8" rx="2" y={alt ? ALT - 10 - j * 10 : UST + 2 + j * 10} />
  ));

  const sonIz = new Set(oyun.iz.flatMap(([k, h]) => [k, h]).filter((x) => x >= 0));
  const zarlar = oyun.atilan ? (oyun.atilan[0] === oyun.atilan[1] ? [oyun.atilan[0], oyun.atilan[0], oyun.atilan[0], oyun.atilan[0]] : [...oyun.atilan]) : [];
  const kalan = [...(oyun.zar ?? [])];
  const zarDurum = zarlar.map((z) => { const i = kalan.indexOf(z); if (i >= 0) { kalan.splice(i, 1); return true; } return false; });

  return (
    <div className="tv-masa">
      <Oyuncu ad={rakip ? oyuncuAdi(oda, rakip.id) : '—'} r={rakip?.renk ?? 'B'} pip={rakip?.pip ?? 0} cik={rakip?.cik ?? 0} sira={!!rakip && oyun.sira === rakip.id && !oyun.bitti} />
      <div className="tv-tahta-kap">
        <svg className="tv-tahta" viewBox={`0 0 ${GEN} 400`} role="group" aria-label="Tavla tahtası">
          <rect x="0" y="0" width={GEN} height="400" rx="14" className="tv-cerceve" />
          <rect x={PAY} y={UST} width={6 * W} height={ALT - UST} className="tv-zemin" />
          <rect x={SAG} y={UST} width={6 * W} height={ALT - UST} className="tv-zemin" />
          <rect x={TOPLA_X} y={UST} width="40" height={ALT - UST} rx="4" className={`tv-topla${hedefler.some((a) => a.h === -2) ? ' is-hedef' : ''}`} onClick={() => hedefSec(-2)}
            {...(hedefler.some((a) => a.h === -2) ? { role: 'button', tabIndex: 0, 'aria-label': 'Pulu topla', onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hedefSec(-2); } } } : {})} />
          {Array.from({ length: 24 }, (_, q) => {
            const { x, alt } = yer(q);
            const i = bak === 'A' ? q : 23 - q; // görüntü → dizin
            const uc = alt ? ALT - BOY : UST + BOY;
            const taban = alt ? ALT : UST;
            const hedef = hedefler.some((a) => a.h === i);
            return (
              <g key={q} className={`tv-hane${hedef ? ' is-hedef' : ''}${oneri?.h === i ? ' is-oneri' : ''}${sonIz.has(i) ? ' is-iz' : ''}`}>
                <path d={`M${x} ${taban} L${x + W} ${taban} L${x + W / 2} ${uc} Z`} className={q % 2 ? 'tv-ucgen tv-u1' : 'tv-ucgen tv-u2'} />
                <text x={x + W / 2} y={alt ? 398 : 9} textAnchor="middle" className="tv-no">{q + 1}</text>
                {hedef && <circle cx={x + W / 2} cy={alt ? ALT - 8 : UST + 8} r="6" className="tv-hedef-nokta" />}
              </g>
            );
          })}
          <rect x={PAY + 6 * W} y="0" width={BAR} height="400" className="tv-bar" />
          {pullar}
          {/* Hanenin bütün sütunu dokunma alanı: pul seçme (kaynak) ya da gitme (hedef); klavye ile de oynanır */}
          {Array.from({ length: 24 }, (_, q) => {
            const { x, alt } = yer(q);
            const i = bak === 'A' ? q : 23 - q;
            const v = oyun.n[i], adet = Math.abs(v);
            const hedef = hedefler.some((a) => a.h === i);
            const kaynak = !!v && benim(v, bak) && kaynaklar.has(i) && siraBende && !!oyun.zar;
            const eylem = hedef ? () => hedefSec(i) : kaynak ? () => kaynakSec(i) : undefined;
            const sahip = !v ? '' : benim(v, bak) ? ', senin' : ', rakibin';
            const durum = hedef ? ', buraya gidebilir' : kaynak ? (aktifKaynak === i ? ', seçili' : ', oynatılabilir') : '';
            return (
              <rect key={`a${q}`} x={x} y={alt ? 200 : UST} width={W} height={alt ? ALT - 200 : 200 - UST} fill="transparent"
                className={`tv-alan${eylem ? ' is-etkin' : ''}`} onClick={eylem}
                role="button" aria-disabled={!eylem} tabIndex={eylem ? 0 : -1}
                aria-label={`Hane ${q + 1}, ${adet ? `${adet} pul${sahip}` : 'boş'}${durum}`}
                onKeyDown={(e) => { if (eylem && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); eylem(); } }} />
            );
          })}
          {oyun.oyuncular.map((o) => toplananCiz(o.renk, o.cik, o.renk === bak))}
          {zarlar.length > 0 && (
            <g transform={`translate(${SAG + 3 * W} 200)`}>
              {zarlar.map((z, j) => (
                <g key={j} transform={`translate(${(j - (zarlar.length - 1) / 2) * 40} 0)`} className={`tv-zar${zarDurum[j] ? '' : ' is-kullanildi'}`}>
                  <rect x="-15" y="-15" width="30" height="30" rx="6" />
                  {ZAR_NOKTA[z].map(([a, b], k) => <circle key={k} cx={a * 8} cy={b * 8} r="3.2" />)}
                </g>
              ))}
            </g>
          )}
        </svg>
      </div>
      <div className={`tv-alt${siraBende ? ' is-sira' : ''}`}>
        {benO ? <Oyuncu ad="Sen" r={benO.renk} pip={benO.pip} cik={benO.cik} sira={siraBende} /> : <span />}
        <div className="tv-dugmeler">
          {siraBende && !oyun.zar && <button type="button" className="tv-dugme tv-zar-at" onClick={zarAt} disabled={bekle}><Dices size={18} aria-hidden="true" /> Zar at</button>}
          {siraBende && oyun.zar && <span className="tv-ipucu-yazi" aria-live="polite">{uyari || (aktifKaynak === null ? 'Oynatacağın pula dokun' : 'Gideceği haneye dokun (yeşil)')}</span>}
          {asistan && siraBende && oyun.zar && <button type="button" className="tv-dugme" onClick={ipucu}><Lightbulb size={16} aria-hidden="true" /> İpucu</button>}
          {!siraBende && !oyun.bitti && <span className="tv-ipucu-yazi">{oyuncuAdi(oda, oyun.sira)} oynuyor…</span>}
          {benO && <button type="button" className="tv-dugme is-ikon" onClick={() => setTeslim(true)} disabled={!etkin} aria-label="Teslim ol" title="Teslim ol"><Flag size={18} aria-hidden="true" /></button>}
        </div>
      </div>
      {oneri && <div className="tv-balon" role="status">{oneri.metin}</div>}
      {duyuru && <div key={duyuru.n} className="tv-duyuru" role="status">{duyuru.metin}</div>}
      <Onay ac={teslim} kapat={() => setTeslim(false)} baslik="Teslim ol" onayAd="Teslim ol" tehlike onay={() => masa.hamle({ t: 'teslim' } as never)}
        metin={benO && benO.cik === 0 ? 'Bu eli rakibe bırakırsın. Hiç pul toplamadığın için mars sayılır (2 puan).' : 'Bu eli rakibe bırakırsın (1 puan).'} />
    </div>
  );
}

function Oyuncu({ ad, r, pip, cik, sira }: { ad: string; r: TavlaRenk; pip: number; cik: number; sira: boolean }) {
  return (
    <div className={`tv-oyuncu${sira ? ' is-sira' : ''}`}>
      <span className={`tv-renk tv-pul-${r}`} aria-hidden="true" />
      <b>{ad.replace(/\s*\(bot\)$/i, '')}</b>
      <span>Pip {pip}</span>
      <span>{cik}/15 topladı</span>
    </div>
  );
}
