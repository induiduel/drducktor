/** Matematik Bilmecesi: harf denklemleri, şekil örüntüleri, sayı dizileri ve işlem kutuları. Her seviyede tek soru, cevap tam sayı. */
import { type BulmacaMotor, type Baglam, type Rng, arasi, sec, egri } from '../tipler';

export type MatTur = 'denklem' | 'sekil' | 'dizi' | 'islem';
export interface MatSekil {
  bicim: 'ucgen' | 'kare';
  /** her örnek: köşeler (üçgen 3, kare 4) + merkez; son örneğin merkezi null (?) */
  ornekler: (number | null)[][];
}
export interface MatD {
  tur: MatTur;
  /** Sorunun üstündeki kısa yönerge */
  baslik: string;
  /** Büyük gösterilecek satırlar ("A + B = 60" …); son satır genelde "? " içerir */
  satirlar: string[];
  sekil?: MatSekil;
  cevap: number;
  /** İpucu açıklaması (kural) */
  kural: string;
  /** Son gönderilen yanıt */
  giris: string | null;
  yanlis: number;
  cozuldu: boolean;
}
/** Tek hamle: yanıtı gönder. Yanlışsa deneme sayısı artar; biçimsizse null. */
export type MatH = { t: 'cevap'; deger: string };

type Soru = Omit<MatD, 'giris' | 'yanlis' | 'cozuldu'>;
const say = (n: number) => (n < 0 ? `−${-n}` : `${n}`);

/* ------------------------------------------------------------ ilkokul ------------------------------------------------------------ */
function ilkokul(r: Rng, o: number): Soru {
  const M = egri(o, 10, 50);
  const tur = sec(r, ['islem', 'denklem', 'dizi', 'sekil'] as const);
  if (tur === 'islem') {
    const a = arasi(r, 2, M), b = arasi(r, 1, M);
    if (r() < 0.5) return { tur, baslik: 'Kutuya hangi sayı gelmeli?', satirlar: [`□ + ${b} = ${a + b}`], cevap: a, kural: `□ = ${a + b} − ${b}` };
    return { tur, baslik: 'Kutuya hangi sayı gelmeli?', satirlar: [`${a + b} − □ = ${a}`], cevap: b, kural: `□ = ${a + b} − ${a}` };
  }
  if (tur === 'denklem') {
    const a = arasi(r, 1, Math.ceil(M / 2)), b = arasi(r, 1, Math.ceil(M / 2));
    if (o < 0.4) return { tur, baslik: 'Harfin değeri kaç?', satirlar: [`A + ${b} = ${a + b}`, 'A = ?'], cevap: a, kural: `A = ${a + b} − ${b}` };
    return { tur, baslik: 'Harflerin değerini bul.', satirlar: [`A + A = ${2 * a}`, `A + B = ${a + b}`, 'B = ?'], cevap: b, kural: `Önce A = ${2 * a} ÷ 2 = ${a}, sonra B = ${a + b} − ${a}` };
  }
  if (tur === 'dizi') {
    const k = arasi(r, 2, Math.max(3, Math.round(M / 6)));
    const azal = r() < 0.35;
    const s = azal ? arasi(r, 5 * k, 5 * k + M) : arasi(r, 1, M);
    const l = Array.from({ length: 5 }, (_, i) => s + (azal ? -k : k) * i);
    return { tur, baslik: 'Dizide sıradaki sayı kaç?', satirlar: [`${l.slice(0, 4).join(', ')}, ?`], cevap: l[4], kural: `Her adımda ${azal ? '−' : '+'}${k}` };
  }
  const ornekler = Array.from({ length: 4 }, () => { const a = arasi(r, 1, 9), b = arasi(r, 1, 9), c = arasi(r, 1, 9); return [a, b, c, a + b + c]; });
  const cevap = ornekler[3][3]; (ornekler[3] as (number | null)[])[3] = null;
  return { tur, baslik: 'Ortadaki sayı nasıl bulunuyor?', satirlar: [], sekil: { bicim: 'ucgen', ornekler }, cevap, kural: 'Ortadaki sayı = köşelerin toplamı' };
}

