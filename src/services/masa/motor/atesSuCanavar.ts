/**
 * Ateş ve Su — canavar kataloğu ve canavar davranış fiziği (hikâye: docs/atessu-hikaye.md §3).
 *
 * Saf modül: durum düz nesne, girdi değiştirilmez, rastgelelik yalnız verilen `r`.
 * Birim ve eksenler atesSuFizik.ts ile aynı (1 kare; y aşağı artar; adım 1/60 sn).
 * Ortak fizik: yerçekimi + son hız, eksen eksen AABB kare çarpışması, uçanlar için sürtünme.
 * Davranışlar:
 *   yuru    — zeminde gezer, duvarda ya da uçurum kenarında döner (Kıvılcım Böceği, Kül Akrebi…)
 *   zipla   — aralıklarla zıplar, havada yön tutar (Toz Faresi, Kristal Köstebek sıçraması)
 *   uc      — dalgalı uçar; `ses` yakınsa uyanır ve sese süzülür (Cam Yarasa, Şimşek Martısı)
 *   bolun   — yavaş sürünür; vurulunca iki küçük parçaya bölünür (Mürekkep Balçığı)
 *   kovala  — hedefe ivmelenir, yakınken hamle yapar (patronlar)
 *   taklit  — hedefin yatay hızını aynalar (Ayna İkizi)
 *   nobet   — yerinde bekler, hedef menzile girince saldırı evresine geçer (Etobur Lale, Kurmalı Asker)
 * Arınma: `arit` canavarı dost yapar; dost canavar hedefe zarar vermez, yanında süzülür.
 */

export type Davranis = 'yuru' | 'zipla' | 'uc' | 'bolun' | 'kovala' | 'taklit' | 'nobet';
export type Zayiflik = 'ates' | 'su' | 'ikisi' | 'yok';

export interface CanavarTanim {
  id: string;
  ad: string;
  /** atesSuHarita / hikâye bölge kimliği */
  bolge: string;
  davranis: Davranis;
  /** kare/sn */
  hiz: number;
  /** genişlik × yükseklik (kare) */
  boy: [number, number];
  can: number;
  zayif: Zayiflik;
  patron?: boolean;
  aciklama: string;
}

