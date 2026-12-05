/**
 * Yönetim paneli (tuval: tablet/TAdmin.dc.html). Yol: /yonetim — yalnız YONETICI_KIMLIKLERI'ndeki hesaplar.
 * Bölümler: Genel bakış · Canlı · Performans · Etkinlik · Kullanıcılar · Masalar · Mesajlar · Site bayrakları · Site ayarları · Duyuru · Kayıt.
 * İzleme bölümleri (canlı/performans/etkinlik) yalnız SQLite sunucusunda vardır (sunucu/izleme.ts).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Activity, Ban, ChevronLeft, ChevronRight, Flag, Gauge, LayoutDashboard, Megaphone, MessageSquare, Radio, ScrollText, Search, Settings, Table2, Users } from 'lucide-react';
import { yonetim, yonetimEk, type Bayrak, type Kayit, type Ozet, type YKullanici, type YMasa } from '../services/ebeveyn';
import { zamanYaz } from '../hesap/UstCubuk';
import { AyarB, CanliB, EtkinlikB, KullaniciAyrintiB, MesajB, PerformansB } from './YonetimEk';
import '../styles/arayuz/yonetim.css';

type Bolum = 'ozet' | 'canli' | 'perf' | 'etkinlik' | 'kullanici' | 'masa' | 'mesaj' | 'bayrak' | 'ayar' | 'duyuru' | 'kayit';
const BOLUMLER: { id: Bolum; ad: string; Ikon: typeof Users }[] = [
  { id: 'ozet', ad: 'Genel bakış', Ikon: LayoutDashboard }, { id: 'canli', ad: 'Canlı', Ikon: Radio },
  { id: 'perf', ad: 'Performans', Ikon: Gauge }, { id: 'etkinlik', ad: 'Etkinlik', Ikon: Activity },
  { id: 'kullanici', ad: 'Kullanıcılar', Ikon: Users }, { id: 'masa', ad: 'Masalar', Ikon: Table2 },
  { id: 'mesaj', ad: 'Mesajlar', Ikon: MessageSquare }, { id: 'bayrak', ad: 'Site bayrakları', Ikon: Flag },
  { id: 'ayar', ad: 'Site ayarları', Ikon: Settings }, { id: 'duyuru', ad: 'Duyuru', Ikon: Megaphone },
  { id: 'kayit', ad: 'İşlem kaydı', Ikon: ScrollText },
];
export const sayi = (n: number) => n.toLocaleString('tr-TR');

export default function YonetimSayfa() {
  const [yetki, setYetki] = useState<boolean | null>(null);
  const [b, setBolum] = useState<Bolum>('ozet');
  const [secili, setSecili] = useState('');
  const setB = (x: Bolum) => { setBolum(x); setSecili(''); };
  const serit = useRef<HTMLElement>(null);
  const kaydir = (yon: number) => serit.current?.scrollBy({ left: yon * 300, behavior: 'smooth' });
  useEffect(() => { void yonetim.ben().then((r) => setYetki(!!(r.ok && r.data?.yonetici))); }, []);
  if (yetki === null) return <p className="yn-not">Yetki denetleniyor…</p>;
  if (!yetki) return <div className="a-kart yn-yasak" role="alert"><Ban size={28} aria-hidden="true" /><b>Bu sayfa yalnız yöneticiler için.</b><span>Hesabın yönetici listesinde değil.</span></div>;
  return (
    <div className="yn">
      <header className="yn-bas"><h1>Yönetim</h1><span className="a-rozet">Yönetici</span></header>
      <div className="yn-serit">
      <button type="button" className="yn-kaydir" aria-label="Sola kaydır" onClick={() => kaydir(-1)}><ChevronLeft size={18} aria-hidden="true" /></button>
      <nav ref={serit} className="yn-sekmeler" onWheel={(e) => { if (e.deltaY) e.currentTarget.scrollLeft += e.deltaY; }} role="tablist" aria-label="Yönetim bölümleri">
        {BOLUMLER.map(({ id, ad, Ikon }) => <button key={id} type="button" role="tab" aria-selected={b === id} onClick={() => setB(id)}><Ikon size={18} aria-hidden="true" />{ad}</button>)}
      </nav>
      <button type="button" className="yn-kaydir" aria-label="Sağa kaydır" onClick={() => kaydir(1)}><ChevronRight size={18} aria-hidden="true" /></button>
      </div>
      <div className="yn-icerik" role="tabpanel">
        {secili ? <KullaniciAyrintiB kimlik={secili} kapat={() => setSecili('')} />
          : b === 'ozet' ? <OzetB /> : b === 'canli' ? <CanliB sec={setSecili} /> : b === 'perf' ? <PerformansB /> : b === 'etkinlik' ? <EtkinlikB sec={setSecili} />
          : b === 'kullanici' ? <KullaniciB sec={setSecili} /> : b === 'masa' ? <MasaB /> : b === 'mesaj' ? <MesajB sec={setSecili} />
          : b === 'bayrak' ? <BayrakB /> : b === 'ayar' ? <AyarB /> : b === 'duyuru' ? <DuyuruB /> : <KayitB />}
      </div>
    </div>
  );
}

export function useVeri<T>(al: () => Promise<{ ok: boolean; data?: T; error?: string }>, ms = 0) {
  const [v, setV] = useState<T | null>(null);
  const [hata, setHata] = useState('');
  const yukle = useCallback(async () => { const r = await al(); if (r.ok && r.data) { setV(r.data); setHata(''); } else setHata(r.error || 'Veri alınamadı.'); }, [al]);
  useEffect(() => { void yukle(); if (!ms) return; const t = setInterval(() => void yukle(), ms); return () => clearInterval(t); }, [yukle, ms]);
  return { v, hata, yukle, setV };
}
export const Hata = ({ m }: { m: string }) => (m ? <p className="yn-hata" role="alert">{m}</p> : null);

function OzetB() {
  const { v, hata } = useVeri<Ozet>(yonetim.ozet, 30_000);
  if (!v) return hata ? <Hata m={hata} /> : <p className="yn-not">Yükleniyor…</p>;
  const kpi = [['Kullanıcı', v.kullanici], ['Çevrim içi', v.cevrimici], ['Bugün yeni', v.yeniBugun], ['Açık masa', v.aktifMasa], ['Bugün mesaj', v.mesajBugun]] as const;
  const enCok = Math.max(1, ...v.son7.map((g) => g.kayit));
  return (
    <>
      <div className="yn-kpi">{kpi.map(([ad, n]) => <div key={ad} className="a-kart"><small>{ad}</small><b>{sayi(n)}</b></div>)}</div>
      <section className="a-kart yn-grafik">
        <h2><Activity size={18} aria-hidden="true" /> Son 7 gün · yeni kayıt</h2>
        <div className="yn-sutunlar">
          {v.son7.map((g) => (
            <div key={g.gun} title={`${g.kayit} kayıt, ${g.mesaj} mesaj`}>
              <span className="yn-sayi">{g.kayit}</span>
              <span className="yn-sutun" style={{ height: `${Math.max(4, (g.kayit / enCok) * 100)}px` }} />
              <small>{new Date(g.gun).toLocaleDateString('tr-TR', { weekday: 'short' })}</small>
            </div>
          ))}
        </div>
      </section>
      <Hata m={hata} />
    </>
  );
}

function KullaniciB({ sec }: { sec: (k: string) => void }) {
  const [ara, setAra] = useState('');
  const [sayfa, setSayfa] = useState(0);
  const [onay, setOnay] = useState<YKullanici | null>(null);
  const al = useCallback(() => yonetim.kullanicilar(ara.trim(), sayfa), [ara, sayfa]);
  const { v, hata, setV } = useVeri(al);
  const [islemHata, setIslemHata] = useState('');
  const engelle = async (k: YKullanici) => {
    setOnay(null);
    const r = await yonetim.engelle(k.kimlik, !k.engelli);
    if (r.ok) setV((x) => x && { ...x, ogeler: x.ogeler.map((o) => (o.kimlik === k.kimlik ? { ...o, engelli: !k.engelli } : o)) });
    else setIslemHata(r.error || 'İşlem yapılamadı.');
  };
  const sayfaSay = v ? Math.max(1, Math.ceil(v.toplam / 20)) : 1;
  return (
    <section className="a-kart yn-tablo-kart">
      <label className="yn-ara"><Search size={18} aria-hidden="true" /><input type="search" placeholder="Ad ya da kimlik ara" aria-label="Kullanıcı ara" value={ara} onChange={(e) => { setAra(e.target.value); setSayfa(0); }} /></label>
      <Hata m={hata || islemHata} />
      {!v ? <p className="yn-not">Yükleniyor…</p> : !v.ogeler.length ? <p className="yn-not">Kullanıcı bulunamadı.</p> : (
        <ul className="yn-liste">
          {v.ogeler.map((k) => (
            <li key={k.kimlik}>
              <span className="a-avatar" style={{ background: k.renk, color: '#fff' }}>{k.ad.slice(0, 1).toLocaleUpperCase('tr-TR')}</span>
              <button type="button" className="yn-ad yn-bagla" onClick={() => sec(k.kimlik)}><b>{k.ad}</b><small><code>{k.kimlik}</code> · {zamanYaz(k.sonGorulme)}</small></button>
              {k.engelli && <span className="a-rozet yn-kirmizi">Kısıtlı</span>}
              {onay?.kimlik === k.kimlik
                ? <span className="yn-onay"><button type="button" className="a-dugme yn-kucuk" onClick={() => setOnay(null)}>Vazgeç</button><button type="button" className="a-dugme yn-kucuk yn-tehlike" onClick={() => void engelle(k)}>{k.engelli ? 'Kaldır' : 'Kısıtla'}</button></span>
                : <button type="button" className="a-dugme yn-kucuk" onClick={() => setOnay(k)}>{k.engelli ? 'Kısıtı kaldır' : 'Kısıtla'}</button>}
            </li>
          ))}
        </ul>
      )}
      {v && v.toplam > 20 && (
        <div className="yn-sayfalar">
          <button type="button" className="a-dugme yn-kucuk" disabled={sayfa === 0} onClick={() => setSayfa((s) => s - 1)}>Önceki</button>
          <span>{sayfa + 1} / {sayfaSay} · {sayi(v.toplam)} kişi</span>
          <button type="button" className="a-dugme yn-kucuk" disabled={sayfa + 1 >= sayfaSay} onClick={() => setSayfa((s) => s + 1)}>Sonraki</button>
        </div>
      )}
    </section>
  );
}

function MasaB() {
  const { v, hata, setV } = useVeri<{ ogeler: YMasa[] }>(yonetim.masalar, 15_000);
  const [onay, setOnay] = useState('');
  const [islemHata, setIslemHata] = useState('');
  const kapat = async (kod: string) => {
    setOnay('');
    const r = await yonetimEk.masaKapat(kod);
    if (r.ok) setV((x) => x && { ogeler: x.ogeler.filter((m) => m.kod !== kod) }); else setIslemHata(r.error || 'Kapatılamadı.');
  };
  return (
    <section className="a-kart yn-tablo-kart">
      <Hata m={hata || islemHata} />
      {!v ? <p className="yn-not">Yükleniyor…</p> : !v.ogeler.length ? <p className="yn-not">Şu an açık masa yok.</p> : (
        <div className="yn-tablo-kap">
          <table className="yn-tablo">
            <thead><tr><th>Kod</th><th>Oyun</th><th>Durum</th><th>Oyuncular</th><th>Son hareket</th><th /></tr></thead>
            <tbody>{v.ogeler.map((m) => <tr key={m.kod}><td><code>{m.kod}</code></td><td>{m.tur}</td><td><span className="a-rozet">{m.asama}</span></td><td>{m.oyuncular.join(', ') || '—'}</td><td>{zamanYaz(m.guncel)}</td><td>{onay === m.kod
              ? <span className="yn-onay"><button type="button" className="a-dugme yn-kucuk" onClick={() => setOnay('')}>Vazgeç</button><button type="button" className="a-dugme yn-kucuk yn-tehlike" onClick={() => void kapat(m.kod)}>Kapat</button></span>
              : <button type="button" className="a-dugme yn-kucuk" onClick={() => setOnay(m.kod)}>Masayı kapat</button>}</td></tr>)}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function BayrakB() {
  const { v, hata, setV } = useVeri<{ bayraklar: Bayrak[] }>(yonetim.bayraklar);
  const [islemHata, setIslemHata] = useState('');
  const degis = async (f: Bayrak) => {
    setV((x) => x && { bayraklar: x.bayraklar.map((y) => (y.ad === f.ad ? { ...y, acik: !f.acik } : y)) });
    const r = await yonetim.bayrak(f.ad, !f.acik);
    if (!r.ok) { setV((x) => x && { bayraklar: x.bayraklar.map((y) => (y.ad === f.ad ? f : y)) }); setIslemHata(r.error || 'Kaydedilemedi.'); } else setIslemHata('');
  };
  return (
    <section className="a-kart yn-tablo-kart">
      <Hata m={hata || islemHata} />
      {!v ? <p className="yn-not">Yükleniyor…</p> : v.bayraklar.map((f) => (
        <label key={f.ad} className="yn-bayrak">
          <span><b><code>{f.ad}</code></b><small>{f.aciklama}</small></span>
          <input type="checkbox" role="switch" className="a-anahtar" checked={f.acik} onChange={() => void degis(f)} />
        </label>
      ))}
    </section>
  );
}

function DuyuruB() {
  const [baslik, setBaslik] = useState('');
  const [mesaj, setMesaj] = useState('');
  const [onay, setOnay] = useState(false);
  const [durum, setDurum] = useState<{ m: string; hata?: boolean } | null>(null);
  const gonder = async () => {
    setOnay(false);
    const r = await yonetim.duyuru(baslik.trim(), mesaj.trim());
    if (r.ok && r.data) { setDurum({ m: `${sayi(r.data.gonderilen)} kişiye gönderildi.` }); setBaslik(''); setMesaj(''); }
    else setDurum({ m: r.error || 'Gönderilemedi.', hata: true });
  };
  const hazir = baslik.trim() && mesaj.trim();
  return (
    <section className="a-kart yn-duyuru">
      <p className="yn-not-kucuk">Son 30 günde giren herkese bildirim olarak gider. Geri alınamaz.</p>
      <label htmlFor="yn-b">Başlık</label>
      <input id="yn-b" maxLength={60} value={baslik} onChange={(e) => setBaslik(e.target.value)} />
      <label htmlFor="yn-m">Mesaj <small>{mesaj.length}/300</small></label>
      <textarea id="yn-m" rows={4} maxLength={300} value={mesaj} onChange={(e) => setMesaj(e.target.value)} />
      {durum && <p className={durum.hata ? 'yn-hata' : 'yn-tamam'} role="status">{durum.m}</p>}
      {onay ? <div className="yn-onay"><span>Herkese gönderilsin mi?</span><button type="button" className="a-dugme" onClick={() => setOnay(false)}>Vazgeç</button><button type="button" className="a-dugme is-ana" onClick={() => void gonder()}>Gönder</button></div>
        : <button type="button" className="a-dugme is-ana" disabled={!hazir} onClick={() => setOnay(true)}><Megaphone size={18} aria-hidden="true" /> Duyuruyu gönder</button>}
    </section>
  );
}

function KayitB() {
  const { v, hata } = useVeri<{ ogeler: Kayit[] }>(yonetim.kayit);
  return (
    <section className="a-kart yn-tablo-kart">
      <Hata m={hata} />
      {!v ? <p className="yn-not">Yükleniyor…</p> : !v.ogeler.length ? <p className="yn-not">Henüz işlem yok.</p> : (
        <ul className="yn-liste">{v.ogeler.map((k, i) => <li key={i}><span className="yn-ad"><b>{k.eylem}</b><small>{k.ayrinti} · <code>{k.kimlik}</code></small></span><time>{zamanYaz(k.zaman)}</time></li>)}</ul>
      )}
    </section>
  );
}
