/**
 * Ebeveyn paneli (tuval: Ebeveyn.dc.html, tablet/TEbeveyn.dc.html). Yol: /ebeveyn
 * Ebeveyn: çocuk seçer, bugünkü ve haftalık süreyi görür, günlük sınır ve izinleri ayarlar.
 * Çocuk: kısa süreli bağlama kodu üretir, kendi kurallarını görür.
 */
import { KOD_UZUNLUK, kodTemiz } from '../services/hesap/ebeveynKod';
import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Link2, Plus, ShieldCheck, Unlink } from 'lucide-react';
import { ebeveyn, type Cocuk, type EbeveynAyar, type EbeveynDurum } from '../services/ebeveyn';
import { geri } from '../vitrin/yol';
import '../styles/arayuz/ebeveyn.css';

const SURELER: EbeveynAyar['gunlukDk'][] = [30, 60, 90, 120, 0];
const IZINLER: { k: Exclude<keyof EbeveynAyar, 'gunlukDk'>; ad: string; alt: string }[] = [
  { k: 'sohbet', ad: 'Sohbet', alt: 'Arkadaşlarıyla mesajlaşabilir' },
  { k: 'yabanciMasa', ad: 'Yabancılarla masa', alt: 'Arkadaşı olmayanların masasına katılabilir' },
  { k: 'kartOyunlari', ad: 'Kart oyunları', alt: 'Uno, Pişti, Batak, King…' },
  { k: 'geceKilidi', ad: 'Gece kilidi', alt: '22.00 ile 07.00 arası oyun kapalı' },
];
const GUNLER = ['Pz', 'Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct'];
const bas = (ad: string) => ad.slice(0, 1).toLocaleUpperCase('tr-TR');

export default function EbeveynSayfa() {
  const [d, setD] = useState<EbeveynDurum | null>(null);
  const [hata, setHata] = useState('');
  const [secili, setSecili] = useState<string | null>(null);
  const [ekle, setEkle] = useState(false);

  const yukle = useCallback(async () => {
    const r = await ebeveyn.durum();
    if (r.ok && r.data) { setD(r.data); setHata(''); setSecili((s) => s && r.data!.cocuklar.some((c) => c.kimlik === s) ? s : r.data!.cocuklar[0]?.kimlik || null); }
    else setHata(r.error || 'Ebeveyn bilgileri alınamadı.');
  }, []);
  useEffect(() => { void yukle(); }, [yukle]);

  const cocuk = d?.cocuklar.find((c) => c.kimlik === secili);
  return (
    <div className="eb">
      <header className="eb-bas">
        <button type="button" className="a-ikon" aria-label="Geri" onClick={() => geri('/ayarlar')}><ArrowLeft /></button>
        <h1>Ebeveyn paneli</h1>
      </header>
      {hata && <p className="eb-hata" role="alert">{hata}</p>}
      {!d ? !hata && <p className="eb-not">Yükleniyor…</p> : (
        <>
          {!!d.cocuklar.length && (
            <div className="eb-cocuklar" role="tablist" aria-label="Çocuk seç">
              {d.cocuklar.map((c) => (
                <button key={c.kimlik} type="button" role="tab" aria-selected={c.kimlik === secili} className="eb-cocuk-sec" onClick={() => { setSecili(c.kimlik); setEkle(false); }}>
                  <span className="a-avatar" style={{ background: c.renk, color: '#fff' }}>{bas(c.ad)}</span>{c.ad}
                </button>
              ))}
              <button type="button" className="eb-cocuk-sec is-ekle" aria-label="Çocuk hesabı bağla" aria-pressed={ekle} onClick={() => setEkle((x) => !x)}><Plus size={22} /></button>
            </div>
          )}
          <div className="eb-izgara">
            {cocuk && !ekle ? <CocukPanel key={cocuk.kimlik} c={cocuk} degisti={(yeni) => setD((x) => x && { ...x, cocuklar: x.cocuklar.map((k) => (k.kimlik === yeni.kimlik ? yeni : k)) })} cozuldu={() => void yukle()} />
              : <Bagla tamam={() => { setEkle(false); void yukle(); }} />}
            <BenimTarafim d={d} cozuldu={() => void yukle()} />
          </div>
        </>
      )}
    </div>
  );
}

