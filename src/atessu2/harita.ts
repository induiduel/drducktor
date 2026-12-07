/**
 * Ateş ve Su 2 — dünya haritası (eski oyundaki gibi): bölgeler soldan sağa TEK SIRA dizilir, yol bölgeler içinde zikzak çizer.
 * Duraklar x ekseninde hep ileri gittiği için yol hiçbir zaman kendini kesmez (çizgiler üst üste binmez).
 * Açılmamış bölgenin üstünde sis durur; bölgenin ilk durağı açılınca sis kalkar.
 * Düzen veriden HESAPLANIR (koordinat elle yazılmaz): yeni bölüm/bölge eklemek için yalnız `bolumler` listesine id eklenir.
 */
import type { Tema } from './levels';

/** Haritadaki her bölgenin doğa silueti: ada dokusu ve büyük yer işareti bu tipe göre çizilir. */
export type BolgeGorsel = 'orman' | 'vadi' | 'magara' | 'bataklik' | 'ocak' | 'zirve';

export interface HaritaBolge {
  id: string; ad: string; tema: Tema; aciklama: string;
  /** bölgeye ilk girişte bir kez gösterilen hikâye (yaklaşık 3–5 bölümde bir) */ giris: string;
  /** bu bölgedeki bölümler, oynanış sırasıyla */ bolumler: string[];
  /** haritada bölgeye özel renk (verilmezse temanın rengi) */ renk?: [string, string];
  /** ada ve yer işareti sanatı (adına uygun doğa biçimi) */
  gorsel: BolgeGorsel;
  /** harita üzerindeki vurgu rengi: medalyon halkası, yol ışıması, parçacıklar */
  vurgu: string;
  /** bölge adının altında görünen kısa doğa etiketi */
  tur: string;
}
export interface HaritaDurak { bolum: string; bolge: string; x: number; y: number; sira: number }
export interface BolgeAlan { bolge: HaritaBolge; x0: number; x1: number; ilk: number }

export const HARITA_YUK = 760;
const DURAK_ARA = 126, BOLGE_PAY = 76, BOLGE_ARA = 28;

