/** Oyun sayfasındaki tema seçici: kişisel temalar seçilir (hesaba yazılır), masa temaları lobide, plandakiler "Yakında". */
import React from 'react';
import { Check, Lock } from 'lucide-react';
import { profilOku } from '../services/auth';
import { ayarKaydet } from '../hesap/depo';
import { oturumUygula } from '../services/auth';
import { temalar, useOyunTema } from './tema';

export default function TemaSecici({ oyun }: { oyun: string }) {
  const liste = temalar(oyun);
  const secili = useOyunTema(oyun);
  if (!liste.length) return null;
  const sec = (id: string) => {
    const p = profilOku(); if (!p) return;
    const tema = { ...((p.ayarlar.tema as Record<string, string>) || {}), [oyun]: id };
    oturumUygula({ profil: { ...p, ayarlar: { ...p.ayarlar, tema } } }); // hemen uygula
    ayarKaydet({ tema });
  };
  return (
    <div className="ts">
      <div className="ts-izgara" role="radiogroup" aria-label="Tema">
        {liste.map((t) => {
          const kisisel = t.durum === 'hazir' && !t.masa;
          const on = kisisel && secili === t.id;
          return (
            <button key={t.id} type="button" role="radio" aria-checked={on} disabled={!kisisel} className={`ts-tema${on ? ' is-on' : ''}${t.durum === 'plan' ? ' is-plan' : ''}`} onClick={() => sec(t.id)}>
              <span className="ts-onizleme" style={{ '--t1': t.renkler[0], '--t2': t.renkler[1], '--t3': t.renkler[2] } as React.CSSProperties} aria-hidden="true"><i /><i /><i /></span>
              <b>{t.ad}{on && <Check size={14} />}</b>
              <small>{t.aciklama}</small>
              {t.durum === 'plan' ? <em>Yakında</em> : t.masa ? <em><Lock size={11} /> Lobide seçilir</em> : null}
            </button>
          );
        })}
      </div>
      <small className="vt-ayar-not">Kişisel tema yalnız senin ekranını değiştirir. Masa temasını kurucu lobide seçer; herkes aynı desteyi görür.</small>
    </div>
  );
}
