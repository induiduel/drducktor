/** Tabu ayarları (kurulum ve lobi): kip, tur süresi, takım başına anlatım sayısı */
import { Keyboard, Mic } from 'lucide-react';
import { Dilim } from '../Dilim';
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
      <Dilim ad="Takım sayısı" deger={ayar.tabuTakim || 2} sec={(v) => degistir({ tabuTakim: v })} kilitli={kilitli}
        secenek={[[2, '2 takım', 'Klasik eşleşme.'], [3, '3 takım', 'En az 6 kişi; anlatmayan iki takım da Tabu basabilir.']]} />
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
      <Dilim ad="Tur süresi" deger={sure} sec={(v) => degistir({ tabuSure: v })} kilitli={kilitli}
        secenek={[[60, '60 sn'], [90, '90 sn'], [120, '120 sn']]} />
      <Dilim ad="Takım başına anlatım" deger={tur} sec={(v) => degistir({ tabuTur: v })} kilitli={kilitli}
        secenek={[[2, '2'], [3, '3'], [4, '4'], [5, '5']]} not="Anlatıcı her turda sırayla değişir. Pas hakkı tur başına 3." />
    </>
  );
}
