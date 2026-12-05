/**
 * Ateş ve Su — Barınak ve Vak'ın Mektupları.
 * Barınak: bitirilen bölümlerde karşılaşılan (arınan, dost olan) canavarlar. Mektuplar: bitirilen durak sayısıyla açılır.
 * Yalnız görünümden türetilir; sunucuda ek durum yok.
 */
import { DURAKLAR } from '../../../services/masa/motor/atesSuHarita';
import { BOLUMLER } from '../../../services/masa/motor/atesSuBolumler';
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

export default function AtesSuBarinak({ bitti, onKapat }: { bitti: string[]; onKapat: () => void }) {
  const canavarlar = [...new Set(DURAKLAR.filter((d) => bitti.includes(d.id)).flatMap((d) => (BOLUMLER[d.bolum]?.canavarlar || []).map((c) => c.id)))]
    .map((id) => CANAVARLAR[id]).filter(Boolean);
  const mektup = MEKTUPLAR.filter((m) => bitti.length >= m.esik);
  const sonraki = MEKTUPLAR.find((m) => bitti.length < m.esik);
  return (
    <div className="asd" role="dialog" aria-modal="true" aria-label="Barınak ve mektuplar" onClick={onKapat}>
      <div className="asd-kart ash-barinak" style={{ overflowY: "auto", padding: 20 }} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="ash-kapat" onClick={onKapat} aria-label="Kapat">×</button>
        <h2>Barınak</h2>
        {canavarlar.length ? (
          <ul>{canavarlar.map((c) => <li key={c.id}><strong>{c.ad}</strong> <small>{c.aciklama}</small></li>)}</ul>
        ) : <p>Henüz dost olan canavar yok. Canavarlı bölümleri bitirin; arınan yaratıklar burada yaşar.</p>}
        <h2>Vak'ın mektupları ({mektup.length}/{MEKTUPLAR.length})</h2>
        <ul>{mektup.map((m) => <li key={m.esik}><strong>{m.baslik}</strong><p>{m.metin}</p></li>)}</ul>
        {sonraki && <p><small>Sonraki mektup {sonraki.esik} durak bitince gelir.</small></p>}
      </div>
    </div>
  );
}
