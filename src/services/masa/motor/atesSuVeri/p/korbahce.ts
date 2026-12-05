// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
import type { AtesSuBolum } from '../../atesSuBolumler';
import b_ates_kelebegi from '../../../../../../veri/atessu/korbahce/ates-kelebegi.json';
import b_buluttan_buluta from '../../../../../../veri/atessu/korbahce/buluttan-buluta.json';
import b_golge_bulutu from '../../../../../../veri/atessu/korbahce/golge-bulutu.json';
import b_kor_cicegi from '../../../../../../veri/atessu/korbahce/kor-cicegi.json';

export default ([
  b_ates_kelebegi,
  b_buluttan_buluta,
  b_golge_bulutu,
  b_kor_cicegi,
] as unknown[]) as AtesSuBolum[];
