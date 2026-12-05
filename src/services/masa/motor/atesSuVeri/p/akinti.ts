// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
import type { AtesSuBolum } from '../../atesSuBolumler';
import b_akinti_kabugu from '../../../../../../veri/atessu/akinti/akinti-kabugu.json';
import b_akinti_oklari from '../../../../../../veri/atessu/akinti/akinti-oklari.json';
import b_girdap_vatozu from '../../../../../../veri/atessu/akinti/girdap-vatozu.json';
import b_ters_akinti from '../../../../../../veri/atessu/akinti/ters-akinti.json';

export default ([
  b_akinti_kabugu,
  b_akinti_oklari,
  b_girdap_vatozu,
  b_ters_akinti,
] as unknown[]) as AtesSuBolum[];
