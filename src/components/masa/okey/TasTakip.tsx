import React, { useMemo, useState } from 'react';
import { Eye, X } from 'lucide-react';
import type { OkeyGorunum, Renk } from '../../../services/masa/tipler';

/**
 * Taş takibi (Düz Okey / 101): masada görünen taşlardan (gösterge, atıklar, açılmış perler, kendi elin) her taşın
 * dışarıda kaç kopyası kaldığını gösterir. Yalnız herkesin görebildiği bilgiyi sayar; gizli taş açmaz.
 * Bir taşın iki kopyası da görünüyorsa beklemek boşunadır ("ölü taş").
 */
export default function TasTakip({ g, renkler }: { g: OkeyGorunum; renkler: readonly string[] }) {
  const [acik, setAcik] = useState(false);
  const { gorulen, elde } = useMemo(() => {
    const gorulen = new Map<number, number>();
    const elde = new Set<number>();
    const say = (s: number, r: Renk) => { if (s >= 1 && s <= 13) gorulen.set(s * 4 + r, (gorulen.get(s * 4 + r) ?? 0) + 1); };
    if (g.gosterge) say(g.gosterge.s, g.gosterge.r);
    for (const o of g.oyuncular) for (const t of o.atiklar ?? []) say(t.s, t.r);
    for (const p of g.perler) for (const t of p.taslar) say(t.s, t.r);
    for (const t of g.elim) { say(t.s, t.r); elde.add(t.s * 4 + t.r); }
    return { gorulen, elde };
  }, [g]);
  const olu = [...gorulen.values()].filter((n) => n >= 2).length;
  return (
    <div className={`om-takip${acik ? ' is-acik' : ''}`}>
      <button type="button" className="om-takip-dugme" onClick={() => setAcik((a) => !a)} aria-expanded={acik} title="Hangi taştan kaç tane dışarıda kaldı">
        {acik ? <X size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />} Taş takibi{olu ? ` · ${olu} ölü` : ''}
      </button>
      {acik && (
        <div className="om-takip-tablo" role="table" aria-label="Dışarıda kalan taşlar (her taştan 2 kopya)">
          {([0, 1, 2, 3] as Renk[]).map((r) => (
            <div key={r} className="om-takip-satir" role="row">
              {Array.from({ length: 13 }, (_, i) => {
                const s = i + 1, k = s * 4 + r;
                const kalan = Math.max(0, 2 - (gorulen.get(k) ?? 0));
                return (
                  <span key={s} role="cell" className={`om-takip-hucre k${kalan}${elde.has(k) ? ' is-elde' : ''}`} style={{ color: renkler[r] }}
                    aria-label={`${s}: ${kalan ? `${kalan} kopya dışarıda` : 'ikisi de görünüyor'}${elde.has(k) ? ', elinde var' : ''}`}>
                    {s}{kalan === 1 && <i aria-hidden="true">·</i>}
                  </span>
                );
              })}
            </div>
          ))}
          <p className="om-takip-not">Soluk: iki kopyası da görünüyor (beklemek boşuna) · nokta: biri görünüyor · çerçeve: elinde</p>
        </div>
      )}
    </div>
  );
}
