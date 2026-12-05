/**
 * Ateş ve Su açılış menüsü: oyun sayfası yerine tam ekran, oyunun kendi görünümünde açılır (tanıtım sayfası arada
 * görünüp kaybolmaz). Kendiliğinden masa açmaz; oyuncu seçer:
 *  - Kendi maceran (aynı ekranda iki kişi; hesap/cihaz kaydından kaldığın yerden)
 *  - Bir arkadaşla kaldığın yerden (her arkadaşla ayrı macera; masa açıksa aynı masaya, kapandıysa kayıtla yeni masa)
 *  - Yeni bir arkadaşla sıfırdan (kişisel ilerlemene dokunmaz)
 * Seçimden sonra oyunun içindeki ana menü ikinci kez çıkmaz (dogrudanIste).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, ChevronRight, Monitor, Play, Sparkles, Trash2, UserPlus, Users } from 'lucide-react';
import type { KurFn } from '../components/masa/OyunKurulum';
import { katilYoksaKur } from '../components/masa/otoKatil';
import { Ikili } from '../components/masa/atessu/AtesSuMenu';
import { arkadaslar, arkadasSil, cevrimAl, dogrudanIste, sonMasaAl, yerelKayit, type ArkadasKayit } from '../components/masa/atessu/atesSuGorulen';
import { DURAKLAR, durakBolgesi } from '../services/masa/motor/atesSuHarita';
import { geri } from './yol';
import { masa } from '../services/masa/istemci';

const MASA_OMRU = 3 * 24 * 3600_000;
const ANA_IDLER = new Set(DURAKLAR.filter((d) => d.tur !== 'yan').map((d) => d.id));
const ANA_SAYI = ANA_IDLER.size;

/** "Kıvılcım Ormanı · Nöbetçi Düğmeler" gibi kısa yer adı */
function yerAdi(durak?: string) {
  const d = DURAKLAR.find((x) => x.id === durak);
  if (!d) return '';
  const b = durakBolgesi(d.id);
  return b ? `${b.ad} · ${d.ad}` : d.ad;
}
function ne(zaman: number) {
  const g = Math.floor((Date.now() - zaman) / 86400_000);
  return g <= 0 ? 'bugün' : g === 1 ? 'dün' : g < 30 ? `${g} gün önce` : 'uzun zaman önce';
}

