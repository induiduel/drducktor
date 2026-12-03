/** Oyun türü → kural motoru. Yeni oyun: motor/<ad>.ts + buraya satır + tipler.ts OyunTur. */
import type { Motor, OyunTur } from './tipler';
import { yediliMotor, takimMotor } from './motor/yedili';
import { yuzbirMotor } from './motor/yuzbir';
import { unoMotor } from './motor/uno';
import { kastetMotor, remiMotor } from './motor/acikMasa';
import { duzMotor } from './motor/duzOkey';
import { pistiMotor } from './motor/pisti';
import { tavlaMotor } from './motor/tavla';
import { batakMotor } from './motor/batak';
import { kelimeMotor } from './motor/kelimeZinciri';
import { kurtMotor } from './motor/kurtGecesi';
import { dominoMotor } from './motor/domino';
import { goMotor } from './motor/go';
import { cizgiMotor } from './motor/cizgi';
import { xoxMotor } from './motor/xox';
import { tabuMotor } from './motor/tabu';
import { cizbilMotor } from './motor/cizbil';
import { bilgiMotor } from './motor/bilgi';
import { haritaMotor } from './motor/harita';
import { yabanciMotor } from './motor/yabanci';
import { isimsehirMotor } from './motor/isimsehir';
import { zincirMotor } from './motor/zincir';
import { sessizMotor } from './motor/sessizSira';
import { frekansMotor } from './motor/frekans';
import { hikayeMotor } from './motor/hikaye';
import { kilitliMotor } from './motor/kilitli';

export const MOTORLAR: Record<OyunTur, Motor> = { yedili: yediliMotor, takim: takimMotor, yuzbir: yuzbirMotor, uno: unoMotor, go: goMotor, cizgi: cizgiMotor, xox: xoxMotor, remi: remiMotor, kastet: kastetMotor, duz: duzMotor, pisti: pistiMotor, domino: dominoMotor, tabu: tabuMotor, cizbil: cizbilMotor, bilgi: bilgiMotor, harita: haritaMotor, yabanci: yabanciMotor, isimsehir: isimsehirMotor, zincir: zincirMotor, tavla: tavlaMotor, batak: batakMotor, kelimezinciri: kelimeMotor, kurtgecesi: kurtMotor, sessizsira: sessizMotor, frekans: frekansMotor, hikaye: hikayeMotor, kilitli: kilitliMotor };
