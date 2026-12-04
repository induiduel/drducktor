/**
 * Arkadaş ekle: kullanıcı adıyla ara, 6 haneli kod, QR ve paylaşım bağlantısı (?kod=), son masalardan öneriler, engellenenler.
 * Bekleyen istekler Arkadaşlar sayfasındadır. Tuval: Page 3 · Yılbaşı › YArkadasEkle, TYArkadas.
 */
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Ban, Check, Copy, Search, Share2, UserPlus } from 'lucide-react';
import { qrYol } from '../utils/qr';
import { OYUN_ADI, type OyunTur } from '../services/masa/tipler';
import { adr, bagTikla } from '../vitrin/yol';
import { safeJsonFetch } from '../services/api';
import { engelKaldir, engelle, engelliler, istekGonder, kisiAra, oneriler, type AramaSonuc, type GorunenKisi, type Oneri } from './profilDepo';
import { nabizAt } from './depo';
import { TonAvatar } from './ProfilOrtak';
import '../styles/arayuz/hesapEk.css';

const KOD_DESEN = /^[A-Z0-9]{6}$/;

export default function ArkadasEkle() {
  const [q, setQ] = useState(() => new URLSearchParams(location.search).get('kod')?.toUpperCase() || '');
  const [sonuc, setSonuc] = useState<AramaSonuc[] | null>(null);
  const [oner, setOner] = useState<Oneri[]>([]);
  const [engel, setEngel] = useState<GorunenKisi[]>([]);
  const [kodum, setKodum] = useState('');
  const [mesaj, setMesaj] = useState<{ m: string; hata?: boolean } | null>(null);
  const [kopya, setKopya] = useState(false);
  const [gonderildi, setGonderildi] = useState<Set<string>>(new Set());

  const yukle = () => {
    void oneriler().then((r) => r.ok && r.data && setOner(r.data.oneriler));
    void engelliler().then((r) => r.ok && r.data && setEngel(r.data.engelliler));
  };
  useEffect(() => {
    yukle();
    void safeJsonFetch<{ kodum?: string }>('/api/arkadas').then((r) => r.data?.kodum && setKodum(r.data.kodum));
  }, []);
  useEffect(() => {
    const t = q.trim();
    if (t.length < 2) { setSonuc(null); return; }
    const z = setTimeout(() => void kisiAra(t).then((r) => setSonuc(r.ok && r.data ? r.data.sonuclar : [])), 300);
    return () => clearTimeout(z);
  }, [q]);

  const bag = kodum ? `${location.origin}${adr('/arkadaslar/ekle')}?kod=${kodum}` : '';
  const qr = useMemo(() => (bag ? qrYol(bag) : null), [bag]);

  const gonder = async (k: { kimlik: string }) => {
    const r = await istekGonder({ kimlik: k.kimlik });
    setMesaj(r.ok ? { m: r.data?.mesaj || 'İstek gönderildi.' } : { m: r.error || 'Gönderilemedi.', hata: true });
    if (r.ok) { setGonderildi((s) => new Set(s).add(k.kimlik)); void nabizAt(); }
  };
  const kodlaGonder = async () => {
    const kod = q.trim().toUpperCase();
    const r = await istekGonder({ kod });
    setMesaj(r.ok ? { m: r.data?.mesaj || 'İstek gönderildi.' } : { m: r.error || 'Gönderilemedi.', hata: true });
  };
  const engelDegis = async (k: GorunenKisi, kaldir: boolean) => {
    const r = kaldir ? await engelKaldir(k.kimlik) : await engelle(k.kimlik);
    if (r.ok) { setMesaj({ m: kaldir ? `${k.ad} engeli kaldırıldı.` : `${k.ad} engellendi.` }); setSonuc((s) => s?.filter((x) => x.kimlik !== k.kimlik) ?? null); yukle(); }
    else setMesaj({ m: r.error || 'Olmadı.', hata: true });
  };
  const paylas = async () => {
    if (navigator.share) { try { await navigator.share({ title: 'Oyun Masası', text: `Arkadaş kodum: ${kodum}`, url: bag }); return; } catch { /* vazgeçti */ } }
    await navigator.clipboard?.writeText(bag); setKopya(true); setTimeout(() => setKopya(false), 1500);
  };

  const Kisi = ({ k, alt, sag }: { k: GorunenKisi; alt?: string; sag: React.ReactNode }) => (
    <div className="a-satir">
      <TonAvatar ad={k.ad} avatar={k.avatar} cevrimici={k.cevrimici} />
      <span className="a-esnek hx-kisi"><b>{k.ad}</b><small>{k.kullaniciAdi ? `@${k.kullaniciAdi}` : ''}{alt ? `${k.kullaniciAdi ? ' · ' : ''}${alt}` : ''}</small></span>
      {sag}
    </div>
  );
  const EkleDugme = ({ k, izin, durum }: { k: GorunenKisi; izin: string | null; durum?: AramaSonuc['durum'] }) => {
    if (durum === 'kabul') return <span className="a-rozet">Arkadaş</span>;
    if (durum === 'istek' || gonderildi.has(k.kimlik)) return <span className="a-rozet">İstek gitti</span>;
    if (durum === 'gelen') return <a className="a-dugme is-ince" href={adr('/arkadaslar')} onClick={bagTikla}>Yanıtla</a>;
    return (
      <button type="button" className="a-ikon hx-ekle" disabled={!!izin} title={izin || undefined} onClick={() => void gonder(k)} aria-label={izin ? `${k.ad}: ${izin}` : `${k.ad} adlı oyuncuya istek gönder`}>
        <UserPlus size={20} />
      </button>
    );
  };

  const kodGibi = KOD_DESEN.test(q.trim().toUpperCase());
  return (
    <div className="hs hx">
      <header className="hs-bas hx-bas">
        <a className="a-ikon" href={adr('/arkadaslar')} onClick={bagTikla} aria-label="Arkadaşlara dön"><ArrowLeft size={20} /></a>
        <h1>Arkadaş ekle</h1>
      </header>

      <section className="vt-bolum">
        <label className="hx-ara">
          <Search size={20} aria-hidden="true" />
          <input type="search" className="vt-giris" placeholder="Kullanıcı adı ya da 6 haneli kod" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Kullanıcı adı ya da arkadaş kodu" autoCapitalize="none" spellCheck={false} />
        </label>
        {mesaj && <p className={mesaj.hata ? 'hs-hata' : 'hs-tamam'} role="status">{mesaj.m}</p>}
        {sonuc && (
          <div className="a-kart">
            {sonuc.length ? sonuc.map((k) => (
              <Kisi key={k.kimlik} k={k} alt={k.izin && k.durum === 'yok' ? k.izin : undefined}
                sag={<span className="hx-eylem"><EkleDugme k={k} izin={k.izin} durum={k.durum} />
                  <button type="button" className="a-ikon is-soluk" onClick={() => void engelDegis(k, false)} aria-label={`${k.ad} adlı oyuncuyu engelle`}><Ban size={18} /></button></span>} />
            )) : kodGibi ? (
              <div className="a-satir"><span className="a-esnek">Bu kodla bir oyuncu bulunamadı ya da arama kapalı. Yine de istek gönder:</span>
                <button type="button" className="a-dugme is-ince" onClick={() => void kodlaGonder()}>Kodla gönder</button></div>
            ) : <p className="hx-not">Eşleşen oyuncu yok.</p>}
          </div>
        )}
      </section>

      <div className="hx-iki">
        <section className="vt-bolum">
          <h2 className="vt-baslik">Kodun ve QR</h2>
          <div className="a-kart hx-qr">
            {qr && (
              <svg viewBox={`-4 -4 ${qr.boyut + 8} ${qr.boyut + 8}`} width="168" height="168" role="img" aria-label="Arkadaş bağlantın için QR kodu" shapeRendering="crispEdges">
                <rect x="-4" y="-4" width={qr.boyut + 8} height={qr.boyut + 8} fill="#ffffff" rx="2" /><path d={qr.yol} fill="#121A24" />
              </svg>
            )}
            <div className="hx-qr-yan">
              <span className="a-etiket">Arkadaş kodun</span>
              <b className="hx-kodum" aria-label={`Kod: ${kodum.split('').join(' ')}`}>{kodum || '······'}</b>
              <p className="hx-not">Telefonla okut ya da bağlantıyı gönder; açan kişi seni tek dokunuşla ekler.</p>
              <button type="button" className="a-dugme is-ana" onClick={() => void paylas()} disabled={!bag}>
                {kopya ? <><Check size={18} /> Kopyalandı</> : navigator.share ? <><Share2 size={18} /> Bağlantıyı paylaş</> : <><Copy size={18} /> Bağlantıyı kopyala</>}
              </button>
            </div>
          </div>
        </section>

        <section className="vt-bolum">
          <h2 className="vt-baslik">Son masalarından</h2>
          <div className="a-kart">
            {oner.length ? oner.map((k) => <Kisi key={k.kimlik} k={k} alt={k.izin || `${OYUN_ADI[k.tur as OyunTur] || 'Oyun'} masası`} sag={<EkleDugme k={k} izin={k.izin} />} />)
              : <p className="hx-not">Son 30 günde birlikte oynadığın, henüz arkadaşın olmayan kimse yok.</p>}
          </div>
        </section>
      </div>

      <section className="vt-bolum">
        <h2 className="vt-baslik">Engellenenler</h2>
        <div className="a-kart">
          {engel.length ? engel.map((k) => <Kisi key={k.kimlik} k={k} sag={<button type="button" className="a-dugme is-ince" onClick={() => void engelDegis(k, true)}>Engeli kaldır</button>} />)
            : <p className="hx-not">Engellediğin kimse yok. Engellenen kişi sana istek gönderemez, aramada seni göremez.</p>}
        </div>
      </section>
    </div>
  );
}
