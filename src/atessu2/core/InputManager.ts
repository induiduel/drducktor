/**
 * Girdi: klavye (Kor: A/D + W zıpla + S atış, Damla: ←/→ + ↑ zıpla + ↓ atış; atış basılı tutulunca güçlenir) ve Pointer Events ile dokunmatik kumanda.
 * Dokunmatikte iki kip: "tek" (tek kişi; ⇄ ile yönetilen karakter değişir) ve "iki" (ekranın iki yanında iki küme).
 * Olay işleyicileri benzetimin girdi nesnelerine doğrudan yazar; benzetim adımı yalnız okur.
 * Not: DOM olayları sıcak yol değildir (oyun döngüsü dışında, kullanıcı dokundukça çalışır).
 */
import { Olay, type EventBus } from './EventBus';
import type { World } from '../entities/World';

const ESIK = 0.18;
const YARICAP = 38;

export class InputManager {
  /** klavye: [oyuncu*4 + 0 sol, 1 sağ, 2 zıpla, 3 atış] */
  private readonly tus = new Uint8Array(8);
  private readonly dokAt = new Uint8Array(2);
  private readonly dokEksen = new Float32Array(2);
  private readonly dokZip = new Uint8Array(2);
  private readonly oncekiZip = new Uint8Array(2);
  tekKisi = true;
  /** tek kişi kipinde dokunmatiğin yönettiği karakter */
  etkin = 0;
  dokunmatikVar = false;
  /** çevrimiçi kipte bu istemcinin yönettiği koltuk (-1 = yerel iki kişi) */
  rol = -1;
  onDuraklat: (() => void) | null = null;
  onYeniden: (() => void) | null = null;

  constructor(private readonly w: World, private readonly bus: EventBus) {
    window.addEventListener('keydown', (e) => this.klavye(e, 1), { capture: true });
    window.addEventListener('keyup', (e) => this.klavye(e, 0), { capture: true });
    window.addEventListener('blur', () => { this.tus.fill(0); this.dokEksen.fill(0); this.dokZip.fill(0); this.dokAt.fill(0); this.uygula(); });
  }

  private klavye(e: KeyboardEvent, d: number): void {
    // yazı alanındayken oyun tuşları işlenmez
    const h = e.target as HTMLElement | null;
    if (h && (h instanceof HTMLInputElement || h instanceof HTMLTextAreaElement || h.isContentEditable)) return;
    let i = -1;
    switch (e.code) {
      case 'KeyA': i = 0; break; case 'KeyD': i = 1; break; case 'KeyW': i = 2; break; case 'KeyS': i = 3; break;
      case 'ArrowLeft': i = 4; break; case 'ArrowRight': i = 5; break; case 'ArrowUp': i = 6; break; case 'ArrowDown': i = 7; break;
      case 'Escape': case 'KeyP':
        e.preventDefault();
        if (d && !e.repeat) this.onDuraklat?.();
        return;
      case 'KeyR':
        e.preventDefault();
        if (d && !e.repeat) this.onYeniden?.();
        return;
      default: return;
    }
    // Ok tuşları ve boşluk sayfayı kaydırır; kaydırma tam ekrandan (ve oyun odağından) çıkarır.
    // Oyun tuşlarının hiçbiri tarayıcı varsayılanına düşmemeli.
    e.preventDefault();
    if (this.tus[i] === d) return;
    this.tus[i] = d;
    this.uygula();
  }

