// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
import type { AtesSuBolum } from '../../atesSuBolumler';
import b_yanan_yosun from '../../../../../../veri/atessu/yosun/yanan-yosun.json';
import b_yosun_ipi from '../../../../../../veri/atessu/yosun/yosun-ipi.json';
import b_yosun_tarlasi from '../../../../../../veri/atessu/yosun/yosun-tarlasi.json';
import b_yosun_yilani from '../../../../../../veri/atessu/yosun/yosun-yilani.json';

export default ([
  b_yanan_yosun,
  b_yosun_ipi,
  b_yosun_tarlasi,
  b_yosun_yilani,
] as unknown[]) as AtesSuBolum[];
