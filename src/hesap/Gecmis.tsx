/**
 * Geçmiş ve istatistik: oynadığın maçlar (en yeni üstte) → maç ayrıntısı (el el puanlar) → elin adımları (kim, ne yaptı, ne oldu).
 * Veri: GET /api/masa/gecmis, /gecmis/:id, /gecmis/:id/el/:no (sunucu/depo.ts). Yalnız oynadığın maçları görürsün.
 */
import React, { useEffect, useState } from 'react';
import { ArrowLeft, BarChart3, ChevronRight, History, ListOrdered, Trophy } from 'lucide-react';
import { safeJsonFetch } from '../services/api';
import { OYUN_ADI, type OyunTur } from '../services/masa/tipler';
import MasaIstatistik from '../components/masa/MasaIstatistik';
import { OyunResmi, sadeAd } from '../components/masa/kabukOrtak';
import { zamanYaz } from './UstCubuk';

interface MacOyuncu { id: string; ad: string; bot: boolean; takim?: string }
interface MacOzet { id: string; kod: string; tur: OyunTur; baslangic: number; guncel: number; bitis: number | null; elSayisi: number; oyuncular: MacOyuncu[]; skor: Record<string, number> }
interface ElSatir { kimlik: string; ad: string; bot: boolean; takim?: string; puan: number; kalan: number; ceza: number; kazandi: boolean; aciklama?: string }
interface MacDetay extends Omit<MacOzet, 'elSayisi' | 'guncel'> { ayar: Record<string, unknown>; eller: { elNo: number; neden: string; at: number; kazananlar: string[]; satirlar: ElSatir[] }[]; ben: string }
interface Adim { sira: number; kimlik: string; hamle: Record<string, unknown> | null; olaylar: { t: string; [k: string]: unknown }[]; z: number }

/** Hamle türlerinin okunur adı (bütün oyunlar) */
const HAMLE: Record<string, string> = {
  koy: 'taş/işaret koydu', pas: 'pas geçti', teslim: 'teslim oldu', olu: 'ölü grubu işaretledi', onayla: 'sayımı onayladı', devam: 'oyuna devam dedi',
  cek: 'çekti', at: 'attı', ac: 'per açtı', ac101: 'el açtı', isle: 'taş işledi', duzenle: 'masayı düzenledi', devret: 'eli devretti', geriKoy: 'taşı geri koydu', bitir: 'bitirdi',
  oyna: 'kart oynadı', uno: '“Uno!” dedi', yakala: 'Uno yakaladı', itiraz: 'itiraz etti', kabul: 'kabul etti', renk: 'renk seçti', ver: 'kart verdi', yalan: 'blöf dedi', inan: 'inandı', sorgula: 'sorguladı', goster: 'gösterdi', yeter: 'yeter dedi', kos: 'koştu', cik: 'çıktı',
  zar: 'zar attı', ilerle: 'ilerledi', bekle: 'bekledi',
  beraberlikTeklif: 'beraberlik teklif etti', beraberlikKabul: 'beraberliği kabul etti', beraberlikRed: 'beraberliği reddetti',
  basla: 'anlatmaya başladı', ipucu: 'ipucu verdi', tahmin: 'tahmin etti', dogru: 'doğru işaretledi', tabu: '“Tabu!” bastı', atla: 'turu atladı', sureBitti: 'süre doldu',
};
const OLAY: Record<string, string> = {
  dogru: '✓ bilindi', tabu: '✗ tabu', elBitti: '■ el bitti', macBitti: '■ maç bitti', sureBitti: '⏱ süre doldu', ceza: '! ceza', uno: 'Uno!', yakalandi: 'yakalandı', pisti: 'Pişti!',
  turBitti: 'tur bitti', kapisma: 'kapışma', aldi: 'aldı',
};
function hamleYaz(h: Adim['hamle']): string {
  if (!h || typeof h.t !== 'string') return '—';
  const ad = HAMLE[h.t] || h.t;
  const ek = typeof h.metin === 'string' ? `: “${h.metin}”` : typeof h.i === 'number' ? ` (${h.i + 1}. kare)` : h.renk ? ` (${String(h.renk)})` : '';
  return ad + ek;
}

