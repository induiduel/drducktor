import React, { useEffect, useRef, useState } from 'react';
import type { OdaGorunum, Olay } from '../../../services/masa/tipler';
import { masa } from '../../../services/masa/istemci';
import { GK_KILIT_MS, GK_SIMGELER, GK_SIMGE_AD, gkKart, type GkGorunum } from '../../../services/masa/motor/gozKarari';
import { oyuncuAdi, sesCal, titret } from '../ortak';
import '../../../styles/masa/gozkarari.css';

/** Kart üstünde 8 yuva: ortada bir, çevrede yedi */
const YUVA: [number, number][] = [[50, 50], ...Array.from({ length: 7 }, (_, i): [number, number] => {
  const a = (i / 7) * Math.PI * 2 - Math.PI / 2;
  return [50 + Math.cos(a) * 31, 50 + Math.sin(a) * 31];
})];
/** Kart kimliğinden belirlenimci karışıklık (simge yeri, boyu, dönüşü) */
const karis = (kart: number, i: number) => { let x = (kart * 2654435761 + i * 40503) >>> 0; x ^= x >>> 13; x = Math.imul(x, 0x5bd1e995) >>> 0; x ^= x >>> 15; return x / 4294967296; };

/** Dokunma eşiği: parmak bu kadar (px) kayarsa dokunuş sayılmaz (kaydırma / yanlış dokunuş) */
const KAYMA_ESIK = 12;

