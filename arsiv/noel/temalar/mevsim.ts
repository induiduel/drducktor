import { useEffect, useState } from 'react';

/**
 * Mevsim süsü (Yılbaşı, 1 Aralık – 6 Ocak). İki arayüz temasının üstüne ince bir katman: ışık dizisi, birkaç saniyelik kar,
 * günde bir karşılama. Bu cihazda saklanır; Ayarlar › Görünüm'den kapatılır. DESIGN.md §Mevsim, tuval Page 3 › YGorunum.
 */
export interface MevsimTercih { acik: boolean; kar: boolean; selam: boolean }
const ANAHTAR = 'mevsim';
const SELAM_ANAHTAR = 'mevsim-selam';
export const MEVSIM_VARSAYILAN: MevsimTercih = { acik: true, kar: true, selam: true };

/** Tarih Yılbaşı dönemi mi? (1 Aralık – 6 Ocak, yerel saat) */
export function yilbasiMi(t: Date = new Date()): boolean {
  const ay = t.getMonth(), gun = t.getDate();
  return ay === 11 || (ay === 0 && gun <= 6);
}

export function mevsimOku(): MevsimTercih {
  try {
    const o = JSON.parse(localStorage.getItem(ANAHTAR) || '{}') as Partial<MevsimTercih>;
    return { acik: o.acik !== false, kar: o.kar !== false, selam: o.selam !== false };
  } catch { return { ...MEVSIM_VARSAYILAN }; }
}

const dinleyiciler = new Set<(m: MevsimTercih) => void>();
export function mevsimYaz(p: Partial<MevsimTercih>): void {
  const m = { ...mevsimOku(), ...p };
  try { localStorage.setItem(ANAHTAR, JSON.stringify(m)); } catch { /* gizli sekme */ }
  mevsimUygula(m);
  dinleyiciler.forEach((f) => f(m));
}

/** <html data-mevsim="yilbasi"> : görünür süsler yalnız bu varken çizilir */
export function mevsimUygula(m: MevsimTercih = mevsimOku(), t: Date = new Date()): void {
  const etkin = m.acik && yilbasiMi(t);
  if (etkin) document.documentElement.dataset.mevsim = 'yilbasi';
  else delete document.documentElement.dataset.mevsim;
}

export function useMevsim(): [MevsimTercih, (p: Partial<MevsimTercih>) => void, boolean] {
  const [m, setM] = useState<MevsimTercih>(mevsimOku);
  useEffect(() => { dinleyiciler.add(setM); return () => { dinleyiciler.delete(setM); }; }, []);
  return [m, mevsimYaz, yilbasiMi()];
}

/** Bugün karşılama gösterildi mi? Gösterilmediyse işaretler ve true döner. */
export function selamSirasi(t: Date = new Date()): boolean {
  const gun = `${t.getFullYear()}-${t.getMonth() + 1}-${t.getDate()}`;
  try {
    if (localStorage.getItem(SELAM_ANAHTAR) === gun) return false;
    localStorage.setItem(SELAM_ANAHTAR, gun);
    return true;
  } catch { return false; }
}