/* ------------------------------------------------------------ ortaokul ------------------------------------------------------------ */
function ortaokul(r: Rng, o: number): Soru {
  const tur = sec(r, ['denklem', 'denklem', 'islem', 'dizi', 'sekil'] as const);
  if (tur === 'denklem') {
    if (r() < 0.5) {
      const B = arasi(r, 2, egri(o, 8, 15)), m = arasi(r, 2, egri(o, 5, 9)), A = B * m;
      const carp = r() < 0.4;
      return { tur, baslik: 'Harflerin değerini bul.', satirlar: [`A + B = ${A + B}`, `A − B = ${A - B}`, carp ? 'A × B = ?' : 'A ÷ B = ?'], cevap: carp ? A * B : m, kural: `İki denklemi topla: 2A = ${2 * A}, yani A = ${A}, B = ${B}` };
    }
    const b = arasi(r, 2, 5), e = arasi(r, 2, b === 2 ? egri(o, 5, 9) : b === 3 ? 4 : 3);
    return { tur, baslik: 'Kutuya hangi sayı gelmeli?', satirlar: [`${b}^□ = ${b ** e}`], cevap: e, kural: `${b} sayısını kendisiyle kaç kez çarparsan ${b ** e} olur?` };
  }
  if (tur === 'islem') {
    const x = arasi(r, 2, egri(o, 12, 25)), m = arasi(r, 2, 9), c = arasi(r, 1, 20);
    return { tur, baslik: 'Kutuya hangi sayı gelmeli?', satirlar: [`(□ × ${m}) − ${c} = ${x * m - c}`], cevap: x, kural: `□ = (${x * m - c} + ${c}) ÷ ${m}` };
  }
  if (tur === 'dizi') {
    const c = sec(r, ['geo', 'alt', 'kare'] as const);
    if (c === 'geo') { const k = arasi(r, 2, 3), s = arasi(r, 1, 5); const l = Array.from({ length: 5 }, (_, i) => s * k ** i); return { tur, baslik: 'Dizide sıradaki sayı kaç?', satirlar: [`${l.slice(0, 4).join(', ')}, ?`], cevap: l[4], kural: `Her adımda ×${k}` }; }
    if (c === 'alt') {
      const a = arasi(r, 3, 9), b = arasi(r, 1, a - 1), s = arasi(r, 1, 20);
      const l = [s]; for (let i = 1; i < 6; i++) l.push(l[i - 1] + (i % 2 ? a : -b));
      return { tur, baslik: 'Dizide sıradaki sayı kaç?', satirlar: [`${l.slice(0, 5).join(', ')}, ?`], cevap: l[5], kural: `Sırayla +${a}, −${b}` };
    }
    const k = arasi(r, 0, 5), s = arasi(r, 1, 5);
    const l = Array.from({ length: 5 }, (_, i) => (s + i) ** 2 + k);
    return { tur, baslik: 'Dizide sıradaki sayı kaç?', satirlar: [`${l.slice(0, 4).join(', ')}, ?`], cevap: l[4], kural: k ? `Kare sayıların ${k} fazlası: ${s}²+${k}, ${s + 1}²+${k} …` : `Kare sayılar: ${s}², ${s + 1}² …` };
  }
  if (r() < 0.5) {
    const ornekler = Array.from({ length: 4 }, () => { const a = arasi(r, 2, 9), b = arasi(r, 2, 9), c = arasi(r, 1, a * b - 1); return [a, b, c, a * b - c]; });
    const cevap = ornekler[3][3]; (ornekler[3] as (number | null)[])[3] = null;
    return { tur, baslik: 'Ortadaki sayı nasıl bulunuyor?', satirlar: [], sekil: { bicim: 'ucgen', ornekler }, cevap, kural: 'Ortadaki = üstteki iki köşenin çarpımı − alttaki köşe' };
  }
  const ornekler = Array.from({ length: 4 }, () => { const a = arasi(r, 1, 9), b = arasi(r, 1, 9), c = arasi(r, 1, 9), d = arasi(r, 1, 9); return [a, b, c, d, a * b + c * d]; });
  const cevap = ornekler[3][4]; (ornekler[3] as (number | null)[])[4] = null;
  return { tur, baslik: 'Ortadaki sayı nasıl bulunuyor?', satirlar: [], sekil: { bicim: 'kare', ornekler }, cevap, kural: 'Ortadaki = üst iki köşenin çarpımı + alt iki köşenin çarpımı' };
}