export const HARITA_BOLGELERI: HaritaBolge[] = [
  {
    id: 'orman', ad: 'Kıvılcım Ormanı', tema: 'orman', bolumler: ['orman1', 'orman2', 'orman3', 'orman4', 'orman5', 'orman6', 'orman7', 'orman8', 'orman9', 'orman10'],
    aciklama: 'Yosunlu taşlar, sıvı çukurları, kökler arasında kalkan köprüler ve lav gölünün üstünde halatlı sallar.',
    giris: 'Simyacı Dr. Ducktor\'un laboratuvarından kaçan Kor ile Damla, ormanın altındaki eski tapınakta uyanır. Biri ateş, biri su; ayrı düşerlerse sönerler. Profesörün arkasında bıraktığı harita parçalarını izleyerek ormandan çıkmalılar.',
    gorsel: 'orman', vurgu: '#a8e05a', tur: 'Kadim koru · kıvılcım tohumları',
  },
  {
    id: 'vadi', ad: 'Kuru Vadi', tema: 'kuru', bolumler: ['vadi1', 'vadi2', 'vadi3', 'vadi4', 'vadi5', 'vadi6', 'vadi7', 'vadi8', 'vadi9', 'vadi10'],
    aciklama: 'Çatlak toprak, buhar bacaları, körükler ve kükürt gölleri; vadiyi kızgın canavarlar korur.',
    giris: 'Orman bitince kızgın bir vadi başlar. Toprağın çatlaklarından buhar fışkırır; profesörün eski makineleri hâlâ çalışıyor. Bacaların akımına binin, körüklerin rüzgârını kollayın.',
    gorsel: 'vadi', vurgu: '#ff9a4a', tur: 'Kızıl kanyon · buhar bacaları',
  },
  {
    id: 'magara', ad: 'Yankı Mağaraları', tema: 'karanlik', bolumler: ['magara1', 'magara2', 'magara3', 'magara4', 'magara5', 'magara6', 'magara7', 'magara8', 'magara9', 'magara10'],
    aciklama: 'Zifiri karanlık; yankı kristalleri, ışınlanma çemberleri, borular ve derin kuyular.',
    giris: 'Vadinin sonunda mağaranın ağzı açılır. İçerisi zifiri karanlık: Kor\'un alevi ve Damla\'nın ışıltısı tek ışığınız. Fısıltılar yankılanıyor; laboratuvarın kapısı derinlerde bir yerde.',
    gorsel: 'magara', vurgu: '#7ce8ff', tur: 'Yankı kristalleri · derin kuyular',
  },
  {
    id: 'bataklik', ad: 'Sisli Bataklık', tema: 'magara', renk: ['#1f3a2e', '#7fd8a0'], bolumler: ['bataklik1', 'bataklik2', 'bataklik3', 'bataklik4', 'bataklik5', 'bataklik6', 'bataklik7', 'bataklik8', 'bataklik9', 'bataklik10'],
    aciklama: 'Gelgit havuzları, kırılgan bulutlar, lav sörfü ve gölge bulutları; her adım bir zamanlama.',
    giris: 'Mağaradan çıkınca sisli bir bataklık uzanır. Su yükselip iner, bulutlar dağılır, lav ırmak gibi akar. Kor ile Damla birbirine kenetlenmeli: biri yanarsa öbürü söner.',
    gorsel: 'bataklik', vurgu: '#9fe07a', tur: 'Gelgit havuzları · sisli sazlık',
  },
  {
    id: 'ocak', ad: 'Demirci Ocağı', tema: 'kuru', renk: ['#4a2a1a', '#e8a050'], bolumler: ['ocak1', 'ocak2', 'ocak3', 'ocak4', 'ocak5', 'ocak6', 'ocak7', 'ocak8', 'ocak9', 'ocak10'],
    aciklama: 'Maden vagonları, mıknatıslar, kemik köprüler ve dönen salonlar; eski makinelerin yuvası.',
    giris: 'Bataklığın ötesinde dumanı tüten bir ocak var. Vagonlar raylarda gıcırdıyor, mıknatıslar kutuları çekiyor. Profesörün izleri burada; madenin kalbine inmek gerek.',
    gorsel: 'ocak', vurgu: '#ff9a3c', tur: 'Kor ocak · lav damarları',
  },
];

/** düzeni hesaplar: bölge alanları, duraklar (zikzak), toplam genişlik */
export function haritaDuzeni(bolgeler = HARITA_BOLGELERI): { gen: number; alanlar: BolgeAlan[]; duraklar: HaritaDurak[] } {
  const alanlar: BolgeAlan[] = [], duraklar: HaritaDurak[] = [];
  let x = 40, sira = 0;
  for (const b of bolgeler) {
    const x0 = x;
    alanlar.push({ bolge: b, x0, x1: 0, ilk: sira });
    b.bolumler.forEach((id, j) => {
      // zikzak: kıyıya değmeden aşağı-yukarı salınır; bölge içinde genlik değişir ki yol tekdüze görünmesin
      const yon = sira % 2 === 0 ? 1 : -1;
      const genlik = 72 + ((j * 29 + b.id.length * 11) % 44);
      duraklar.push({ bolum: id, bolge: b.id, x: x0 + BOLGE_PAY + j * DURAK_ARA, y: HARITA_YUK / 2 + 90 + yon * genlik, sira });
      sira++;
    });
    const x1 = x0 + BOLGE_PAY + (b.bolumler.length - 1) * DURAK_ARA + BOLGE_PAY;
    alanlar[alanlar.length - 1].x1 = x1;
    x = x1 + BOLGE_ARA;
  }
  return { gen: x - BOLGE_ARA + 40, alanlar, duraklar };
}

