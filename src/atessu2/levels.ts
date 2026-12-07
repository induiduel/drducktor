/**
 * Bölümler. Izgara karakterleri:
 *  # kaya · . boş · L lav · S su · Z zehir (sıvılar zemin çukurudur: içine girilir, kendi sıvısında yüzülür, yanlışında sönülür;
 *  zehir ikisini de söndürür) · F ateş perdesi (Damla geçemez; su balonu söndürür)
 *  K Kor · D Damla · r ateş elması · b su elması · f Kor kapısı · d Damla kapısı (kapı bu hücre ve üstünü kaplar)
 *  B tahta kutu (yüzer, yanar) · T taş blok (ağır, batar) · k kütük (yuvarlanır, yüzer, yanar) · I buz bloğu (kayar, yüzer, lavda erir) · C sandık (açılınca iki elmas)
 *  t meşale · u sönük meşale (ateş topu yakar) · V buhar bacası (yukarı akım) · M / N canavar (atışla arınır)
 *  1-4 düğme (grup) · 5-8 kol (grup = rakam − 4)
 * Hücre birimli ek düzenekler: platformlar (asansör/geçit; grupla ya da salınımla), plakalar (basma plakası, kütle ≥ 2),
 * köprüler (kalkan köprü: menteşe hücresi, uzunluk, yön), halatlar (tavana asılı platform; ateş topu halatı yakar),
 * makaralar (iki kefe: ağır taraf iner), çarklar (itildikçe sarılır, bağlı geçidi kaldırır).
 */
export type Tema = 'orman' | 'magara' | 'kuru' | 'tapinak' | 'karanlik';
export interface PlatformTanim { x: number; y: number; w: number; h: number; bx: number; by: number; grup: number; salinim?: boolean; hiz?: number; tur?: 'tas' | 'gecit' | 'asansor' }
export interface BolumTanim {
  id: string;
  ad: string;
  /** bölüm başında kısa ipucu (boş olabilir); hikâye bölgenindir (harita.ts) */
  hikaye: string;
  tema: Tema;
  karanlik?: boolean;
  harita: string[];
  platformlar?: PlatformTanim[];
  plakalar?: { x: number; y: number; grup: number }[];
  /** düğmeler (kare birimi): tek karakter basabilir, basılı tutuldukça etkin */
  dugmeler?: { x: number; y: number; grup: number }[];
  /** kollar (kare birimi): yürüyerek çevrilir; kalici ise bir kez açılınca kapanmaz */
  kollar?: { x: number; y: number; grup: number; kalici?: boolean }[];
  kopruler?: { x: number; y: number; uz: number; yon: 1 | -1; grup: number }[];
  halatlar?: { ax: number; ay: number; x: number; y: number; w: number }[];
  makaralar?: { ax: number; ay: number; bx: number; by: number; w: number; menzil: number; ustY: number }[];
  carklar?: { x: number; y: number; gecit: { x: number; y: number; w: number; h: number; bx: number; by: number } }[];
  /** ek mekanizmalar (akıntı, buz, gelgit, körük…) — her biri kendi alanında */
  mekanik?: MekanikVeri;
  /** etkileşilebilir ögeler: tüccar, can çeşmesi, tabela (kare birimi, alt-orta nokta) */
  etkilesimler?: EtkilesimTanim[];
  /** karakter canı (vars. 1 = klasik tek dokunuş; 3 = darbelerde bir can eksilir) */
  can?: number;
}

export type EtkilesimTur = 'tuccar' | 'cesme' | 'tabela';

export interface EtkilesimTanim {
  /** kare birimi: ögenin durduğu zemin hücresinin üstü (ayak hizası) */
  x: number;
  y: number;
  tur: EtkilesimTur;
  /** tüccarın/tabelanın adı */
  ad?: string;
  /** tabela metni ya da tüccarın karşılama sözü */
  metin?: string;
  /** tüccarda satılan iksirler (tanımsızsa varsayılan katalog) */
  satilan?: string[];
}

import { derle, type Derlenmis } from './tasarim/derle';
import { BOLUM_TARIFLERI } from './tasarim/bolumTarifleri';
import type { MekanikVeri } from './mekanik/tanim';
export type { MekanikVeri };

/** bütün bölümler tariflerden derlenir (tasarim/bolumTarifleri.ts); ızgara elle yazılmaz */
export const DERLENMIS: Derlenmis[] = BOLUM_TARIFLERI.map(derle);
export const BOLUMLER: BolumTanim[] = DERLENMIS.map((d) => d.bolum);
