/**
 * Bölüm tarifleri: oyunun bütün bölümleri burada, oynanış sırasıyla. Her bölüm bir satırlık parça listesidir.
 * Yönerge: docs/atessu2-bolum-yonergesi.md · Denetim: npx tsx scripts/atessu2-bolum-denetle.ts
 * Zorluk dağılımı (ilk 10 bölüm): %70 orta, %20 zor, %10 çok zor. Bölge sırası harita.ts'deki HARITA_BOLGELERI ile aynı.
 */
import type { BolumTarifi } from './derle';

export const BOLUM_TARIFLERI: BolumTarifi[] = [
  // ── Fısıltı Ormanı ──
  { id: 'orman1', ad: 'Uyanış', tema: 'orman', zorluk: 'orta', parcalar: ['sivilar', 'tepe:1', 'plaka'], ipucu: 'Kor lavda, Damla suda yüzer; yeşil zehir ikisini de söndürür.' },
  { id: 'orman2', ad: 'Kök Köprüsü', tema: 'orman', zorluk: 'orta', parcalar: ['tas', 'kopru', 'tepe:2'], ipucu: 'Kutuyu düğmeye it: köprü iner.' },
  { id: 'orman3', ad: 'Kayıp Sandık', tema: 'orman', zorluk: 'orta', parcalar: ['sivilar:1', 'perde', 'tepe:2'], ipucu: 'Damla, su balonunu basılı tutarak güçlendir; ateş perdesini söndür.' },
  { id: 'orman4', ad: 'Halat Gölü', tema: 'orman', zorluk: 'zor', parcalar: ['halat', 'perde', 'kopru', 'tepe:3'], ipucu: 'Kor, halatı ateş topuyla yak!' },
  // ── Buhar Vadisi ──
  { id: 'vadi1', ad: 'Buhar Bacası', tema: 'kuru', zorluk: 'orta', parcalar: ['baca', 'sivilar', 'tepe:2'], ipucu: 'Buharın akımına bin; çarkı itip geçidi kaldır.' },
  { id: 'vadi2', ad: 'Kızgın Geçit', tema: 'kuru', zorluk: 'orta', parcalar: ['asansor', 'tas', 'perde'] },
  { id: 'vadi3', ad: 'Çatlak Toprak', tema: 'kuru', zorluk: 'zor', parcalar: ['baca', 'plaka', 'kopru', 'canavar', 'tepe:3'] },
  // ── Yankı Mağarası ──
  { id: 'magara1', ad: 'Yankı', tema: 'karanlik', karanlik: true, zorluk: 'orta', parcalar: ['canavar', 'sivilar', 'asansor'], ipucu: 'Karanlıkta canavarı ateş topuyla arındır.' },
  { id: 'magara2', ad: 'Kristal Yol', tema: 'magara', zorluk: 'orta', parcalar: ['kopru', 'canavar', 'tepe:3', 'tas'] },
  { id: 'magara3', ad: 'Derinlik', tema: 'karanlik', karanlik: true, zorluk: 'cokZor', parcalar: ['halat', 'asansor', 'baca', 'plaka', 'perde', 'canavar', 'sivilar:1'] },
];