/* ------------------------------------------------------------ lise ------------------------------------------------------------ */
const fakt = (n: number): number => (n <= 1 ? 1 : n * fakt(n - 1));
function lise(r: Rng, o: number): Soru {
  const tur = sec(r, ['denklem', 'denklem', 'islem', 'islem', 'dizi', 'sekil'] as const);
  if (tur === 'denklem') {
    if (r() < 0.6) {
      const R = egri(o, 6, 12);
      let A = arasi(r, -R, R), B = arasi(r, -R, R);
      if (A === 0) A = 3; if (B === 0) B = -2;
      const p = arasi(r, 2, 5), q = arasi(r, 2, 5), s = arasi(r, 1, 4);
      const sor = sec(r, ['A × B', 'A + B', 'A − B'] as const);
      const cevap = sor === 'A × B' ? A * B : sor === 'A + B' ? A + B : A - B;
      return { tur, baslik: 'Denklem sistemini çöz.', satirlar: [`${p}A + ${q}B = ${say(p * A + q * B)}`, `A − ${s}B = ${say(A - s * B)}`, `${sor} = ?`], cevap, kural: `İkinci denklemden A = ${say(A - s * B)} + ${s}B; birinciye koy. (A = ${say(A)}, B = ${say(B)})` };
    }
    const n = arasi(r, 5, egri(o, 7, 10)), k = arasi(r, 2, 3);
    return { tur, baslik: 'İşlemin sonucu kaç?', satirlar: [`${n}! ÷ ${n - k}! = ?`], cevap: fakt(n) / fakt(n - k), kural: `${n}! ÷ ${n - k}! = ${Array.from({ length: k }, (_, i) => n - i).join(' × ')}` };
  }
  if (tur === 'islem') {
    const c = sec(r, ['kok', 'kup', 'mod'] as const);
    if (c === 'kok') { const a = arasi(r, 11, egri(o, 16, 30)), b = arasi(r, 2, 12); return { tur, baslik: 'İşlemin sonucu kaç?', satirlar: [`√${a * a} − √${b * b} = ?`], cevap: a - b, kural: `√${a * a} = ${a}, √${b * b} = ${b}` }; }
    if (c === 'kup') { const a = arasi(r, 2, egri(o, 6, 12)), b = arasi(r, 2, 15); return { tur, baslik: 'İşlemin sonucu kaç?', satirlar: [`∛${a ** 3} + √${b * b} = ?`], cevap: a + b, kural: `∛${a ** 3} = ${a}, √${b * b} = ${b}` }; }
    const a = arasi(r, 7, 40), b = arasi(r, 3, egri(o, 20, 60)), m = arasi(r, 4, 13);
    return { tur, baslik: 'Kalanı bul.', satirlar: [`(${a} × ${b}) mod ${m} = ?`], cevap: (a * b) % m, kural: `${a} × ${b} = ${a * b}; ${m}'e bölümünden kalan` };
  }
  if (tur === 'dizi') {
    const c = sec(r, ['fib', 'fark', 'kup'] as const);
    if (c === 'fib') { const l = [arasi(r, 1, 6), arasi(r, 2, 9)]; for (let i = 2; i < 7; i++) l.push(l[i - 1] + l[i - 2]); return { tur, baslik: 'Dizide sıradaki sayı kaç?', satirlar: [`${l.slice(0, 6).join(', ')}, ?`], cevap: l[6], kural: 'Her sayı, önceki iki sayının toplamı' }; }
    if (c === 'fark') {
      const s = arasi(r, 1, 20), d0 = arasi(r, 1, 6), dd = arasi(r, 2, 5);
      const l = [s]; for (let i = 1; i < 6; i++) l.push(l[i - 1] + d0 + dd * (i - 1));
      return { tur, baslik: 'Dizide sıradaki sayı kaç?', satirlar: [`${l.slice(0, 5).join(', ')}, ?`], cevap: l[5], kural: `Farklar ${dd}'er artıyor: +${d0}, +${d0 + dd}, +${d0 + 2 * dd} …` };
    }
    const s = arasi(r, 1, 4), k = arasi(r, -3, 5);
    const l = Array.from({ length: 5 }, (_, i) => (s + i) ** 3 + k);
    return { tur, baslik: 'Dizide sıradaki sayı kaç?', satirlar: [`${l.slice(0, 4).join(', ')}, ?`], cevap: l[4], kural: `Küp sayılar${k ? ` ${k > 0 ? '+' : '−'} ${Math.abs(k)}` : ''}: ${s}³, ${s + 1}³ …` };
  }
  if (r() < 0.5) {
    const ornekler = Array.from({ length: 4 }, () => { const a = arasi(r, 2, 9), b = arasi(r, 1, 9), c = arasi(r, 1, 9), d = arasi(r, 2, 9); return [a, b, c, d, a * d - b * c]; });
    const cevap = ornekler[3][4]; (ornekler[3] as (number | null)[])[4] = null;
    return { tur, baslik: 'Ortadaki sayı nasıl bulunuyor?', satirlar: [], sekil: { bicim: 'kare', ornekler }, cevap, kural: 'Ortadaki = (sol üst × sağ alt) − (sağ üst × sol alt)' };
  }
  const ornekler = Array.from({ length: 4 }, () => { const a = arasi(r, 1, 9), b = arasi(r, 1, 9), c = arasi(r, 2, 9); return [a, b, c, (a + b) * c]; });
  const cevap = ornekler[3][3]; (ornekler[3] as (number | null)[])[3] = null;
  return { tur, baslik: 'Ortadaki sayı nasıl bulunuyor?', satirlar: [], sekil: { bicim: 'ucgen', ornekler }, cevap, kural: 'Ortadaki = (üstteki iki köşenin toplamı) × alttaki köşe' };
}

