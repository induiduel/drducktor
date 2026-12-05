// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
import type { AtesSuBolum } from '../../atesSuBolumler';
import b_lav_sorfu from '../../../../../../veri/atessu/lavakinti/lav-sorfu.json';
import b_magma_baligi from '../../../../../../veri/atessu/lavakinti/magma-baligi.json';
import b_magma_incisi from '../../../../../../veri/atessu/lavakinti/magma-incisi.json';
import b_ters_akinti_lav from '../../../../../../veri/atessu/lavakinti/ters-akinti-lav.json';

export default ([
  b_lav_sorfu,
  b_magma_baligi,
  b_magma_incisi,
  b_ters_akinti_lav,
] as unknown[]) as AtesSuBolum[];
