/**
 * Bulmaca motoru sözleşmesi. Her bulmaca türü saf bir motordur (React yok, sunucu yok):
 *   uret(ctx)      seviye ve tohumdan bulmaca kurar (aynı seviye her yerde aynı bulmacayı verir)
 *   hamle(d, h)    oyuncu hamlesini uygular; geçersizse null
 *   bitti(d)       çözüldü mü
 *   ipucu(d)       bir sonraki doğru hamle (varsa)
 * Kabuk (components/bulmaca) seviye yolunu, günlük mücadeleyi, geri al / sıfırla / ipucu düğmelerini, süreyi ve yıldızları
 * her tür için ortak yürütür; türün kendi çizimi `tahta/<id>.tsx` içindedir.
 */
import type React from 'react';

export type Rng = () => number;
export type Kademe = 'ilkokul' | 'ortaokul' | 'lise';
export const KADEMELER: Kademe[] = ['ilkokul', 'ortaokul', 'lise'];
export const KADEME_AD: Record<Kademe, string> = { ilkokul: 'İlkokul', ortaokul: 'Ortaokul', lise: 'Lise' };
/** Her kademede 30 seviye: 1–30 ilkokul, 31–60 ortaokul, 61–90 lise */
export const KADEME_SEVIYE = 30;
export const SEVIYE_SAYISI = KADEME_SEVIYE * KADEMELER.length;
/** Kelime oyunları ayrı bölümde, kademe başına 200 seviye (toplam 600); öbür türler 30 (toplam 90) */
export const KELIME_OYUNLARI = ['kelimebagla', 'kelimeavi'];
export const kademeSeviye = (id?: string) => (id && KELIME_OYUNLARI.includes(id) ? 200 : KADEME_SEVIYE);
export const seviyeSayisi = (id?: string) => kademeSeviye(id) * KADEMELER.length;
export const kademeBul = (seviye: number, id?: string): Kademe => KADEMELER[Math.min(2, Math.floor((seviye - 1) / kademeSeviye(id)))];
/** 90'lık ölçekteki seviyeyi türün kendi ölçeğine taşır (günlük mücadele için) */
export const olcekle = (id: string, seviye: number) => {
  const ks = kademeSeviye(id), k = Math.floor((seviye - 1) / KADEME_SEVIYE), i = (seviye - 1) % KADEME_SEVIYE;
  return k * ks + Math.round((i * (ks - 1)) / (KADEME_SEVIYE - 1)) + 1;
};

export interface Baglam {
  /** 1–90 (kelime oyunlarında 1–600) */
  seviye: number;
  kademe: Kademe;
  /** Kademe içindeki ilerleme 0 (ilk seviye) … 1 (son seviye): zorluğu kademe içinde artırmak için */
  oran: number;
  rng: Rng;
}

export type Beceri = 'Mantık' | 'Sayısal' | 'Kelime' | 'Uzamsal';

export interface BulmacaMotor<D, H> {
  id: string;
  ad: string;
  /** Kartta görünen tek cümle */
  kisa: string;
  beceri: Beceri;
  /** "Nasıl oynanır" adımları (kısa) */
  kural: string[];
  uret(b: Baglam): D;
  hamle(d: D, h: H): D | null;
  bitti(d: D): boolean;
  ipucu?(d: D): H | null;
  /** Aynı ipucuna art arda basılınca kaç kademe daha açılır (1 = tekrar sayılmaz; varsayılan 1) */
  ipucuDerin?: number;
  /** Bu tür için Geri al kapalı (ör. yanlış denemeler geçmişe girmez) */
  geriAlYok?: boolean;
  /** Üç yıldız için en çok hamle (varsa) */
  hedefHamle?(d: D): number | undefined;
  /** Seviye başlığının altında görünen kısa bilgi (ör. "9×9 · 3 renk") */
  ozet?(d: D): string;
}

export interface TahtaOzellik<D, H> {
  d: D;
  oyna: (h: H) => void;
  bitti: boolean;
  /** İpucu düğmesine basılınca gösterilecek hamle (vurgulanır, uygulanmaz) */
  ipucu: H | null;
  /** Aynı ipucu kaçıncı kez istendi (0 = ilk); tahta tekrarda daha fazlasını gösterebilir */
  ipucuSira?: number;
}

export interface BulmacaModul<D = any, H = any> { // eslint-disable-line @typescript-eslint/no-explicit-any
  motor: BulmacaMotor<D, H>;
  Tahta: React.ComponentType<TahtaOzellik<D, H>>;
}

/* ------------------------------------------------------------------ ortak yardımcılar (motorlar kullanır) ------------------------------------------------------------------ */
export function mulberry(tohum: number): Rng {
  let a = tohum >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function ozet(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
export const tam = (rng: Rng, n: number) => Math.floor(rng() * n);
export const sec = <T,>(rng: Rng, l: readonly T[]): T => l[tam(rng, l.length)];
export const arasi = (rng: Rng, a: number, b: number) => a + tam(rng, b - a + 1);
export function karis<T>(rng: Rng, l: readonly T[]): T[] {
  const a = [...l];
  for (let i = a.length - 1; i > 0; i--) { const j = tam(rng, i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** Kademe + oran → [a, b] aralığında tamsayı (zorluk eğrisi) */
export const egri = (oran: number, a: number, b: number) => Math.round(a + (b - a) * oran);

/** Seviyenin bağlamı: aynı (tür, seviye, tohum ek) her yerde aynı bulmacayı üretir */
export function baglam(id: string, seviye: number, ek = ''): Baglam {
  const ks = kademeSeviye(id);
  const kademe = kademeBul(seviye, id);
  const i = (seviye - 1) % ks;
  return { seviye, kademe, oran: i / (ks - 1), rng: mulberry(ozet(`bulmaca:${id}:${seviye}:${ek}`)) };
}
