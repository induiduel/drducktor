/** Bulmaca ilerlemesi (tarayıcıda): tür → seviye → yıldız; günlük mücadele günleri ve seri */
const ANAHTAR = 'bulmaca.ilerleme', GUNLUK = 'bulmaca.gunluk';
type Ilerleme = Record<string, Record<number, number>>;
const oku = <T,>(k: string, yedek: T): T => { try { return JSON.parse(localStorage.getItem(k) || '') as T; } catch { return yedek; } };
const yaz = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* gizli kip */ } };

export const yildizlar = (id: string): Record<number, number> => oku<Ilerleme>(ANAHTAR, {})[id] || {};
export function yildizKaydet(id: string, seviye: number, y: number) {
  const l = oku<Ilerleme>(ANAHTAR, {});
  l[id] = { ...(l[id] || {}), [seviye]: Math.max(l[id]?.[seviye] || 0, y) };
  yaz(ANAHTAR, l);
}
/** Bir seviye, öncekinden en az 1 yıldız alınca açılır; her kademenin ilk seviyesi hep açıktır (lise öğrencisi baştan başlamasın) */
export const acikMi = (l: Record<number, number>, seviye: number, ks = 30) => (seviye - 1) % ks === 0 || (l[seviye - 1] || 0) >= 1;
export const toplamYildiz = (l: Record<number, number>) => Object.values(l).reduce((a, b) => a + b, 0);

export const bugun = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const gunlukler = (): Record<string, number> => oku<Record<string, number>>(GUNLUK, {});
export function gunlukKaydet(gun: string, y: number) { const l = gunlukler(); l[gun] = Math.max(l[gun] || 0, y); yaz(GUNLUK, l); }
/** Bugünden (ya da dünden) geriye kesintisiz çözülen gün sayısı */
export function seri(l = gunlukler(), t = Date.now()): number {
  let n = 0; let g = new Date(t);
  if (!l[bugun(+g)]) g = new Date(+g - 864e5);
  while (l[bugun(+g)]) { n++; g = new Date(+g - 864e5); }
  return n;
}

/** Yıldız: ipucu almadan ve hedef hamle içinde 3; bir ipucu ya da hedefin 1,5 katı içinde 2; çözen herkese en az 1 */
export function yildizHesap(hamle: number, ipucu: number, hedef?: number): number {
  const hedefte = hedef === undefined || hamle <= hedef;
  if (!ipucu && hedefte) return 3;
  if (ipucu <= 1 && (hedef === undefined || hamle <= Math.ceil(hedef * 1.5))) return 2;
  return 1;
}
