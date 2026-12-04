/**
 * Süre bekçisi: sekme görünürken dakikada bir /ebeveyn/sure bildirir.
 * Ebeveyn sınırı dolduysa ya da gece kilidi (22.00–07.00) açıksa:
 *   masada → nazik bant (el bitene kadar oynanır), başka sayfada → tam ekran mola kartı.
 * Ebeveyn paneli (/ebeveyn) her zaman açık kalır.
 */
import { useEffect, useState } from 'react';
import { Moon, Timer } from 'lucide-react';
import { ebeveyn, type EbeveynAyar } from '../services/ebeveyn';
import { adr, bagTikla } from '../vitrin/yol';

const gece = () => { const s = new Date().getHours(); return s >= 22 || s < 7; };

export default function SureBekcisi({ yol }: { yol: string }) {
  const [d, setD] = useState<{ bugunDk: number; ayar: EbeveynAyar | null } | null>(null);
  useEffect(() => {
    const at = () => { if (document.visibilityState === 'visible') void ebeveyn.sure().then((r) => r.ok && r.data && setD(r.data)); };
    at();
    const t = setInterval(at, 60_000);
    return () => clearInterval(t);
  }, []);
  const a = d?.ayar;
  if (!a || yol.startsWith('/ebeveyn')) return null;
  const sureDoldu = !!a.gunlukDk && d!.bugunDk >= a.gunlukDk;
  const geceKilit = a.geceKilidi && gece();
  if (!sureDoldu && !geceKilit) return null;
  const baslik = geceKilit ? 'İyi geceler!' : 'Bugünlük oyun süresi doldu';
  const metin = geceKilit ? 'Gece kilidi 07.00’de açılır. Yarın görüşmek üzere.' : `Bugün ${d!.bugunDk} dakika oynadın. Yarın yeniden oynayabilirsin.`;
  if (yol.startsWith('/masa/')) return <div className="a-mola-bant" role="status">{geceKilit ? <Moon size={18} aria-hidden="true" /> : <Timer size={18} aria-hidden="true" />} {baslik}: bu el bitince masadan kalk.</div>;
  return (
    <div className="a-mola" role="dialog" aria-modal="true" aria-labelledby="a-mola-b">
      <div className="a-mola-kart">
        <span className="a-mola-simge">{geceKilit ? <Moon size={32} aria-hidden="true" /> : <Timer size={32} aria-hidden="true" />}</span>
        <h2 id="a-mola-b">{baslik}</h2>
        <p>{metin}</p>
        <a className="a-dugme" href={adr('/ebeveyn')} onClick={bagTikla}>Ebeveyn paneli</a>
      </div>
    </div>
  );
}
