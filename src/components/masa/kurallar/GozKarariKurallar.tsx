import React from 'react';
import { Eye, Hand, Timer, Trophy } from 'lucide-react';
import { Akis, Kunye } from './gorsel';

/** Göz Kararı kuralları (motor `services/masa/motor/gozKarari.ts` ile birebir) */
export default function GozKarariKurallar(_: { renkler?: string[] }) {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="gozkarari" malzeme="57 simge kartı, her kartta 8 simge" amac="en çok kartı toplamak" />
      <p className="mk-kural-giris">Destedeki her iki kartın <b>tam bir</b> ortak simgesi vardır. Herkes aynı anda oynar; sıra yoktur, hız ve göz kararı kazanır.</p>
      <h3>Oynanış</h3>
      <Akis adimlar={[
        { ikon: <Eye size={18} />, ad: 'Bak', metin: 'Ortada açık bir kart, altta senin üst kartın var.' },
        { ikon: <Hand size={18} />, ad: 'Dokun', metin: 'İki kartta da bulunan simgeye dokun (hangi kartta olduğu fark etmez).' },
        { ikon: <Timer size={18} />, ad: 'Bekle', metin: 'Yanlış dokunuş seni 1 saniye bekletir.' },
        { ikon: <Trophy size={18} />, ad: 'Kazan', metin: 'Deste bitince en çok kart toplayan kazanır.' },
      ]} />
      <ul>
        <li>İlk doğru dokunan ortadaki kartı alır: kart onun yeni üst kartı olur ve 1 puan yazılır. Sonra yeni kart açılır.</li>
        <li>Herkesin üst kartı farklı olduğundan herkesin aradığı simge de farklıdır.</li>
        <li>25 saniyede kimse bulamazsa kart atılır ve yenisi açılır.</li>
        <li>Botlar zorluğa göre birkaç saniye içinde dokunur.</li>
      </ul>
    </article>
  );
}
