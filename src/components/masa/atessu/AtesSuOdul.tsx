/**
 * Ateş ve Su — ödül anları: bir durak ilk kez bitince (sandık dâhil) kazanılanlar üst üste dizilen kısa bildirimler
 * (toast) olarak görünür; ilk sandıkta ve ilk harita parçasında kısa bir ara sahne oynar (cihazda bir kez).
 * Kaynak: görünümdeki `harita.sonOdul` (motor yalnız ilk bitirişte yazar; `durak` değişince yeni ödül demektir).
 */
import { useEffect, useRef, useState } from 'react';
import { Backpack, Coins, Heart, Package, Puzzle, Wrench } from 'lucide-react';
import AtesSuSahne from './AtesSuSahne';
import { gorulenler, sahneGoruldu } from './atesSuGorulen';
import { SAHNELER, type Sahne } from '../../../services/masa/motor/atesSuSahneler';
import { durakBul, TECHIZAT } from '../../../services/masa/motor/atesSuHarita';
import { bolumBilgi } from '../../../services/masa/motor/atesSuBolumler';
import { MALZEMELER, SANDIK_ADI } from '../../../services/masa/motor/atesSuSimya';
import type { AtesSuGorunum } from '../../../services/masa/tipler';
import '../../../styles/masa/atessu-odul.css';

type SonOdul = NonNullable<AtesSuGorunum['harita']['sonOdul']>;
type Tur = 'para' | 'can' | 'techizat' | 'malzeme' | 'parca' | 'sandik';
interface Bildirim { id: number; tur: Tur; yazi: string }

const SURE = 4500, ARALIK = 350;
const SIMGE: Record<Tur, typeof Coins> = { para: Coins, can: Heart, techizat: Wrench, malzeme: Backpack, parca: Puzzle, sandik: Package };

function odulSatirlari(o: SonOdul): { tur: Tur; yazi: string }[] {
  const y: { tur: Tur; yazi: string }[] = [];
  if (o.sandik) y.push({ tur: 'sandik', yazi: `${SANDIK_ADI[o.sandik]} açıldı` });
  if (o.parca) y.push({ tur: 'parca', yazi: o.sandik ? (o.parca > 1 ? `Sandıktan ${o.parca} harita parçası çıktı` : 'Sandıktan harita parçası çıktı') : (o.parca > 1 ? `${o.parca} harita parçası` : 'Harita parçası bulundu') });
  if (o.para) y.push({ tur: 'para', yazi: `+${o.para} para` });
  if (o.can > 0) y.push({ tur: 'can', yazi: `+${o.can} can` });
  if (o.techizat) y.push({ tur: 'techizat', yazi: `Yeni teçhizat: ${TECHIZAT[o.techizat]?.ad || o.techizat}` });
  const malz = Object.entries(o.malzeme).filter(([, n]) => n > 0).map(([m, n]) => `${MALZEMELER[m]?.ad || m}${n > 1 ? ` ×${n}` : ''}`);
  if (malz.length) y.push({ tur: 'malzeme', yazi: `Malzeme: ${malz.join(', ')}` });
  return y;
}

/** `sahneBekle`: başka bir katman (harita) açıkken ara sahne oynatılmaz; harita kendi sırasında gösterir */
export default function AtesSuOdul({ g, sahneBekle }: { g: AtesSuGorunum; sahneBekle: boolean }) {
  const son = g.harita?.sonOdul;
  const onceki = useRef(son?.durak); // açılışta var olan ödül eskidir: bildirilmez
  const sayac = useRef(0);
  const zamanlar = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [liste, setListe] = useState<Bildirim[]>([]);
  const [sira, setSira] = useState<Sahne[]>([]);

  useEffect(() => {
    if (!son || son.durak === onceki.current) return;
    onceki.current = son.durak;
    const satirlar = odulSatirlari(son);
    const zaman: ReturnType<typeof setTimeout>[] = [];
    satirlar.forEach((s, i) => {
      const id = ++sayac.current;
      zaman.push(setTimeout(() => setListe((l) => [...l, { id, ...s }]), i * ARALIK));
      zaman.push(setTimeout(() => setListe((l) => l.filter((b) => b.id !== id)), i * ARALIK + SURE));
    });
    const gor = gorulenler();
    const sahneler = [son.sandik && SAHNELER['ilk-sandik'], son.parca > 0 && SAHNELER['ilk-parca']].filter((s): s is Sahne => !!s && !gor.includes(s.id));
    if (sahneler.length) setSira((q) => [...q, ...sahneler.filter((s) => !q.some((x) => x.id === s.id))]);
    // zamanlayıcılar bildirimin kendi ömrüdür; görünüm yenilenince iptal edilmez (yalnız bileşen kalkınca)
    zamanlar.current.push(...zaman);
  }, [son]);
  useEffect(() => () => zamanlar.current.forEach(clearTimeout), []);

  const sahne = sahneBekle ? null : sira[0];
  const sahneKapat = () => { if (sahne) sahneGoruldu(sahne.id); setSira((q) => q.slice(1)); };
  const durakAd = son ? (durakBul(son.durak)?.ad ?? bolumBilgi(son.durak)?.ad) : '';

  return (
    <>
      <div className="aso-liste" role="status" aria-live="polite" aria-atomic="false" aria-label="Ödül bildirimleri">
        {liste.map((b) => {
          const S = SIMGE[b.tur];
          return (
            <div key={b.id} className={`aso-bildirim is-${b.tur}`}>
              <S size={18} aria-hidden="true" />
              <span><b>{b.yazi}</b>{durakAd && <small>{durakAd}</small>}</span>
            </div>
          );
        })}
      </div>
      {sahne && <AtesSuSahne key={sahne.id} sahne={sahne} onKapat={sahneKapat} />}
    </>
  );
}
