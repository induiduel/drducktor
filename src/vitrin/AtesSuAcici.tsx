/**
 * Ateş ve Su: kurulum ekranı yoktur. Oyun sayfası açılınca oyun doğrudan açılır:
 * kayıtlı (yarım kalan) masaya döner, yoksa cihaz/hesap kaydıyla yeni aynı ekran masası kurar.
 * Kip (aynı ekran / çevrim içi) oyunun kendi menüsünden değişir.
 */
import { useEffect, useRef } from 'react';
import { Play, Users } from 'lucide-react';
import type { KurFn } from '../components/masa/OyunKurulum';
import { CIKIS_KEY, katilYoksaKur } from '../components/masa/otoKatil';
import { cevrimAl, sonMasa, yerelKayit } from '../components/masa/atessu/atesSuGorulen';

const MASA_OMRU = 3 * 24 * 3600_000;

export default function AtesSuAcici({ kur, bekle }: { kur: KurFn; bekle: boolean }) {
  const yapildi = useRef(false);
  const ayni = () => kur('atessu', 1, { atessuKayit: yerelKayit() });
  const cevrim = () => kur('atessu', 0, { atessuKayit: yerelKayit() });
  const ac = () => {
    if (cevrimAl()) return cevrim();
    const m = sonMasa();
    if (m && Date.now() - m.zaman < MASA_OMRU) katilYoksaKur(m.kod, ayni);
    else ayni();
  };

  useEffect(() => {
    if (yapildi.current) return;
    yapildi.current = true;
    // Masadan az önce çıkıldıysa (geri tuşu) kendiliğinden yeniden açma: düğmeler görünür
    let az = false;
    try { az = Date.now() - Number(sessionStorage.getItem(CIKIS_KEY) || 0) < 5000; } catch { /* yok */ }
    if (!az) ac();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="mk-kurulum">
      <p className="mk-alan-not">{bekle ? 'Oyun açılıyor…' : 'İlerlemen kayıtlı; kaldığın yerden devam edersin.'}</p>
      <div className="vt-sekmeler is-sayfa">
        <button type="button" className="is-on" disabled={bekle} onClick={ac}><Play size={15} /> Oyna</button>
        <button type="button" disabled={bekle} onClick={cevrim}><Users size={15} /> Arkadaşla çevrim içi</button>
      </div>
    </div>
  );
}
