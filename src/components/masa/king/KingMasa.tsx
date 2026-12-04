import React, { useEffect, useRef, useState } from 'react';
import { Lightbulb, Table2, X } from 'lucide-react';
import type { OdaGorunum, Olay } from '../../../services/masa/tipler';
import { masa, useMasa } from '../../../services/masa/istemci';
import { KING_CEZALAR, KING_EL, KING_OYUN_AD, KING_OYUN_PUAN, kingOneri, type KingGorunum, type KingOyuncuGorunum, type KingOyun } from '../../../services/masa/motor/king';
import { PISTI_RENK_AD, PISTI_RENK_SIMGE, PISTI_RENKLER, kartAd, type PistiRenk } from '../../../services/masa/motor/pisti';
import { benOnde, oyuncuAdi, sesCal, titret } from '../ortak';
import { Kart, KartArka } from '../pisti/Kart';
import { Avatar } from '../kabukOrtak';
import '../../../styles/masa/pisti.css';
import '../../../styles/masa/batak.css';
import '../../../styles/masa/king.css';

const KIRMIZI = new Set<PistiRenk>(['kupa', 'karo']);
/** Oynanamayan karta dokununca kısa gerekçe (kural motor/king.ts kingYasal) */
function yasakNeden(k: KingGorunum['elim'][number], g: KingGorunum): string {
  if (!g.masa.length) {
    if (g.oyun === 'koz' && k.renk === g.koz) return 'Koz açılmadan kozla başlayamazsın.';
    if ((g.oyun === 'kupaAlmaz' || g.oyun === 'rifki') && k.renk === 'kupa') return 'Kupa kırılmadan kupayla başlayamazsın.';
    return 'Bu kart şu an oynanamaz.';
  }
  const ilk = g.masa[0].kart.renk;
  if (g.elim.some((x) => x.renk === ilk)) return 'Elindeki renkten oynamalısın.';
  if (g.oyun === 'koz' && g.koz && g.elim.some((x) => x.renk === g.koz)) return k.renk === g.koz ? 'Yerdeki kozu geçen bir koz oynamalısın.' : 'Rengin yok: koz atmalısın.';
  return 'Rengin yok: ceza kartını atmalısın.';
}
const oyunYazi = (o: KingOyun | null, koz: PistiRenk | null) => (o === 'koz' && koz ? `Koz ${PISTI_RENK_SIMGE[koz]}` : o ? KING_OYUN_AD[o] : '');

/** King masası: Batak'ın çuha düzeni; üstte elin oyunu, seçimde oyun paneli, çizelgede 20 elin dökümü */
export default function KingMasa({ oda }: { oda: OdaGorunum }) {
  const oyun = (oda.oyun as unknown as KingGorunum | undefined)?.tur === 'king' ? (oda.oyun as unknown as KingGorunum) : null;
  return <div className="pm-kok bt-kok kg-kok">{oyun && <Masa oda={oda} oyun={oyun} />}</div>;
}

