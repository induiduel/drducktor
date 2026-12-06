/**
 * Açılış menüsü: dünya haritası (bölge ve duraklar), çanta (envanter), simya tezgâhı, ayarlar.
 * Yalnız menü açıkken çalışır (oyun döngüsünü etkilemez). Veri: harita.ts, simya.ts; kayıt main.ts'de.
 */
import { BOLUMLER } from '../levels';
import { HARITA_YUK, bolumBolgesi, haritaDuzeni, yolPath } from '../harita';
import { MALZEMELER, IKSIR_SIMGE, MALZEME_SIMGE, damit, damitilabilir, tezgahTarifleri, type Canta } from '../simya';

export interface MenuKayit { acik: number; sonuc: Record<string, { sure: number; elmas: number }>; canta: Canta }
export interface MenuOlay { oyna(i: number): void; kaydet(): void }

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const SVG = 'http://www.w3.org/2000/svg';
const sureYaz = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const TEMA_RENK: Record<string, [string, string]> = {
  orman: ['#3f6b2a', '#8fc25a'], tapinak: ['#7a5a2c', '#e2bd76'], kuru: ['#6e3020', '#e08a50'], magara: ['#2f3a52', '#93a6cc'], karanlik: ['#2a1f3c', '#a184d8'],
};

export class Menu {
  private secili = 0;

  constructor(private readonly k: MenuKayit, private readonly o: MenuOlay) {
    document.querySelectorAll<HTMLButtonElement>('.sekmeler [data-sekme]').forEach((b) => b.addEventListener('click', () => this.sekmeAc(b.dataset.sekme!)));
    $('db-oyna').addEventListener('click', () => this.o.oyna(this.secili));
  }

  /** menüyü açarken: son açık durak seçilir, her şey yeniden çizilir */
  ac(sekme = 'harita', bolum?: number): void {
    this.secili = bolum ?? Math.min(this.k.acik, BOLUMLER.length) - 1;
    this.sekmeAc(sekme);
  }