export const CANAVARLAR: Record<string, CanavarTanim> = {
  kivilcimBocegi: { id: 'kivilcimBocegi', ad: 'Kıvılcım Böceği', bolge: 'orman', davranis: 'yuru', hiz: 1.6, boy: [0.6, 0.4], can: 1, zayif: 'su', aciklama: 'Kanatlarından kıvılcım saçar; duvara ya da kenara gelince döner.' },
  tozFaresi: { id: 'tozFaresi', ad: 'Toz Faresi', bolge: 'vadi', davranis: 'zipla', hiz: 2.4, boy: [0.6, 0.5], can: 1, zayif: 'su', aciklama: 'Kuru Vadi\'nin tozundan yapılma; durmadan zıplar, ıslanınca çamur olur.' },
  camYarasa: { id: 'camYarasa', ad: 'Cam Yarasa', bolge: 'magara', davranis: 'uc', hiz: 3, boy: [0.8, 0.5], can: 1, zayif: 'ikisi', aciklama: 'Saydam kanatlı; ses duyunca uyanır ve sesin geldiği yere süzülür.' },
  donukKugu: { id: 'donukKugu', ad: 'Donuk Kuğu', bolge: 'buz', davranis: 'kovala', hiz: 3.4, boy: [1.6, 1.8], can: 6, zayif: 'ates', patron: true, aciklama: 'Ducktor\'un ilk canavarı. Buz kanatlarıyla gölü çatlatır.' },
  kulAkrebi: { id: 'kulAkrebi', ad: 'Kül Akrebi', bolge: 'col', davranis: 'yuru', hiz: 2, boy: [0.9, 0.5], can: 2, zayif: 'su', aciklama: 'Kuyruğundaki köz iğneyle kumun altından çıkar.' },
  kurmaliAsker: { id: 'kurmaliAsker', ad: 'Kurmalı Asker', bolge: 'kule', davranis: 'nobet', hiz: 1.2, boy: [0.6, 1], can: 2, zayif: 'su', aciklama: 'Sırtındaki anahtar dönerken yürür; kurgusu bitince donup kalır.' },
  murekkepBalcigi: { id: 'murekkepBalcigi', ad: 'Mürekkep Balçığı', bolge: 'bataklik', davranis: 'bolun', hiz: 0.9, boy: [0.9, 0.6], can: 1, zayif: 'ikisi', aciklama: 'Vurulunca ikiye bölünür; en küçük parçası kaçmayı sever.' },
  simsekMartisi: { id: 'simsekMartisi', ad: 'Şimşek Martısı', bolge: 'bulut', davranis: 'uc', hiz: 4, boy: [1, 0.5], can: 2, zayif: 'su', aciklama: 'Bulutların arasından dalış yapar; kanat uçlarında şimşek çıtırdar.' },
  aynaIkizi: { id: 'aynaIkizi', ad: 'Ayna İkizi', bolge: 'ayna', davranis: 'taklit', hiz: 5.5, boy: [0.7, 0.9], can: 1, zayif: 'yok', aciklama: 'Senin her hareketini tersinden yapar. Işık huzmesiyle kırılır.' },
  magmaOrdegi: { id: 'magmaOrdegi', ad: 'Magma Ördeği', bolge: 'volkan', davranis: 'kovala', hiz: 3, boy: [1.8, 1.8], can: 8, zayif: 'su', patron: true, aciklama: 'Ducktor\'un volkandaki bekçisi; adım attığı yerde lav göletleri bırakır.' },
  pasTimsahi: { id: 'pasTimsahi', ad: 'Pas Timsahı', bolge: 'kanal', davranis: 'yuru', hiz: 1.4, boy: [1.5, 0.6], can: 3, zayif: 'ates', aciklama: 'Pas pullu çene, kanal akıntısında saklanır.' },
  robotOrdek: { id: 'robotOrdek', ad: 'Robot Ördek', bolge: 'fabrika', davranis: 'yuru', hiz: 2.2, boy: [0.8, 0.9], can: 3, zayif: 'su', aciklama: 'Ducktor\'un seri üretim yardımcısı. Suya girince kısa devre yapar.' },
  etoburLale: { id: 'etoburLale', ad: 'Etobur Lale', bolge: 'sera', davranis: 'nobet', hiz: 0, boy: [0.7, 1.2], can: 2, zayif: 'ates', aciklama: 'Saksısından ayrılmaz; yaklaşanı ısırmak için uzanır.' },
  kitapKurdu: { id: 'kitapKurdu', ad: 'Kitap Kurdu', bolge: 'kutuphane', davranis: 'yuru', hiz: 1, boy: [1.1, 0.4], can: 2, zayif: 'ates', aciklama: 'Gözlüklü, halkalı bir kurt; sayfa platformlarını kemirir.' },
  kristalKostebek: { id: 'kristalKostebek', ad: 'Kristal Köstebek', bolge: 'maden', davranis: 'zipla', hiz: 1.8, boy: [0.8, 0.6], can: 3, zayif: 'su', aciklama: 'Sırtındaki renk kristalleri hangi kapının açılacağını söyler.' },
  kondukturGolem: { id: 'kondukturGolem', ad: 'Kondüktör Golem', bolge: 'tren', davranis: 'kovala', hiz: 2.6, boy: [1.8, 2.2], can: 10, zayif: 'ikisi', patron: true, aciklama: 'Kömür ve demirden; şapkası bacadır. Düdüğü çalınca hızlanır.' },
  simyaGolgesi: { id: 'simyaGolgesi', ad: 'Simya Gölgesi', bolge: 'lab', davranis: 'uc', hiz: 2.6, boy: [0.8, 1.1], can: 2, zayif: 'ikisi', aciklama: 'Kara Kazan\'dan sızan buhar; ışıkta incelir, karanlıkta büyür.' },
};
export const CANAVAR_SIRASI = Object.keys(CANAVARLAR);

