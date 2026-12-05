// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
import type { AtesSuBolum } from '../../atesSuBolumler';
import b_ambar_kapagi from '../../../../../../veri/atessu/gemi/ambar-kapagi.json';
import b_egik_guverte from '../../../../../../veri/atessu/gemi/egik-guverte.json';
import b_hayalet_ahtapot from '../../../../../../veri/atessu/gemi/hayalet-ahtapot.json';
import b_pasli_pusula from '../../../../../../veri/atessu/gemi/pasli-pusula.json';

export default ([
  b_ambar_kapagi,
  b_egik_guverte,
  b_hayalet_ahtapot,
  b_pasli_pusula,
] as unknown[]) as AtesSuBolum[];
