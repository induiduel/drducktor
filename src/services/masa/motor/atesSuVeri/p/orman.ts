// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
import type { AtesSuBolum } from '../../atesSuBolumler';
import b_atesbocegi_patikasi from '../../../../../../veri/atessu/orman/atesbocegi-patikasi.json';
import b_capraz_kollar from '../../../../../../veri/atessu/orman/capraz-kollar.json';
import b_donuk_kugu from '../../../../../../veri/atessu/orman/donuk-kugu.json';
import b_iki_asansor from '../../../../../../veri/atessu/orman/iki-asansor.json';
import b_kivilcim_ile_damla from '../../../../../../veri/atessu/orman/kivilcim-ile-damla.json';
import b_kutu_basamak from '../../../../../../veri/atessu/orman/kutu-basamak.json';
import b_merdiven_sarmasik_ve_testi from '../../../../../../veri/atessu/orman/merdiven-sarmasik-ve-testi.json';
import b_nobetci_dugmeler from '../../../../../../veri/atessu/orman/nobetci-dugmeler.json';
import b_sal_ve_asansor from '../../../../../../veri/atessu/orman/sal-ve-asansor.json';
import b_sandik_nobetci from '../../../../../../veri/atessu/orman/sandik-nobetci.json';
import b_tahterevalli_ve_anahtar from '../../../../../../veri/atessu/orman/tahterevalli-ve-anahtar.json';
import b_zehir_golu from '../../../../../../veri/atessu/orman/zehir-golu.json';

export default ([
  b_atesbocegi_patikasi,
  b_capraz_kollar,
  b_donuk_kugu,
  b_iki_asansor,
  b_kivilcim_ile_damla,
  b_kutu_basamak,
  b_merdiven_sarmasik_ve_testi,
  b_nobetci_dugmeler,
  b_sal_ve_asansor,
  b_sandik_nobetci,
  b_tahterevalli_ve_anahtar,
  b_zehir_golu,
] as unknown[]) as AtesSuBolum[];
