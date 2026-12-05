// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
import type { AtesSuBolum } from '../../atesSuBolumler';
import b_ates_mercani from '../../../../../../veri/atessu/mercan/ates-mercani.json';
import b_hava_kabarcigi from '../../../../../../veri/atessu/mercan/hava-kabarcigi.json';
import b_kabarciktan_kabarciga from '../../../../../../veri/atessu/mercan/kabarciktan-kabarciga.json';
import b_mercan_kapisi from '../../../../../../veri/atessu/mercan/mercan-kapisi.json';

export default ([
  b_ates_mercani,
  b_hava_kabarcigi,
  b_kabarciktan_kabarciga,
  b_mercan_kapisi,
] as unknown[]) as AtesSuBolum[];
