/**
 * Ateş ve Su — açılış yükleme ekranı. Masa açılınca ana menüden önce görünür; gerçek işleri bekler
 * (yazı tipleri, bulunulan bölümün bölge parçası) ve ilerlemeyi çubukla gösterir. Sahte bekleme yoktur.
 */
import { useEffect, useState } from 'react';
import { bolumYukle } from '../../../services/masa/motor/atesSuYukle';

/** Yükleme işlerini başlatır; [bitti, oran, hata] döner. `bolum` değişirse yeniden başlamaz (yalnız açılış). */
export function useAcilis(bolum: string): { bitti: boolean; oran: number; hata: boolean; yeniden: () => void } {
  const [oran, setOran] = useState(0);
  const [bitti, setBitti] = useState(false);
  const [hata, setHata] = useState(false);
  const [deneme, setDeneme] = useState(0);
  useEffect(() => {
    let iptal = false, tamam = 0;
    const isler: Promise<unknown>[] = [
      (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts?.ready ?? Promise.resolve(),
      bolumYukle(bolum),
    ];
    setHata(false);
    for (const p of isler) p.then(() => { if (!iptal) setOran(++tamam / isler.length); }, () => undefined);
    Promise.all(isler).then(() => { if (!iptal) setBitti(true); }, () => { if (!iptal) setHata(true); });
    return () => { iptal = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deneme]);
  return { bitti, oran, hata, yeniden: () => setDeneme((n) => n + 1) };
}

export default function AtesSuYukleme({ oran, hata, onYeniden }: { oran: number; hata: boolean; onYeniden: () => void }) {
  return (
    <div className="asy" role="status" aria-live="polite" aria-label="Oyun yükleniyor">
      <h2 className="asy-baslik"><span className="is-kor">Ateş</span> <i>ve</i> <span className="is-damla">Su</span></h2>
      <div className="asy-cubuk" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(oran * 100)}>
        <span style={{ transform: `scaleX(${Math.max(0.04, oran)})` }} />
      </div>
      {hata
        ? <p className="asy-yazi">Yüklenemedi. <button type="button" className="asm-anahtar" onClick={onYeniden}>Yeniden dene</button></p>
        : <p className="asy-yazi">Simya kazanı ısınıyor…</p>}
    </div>
  );
}