export default function Gecmis() {
  const [sekme, setSekme] = useState<'gecmis' | 'istat'>('gecmis');
  const [secili, setSecili] = useState<string | null>(null);
  return (
    <div className="hs">
      <header className="hs-bas"><h1>Geçmiş</h1><p>Oynadığın her maç, el ve hamle kaydedilir. Yalnız sen ve o maçtaki oyuncular görebilir.</p></header>
      {!secili && (
        <div className="vt-sekmeler is-sayfa" role="tablist">
          <button type="button" role="tab" aria-selected={sekme === 'gecmis'} className={sekme === 'gecmis' ? 'is-on' : ''} onClick={() => setSekme('gecmis')}><History size={15} /> Maçlarım</button>
          <button type="button" role="tab" aria-selected={sekme === 'istat'} className={sekme === 'istat' ? 'is-on' : ''} onClick={() => setSekme('istat')}><BarChart3 size={15} /> İstatistik</button>
        </div>
      )}
      {secili ? <Detay id={secili} geri={() => setSecili(null)} /> : sekme === 'istat' ? <div className="mk vt-panel"><MasaIstatistik /></div> : <Liste sec={setSecili} />}
    </div>
  );
}

function Liste({ sec }: { sec: (id: string) => void }) {
  const [maclar, setMaclar] = useState<MacOzet[] | null>(null);
  const [ben, setBen] = useState('');
  const [sayfa, setSayfa] = useState(0);
  const [son, setSon] = useState(false);
  useEffect(() => {
    let canli = true;
    void safeJsonFetch<{ maclar: MacOzet[]; ben: string }>(`/api/masa/gecmis?sayfa=${sayfa}`).then((r) => {
      if (!canli) return;
      const yeni = r.ok && r.data ? r.data.maclar : [];
      if (r.data?.ben) setBen(r.data.ben);
      setMaclar((x) => (sayfa === 0 ? yeni : [...(x || []), ...yeni]));
      setSon(yeni.length < 20);
    });
    return () => { canli = false; };
  }, [sayfa]);
  if (maclar === null) return <p className="vt-bos">Yükleniyor…</p>;
  if (!maclar.length) return <p className="hs-bos">Henüz bitmiş bir elin yok. Bir oyun oyna; her el ve her hamle burada görünecek.</p>;
  return (
    <>
      <ul className="hs-liste gc-liste">
        {maclar.map((m) => {
          const benimSkor = m.skor[ben] ?? 0;
          const enYuksek = Math.max(...Object.values(m.skor), 0);
          const birinci = m.elSayisi > 0 && benimSkor === enYuksek && Object.values(m.skor).filter((v) => v === enYuksek).length === 1;
          return (
            <li key={m.id}>
              <button type="button" className="gc-mac" onClick={() => sec(m.id)}>
                <span className="gc-resim"><OyunResmi tur={m.tur} /></span>
                <span className="hs-ad">
                  <b>{OYUN_ADI[m.tur]} {birinci && <Trophy size={14} className="gc-kupa" aria-label="Birinci" />}</b>
                  <small>{m.oyuncular.filter((o) => o.id !== ben).map((o) => sadeAd(o.ad)).join(', ') || 'Tek başına'}</small>
                  <small>{zamanYaz(m.guncel)} · {m.elSayisi} el · {m.bitis ? 'bitti' : 'yarım'}</small>
                </span>
                <span className="gc-skor">{benimSkor}</span>
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
      {!son && <button type="button" className="vt-dugme is-ince" onClick={() => setSayfa((x) => x + 1)}>Daha eski maçlar</button>}
    </>
  );
}

function Detay({ id, geri }: { id: string; geri: () => void }) {
  const [m, setM] = useState<MacDetay | null | false>(null);
  const [acik, setAcik] = useState<number | null>(null);
  useEffect(() => { void safeJsonFetch<MacDetay>(`/api/masa/gecmis/${encodeURIComponent(id)}`).then((r) => setM(r.ok && r.data ? r.data : false)); }, [id]);
  if (m === null) return <p className="vt-bos">Yükleniyor…</p>;
  if (m === false) return <><button type="button" className="vt-geri" onClick={geri}><ArrowLeft size={18} /> Geçmiş</button><p className="hs-bos">Maç bulunamadı.</p></>;
  const ad = Object.fromEntries(m.oyuncular.map((o) => [o.id, sadeAd(o.ad) + (o.id === m.ben ? ' (sen)' : '')]));
  const sirali = [...m.oyuncular].sort((a, b) => (m.skor[b.id] ?? 0) - (m.skor[a.id] ?? 0));
  return (
    <div className="gc-detay">
      <button type="button" className="vt-geri" onClick={geri}><ArrowLeft size={18} /> Geçmiş</button>
      <section className="vt-kutu gc-bas">
        <span className="gc-resim is-buyuk"><OyunResmi tur={m.tur} /></span>
        <span className="hs-ad">
          <b>{OYUN_ADI[m.tur]} · {m.kod}</b>
          <small>{new Date(m.baslangic).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' })}{m.bitis ? ` – ${new Date(m.bitis).toLocaleTimeString('tr-TR', { timeStyle: 'short' })}` : ' · yarım kaldı'}</small>
        </span>
      </section>
      <section className="vt-bolum">
        <h2 className="vt-baslik">Maç skoru</h2>
        <ol className="gc-siralama">{sirali.map((o, i) => <li key={o.id} className={o.id === m.ben ? 'is-ben' : ''}><i>{i + 1}</i><span>{ad[o.id]}{o.bot ? ' · bot' : ''}{o.takim ? ` · ${o.takim} takımı` : ''}</span><b>{m.skor[o.id] ?? 0}</b></li>)}</ol>
      </section>
      <section className="vt-bolum">
        <h2 className="vt-baslik"><ListOrdered size={18} /> Eller</h2>
        <ul className="gc-eller">
          {m.eller.map((e) => (
            <li key={e.elNo}>
              <button type="button" className="gc-el-bas" aria-expanded={acik === e.elNo} onClick={() => setAcik(acik === e.elNo ? null : e.elNo)}>
                <b>{e.elNo}. el</b>
                <span>{e.kazananlar.length ? `Kazanan: ${e.kazananlar.map((k) => ad[k] || '?').join(', ')}` : e.neden === 'berabere' ? 'Berabere' : 'Bitti'}</span>
                <ChevronRight size={18} className="gc-ok" aria-hidden="true" />
              </button>
              <table className="gc-tablo">
                <thead><tr><th scope="col">Oyuncu</th><th scope="col">Puan</th><th scope="col">Kalan</th><th scope="col">Ceza</th></tr></thead>
                <tbody>{e.satirlar.map((s) => <tr key={s.kimlik} className={s.kazandi ? 'is-kazandi' : ''}><td>{ad[s.kimlik] || sadeAd(s.ad)}{s.aciklama && <small>{s.aciklama}</small>}</td><td>{s.puan > 0 ? `+${s.puan}` : s.puan}</td><td>{s.kalan}</td><td>{s.ceza}</td></tr>)}</tbody>
              </table>
              {acik === e.elNo && <Adimlar id={m.id} elNo={e.elNo} ad={ad} />}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Adimlar({ id, elNo, ad }: { id: string; elNo: number; ad: Record<string, string> }) {
  const [a, setA] = useState<Adim[] | null>(null);
  useEffect(() => { void safeJsonFetch<{ adimlar: Adim[] }>(`/api/masa/gecmis/${encodeURIComponent(id)}/el/${elNo}`).then((r) => setA(r.ok && r.data ? r.data.adimlar : [])); }, [id, elNo]);
  if (a === null) return <p className="vt-bos">Adımlar yükleniyor…</p>;
  if (!a.length) return <p className="hs-not">Bu elin adım kaydı yok.</p>;
  const t0 = a[0].z;
  return (
    <ol className="gc-adimlar" aria-label={`${elNo}. elin adımları`}>
      {a.map((x) => (
        <li key={x.sira}>
          <span className="gc-zaman">{Math.round((x.z - t0) / 1000)} sn</span>
          <span><b>{ad[x.kimlik] || 'Oyuncu'}</b> {hamleYaz(x.hamle)}</span>
          {x.olaylar.filter((o) => OLAY[o.t]).map((o, i) => <em key={i} className={`gc-olay is-${o.t}`}>{OLAY[o.t]}{typeof o.kelime === 'string' ? ` ${o.kelime}` : ''}</em>)}
        </li>
      ))}
    </ol>
  );
}
