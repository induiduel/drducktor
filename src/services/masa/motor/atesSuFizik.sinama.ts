/**
 * Ateş ve Su fizik hissi sınaması: `npx tsx src/services/masa/motor/atesSuFizik.sinama.ts`
 * Değişken zıplama ve eklenti (mekanik) kaydı.
 */
import assert from 'node:assert/strict';
import { BOLUMLER } from './atesSuBolumler';
import { eklentiKaydet, eklentiSil } from './atesSuEklenti';
import { OZ_AD, type OzDurum } from './eklentiler/sicramaOzu';
import { adim, dunyaKopya, hazirla, YERCEKIMI, YUKARI, ZIPLA, yeniDunya } from './atesSuFizik';

let say = 0;
const dene = (ad: string, f: () => void) => { f(); say++; console.log('✓', ad); };

dene('değişken zıplama: erken bırakınca alçak, basılı tutunca tam boy (en yüksek nokta değişmez)', () => {
  const h = hazirla(BOLUMLER[0]);
  const tepe = (tut: number) => {
    const d = yeniDunya(h);
    for (let i = 0; i < 10; i++) adim(h, d, { ates: 0, su: 0 });
    const y0 = d.ates.y; let en = y0;
    for (let i = 0; i < 60; i++) { adim(h, d, { ates: i < tut ? YUKARI : 0, su: 0 }); en = Math.min(en, d.ates.y); }
    return y0 - en;
  };
  const kisa = tepe(3), uzun = tepe(30);
  assert.ok(uzun > kisa * 1.5, `uzun ${uzun} / kısa ${kisa}`);
  assert.ok(Math.abs(uzun - (ZIPLA * ZIPLA) / (2 * YERCEKIMI)) < 0.3, `tam boy ${uzun}`);
});

dene('eklenti: kaydedilen mekanik kendi durumuyla her adım çalışır, kopyalanır, etkin değilse dokunmaz', () => {
  const h = hazirla(BOLUMLER[0]);
  eklentiKaydet<{ n: number }>({ ad: 'sayac', kur: () => ({ n: 0 }), adim: (_h, d, _g, s) => { s.n++; if (s.n === 5) d.ates.vy = -3; } });
  eklentiKaydet({ ad: 'kapali', etkin: () => false, kur: () => 1, adim: () => { throw new Error('çalışmamalı'); } });
  const d = yeniDunya(h);
  assert.deepEqual(d.ek, { sayac: { n: 0 } });
  for (let i = 0; i < 5; i++) adim(h, d, { ates: 0, su: 0 });
  assert.equal((d.ek!.sayac as { n: number }).n, 5);
  const k = dunyaKopya(d); (k.ek!.sayac as { n: number }).n = 99;
  assert.equal((d.ek!.sayac as { n: number }).n, 5, 'kopya bağımsız');
  eklentiSil('sayac'); eklentiSil('kapali');
  assert.equal(yeniDunya(h).ek, undefined);
});

dene('Sıçrama Özü: değince hak verir, havada yeni basışla zıplatır, söner ve yeniden yanar; yerde hak düşer', () => {
  const b0 = BOLUMLER[0], h0 = hazirla(b0), d0 = yeniDunya(h0);
  for (let i = 0; i < 10; i++) adim(h0, d0, { ates: 0, su: 0 });
  // öz, Kor'un zıplama yolunda, başının 1,5 kare yukarısında
  const ox = Math.floor(d0.ates.x + 0.35), oy = Math.floor(d0.ates.y) - 2;
  const h = hazirla({ ...b0, ozler: [{ x: ox, y: oy }] } as typeof b0), d = yeniDunya(h);
  assert.ok(d.ek?.[OZ_AD], 'durum kuruldu');
  const s = () => d.ek![OZ_AD] as OzDurum;
  for (let i = 0; i < 10; i++) adim(h, d, { ates: 0, su: 0 });
  const y0 = d.ates.y;
  let i = 0;
  for (; i < 40 && !s().hak.ates; i++) adim(h, d, { ates: YUKARI, su: 0 });
  assert.ok(s().hak.ates, 'öze değince hak');
  assert.ok(s().bekle[0] > 0, 'öz söndü');
  // basılı tutmak hava zıplaması saymaz
  adim(h, d, { ates: YUKARI, su: 0 });
  assert.ok(s().hak.ates, 'basılı tutmak hakkı harcamaz');
  adim(h, d, { ates: 0, su: 0 }); adim(h, d, { ates: YUKARI, su: 0 });
  assert.ok(!s().hak.ates && d.ates.vy < -ZIPLA * 0.9, `hava zıplaması ${d.ates.vy}`);
  let en = d.ates.y;
  for (let j = 0; j < 200; j++) { adim(h, d, { ates: j < 30 ? YUKARI : 0, su: 0 }); en = Math.min(en, d.ates.y); }
  assert.ok(y0 - en > ((ZIPLA * ZIPLA) / (2 * YERCEKIMI)) * 1.4, `iki zıplamayla yükseklik ${y0 - en} (tek zıplamadan belirgin yüksek)`);
  assert.equal(s().bekle[0], 0, 'öz yeniden yandı');
  assert.ok(!s().hak.ates);
  // belirlenimci: aynı girdi aynı dünya
  const oyna = () => { const e = yeniDunya(h); for (let j = 0; j < 120; j++) adim(h, e, { ates: j % 7 < 3 ? YUKARI : 0, su: 0 }); return JSON.stringify(e); };
  assert.equal(oyna(), oyna());
  assert.equal(yeniDunya(h0).ek, undefined, 'özsüz bölümde eklenti yok');
});

dene('dunyaKopya: tek kullanımlık iksir sayaçları ve tüketim listesi kopyada bağımsız (çözücü/ön kestirim asıl dünyayı bozmaz)', () => {
  const h = hazirla(BOLUMLER[0]);
  const d = yeniDunya(h);
  d.etki = { donusum: true }; d.donusumKare = { ates: 100 }; d.tuket = ['donusum'];
  const k = dunyaKopya(d);
  k.donusumKare!.ates = 1; k.tuket!.push('arinma'); k.etki!.pelerin = true;
  assert.equal(d.donusumKare.ates, 100, 'dönüşüm sayacı paylaşılmamalı');
  assert.deepEqual(d.tuket, ['donusum'], 'tüketim listesi paylaşılmamalı');
  assert.equal(d.etki.pelerin, undefined, 'etki paylaşılmamalı');
  for (let i = 0; i < 5; i++) adim(h, k, { ates: 0, su: 0 });
  assert.equal(d.donusumKare.ates, 100, 'kopyada adım asıl sayacı azaltmamalı');
});

console.log(`${say} sınama geçti`);
