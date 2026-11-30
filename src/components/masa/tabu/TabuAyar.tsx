/** Tabu ayarları (kurulum ve lobi): kip, tur süresi, takım başına anlatım sayısı */
import { Keyboard, Mic } from 'lucide-react';
import type { OdaAyar } from '../../../services/masa/tipler';
import { TABU_PAKETLER } from '../../../services/masa/motor/tabuKelime';

export default function TabuAyar({ ayar, degistir, kilitli }: { ayar: Partial<OdaAyar>; degistir: (a: Partial<OdaAyar>) => void; kilitli?: boolean }) {
  const kip = ayar.tabuKip || 'yazili', sure = ayar.tabuSure || 60, tur = ayar.tabuTur || 3;
  const paketler = ayar.tabuPaketler?.length ? ayar.tabuPaketler : ['genel'];
  const paketCevir = (id: string) => {
    const yeni = paketler.includes(id) ? paketler.filter((x) => x !== id) : [...paketler, id];
    if (yeni.length) degistir({ tabuPaketler: yeni }); // en az bir paket kalır
  };
  const kartSayisi = TABU_PAKETLER.filter((p) => paketler.includes(p.id)).reduce((t, p) => t + p.sayi, 0);
  return (
    <>
      <div className="mk-alan">
        <span className="mk-alan-ad">Anlatım</span>
        <div className="mk-secim" role="radiogroup" aria-label="Anlatım biçimi">
          <button type="button" role="radio" aria-checked={kip === 'yazili'} className={kip === 'yazili' ? 'is-on' : ''} disabled={kilitli} onClick={() => degistir({ tabuKip: 'yazili' })}>
            <Keyboard size={22} /><b>Yazılı</b><span>Anlatıcı ipucu yazar; yasak kelime kendiliğinden yakalanır.</span>
          </button>
          <button type="button" role="radio" aria-checked={kip === 'sesli'} className={kip === 'sesli' ? 'is-on' : ''} disabled={kilitli} onClick={() => degistir({ tabuKip: 'sesli' })}>
            <Mic size={22} /><b>Sesli</b><span>Aynı odada ya da sesli aramada anlat; karşı takım “Tabu!” basar.</span>
          </button>
        </div>
      </div>
      <div className="mk-alan">
        <span className="mk-alan-ad">Takım sayısı</span>
        <div className="mk-dilim" role="radiogroup" aria-label="Takım sayısı">
          {([2, 3] as const).map((n) => <button key={n} type="button" role="radio" aria-checked={(ayar.tabuTakim || 2) === n} disabled={kilitli} className={(ayar.tabuTakim || 2) === n ? 'is-on' : ''} onClick={() => degistir({ tabuTakim: n })}>{n} takım</button>)}
        </div>
        {ayar.tabuTakim === 3 && <small className="mk-alan-not">3 takımda en az 6 kişi gerekir. Anlatan takımın dışındaki iki takım da kartı görür ve Tabu basabilir.</small>}
      </div>
      <div className="mk-alan">
        <span className="mk-alan-ad">Kart paketleri</span>
        <div className="tb-paketler" role="group" aria-label="Kart paketleri">
          {TABU_PAKETLER.map((p) => {
            const on = paketler.includes(p.id);
            return (
              <button key={p.id} type="button" aria-pressed={on} disabled={kilitli} className={`tb-paket${on ? ' is-on' : ''}`} onClick={() => paketCevir(p.id)}>
                <b>{p.ad}</b><small>{p.alt} · {p.sayi} kart</small>
              </button>
            );
          })}
        </div>
        <small className="mk-alan-not">Seçili: {kartSayisi} kart. Birden çok paket karışık gelir.</small>
      </div>
      <div className="mk-alan">
        <span className="mk-alan-ad">Tur süresi</span>
        <div className="mk-dilim" role="radiogroup" aria-label="Tur süresi">
          {[60, 90, 120].map((n) => <button key={n} type="button" role="radio" aria-checked={sure === n} disabled={kilitli} className={sure === n ? 'is-on' : ''} onClick={() => degistir({ tabuSure: n })}>{n} sn</button>)}
        </div>
      </div>
      <div className="mk-alan">
        <span className="mk-alan-ad">Takım başına anlatım</span>
        <div className="mk-dilim" role="radiogroup" aria-label="Takım başına anlatım">
          {[2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={tur === n} disabled={kilitli} className={tur === n ? 'is-on' : ''} onClick={() => degistir({ tabuTur: n })}>{n}</button>)}
        </div>
        <small className="mk-alan-not">Anlatıcı her turda sırayla değişir. Pas hakkı tur başına 3.</small>
      </div>
    </>
  );
}
