/** Ateş ve Su — cihazda bir kez görülen ara sahneler (localStorage; harita ve ödül anları ortak kullanır) */
const SAHNE_ANAHTAR = 'atessu-sahneler';
export const gorulenler = (): string[] => { try { return JSON.parse(localStorage.getItem(SAHNE_ANAHTAR) || '[]'); } catch { return []; } };
export function sahneGoruldu(id: string) {
  try { const g = gorulenler(); if (!g.includes(id)) localStorage.setItem(SAHNE_ANAHTAR, JSON.stringify([...g, id])); } catch { /* yok */ }
}
