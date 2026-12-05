/**
 * Ateş ve Su başarımları (kuyruk iş 17). Saklanmaz: her başarım ilerlemeden (bitenler, sonuçlar, para, teçhizat, yonca, parça)
 * türetilir; böylece eski kayıtlar ve hesaplar arası ilerleme ek göç gerektirmez.
 */
import { BOLGELER, DURAKLAR } from './atesSuHarita';
import { bolumBul, yanMi } from './atesSuBolumler';

export interface BasarimGirdi {
  bitti: string[];
  sonuclar: Record<string, { elmas: number; sure: number } | undefined>;
  para: number;
  techizat: string[];
  yoncalar: string[];
  parca: number;
}
export interface Basarim { id: string; ad: string; aciklama: string; /** [şu an, hedef] */ ilerleme: [number, number]; acik: boolean }

/** bölümdeki toplam elmas (haritadaki r ve b kareleri) */
export const bolumElmasi = (id: string): number => {
  const b = bolumBul(id);
  return b ? b.harita.join('').replace(/[^rb]/g, '').length : 0;
};
const PARCA_TOPLAM = DURAKLAR.reduce((t, d) => t + (d.odul?.parca || 0), 0);

export function basarimlar(g: BasarimGirdi): Basarim[] {
  const sonuclar = Object.entries(g.sonuclar).filter((e): e is [string, { elmas: number; sure: number }] => !!e[1]);
  const elmas = sonuclar.reduce((t, [, s]) => t + s.elmas, 0);
  const yan = sonuclar.filter(([id]) => yanMi(id)).length;
  const kusursuz = sonuclar.filter(([id, s]) => { const n = bolumElmasi(id); return n > 0 && s.elmas >= n; }).length;
  const enHizli = sonuclar.reduce((m, [, s]) => Math.min(m, s.sure), Infinity);
  const k = (id: string, ad: string, aciklama: string, simdi: number, hedef: number): Basarim =>
    ({ id, ad, aciklama, ilerleme: [Math.min(simdi, hedef), hedef], acik: simdi >= hedef });
  const bolgeler = BOLGELER.map((b) => {
    const ana = b.duraklar.filter((d) => d.tur !== 'yan');
    return k(`bolge-${b.id}`, b.ad, `${b.ad} bölgesinin bütün hikâye duraklarını bitir.`, ana.filter((d) => g.bitti.includes(d.id)).length, ana.length);
  });
  return [
    k('ilk-adim', 'İlk Adım', 'Bir bölümü bitir.', g.bitti.length + yan > 0 ? 1 : 0, 1),
    ...bolgeler,
    k('kusursuz', 'Kusursuz', 'Bir bölümdeki bütün elmasları topla.', kusursuz, 1),
    k('kusursuz-10', 'Elmas Ustası', 'On bölümde bütün elmasları topla.', kusursuz, 10),
    k('elmas-100', 'Elmas Avcısı', 'Toplam 100 elmas topla.', elmas, 100),
    k('hizli', 'Rüzgâr Gibi', 'Bir bölümü 20 saniyenin altında bitir.', enHizli < 20 ? 1 : 0, 1),
    k('yan-10', 'Gezgin', 'On yan bölüm bitir.', yan, 10),
    k('yan-50', 'Kâşif', 'Elli yan bölüm bitir.', yan, 50),
    k('yonca-5', 'Şanslı', 'Beş şans yoncası bul.', g.yoncalar.length, 5),
    k('techizat-3', 'Donanımlı', 'Üç teçhizat edin.', g.techizat.length, 3),
    k('para-200', 'Kesesi Dolu', 'Aynı anda 200 paran olsun.', g.para, 200),
    k('parca', 'Haritacı', 'Bütün harita parçalarını topla.', g.parca, PARCA_TOPLAM),
  ];
}