/** Hikâye karakterleri (çizim ve Macera Defteri için) */
export interface KarakterTanim { id: string; ad: string; rol: string; aciklama: string; soz: string }
export const KARAKTERLER: KarakterTanim[] = [
  { id: 'ducktor', ad: 'Dr. Ducktor', rol: 'Ördek profesör · simyacı', aciklama: 'Gündüz saygın bir bilim insanı, gece yasaklı simya yapan bir simyacı. Kibirli ama yalnız.', soz: 'Vak vak vak! Ah, pardon. Ha ha ha!' },
  { id: 'kor', ad: 'Kor', rol: 'Ateş', aciklama: 'Bir damla lavdan doğmuş küçük ateş. Aceleci, cesur, şakacı.', soz: 'Plan mı? Plan şu: koş!' },
  { id: 'damla', ad: 'Damla', rol: 'Su', aciklama: 'Bir yağmur damlasından doğmuş su. Sakin, meraklı; haritayı hep o okur.', soz: 'Sen koşarsan ben de dolarım… ama önce şu düğmeye bas.' },
  { id: 'vak', ad: 'Vak', rol: 'Ducktor\'un yardımcısı', aciklama: 'Ufak bir ördek yavrusu. Korkak ama iyi kalpli; gizlice yol gösterir.', soz: 'Ben… ben kapıyı kazara açık bıraktım. Kazara!' },
  { id: 'lili', ad: 'Kâhin Lili', rol: 'Kurbağa simyacı', aciklama: 'Bataklıkta yaşayan yaşlı kurbağa; Ducktor\'un eski hocası.', soz: 'Ateş suyu söndürmez, su ateşi boğmaz; ikisi birlikte buhar olur.' },
];

/* ------------------------------------------------------------ fizik ------------------------------------------------------------ */

export const C_YERCEKIMI = 38;
export const C_SON_HIZ = 18;
const ZIPLA_HIZ = 10;
const ZIPLA_ARA = 1.1;
const SES_MENZIL = 7;
const HAMLE_MENZIL = 2.2;
const NOBET_MENZIL = 1.6;
const E = 1e-6;

export interface CanavarDurum {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  yon: 1 | -1;
  yerde: boolean;
  /** davranış sayacı (sn): zıplama arası, uçuş dalgası, saldırı evresi */
  evre: number;
  /** uyanık mı (uçanlar sese, nöbetçiler hedefe göre) */
  uyanik: boolean;
  dost: boolean;
  can: number;
  /** boyut çarpanı (bölünenler küçülür) */
  olcek: number;
  /** son vuruştan bu yana (sn): çizim sarsıntısı ve dokunulmazlık */
  vurus: number;
}

export interface CanavarCevre {
  /** (i, j) karesi katı mı (dünya dışı katı sayılmalı) */
  kati: (i: number, j: number) => boolean;
  /** kovalanan / taklit edilen (genelde en yakın karakter) */
  hedef?: { x: number; y: number; vx: number };
  /** son duyulan ses */
  ses?: { x: number; y: number };
}

export function yeniCanavar(id: string, x: number, y: number, yon: 1 | -1 = 1): CanavarDurum {
  const t = CANAVARLAR[id];
  if (!t) throw new Error(`bilinmeyen canavar: ${id}`);
  return { id, x, y, vx: 0, vy: 0, yon, yerde: false, evre: 0, uyanik: t.davranis !== 'uc', dost: false, can: t.can, olcek: 1, vurus: 9 };
}

export const canavarBoy = (c: CanavarDurum): [number, number] => {
  const [w, h] = CANAVARLAR[c.id].boy;
  return [w * c.olcek, h * c.olcek];
};

function kutuKati(cv: CanavarCevre, x: number, y: number, w: number, h: number) {
  for (let j = Math.floor(y + E); j <= Math.floor(y + h - E); j++) for (let i = Math.floor(x + E); i <= Math.floor(x + w - E); i++) if (cv.kati(i, j)) return true;
  return false;
}

/** Eksen eksen hareket; çarpınca o eksende hız sıfırlanır. Uçanlar yerçekimi almaz. */
function hareket(c: CanavarDurum, cv: CanavarCevre, dt: number, ucar: boolean): { duvar: boolean } {
  const [w, h] = canavarBoy(c);
  if (!ucar) c.vy = Math.min(C_SON_HIZ, c.vy + C_YERCEKIMI * dt);
  let duvar = false;
  const nx = c.x + c.vx * dt;
  if (!kutuKati(cv, nx, c.y, w, h)) c.x = nx;
  else {
    duvar = true;
    c.x = c.vx > 0 ? Math.floor(nx + w) - w - E : Math.floor(nx) + 1 + E;
    c.vx = 0;
  }
  const ny = c.y + c.vy * dt;
  c.yerde = false;
  if (!kutuKati(cv, c.x, ny, w, h)) c.y = ny;
  else {
    if (c.vy > 0) { c.y = Math.floor(ny + h) - h - E; c.yerde = true; } else c.y = Math.floor(ny) + 1 + E;
    c.vy = 0;
  }
  return { duvar };
}