/** duraklar arası yol: yatay teğetli kübik eğriler (x tekdüze arttığından kesişmez) */
export function yolPath(d: HaritaDurak[]): string {
  if (!d.length) return '';
  let s = `M${d[0].x},${d[0].y}`;
  for (let i = 1; i < d.length; i++) {
    const a = d[i - 1], b = d[i], mx = (a.x + b.x) / 2;
    s += ` C${mx},${a.y} ${mx},${b.y} ${b.x},${b.y}`;
  }
  return s;
}

/** bir bölümün bölgesi */
export const bolumBolgesi = (id: string) => HARITA_BOLGELERI.find((b) => b.bolumler.includes(id));

/** haritayı çizer: seçili durak, açılan yollar, sisli bölgeler. Menü her açılışta yeniden çizer. */
export interface HaritaCizimGirdi {
  /** kaç durak açık (1..n): i+1 <= acik ise oynanabilir */
  acik: number;
  /** tamamlanmış durakların bölüm kimlikleri */
  bitti: Set<string>;
  /** seçili durağın sırası */
  secili: number;
  /** durak başına yıldız (0–3), yoksa undefined */
  yildiz: (i: number) => number | undefined;
  /** durak başlığı (erişilebilir ad) */
  bolumAd: (id: string) => string;
  /** seçilen durak tıklanınca */
  sec: (i: number) => void;
  /** çift tık / Enter: bölümü başlat */
  oyna: (i: number) => void;
}
export interface HaritaCizimSonuc { gen: number; duraklar: HaritaDurak[]; alanlar: BolgeAlan[]; seciliDurak: HaritaDurak | undefined }

const SVGNS = 'http://www.w3.org/2000/svg';
const TEMA_RENK: Record<string, [string, string]> = {
  orman: ['#2f5a24', '#a6d873'], tapinak: ['#7a5a2c', '#e2bd76'], kuru: ['#6b2f1c', '#ef9a5e'],
  magara: ['#28324b', '#9db0d8'], karanlik: ['#251a38', '#b49beb'],
};
const bolgeRengi = (b: HaritaBolge): [string, string] => b.renk ?? TEMA_RENK[b.tema];

