import React, { useEffect, useRef, useState } from 'react';
import { Lightbulb } from 'lucide-react';
import type { OdaGorunum, Olay } from '../../../services/masa/tipler';
import { masa, useMasa } from '../../../services/masa/istemci';
import { batakOneri, type BatakGorunum, type BatakOyuncuGorunum } from '../../../services/masa/motor/batak';
import { PISTI_RENK_AD, PISTI_RENK_SIMGE, PISTI_RENKLER, kartAd, type PistiKart, type PistiRenk } from '../../../services/masa/motor/pisti';
import { benOnde, oyuncuAdi, sesCal, titret } from '../ortak';
import { Kart, KartArka } from '../pisti/Kart';
import '../../../styles/masa/pisti.css';
import '../../../styles/masa/batak.css';

const KIRMIZI = new Set<PistiRenk>(['kupa', 'karo']);

/** Oynanamayan karta dokununca gösterilecek kısa gerekçe (kural motor/batak.ts yasalKartlar) */
function yasakNeden(k: PistiKart, g: BatakGorunum): string {
  if (!g.masa.length) return k.renk === g.koz && !g.kozAcildi ? 'Koz açılmadan kozla başlayamazsın.' : 'Bu kart şu an oynanamaz.';
  const ilk = g.masa[0].kart.renk;
  if (g.elim.some((x) => x.renk === ilk)) return k.renk === ilk ? 'Yerdekini geçen bir kart oynamalısın.' : 'Elindeki renkten oynamalısın.';
  if (g.koz && g.elim.some((x) => x.renk === g.koz)) return k.renk === g.koz ? 'Yerdeki kozu geçen bir koz oynamalısın.' : 'Rengin yok: koz atmalısın.';
  return 'Bu kart şu an oynanamaz.';
}

/** Batak masası: Pişti'nin çuha düzeni; ortada el (her kart oturanın yönünde), üstte ihale/koz bilgisi */
export default function BatakMasa({ oda }: { oda: OdaGorunum }) {
  const oyun = (oda.oyun as unknown as BatakGorunum | undefined)?.tur === 'batak' ? (oda.oyun as unknown as BatakGorunum) : null;
  return <div className="pm-kok bt-kok">{oyun && <Masa oda={oda} oyun={oyun} />}</div>;
}

