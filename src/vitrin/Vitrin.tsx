/**
 * Vitrin: oyun menüsü görünümlü ana sayfa + oyun sayfası. Masa kabuğu (MasaView) oda yokken bunu çizer.
 * Yollar: `/` ana sayfa, `/oyun/:id` tanıtım + kurulum + ayarlar.
 */
import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { ArrowRight, BarChart3, BookOpen, Download, Sparkles, LogIn, Pause, Pencil, Play, RefreshCw, Search, Share, Users, WifiOff, X } from 'lucide-react';
import { safeJsonFetch } from '../services/api';
import { OYUN_ADI, type OdaOzet, type OyunTur } from '../services/masa/tipler';
import { sadeAd } from '../components/masa/kabukOrtak';
import type { KuralSekme } from '../components/masa/MasaKurallar';
import type { KurFn } from '../components/masa/OyunKurulum';
import { BULMACA_KARTLAR, KELIME_KARTLAR } from '../bulmaca/kayit';
import { KATEGORILER, ONE_CIKAN, OYUNLAR, oyunBul, type KategoriId, type OyunKarti } from './katalog';
import { HIZLI, type HizliSecim } from './KategoriSerit';
import OyunGorsel from './OyunGorsel';
import OyunSayfa from './OyunSayfa';
import Arkadaslar from '../hesap/Arkadaslar';
import AyarlarSayfa from '../hesap/AyarlarSayfa';
import Gecmis from '../hesap/Gecmis';
import { useNabiz, useProfil } from '../hesap/depo';
import { adr, bagTikla, git, useYol } from './yol';
import { useYukle, yukle } from './yukle';
import '../styles/vitrin.css';

const MinikSayfa = lazy(() => import('../components/minik/MinikSayfa'));
const BulmacaSayfa = lazy(() => import('../components/bulmaca/BulmacaSayfa'));

export interface VitrinOzellik {
  baglanti: string; ayrik: boolean; kalici: { mesaj: string; kod: string } | null;
  kur: KurFn; katil: (kod: string) => void; kurallarAc: (s?: KuralSekme) => void; istatAc: () => void;
}

/** Tek dokunuşla bota karşı: her oyunun en yaygın ayarı */
export const hizliBot: Record<OyunTur, number> = { yedili: 2, takim: 3, yuzbir: 3, uno: 3, go: 1, cizgi: 1, xox: 1, remi: 1, kastet: 3, duz: 3, pisti: 1, domino: 1, tabu: 0, cizbil: 0, bilgi: 3, harita: 2, yabanci: 0, isimsehir: 0, zincir: 0, tavla: 1, batak: 3, kelimezinciri: 2, kurtgecesi: 5, dortbagla: 1, mangala: 1, sayi: 1, king: 3, gozkarari: 2, dama: 1, satranc: 1, sessizsira: 1, frekans: 2, hikaye: 2, kilitli: 0, emoji: 3, yakin: 3, blof: 3, kelimeavi: 2, minik: 1 };

export default function Vitrin(p: VitrinOzellik) {
  const yol = useYol();
  const [bekle, setBekle] = useState(false);
  useEffect(() => { if (!bekle) return; const t = setTimeout(() => setBekle(false), 5000); return () => clearTimeout(t); }, [bekle]);
  useEffect(() => { if (p.kalici) setBekle(false); }, [p.kalici]);

  const kur: KurFn = (tur, n, ayar) => { setBekle(true); p.kur(tur, n, ayar); };
  const katil = (k: string) => { setBekle(true); p.katil(k); };

  const m = yol.match(/^\/oyun\/([a-z0-9]+)\/?$/);
  const oyun = m ? oyunBul(m[1]) : undefined;

  return (
    <div className="vt">
      {p.kalici && (
        <div className="vt-uyari is-hata" role="alert">
          <span>{p.kalici.kod === 'kimlik' ? 'Oturumun doğrulanamadı.' : p.kalici.mesaj}</span>
          {p.kalici.kod === 'kimlik' && <button type="button" className="vt-dugme is-ince" onClick={() => location.reload()}><RefreshCw size={16} /> Yenile</button>}
        </div>
      )}
      {!p.kalici && p.baglanti === 'koptu' && <div className="vt-uyari" role="status"><WifiOff size={16} /> Oyun sunucusuna yeniden bağlanılıyor…</div>}
      {/^\/(zeka|minik)(\/|$)/.test(yol) ? <Suspense fallback={<p className="vt-bos">Yükleniyor…</p>}><MinikSayfa yol={yol} /></Suspense>
        : /^\/(bulmaca|kelime)(\/|$)/.test(yol) ? <Suspense fallback={<p className="vt-bos">Yükleniyor…</p>}><BulmacaSayfa yol={yol} /></Suspense>
        : yol.startsWith('/arkadaslar') ? <Arkadaslar /> : yol.startsWith('/ayarlar') ? <AyarlarSayfa /> : yol.startsWith('/gecmis') ? <Gecmis />
        : oyun ? <OyunSayfa oyun={oyun} kur={kur} kurallarAc={p.kurallarAc} bekle={bekle} /> : <Ana {...p} kur={kur} katil={katil} bekle={bekle} />}
    </div>
  );
}

