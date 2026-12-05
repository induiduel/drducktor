// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
import type { AtesSuBolum } from '../../atesSuBolumler';
import b_iki_tas from '../../../../../../veri/atessu/obsidyen/iki-tas.json';
import b_obsidyen_kaplumbaga from '../../../../../../veri/atessu/obsidyen/obsidyen-kaplumbaga.json';
import b_obsidyen_ocagi from '../../../../../../veri/atessu/obsidyen/obsidyen-ocagi.json';
import b_obsidyen from '../../../../../../veri/atessu/obsidyen/obsidyen.json';

export default ([
  b_iki_tas,
  b_obsidyen_kaplumbaga,
  b_obsidyen_ocagi,
  b_obsidyen,
] as unknown[]) as AtesSuBolum[];