/** Önündeki zeminde uçurum var mı (yürüyenler döner) */
function kenarda(c: CanavarDurum, cv: CanavarCevre) {
  const [w, h] = canavarBoy(c);
  const ox = c.yon > 0 ? c.x + w + 0.05 : c.x - 0.05;
  return !cv.kati(Math.floor(ox), Math.floor(c.y + h + 0.1));
}

const yaklas = (v: number, hedef: number, ivme: number) => (v < hedef ? Math.min(hedef, v + ivme) : Math.max(hedef, v - ivme));

/** Bir adım (dt sn). Yeni durum döner. */
export function canavarAdim(c0: CanavarDurum, cv: CanavarCevre, dt: number, r: () => number): CanavarDurum {
  const c = { ...c0 };
  const t = CANAVARLAR[c.id];
  c.evre += dt; c.vurus += dt;
  const [w, h] = canavarBoy(c);
  const ortaX = c.x + w / 2, ortaY = c.y + h / 2;

  // Dost canavar: hedefin yanında süzülür (Barınak yardımcısı), çarpışmasız
  if (c.dost) {
    const hx = (cv.hedef?.x ?? ortaX) - 1.2 * c.yon, hy = (cv.hedef?.y ?? ortaY) - 1.4 + Math.sin(c.evre * 3) * 0.2;
    c.vx = (hx - ortaX) * 3; c.vy = (hy - ortaY) * 3;
    c.x += c.vx * dt; c.y += c.vy * dt;
    if (Math.abs(c.vx) > 0.2) c.yon = c.vx > 0 ? 1 : -1;
    return c;
  }

  switch (t.davranis) {
    case 'yuru': {
      c.vx = c.yon * t.hiz;
      const { duvar } = hareket(c, cv, dt, false);
      if (duvar || (c.yerde && kenarda(c, cv))) c.yon = c.yon > 0 ? -1 : 1;
      break;
    }
    case 'zipla': {
      if (c.yerde) {
        c.vx = yaklas(c.vx, 0, 30 * dt);
        if (c.evre >= ZIPLA_ARA) {
          c.evre = r() * 0.3;
          if (kenarda(c, cv) || r() < 0.2) c.yon = c.yon > 0 ? -1 : 1;
          c.vy = -ZIPLA_HIZ * (0.8 + r() * 0.3); c.vx = c.yon * t.hiz;
        }
      }
      const { duvar } = hareket(c, cv, dt, false);
      if (duvar) c.yon = c.yon > 0 ? -1 : 1;
      break;
    }
    case 'uc': {
      if (cv.ses && Math.hypot(cv.ses.x - ortaX, cv.ses.y - ortaY) < SES_MENZIL) c.uyanik = true;
      if (!c.uyanik) { c.vx = 0; c.vy = 0; break; } // tavanda asılı uyur
      const hedef = cv.ses || cv.hedef;
      const dalga = Math.sin(c.evre * 4) * 1.5;
      if (hedef) {
        const dx = hedef.x - ortaX, dy = hedef.y - ortaY, l = Math.hypot(dx, dy) || 1;
        c.vx = yaklas(c.vx, (dx / l) * t.hiz, 8 * dt);
        c.vy = yaklas(c.vy, (dy / l) * t.hiz + dalga, 8 * dt);
      } else { c.vx = yaklas(c.vx, c.yon * t.hiz, 6 * dt); c.vy = dalga; }
      const { duvar } = hareket(c, cv, dt, true);
      if (duvar) c.yon = c.yon > 0 ? -1 : 1;
      if (Math.abs(c.vx) > 0.1) c.yon = c.vx > 0 ? 1 : -1;
      break;
    }
    case 'bolun': {
      // tırtıl gibi kasılıp uzayarak ilerler: hız dalgalı
      c.vx = c.yon * t.hiz * (0.4 + 0.6 * Math.max(0, Math.sin(c.evre * 5))) / Math.max(0.5, c.olcek);
      const { duvar } = hareket(c, cv, dt, false);
      if (duvar || (c.yerde && kenarda(c, cv))) c.yon = c.yon > 0 ? -1 : 1;
      break;
    }
    case 'kovala': {
      const hx = cv.hedef ? cv.hedef.x - ortaX : 0;
      if (Math.abs(hx) > 0.2) c.yon = hx > 0 ? 1 : -1;
      const hamle = cv.hedef && Math.abs(hx) < HAMLE_MENZIL && c.yerde && c.evre > 1.5;
      if (hamle) { c.vy = -ZIPLA_HIZ * 0.9; c.vx = c.yon * t.hiz * 1.8; c.evre = 0; }
      else if (c.yerde) c.vx = yaklas(c.vx, cv.hedef ? c.yon * t.hiz : 0, 12 * dt);
      const { duvar } = hareket(c, cv, dt, false);
      if (duvar && c.yerde) { c.vy = -ZIPLA_HIZ; } // engeli atlar
      break;
    }
    case 'taklit': {
      c.vx = cv.hedef ? -cv.hedef.vx : 0;
      if (Math.abs(c.vx) > 0.1) c.yon = c.vx > 0 ? 1 : -1;
      hareket(c, cv, dt, false);
      break;
    }
    case 'nobet': {
      const yakin = cv.hedef && Math.abs(cv.hedef.x - ortaX) < NOBET_MENZIL + w / 2 && Math.abs(cv.hedef.y - ortaY) < 1.5;
      if (yakin && !c.uyanik) { c.uyanik = true; c.evre = 0; }
      if (c.uyanik && c.evre > 0.8) { c.uyanik = false; c.evre = 0; }
      if (cv.hedef) c.yon = cv.hedef.x > ortaX ? 1 : -1;
      // kurmalı asker: kurgu süresince yürür, sonra bekler
      c.vx = t.hiz > 0 && Math.floor(c.evre) % 4 < 3 && !c.uyanik ? c.yon * t.hiz : 0;
      const { duvar } = hareket(c, cv, dt, false);
      if (duvar || (c.yerde && t.hiz > 0 && kenarda(c, cv))) c.yon = c.yon > 0 ? -1 : 1;
      break;
    }
  }
  return c;
}