/* ------------------------------------------------------------------ ana sayfa ------------------------------------------------------------------ */

function Ana({ kur, katil, kurallarAc, istatAc, baglanti, ayrik, bekle }: VitrinOzellik & { bekle: boolean }) {
  const [kat, setKat] = useState<KategoriId | 'hepsi'>('hepsi');
  const [secim, setSecim] = useState<HizliSecim | null>(null);
  const [ara, setAra] = useState('');
  const [odalar, setOdalar] = useState<OdaOzet[] | null>(null);

  useEffect(() => {
    let canli = true;
    void safeJsonFetch<{ ogeler: OdaOzet[] }>('/api/masa/odalarim').then((r) => { if (canli) setOdalar(r.ok && Array.isArray(r.data?.ogeler) ? r.data!.ogeler : []); });
    return () => { canli = false; };
  }, []);

  const sorgu = ara.trim().toLocaleLowerCase('tr-TR');
  const liste = useMemo(() => OYUNLAR.filter((o) => (kat === 'hepsi' || o.kategori === kat) && (!secim || HIZLI[secim].suz(o)) && (!sorgu || `${o.ad} ${o.cumle}`.toLocaleLowerCase('tr-TR').includes(sorgu))), [kat, secim, sorgu]);
  const gruplar = KATEGORILER.map((k) => ({ k, oyunlar: liste.filter((o) => o.kategori === k.id) })).filter((g) => g.oyunlar.length);

  return (
    <>
      <section className="vt-ust">
        <OneCikan kur={kur} bekle={bekle} />
        <aside className="vt-yan">
          <Profil />
          <KodKatil katil={katil} bekle={bekle} />
          <div className="vt-yan-dugmeler">
            <a href={adr('/gecmis')} onClick={bagTikla} className="vt-dugme is-ince"><BarChart3 size={16} /> Geçmiş</a>
            <button type="button" className="vt-dugme is-ince" onClick={() => kurallarAc()}><BookOpen size={16} /> Kurallar</button>
          </div>
        </aside>
      </section>

      {!!odalar?.length && (
        <section className="vt-bolum" aria-labelledby="vt-yarim">
          <h2 id="vt-yarim" className="vt-baslik"><Pause size={18} /> Yarım kalanlar</h2>
          <ul className="vt-yarim">
            {odalar.map((o) => (
              <li key={o.kod}>
                <span className="vt-yarim-resim"><OyunGorsel oyun={oyunBul(o.tur)!} /></span>
                <span className="vt-yarim-metin">
                  <b>{OYUN_ADI[o.tur]} <code>{o.kod}</code></b>
                  <small>{o.asama === 'lobi' ? 'Lobide' : `${o.elNo}. el`} · {o.oyuncular.map(sadeAd).join(', ') || 'Boş masa'}</small>
                </span>
                <button type="button" className="vt-dugme is-ana is-ince" disabled={bekle} onClick={() => katil(o.kod)}>Devam</button>
              </li>
            ))}
          </ul>
        </section>
      )}



      <section className="vt-bolum" aria-labelledby="vt-ne">
        <h2 id="vt-ne" className="vt-baslik"><Sparkles size={18} /> Ne oynasak?</h2>
        <div className="vt-hizli" role="group" aria-label="Hızlı seçim">
          {(Object.keys(HIZLI) as HizliSecim[]).map((h) => {
            const H = HIZLI[h];
            return (
              <button key={h} type="button" aria-pressed={secim === h} className={`vt-hizli-kart${secim === h ? ' is-on' : ''}`} style={{ '--k': H.renk } as React.CSSProperties}
                onClick={() => { setSecim(secim === h ? null : h); setKat('hepsi'); requestAnimationFrame(() => document.getElementById('vt-oyunlar')?.scrollIntoView({ behavior: 'smooth', block: 'start' })); }}>
                <H.ikon size={22} aria-hidden="true" /><b>{H.ad}</b><small>{OYUNLAR.filter((o) => o.tur && H.suz(o)).length} oyun</small>
              </button>
            );
          })}
        </div>
      </section>

      <section className="vt-bulmaca is-kelime" aria-labelledby="vt-kelime-b">
        <header>
          <h2 id="vt-kelime-b">Kelime Oyunları</h2>
          <p>Harf çarkı ve kelime avı: her birinde 600 seviye, ilkokuldan liseye.</p>
          <a className="vt-dugme" href={adr('/kelime')} onClick={bagTikla}>Tümü <ArrowRight size={16} /></a>
        </header>
        <div className="vt-bulmaca-serit">
          {KELIME_KARTLAR.map((b) => (
            <a key={b.id} href={adr(`/kelime/${b.id}`)} onClick={bagTikla} className="vt-bulmaca-kart" style={{ '--r': b.renk } as React.CSSProperties}>
              <span aria-hidden="true">{b.simge}</span><b>{b.ad}</b><small>600 seviye</small>
            </a>
          ))}
        </div>
      </section>

      <section className="vt-bulmaca" aria-labelledby="vt-bulmaca-b">
        <header>
          <h2 id="vt-bulmaca-b">Bulmacalar</h2>
          <p>İlkokuldan liseye {BULMACA_KARTLAR.length} tür, her birinde 90 seviye ve günlük mücadele.</p>
          <a className="vt-dugme" href={adr('/bulmaca')} onClick={bagTikla}>Tümü <ArrowRight size={16} /></a>
        </header>
        <div className="vt-bulmaca-serit">
          {BULMACA_KARTLAR.map((b) => (
            <a key={b.id} href={adr(`/bulmaca/${b.id}`)} onClick={bagTikla} className="vt-bulmaca-kart" style={{ '--r': b.renk } as React.CSSProperties}>
              <span aria-hidden="true">{b.simge}</span><b>{b.ad}</b><small>{b.beceri}</small>
            </a>
          ))}
        </div>
      </section>

      <nav className="vt-suzgec" id="vt-oyunlar" aria-label="Kategoriler">
        <div className="vt-sekmeler" role="tablist">
          <button type="button" role="tab" aria-selected={kat === 'hepsi'} className={kat === 'hepsi' ? 'is-on' : ''} onClick={() => setKat('hepsi')}>Tümü</button>
          {KATEGORILER.map((k) => (
            <button key={k.id} type="button" role="tab" aria-selected={kat === k.id} className={kat === k.id ? 'is-on' : ''} style={{ '--k': k.renk } as React.CSSProperties} onClick={() => setKat(k.id)}>
              <i aria-hidden="true" />{k.ad}
            </button>
          ))}
        </div>
        <label className="vt-ara">
          <Search size={16} aria-hidden="true" />
          <input type="search" placeholder="Oyun ara" value={ara} onChange={(e) => setAra(e.target.value)} aria-label="Oyun ara" />
          {ara && <button type="button" aria-label="Aramayı temizle" onClick={() => setAra('')}><X size={14} /></button>}
        </label>
      </nav>

      {gruplar.map(({ k, oyunlar }) => (
        <section key={k.id} className="vt-bolum" aria-labelledby={`vt-k-${k.id}`}>
          <header className="vt-bolum-bas">
            <h2 id={`vt-k-${k.id}`} className="vt-baslik"><i className="vt-nokta" style={{ background: k.renk }} aria-hidden="true" />{k.ad}</h2>
            <span>{k.alt}</span>
          </header>
          <div className="vt-izgara">{oyunlar.map((o) => <Kart key={o.id} oyun={o} />)}</div>
        </section>
      ))}
      {secim && <p className="vt-secim-not">“{HIZLI[secim].ad}” seçimine uyan oyunlar gösteriliyor. <button type="button" className="mk-baglanti" onClick={() => setSecim(null)}>Hepsini göster</button></p>}
      {!gruplar.length && <p className="vt-bos">{ara ? `“${ara}” için oyun bulunamadı.` : 'Bu seçime uyan oyun yok.'}</p>}
      <YukleSerit />
    </>
  );
}

