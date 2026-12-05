/**
 * Ara sahnelerde konuşulan nesneler (yay, makara, harita parçası, afiş…): sahne kimliğine göre dekor.
 * Saf veri; çizim: components/masa/atessu/atesSuSahneNesneCiz.ts. x 0–1 (sol–sağ), y zeminden yukarı piksel.
 * `adim` verilirse nesne o adımdan itibaren görünür (konuşmada ortaya çıkan şeyler için).
 */
export type SahneNesneTur =
  | 'yay' | 'makara' | 'parca' | 'afis' | 'kutu' | 'dugme' | 'kol' | 'asansor' | 'merdiven' | 'testi' | 'sandik' | 'altinSandik'
  | 'yonca' | 'mektup' | 'kopru' | 'ruzgar' | 'bocek' | 'halka' | 'tas' | 'ezici' | 'zehir' | 'lav' | 'su' | 'sal' | 'tahterevalli'
  | 'kapilar' | 'radyo' | 'megafon' | 'tuy' | 'kazan' | 'yarik' | 'diken' | 'ray' | 'kulube';

export interface SahneNesne { tur: SahneNesneTur; x: number; y?: number; boy?: number; adim?: number }

export const SAHNE_NESNELERI: Record<string, SahneNesne[]> = {
  'orman-giris': [{ tur: 'lav', x: 0.6 }, { tur: 'su', x: 0.9 }],
  'orman-cikis': [{ tur: 'parca', x: 0.88, y: 150 }],
  'vadi-giris': [{ tur: 'afis', x: 0.62 }, { tur: 'makara', x: 0.08, adim: 2 }],
  'vadi-cikis': [{ tur: 'kulube', x: 0.82 }, { tur: 'parca', x: 0.18, y: 140 }, { tur: 'tuy', x: 0.7, y: 120, adim: 1 }],
  'magara-giris': [{ tur: 'halka', x: 0.6 }],
  'magara-cikis': [{ tur: 'parca', x: 0.6, y: 170, boy: 1.2 }],
  'durak-op': [{ tur: 'su', x: 0.56 }],
  'durak-vp': [{ tur: 'lav', x: 0.58 }, { tur: 'su', x: 0.16 }],
  'durak-mp': [{ tur: 'ray', x: 0.62 }, { tur: 'zehir', x: 0.5, adim: 3 }, { tur: 'dugme', x: 0.08, adim: 3 }],
  'durak-o2': [{ tur: 'dugme', x: 0.68 }, { tur: 'kapilar', x: 0.88 }],
  'durak-o3': [{ tur: 'kutu', x: 0.64 }, { tur: 'merdiven', x: 0.9 }],
  'durak-o4': [{ tur: 'asansor', x: 0.6 }, { tur: 'dugme', x: 0.12 }],
  'durak-o5': [{ tur: 'zehir', x: 0.62 }, { tur: 'radyo', x: 0.1, adim: 1 }],
  'durak-o6': [{ tur: 'tahterevalli', x: 0.66 }, { tur: 'mektup', x: 0.12, y: 60 }],
  'durak-o7': [{ tur: 'testi', x: 0.62 }, { tur: 'merdiven', x: 0.9 }, { tur: 'dugme', x: 0.12 }],
  'durak-o8': [{ tur: 'bocek', x: 0.62, y: 160 }, { tur: 'bocek', x: 0.9, y: 220 }, { tur: 'lav', x: 0.15 }],
  'durak-o9': [{ tur: 'sandik', x: 0.66 }, { tur: 'dugme', x: 0.86 }],
  'durak-o10': [{ tur: 'sal', x: 0.65 }, { tur: 'asansor', x: 0.12 }],
  'durak-v1': [{ tur: 'makara', x: 0.66 }, { tur: 'tas', x: 0.86 }],
  'durak-v2': [{ tur: 'ezici', x: 0.62 }, { tur: 'ezici', x: 0.12 }, { tur: 'megafon', x: 0.9, adim: 1 }],
  'durak-v3': [{ tur: 'ruzgar', x: 0.72 }, { tur: 'sandik', x: 0.88, y: 0 }],
  'durak-v4': [{ tur: 'yarik', x: 0.48 }, { tur: 'dugme', x: 0.15 }, { tur: 'dugme', x: 0.72 }],
  'durak-v5': [{ tur: 'yay', x: 0.64 }, { tur: 'yay', x: 0.86 }],
  'durak-v6': [{ tur: 'dugme', x: 0.66 }, { tur: 'kol', x: 0.86 }],
  'durak-v7': [{ tur: 'kopru', x: 0.62 }, { tur: 'megafon', x: 0.1 }],
  'durak-v8': [{ tur: 'ruzgar', x: 0.66 }, { tur: 'dugme', x: 0.88 }],
  'durak-v9': [{ tur: 'bocek', x: 0.65, y: 40 }, { tur: 'bocek', x: 0.12, y: 90 }, { tur: 'bocek', x: 0.72, y: 140 }],
  'durak-v10': [{ tur: 'sal', x: 0.66 }, { tur: 'kapilar', x: 0.1 }],
  'durak-v11': [{ tur: 'yarik', x: 0.5 }],
  'durak-m1': [{ tur: 'halka', x: 0.66 }, { tur: 'halka', x: 0.9 }],
  'durak-m2': [{ tur: 'altinSandik', x: 0.72 }, { tur: 'diken', x: 0.88 }],
  'durak-m3': [{ tur: 'bocek', x: 0.65, y: 10, boy: 2.2 }, { tur: 'sal', x: 0.1 }],
  'durak-m5': [{ tur: 'yarik', x: 0.49, adim: 2 }],
  'durak-m6': [{ tur: 'halka', x: 0.15 }, { tur: 'halka', x: 0.85 }],
  'durak-m4': [{ tur: 'dugme', x: 0.65 }, { tur: 'kazan', x: 0.12 }],
  'ilk-yonca': [{ tur: 'yonca', x: 0.62, y: 40 }],
  'ilk-sandik': [{ tur: 'sandik', x: 0.6 }],
  'ilk-parca': [{ tur: 'sandik', x: 0.62 }, { tur: 'parca', x: 0.62, y: 110 }],
  'ilk-tezgah': [{ tur: 'kazan', x: 0.6 }],
  'durak-k3': [{ tur: 'dugme', x: 0.66 }, { tur: 'su', x: 0.66 }],
};

export const sahneNesneleri = (id: string): SahneNesne[] => SAHNE_NESNELERI[id] || [];
