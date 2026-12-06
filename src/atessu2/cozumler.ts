/** Her bölümün betikli çözümü (derleyiciden): sınamalar bölümlerin çözülebilir kaldığını bunlarla doğrular; ölçüm de bunları oynatır. */
import type { Adim } from './senaryo';
import { DERLENMIS } from './levels';

export const COZUMLER: Record<string, Adim[]> = Object.fromEntries(DERLENMIS.map((d) => [d.bolum.id, d.cozum]));
