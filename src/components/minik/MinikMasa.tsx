/** Minik Dâhiler çok oyunculu masası: sunucu görünümünü ortak oyun yüzüne (MinikOyun) bağlar. Kurallar motor/minik.ts. */
import { useEffect, useMemo } from 'react';
import type { OdaGorunum } from '../../services/masa/tipler';
import type { MinikGorunum } from '../../services/masa/motor/minik';
import { masa } from '../../services/masa/istemci';
import { sesCal, titret } from '../masa/ortak';
import { sadeAd } from '../masa/kabukOrtak';
import { useOyunAyar } from '../../oyunlar/ayarlar';
import MinikTahta from './MinikOyun';

export default function MinikMasa({ oda }: { oda: OdaGorunum }) {
  const g = oda.oyun?.tur === 'minik' ? (oda.oyun as MinikGorunum) : null;
  const adlar = useMemo(() => Object.fromEntries(oda.oyuncular.map((o) => [o.id, sadeAd(o.ad)])), [oda.oyuncular]);
  const ayar = useOyunAyar('minik');
  useEffect(() => masa.olayDinle((olaylar, yeni) => {
    for (const o of olaylar) {
      if (o.t === 'acildi') { const b = yeni.oyun as MinikGorunum; const k = b.kazanc?.[oda.ben] || 0; if (b.benim !== null) { sesCal(k ? 'kazan' : 'hata'); if (k) titret(20); } }
      else if (o.t === 'yeniSoru') sesCal('dagit');
    }
  }), [oda.ben]);
  if (!g) return null;
  return (
    <div className="mn-masa">
      <MinikTahta g={g} ben={oda.ben} gonder={(i) => { masa.hamle({ t: 'cevap', i }); titret(10); }} saat={masa.sunucuSaat} ad={(id) => adlar[id] || 'Oyuncu'}
        tekKisi={g.oyuncular.length === 1} sesliOku={ayar.sesliOku !== false} />
    </div>
  );
}