function CocukPanel({ c, degisti, cozuldu }: { c: Cocuk; degisti: (c: Cocuk) => void; cozuldu: () => void }) {
  const [hata, setHata] = useState('');
  const [onay, setOnay] = useState(false);
  const ayarla = async (p: Partial<EbeveynAyar>) => {
    const once = c;
    degisti({ ...c, ayar: { ...c.ayar, ...p } });
    const r = await ebeveyn.ayar(c.kimlik, p);
    if (r.ok && r.data) { degisti({ ...c, ayar: r.data.ayar }); setHata(''); } else { degisti(once); setHata(r.error || 'Ayar kaydedilemedi.'); }
  };
  const sinir = c.ayar.gunlukDk;
  const oran = sinir ? Math.min(1, c.bugunDk / sinir) : 0;
  const enCok = Math.max(30, ...c.hafta);
  const bugunGun = new Date().getDay();
  return (
    <>
      <section className="a-kart eb-kart eb-bugun">
        <div className="eb-satir-bas"><h2>Bugün</h2><span>{c.bugunDk} dk{sinir ? ` / ${sinir} dk` : ' · sınır yok'}</span></div>
        <div className="eb-cubuk" role="progressbar" aria-label="Bugünkü süre" aria-valuemin={0} aria-valuemax={sinir || 100} aria-valuenow={c.bugunDk}>
          <span className={oran >= 1 ? 'is-doldu' : ''} style={{ transform: `scaleX(${sinir ? oran : Math.min(1, c.bugunDk / 120)})` }} />
        </div>
        <div className="eb-hafta" aria-label="Son 7 gün">
          {c.hafta.map((dk, i) => (
            <div key={i} className={i === 6 ? 'is-bugun' : ''}>
              <span style={{ height: `${Math.max(4, (dk / enCok) * 64)}px` }} title={`${dk} dk`} />
              <small>{GUNLER[(bugunGun - 6 + i + 7) % 7]}</small>
            </div>
          ))}
        </div>
      </section>
      <section className="a-kart eb-kart">
        <h2>Günlük süre sınırı</h2>
        <div className="eb-sureler" role="radiogroup" aria-label="Günlük süre">
          {SURELER.map((s) => <button key={s} type="button" role="radio" aria-checked={sinir === s} className="a-cip" onClick={() => void ayarla({ gunlukDk: s })}>{s ? `${s} dk` : 'Sınırsız'}</button>)}
        </div>
        <p className="eb-not-kucuk">Süre dolunca oyun nazikçe biter; açık masadaki el bitene kadar beklenir.</p>
      </section>
      <section className="a-kart eb-kart eb-izinler">
        <h2>İzinler</h2>
        {IZINLER.map((t) => (
          <label key={t.k} className="eb-izin">
            <span><b>{t.ad}</b><small>{t.alt}</small></span>
            <input type="checkbox" role="switch" className="a-anahtar" checked={c.ayar[t.k]} onChange={(e) => void ayarla({ [t.k]: e.target.checked })} />
          </label>
        ))}
        {hata && <p className="eb-hata" role="alert">{hata}</p>}
      </section>
      <div className="eb-coz">
        {onay ? <><span>{c.ad} ile bağ kaldırılsın mı?</span><button type="button" className="a-dugme" onClick={() => setOnay(false)}>Vazgeç</button><button type="button" className="a-dugme eb-tehlike" onClick={() => void ebeveyn.coz(c.kimlik).then(cozuldu)}>Bağı kaldır</button></>
          : <button type="button" className="a-dugme" onClick={() => setOnay(true)}><Unlink size={18} aria-hidden="true" /> Bağı kaldır</button>}
      </div>
    </>
  );
}

