/** Lobi (tuval: Main.dc.html / tablet/TLobi.dc.html). Açık ve Klasik temada aynı yapı; renkler --a-* jetonlarından. */
import React, { useEffect, useMemo, useState } from 'react';
import { Download, LogIn, Play, Search, Share, X } from 'lucide-react';
import { safeJsonFetch } from '../services/api';
import { OYUN_ADI, type OdaOzet } from '../services/masa/tipler';
import { sadeAd } from '../components/masa/kabukOrtak';
import type { KurFn } from '../components/masa/OyunKurulum';
import { BULMACA_KARTLAR, KELIME_KARTLAR } from '../bulmaca/kayit';
import { KATEGORILER, ONE_CIKAN, OYUNLAR, oyunBul, type KategoriId, type OyunKarti } from './katalog';
import OyunGorsel from './OyunGorsel';
import { useNabiz, useProfil } from '../hesap/depo';
import { adr, bagTikla } from './yol';
import { useYukle, yukle } from './yukle';
import { hizliBot } from './Vitrin';
import '../styles/arayuz/lobi.css';

/** Ateş ve Su ilerlemesi masaya değil oyuncuya bağlıdır: yarım kalan masaların yalnız en yenisi "Devam" olarak görünür
 * (eski oturumların masaları listeyi doldurmasın, K1 #14). Öbür oyunlar olduğu gibi. */
function tekMacera(odalar: OdaOzet[]): OdaOzet[] {
  const enYeni = odalar.filter((o) => o.tur === 'atessu').reduce<OdaOzet | null>((a, o) => (!a || o.guncel > a.guncel ? o : a), null);
  return odalar.filter((o) => o.tur !== 'atessu' || o === enYeni);
}

const katAdi = (id: KategoriId) => KATEGORILER.find((k) => k.id === id)?.ad || '';

