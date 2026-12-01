import React from 'react';
import { MessageCircle, Moon, Sun, Vote } from 'lucide-react';
import { Akis, Kunye } from './gorsel';

/** Kurt Gecesi kuralları (motor `services/masa/motor/kurtGecesi.ts` ile birebir) */
export default function KurtKurallar(_: { renkler?: string[] }) {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="kurtgecesi" malzeme="gizli roller ve sohbet" amac="köy kurtları bulur, kurtlar köyü avlar" />
      <p className="mk-kural-giris">4–12 kişi; boş koltuklara bot oturtabilirsin. Herkese gizli bir rol düşer. Köy kurtları bulmaya, kurtlar köyü azaltmaya çalışır.</p>
      <h3>Roller</h3>
      <table className="mk-kural-tablo"><tbody>
        <tr><td>🐺 Kurt</td><td>Gece ortaklarıyla bir kurban seçer. 4–5 kişide 1, 6–8 kişide 2, daha kalabalıkta 3 kurt. Kurtlar birbirini bilir.</td></tr>
        <tr><td>🔮 Kâhin</td><td>Her gece birine bakar ve kurt olup olmadığını öğrenir.</td></tr>
        <tr><td>🩺 Doktor</td><td>5+ kişide. Her gece birini korur (kendini de); aynı kişiyi iki gece üst üste koruyamaz.</td></tr>
        <tr><td>🌾 Köylü</td><td>Gece uyur; gündüz tartışır ve oylar.</td></tr>
      </tbody></table>
      <Akis adimlar={[
        { ikon: <Moon size={18} />, ad: 'Gece', metin: 'Kurtlar, kâhin ve doktor seçimlerini yapar. Herkes seçince ya da süre dolunca sabah olur.' },
        { ikon: <Sun size={18} />, ad: 'Sabah', metin: 'Gece öldürülen açıklanır (doktor koruduysa kimse ölmez); ölenin rolü açılır.' },
        { ikon: <MessageCircle size={18} />, ad: 'Tartışma', metin: 'Masa sohbetinde konuşun. Yaşayanların çoğu “Oylamaya geç” derse ya da süre dolunca oylama başlar.' },
        { ikon: <Vote size={18} />, ad: 'Oylama', metin: 'Herkes bir kişiyi ya da “kimse”yi seçer. En çok oyu alan tekse idam edilir.' },
      ]} />
      <ul>
        <li><b>Köy kazanır:</b> bütün kurtlar öldüğünde. <b>Kurtlar kazanır:</b> sayıları öbürlerinin sayısına eşitlendiğinde.</li>
        <li>Ölen oyuncu herkesin rolünü görür ama artık oy veremez; sohbette ipucu vermemesi beklenir.</li>
        <li>Bot kâhin bir kurt bulursa sabah bunu açıkça söyler; bot kurtlar da onu avlamaya çalışır.</li>
        <li>Puan: kazanan taraftaki herkese 2, sonuna dek yaşayana +1.</li>
      </ul>
    </article>
  );
}
