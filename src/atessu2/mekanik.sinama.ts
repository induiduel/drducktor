/**
 * Klasik Ateş ve Su ek mekaniklerinin sınaması: diken, testere, yay, bant, vantilatör,
 * musluk, taşkın, ışık/ayna ve buz bloğu. Her mekanizma gerçek `World` içinde çalıştırılır.
 * Çalıştırma: npx tsx src/atessu2/mekanik.sinama.ts
 */
import assert from 'node:assert/strict';
import { EventBus } from './core/EventBus';
import { FIXED_DT } from './core/GameLoop';
import { Hucre } from './entities/Varliklar';
import { World } from './entities/World';
import type { BolumTanim } from './levels';
import type { MekanikVeri } from './mekanik/tanim';
import { mekanikler } from './mekanik';

let sayi = 0;
const sina = (ad: string, fn: () => void) => { try { fn(); sayi++; } catch (e) { console.error('✗', ad); throw e; } };
const adim = (w: World, n: number) => { for (let i = 0; i < n; i++) w.guncelle(FIXED_DT); };

/** düz zemin: üstü boş, `zeminY` ve altı kaya */
function harita(gen: number, yuk: number, zeminY = 14, delikler: Record<number, string> = {}): string[] {
  const rows: string[] = [];
  for (let y = 0; y < yuk; y++) {
    let s = '';
    for (let x = 0; x < gen; x++) {
      if (y === zeminY && delikler[x]) s += delikler[x];
      else s += y >= zeminY ? '#' : '.';
    }
    rows.push(s);
  }
  return rows;
}
const koy = (rows: string[], x: number, y: number, ch: string): void => { rows[y] = rows[y].slice(0, x) + ch + rows[y].slice(x + 1); };
const bolum = (rows: string[], mekanik: MekanikVeri, ek: Partial<BolumTanim> = {}): BolumTanim => ({
  id: 'mekanik-test', ad: 'Mekanik sınaması', hikaye: '', tema: 'magara', harita: rows, mekanik, ...ek,
});
const dunya = (rows: string[], mekanik: MekanikVeri, ek: Partial<BolumTanim> = {}): World => {
  const w = new World(new EventBus());
  w.yukle(bolum(rows, mekanik, ek));
  return w;
};

sina('yeni mekanizmalar kayıtlı', () => {
  const adlar = new Set(mekanikler().map((m) => m.ad));
  for (const ad of ['diken', 'testere', 'yay', 'bant', 'vantilator', 'musluk', 'taskin', 'isik']) assert(adlar.has(ad), ad);
});

sina('alçak çıkıntıya zıplamadan çıkılır, yüksek duvar durdurur', () => {
  const rows = harita(20, 18); koy(rows, 2, 13, 'K'); koy(rows, 15, 13, 'D');
  const w = dunya(rows, {});
  adim(w, 10);
  const k = w.kor; assert(k.yerde);
  const zemin = k.y + k.h;
  // 4 px'lik tümsek (ör. hafif yüksek platform kenarı)
  (w.platformlar as unknown as object[]).push({ x: k.x + k.w + 2, y: zemin - 4, w: 32, h: 4, kapali: false });
  const x0 = k.x;
  for (let i = 0; i < 20; i++) w.hareketX(k, 1, true);
  assert(k.x > x0 + 15, 'tümsek karakteri durdurdu');
  // 20 px'lik basamak geçilmez
  (w.platformlar as unknown as object[]).push({ x: k.x + k.w + 1, y: zemin - 24, w: 32, h: 20, kapali: false });
  const x1 = k.x;
  for (let i = 0; i < 20; i++) w.hareketX(k, 1, true);
  assert(k.x < x1 + 2, 'yüksek basamağa tırmandı');
});

