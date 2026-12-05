// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
import type { AtesSuBolum } from '../../atesSuBolumler';
import b_dusen_kaya from '../../../../../../veri/atessu/kanyon/dusen-kaya.json';
import b_kaya_kartali from '../../../../../../veri/atessu/kanyon/kaya-kartali.json';
import b_kaya_yagmuru from '../../../../../../veri/atessu/kanyon/kaya-yagmuru.json';
import b_kizil_kum from '../../../../../../veri/atessu/kanyon/kizil-kum.json';

export default ([
  b_dusen_kaya,
  b_kaya_kartali,
  b_kaya_yagmuru,
  b_kizil_kum,
] as unknown[]) as AtesSuBolum[];
