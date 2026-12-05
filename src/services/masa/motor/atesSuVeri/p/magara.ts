// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
import type { AtesSuBolum } from '../../atesSuBolumler';
import b_ayna_kuyusu from '../../../../../../veri/atessu/magara/ayna-kuyusu.json';
import b_boru_sal_ve_bocek from '../../../../../../veri/atessu/magara/boru-sal-ve-bocek.json';
import b_catlak_magara from '../../../../../../veri/atessu/magara/catlak-magara.json';
import b_direk_ve_halat from '../../../../../../veri/atessu/magara/direk-ve-halat.json';
import b_isinlayici from '../../../../../../veri/atessu/magara/isinlayici.json';
import b_konduktor_golem from '../../../../../../veri/atessu/magara/konduktor-golem.json';
import b_ruzgar_magarasi from '../../../../../../veri/atessu/magara/ruzgar-magarasi.json';

export default ([
  b_ayna_kuyusu,
  b_boru_sal_ve_bocek,
  b_catlak_magara,
  b_direk_ve_halat,
  b_isinlayici,
  b_konduktor_golem,
  b_ruzgar_magarasi,
] as unknown[]) as AtesSuBolum[];
