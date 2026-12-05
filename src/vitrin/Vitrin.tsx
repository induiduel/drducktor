/**
 * Vitrin: oyun menüsü görünümlü ana sayfa + oyun sayfası. Masa kabuğu (MasaView) oda yokken bunu çizer.
 * Yollar: `/` ana sayfa, `/oyun/:id` tanıtım + kurulum + ayarlar.
 */
import { Suspense, lazy, useEffect, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import type { OyunTur } from '../services/masa/tipler';
import type { KuralSekme } from '../components/masa/MasaKurallar';
import type { KurFn } from '../components/masa/OyunKurulum';
import { oyunBul } from './katalog';
import Lobi from './Lobi';
import { guvenliLazy } from '../utils/guvenliLazy';
/* Ana sayfa (Lobi) dışındaki sayfalar açılınca yüklenir: ilk açılış paketi küçük kalır */
const OyunSayfa = guvenliLazy(() => import('./OyunSayfa'));
const Arkadaslar = guvenliLazy(() => import('../hesap/Arkadaslar'));
const AyarlarSayfa = guvenliLazy(() => import('../hesap/AyarlarSayfa'));
const Gecmis = guvenliLazy(() => import('../hesap/Gecmis'));
const Sohbet = guvenliLazy(() => import('../hesap/Sohbet'));
const Bildirimler = guvenliLazy(() => import('../hesap/Bildirimler'));
const ProfilSayfa = lazy(() => import('../hesap/ProfilSayfa'));
const ArkadasEkle = lazy(() => import('../hesap/ArkadasEkle'));
const SiralamaSayfa = lazy(() => import('../hesap/Siralama'));
const EbeveynSayfa = lazy(() => import('../ebeveyn/EbeveynSayfa'));
const YonetimSayfa = lazy(() => import('../yonetim/YonetimSayfa'));
const Giris = lazy(() => import('../hesap/Giris'));
import { girisGerekli } from '../hesap/girisDurum';
import { git, useYol } from './yol';
import '../styles/vitrin.css';

const MinikSayfa = lazy(() => import('../components/minik/MinikSayfa'));
const BulmacaSayfa = lazy(() => import('../components/bulmaca/BulmacaSayfa'));
/** Ateş ve Su bölüm düzenleyicisi: yalnız geliştirici kipinde (üretim paketinde bu dal ve parçası hiç yok) */
const AtesSuDuzenle = import.meta.env.DEV ? lazy(() => import('../components/masa/atessu/duzenle/AtesSuDuzenle')) : null;

export interface VitrinOzellik {
  baglanti: string; ayrik: boolean; kalici: { mesaj: string; kod: string } | null;
  kur: KurFn; katil: (kod: string) => void; kurallarAc: (s?: KuralSekme) => void; istatAc: () => void;
}

/** Tek dokunuşla bota karşı: her oyunun en yaygın ayarı */
export const hizliBot: Record<OyunTur, number> = { yedili: 2, takim: 3, yuzbir: 3, uno: 3, go: 1, cizgi: 1, xox: 1, remi: 1, kastet: 3, duz: 3, pisti: 1, domino: 1, tabu: 0, cizbil: 0, bilgi: 3, harita: 2, yabanci: 0, isimsehir: 0, zincir: 0, tavla: 1, batak: 3, kelimezinciri: 2, kurtgecesi: 5, dortbagla: 1, mangala: 1, sayi: 1, king: 3, gozkarari: 2, dama: 1, satranc: 1, sessizsira: 1, frekans: 2, hikaye: 2, kilitli: 0, emoji: 3, yakin: 3, blof: 3, kelimeavi: 2, minik: 1, agac: 1, hediye: 1, atessu: 1 };

export default function Vitrin(p: VitrinOzellik) {
  const yol = useYol();
  const [bekle, setBekle] = useState(false);
  useEffect(() => { if (!bekle) return; const t = setTimeout(() => setBekle(false), 5000); return () => clearTimeout(t); }, [bekle]);
  useEffect(() => { if (p.kalici) setBekle(false); }, [p.kalici]);

  useEffect(() => { if (yol === '/' && girisGerekli()) git('/giris'); }, [yol]);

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
      <Suspense fallback={<p className="vt-bos">Yükleniyor…</p>}>
      {AtesSuDuzenle && yol.startsWith('/atessu/duzenle') ? <Suspense fallback={<p className="vt-bos">Yükleniyor…</p>}><AtesSuDuzenle /></Suspense>
        : /^\/(zeka|minik)(\/|$)/.test(yol) ? <Suspense fallback={<p className="vt-bos">Yükleniyor…</p>}><MinikSayfa yol={yol} /></Suspense>
        : /^\/(bulmaca|kelime)(\/|$)/.test(yol) ? <Suspense fallback={<p className="vt-bos">Yükleniyor…</p>}><BulmacaSayfa yol={yol} /></Suspense>
        : yol.startsWith('/arkadaslar/ekle') ? <Suspense fallback={<p className="vt-bos">Yükleniyor…</p>}><ArkadasEkle /></Suspense>
        : yol.startsWith('/profil') ? <Suspense fallback={<p className="vt-bos">Yükleniyor…</p>}><ProfilSayfa /></Suspense>
        : yol.startsWith('/siralama') ? <Suspense fallback={<p className="vt-bos">Yükleniyor…</p>}><SiralamaSayfa /></Suspense>
        : yol.startsWith('/arkadaslar') ? <Arkadaslar /> : yol.startsWith('/ayarlar') ? <AyarlarSayfa /> : yol.startsWith('/gecmis') ? <Gecmis /> : yol.startsWith('/sohbet') ? <Sohbet />
        : yol.startsWith('/giris') ? <Suspense fallback={<p className="vt-bos">Yükleniyor…</p>}><Giris /></Suspense>
        : yol.startsWith('/bildirimler') ? <Bildirimler />
        : yol.startsWith('/ebeveyn') ? <Suspense fallback={<p className="vt-bos">Yükleniyor…</p>}><EbeveynSayfa /></Suspense>
        : yol.startsWith('/yonetim') ? <Suspense fallback={<p className="vt-bos">Yükleniyor…</p>}><YonetimSayfa /></Suspense>
        : oyun ? <OyunSayfa oyun={oyun} kur={kur} kurallarAc={p.kurallarAc} bekle={bekle} /> : <Lobi kur={kur} katil={katil} bekle={bekle} katalog={yol.startsWith('/oyunlar')} />}
      </Suspense>
    </div>
  );
}

export { git };
