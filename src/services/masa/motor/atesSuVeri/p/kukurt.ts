// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
import type { AtesSuBolum } from '../../atesSuBolumler';
import b_kabarcik_merdiveni from '../../../../../../veri/atessu/kukurt/kabarcik-merdiveni.json';
import b_kukurt_golu from '../../../../../../veri/atessu/kukurt/kukurt-golu.json';
import b_kukurt_kurbagasi from '../../../../../../veri/atessu/kukurt/kukurt-kurbagasi.json';
import b_kukurt from '../../../../../../veri/atessu/kukurt/kukurt.json';

export default ([
  b_kabarcik_merdiveni,
  b_kukurt_golu,
  b_kukurt_kurbagasi,
  b_kukurt,
] as unknown[]) as AtesSuBolum[];
