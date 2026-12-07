/**
 * HUD: tuvalin üstündeki HTML katmanı. EventBus'tan beslenir; DOM yalnız değer değişince güncellenir.
 * Sayı metinleri önceden hazırlanmış dizgelerden gelir (her saniye yeni dizge üretilmez).
 */
import { Olay, type EventBus } from '../core/EventBus';

const IKI: string[] = [];
for (let i = 0; i < 100; i++) IKI.push(i < 10 ? '0' + i : String(i));
const SAYI: string[] = [];
for (let i = 0; i < 1000; i++) SAYI.push(String(i));

const $ = (id: string) => document.getElementById(id)!;

export class HudController {
  private readonly dk = $('hud-dk');
  private readonly sn = $('hud-sn');
  private readonly korN = $('hud-kor-n');
  private readonly korT = $('hud-kor-t');
  private readonly damlaN = $('hud-damla-n');
  private readonly damlaT = $('hud-damla-t');
  private readonly korKapi = $('hud-kor');
  private readonly damlaKapi = $('hud-damla');
  private readonly fps = $('hud-fps');
  private readonly etkinK = $('hud-etkin');
  private s = { dk: -1, sn: -1, kn: -1, kt: -1, dn: -1, dt: -1, kk: -1, dkp: -1, fps: -1, etkin: -1 };

  constructor(bus: EventBus) {
    bus.on(Olay.Sure, (sn) => {
      const d = Math.min(99, Math.floor(sn / 60)), s = sn % 60;
      if (d !== this.s.dk) { this.s.dk = d; this.dk.textContent = IKI[d]; }
      if (s !== this.s.sn) { this.s.sn = s; this.sn.textContent = IKI[s]; }
    });
    bus.on(Olay.Elmas, (k, d) => {
      if (k !== this.s.kn) { this.s.kn = k; this.korN.textContent = SAYI[k]; }
      if (d !== this.s.dn) { this.s.dn = d; this.damlaN.textContent = SAYI[d]; }
    });
    bus.on(Olay.ElmasToplam, (k, d) => {
      if (k !== this.s.kt) { this.s.kt = k; this.korT.textContent = SAYI[k]; }
      if (d !== this.s.dt) { this.s.dt = d; this.damlaT.textContent = SAYI[d]; }
    });
    bus.on(Olay.Kapida, (k, d) => {
      if (k !== this.s.kk) { this.s.kk = k; this.korKapi.classList.toggle('kapida', k === 1); }
      if (d !== this.s.dkp) { this.s.dkp = d; this.damlaKapi.classList.toggle('kapida', d === 1); }
    });
    bus.on(Olay.Fps, (f) => {
      const v = Math.min(999, Math.round(f));
      if (v !== this.s.fps) { this.s.fps = v; this.fps.textContent = SAYI[v]; }
    });
    bus.on(Olay.Etkin, (e) => {
      if (e !== this.s.etkin) { this.s.etkin = e; this.etkinK.dataset.etkin = e === 0 ? 'kor' : 'damla'; }
    });
  }

  fpsGoster(acik: boolean): void { this.fps.hidden = !acik; }
}
