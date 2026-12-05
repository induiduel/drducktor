/** Oyun sayfası: tanıtım (sahne + bilgi), Oyna (kurulum), Ayarlar (cihaz tercihleri), Kurallar. */
import React, { useState } from 'react';
import { ArrowLeft, BookOpen, Clock, Play, Settings2, Users } from 'lucide-react';
import OyunKurulum, { type KurFn } from '../components/masa/OyunKurulum';
import type { KuralSekme } from '../components/masa/MasaKurallar';
import { CihazAyarlari } from '../hesap/AyarlarSayfa';
import TemaSecici from '../temalar/TemaSecici';
import { temalar } from '../temalar/tema';
import { KATEGORILER, OYUNLAR, type OyunKarti } from './katalog';
import OyunGorsel from './OyunGorsel';
import Tanitim from './tanitim/Tanitim';
import AtesSuAcici from './AtesSuAcici';
import { adr, bagTikla, geri } from './yol';

export default function OyunSayfa({ oyun, kur, kurallarAc, bekle }: { oyun: OyunKarti; kur: KurFn; kurallarAc: (s?: KuralSekme) => void; bekle: boolean }) {
  const [sekme, setSekme] = useState<'oyna' | 'ayar'>('oyna');
  const kat = KATEGORILER.find((k) => k.id === oyun.kategori)!;
  const benzer = OYUNLAR.filter((o) => o.kategori === oyun.kategori && o.id !== oyun.id).slice(0, 4);

  // Ateş ve Su kendi tam ekran açılış menüsüyle gelir (tanıtım sayfası arada görünüp kaybolmaz)
  if (oyun.tur === 'atessu') return <AtesSuAcici kur={kur} bekle={bekle} kurallarAc={() => kurallarAc('atessu')} />;

  return (
    <article className="vt-sayfa" style={{ '--r': oyun.renk } as React.CSSProperties}>
      <button type="button" className="vt-geri" onClick={() => geri('/')}><ArrowLeft size={18} /> Oyunlar</button>
      <header className="vt-sayfa-bas">
        <div className="vt-sayfa-sahne" aria-hidden="true"><OyunGorsel oyun={oyun} /></div>
        <div className="vt-sayfa-bilgi">
          <h1>{oyun.ad}</h1>
          <p>{oyun.cumle}</p>
          <ul className="vt-meta">
            <li><Users size={14} aria-hidden="true" /> {oyun.oyuncu}</li>
            {oyun.sure && <li><Clock size={14} aria-hidden="true" /> {oyun.sure}</li>}
            <li className="vt-meta-kat" data-kat={kat.id}>{kat.ad}</li>
          </ul>
        </div>
      </header>

      {oyun.tur ? (
        <div className="vt-sayfa-govde">
          <div className="vt-sekmeler is-sayfa" role="tablist" aria-label={`${oyun.ad} sayfası`}>
            <button type="button" role="tab" aria-selected={sekme === 'oyna'} className={sekme === 'oyna' ? 'is-on' : ''} onClick={() => setSekme('oyna')}><Play size={15} /> Oyna</button>
            <button type="button" role="tab" aria-selected={sekme === 'ayar'} className={sekme === 'ayar' ? 'is-on' : ''} onClick={() => setSekme('ayar')}><Settings2 size={15} /> Ayarlar</button>
            <button type="button" role="tab" aria-selected={false} onClick={() => kurallarAc(oyun.tur)}><BookOpen size={15} /> Kurallar</button>
          </div>
          <div className="vt-panel">
            {/* Kurulum sekme değişince de yerinde kalır: seçimler sıfırlanmaz */}
            <div hidden={sekme !== 'oyna'}><OyunKurulum key={oyun.id} tur={oyun.tur} kur={kur} kurallarAc={kurallarAc} bekle={bekle} onAyar={oyun.ayar} /></div>
            {oyun.tur === 'minik' && sekme === 'oyna' && <p className="mk-alan-not"><a href={adr('/zeka')} onClick={bagTikla}>Tek başına çöz: deneme sınavları ve tüm sorular →</a></p>}
            {sekme === 'ayar' && <><h3 className="vt-panel-baslik">Tema</h3><TemaSecici oyun={oyun.id} /><h3 className="vt-panel-baslik">Bu oyunun ayarları</h3><CihazAyarlari oyun={oyun.id} /></>}
          </div>
        </div>
      ) : (
        <div className="vt-panel vt-yakinda">
          <b>Bu oyun hazırlanıyor.</b>
          <p>Kurallar, çok oyunculu masa ve temalar birlikte gelecek. Şimdilik aynı kategorideki oyunlara göz at.</p>
          {temalar(oyun.id).length > 0 && <><h3 className="vt-panel-baslik">Planlanan temalar</h3><TemaSecici oyun={oyun.id} /></>}
        </div>
      )}

      {oyun.tur && <Tanitim tur={oyun.tur} renk={oyun.renk} kurallarAc={() => kurallarAc(oyun.tur)} />}

      {!!benzer.length && (
        <section className="vt-bolum">
          <h2 className="vt-baslik is-kucuk">Benzer oyunlar</h2>
          <div className="vt-benzer">
            {benzer.map((o) => (
              <a key={o.id} href={adr(`/oyun/${o.id}`)} onClick={bagTikla} className={`vt-benzer-kart${o.tur ? '' : ' is-yakinda'}`} style={{ '--r': o.renk } as React.CSSProperties}>
                <span><OyunGorsel oyun={o} /></span><b>{o.ad}</b>
              </a>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}