function Kart({ oyun }: { oyun: OyunKarti }) {
  const acik = !!oyun.tur;
  return (
    <a href={adr(`/oyun/${oyun.id}`)} onClick={bagTikla} className={`vt-kart${acik ? '' : ' is-yakinda'}`} style={{ '--r': oyun.renk } as React.CSSProperties}>
      <span className="vt-kart-sahne"><OyunGorsel oyun={oyun} />{!acik && <em className="vt-rozet">Yakında</em>}{acik && oyun.etiket?.[0] && <em className="vt-rozet is-acik">{oyun.etiket[0]}</em>}</span>
      <span className="vt-kart-metin">
        <b>{oyun.ad}</b>
        <small><Users size={13} aria-hidden="true" /> {oyun.oyuncu}{oyun.sure && <> · {oyun.sure}</>}</small>
      </span>
    </a>
  );
}

/** Öne çıkan oyunlar: büyük sahne + sekmeler; "Hızlı oyna" bota karşı varsayılan ayarla hemen başlatır */
function OneCikan({ kur, bekle }: { kur: KurFn; bekle: boolean }) {
  const [i, setI] = useState(0);
  const [durdu, setDurdu] = useState(false);
  useEffect(() => {
    if (durdu || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % ONE_CIKAN.length), 7000);
    return () => clearInterval(t);
  }, [durdu]);
  const o = oyunBul(ONE_CIKAN[i])!;
  const tur = o.tur!;
  return (
    <section className="vt-one" style={{ '--r': o.renk } as React.CSSProperties} aria-roledescription="öne çıkanlar" onPointerEnter={() => setDurdu(true)} onFocus={() => setDurdu(true)}>
      <div className="vt-one-sahne" key={o.id}><OyunGorsel oyun={o} /></div>
      <div className="vt-one-metin">
        <span className="vt-ust-yazi">Öne çıkan</span>
        <h1>{o.ad}</h1>
        <p>{o.cumle}</p>
        <div className="vt-one-dugmeler">
          <button type="button" className="vt-dugme is-ana" disabled={bekle} onClick={() => kur(tur, hizliBot[tur], { elSayisi: 3, asistan: true, unoMod: 'klasik', tasSayisi: 7 })}>
            <Play size={18} fill="currentColor" /> Hızlı oyna
          </button>
          <a className="vt-dugme" href={adr(`/oyun/${o.id}`)} onClick={bagTikla}>Arkadaşla / ayarlar <ArrowRight size={16} /></a>
        </div>
      </div>
      <div className="vt-one-noktalar" role="tablist" aria-label="Öne çıkan oyun">
        {ONE_CIKAN.map((t, k) => (
          <button key={t} type="button" role="tab" aria-selected={k === i} aria-label={OYUN_ADI[t]} className={k === i ? 'is-on' : ''} onClick={() => { setI(k); setDurdu(true); }} />
        ))}
      </div>
    </section>
  );
}