/** Saldırı evresinde mi (çizim: ağız açık / uzanma) */
export const saldiriyor = (c: CanavarDurum) => !c.dost && ((CANAVARLAR[c.id].davranis === 'nobet' && c.uyanik) || (CANAVARLAR[c.id].davranis === 'kovala' && c.evre < 0.35 && c.vy < 0));

/** Kutu çakışması (karakter AABB'si ile) — dost canavar zarar vermez */
export function degiyorMu(c: CanavarDurum, k: { x: number; y: number; w: number; h: number }): boolean {
  if (c.dost) return false;
  const [w, h] = canavarBoy(c);
  // nöbetçi saldırırken menzili uzar
  const ek = saldiriyor(c) && CANAVARLAR[c.id].davranis === 'nobet' ? 1.2 : 0;
  const x = c.yon > 0 ? c.x : c.x - ek;
  return x < k.x + k.w && x + w + ek > k.x && c.y < k.y + k.h && c.y + h > k.y;
}

/**
 * Vuruş: `kim` canavarın zayıflığına uyuyorsa can düşer. Dokunulmazlık 0,5 sn.
 * Dönen: yeni canavar(lar) — bölünen iki parça döner; ölen boş dizi.
 */
export function vur(c: CanavarDurum, kim: 'ates' | 'su', r: () => number): CanavarDurum[] {
  const t = CANAVARLAR[c.id];
  if (c.dost || c.vurus < 0.5) return [c];
  if (t.zayif === 'yok' || (t.zayif !== 'ikisi' && t.zayif !== kim)) return [{ ...c, vurus: 0, vy: c.vy - 3 }];
  if (t.davranis === 'bolun' && c.olcek > 0.5) {
    const o = c.olcek * 0.7, [w] = canavarBoy(c);
    const parca = (yon: 1 | -1): CanavarDurum => ({ ...c, olcek: o, yon, vx: yon * 3, vy: -5 - r() * 2, x: c.x + (yon > 0 ? w / 2 : 0), yerde: false, vurus: 0, evre: r() });
    return [parca(-1), parca(1)];
  }
  const can = c.can - 1;
  return can <= 0 ? [] : [{ ...c, can, vurus: 0, vx: -c.yon * 4, vy: -4 }];
}

/** Arınma İksiri: canavar dost olur (patronlar arınmaz, önce yenilmeli) */
export function arit(c: CanavarDurum): CanavarDurum {
  if (CANAVARLAR[c.id].patron && c.can > 0) return c;
  return { ...c, dost: true, uyanik: true, vurus: 9 };
}