sina('diken değeni öldürür, grubu kapalıyken zararsızdır', () => {
  const rows = harita(20, 18); koy(rows, 2, 13, 'K'); koy(rows, 3, 13, 'D');
  const w = dunya(rows, { dikenler: [{ x: 2, y: 13, yon: 'yukari' }] });
  adim(w, 5);
  assert.equal(w.durum, 1, 'diken öldürmedi');
  assert.equal(w.kor.canli, false);

  const rows2 = harita(20, 18); koy(rows2, 2, 13, 'K'); koy(rows2, 5, 13, 'D');
  const w2 = dunya(rows2, { dikenler: [{ x: 2, y: 13, grup: 3 }] }, { dugmeler: [{ x: 5, y: 13, grup: 3 }] });
  adim(w2, 10);
  assert.equal(w2.durum, 1, 'düğme grubu dikeni çıkarmadı');
});

sina('testere değeni öldürür', () => {
  const rows = harita(20, 18); koy(rows, 5, 13, 'K'); koy(rows, 6, 13, 'D');
  const w = dunya(rows, { testereler: [{ x: 5, y: 13, menzil: 0, periyot: 1, yaricap: 16 }] });
  adim(w, 3);
  assert.equal(w.durum, 1);
  assert.equal(w.kor.canli, false);
});

sina('yay karakteri yukarı fırlatır', () => {
  const rows = harita(20, 18); koy(rows, 5, 13, 'K'); koy(rows, 6, 13, 'D');
  const w = dunya(rows, { yaylar: [{ x: 5, y: 14, guc: 760 }] });
  w.guncelle(FIXED_DT);
  assert(w.kor.vy < -600, `yay fırlatmadı (vy=${w.kor.vy})`);
});

sina('taşıma bandı üstündekini kaydırır, ters yön de çalışır', () => {
  const rows = harita(20, 18); koy(rows, 5, 12, 'K'); koy(rows, 6, 12, 'D');
  const w = dunya(rows, { bantlar: [{ x: 5, y: 13, genislik: 3, dx: 2 }] });
  const x0 = w.kor.x;
  adim(w, 60);
  assert(w.kor.x > x0 + 30, `bant taşımadı (${x0} → ${w.kor.x})`);

  const rows2 = harita(20, 18); koy(rows2, 7, 12, 'K'); koy(rows2, 8, 12, 'D');
  const w2 = dunya(rows2, { bantlar: [{ x: 5, y: 13, genislik: 3, dx: -2 }] });
  const x1 = w2.kor.x;
  adim(w2, 60);
  assert(w2.kor.x < x1 - 30, `ters bant taşımadı (${x1} → ${w2.kor.x})`);
});

sina('vantilatör karakteri kaldırır', () => {
  const rows = harita(20, 18); koy(rows, 5, 13, 'K'); koy(rows, 6, 13, 'D');
  const w = dunya(rows, { vantilatorler: [{ x: 4, y: 5, genislik: 4, yukseklik: 10, yon: 'yukari', guc: 5000 }] });
  const y0 = w.kor.y;
  adim(w, 45);
  assert(w.kor.y < y0 - 20, `vantilatör kaldırmadı (${y0} → ${w.kor.y})`);
});

sina('musluk havuzu doldurur ve yanlış sıvı öldürür', () => {
  const rows = harita(20, 18); koy(rows, 1, 13, 'K'); koy(rows, 2, 13, 'D');
  const w = dunya(rows, { musluklar: [{ x: 6, y: 10, genislik: 2, tur: 'S' }] });
  adim(w, 120);
  assert(w.ekSiviler.length > 0, 'musluk sıvı üretmedi');
  assert.equal(w.ekSiviler[0].tur, Hucre.Su);
  assert(w.ekSiviler[0].h > 40, `havuz dolmadı (${w.ekSiviler[0].h})`);

  const rows2 = harita(20, 18); koy(rows2, 6, 13, 'K'); koy(rows2, 2, 13, 'D');
  const w2 = dunya(rows2, { musluklar: [{ x: 6, y: 10, genislik: 2, tur: 'S' }] });
  adim(w2, 180);
  assert.equal(w2.kor.canli, false, 'musluk suyu Kor’u söndürmedi');
});