function Masa({ oda, oyun }: { oda: OdaGorunum; oyun: KingGorunum }) {
  const { hata } = useMasa();
  const ben = oda.ben;
  const benOyuncu = oyun.oyuncular.some((p) => p.id === ben);
  const etkin = oda.asama === 'oyun' && !oda.durdu && !oyun.bitti && benOyuncu;
  const siraBende = etkin && oyun.sira === ben;
  const asistan = oda.ayar.asistan !== false;
  const [bekle, setBekle] = useState(false);
  const [kozSec, setKozSec] = useState(false);
  const [cizelge, setCizelge] = useState(false);
  const [oneri, setOneri] = useState<{ kart?: number; oyun?: KingOyun; metin: string } | null>(null);
  const [duyuru, setDuyuru] = useState<{ metin: string; n: number } | null>(null);
  const [uyari, setUyari] = useState<{ metin: string; n: number } | null>(null);
  const cizelgeDugme = useRef<HTMLButtonElement>(null);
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
      const kimAd = kim === ben ? 'Sen' : oyuncuAdi(o, kim).replace(/\s*\(bot\)$/i, '');
      if (ol.t === 'oynadi') sesCal('birak');
      else if (ol.t === 'aldi') sesCal(ol.ceza ? 'ceza' : 'ac');
      else if (ol.t === 'oyunSecildi') { sesCal('dagit'); setDuyuru({ metin: `${kimAd}: ${oyunYazi(ol.oyun as KingOyun, (ol.renk as PistiRenk) ?? null)}`, n: no.current++ }); }
      else if (ol.t === 'kirildi') setDuyuru({ metin: `${kimAd} ${ol.renk === 'kupa' ? 'kupayı kırdı' : 'kozu açtı'}`, n: no.current++ });
      else if (ol.t === 'kingElBitti') {
        const p = (ol.puan as Record<string, number>)[ben];
        if (typeof p === 'number') { setDuyuru({ metin: `El bitti: ${p > 0 ? '+' : ''}${p}`, n: no.current++ }); sesCal(p >= 0 ? 'kazan' : 'kaybet'); }
      } else if (ol.t === 'sira' && kim === ben) sesCal('sira');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [oda.kod, ben]);
  useEffect(() => { if (!uyari) return; const t = setTimeout(() => setUyari((u) => (u?.n === uyari.n ? null : u)), 2200); return () => clearTimeout(t); }, [uyari]);
  useEffect(() => { if (!duyuru) return; const t = setTimeout(() => setDuyuru((d) => (d?.n === duyuru.n ? null : d)), 2600); return () => clearTimeout(t); }, [duyuru]);
  const sonHata = useRef(hata?.at ?? 0);
  useEffect(() => { if (hata && hata.at !== sonHata.current) { sonHata.current = hata.at; setBekle(false); titret(30); } }, [hata]);
  useEffect(() => { setBekle(false); setOneri(null); setKozSec(false); }, [oyun.sira, oyun.asama, oyun.elim.length, oyun.masa.length, oyun.elNo]);

  const gonder = (h: object) => { if (!siraBende || bekle) return; masa.hamle(h as never); setBekle(true); titret(12); };
  const yasal = new Set(oyun.yasal);
  const ipucu = () => {
    const o = kingOneri(oyun, ben);
    if (!o) return;
    if (o.hamle.t === 'sec' && o.hamle.oyun === 'koz') setKozSec(true);
    setOneri({ kart: o.hamle.t === 'oyna' ? o.hamle.kart : undefined, oyun: o.hamle.t === 'sec' ? o.hamle.oyun : undefined, metin: o.neden });
  };
  const gosterilen = oyun.masa.length ? oyun.masa : oyun.sonEl ?? [];
  const eski = !oyun.masa.length && !!oyun.sonEl;
  const benim = oyun.oyuncular.find((p) => p.id === ben);
  const kozKaldi = !!benim && benim.koz < 2;

  return (
    <div className="pm-masa bt-masa kg-masa pm-n4">
      <div className="bt-bilgi" aria-live="polite">
        <span>El <b>{oyun.elNo}</b>/{KING_EL}</span>
        {oyun.oyun
          ? <span className={`bt-koz${oyun.koz && KIRMIZI.has(oyun.koz) ? ' is-kirmizi' : ''}`}>{oyun.oyun === 'koz' && oyun.koz ? <>Koz <b>{PISTI_RENK_SIMGE[oyun.koz]}</b>{!oyun.kirik && <small> · açılmadı</small>}</> : <>{KING_OYUN_AD[oyun.oyun]}{(oyun.oyun === 'kupaAlmaz' || oyun.oyun === 'rifki') && !oyun.kirik && <small> · kupa kırılmadı</small>}</>}</span>
          : <span>{ad(oyun.secen)} seçiyor</span>}
      </div>
      <button ref={cizelgeDugme} type="button" className="kg-cizelge-dugme" aria-haspopup="dialog" onClick={() => setCizelge(true)} aria-label="Puan çizelgesi"><Table2 size={16} aria-hidden="true" /><span>Çizelge</span></button>

      {rakipler.map((p, i) => <Koltuk key={p.id} p={p} ad={oyuncuAdi(oda, p.id)} bilgi={oda.oyuncular.find((o) => o.id === p.id)} yer={yerler[i]} sira={oyun.sira === p.id && !oyun.bitti} secen={oyun.secen === p.id} asama={oyun.asama} />)}

      <div className="pm-orta">
        <div className={`bt-el-alan${eski ? ' is-eski' : ''}`} aria-label={eski ? `Son eli ${ad(oyun.sonAlan!)} aldı` : 'Yerdeki kartlar'}>
          {gosterilen.map((x) => <Kart key={x.kart.id} kart={x.kart} className={`bt-yer bt-${yonu(x.o)}`} />)}
          {eski && oyun.sonAlan && <span className="bt-alan-ad">{ad(oyun.sonAlan)} aldı</span>}
          {!gosterilen.length && <span className="bt-bos">{oyun.asama === 'oyun' ? `${ad(oyun.sira)} başlıyor` : `${ad(oyun.sira)} oyunu seçiyor`}</span>}
        </div>
      </div>

      {benOyuncu && benim && (
        <div className={`pm-ben${siraBende ? ' is-sira' : ''}`}>
          <span className="pm-ad">{siraBende ? 'Sıra sende' : 'Sen'}</span>
          <span className="pm-sayac">{benim.alinan} el · bu el {benim.elPuan > 0 ? '+' : ''}{benim.elPuan} · toplam {benim.toplam}</span>
          {asistan && siraBende && <button type="button" className="pm-ipucu" onClick={ipucu}><Lightbulb size={16} aria-hidden="true" /><span>İpucu</span></button>}
        </div>
      )}

      {siraBende && oyun.asama === 'secim' && (
        <div className="bt-panel kg-panel" role="group" aria-label="Oyun seç">
          {!kozSec ? <>
            <b>El {oyun.elNo}: oyunu seç</b>
            <div className="kg-secenek">
              {KING_CEZALAR.map((c) => {
                const acik = oyun.secenekler.includes(c);
                const neden = acik ? '' : oyun.cezaSay[c] >= 2 ? `${oyun.cezaSay[c]}/2 kullanıldı` : benim && benim.ceza >= 3 ? 'Ceza hakkın bitti' : 'Seçilemez';
                return (
                  <button key={c} type="button" className={`bt-dugme kg-oyun${oneri?.oyun === c ? ' is-oneri' : ''}`} disabled={bekle || !acik} onClick={() => gonder({ t: 'sec', oyun: c })}>
                    <b>{KING_OYUN_AD[c]}</b><small>{KING_OYUN_PUAN[c]} · {oyun.cezaSay[c]}/2</small>
                    {neden && <small className="kg-neden">{neden}</small>}
                  </button>
                );
              })}
              <button type="button" className={`bt-dugme kg-oyun kg-koz${oneri?.oyun === 'koz' ? ' is-oneri' : ''}`} disabled={bekle || !oyun.secenekler.includes('koz')} onClick={() => setKozSec(true)}>
                <b>Koz</b><small>+50 / el · {kozKaldi ? `${2 - benim!.koz} hakkın var` : 'hakkın bitti'}</small>
              </button>
            </div>
            <small>Ceza hakkın: {benim ? 3 - benim.ceza : 0} · koz hakkın: {benim ? 2 - benim.koz : 0}</small>
          </> : <>
            <b>Koz ne olsun?</b>
            <div className="bt-secenek">
              {PISTI_RENKLER.map((r) => (
                <button key={r} type="button" className={`bt-dugme bt-renk${KIRMIZI.has(r) ? ' is-kirmizi' : ''}`} disabled={bekle} onClick={() => gonder({ t: 'sec', oyun: 'koz', koz: r })}>
                  <b>{PISTI_RENK_SIMGE[r]}</b> {PISTI_RENK_AD[r]} <small>{oyun.elim.filter((k) => k.renk === r).length}</small>
                </button>
              ))}
              <button type="button" className="bt-dugme bt-pas" disabled={bekle} onClick={() => setKozSec(false)}>Geri</button>
            </div>
          </>}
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
      {cizelge && <Cizelge oyun={oyun} ad={ad} kapat={() => { setCizelge(false); cizelgeDugme.current?.focus(); }} />}
    </div>
  );
}

function Cizelge({ oyun, ad, kapat }: { oyun: KingGorunum; ad: (id: string) => string; kapat: () => void }) {
  const kutu = useRef<HTMLDivElement>(null);
  const kapatRef = useRef(kapat);
  useEffect(() => { kapatRef.current = kapat; });
  useEffect(() => {
    kutu.current?.querySelector<HTMLButtonElement>('.kg-cizelge-bas button')?.focus();
    const tus = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); kapatRef.current(); return; }
      if (e.key !== 'Tab' || !kutu.current) return;
      // Odak pencerede kalsın
      const od = kutu.current.querySelectorAll<HTMLElement>('button, [href], [tabindex]:not([tabindex="-1"])');
      if (!od.length) return;
      const ilk = od[0], son = od[od.length - 1];
      if (e.shiftKey && document.activeElement === ilk) { e.preventDefault(); son.focus(); }
      else if (!e.shiftKey && document.activeElement === son) { e.preventDefault(); ilk.focus(); }
    };
    document.addEventListener('keydown', tus);
    return () => document.removeEventListener('keydown', tus);
  }, []);
  return (
    <div className="kg-perde" onClick={kapat}>
    <div ref={kutu} className="kg-cizelge" role="dialog" aria-modal="true" aria-labelledby="kg-cizelge-baslik" onClick={(e) => e.stopPropagation()}>
      <div className="kg-cizelge-bas"><b id="kg-cizelge-baslik">Puan çizelgesi</b><button type="button" onClick={kapat} aria-label="Kapat"><X size={18} aria-hidden="true" /></button></div>
      <div className="kg-tablo-kap">
        <table className="kg-tablo">
          <thead><tr><th>El</th>{oyun.oyuncular.map((p) => <th key={p.id}>{ad(p.id)}</th>)}</tr></thead>
          <tbody>
            {oyun.gecmis.map((g) => (
              <tr key={g.no}>
                <td><b>{g.no}</b> {oyunYazi(g.oyun, g.koz)}<small> · {ad(g.secen)}</small></td>
                {oyun.oyuncular.map((p) => <td key={p.id} className={g.puan[p.id] < 0 ? 'is-eksi' : g.puan[p.id] > 0 ? 'is-arti' : ''}>{g.puan[p.id] || '·'}</td>)}
              </tr>
            ))}
            {!oyun.gecmis.length && <tr><td colSpan={5}>Henüz biten el yok.</td></tr>}
          </tbody>
          <tfoot><tr><th>Toplam</th>{oyun.oyuncular.map((p) => <th key={p.id}>{p.toplam}</th>)}</tr></tfoot>
        </table>
      </div>
      <div className="kg-haklar">
        {KING_CEZALAR.map((c) => <span key={c}>{KING_OYUN_AD[c]} <b>{oyun.cezaSay[c]}/2</b></span>)}
      </div>
      <div className="kg-haklar">
        {oyun.oyuncular.map((p) => <span key={p.id}>{ad(p.id)}: ceza <b>{p.ceza}/3</b> · koz <b>{p.koz}/2</b></span>)}
      </div>
    </div>
    </div>
  );
}

