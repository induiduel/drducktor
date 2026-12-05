import { useEffect, useState } from 'react';
import { bolumBul, type AtesSuBolum } from '../../../services/masa/motor/atesSuBolumler';
import { bolumYukle } from '../../../services/masa/motor/atesSuYukle';

/** Bölüm gövdesi (sayfalı yükleme): parçası yüklü değilse yükler; yüklenene dek null, yüklenemezse `hata` (yeniden() ile tekrar dener) */
export function useBolum(id: string): { bolum: AtesSuBolum | null; hata: boolean; yeniden: () => void } {
  const [, yenile] = useState(0);
  const [deneme, setDeneme] = useState(0);
  const [hata, setHata] = useState<string | null>(null);
  const bolum = bolumBul(id) ?? null;
  useEffect(() => {
    if (bolum) return;
    let iptal = false;
    setHata(null);
    bolumYukle(id).then(() => { if (!iptal) yenile((n) => n + 1); }, () => { if (!iptal) setHata(id); });
    return () => { iptal = true; };
  }, [id, bolum, deneme]);
  return { bolum, hata: hata === id, yeniden: () => setDeneme((n) => n + 1) };
}
