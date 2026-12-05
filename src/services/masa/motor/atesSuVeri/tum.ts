// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
// Bütün bölümler eşzamanlı (sunucu, edge, sınamalar, betikler). İstemci paketinde Vite bunu ./bos.ts ile değiştirir (vite.config.ts).
import type { AtesSuBolum } from '../atesSuBolumler';
import p_akinti from './p/akinti';
import p_bahce from './p/bahce';
import p_buhar from './p/buhar';
import p_buzkuyu from './p/buzkuyu';
import p_demirci from './p/demirci';
import p_derinlik from './p/derinlik';
import p_duman from './p/duman';
import p_gemi from './p/gemi';
import p_kanyon from './p/kanyon';
import p_kiyi from './p/kiyi';
import p_korbahce from './p/korbahce';
import p_kozbaba from './p/kozbaba';
import p_kukurt from './p/kukurt';
import p_lavakinti from './p/lavakinti';
import p_magara from './p/magara';
import p_mercan from './p/mercan';
import p_mezarlik from './p/mezarlik';
import p_obsidyen from './p/obsidyen';
import p_orman from './p/orman';
import p_saray from './p/saray';
import p_taht from './p/taht';
import p_vadi from './p/vadi';
import p_yan_magara from './p/yan-magara';
import p_yan_orman from './p/yan-orman';
import p_yan_vadi from './p/yan-vadi';
import p_yosun from './p/yosun';

export const TUM: readonly AtesSuBolum[] = [...p_akinti, ...p_bahce, ...p_buhar, ...p_buzkuyu, ...p_demirci, ...p_derinlik, ...p_duman, ...p_gemi, ...p_kanyon, ...p_kiyi, ...p_korbahce, ...p_kozbaba, ...p_kukurt, ...p_lavakinti, ...p_magara, ...p_mercan, ...p_mezarlik, ...p_obsidyen, ...p_orman, ...p_saray, ...p_taht, ...p_vadi, ...p_yan_magara, ...p_yan_orman, ...p_yan_vadi, ...p_yosun];
