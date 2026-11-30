/** Uno temaları: renk tonları, adlar, yazı karakteri. Kart ve masa çizimi buradan okur (çizimler özgündür). */
import type { UnoDeger, UnoRenk } from '../../../services/masa/tipler';

export interface UnoRenkTon { ad: string; ana: string; koyu: string; acik: string; ikincil: string }
export interface UnoTemaTanim {
  ad: string;
  renk: Record<UnoRenk, UnoRenkTon>;
  /** Joker kartının zemini */
  joker: string;
  /** Kart kenarı ve orta amblem zemini */
  kenar: string;
  amblem: string;
  yazi: string;
  /** Aksiyon kartlarının alt yazısı (yalnız Gece Parşömeni temasında görünür) */
  altYazi?: Partial<Record<UnoDeger, string>>;
  /** Flip koyu yüz paleti (yoksa ortak UNO_KOYU_RENK) */
  koyuRenk?: Record<UnoRenk, UnoRenkTon>;
}

/** Flip koyu yüz: pembe, turuncu, turkuaz, mor (bütün temalarda ortak) */
export const UNO_KOYU_RENK: Record<UnoRenk, UnoRenkTon> = {
  k: { ad: 'Pembe', ana: '#e91e8c', koyu: '#a30f5f', acik: '#ff7cc0', ikincil: '#ffffff' },
  s: { ad: 'Turuncu', ana: '#f57c1f', koyu: '#b34f06', acik: '#ffb072', ikincil: '#ffffff' },
  y: { ad: 'Turkuaz', ana: '#12b5a6', koyu: '#0a7a70', acik: '#6fe3d8', ikincil: '#ffffff' },
  m: { ad: 'Mor', ana: '#7b3fc4', koyu: '#4f2389', acik: '#b68cf0', ikincil: '#ffffff' },
};

export const UNO_TEMA: Record<string, UnoTemaTanim> = {
  klasik: {
    ad: 'Klasik',
    renk: {
      k: { ad: 'Kırmızı', ana: '#e0242f', koyu: '#a3111b', acik: '#ff6b73', ikincil: '#ffffff' },
      s: { ad: 'Sarı', ana: '#f5c400', koyu: '#b98d00', acik: '#ffe066', ikincil: '#ffffff' },
      y: { ad: 'Yeşil', ana: '#27a04b', koyu: '#157032', acik: '#66d488', ikincil: '#ffffff' },
      m: { ad: 'Mavi', ana: '#1a66d6', koyu: '#0e449a', acik: '#6aa5ff', ikincil: '#ffffff' },
    },
    joker: '#17171b', kenar: '#ffffff', amblem: '#ffffff',
    yazi: '"Arial Black", "Helvetica Neue", Impact, system-ui, sans-serif',
  },
  dostlar: {
    ad: 'Sevimli Dostlar',
    renk: {
      k: { ad: 'Tilki kızılı', ana: '#ef3b5d', koyu: '#b21f3f', acik: '#ff8fa3', ikincil: '#ffffff' },
      s: { ad: 'Kirpi sarısı', ana: '#ffc928', koyu: '#b98600', acik: '#ffe58a', ikincil: '#ffffff' },
      y: { ad: 'Bukalemun yeşili', ana: '#2fc59b', koyu: '#178a6a', acik: '#8fe6cb', ikincil: '#ffffff' },
      m: { ad: 'Baykuş moru', ana: '#8d5be8', koyu: '#5e35b1', acik: '#c3a6ff', ikincil: '#ffffff' },
    },
    joker: '#1d1730', kenar: '#ffffff', amblem: '#fff7fb',
    yazi: 'ui-rounded, "Nunito", "Baloo 2", "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif',
  },
  tropik: {
    ad: 'Tropik',
    renk: {
      k: { ad: 'Mercan', ana: '#ff6a5c', koyu: '#c9402f', acik: '#ffa399', ikincil: '#fff4e0' },
      s: { ad: 'Güneş', ana: '#ffc531', koyu: '#c98f00', acik: '#ffe08a', ikincil: '#fff4e0' },
      y: { ad: 'Palmiye', ana: '#1fa56e', koyu: '#0f6f48', acik: '#6fd9a8', ikincil: '#fff4e0' },
      m: { ad: 'Lagün', ana: '#18a4d6', koyu: '#0b6f96', acik: '#7fd6f2', ikincil: '#fff4e0' },
    },
    joker: '#3b2a6b', kenar: '#fff8ea', amblem: '#fff4e0',
    yazi: 'ui-rounded, "Nunito", "Baloo 2", "Trebuchet MS", "Segoe UI", system-ui, sans-serif',
  },
  gece: {
    ad: 'Gece Parşömeni',
    renk: {
      k: { ad: 'Lal', ana: '#a3223a', koyu: '#6b1225', acik: '#d4607a', ikincil: '#d9aa3c' },
      s: { ad: 'Kehribar', ana: '#d98e1e', koyu: '#9a5f08', acik: '#f2c26b', ikincil: '#d9aa3c' },
      y: { ad: 'Yosun', ana: '#3f7a3a', koyu: '#24501f', acik: '#86b97c', ikincil: '#d9aa3c' },
      m: { ad: 'Gece mavisi', ana: '#2b3f8f', koyu: '#18255c', acik: '#7387d4', ikincil: '#d9aa3c' },
    },
    joker: '#241c14', kenar: '#c9a24a', amblem: '#f1e3bf',
    yazi: '"Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif',
    altYazi: { pas: 'Atlat', yon: 'Yön', '+2': '+2 Çek', joker: 'Joker', '+4': '+4 Çek' },
  },
};

export const temaAl = (tema: string | undefined): UnoTemaTanim => UNO_TEMA[tema || ''] || UNO_TEMA.klasik;
export const temaKod = (tema: string | undefined): string => (tema && UNO_TEMA[tema] ? tema : 'klasik');
export const UNO_SIRA: readonly UnoRenk[] = ['k', 's', 'y', 'm'];
/** Yüzün renk paleti: Flip koyu yüzünde (t: 'k' ya da koyu = true) koyu palet, yoksa temanın kendi renkleri */
export function renkAl(tema: string | undefined, yuz?: { t?: 'k' } | boolean | null): Record<UnoRenk, UnoRenkTon> {
  const t = temaAl(tema);
  const koyu = yuz === true || (typeof yuz === 'object' && yuz !== null && yuz.t === 'k');
  return koyu ? t.koyuRenk ?? UNO_KOYU_RENK : t.renk;
}