export default function Lobi({ kur, katil, bekle, katalog = false }: { kur: KurFn; katil: (k: string) => void; bekle: boolean; katalog?: boolean }) {
  const [kat, setKat] = useState<KategoriId | 'hepsi'>('hepsi');
  const [ara, setAra] = useState('');
  const [odalar, setOdalar] = useState<OdaOzet[]>([]);

  useEffect(() => {
    let canli = true;
    void safeJsonFetch<{ ogeler: OdaOzet[] }>('/api/masa/odalarim').then((r) => { if (canli && r.ok && Array.isArray(r.data?.ogeler)) setOdalar(tekMacera(r.data!.ogeler)); });
    return () => { canli = false; };
  }, []);

  const [hepsiAcik, setHepsiAcik] = useState(false);
  const sorgu = ara.trim().toLocaleLowerCase('tr-TR');
  const liste = useMemo(() => OYUNLAR.filter((o) => (kat === 'hepsi' || o.kategori === kat) && (!sorgu || `${o.ad} ${o.cumle}`.toLocaleLowerCase('tr-TR').includes(sorgu))), [kat, sorgu]);

  return (
    <div className="lb">
      {katalog ? <header className="lb-sayfa-bas"><h1>Tüm oyunlar</h1><p>{OYUNLAR.filter((o) => o.tur).length} oyun, {KATEGORILER.length} kategori. Bota karşı ya da arkadaşlarınla.</p></header> : <>
      <Selam />
      <div className="lb-ust">
        <Kahraman kur={kur} bekle={bekle} />
        <div className="lb-ust-yan">
          <KodKatil katil={katil} bekle={bekle} />
          {!!odalar.length && (
            <section className="a-kart lb-yarim" aria-labelledby="lb-yarim">
              <h2 id="lb-yarim" className="a-etiket">Yarım kalanlar</h2>
              {(hepsiAcik ? odalar : odalar.slice(0, 3)).map((o) => {
                const oy = oyunBul(o.tur);
                return (
                  <div key={o.kod} className="a-satir" data-kat={oy?.kategori}>
                    <span className="lb-mini-resim">{oy && <OyunGorsel oyun={oy} />}</span>
                    <span className="a-esnek"><b>{OYUN_ADI[o.tur]}</b> <code className="lb-kod">{o.kod}</code><small className="lb-alt">{o.asama === 'lobi' ? 'Lobide' : o.tur === 'atessu' ? 'Macera sürüyor' : `${o.elNo}. el`} · {o.oyuncular.map(sadeAd).join(', ') || 'Boş masa'}</small></span>
                    <button type="button" className="a-dugme is-ana lb-kucuk" disabled={bekle} onClick={() => katil(o.kod)}>Devam</button>
                  </div>
                );
              })}
              {odalar.length > 3 && <button type="button" className="lb-daha" aria-expanded={hepsiAcik} onClick={() => setHepsiAcik((x) => !x)}>{hepsiAcik ? 'Daha az göster' : `${odalar.length - 3} masa daha`}</button>}
            </section>
          )}
        </div>
      </div>

      <section className="lb-bolum" aria-labelledby="lb-bulmaca">
        <header className="lb-bolum-bas"><h2 id="lb-bulmaca">Bulmaca ve kelime</h2><a href={adr('/bulmaca')} onClick={bagTikla}>Tümü</a></header>
        <div className="lb-serit">
          {[...KELIME_KARTLAR.map((b) => ({ ...b, yol: `/kelime/${b.id}`, alt: '600 seviye' })), ...BULMACA_KARTLAR.map((b) => ({ ...b, yol: `/bulmaca/${b.id}`, alt: b.beceri }))].map((b) => (
            <a key={b.yol} href={adr(b.yol)} onClick={bagTikla} className="lb-bulmaca" style={{ '--r': b.renk } as React.CSSProperties}>
              <span className="lb-bulmaca-simge" aria-hidden="true">{b.simge}</span><b>{b.ad}</b><small>{b.alt}</small>
            </a>
          ))}
        </div>
      </section>
      </>}

      <section className="lb-bolum" aria-labelledby="lb-oyunlar">
        <header className="lb-bolum-bas"><h2 id="lb-oyunlar">{katalog ? 'Ara ve süz' : 'Oyunlar'}</h2><span className="lb-sayi">{liste.length} oyun</span></header>
        <label className="lb-ara">
          <Search size={18} aria-hidden="true" />
          <input type="search" placeholder="Oyun ara" value={ara} onChange={(e) => setAra(e.target.value)} aria-label="Oyun ara" />
          {ara && <button type="button" className="lb-ara-sil" aria-label="Aramayı temizle" onClick={() => setAra('')}><X size={16} /></button>}
        </label>
        <div className="lb-cipler" role="tablist" aria-label="Kategoriler">
          <button type="button" role="tab" className="a-cip" aria-selected={kat === 'hepsi'} onClick={() => setKat('hepsi')}>Tümü</button>
          {KATEGORILER.map((k) => <button key={k.id} type="button" role="tab" className="a-cip" aria-selected={kat === k.id} onClick={() => setKat(k.id)}>{k.ad}</button>)}
        </div>
        {liste.length ? <div className="lb-izgara">{liste.map((o) => <Kart key={o.id} oyun={o} />)}</div>
          : <p className="lb-bos">{ara ? `“${ara}” için oyun bulunamadı.` : 'Bu kategoride oyun yok.'}</p>}
      </section>
      {!katalog && <YukleSerit />}
    </div>
  );
}

function Selam() {
  const profil = useProfil();
  const { cevrimiciArkadas } = useNabiz();
  return (
    <header className="lb-selam">
      <a href={adr('/ayarlar')} onClick={bagTikla} className="a-avatar lb-avatar" style={{ background: profil?.renk, color: '#fff' }} aria-label="Profil ve ayarlar">{(profil?.ad || '?').slice(0, 1).toLocaleUpperCase('tr-TR')}</a>
      <span className="lb-selam-metin">
        <small>{cevrimiciArkadas > 0 ? `${cevrimiciArkadas} arkadaşın çevrim içi` : 'Hoş geldin'}</small>
        <b>Merhaba, {profil?.ad || 'oyuncu'}</b>
      </span>
    </header>
  );
}

