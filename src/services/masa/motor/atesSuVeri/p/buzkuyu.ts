// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
import type { AtesSuBolum } from '../../atesSuBolumler';
import b_buz_kopru from '../../../../../../veri/atessu/buzkuyu/buz-kopru.json';
import b_donan_su from '../../../../../../veri/atessu/buzkuyu/donan-su.json';
import b_kutup_suyu from '../../../../../../veri/atessu/buzkuyu/kutup-suyu.json';
import b_murekkep_baligi from '../../../../../../veri/atessu/buzkuyu/murekkep-baligi.json';

export default ([
  b_buz_kopru,
  b_donan_su,
  b_kutup_suyu,
  b_murekkep_baligi,
] as unknown[]) as AtesSuBolum[];
