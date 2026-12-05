/**
 * Düzenleyicinin "oyna" ekranı: düzenlenen bölüm yerelde, oyundaki fizik (60 adım/sn) ve çizimle oynar; sunucu yok.
 * Her fizik adımının girdisi ([ates, su] bitleri) kaydedilir; iki karakter kapıya varınca kayıt çözüm olarak bölüme yazılabilir.
 * Betik oynatıcıyla birebir aynı olsun diye adim() yerel listesi verilmeden (varsayılan) çağrılır ve iksir/teçhizat etkisi yoktur.
 */
import { useEffect, useRef, useState } from 'react';
import type { AtesSuBolum } from '../../../../services/masa/motor/atesSuBolumler';
import { ADIM, adim, ASAGI, AT, GIRDI_MASKE, hazirla, ikisiKapida, SAG, SOL, YUKARI, yeniDunya, type Kim } from '../../../../services/masa/motor/atesSuFizik';
import { oyunCizimi } from '../AtesSuMasa';

const TUS: Record<string, [Kim, number]> = {
  a: ['ates', SOL], d: ['ates', SAG], w: ['ates', YUKARI], ' ': ['ates', YUKARI], s: ['ates', ASAGI], e: ['ates', AT], f: ['ates', AT],
  ArrowLeft: ['su', SOL], ArrowRight: ['su', SAG], ArrowUp: ['su', YUKARI], ArrowDown: ['su', ASAGI], Enter: ['su', AT], '0': ['su', AT],
};
const AD: Record<Kim, string> = { ates: 'Kor', su: 'Damla' };

export default function AtesSuDuzenleOyna({ bolum, kapat, kaydet }: { bolum: AtesSuBolum; kapat: () => void; kaydet: (kayit: [number, number][]) => void }) {
  const tuval = useRef<HTMLCanvasElement>(null);
  const [deneme, setDeneme] = useState(0);
  const [durum, setDurum] = useState<{ tur: 'oyun' | 'olum' | 'bitti'; metin?: string }>({ tur: 'oyun' });
  const [sure, setSure] = useState(0);
  const kayit = useRef<[number, number][]>([]);
  const kapatRef = useRef(kapat);
  kapatRef.current = kapat;

  useEffect(() => {
    const h = hazirla(bolum), d = yeniDunya(h);
    const tus: Record<Kim, number> = { ates: 0, su: 0 };
    kayit.current = [];
    setDurum({ tur: 'oyun' }); setSure(0);
    let bitti = false, raf = 0, son = performance.now(), birikim = 0;
    const renk = oyunCizimi.renkOku(), anim = oyunCizimi.yeniAnim();
    const asagi = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { kapatRef.current(); return; }
      if (e.key === 'r' || e.key === 'R') { setDeneme((n) => n + 1); return; }
      const t = TUS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
      if (!t) return;
      e.preventDefault(); tus[t[0]] |= t[1];
    };
    const yukari = (e: KeyboardEvent) => { const t = TUS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (t) tus[t[0]] &= ~t[1]; };
    const kayip = () => { tus.ates = 0; tus.su = 0; };
    addEventListener('keydown', asagi); addEventListener('keyup', yukari); addEventListener('blur', kayip);
    const tur = (simdi: number) => {
      raf = requestAnimationFrame(tur);
      const dt = Math.min(0.25, (simdi - son) / 1000); son = simdi;
      birikim += dt;
      while (birikim >= ADIM) {
        birikim -= ADIM;
        if (bitti || d.olum) continue;
        const g = { ates: tus.ates & GIRDI_MASKE, su: tus.su & GIRDI_MASKE };
        kayit.current.push([g.ates, g.su]);
        adim(h, d, g);
        if (d.olum) setDurum({ tur: 'olum', metin: `${AD[d.olum.kim]} öldü (${d.olum.neden}). R: yeniden.` });
        else if (ikisiKapida(d)) { bitti = true; setDurum({ tur: 'bitti' }); }
      }
      if (d.t % 30 === 0) setSure(d.t);
      oyunCizimi.animYurut(anim, d, Math.min(0.05, dt), h);
      oyunCizimi.ciz(tuval.current, h, d, renk, simdi / 1000, anim, Math.min(0.05, dt));
    };
    raf = requestAnimationFrame(tur);
    return () => { cancelAnimationFrame(raf); removeEventListener('keydown', asagi); removeEventListener('keyup', yukari); removeEventListener('blur', kayip); };
  }, [bolum, deneme]);

  return (
    <div className="asdz asdz-oyna">
      <header className="asdz-ust">
        <b>Oyna: {bolum.ad}</b>
        <span>{(sure / 60).toFixed(1)} sn</span>
        <button type="button" onClick={() => setDeneme((n) => n + 1)}>Yeniden (R)</button>
        <button type="button" onClick={kapat}>Düzenleyiciye dön (Esc)</button>
        {durum.tur === 'bitti' && <button type="button" className="is-ana" onClick={() => kaydet(kayit.current)}>Çözümü kaydet</button>}
        <span className="asdz-mesaj" role="status">{durum.tur === 'bitti' ? 'İkisi de kapıda — bölüm bitti!' : durum.metin ?? 'Kor: WASD + E · Damla: oklar + Enter'}</span>
      </header>
      <canvas ref={tuval} className="asdz-oyun-tuval" />
    </div>
  );
}