/** Ebeveyn: çocuğun ürettiği 8 karakterli kodu girer */
function Bagla({ tamam }: { tamam: () => void }) {
  const [kod, setKod] = useState('');
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const gonder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (kod.length !== KOD_UZUNLUK) return;
    setBekle(true); setHata('');
    const r = await ebeveyn.bagla(kod);
    setBekle(false);
    if (r.ok) { setKod(''); tamam(); } else setHata(r.error || 'Kod geçersiz ya da süresi dolmuş.');
  };
  return (
    <section className="a-kahraman eb-bagla">
      <ShieldCheck size={28} aria-hidden="true" />
      <h2>Çocuğunun hesabını bağla</h2>
      <ol>
        <li>Çocuğunun cihazında bu sayfayı aç.</li>
        <li><b>Ebeveynime bağlan</b> ile 8 karakterli kod üret.</li>
        <li>Kodu buraya yaz. Kod 10 dakika geçerli.</li>
      </ol>
      <form onSubmit={gonder} className="eb-kod-form">
        <input autoCapitalize="characters" autoComplete="one-time-code" spellCheck={false} aria-label="Bağlama kodu (8 karakter)" placeholder="ABCD2345" value={kod} onChange={(e) => setKod(kodTemiz(e.target.value))} />
        <button type="submit" className="a-dugme is-ana" disabled={kod.length !== KOD_UZUNLUK || bekle}>{bekle ? 'Bağlanıyor…' : 'Bağla'}</button>
      </form>
      {hata && <p className="eb-hata" role="alert">{hata}</p>}
    </section>
  );
}

/** Çocuk tarafı: kod üret, ebeveynlerini ve kurallarını gör */
function BenimTarafim({ d, cozuldu }: { d: EbeveynDurum; cozuldu: () => void }) {
  const [kod, setKod] = useState<{ kod: string; bitis: number } | null>(null);
  const [hata, setHata] = useState('');
  const [simdi, setSimdi] = useState(Date.now());
  useEffect(() => { if (!kod) return; const t = setInterval(() => setSimdi(Date.now()), 1000); return () => clearInterval(t); }, [kod]);
  const kalan = kod ? Math.min(600, Math.max(0, Math.round((kod.bitis - simdi) / 1000))) : 0;
  const uret = async () => { const r = await ebeveyn.kodUret(); if (r.ok && r.data) { setKod(r.data); setHata(''); } else setHata(r.error || 'Kod üretilemedi.'); };
  const a = d.benimAyarim;
  return (
    <section className="a-kart eb-kart eb-ben">
      <h2><Link2 size={18} aria-hidden="true" /> Ebeveynime bağlan</h2>
      {d.ebeveynler.length > 0 && (
        <ul className="eb-ebeveynler">
          {d.ebeveynler.map((e) => (
            <li key={e.kimlik}><span className="a-avatar" style={{ background: e.renk, color: '#fff' }}>{bas(e.ad)}</span><b>{e.ad}</b>
              <button type="button" className="a-dugme eb-kucuk" onClick={() => void ebeveyn.coz(e.kimlik).then(cozuldu)}>Kaldır</button></li>
          ))}
        </ul>
      )}
      {a && <p className="eb-kurallar">Bugün {d.bugunDk} dk oynadın{a.gunlukDk ? `, sınırın ${a.gunlukDk} dk` : ''}.{!a.sohbet && ' Sohbet kapalı.'}{a.geceKilidi && ' Gece kilidi açık.'}</p>}
      {kod && kalan > 0 ? (
        <div className="eb-kod" aria-live="polite">
          <span className="eb-kod-rakam">{kod.kod.split('').map((r, i) => <b key={i}>{r}</b>)}</span>
          <small>Ebeveynine göster · {Math.floor(kalan / 60)}:{String(kalan % 60).padStart(2, '0')} kaldı</small>
        </div>
      ) : <button type="button" className="a-dugme" onClick={() => void uret()}>Bağlama kodu üret</button>}
      {hata && <p className="eb-hata" role="alert">{hata}</p>}
    </section>
  );
}
