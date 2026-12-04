import { useEffect, useState } from 'react';

/** Uygulama arayüz teması (DESIGN.md §1). Oyun masası temasından (data-tema) bağımsızdır. */
export type Arayuz = 'acik' | 'klasik';
export const ARAYUZLER: { id: Arayuz; ad: string }[] = [
  { id: 'acik', ad: 'Açık' },
  { id: 'klasik', ad: 'Klasik yeşil' },
];
const ANAHTAR = 'arayuz';

export function kayitliArayuz(): Arayuz {
  try {
    return localStorage.getItem(ANAHTAR) === 'klasik' ? 'klasik' : 'acik';
  } catch {
    return 'acik';
  }
}

export function arayuzUygula(a: Arayuz): void {
  document.documentElement.dataset.arayuz = a;
  try {
    localStorage.setItem(ANAHTAR, a);
  } catch {
    /* gizli sekme: yalnız oturumluk */
  }
}

export function useArayuz(): [Arayuz, (a: Arayuz) => void] {
  const [a, setA] = useState<Arayuz>(kayitliArayuz);
  useEffect(() => arayuzUygula(a), [a]);
  return [a, setA];
}
