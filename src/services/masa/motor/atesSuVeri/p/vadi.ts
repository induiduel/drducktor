// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
import type { AtesSuBolum } from '../../atesSuBolumler';
import b_asili_tuzaklar from '../../../../../../veri/atessu/vadi/asili-tuzaklar.json';
import b_ayna_vadisi from '../../../../../../veri/atessu/vadi/ayna-vadisi.json';
import b_bocek_yuvasi from '../../../../../../veri/atessu/vadi/bocek-yuvasi.json';
import b_coken_kopru from '../../../../../../veri/atessu/vadi/coken-kopru.json';
import b_kol_takasi from '../../../../../../veri/atessu/vadi/kol-takasi.json';
import b_magma_ordegi from '../../../../../../veri/atessu/vadi/magma-ordegi.json';
import b_makara_ve_tas from '../../../../../../veri/atessu/vadi/makara-ve-tas.json';
import b_ruzgar_bacasi from '../../../../../../veri/atessu/vadi/ruzgar-bacasi.json';
import b_vadi_kapisi from '../../../../../../veri/atessu/vadi/vadi-kapisi.json';
import b_yarik_vadi from '../../../../../../veri/atessu/vadi/yarik-vadi.json';
import b_yay_basamaklari from '../../../../../../veri/atessu/vadi/yay-basamaklari.json';
import b_yaylar_ve_ruzgar from '../../../../../../veri/atessu/vadi/yaylar-ve-ruzgar.json';

export default ([
  b_asili_tuzaklar,
  b_ayna_vadisi,
  b_bocek_yuvasi,
  b_coken_kopru,
  b_kol_takasi,
  b_magma_ordegi,
  b_makara_ve_tas,
  b_ruzgar_bacasi,
  b_vadi_kapisi,
  b_yarik_vadi,
  b_yay_basamaklari,
  b_yaylar_ve_ruzgar,
] as unknown[]) as AtesSuBolum[];