  /** dokunmatik kumandayı bağlar: cubuk0/zipla0 (tek kipte etkin karakter, iki kipte Kor), cubuk1/zipla1 (Damla), degistir */
  dokunmatikBagla(kok: HTMLElement): void {
    for (let o = 0; o < 2; o++) {
      const cubuk = kok.querySelector<HTMLElement>(`[data-cubuk="${o}"]`)!;
      const topuz = cubuk.querySelector<HTMLElement>('.topuz')!;
      const zipla = kok.querySelector<HTMLElement>(`[data-zipla="${o}"]`)!;
      let id = -1, ox = 0, oy = 0, yukariZip = false;
      const birak = () => {
        id = -1; this.dokEksen[o] = 0; topuz.style.transform = '';
        if (yukariZip) { yukariZip = false; this.dokZip[o] = 0; }
        this.uygula();
      };
      cubuk.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.dokunmatikVar = true;
        cubuk.setPointerCapture(e.pointerId);
        id = e.pointerId;
        const r = cubuk.getBoundingClientRect();
        ox = r.left + r.width / 2; oy = r.top + r.height / 2;
        this.cubukHareket(o, e.clientX - ox, e.clientY - oy, topuz);
      });
      cubuk.addEventListener('pointermove', (e) => {
        if (e.pointerId !== id) return;
        const dy = e.clientY - oy;
        // çubuğu yukarı itmek de zıplatır
        if (dy < -YARICAP * 0.75 && !yukariZip) { yukariZip = true; this.dokZip[o] = 1; }
        else if (dy > -YARICAP * 0.4 && yukariZip) { yukariZip = false; this.dokZip[o] = 0; }
        this.cubukHareket(o, e.clientX - ox, dy, topuz);
      });
      cubuk.addEventListener('pointerup', birak);
      cubuk.addEventListener('pointercancel', birak);
      zipla.addEventListener('pointerdown', (e) => { e.preventDefault(); this.dokunmatikVar = true; zipla.setPointerCapture(e.pointerId); this.dokZip[o] = 1; zipla.classList.add('basili'); this.uygula(); });
      const zb = () => { this.dokZip[o] = 0; zipla.classList.remove('basili'); this.uygula(); };
      zipla.addEventListener('pointerup', zb);
      zipla.addEventListener('pointercancel', zb);
      const at = kok.querySelector<HTMLElement>(`[data-at="${o}"]`);
      if (at) {
        at.addEventListener('pointerdown', (e) => { e.preventDefault(); this.dokunmatikVar = true; at.setPointerCapture(e.pointerId); this.dokAt[o] = 1; at.classList.add('basili'); this.uygula(); });
        const ab = () => { this.dokAt[o] = 0; at.classList.remove('basili'); this.uygula(); };
        at.addEventListener('pointerup', ab);
        at.addEventListener('pointercancel', ab);
      }
    }
    kok.querySelector<HTMLElement>('[data-degistir]')!.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.dokEksen.fill(0); this.dokZip.fill(0); this.dokAt.fill(0); this.uygula();
      this.etkin = 1 - this.etkin;
      this.bus.emit(Olay.Etkin, this.etkin);
      this.uygula();
    });
  }

  private cubukHareket(o: number, dx: number, dy: number, topuz: HTMLElement): void {
    const uz = Math.hypot(dx, dy);
    const k = uz > YARICAP ? YARICAP / uz : 1;
    topuz.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    let e = dx / YARICAP;
    if (e > 1) e = 1; else if (e < -1) e = -1;
    if (Math.abs(e) < ESIK) e = 0;
    this.dokEksen[o] = e;
    this.uygula();
  }

  /** klavye + dokunmatik → benzetim girdileri */
  uygula(): void {
    // çevrimiçi: iki tuş takımı da yerel oyuncunun koltuğuna yazılır; karşı koltuk ağdan gelir
    if (this.rol >= 0) {
      const p = this.rol;
      const g = this.w.girdiler[p];
      const d = this.w.girdiler[1 - p];
      let eksen = (this.tus[p * 4 + 1] - this.tus[p * 4]) + (this.tus[(1 - p) * 4 + 1] - this.tus[(1 - p) * 4]) + this.dokEksen[0];
      eksen = eksen > 1 ? 1 : eksen < -1 ? -1 : eksen;
      const zip = this.tus[p * 4 + 2] === 1 || this.tus[(1 - p) * 4 + 2] === 1 || this.dokZip[0] === 1;
      const at = this.tus[p * 4 + 3] === 1 || this.tus[(1 - p) * 4 + 3] === 1 || this.dokAt[0] === 1;
      g.at = at; g.eksen = eksen;
      const z = zip ? 1 : 0;
      if (z && !this.oncekiZip[p]) g.ziplaBasildi = true;
      this.oncekiZip[p] = z;
      g.zipla = zip;
      d.eksen = 0; d.zipla = false; d.at = false;
      return;
    }
    for (let p = 0; p < 2; p++) {
      const g = this.w.girdiler[p];
      let eksen = this.tus[p * 4 + 1] - this.tus[p * 4];
      let zip = this.tus[p * 4 + 2] === 1;
      let at = this.tus[p * 4 + 3] === 1;
      // dokunmatik kaynağı: iki kipte o = p; tek kipte yalnız etkin karakter 0. kümeyi kullanır
      const o = this.tekKisi ? (p === this.etkin ? 0 : -1) : p;
      if (o >= 0) { eksen += this.dokEksen[o]; zip = zip || this.dokZip[o] === 1; at = at || this.dokAt[o] === 1; }
      g.at = at;
      g.eksen = eksen > 1 ? 1 : eksen < -1 ? -1 : eksen;
      const z = zip ? 1 : 0;
      if (z && !this.oncekiZip[p]) g.ziplaBasildi = true;
      this.oncekiZip[p] = z;
      g.zipla = zip;
    }
  }

  sifirla(): void {
    this.rol = -1;
    this.tus.fill(0); this.dokEksen.fill(0); this.dokZip.fill(0); this.dokAt.fill(0); this.oncekiZip.fill(0);
    this.uygula();
  }
}
