// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
import type { AtesSuBolum } from '../../atesSuBolumler';
import b_ayrilik from '../../../../../../veri/atessu/taht/ayrilik.json';
import b_bag_cubugu from '../../../../../../veri/atessu/taht/bag-cubugu.json';
import b_dalganin_tahti from '../../../../../../veri/atessu/taht/dalganin-tahti.json';
import b_tahtin_esigi from '../../../../../../veri/atessu/taht/tahtin-esigi.json';

export default ([
  b_ayrilik,
  b_bag_cubugu,
  b_dalganin_tahti,
  b_tahtin_esigi,
] as unknown[]) as AtesSuBolum[];
