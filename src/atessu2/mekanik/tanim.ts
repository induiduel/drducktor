/**
 * Mekanik tanımları — bölüm verisindeki düzenek alanları.
 * Her mekanizmanın verisi ayrı alanda durur (kare birimi; x/y sol üst köşe).
 * World bunları yüklerken `durum`a çevirir; çizim katmanı yalnız durumu okur.
 */

/** Akıntı şeridi: içindeki gövdeleri dx kare/sn ile sürükler (dx + sağa). */
export interface AkintiTanim { x: number; y: number; w: number; h: number; dx: number }

/** Gelgit havzası: su yüzeyi `alt` ile `ust` arasında periyot saniyede gidip gelir. */
export interface GelgitTanim { x: number; w: number; ust: number; alt: number; periyot: number; faz?: number; /** su yüksekken etkin hedef (düğme gibi) */ hedef?: string }

/** Donan akıntı: `x`…`x+w` sütunlarındaki su periyodun ilk yarısında buzdur (Kor üstünden geçer). */
export interface BuzTanim { x: number; w: number; periyot: number; faz?: number }

/** Eğik güverte: yerde duran karakteri `yon` yönüne kaydırır. */
export interface GuverteTanim { x: number; y: number; w: number; h: number; yon: 1 | -1 }

/** Körük: periyodun ilk yarısında alandaki gövdeleri dx kare/sn ile iter. */
export interface KorukTanim { x: number; y: number; w: number; h: number; dx: number; periyot: number; faz?: number }

/** Kükürt kabarcığı: periyodun başında üstündekini `guc` hızıyla havaya fırlatır. */
export interface KukurtTanim { x: number; y: number; periyot: number; faz?: number; guc?: number }

/** Düşen kaya: periyotla `ust` satırından `alt` satırına düşer, değeni ezer. */
export interface KayaTanim { x: number; ust: number; alt: number; periyot: number; faz?: number; hedef?: string }

/** Ejder kemiği köprüsü: üstünde ikisi birden durursa kırılır (kalıcı) ve hedefi etkinleştirir. */
export interface KemikTanim { x: number; y: number; w: number; hedef: string }

/** Fener balığı: min–max sütunları arasında gidip gelir; karanlıkta ışık taşır (yalnız görünüm). */
export interface FenerTanim { x: number; y: number; min: number; max: number; periyot: number; faz?: number }

/** Hava kabarcığı: Kor'a değince `HAVA_SURE` sn suya dayanıklılık verir; sonra kaynağında yenilenir. */
export interface KabarcikTanim { x: number; y: number }

/** Gölge bulutu: Damla'ya değince `BULUT_SURE` sn lava dayanıklılık verir. */
export interface BulutTanim { x: number; y: number }

/** Dönen salon: periyodun ilk yarısında hedef etkin, `ters` verilmişse ikinci yarıda. */
export interface SalonTanim { hedef: string; periyot: number; faz?: number; ters?: boolean }

/** Lav sörfü: şeritteki karakterleri dx ile sürükler; üstündeyken Damla lavda yanmaz. */
export interface SurfTanim { x: number; y: number; w: number; h: number; dx: number }

/** Işınlanma çifti: bir çembere giren çıkar. */
export interface IsinlanmaTanim { ax: number; ay: number; bx: number; by: number }

/** Boru: üstüne basan karakteri `yon` yönüne, `guc` ile fırlatır (namlu). */
export interface BoruTanim { x: number; y: number; yon: 1 | -1; guc?: number }

/** Mıknatıs: çevresindeki tahta kutuları `guc` ile kendine çeker. */
export interface MiktarisTanim { x: number; y: number; yaricap: number; guc?: number }

/** Büyüyen sarmaşık: zamanla yukarı uzar; olgunlaşınca tırmanılabilir (merdiven gibi). */
export interface SarmasikTanim { x: number; y: number; boy: number; sure: number; faz?: number }

/** Hareketli vagon: iki nokta arasında gidip gelir; üstündekini taşır. */
export interface VagonTanim { x: number; y: number; w: number; bx: number; by: number; periyot: number; faz?: number }

/** Kırılgan bulut: üstünde `sure` sn durulunca dağılır; `yenilen` sn sonra geri gelir. */
export interface BulutKirilganTanim { x: number; y: number; w: number; sure?: number; yenilen?: number }

