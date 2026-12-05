// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
import type { AtesSuBolum } from '../../atesSuBolumler';
import b_donen_salon from '../../../../../../veri/atessu/saray/donen-salon.json';
import b_inci_kapilar from '../../../../../../veri/atessu/saray/inci-kapilar.json';
import b_inci_salonu from '../../../../../../veri/atessu/saray/inci-salonu.json';
import b_saray_muhafizi from '../../../../../../veri/atessu/saray/saray-muhafizi.json';

export default ([
  b_donen_salon,
  b_inci_kapilar,
  b_inci_salonu,
  b_saray_muhafizi,
] as unknown[]) as AtesSuBolum[];
