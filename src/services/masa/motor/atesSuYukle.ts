/**
 * Ateş ve Su sayfalı yükleme (istemci): bölüm gövdeleri bölge başına ayrı paket parçasıdır (atesSuVeri/p/<parca>.ts),
 * `import()` ile gelir ve `bolumKaydet` ile eşzamanlı `bolumBul` önbelleğine girer. Sunucu/sınamada her şey zaten yüklüdür.
 * Bölge `b` iki parçadır: hikâye bölümleri `b` ve o bölgenin yan bölümleri `yan-b`.
 */
import { bolumBilgi, bolumBul, bolumKaydet, type AtesSuBolum } from './atesSuBolumler';
import { BOLGELER } from './atesSuHarita';
import { PARCALAR } from './atesSuVeri/parcalar';

const yuklenen = new Map<string, Promise<void>>();

/** bir parçayı yükler (bir kez; hata olursa sonraki çağrı yeniden dener) */
export function parcaYukle(parca: string): Promise<void> {
  const y = PARCALAR[parca];
  if (!y) return Promise.resolve();
  let p = yuklenen.get(parca);
  if (!p) {
    p = y().then((m) => bolumKaydet(m.default)).catch((e) => { yuklenen.delete(parca); throw e; });
    yuklenen.set(parca, p);
  }
  return p;
}

/** bölümün gövdesini yükler; zaten yüklüyse hemen döner */
export async function bolumYukle(id: string): Promise<AtesSuBolum | undefined> {
  const hazir = bolumBul(id);
  if (hazir) return hazir;
  const bilgi = bolumBilgi(id);
  if (!bilgi) return undefined;
  await parcaYukle(bilgi.parca);
  return bolumBul(id);
}

/** bölgenin (hikâye + yan) parçaları; `komsu` verilirse haritadaki önceki/sonraki bölge de (arka planda) */
export function bolgeYukle(bolge: string, komsu = false): Promise<void> {
  const i = BOLGELER.findIndex((b) => b.id === bolge);
  const ids = komsu && i >= 0 ? BOLGELER.slice(Math.max(0, i - 1), i + 2).map((b) => b.id) : [bolge];
  return Promise.all(ids.flatMap((b) => [parcaYukle(b), parcaYukle(`yan-${b}`)])).then(() => undefined);
}

/** düzenleyici gibi her şeyi isteyen yerler için */
export const tumunuYukle = () => Promise.all(Object.keys(PARCALAR).map(parcaYukle)).then(() => undefined);