export default function AtesSuAcici({ kur, bekle, kurallarAc }: { kur: KurFn; bekle: boolean; kurallarAc: () => void }) {
  const [liste, setListe] = useState<ArkadasKayit[]>(arkadaslar);
  const [arkadasAcik, setArkadasAcik] = useState(() => cevrimAl());
  const [sec, setSec] = useState<string | null>(null);
  const ilk = useRef<HTMLButtonElement>(null);
  useEffect(() => { ilk.current?.focus(); }, [arkadasAcik]);
  useEffect(() => { if (!bekle) setSec(null); }, [bekle]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); if (arkadasAcik) setArkadasAcik(false); else geri('/'); } };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, [arkadasAcik]);

  const kendi = useMemo(() => {
    const k = yerelKayit() as { ilerleme?: { durak?: string; bitti?: string[] } } | null;
    // rozet ana bölümleri sayar: yan bölümler de sayılınca "110/106" gibi toplamı aşıyordu
    const bitti = (k?.ilerleme?.bitti || []).filter((id) => ANA_IDLER.has(id)).length;
    return { yeni: !k || (!bitti && !k.ilerleme?.durak), yer: yerAdi(k?.ilerleme?.durak), bitti };
  }, []);

  const basla = (id: string, f: () => void) => { if (bekle) return; setSec(id); dogrudanIste(); f(); };
  const kendiOyna = () => basla('kendi', () => {
    const ayni = () => kur('atessu', 1, { atessuKayit: yerelKayit() });
    // yalnız bu kimliğin son masası (başka kişinin masasına izleyici olarak düşülmez; kimlik henüz yoksa yeni masa)
    const m = sonMasaAl(masa.oku().ben);
    if (m && Date.now() - m.zaman < MASA_OMRU) katilYoksaKur(m.kod, ayni); else ayni();
  });
  const yeniArkadas = () => basla('yeni', () => kur('atessu', 0, { atessuOrtak: true }));
  const arkadasDevam = (a: ArkadasKayit) => basla(a.anahtar, () => {
    const yeni = () => kur('atessu', 0, { atessuOrtak: true, atessuKayit: a.kayit });
    if (Date.now() - a.zaman < MASA_OMRU) katilYoksaKur(a.kod, yeni); else yeni();
  });
  const sil = (a: ArkadasKayit) => {
    if (!confirm(`${a.ad} ile olan macera silinsin mi? Bu cihazdaki kayıt geri gelmez.`)) return;
    arkadasSil(a.anahtar); setListe(arkadaslar());
  };

  return (
    <div className="asm is-ana asa" aria-busy={bekle}>
      <button type="button" className="asa-geri" onClick={() => geri('/')}><ArrowLeft size={18} /> Oyunlar</button>
      <button type="button" className="asa-kural" onClick={kurallarAc}><BookOpen size={16} /> Nasıl oynanır</button>

      <div className="asm-kart asa-kart">
        <Ikili />
        <header className="asm-baslik">
          <h1><span className="is-kor">Ateş</span> <i>ve</i> <span className="is-damla">Su</span></h1>
          <p>Profesörün İzinde · iki kişilik macera</p>
        </header>

        {!arkadasAcik ? (
          <nav className="asm-govde asm-liste" aria-label="Nasıl oynayacaksın?">
            <button ref={ilk} type="button" className="asm-dugme is-birincil asa-secim" disabled={bekle} onClick={kendiOyna}>
              <Monitor size={20} aria-hidden="true" />
              <span><b>{sec === 'kendi' ? 'Açılıyor…' : kendi.yeni ? 'Maceraya başla' : 'Kaldığın yerden devam'}</b>
                <small>{kendi.yeni ? 'Aynı ekranda iki kişi: biri Kor, biri Damla' : `Aynı ekranda · ${kendi.yer || 'kayıtlı ilerleme'}`}</small></span>
              {!kendi.yeni && <em className="asa-rozet">{kendi.bitti}/{ANA_SAYI}</em>}
            </button>
            <button type="button" className="asm-dugme asa-secim" disabled={bekle} onClick={() => setArkadasAcik(true)}>
              <Users size={20} aria-hidden="true" />
              <span><b>Arkadaşla çevrim içi</b><small>{liste.length ? `${liste.length} arkadaşla süren macera` : 'Her biriniz kendi cihazında'}</small></span>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </nav>
        ) : (
          <section className="asm-govde" aria-label="Arkadaşla çevrim içi">
            <h2 className="asm-ara-baslik">Arkadaşla çevrim içi</h2>
            <div className="asm-liste">
              <button ref={ilk} type="button" className={`asm-dugme asa-secim${liste.length ? '' : ' is-birincil'}`} disabled={bekle} onClick={yeniArkadas}>
                <UserPlus size={20} aria-hidden="true" />
                <span><b>{sec === 'yeni' ? 'Masa kuruluyor…' : 'Yeni arkadaşla sıfırdan'}</b><small>İlk bölümden başlarsınız; kendi maceran olduğu gibi kalır</small></span>
                <Sparkles size={16} aria-hidden="true" />
              </button>
            </div>
            {liste.length > 0 && <>
              <p className="asa-ara">Kaldığınız yerden</p>
              <ul className="asa-arkadaslar">
                {liste.map((a) => (
                  <li key={a.anahtar}>
                    <button type="button" className="asm-dugme asa-secim" disabled={bekle} onClick={() => arkadasDevam(a)}>
                      <span className="asa-bas" aria-hidden="true">{a.ad.slice(0, 1).toLocaleUpperCase('tr')}</span>
                      <span><b>{sec === a.anahtar ? 'Açılıyor…' : `${a.ad} ile devam`}</b><small>{yerAdi(a.durak) || 'İlk bölüm'} · {ne(a.zaman)}</small></span>
                      <em className="asa-rozet">{Math.min(a.bitti, ANA_SAYI)}/{ANA_SAYI}</em>
                    </button>
                    <button type="button" className="asa-sil" aria-label={`${a.ad} ile olan macerayı sil`} title="Sil" disabled={bekle} onClick={() => sil(a)}><Trash2 size={16} /></button>
                  </li>
                ))}
              </ul>
            </>}
            <p className="asm-not">Masa açılınca kodu ya da bağlantıyı arkadaşına gönder; o katılınca oyun başlar.</p>
            <button type="button" className="asm-dugme asa-don" onClick={() => setArkadasAcik(false)}><ArrowLeft size={18} /> Geri</button>
          </section>
        )}
        <p className="asm-kip-alt" aria-live="polite">{bekle ? 'Masa hazırlanıyor…' : 'Klavye: Kor W A S D · Damla oklar · Duraklat Esc'}</p>
      </div>
    </div>
  );
}
