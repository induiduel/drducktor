// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
import type { AtesSuBolum } from '../../atesSuBolumler';
import b_ejder_pulu from '../../../../../../veri/atessu/mezarlik/ejder-pulu.json';
import b_kemik_ejdercik from '../../../../../../veri/atessu/mezarlik/kemik-ejdercik.json';
import b_kemik_kopru from '../../../../../../veri/atessu/mezarlik/kemik-kopru.json';
import b_tek_tek from '../../../../../../veri/atessu/mezarlik/tek-tek.json';

export default ([
  b_ejder_pulu,
  b_kemik_ejdercik,
  b_kemik_kopru,
  b_tek_tek,
] as unknown[]) as AtesSuBolum[];
