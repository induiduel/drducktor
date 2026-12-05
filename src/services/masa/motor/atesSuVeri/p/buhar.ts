// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
import type { AtesSuBolum } from '../../atesSuBolumler';
import b_buhar_kristali from '../../../../../../veri/atessu/buhar/buhar-kristali.json';
import b_buhar_ruhu from '../../../../../../veri/atessu/buhar/buhar-ruhu.json';
import b_buhar_sutunu from '../../../../../../veri/atessu/buhar/buhar-sutunu.json';
import b_iki_agiz from '../../../../../../veri/atessu/buhar/iki-agiz.json';

export default ([
  b_buhar_kristali,
  b_buhar_ruhu,
  b_buhar_sutunu,
  b_iki_agiz,
] as unknown[]) as AtesSuBolum[];
