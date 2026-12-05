// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
import type { AtesSuBolum } from '../../atesSuBolumler';
import b_ada_tasi from '../../../../../../veri/atessu/kiyi/ada-tasi.json';
import b_gelgit_magarasi from '../../../../../../veri/atessu/kiyi/gelgit-magarasi.json';
import b_kiyi_kapisi from '../../../../../../veri/atessu/kiyi/kiyi-kapisi.json';
import b_nobetci_kaya from '../../../../../../veri/atessu/kiyi/nobetci-kaya.json';

export default ([
  b_ada_tasi,
  b_gelgit_magarasi,
  b_kiyi_kapisi,
  b_nobetci_kaya,
] as unknown[]) as AtesSuBolum[];