function Kahraman({ kur, bekle }: { kur: KurFn; bekle: boolean }) {
  const [i, setI] = useState(0);
  const o = oyunBul(ONE_CIKAN[i])!;
  const tur = o.tur!;
  return (
    <section className="a-kahraman lb-kahraman" data-kat={o.kategori} aria-labelledby="lb-hizli">
      <div className="lb-kahraman-metin">
        <span className="lb-kat-cip">{katAdi(o.kategori)}</span>
        <h1 id="lb-hizli">Hızlı oyun: {o.ad}</h1>
        <p>{o.cumle}</p>
        <div className="lb-kahraman-dugmeler">
          <button type="button" className="a-dugme is-ana" disabled={bekle} onClick={() => kur(tur, hizliBot[tur], { elSayisi: 3, asistan: true, unoMod: 'klasik', tasSayisi: 7 })}>
            <Play size={18} fill="currentColor" aria-hidden="true" /> {bekle ? 'Masa kuruluyor…' : 'Hemen oyna'}
          </button>
          <a className="a-dugme lb-ikincil" href={adr(`/oyun/${o.id}`)} onClick={bagTikla}>Arkadaşla</a>
        </div>
      </div>
      <div className="lb-kahraman-resim"><OyunGorsel oyun={o} /></div>
      <div className="lb-noktalar" role="tablist" aria-label="Öne çıkan oyun">
        {ONE_CIKAN.map((t, k) => <button key={t} type="button" role="tab" aria-selected={k === i} aria-label={OYUN_ADI[t]} onClick={() => setI(k)} />)}
      </div>
    </section>
  );
}

function Kart({ oyun }: { oyun: OyunKarti }) {
  const acik = !!oyun.tur;
  return (
    <a href={adr(`/oyun/${oyun.id}`)} onClick={bagTikla} className={`lb-kart${acik ? '' : ' is-yakinda'}`} data-kat={oyun.kategori}>
      <span className="lb-kart-resim"><OyunGorsel oyun={oyun} /></span>
      <b>{oyun.ad}</b>
      <small>{oyun.oyuncu}{oyun.sure && ` · ${oyun.sure}`}</small>
      {!acik ? <em className="a-rozet lb-kart-rozet">Yakında</em> : oyun.etiket?.[0] && <em className="a-rozet lb-kart-rozet">{oyun.etiket[0]}</em>}
    </a>
  );
}

function KodKatil({ katil, bekle }: { katil: (k: string) => void; bekle: boolean }) {
  const [kod, setKod] = useState('');
  return (
    <form className="a-kart lb-kod" onSubmit={(e) => { e.preventDefault(); if (kod.length === 5) katil(kod); }}>
      <label htmlFor="lb-kod" className="a-etiket"><LogIn size={14} aria-hidden="true" /> Kodla masaya katıl</label>
      <div className="lb-kod-satir">
        <input id="lb-kod" value={kod} placeholder="ABC12" maxLength={5} autoComplete="off" spellCheck={false} autoCapitalize="characters"
          onChange={(e) => setKod(e.target.value.toLocaleUpperCase('en-US').replace(/[^A-Z0-9]/g, '').slice(0, 5))} />
        <button type="submit" className="a-dugme is-ana" disabled={kod.length !== 5 || bekle}>Katıl</button>
      </div>
    </form>
  );
}

function YukleSerit() {
  const d = useYukle();
  const [ios, setIos] = useState(false);
  if (d === 'kurulu' || d === 'yok') return null;
  return (
    <section className="a-kart lb-yukle">
      <Download size={22} aria-hidden="true" />
      <span className="a-esnek"><b>Uygulama olarak yükle</b><small className="lb-alt">Ana ekrandan tek dokunuşla aç.</small></span>
      {d === 'hazir' ? <button type="button" className="a-dugme is-ana lb-kucuk" onClick={() => void yukle()}>Yükle</button>
        : <button type="button" className="a-dugme lb-kucuk" onClick={() => setIos((x) => !x)}>Nasıl?</button>}
      {ios && <p className="lb-yukle-ios">Safari’de <Share size={14} aria-label="Paylaş" /> simgesine dokun, ardından <b>Ana Ekrana Ekle</b>’yi seç.</p>}
    </section>
  );
}
