// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
import type { AtesSuBolum } from '../../atesSuBolumler';
import b_demirci_golem from '../../../../../../veri/atessu/demirci/demirci-golem.json';
import b_demirci_korugu from '../../../../../../veri/atessu/demirci/demirci-korugu.json';
import b_dokum_demir from '../../../../../../veri/atessu/demirci/dokum-demir.json';
import b_ors_ezici from '../../../../../../veri/atessu/demirci/ors-ezici.json';

export default ([
  b_demirci_golem,
  b_demirci_korugu,
  b_dokum_demir,
  b_ors_ezici,
] as unknown[]) as AtesSuBolum[];
