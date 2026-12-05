/**
 * Ateş ve Su — Barınak ve Vak'ın Mektupları.
 * Barınak: bitirilen bölümlerde karşılaşılan (arınan, dost olan) canavarlar. Mektuplar: bitirilen durak sayısıyla açılır.
 * Yalnız görünümden türetilir; sunucuda ek durum yok.
 */
import { DURAKLAR } from '../../../services/masa/motor/atesSuHarita';
import { bolumBilgi } from '../../../services/masa/motor/atesSuBolumler';
import { CANAVARLAR } from '../../../services/masa/motor/atesSuCanavar';

export const MEKTUPLAR: { esik: number; baslik: string; metin: string }[] = [
  { esik: 1, baslik: 'İlk mektup', metin: 'Kaçtığınızı gördüm. Korkmayın; ormanın her ağacı benim kadar sessiz değildir. — Vak' },
  { esik: 3, baslik: 'Kazan', metin: 'Profesör kazanı her gece yakar. Kaynayan şey sizin eksik yarınız değil, kendi özlemi.' },
  { esik: 5, baslik: 'Sandıklar', metin: 'Laboratuvardan kaçırdığım malzemeleri sandıklara sakladım. Yonca bulursanız sandıklar cömertleşir.' },
  { esik: 8, baslik: 'Canavarlar', metin: 'O yaratıklar kötü değil. Ducktor\'un acele ettiği her deney bir canavar oldu. Arındırın, onları buraya getirin.' },
  { esik: 12, baslik: 'Bağ', metin: 'Ayrı düştüğünüzde aranızdaki ipi gördüm. Ruh bölünmez; yalnız uzar. Birbirinize dönün.' },
  { esik: 16, baslik: 'Benim sırrım', metin: 'Ben de onun deneyiydim. İlki. Ördek olmayı ben seçtim, çünkü onu yalnız bırakamadım.' },
  { esik: 20, baslik: 'Kuzgun', metin: 'Kuzeyden kara kanatlı biri geliyor. Ducktor\'u değil, sizi arıyor. Dikkat edin.' },
  { esik: 25, baslik: 'Son mektup?', metin: 'Bu mektubu yazarken kazan söndü. İlk kez. Belki de son değildir… Yolunuz açık olsun.' },
];

/** Barınak ve mektuplar: Dünya sayfasının Kamp sekmesinde gömülü bölüm olarak çizilir */
export default function AtesSuBarinak({ bitti }: { bitti: string[] }) {
  const canavarlar = [...new Set(DURAKLAR.filter((d) => bitti.includes(d.id)).flatMap((d) => bolumBilgi(d.bolum)?.canavarlar || []))]
    .map((id) => CANAVARLAR[id]).filter(Boolean);
  const mektup = MEKTUPLAR.filter((m) => bitti.length >= m.esik);
  const sonraki = MEKTUPLAR.find((m) => bitti.length < m.esik);
  return (
    <>
      <section className="ash-tezgah ash-barinak" aria-label="Barınak">
        <h3>Barınak <small>{canavarlar.length}</small></h3>
        {canavarlar.length ? (
          <ul>{canavarlar.map((c) => <li key={c.id}><div><strong>{c.ad}</strong><small>{c.aciklama}</small></div></li>)}</ul>
        ) : <p className="ash-not">Henüz dost canavar yok. Arındırdığınız yaratıklar burada yaşar.</p>}
      </section>
      <section className="ash-tezgah ash-mektup" aria-label="Vak'ın mektupları">
        <h3>Vak'ın mektupları <small>{mektup.length}/{MEKTUPLAR.length}</small></h3>
        <ul>{mektup.map((m) => <li key={m.esik}><div><strong>{m.baslik}</strong><small>{m.metin}</small></div></li>)}</ul>
        {sonraki && <p className="ash-not">Sonraki mektup {sonraki.esik} durak bitince gelir.</p>}
      </section>
    </>
  );
}