function Profil() {
  const profil = useProfil();
  const { cevrimiciArkadas } = useNabiz();
  return (
    <a href={adr('/ayarlar')} onClick={bagTikla} className="vt-kutu vt-profil">
      <span className="vt-avatar" style={{ background: profil?.renk }} aria-hidden="true">{(profil?.ad || '?').slice(0, 1).toLocaleUpperCase('tr-TR')}</span>
      <span className="vt-profil-ad"><small>Masadaki adın</small><b>{profil?.ad || '…'}</b></span>
      <Pencil size={16} aria-hidden="true" />
      {profil && <span className="vt-profil-kod" title="Arkadaş kodun">Kod <b>{profil.arkadasKodu}</b>{cevrimiciArkadas > 0 && <> · <i className="hs-nokta" /> {cevrimiciArkadas} arkadaş çevrimiçi</>}</span>}
    </a>
  );
}

function KodKatil({ katil, bekle }: { katil: (k: string) => void; bekle: boolean }) {
  const [kod, setKod] = useState('');
  return (
    <form className="vt-kutu vt-kod" onSubmit={(e) => { e.preventDefault(); if (kod.length === 5) katil(kod); }}>
      <label htmlFor="vt-kod"><LogIn size={16} aria-hidden="true" /> Kodla katıl</label>
      <div>
        <input id="vt-kod" className="vt-giris vt-kod-giris" value={kod} placeholder="ABC12" maxLength={5} autoComplete="off" spellCheck={false} autoCapitalize="characters"
          onChange={(e) => setKod(e.target.value.toLocaleUpperCase('en-US').replace(/[^A-Z0-9]/g, '').slice(0, 5))} />
        <button type="submit" className="vt-dugme is-ana is-ince" disabled={kod.length !== 5 || bekle}>Katıl</button>
      </div>
    </form>
  );
}

function YukleSerit() {
  const d = useYukle();
  const [ios, setIos] = useState(false);
  if (d === 'kurulu' || d === 'yok') return null;
  return (
    <section className="vt-kutu vt-yukle">
      <Download size={22} aria-hidden="true" />
      <span><b>Uygulama olarak yükle</b><small>Ana ekrandan tek dokunuşla aç; daha hızlı açılır.</small></span>
      {d === 'hazir' ? <button type="button" className="vt-dugme is-ana is-ince" onClick={() => void yukle()}>Yükle</button>
        : <button type="button" className="vt-dugme is-ince" onClick={() => setIos((x) => !x)}>Nasıl?</button>}
      {ios && <p className="vt-yukle-ios">Safari’de <Share size={14} aria-label="Paylaş" /> simgesine dokun, ardından <b>Ana Ekrana Ekle</b>’yi seç.</p>}
    </section>
  );
}

export { git };
