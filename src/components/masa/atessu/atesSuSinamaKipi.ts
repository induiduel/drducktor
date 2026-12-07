/**
 * Ateş ve Su sınama kipi (yalnız geliştirmede ve ?masatest=<ad> ile): oyuncu ajanı bölümleri bitirebilsin diye konsol kancaları.
 *   __atesSuAc()   bütün durakları açar, bol para verir (sunucu yalnız sınama kimliğinden kabul eder: MEDS_MASA_TEST=1)
 *   __atesSuCoz()  açık bölümün kayıtlı çözümünü oynatır; Kor ile Damla kapıya varır, oyun döngüsü geçişi kendisi bildirir.
 *                  Çözüm teçhizatsız fizikle kaydedildi; teçhizat (ör. Yaylı Ayakkabı) varsa sapabilir. Döner: oynatıldı mı
 */
import { masa } from '../../../services/masa/istemci';
import { adim, yeniDunya, type Dunya, type Hazir } from '../../../services/masa/motor/atesSuFizik';
import { cozumGirdileri } from '../../../services/masa/motor/atesSuOyna';

export function kur(dunya: () => { h: Hazir; d: Dunya }) {
  const w = window as unknown as Record<string, unknown>;
  w.__atesSuDunya = dunya; // anlık dünya (konum vb. elle değiştirip hata yeniden üretmek için)
  w.__atesSuAc = () => masa.hamle({ t: 'hepsiniAc', gelistirici: true } as unknown as Parameters<typeof masa.hamle>[0]);
  w.__atesSuCoz = () => {
    const s = dunya(), k = cozumGirdileri(s.h.bolum);
    if (!k) return false;
    const d = yeniDunya(s.h); // çözüm ilk kareden kayıtlı: dünya baştan kurulur
    for (const [ates, su] of k) adim(s.h, d, { ates, su });
    s.d = d;
    return true;
  };
}
