// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
import type { AtesSuBolum } from '../../atesSuBolumler';
import b_derin_gecit from '../../../../../../veri/atessu/derinlik/derin-gecit.json';
import b_fener_baligi from '../../../../../../veri/atessu/derinlik/fener-baligi.json';
import b_fosfor_damlasi from '../../../../../../veri/atessu/derinlik/fosfor-damlasi.json';
import b_fosfor_yolu from '../../../../../../veri/atessu/derinlik/fosfor-yolu.json';

export default ([
  b_derin_gecit,
  b_fener_baligi,
  b_fosfor_damlasi,
  b_fosfor_yolu,
] as unknown[]) as AtesSuBolum[];
