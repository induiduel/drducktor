/**
 * Tahta hücreleri için klavye ile oynama (SVG ya da HTML): gezici tabindex (roving tabindex).
 * Izgarada tek bir hücre sekme sırasındadır; oklar komşuya, Home/End satır başı/sonuna geçer,
 * Enter / Boşluk hücreyi seçer (dokunmayla aynı işlev). XOX, Dört Bağla, Go, Dama, Satranç ortak kullanır.
 */
import { useCallback, useRef, useState } from 'react';
import type React from 'react';

export interface IzgaraAyar {
  /** sütun sayısı */
  sutun: number;
  /** satır sayısı */
  satir: number;
  /** ilk odak (ör. tahtanın ortası) */
  baslangic?: number;
}

export interface HucreProps {
  tabIndex: number;
  ref: (el: Element | null) => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  onFocus: () => void;
  onClick: () => void;
}

export function useIzgaraKlavye({ sutun, satir, baslangic = 0 }: IzgaraAyar) {
  const [odak, setOdak] = useState(baslangic);
  const el = useRef(new Map<number, Element>());
  const toplam = sutun * satir;
  const git = useCallback((i: number) => {
    const j = Math.max(0, Math.min(toplam - 1, i));
    setOdak(j);
    (el.current.get(j) as HTMLElement | SVGElement | undefined)?.focus?.();
  }, [toplam]);

  const hucre = (i: number, sec: () => void): HucreProps => ({
    tabIndex: (odak >= toplam ? 0 : odak) === i ? 0 : -1,
    ref: (e) => { if (e) el.current.set(i, e); else el.current.delete(i); },
    onFocus: () => setOdak(i),
    onClick: sec,
    onKeyDown: (e) => {
      const x = i % sutun, y = Math.floor(i / sutun);
      let h: number | null = null;
      switch (e.key) {
        case 'ArrowRight': h = x < sutun - 1 ? i + 1 : i; break;
        case 'ArrowLeft': h = x > 0 ? i - 1 : i; break;
        case 'ArrowDown': h = y < satir - 1 ? i + sutun : i; break;
        case 'ArrowUp': h = y > 0 ? i - sutun : i; break;
        case 'Home': h = y * sutun; break;
        case 'End': h = y * sutun + sutun - 1; break;
        case 'Enter': case ' ': e.preventDefault(); sec(); return;
        default: return;
      }
      e.preventDefault();
      git(h);
    },
  });
  return { odak, git, hucre };
}