function Koltuk({ p, ad, bilgi, yer, sira, secen, asama }: { p: KingOyuncuGorunum; ad: string; bilgi?: { ad: string; foto?: string; bot?: boolean }; yer: string; sira: boolean; secen: boolean; asama: string }) {
  const bot = bilgi?.bot ?? /\(bot\)$/i.test(ad);
  const sade = ad.replace(/\s*\(bot\)$/i, '');
  const goster = Math.min(p.kartSayisi, 6);
  return (
    <div className={`pm-koltuk pm-k-${yer}${sira ? ' is-sira' : ''}${secen ? ' bt-ihaleci' : ''}`}>
      <div className="pm-koltuk-el" aria-hidden="true">
        {Array.from({ length: goster }, (_, i) => <KartArka key={i} style={{ transform: `rotate(${(i - (goster - 1) / 2) * 7}deg)` }} />)}
      </div>
      <span className="pm-ad kg-ad"><Avatar ad={sade} foto={bilgi?.foto} id={p.id} bot={bot} boy={22} /><span>{sade}</span>{bot && <span className="pm-gizli"> (bot)</span>}</span>
      <span className="pm-sayac">{asama === 'secim' && sira ? 'Seçiyor…' : `${p.alinan} el · ${p.elPuan > 0 ? '+' : ''}${p.elPuan}`} · <b>{p.toplam}</b></span>
    </div>
  );
}
