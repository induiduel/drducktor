/**
 * Ödül erişilebilirliği kapısı (B1): hikâye bölümlerindeki her elmasa (ve yoncaya) gerçekten ulaşılabildiği,
 * kayıtlı çözümün o ödülleri de toplayarak kapıya varmasıyla kanıtlanır.
 *
 * Kayıtlı çözümü henüz bütün ödülleri toplamayan bölümler `ODUL_BEKLEYEN` listesindedir (eski çözümler yalnız kapıya
 * gidiyordu). Liste yalnız KÜÇÜLÜR: listedeki bir bölümün çözümü artık hepsini topluyorsa sınama düşer (listeden çıkarın);
 * listede olmayan bir bölümün çözümü bir ödülü kaçırıyorsa da düşer. Elmaslı çözüm bulmak için:
 *   node scripts/atessu-coz.mjs <id> --elmas
 */
import assert from 'node:assert/strict';
import { BOLUMLER } from './atesSuBolumler';
import { oynat } from './atesSuOyna';
import { COZUMLER } from './atesSu.sinama';

let say = 0;
const dene = (ad: string, f: () => void) => { f(); say++; console.log('✓', ad); };

/** kayıtlı çözümü henüz bütün elmasları toplamayan hikâye bölümleri (B1 sürdükçe boşalacak) */
export const ODUL_BEKLEYEN: readonly string[] = [
  // Diyar I
  'kivilcim-ile-damla', 'iki-asansor', 'zehir-golu', 'ruzgar-magarasi', 'atesbocegi-patikasi',
  'asili-tuzaklar', 'yaylar-ve-ruzgar', 'yay-basamaklari', 'kol-takasi', 'ruzgar-bacasi', 'bocek-yuvasi', 'ayna-vadisi', 'magma-ordegi',
  'coken-kopru', 'boru-sal-ve-bocek', 'catlak-magara', 'konduktor-golem', 'direk-ve-halat',
  // Diyar IV
  'gelgit-magarasi', 'nobetci-kaya', 'kiyi-kapisi', 'hava-kabarcigi', 'kabarciktan-kabarciga', 'ates-mercani', 'mercan-kapisi',
  'ambar-kapagi', 'pasli-pusula', 'hayalet-ahtapot', 'yosun-tarlasi', 'yanan-yosun', 'yosun-yilani', 'yosun-ipi', 'derin-gecit',
  'ters-akinti', 'girdap-vatozu', 'akinti-kabugu', 'donen-salon', 'inci-kapilar', 'saray-muhafizi', 'inci-salonu',
  // Diyar II–III, V–VI
  'donan-su', 'buz-kopru', 'murekkep-baligi', 'kutup-suyu', 'ayri-yollar', 'gumus-yol', 'kopekbaligi-gecidi', 'gelgit-cicegi',
  'tahtin-esigi', 'bag-cubugu', 'ayrilik', 'dalganin-tahti', 'sicak-baca', 'duman-kurdu', 'duman-sisesi', 'obsidyen-ocagi', 'iki-tas',
  'obsidyen-kaplumbaga', 'obsidyen', 'kukurt-golu', 'kukurt-kurbagasi', 'kukurt', 'ors-ezici', 'demirci-golem', 'dokum-demir',
  'golge-bulutu', 'buluttan-buluta', 'ates-kelebegi', 'kor-cicegi', 'dusen-kaya', 'kaya-yagmuru', 'kaya-kartali', 'kizil-kum',
  'lav-sorfu', 'ters-akinti-lav', 'magma-baligi', 'magma-incisi', 'buhar-ruhu', 'kemik-kopru', 'tek-tek', 'kemik-ejdercik',
  'ejder-pulu', 'ejder-kalbi', 'kozbaba-uyaniyor', 'kul-yagmuru', 'kozbabanin-yuvasi',
];

/** kayıtlı çözüm oynanınca alınmadan kalan ödül sayısı (elmas + yonca) */
function kalanOdul(i: number): number | null {
  const b = BOLUMLER[i], c = b.cozum ?? COZUMLER[i];
  if (!c?.length) return null;
  const r = oynat(b, c);
  if (!r.bitti) return null;
  return r.d.elmas.filter((x) => !x).length + (b.yonca && !r.d.yonca ? 1 : 0);
}

// Not: listede henüz sıraya girmemiş (başka dalda/işte eklenen) bölümler de olabilir; onlar sıraya girene dek yok sayılır.
dene('ödül bekleyen listesi tekrarsız', () => assert.equal(new Set(ODUL_BEKLEYEN).size, ODUL_BEKLEYEN.length));

BOLUMLER.forEach((b, i) => {
  const bekliyor = ODUL_BEKLEYEN.includes(b.id);
  dene(`ödüller erişilebilir: ${b.id}${bekliyor ? ' (bekliyor)' : ''}`, () => {
    const kalan = kalanOdul(i);
    assert.ok(kalan !== null, `${b.id}: kayıtlı çözüm yok ya da kapıya varmıyor`);
    if (bekliyor) assert.ok(kalan > 0, `${b.id}: çözüm artık bütün ödülleri topluyor — ODUL_BEKLEYEN listesinden çıkarın`);
    else assert.equal(kalan, 0, `${b.id}: kayıtlı çözüm ${kalan} ödülü almadan bitiyor (erişilemeyen ödül?)`);
  });
});

console.log(`${say} sınama geçti`);
