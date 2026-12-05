// ÜRETİLDİ: node scripts/atessu-dizin.mjs — elle düzenleme
// Bütün bölümler eşzamanlı (sunucu, edge, sınamalar, betikler). İstemci paketinde Vite bunu ./bos.ts ile değiştirir (vite.config.ts).
import type { AtesSuBolum } from '../atesSuBolumler';
import p_akinti from './p/akinti';
import p_bahce from './p/bahce';
import p_buzkuyu from './p/buzkuyu';
import p_derinlik from './p/derinlik';
import p_gemi from './p/gemi';
import p_kiyi from './p/kiyi';
import p_magara from './p/magara';
import p_mercan from './p/mercan';
import p_orman from './p/orman';
import p_saray from './p/saray';
import p_taht from './p/taht';
import p_vadi from './p/vadi';
import p_yan_magara from './p/yan-magara';
import p_yan_orman from './p/yan-orman';
import p_yan_vadi from './p/yan-vadi';
import p_yosun from './p/yosun';

export const TUM: readonly AtesSuBolum[] = [...p_akinti, ...p_bahce, ...p_buzkuyu, ...p_derinlik, ...p_gemi, ...p_kiyi, ...p_magara, ...p_mercan, ...p_orman, ...p_saray, ...p_taht, ...p_vadi, ...p_yan_magara, ...p_yan_orman, ...p_yan_vadi, ...p_yosun];
