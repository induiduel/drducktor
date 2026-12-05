// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
import type { AtesSuBolum } from '../../atesSuBolumler';
import b_ejder_kalbi from '../../../../../../veri/atessu/kozbaba/ejder-kalbi.json';
import b_kozbaba_uyaniyor from '../../../../../../veri/atessu/kozbaba/kozbaba-uyaniyor.json';
import b_kozbabanin_yuvasi from '../../../../../../veri/atessu/kozbaba/kozbabanin-yuvasi.json';
import b_kul_yagmuru from '../../../../../../veri/atessu/kozbaba/kul-yagmuru.json';

export default ([
  b_ejder_kalbi,
  b_kozbaba_uyaniyor,
  b_kozbabanin_yuvasi,
  b_kul_yagmuru,
] as unknown[]) as AtesSuBolum[];