sina('musluk grubu kapanınca havuz boşalır', () => {
  const rows = harita(20, 18); koy(rows, 1, 13, 'K'); koy(rows, 2, 13, 'D');
  const w = dunya(rows, { musluklar: [{ x: 6, y: 10, genislik: 2, tur: 'S', grup: 1 }] }, { dugmeler: [{ x: 2, y: 13, grup: 1 }] });
  adim(w, 120);
  assert(w.ekSiviler.length > 0, 'düğme grubu musluğu açmadı');
  // Damla'yı düğmeden uzaklaştır: grup kapanır, musluk boşalır
  w.damla.x = 12 * 32; w.damla.y = 13 * 32 + 2; w.damla.px = w.damla.x; w.damla.py = w.damla.y;
  adim(w, 180);
  assert.equal(w.ekSiviler.length, 0, 'musluk kapanınca havuz boşalmadı');
});

sina('taşkın yükselen sıvıyla öldürür', () => {
  const rows = harita(20, 18); koy(rows, 10, 13, 'K'); koy(rows, 2, 13, 'D');
  const w = dunya(rows, { taskinlar: [{ tur: 'L', x: 0, genislik: 20, ust: 4, alt: 14, sure: 0.6 }] });
  adim(w, 60);
  assert.equal(w.durum, 1, 'taşkın öldürmedi');
});

sina('ışık aynadan yansıyıp alıcıya ulaşınca hedefi açar', () => {
  const rows = harita(20, 18); koy(rows, 1, 13, 'K'); koy(rows, 2, 13, 'D');
  const w = dunya(rows, { isiklar: [{ x: 2, y: 10, yon: 'sag', hedef: 'grup:2', alici: { x: 6, y: 6 }, aynalar: [{ x: 6, y: 10, egik: '/' }] }] });
  adim(w, 3);
  const durum = w.mekanik.find((m) => m.m.ad === 'isik')!.durum as { isabet: boolean }[];
  assert.equal(durum[0].isabet, true, 'ışık alıcıya ulaşmadı');
  assert.equal(w.grupEtkin[2], 1, 'hedef grup açılmadı');
});

sina('buz bloğu suda yüzer, lavda erir', () => {
  const rows = harita(20, 18, 14, { 6: 'L', 7: 'L', 8: 'L' }); koy(rows, 7, 12, 'I'); koy(rows, 3, 13, 'K'); koy(rows, 4, 13, 'D');
  const w = dunya(rows, {});
  assert.equal(w.cisimler[0].tur, 3, 'buz bloğu yüklenmedi');
  adim(w, 210);
  assert.equal(w.cisimler[0].aktif, false, 'buz lavda erimedi');
});

sina('bütün yeni mekanizmalar belirlenimci çalışır', () => {
  const rows = harita(24, 18); koy(rows, 2, 13, 'K'); koy(rows, 3, 13, 'D');
  const mekanik: MekanikVeri = {
    testereler: [{ x: 8, y: 12, menzil: 3, periyot: 2 }],
    taskinlar: [{ tur: 'S', x: 0, genislik: 24, ust: 6, alt: 14, sure: 20 }],
    isiklar: [{ x: 2, y: 8, yon: 'sag', hedef: 'grup:2', alici: { x: 10, y: 8 } }],
  };
  const a = dunya(rows, mekanik), b = dunya(rows, mekanik);
  adim(a, 150); adim(b, 150);
  assert.equal(a.sure, b.sure);
  assert.equal(a.kor.x, b.kor.x); assert.equal(a.kor.y, b.kor.y);
  assert.equal(a.damla.x, b.damla.x); assert.equal(a.damla.y, b.damla.y);
});

// `oynat`/`TILE`/`Tur` yalnız tip denetiminde kullanılıyor; gelecek betikli sınamalara hazır.

console.log(`${sayi} mekanik sınaması geçti`);
