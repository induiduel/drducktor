import React from 'react';
import { Heart, Timer, Type, Vote } from 'lucide-react';
import { Akis, Kunye } from './gorsel';

/** Kelime Zinciri kuralları (motor `services/masa/motor/kelimeZinciri.ts` ile birebir) */
export default function KelimeKurallar(_: { renkler?: string[] }) {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="kelimezinciri" malzeme="yalnız kelimeler" amac="canını koruyup son kalan olmak" />
      <p className="mk-kural-giris">2–10 kişi (botlarla da). Sıran gelince önceki kelimenin <b>son harfiyle</b> başlayan bir kelime yazarsın. Süre her tur kısalır; duran ya da uyduran can yakar.</p>
      <Akis adimlar={[
        { ikon: <Type size={18} />, ad: 'Yaz', metin: 'Önceki kelime “kitap” ise sen P ile başlarsın: “portakal”.' },
        { ikon: <Timer size={18} />, ad: 'Hızlan', metin: 'Başlangıç süresi her tam turda 1 sn kısalır, en az 6 sn.' },
        { ikon: <Vote size={18} />, ad: 'Oyla', metin: 'Sözlükte olmayan kelimeyi öbür oyuncular 8 sn içinde kabul ya da red eder.' },
        { ikon: <Heart size={18} />, ad: 'Can', metin: 'Süresi dolan ya da kelimesi reddedilen bir can kaybeder; canı biten elenir.' },
      ]} />
      <ul>
        <li>Kelime en az 3 harf ve yalnız harflerden olmalı. Bu oyunda söylenmiş kelime tekrar edilemez (hata verir, süren işlemeye devam eder).</li>
        <li>Kelime <b>ğ</b> ile biterse sonraki kelime ondan önceki harfle başlar (“dağ” → A).</li>
        <li>Can kaybedince sıra, aynı harfle bir sonraki oyuncuya geçer.</li>
        <li>Oylamada çoğunluk “red” derse kelime sayılmaz; oy yoksa ya da eşitse kabul edilir. Botlar oy vermez.</li>
        <li>Son kalan kazanır. 120 kelimede oyun durur: en çok canı (eşitse en çok kelimesi) olan kazanır.</li>
      </ul>
      <h3>Puan</h3>
      <table className="mk-kural-tablo"><tbody>
        <tr><td>Kabul edilen her kelime</td><td><b>1</b></td></tr>
        <tr><td>7 ve daha uzun kelime</td><td><b>+1</b></td></tr>
        <tr><td>Son kalan</td><td><b>+5</b></td></tr>
      </tbody></table>
    </article>
  );
}
