/** Emoji Bilmece, Tahmin Yarışı, Yalancı ve Kelime Bulmaca masalarının ortak parçaları: kalan süre, süre çubuğu, puan sırası */
import React, { useEffect, useMemo, useState } from 'react';
import type { OdaGorunum } from '../../services/masa/tipler';
import { masa } from '../../services/masa/istemci';
import { Avatar, sadeAd } from './kabukOrtak';
import '../../styles/masa/yeni-oyunlar.css';

export function useKalanMs(bitis: number) {
  const [simdi, setSimdi] = useState(() => masa.sunucuSaat());
  useEffect(() => { const t = setInterval(() => setSimdi(masa.sunucuSaat()), 100); return () => clearInterval(t); }, [bitis]);
  return Math.max(0, bitis - simdi);
}

/** Oyuncu adı (kendin için "Sen") */
export function useAd(oda: OdaGorunum) {
  const oy = useMemo(() => Object.fromEntries(oda.oyuncular.map((o) => [o.id, o])), [oda.oyuncular]);
  return { oy, ad: (id?: string | null) => (id ? (id === oda.ben ? 'Sen' : sadeAd(oy[id]?.ad || '?')) : '') };
}

export function SureCubuk({ kalanMs, sure, etiket }: { kalanMs: number; sure: number; etiket?: string }) {
  const sn = Math.ceil(kalanMs / 1000);
  const oran = sure > 0 ? Math.max(0, Math.min(1, kalanMs / (sure * 1000))) : 0;
  return (
    <div className={`yo-sure${sn <= 5 ? ' is-az' : ''}`} role="timer" aria-label={`${etiket ? `${etiket}: ` : ''}${sn} saniye`}>
      <i style={{ transform: `scaleX(${oran})` }} /><b>{etiket ? `${etiket} · ` : ''}{sn}</b>
    </div>
  );
}

/** Puan sırası; `ek` her oyuncunun satırına küçük bilgi ekler (✓, +kazanç, kart sayısı…) */
export function PuanSirasi({ oda, puan, oyuncular, ek, vurgu }: { oda: OdaGorunum; puan: Record<string, number>; oyuncular: string[]; ek?: (o: string) => React.ReactNode; vurgu?: (o: string) => boolean }) {
  const { oy, ad } = useAd(oda);
  const sirali = [...oyuncular].sort((a, b) => (puan[b] || 0) - (puan[a] || 0));
  return (
    <ol className="yo-tablo" aria-label="Puan durumu">
      {sirali.map((o, i) => (
        <li key={o} className={`${o === oda.ben ? 'is-ben' : ''}${vurgu?.(o) ? ' is-vurgu' : ''}`}>
          <i>{i + 1}</i><Avatar ad={oy[o]?.ad || '?'} foto={oy[o]?.foto} id={o} bot={oy[o]?.bot} boy={26} /><span className="yo-ad">{ad(o)}</span>
          {ek?.(o)}
          <b>{puan[o] || 0}</b>
        </li>
      ))}
    </ol>
  );
}
