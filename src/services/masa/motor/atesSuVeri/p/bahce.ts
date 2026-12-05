// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
import type { AtesSuBolum } from '../../atesSuBolumler';
import b_ayri_yollar from '../../../../../../veri/atessu/bahce/ayri-yollar.json';
import b_gelgit_cicegi from '../../../../../../veri/atessu/bahce/gelgit-cicegi.json';
import b_gumus_yol from '../../../../../../veri/atessu/bahce/gumus-yol.json';
import b_kopekbaligi_gecidi from '../../../../../../veri/atessu/bahce/kopekbaligi-gecidi.json';

export default ([
  b_ayri_yollar,
  b_gelgit_cicegi,
  b_gumus_yol,
  b_kopekbaligi_gecidi,
] as unknown[]) as AtesSuBolum[];