export function haritaCiz(svg: SVGSVGElement, g: HaritaCizimGirdi): HaritaCizimSonuc {
  svg.textContent = '';
  const { gen, alanlar, duraklar } = haritaDuzeni();
  svg.setAttribute('viewBox', `0 0 ${gen} ${HARITA_YUK}`);
  // harita yatay kaydırılır: genişlik = yükseklik × en-boy oranı (cqh), böylece tüm duraklar okunur boyutta kalır
  svg.style.width = `${((gen / HARITA_YUK) * 100).toFixed(2)}cqh`;

  const el = <K extends keyof SVGElementTagNameMap>(ad: K, oz: Record<string, string | number>, ebeveyn: Element = svg) => {
    const e = document.createElementNS(SVGNS, ad);
    for (const [k, v] of Object.entries(oz)) e.setAttribute(k, String(v));
    ebeveyn.appendChild(e);
    return e;
  };
  const defs = el('defs', {});
  // yumuşak sis bulutu
  const sf = el('filter', { id: 'h-sis-bulanik', x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs);
  el('feGaussianBlur', { stdDeviation: 20 }, sf);
  // bölge zeminleri: tema tonunda dikey degrade
  for (const a of alanlar) {
    const grad = el('linearGradient', { id: 'hb-' + a.bolge.id, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el('stop', { offset: '0', 'stop-color': bolgeRengi(a.bolge)[1], 'stop-opacity': 0.24 }, grad);
    el('stop', { offset: '1', 'stop-color': bolgeRengi(a.bolge)[0], 'stop-opacity': 0.42 }, grad);
  }
  // seçili durak ışıması
  const isik = el('radialGradient', { id: 'h-isik' }, defs);
  el('stop', { offset: '0', 'stop-color': '#ffb257', 'stop-opacity': 0.32 }, isik);
  el('stop', { offset: '1', 'stop-color': '#ffb257', 'stop-opacity': 0 }, isik);

  el('rect', { x: 0, y: 0, width: gen, height: HARITA_YUK, rx: 22, class: 'h-zemin' });

  const durakVar = duraklar.filter((d) => d.bolum);
  const idx = (id: string) => durakVar.findIndex((d) => d.bolum === id);

  // bölge simgeleri (haritada her bölgeyi ayırt eden küçük çizgi resim)
  const BOLGE_SIMGE: Record<string, string> = {
    orman: 'M0,14 L0,4 M0,10 C-8,10 -10,4 -10,0 M0,10 C8,10 10,4 10,0 M0,6 C-5,6 -6,2 -6,-2 M0,6 C5,6 6,2 6,-2',
    vadi: 'M-12,10 L-4,2 L1,7 L6,0 L12,8 M-9,10 L-9,4 M9,10 L9,3',
    magara: 'M-10,12 L-10,-2 A10,10 0 0 1 10,-2 L10,12 M-4,12 L-4,4 A4,4 0 0 1 4,4 L4,12',
    sinama: 'M-6,10 L-6,2 L0,-6 L6,2 L6,10 M-3,10 L-3,5 L3,5 L3,10 M0,-6 L0,-9',
  };

  // bölge şeritleri, adları ve simgeleri
  for (const a of alanlar) {
    const [koyu, acik] = bolgeRengi(a.bolge);
    el('rect', { x: a.x0, y: 14, width: a.x1 - a.x0, height: HARITA_YUK - 28, rx: 18, fill: `url(#hb-${a.bolge.id})`, class: 'h-alan' });
    // bölge zemini: ince çapraz tarama (doku hissi)
    const patern = el('pattern', { id: 'hp-' + a.bolge.id, width: 14, height: 14, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(35)' }, defs);
    el('line', { x1: 0, y1: 0, x2: 0, y2: 14, stroke: acik, 'stroke-opacity': 0.14, 'stroke-width': 1 }, patern);
    el('rect', { x: a.x0, y: 14, width: a.x1 - a.x0, height: HARITA_YUK - 28, rx: 18, fill: `url(#hp-${a.bolge.id})` }, svg);
    // üst şerit: bölge adı + simge
    const orta = (a.x0 + a.x1) / 2;
    const t = el('text', { x: orta, y: 52, class: 'h-bolge', fill: acik }, svg);
    t.textContent = a.bolge.ad.toUpperCase();
    el('line', { x1: a.x0 + 22, y1: 66, x2: a.x1 - 22, y2: 66, stroke: acik, 'stroke-opacity': 0.18, 'stroke-width': 1.5 }, svg);
    const simge = BOLGE_SIMGE[a.bolge.id];
    if (simge) {
      const ik = el('path', { d: simge, transform: `translate(${a.x0 + 30},${HARITA_YUK - 38}) scale(1.05)`, fill: 'none', stroke: acik, 'stroke-opacity': 0.4, 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
      ik.setAttribute('pointer-events', 'none');
    }
    // bölge alt sınırı
    el('rect', { x: a.x0, y: 14, width: a.x1 - a.x0, height: HARITA_YUK - 28, rx: 18, fill: 'none', stroke: koyu, 'stroke-opacity': 0.75, 'stroke-width': 2 }, svg);
  }

  // uzak tepe silüeti: haritaya derinlik verir
  const tepeSil = ['M0,560'];
  for (let x = 0; x <= gen; x += 60) tepeSil.push(`L${x},${470 - Math.abs(Math.sin(x * 0.011)) * 55}`);
  tepeSil.push(`L${gen},560 Z`);
  el('path', { d: tepeSil.join(' '), fill: '#0b0705', 'fill-opacity': 0.45 }, svg);

  // yollar: soluk tümü, parlak yalnız açılmış kısım
  el('path', { d: yolPath(durakVar), class: 'h-yol' });
  el('path', { d: yolPath(durakVar.filter((_, i) => i + 1 <= g.acik)), class: 'h-yol acik' });

  // duraklar
  durakVar.forEach((d, i) => {
    const kilitli = i + 1 > g.acik;
    const bitti = g.bitti.has(d.bolum);
    const secili = i === g.secili;
    if (secili) el('circle', { cx: d.x, cy: d.y, r: 62, fill: 'url(#h-isik)' }, svg);
    const grp = el('g', {
      class: `h-durak${kilitli ? ' kilitli' : ''}${bitti ? ' bitti' : ''}${secili ? ' secili' : ''}`,
      transform: `translate(${d.x},${d.y})`,
      tabindex: kilitli ? -1 : 0,
      role: 'button',
      'aria-label': `${i + 1}. ${g.bolumAd(d.bolum)}${kilitli ? ' (kilitli)' : bitti ? ' (tamamlandı)' : ''}`,
      'aria-current': secili ? 'true' : 'false',
    });
    el('circle', { r: 24, class: 'h-halka' }, grp);
    el('circle', { r: 17, class: 'h-ic' }, grp);
    if (secili) {
      // seçili durak: dönen kesikli halka
      el('circle', { r: 30, class: 'h-secili-halka' }, grp);
    }
    if (kilitli) {
      // küçük asma kilit simgesi (emoji değil, çizgi)
      const l = el('path', { d: 'M-5.5,-1.2h11v8.4h-11z M-3.2,-1.2v-2.6a3.2,3.2 0 0,1 6.4,0v2.6', class: 'h-kilit', transform: 'translate(0,-1)' }, grp);
      l.setAttribute('fill', 'none');
      l.setAttribute('stroke', 'currentColor');
      l.setAttribute('stroke-width', '2');
      l.setAttribute('stroke-linejoin', 'round');
    } else if (bitti) {
      // tamamlanan durak: onay (çek) işareti
      const ok = el('path', { d: 'M-7,0 L-2.5,4.5 L7.5,-5', fill: 'none', stroke: 'currentColor', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, grp);
      ok.setAttribute('class', 'h-onay');
    } else {
      const t = el('text', { y: 6, class: 'h-no' }, grp);
      t.textContent = String(i + 1);
    }
    const y = g.yildiz(i);
    if (bitti && y) {
      const t = el('text', { y: -34, class: 'h-yildiz' }, grp);
      t.textContent = '★'.repeat(y) + '☆'.repeat(Math.max(0, 3 - y));
    }
    if (!kilitli) {
      grp.addEventListener('click', () => g.sec(i));
      grp.addEventListener('dblclick', () => g.oyna(i));
      grp.addEventListener('keydown', (e) => {
        const k = (e as KeyboardEvent).key;
        if (k === 'Enter' || k === ' ') { e.preventDefault(); g.oyna(i); }
        else if (k === 'ArrowRight') { e.preventDefault(); g.sec(Math.min(durakVar.length - 1, i + 1)); }
        else if (k === 'ArrowLeft') { e.preventDefault(); g.sec(Math.max(0, i - 1)); }
      });
    }
  });

  // sis: ilk durağı açılmamış bölgeyi örter; açılınca kalkar (geçiş CSS'te)
  for (const a of alanlar) {
    const ilkId = a.bolge.bolumler[0];
    const acik = idx(ilkId) >= 0 && idx(ilkId) + 1 <= g.acik;
    const sis = el('g', { class: 'h-sis' + (acik ? ' kalkti' : '') });
    el('rect', { x: a.x0 - 10, y: 0, width: a.x1 - a.x0 + 20, height: HARITA_YUK, filter: 'url(#h-sis-bulanik)', class: 'h-sis-bulut' }, sis);
    for (let k = 0; k < 5; k++) el('ellipse', { cx: a.x0 + ((k + 0.5) / 5) * (a.x1 - a.x0), cy: 140 + ((k * 97) % 300), rx: 90, ry: 50, filter: 'url(#h-sis-bulanik)', class: 'h-sis-bulut' }, sis);
    if (!acik) {
      const t = el('text', { x: (a.x0 + a.x1) / 2, y: HARITA_YUK / 2, class: 'h-sis-yazi' }, sis);
      t.textContent = 'Sisli bölge';
    }
  }

  const seciliDurak = durakVar[g.secili];
  return { gen, duraklar: durakVar, alanlar, seciliDurak };
}