function Masa({ oda, oyun }: { oda: OdaGorunum; oyun: BatakGorunum }) {
  const { hata } = useMasa();
  const ben = oda.ben;
  const benOyuncu = oyun.oyuncular.some((p) => p.id === ben);
  const etkin = oda.asama === 'oyun' && !oda.durdu && !oyun.bitti && benOyuncu;
  const siraBende = etkin && oyun.sira === ben;
  const asistan = oda.ayar.asistan !== false;
  const [bekle, setBekle] = useState(false);
  const [oneri, setOneri] = useState<{ kart?: number; ihale?: number; metin: string } | null>(null);
  const [uyari, setUyari] = useState<{ metin: string; n: number } | null>(null);
  const [duyuru, setDuyuru] = useState<{ metin: string; n: number } | null>(null);
  const no = useRef(1);

  const sira = benOnde(oyun.oyuncular, ben);
  const rakipler = benOyuncu ? sira.slice(1) : sira;
  const yerler = rakipler.length === 3 ? ['sol', 'ust', 'sag'] : rakipler.length === 2 ? ['sol', 'sag'] : ['ust'];
  const yonu = (id: string) => (id === ben ? 'alt' : yerler[rakipler.findIndex((p) => p.id === id)] ?? 'ust');
  const ad = (id: string) => (id === ben ? 'Sen' : oyuncuAdi(oda, id).replace(/\s*\(bot\)$/i, ''));

  useEffect(() => masa.olayDinle((olaylar: Olay[], o: OdaGorunum) => {
    if (o.kod !== oda.kod) return;
    for (const ol of olaylar) {
      const kim = typeof ol.o === 'string' ? ol.o : '';
      if (ol.t === 'oynadi') sesCal('birak');
      else if (ol.t === 'aldi') sesCal('ac');
      else if (ol.t === 'kozAcildi') setDuyuru({ metin: `${kim === ben ? 'Sen' : oyuncuAdi(o, kim)} kozla kesti: koz açıldı`, n: no.current++ });
      else if (ol.t === 'ihaleAldi') setDuyuru({ metin: `İhale ${kim === ben ? 'sende' : oyuncuAdi(o, kim) + '’de'}: ${ol.n}`, n: no.current++ });
      else if (ol.t === 'koz') { sesCal('dagit'); setDuyuru({ metin: `Koz: ${PISTI_RENK_SIMGE[ol.renk as PistiRenk]} ${PISTI_RENK_AD[ol.renk as PistiRenk]}`, n: no.current++ }); }
      else if (ol.t === 'batti') { setDuyuru({ metin: `${kim === ben ? 'Battın' : oyuncuAdi(o, kim) + ' battı'}!`, n: no.current++ }); if (kim === ben) titret([40, 60, 40]); }
      else if (ol.t === 'tuttu') { sesCal('kazan'); setDuyuru({ metin: `${kim === ben ? 'İhaleni tutturdun' : oyuncuAdi(o, kim) + ' ihalesini tutturdu'}!`, n: no.current++ }); }
      else if (ol.t === 'sira' && kim === ben) sesCal('sira');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [oda.kod, ben]);
  useEffect(() => { if (!uyari) return; const t = setTimeout(() => setUyari((u) => (u?.n === uyari.n ? null : u)), 2200); return () => clearTimeout(t); }, [uyari]);
  useEffect(() => { if (!duyuru) return; const t = setTimeout(() => setDuyuru((d) => (d?.n === duyuru.n ? null : d)), 2600); return () => clearTimeout(t); }, [duyuru]);
  const sonHata = useRef(hata?.at ?? 0);
  useEffect(() => { if (hata && hata.at !== sonHata.current) { sonHata.current = hata.at; setBekle(false); titret(30); } }, [hata]);
  useEffect(() => { setBekle(false); setOneri(null); }, [oyun.sira, oyun.asama, oyun.elim.length, oyun.masa.length]);

  const gonder = (h: object) => { if (!siraBende || bekle) return; masa.hamle(h as never); setBekle(true); titret(12); };
  const yasal = new Set(oyun.yasal);
  const ipucu = () => { const o = batakOneri(oyun, ben); if (o) setOneri({ kart: o.hamle.t === 'oyna' ? o.hamle.kart : undefined, ihale: o.hamle.t === 'ihale' ? o.hamle.n : undefined, metin: o.neden }); };
  const ihaleci = oyun.ihale.kim;
  const benT = oyun.oyuncular.find((p) => p.id === ben)?.takim ?? null;
  const takimEl = (t: 'A' | 'B') => oyun.oyuncular.filter((p) => p.takim === t).reduce((a, p) => a + p.alinan, 0);
  const ihaleT = oyun.esli && ihaleci ? oyun.oyuncular.find((p) => p.id === ihaleci)?.takim ?? null : null;
  // Masa boşken son alınan eli göster
  const gosterilen = oyun.masa.length ? oyun.masa : oyun.sonEl ?? [];
  const eski = !oyun.masa.length && !!oyun.sonEl;

  return (
    <div className={`pm-masa bt-masa pm-n${oyun.oyuncular.length}`}>
      <div className="bt-bilgi" aria-live="polite">
        {oyun.koz
          ? <span className={`bt-koz${KIRMIZI.has(oyun.koz) ? ' is-kirmizi' : ''}`}>Koz <b>{PISTI_RENK_SIMGE[oyun.koz]}</b>{!oyun.kozAcildi && <small> · açılmadı</small>}</span>
          : <span className="bt-koz">Koz seçilmedi</span>}
        {oyun.esli && <span className="bt-takimlar">{(['A', 'B'] as const).map((t) => <b key={t} className={t === benT ? 'is-biz' : ''}>{t === benT ? 'Biz' : benT ? 'Onlar' : `Takım ${t}`} {takimEl(t)}{t === ihaleT && oyun.asama === 'oyun' ? `/${oyun.ihale.en}` : ''}</b>)}</span>}
        {ihaleci ? <span>İhale: <b>{ad(ihaleci)}</b> · {oyun.ihale.en}</span> : <span>İhale: {oyun.ihale.en ? `${oyun.ihale.en}` : 'söz yok'}</span>}
      </div>

      {rakipler.map((p, i) => <Koltuk key={p.id} p={p} ad={oyuncuAdi(oda, p.id)} yer={yerler[i]} sira={oyun.sira === p.id && !oyun.bitti} ihaleci={ihaleci === p.id} asama={oyun.asama} hedef={ihaleci === p.id && !oyun.esli ? oyun.ihale.en : null} ortak={!!benT && p.takim === benT} />)}

      <div className="pm-orta">
        <div className={`bt-el-alan${eski ? ' is-eski' : ''}`} aria-label={eski ? `Son eli ${ad(oyun.sonAlan!)} aldı` : 'Yerdeki kartlar'}>
          {gosterilen.map((x) => <Kart key={x.kart.id} kart={x.kart} className={`bt-yer bt-${yonu(x.o)}`} />)}
          {eski && oyun.sonAlan && <span className="bt-alan-ad">{ad(oyun.sonAlan)} aldı</span>}
          {!gosterilen.length && <span className="bt-bos">{oyun.asama === 'oyun' ? `${ad(oyun.sira)} başlıyor` : oyun.asama === 'koz' ? `${ad(oyun.sira)} kozu seçiyor` : 'İhale sürüyor'}</span>}
        </div>
      </div>

      {benOyuncu && (() => {
        const benim = oyun.oyuncular.find((p) => p.id === ben)!;
        return (
          <div className={`pm-ben${siraBende ? ' is-sira' : ''}`}>
            <span className="pm-ad">{siraBende ? 'Sıra sende' : 'Sen'}{ihaleci === ben ? ` · ihalen ${oyun.ihale.en}` : ''}{oyun.esli && benT ? ` · Takım ${benT}` : ''}</span>
            <span className="pm-sayac">Aldığın {benim.alinan} el{ihaleci === ben && oyun.asama === 'oyun' && !oyun.esli ? ` / ${oyun.ihale.en}` : ''}</span>
            {asistan && siraBende && <button type="button" className="pm-ipucu" onClick={ipucu}><Lightbulb size={16} aria-hidden="true" /><span>İpucu</span></button>}
          </div>
        );
      })()}

      {siraBende && oyun.asama === 'ihale' && (
        <div className="bt-panel" role="group" aria-label="İhale">
          <b>Kaç el alırsın?</b>
          <div className="bt-secenek">
            {Array.from({ length: Math.max(0, oyun.ihale.max - oyun.ihale.min + 1) }, (_, i) => oyun.ihale.min + i).map((n) => (
              <button key={n} type="button" className={`bt-dugme${oneri?.ihale === n ? ' is-oneri' : ''}`} disabled={bekle} onClick={() => gonder({ t: 'ihale', n })}>{n}</button>
            ))}
            <button type="button" className="bt-dugme bt-pas" disabled={bekle} onClick={() => gonder({ t: 'pas' })}>Pas</button>
          </div>
          <small>{oyun.ihale.en ? `En yüksek söz ${oyun.ihale.en}${ihaleci ? ` (${ad(ihaleci)})` : ''}. ` : ''}Pas dersen bu elde ihaleye dönemezsin.</small>
        </div>
      )}
      {siraBende && oyun.asama === 'koz' && (
        <div className="bt-panel" role="group" aria-label="Koz seç">
          <b>İhale sende ({oyun.ihale.en}). Koz ne olsun?</b>
          <div className="bt-secenek">
            {PISTI_RENKLER.map((r) => (
              <button key={r} type="button" className={`bt-dugme bt-renk${KIRMIZI.has(r) ? ' is-kirmizi' : ''}`} disabled={bekle} onClick={() => gonder({ t: 'koz', renk: r })}>
                <b>{PISTI_RENK_SIMGE[r]}</b> {PISTI_RENK_AD[r]} <small>{oyun.elim.filter((k) => k.renk === r).length}</small>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="pm-el bt-el" style={{ ['--pm-n' as string]: Math.max(oyun.elim.length, 1) }}>
        {oyun.elim.map((k, i) => {
          const n = oyun.elim.length;
          const aci = (i - (n - 1) / 2) * Math.min(4, 28 / n);
          const oynar = siraBende && oyun.asama === 'oyun' && yasal.has(k.id);
          const yasak = siraBende && oyun.asama === 'oyun' && !oynar;
          const dokun = () => { if (oynar) gonder({ t: 'oyna', kart: k.id }); else if (yasak) { setUyari({ metin: yasakNeden(k, oyun), n: Date.now() }); titret(20); } };
          return (
            <div key={k.id} role="button" tabIndex={siraBende && oyun.asama === 'oyun' ? 0 : -1} aria-disabled={!oynar}
              aria-label={`${kartAd(k)}${yasak ? ', şu an oynanamaz' : ''}`}
              className={`pm-el-yuva bt-el-yuva${oynar ? ' is-oynar' : siraBende && oyun.asama === 'oyun' ? ' is-kapali' : ''}${oneri?.kart === k.id ? ' is-oneri' : ''}`}
              style={{ transform: `rotate(${aci}deg) translateY(${Math.abs(aci) * 0.6}px)` }}
              onClick={dokun}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); dokun(); } }}>
              <Kart kart={k} aria-hidden="true" />
            </div>
          );
        })}
      </div>

      {oneri && <div className="pm-balon" role="status">{oneri.metin}</div>}
      {uyari && <div key={uyari.n} className="pm-balon pm-uyari" role="status">{uyari.metin}</div>}
      {duyuru && <div key={duyuru.n} className="bt-duyuru" role="status">{duyuru.metin}</div>}
    </div>
  );
}

function Koltuk({ p, ad, yer, sira, ihaleci, asama, hedef, ortak }: { p: BatakOyuncuGorunum; ad: string; yer: string; sira: boolean; ihaleci: boolean; asama: string; hedef: number | null; ortak: boolean }) {
  const goster = Math.min(p.kartSayisi, 6);
  return (
    <div className={`pm-koltuk pm-k-${yer}${sira ? ' is-sira' : ''}${ihaleci ? ' bt-ihaleci' : ''}${ortak ? ' bt-ortak' : ''}`}>
      <div className="pm-koltuk-el" aria-hidden="true">
        {Array.from({ length: goster }, (_, i) => <KartArka key={i} style={{ transform: `rotate(${(i - (goster - 1) / 2) * 7}deg)` }} />)}
      </div>
      <span className="pm-ad">{ad.replace(/\s*\(bot\)$/i, '')}{/\(bot\)$/i.test(ad) ? ' · bot' : ''}{ortak ? ' · ortağın' : ''}</span>
      <span className="pm-sayac">
        {asama === 'ihale' ? (p.pas ? 'Pas' : p.soz !== null ? `Söz: ${p.soz}` : 'Düşünüyor…') : `Aldığı ${p.alinan} el${hedef ? ` / ${hedef}` : ''}`}
      </span>
    </div>
  );
}
