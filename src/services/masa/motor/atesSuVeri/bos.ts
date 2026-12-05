// İstemci paketinde tum.ts yerine geçer (vite.config.ts): bölüm gövdeleri burada yok, bölge parçalarından import() ile gelir (atesSuYukle.ts).
import type { AtesSuBolum } from '../atesSuBolumler';

export const TUM: readonly AtesSuBolum[] = [];