  private sekmeAc(ad: string): void {
    document.querySelectorAll<HTMLButtonElement>('.sekmeler [data-sekme]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.sekme === ad)));
    for (const p of ['harita', 'canta', 'tezgah', 'ayar']) $('p-' + p).hidden = p !== ad;
    if (ad === 'harita') this.haritaCiz();
    if (ad === 'canta') this.cantaCiz();
    if (ad === 'tezgah') this.tezgahCiz();
    this.rozetler();
  }

  private rozetler(): void {
    const c = this.k.canta;
    const iksir = Object.values(c.iksir).reduce((a, b) => a + b, 0);
    const r1 = $('rozet-canta'); r1.hidden = iksir === 0; r1.textContent = String(iksir);
    const n = tezgahTarifleri().filter((t) => damitilabilir(c, t)).length;
    const r2 = $('rozet-tezgah'); r2.hidden = n === 0; r2.textContent = String(n);
  }

  /* ------------------------------ harita ------------------------------ */
  private haritaCiz(): void {
    const svg = $('harita') as unknown as SVGSVGElement;
    svg.textContent = '';
    const { gen, alanlar, duraklar } = haritaDuzeni();
    svg.setAttribute('viewBox', `0 0 ${gen} ${HARITA_YUK}`);
    svg.style.width = `${(gen / HARITA_YUK) * 100}cqh`;
    const el = <K extends keyof SVGElementTagNameMap>(ad: K, oz: Record<string, string | number>, ebeveyn: Element = svg) => {
      const e = document.createElementNS(SVG, ad); for (const [k, v] of Object.entries(oz)) e.setAttribute(k, String(v)); ebeveyn.appendChild(e); return e;
    };
    const defs = el('defs', {});
    const sf = el('filter', { id: 'sis-bulanik', x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs);
    el('feGaussianBlur', { stdDeviation: 18 }, sf);
    for (const a of alanlar) {
      const g = el('linearGradient', { id: 'hb-' + a.bolge.id, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
      el('stop', { offset: '0', 'stop-color': TEMA_RENK[a.bolge.tema][1], 'stop-opacity': 0.32 }, g);
      el('stop', { offset: '1', 'stop-color': TEMA_RENK[a.bolge.tema][0], 'stop-opacity': 0.5 }, g);
    }
    el('rect', { x: 0, y: 0, width: gen, height: HARITA_YUK, rx: 22, class: 'h-zemin' });
    const durakVar = duraklar.filter((d) => BOLUMLER.some((b) => b.id === d.bolum));
    const idx = (id: string) => BOLUMLER.findIndex((b) => b.id === id);
    // bölge şeritleri ve adları
    for (const a of alanlar) {
      el('rect', { x: a.x0, y: 14, width: a.x1 - a.x0, height: HARITA_YUK - 28, rx: 18, fill: `url(#hb-${a.bolge.id})`, class: 'h-alan' });
      const t = el('text', { x: (a.x0 + a.x1) / 2, y: 48, class: 'h-bolge' }); t.textContent = a.bolge.ad;
    }
    el('path', { d: yolPath(durakVar), class: 'h-yol' });
    el('path', { d: yolPath(durakVar.filter((d) => idx(d.bolum) + 1 <= this.k.acik)), class: 'h-yol acik' });
    for (const d of durakVar) {
      const i = idx(d.bolum);
      const kilitli = i + 1 > this.k.acik, bitti = !!this.k.sonuc[d.bolum];
      const g = el('g', { class: `h-durak${kilitli ? ' kilitli' : ''}${bitti ? ' bitti' : ''}${i === this.secili ? ' secili' : ''}`, transform: `translate(${d.x},${d.y})`, tabindex: kilitli ? -1 : 0, role: 'button', 'aria-label': `${i + 1}. ${BOLUMLER[i].ad}` });
      el('circle', { r: 26, class: 'h-halka' }, g);
      el('circle', { r: 20, class: 'h-ic' }, g);
      const t = el('text', { y: 6, class: 'h-no' }, g); t.textContent = kilitli ? '🔒' : String(i + 1);
      if (bitti) { const y = el('text', { y: -34, class: 'h-yildiz' }, g); y.textContent = '★'.repeat(this.yildiz(i)); }
      if (!kilitli) {
        g.addEventListener('click', () => { this.secili = i; this.haritaCiz(); });
        g.addEventListener('dblclick', () => this.o.oyna(i));
        g.addEventListener('keydown', (e) => { if ((e as KeyboardEvent).key === 'Enter') this.o.oyna(i); });
      }
    }
    // sis: ilk durağı açılmamış bölgeyi örter; açılınca kalkar (geçiş CSS'te)
    for (const a of alanlar) {
      const ilkId = a.bolge.bolumler[0];
      const acik = idx(ilkId) >= 0 && idx(ilkId) + 1 <= this.k.acik;
      const sis = el('g', { class: 'h-sis' + (acik ? ' kalkti' : '') });
      el('rect', { x: a.x0 - 10, y: 0, width: a.x1 - a.x0 + 20, height: HARITA_YUK, filter: 'url(#sis-bulanik)', class: 'h-sis-bulut' }, sis);
      for (let k = 0; k < 5; k++) el('ellipse', { cx: a.x0 + ((k + 0.5) / 5) * (a.x1 - a.x0), cy: 140 + ((k * 97) % 300), rx: 90, ry: 50, filter: 'url(#sis-bulanik)', class: 'h-sis-bulut' }, sis);
      if (!acik) { const t = el('text', { x: (a.x0 + a.x1) / 2, y: HARITA_YUK / 2, class: 'h-sis-yazi' }, sis); t.textContent = '☁ Sisli bölge'; }
    }
    // seçili durağı görünür alana kaydır
    const sec = durakVar.find((d) => idx(d.bolum) === this.secili);
    const kap = svg.parentElement!;
    if (sec) requestAnimationFrame(() => { const o = kap.clientHeight / HARITA_YUK; kap.scrollLeft = Math.max(0, sec.x * o - kap.clientWidth / 2); });
    this.durakBilgi();
  }

  /** yıldız: bitirme 1, elmasların yarısı 2, hepsi 3 */
  private yildiz(i: number): number {
    const s = this.k.sonuc[BOLUMLER[i].id];
    if (!s) return 0;
    const top = BOLUMLER[i].harita.join('').replace(/[^rbC]/g, '').length + BOLUMLER[i].harita.join('').replace(/[^C]/g, '').length;
    return s.elmas >= top ? 3 : s.elmas * 2 >= top ? 2 : 1;
  }

  private durakBilgi(): void {
    const i = this.secili, b = BOLUMLER[i];
    const bolge = bolumBolgesi(b.id);
    $('db-bolge').textContent = bolge ? bolge.ad : '';
    $('db-ad').textContent = `${i + 1}. ${b.ad}`;
    $('db-hikaye').textContent = bolge?.aciklama ?? '';
    const s = this.k.sonuc[b.id];
    $('db-en').textContent = s ? `En iyi ${sureYaz(s.sure)} · ${s.elmas} elmas` : 'Henüz oynanmadı';
    const ik = $('db-iksir'); ik.textContent = '';
    const c = this.k.canta;
    const ids = Object.keys(c.iksir);
    if (ids.length) {
      const yok = document.createElement('button'); yok.textContent = 'İksirsiz'; yok.className = c.secili ? '' : 'secik';
      yok.onclick = () => { c.secili = null; this.o.kaydet(); this.durakBilgi(); };
      ik.appendChild(yok);
      for (const id of ids) {
        const btn = document.createElement('button');
        btn.className = c.secili === id ? 'secik' : '';
        btn.textContent = `${IKSIR_SIMGE[id] ?? '⚗️'} ${tezgahTarifleri().find((t) => t.id === id)?.ad ?? id} ×${c.iksir[id]}`;
        btn.onclick = () => { c.secili = id; this.o.kaydet(); this.durakBilgi(); };
        ik.appendChild(btn);
      }
    }
  }

  /* ------------------------------ çanta ------------------------------ */
  private cantaCiz(): void {
    const c = this.k.canta;
    const m = $('canta-malzeme'); m.textContent = '';
    const ayr = $('canta-ayrinti'); ayr.textContent = 'Bir yuvaya dokun: ne işe yaradığını gör.';
    const ids = Object.keys(c.malzeme);
    if (!ids.length) m.innerHTML = '<p class="bos">Çanta boş. Sandıkları açın ve bölümleri bitirin.</p>';
    for (const id of ids) {
      const mz = MALZEMELER[id];
      const y = this.yuva(MALZEME_SIMGE[id] ?? '◆', c.malzeme[id], mz.ad, mz.nadirlik === 'nadir');
      y.onclick = () => { ayr.textContent = `${mz.ad}: ${mz.aciklama}`; };
      m.appendChild(y);
    }
    const ik = $('canta-iksir'); ik.textContent = '';
    const iksirler = Object.keys(c.iksir);
    if (!iksirler.length) ik.innerHTML = '<p class="bos">Henüz iksir yok. Simya tezgâhında damıtın.</p>';
    for (const id of iksirler) {
      const t = tezgahTarifleri().find((x) => x.id === id);
      const y = this.yuva(IKSIR_SIMGE[id] ?? '⚗️', c.iksir[id], t?.ad ?? id, c.secili === id);
      y.onclick = () => { c.secili = c.secili === id ? null : id; this.o.kaydet(); this.cantaCiz(); ayr.textContent = `${t?.ad}: ${t?.aciklama}${c.secili === id ? ' — sıradaki bölümde içilecek.' : ''}`; };
      ik.appendChild(y);
    }
  }

  private yuva(simge: string, n: number, ad: string, vurgu: boolean): HTMLButtonElement {
    const b = document.createElement('button');
    b.className = 'yuva' + (vurgu ? ' vurgu' : '');
    b.innerHTML = `<span class="simge"></span><span class="adet"></span><span class="yad"></span>`;
    b.querySelector('.simge')!.textContent = simge;
    b.querySelector('.adet')!.textContent = '×' + n;
    b.querySelector('.yad')!.textContent = ad;
    return b;
  }

  /* ------------------------------ simya tezgâhı ------------------------------ */
  private tezgahCiz(): void {
    const c = this.k.canta;
    const kap = $('tarifler'); kap.textContent = '';
    for (const t of tezgahTarifleri()) {
      const olur = damitilabilir(c, t);
      const kart = document.createElement('div');
      kart.className = 'tarif' + (olur ? ' olur' : '');
      const girdiler = Object.entries(t.girdi).map(([id, n]) => {
        const var_ = c.malzeme[id] || 0;
        return `<span class="girdi${var_ >= n ? ' tamam' : ''}">${MALZEME_SIMGE[id] ?? '◆'} ${MALZEMELER[id]?.ad ?? id} <b>${var_}/${n}</b></span>`;
      }).join('');
      kart.innerHTML = `<div class="t-bas"><span class="t-simge"></span><span class="t-ad"></span><span class="t-var"></span></div><p class="t-acik"></p><div class="t-girdi">${girdiler}</div>`;
      kart.querySelector('.t-simge')!.textContent = IKSIR_SIMGE[t.id] ?? '⚗️';
      kart.querySelector('.t-ad')!.textContent = t.ad;
      kart.querySelector('.t-var')!.textContent = c.iksir[t.id] ? `çantada ×${c.iksir[t.id]}` : '';
      kart.querySelector('.t-acik')!.textContent = t.aciklama;
      const btn = document.createElement('button');
      btn.className = olur ? 'buyuk' : ''; btn.disabled = !olur; btn.textContent = olur ? 'Damıt' : 'Malzeme eksik';
      btn.onclick = () => {
        if (!damit(c, t.id)) return;
        this.o.kaydet();
        const kz = $('kazan'); kz.classList.remove('kaynar'); void kz.offsetWidth; kz.classList.add('kaynar');
        this.tezgahCiz(); this.rozetler();
      };
      kart.appendChild(btn);
      kap.appendChild(kart);
    }
  }
}