const soru = (b: Baglam): Soru => (b.kademe === 'ilkokul' ? ilkokul : b.kademe === 'ortaokul' ? ortaokul : lise)(b.rng, b.oran);

export const matematikMotor: BulmacaMotor<MatD, MatH> = {
  id: 'matematik',
  ad: 'Matematik Bilmecesi',
  kisa: 'Gizli sayıyı, kuralı ya da sıradaki sayıyı bul.',
  beceri: 'Sayısal',
  kural: [
    'Soruyu ya da örnekleri dikkatle incele.',
    'Kuralı bul ve ? yerine gelecek sayıyı hesapla.',
    'Tuşlarla cevabını yaz ve GİR’e bas.',
  ],
  uret(b) {
    return { ...soru(b), giris: null, yanlis: 0, cozuldu: false };
  },
  hamle(d, h) {
    if (d.cozuldu || !h || h.t !== 'cevap' || typeof h.deger !== 'string') return null;
    const s = h.deger.trim().replace('−', '-');
    if (!/^-?\d{1,9}$/.test(s)) return null;
    const v = Number(s);
    return v === d.cevap ? { ...d, giris: s, cozuldu: true } : { ...d, giris: s, yanlis: d.yanlis + 1 };
  },
  bitti: (d) => d.cozuldu,
  ipucu: (d) => (d.cozuldu ? null : { t: 'cevap', deger: String(d.cevap) }),
  /** 1. basış yalnız kuralı, 2. basış cevabın rakamlarını gösterir */
  ipucuDerin: 2,
  /** Yanlış denemeleri geri alıp yıldız kurtarmak olmasın */
  geriAlYok: true,
  hedefHamle: () => 1,
  ozet: (d) => ({ denklem: 'Harf denklemi', sekil: 'Şekil örüntüsü', dizi: 'Sayı dizisi', islem: 'İşlem kutusu' })[d.tur],
};