/** Diken: değen karakteri öldürür. `grup` verilirse yalnız o grup etkinken çıkar. */
export interface DikenTanim {
  x: number; y: number;
  genislik?: number; yukseklik?: number;
  yon?: 'yukari' | 'asagi' | 'sol' | 'sag';
  /** 0/boş: her zaman çıkık · 1–8: düğme/kol grubu */
  grup?: number;
}

/** Testere: iki nokta arasında gidip gelen döner bıçak; değeni öldürür. */
export interface TestereTanim {
  x: number; y: number;
  yon?: 'yatay' | 'dikey';
  /** kare cinsinden gidiş mesafesi (merkezden iki yana) */
  menzil?: number;
  periyot?: number; faz?: number; yaricap?: number;
}

/** Yay: üstüne basanı `guc` ile yukarı fırlatır (sıçrama tahtası). */
export interface YayTanim { x: number; y: number; guc?: number }

/** Taşıma bandı: katı yüzey; üstündekileri `dx` kare/sn ile sürükler. */
export interface BantTanim { x: number; y: number; genislik?: number; dx: number; grup?: number }

/** Vantilatör: alanındaki gövdeleri sürekli `yon` yönüne üfler; `grup` ile açılır/kapanır. */
export interface VantilatorTanim {
  x: number; y: number; genislik?: number; yukseklik?: number;
  yon?: 'yukari' | 'asagi' | 'sag' | 'sol';
  guc?: number; grup?: number;
}

/** Musluk: `grup` etkinken lav/su salar, kapanınca boşalır; havuzu kendi doldurur. */
export interface MuslukTanim {
  x: number; y: number; genislik?: number;
  tur: 'L' | 'S';
  grup?: number;
  /** doluş hızı (1/sn, vars. 2.5) */
  hiz?: number;
}

/** Taşkın: sıvı yüzeyi `alt` satırından `ust` satırına yükselir (kovalamaca). */
export interface TaskinTanim {
  tur: 'L' | 'S' | 'Z';
  x?: number; genislik?: number;
  ust: number; alt: number; sure: number; faz?: number;
  /** true: tepeye varınca başa döner; false: tepeye varınca durur */
  dongu?: boolean;
  /** yarıdan yüksekken etkinleşecek hedef (ör. 'grup:2') */
  hedef?: string;
}

/** Ayna: ışık huzmesini 45° yansıtır. */
export interface AynaTanim { x: number; y: number; egik: '/' | '\\' }

/** Işık kaynağı + aynalar + alıcı: huzme alıcıya ulaşırsa `hedef` etkinleşir. */
export interface IsikTanim {
  x: number; y: number;
  yon: 'sag' | 'sol' | 'yukari' | 'asagi';
  hedef: string;
  alici?: { x: number; y: number };
  aynalar?: AynaTanim[];
}

/** Bütün mekanizma verisi; bölüm tanımında tek alanda toplanır. */
export interface MekanikVeri {
  akintilar?: AkintiTanim[];
  gelgitler?: GelgitTanim[];
  buzlar?: BuzTanim[];
  guverteler?: GuverteTanim[];
  korukler?: KorukTanim[];
  kukurtler?: KukurtTanim[];
  kayalar?: KayaTanim[];
  kemikler?: KemikTanim[];
  fenerler?: FenerTanim[];
  kabarciklar?: KabarcikTanim[];
  bulutlar?: BulutTanim[];
  salonlar?: SalonTanim[];
  surfler?: SurfTanim[];
  isinlanmalar?: IsinlanmaTanim[];
  borular?: BoruTanim[];
  miktaraslar?: MiktarisTanim[];
  sarmasiklar?: SarmasikTanim[];
  vagonlar?: VagonTanim[];
  kirilganBulutlar?: BulutKirilganTanim[];

  // ── klasik Ateş ve Su mekanikleri (ek paket) ──
  dikenler?: DikenTanim[];
  testereler?: TestereTanim[];
  yaylar?: YayTanim[];
  bantlar?: BantTanim[];
  vantilatorler?: VantilatorTanim[];
  musluklar?: MuslukTanim[];
  taskinlar?: TaskinTanim[];
  isiklar?: IsikTanim[];
}
