// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
import type { AtesSuBolum } from '../../atesSuBolumler';
import b_duman_kurdu from '../../../../../../veri/atessu/duman/duman-kurdu.json';
import b_duman_patikasi from '../../../../../../veri/atessu/duman/duman-patikasi.json';
import b_duman_sisesi from '../../../../../../veri/atessu/duman/duman-sisesi.json';
import b_sicak_baca from '../../../../../../veri/atessu/duman/sicak-baca.json';

export default ([
  b_duman_kurdu,
  b_duman_patikasi,
  b_duman_sisesi,
  b_sicak_baca,
] as unknown[]) as AtesSuBolum[];