function SimgeKart({ kart, etiket, dokun, kilitli, vurgu, sinif }: { kart: number; etiket: string; dokun?: (s: number) => void; kilitli: boolean; vurgu?: number | null; sinif?: string }) {
  const simgeler = gkKart(kart);
  const bas = useRef<{ x: number; y: number; s: number } | null>(null);
  const sira = simgeler.map((s, i) => ({ s, k: karis(kart, i) })).sort((a, b) => a.k - b.k).map((x) => x.s);
  return (
    <div className={`gk-kart${kilitli ? ' is-kilit' : ''}${sinif ? ` ${sinif}` : ''}`} role="group" aria-label={etiket}>
      {sira.map((s, i) => {
        const [x, y] = YUVA[i];
        const boy = 0.72 + karis(kart, i + 11) * 0.5;
        const don = Math.round((karis(kart, i + 23) - 0.5) * 90);
        return (
          <button key={s} type="button" className={`gk-simge${vurgu === s ? ' is-vurgu' : ''}`} disabled={!dokun}
            style={{ left: `${x}%`, top: `${y}%`, ['--gk-boy' as string]: boy, transform: `translate(-50%, -50%) rotate(${don}deg)` }}
            aria-label={GK_SIMGE_AD[s]}
            onPointerDown={(e) => { if (!dokun) return; bas.current = { x: e.clientX, y: e.clientY, s }; }}
            onPointerCancel={() => { bas.current = null; }}
            onPointerUp={(e) => {
              const b = bas.current; bas.current = null;
              if (!dokun || !b || b.s !== s || Math.hypot(e.clientX - b.x, e.clientY - b.y) > KAYMA_ESIK) return;
              e.preventDefault(); dokun(s);
            }}
            onKeyDown={(e) => { if (dokun && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); dokun(s); } }}>
            <span aria-hidden="true">{GK_SIMGELER[s]}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Eşini Bul masası: üstte rakipler, ortada açık kart, altta kendi üst kartın; iki kartta da ortak simgeye dokun */
export default function GozKarariMasa({ oda }: { oda: OdaGorunum }) {
  const oyun = (oda.oyun as unknown as GkGorunum | undefined)?.tur === 'gozkarari' ? (oda.oyun as unknown as GkGorunum) : null;
  return <div className="gk-kok">{oyun && <Masa oda={oda} oyun={oyun} />}</div>;
}

function Masa({ oda, oyun }: { oda: OdaGorunum; oyun: GkGorunum }) {
  const ben = oda.ben;
  const benim = oyun.oyuncular.find((p) => p.id === ben) ?? null;
  const etkin = oda.asama === 'oyun' && !oda.durdu && !oyun.bitti && !!benim && oyun.orta != null;
  const [kilit, setKilit] = useState(0);
  const [simdi, setSimdi] = useState(() => Date.now());
  const [duyuru, setDuyuru] = useState<{ metin: string; n: number; iyi: boolean } | null>(null);
  const [vurgu, setVurgu] = useState<{ s: number; kart: number } | null>(null);
  const no = useRef(1);
  const ad = (id: string) => (id === ben ? 'Sen' : oyuncuAdi(oda, id).replace(/\s*\(bot\)$/i, ''));

  useEffect(() => masa.olayDinle((olaylar: Olay[], o: OdaGorunum) => {
    if (o.kod !== oda.kod) return;
    for (const ol of olaylar) {
      const kim = typeof ol.o === 'string' ? ol.o : '';
      if (ol.t === 'gkYanlis' && kim === ben) { setKilit(Date.now() + GK_KILIT_MS); sesCal('hata'); titret([30, 40, 30]); }
      else if (ol.t === 'gkAldi') {
        const s = Number(ol.s);
        setVurgu({ s, kart: Number(ol.kart) });
        setDuyuru({ metin: `${kim === ben ? 'Kaptın' : `${oyuncuAdi(o, kim).replace(/\s*\(bot\)$/i, '')} kaptı`}: ${GK_SIMGE_AD[s] ?? ''}`, n: no.current++, iyi: kim === ben });
        if (kim === ben) { sesCal('kazan'); titret(15); } else sesCal('birak');
      } else if (ol.t === 'gkSure') setDuyuru({ metin: 'Kimse bulamadı: kart atıldı', n: no.current++, iyi: false });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [oda.kod, ben]);
  useEffect(() => { if (!duyuru) return; const t = setTimeout(() => setDuyuru((d) => (d?.n === duyuru.n ? null : d)), 1400); return () => clearTimeout(t); }, [duyuru]);
  useEffect(() => { if (!vurgu) return; const t = setTimeout(() => setVurgu(null), 900); return () => clearTimeout(t); }, [vurgu]);
  useEffect(() => {
    if (kilit <= Date.now()) return;
    const t = setInterval(() => { setSimdi(Date.now()); if (Date.now() >= kilit) clearInterval(t); }, 100);
    return () => clearInterval(t);
  }, [kilit]);

  const kilitli = kilit > simdi;
  const dokun = (s: number) => {
    if (!etkin || oyun.orta == null || Date.now() < kilit) return;
    masa.hamle({ t: 'dokun', s, k: oyun.orta } as never);
  };
  const sirali = [...oyun.oyuncular].sort((a, b) => b.sayi - a.sayi);

  return (
    <div className="gk-masa">
      <div className="gk-ust" aria-label="Oyuncular">
        {sirali.map((p) => (
          <span key={p.id} className={`gk-cip${p.id === ben ? ' is-ben' : ''}`}><span className="gk-cip-ad">{ad(p.id)}</span> <b>{p.sayi}</b></span>
        ))}
        <span className="gk-cip gk-kalan">Destede <b>{oyun.kalan + (oyun.orta != null ? 1 : 0)}</b></span>
      </div>

      <div className="gk-alan">
        {oyun.orta != null
          ? <SimgeKart key={`o${oyun.orta}`} kart={oyun.orta} etiket="Ortadaki kart" dokun={etkin ? dokun : undefined} kilitli={kilitli} sinif="gk-orta" />
          : <div className="gk-kart gk-bos">Deste bitti</div>}
        {benim
          ? <SimgeKart key={`b${benim.ust}`} kart={benim.ust} etiket="Senin kartın" dokun={etkin ? dokun : undefined} kilitli={kilitli} sinif="gk-benim" vurgu={vurgu && vurgu.kart === benim.ust ? vurgu.s : null} />
          : <p className="gk-not">İzliyorsun: herkes kendi kartıyla ortadaki kartın ortak simgesini arıyor.</p>}
      </div>

      <p className="gk-ipucu" aria-live="polite">{kilitli ? 'Yanlış! Ceza süresi bitince yeniden dokun.' : benim ? 'İki kartta da olan simgeye dokun' : ''}</p>
      {kilitli && (
        <div className="gk-ceza" role="timer" aria-label={`Ceza: ${Math.ceil((kilit - simdi) / 100) / 10} saniye`}>
          <span className="gk-ceza-cubuk" style={{ ['--gk-oran' as string]: Math.max(0, Math.min(1, (kilit - simdi) / GK_KILIT_MS)) }} />
          <b>{((kilit - simdi) / 1000).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} sn</b>
        </div>
      )}
      {duyuru && <div key={duyuru.n} className={`gk-duyuru${duyuru.iyi ? ' is-iyi' : ''}`} role="status">{duyuru.metin}</div>}
    </div>
  );
}
