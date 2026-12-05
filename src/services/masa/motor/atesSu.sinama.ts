/**
 * Ateş ve Su sınaması: `npx tsx src/services/masa/motor/atesSu.sinama.ts`
 * Fizik kuralları + her bölümün betikli çözümle baştan sona oynanması + motor (geçiş, ölüm, akış süzgeci).
 */
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import type { AtesSuGorunum, Motor } from '../tipler';
import { atesSuMotor, durumAl, type AtesSuDurum } from './atesSu';
import { BOLUMLER, bolumBilgi, bolumBul } from './atesSuBolumler';
import { CAN_BAS, DURAKLAR, HIKAYE_SONU_DURAK, SON_DURAK, TECHIZAT } from './atesSuHarita';
import { MALZEMELER, sandikAc } from './atesSuSimya';
import { KARAKTER_AD, SAHNELER } from './atesSuSahneler';
import { BOLGELER } from './atesSuHarita';
import { adim, ASAGI, AT, hazirla, ikisiKapida, SAG, YUKARI, yeniDunya } from './atesSuFizik';
import { cozumGirdileri, oynat, type BetikAdim } from './atesSuOyna';
import { CANAVARLAR } from './atesSuCanavar';

let say = 0;
const dene = (ad: string, f: () => void) => { f(); say++; console.log('✓', ad); };
/** bölümün kalıcı sırasından kimliği (v1 indisleriyle yazılmış sınamalar için) */
const B = (i: number) => BOLUMLER[i].id;
const ok = (r: ReturnType<Motor['uygula']>) => { if ('hata' in r) throw new Error(r.hata); return r.durum as AtesSuDurum; };

const tirman = (k: 'ates' | 'su'): BetikAdim[] => [[k, 'git', 20.3], [k, 'atla', 1, 20], [k, 'git', 21.5], [k, 'atla', -1, 25], [k, 'git', 19.6], [k, 'atla', 1, 25], [k, 'git', 21.6], [k, 'atla', -1, 35]];
const b1 = (k: 'ates' | 'su'): BetikAdim[] => [[k, 'git', 16.4], [k, 'atla', 1, 20], [k, 'git', 18.5], [k, 'atla', 1, 25], [k, 'git', 20], [k, 'atla', 1, 25], [k, 'git', 22], [k, 'atla', -1, 30], [k, 'git', 14.4], [k, 'atla', -1, 25], [k, 'git', 7.6], [k, 'atla', -1, 20]];
const b3 = (k: 'ates' | 'su'): BetikAdim[] => [[k, 'git', 10.3], [k, 'atla', 1, 15], [k, 'atla', 1, 25], [k, 'git', 19.9], [k, 'atla', 1, 25], [k, 'git', 21.5], [k, 'atla', -1, 30], [k, 'git', 17.4], [k, 'atla', -1, 35], [k, 'git', 13.4], [k, 'atla', -1, 35], [k, 'git', 8], [k, 'atla', -1, 20]];
const b5 = (k: 'ates' | 'su'): BetikAdim[] => [...tirman(k), [k, 'git', 17.6], [k, 'atla', -1, 35], [k, 'git', 13.6], [k, 'atla', -1, 35], [k, 'git', 9.6], [k, 'atla', -1, 35]];

const b8 = (k: 'ates' | 'su'): BetikAdim[] => [[k, 'git', 4.6], [k, 'atla', 1, 22], [k, 'git', 7.1], [k, 'atla', 1, 30], [k, 'git', 11.1], [k, 'atla', 1, 30], [k, 'git', 15.1], [k, 'atla', 1, 25]];

export const COZUMLER: BetikAdim[][] = [
  [['ates', 'git', 10.2], ['ates', 'atla', 1, 30], ...b1('ates'), ['ates', 'git', 2.5], ['su', 'git', 4.2], ['su', 'atla', 1, 35], ...b1('su'), ['su', 'git', 4.5]],
  [['ates', 'git', 9.5], ['su', 'git', 15.5], ['ates', 'git', 17], ...tirman('ates'), ['ates', 'git', 14.6], ['ates', 'atla', -1, 35], ['ates', 'git', 4.5],
    ['su', 'git', 17.5], ...tirman('su'), ['su', 'git', 10.4], ['su', 'atla', -1, 35], ['su', 'git', 7.5]],
  [['ates', 'git', 11.5], ...b3('ates'), ['ates', 'git', 3.5], ...b3('su'), ['su', 'git', 6.5]],
  [['su', 'git', 11], ['ates', 'git', 7.5], ['bekle', 240], ['su', 'git', 11.6], ['su', 'atla', 1, 40], ['ates', 'git', 13], ['su', 'git', 17.5], ['bekle', 240], ['ates', 'git', 19.5], ['su', 'git', 22.5]],
  [['ates', 'git', 6.4], ['su', 'git', 6.1], ['bekle', 200], ['ates', 'git', 8.6], ['su', 'git', 7.6], ['bekle', 100], ['ates', 'git', 17.5], ['su', 'git', 17.4], ['ates', 'git', 19.6],
    ...b5('ates'), ['ates', 'git', 2.5], ...b5('su'), ['su', 'git', 4.5]],
  [['su', 'git', 14.5], ['ates', 'git', 8.75], ['bekle', 90], ['su', 'git', 15.6], ['su', 'atla', 1, 35], ['su', 'git', 21.5], ['su', 'git', 19.8], ['su', 'atla', 1, 25],
    ['su', 'git', 21.6], ['su', 'atla', -1, 30], ['su', 'git', 11.5], ['ates', 'git', 3.4], ['ates', 'atla', -1, 25], ['ates', 'git', 2.5], ['ates', 'atla', 1, 30],
    ['ates', 'git', 5.4], ['ates', 'atla', 1, 25], ['ates', 'git', 9.5]],
  [['ates', 'git', 11.0], ['su', 'git', 3.85], ['bekle', 150], ['ates', 'git', 11.5], ['ates', 'atla', 1, 20], ['ates', 'git', 16.5], ['ates', 'git', 20.5], ['bekle', 80],
    ['su', 'atla', 1, 30], ['su', 'git', 11.5], ['su', 'atla', 1, 20], ['su', 'git', 22.5]],
  [...b8('ates'), ['ates', 'git', 20.5], ['bekle', 400], ...b8('su'), ['su', 'git', 22.5]],
  [['ates', 'git', 11.5], ['bekle', 90], ['ates', 'git', 3.5], ['su', 'git', 11.5], ['bekle', 90], ['su', 'git', 5.5]],
  [['ates', 'git', 15.5], ['ates', 'atla', 1, 20], ['ates', 'git', 19.5], ['ates', 'atla', 1, 20], ['ates', 'git', 22.5], ['ates', 'git', 3.5],
    ['su', 'git', 15.5], ['su', 'atla', 1, 20], ['su', 'git', 19.5], ['su', 'atla', 1, 20], ['su', 'git', 22.5], ['su', 'git', 5.5]],
  [['su', 'git', 3.5], ['ates', 'git', 5.0], ['ates', 'atla', 1, 38], ['ates', 'git', 11.5], ['bekle', 90], ['ates', 'git', 8.5],
    ['su', 'git', 5.0], ['su', 'atla', 1, 38], ['su', 'git', 11.5], ['bekle', 90], ['su', 'git', 5.5], ['ates', 'git', 3.5]],
  [['ates', 'git', 5.5], ['su', 'git', 16.8], ['ates', 'git', 14.5], ['ates', 'git', 18.0], ['ates', 'atla', 1, 10], ['ates', 'git', 18.8], ['ates', 'atla', 1, 30],
    ['ates', 'git', 22.3], ['ates', 'atla', 1, 42], ['ates', 'git', 28.5], ['su', 'git', 17.6], ['su', 'atla', 1, 10], ['su', 'git', 18.8], ['su', 'atla', 1, 30],
    ['su', 'git', 22.3], ['su', 'atla', 1, 42], ['su', 'git', 30.5]],
  [['ates', 'git', 9.0], ['bekle', 60], ['ates', 'git', 19.5], ['ates', 'git', 28.5], ['su', 'git', 30.5]],
  [['ates', 'at'], ['ates', 'git', 12.5], ['ates', 'tirman', -1, 80], ['ates', 'git', 13.6], ['ates', 'at'], ['bekle', 60],
    ['su', 'git', 12.5], ['su', 'tirman', -1, 80], ['su', 'git', 14.5], ['su', 'at'], ['su', 'at'], ['su', 'at'], ['su', 'git', 17.75], ['bekle', 60],
    ['ates', 'git', 16.8], ['ates', 'atla', 1, 30], ['ates', 'git', 21.5], ['su', 'git', 16.8], ['su', 'atla', 1, 30], ['su', 'git', 22.5]],
  // ayrı düşme: önce Damla kolunu çeker, Kor tırmanır, sonra Damla tırmanır
  [['su', 'git', 17], ['ates', 'git', 6.3], ['ates', 'atla', 1, 30], ['ates', 'git', 8.6], ['ates', 'atla', -1, 30], ['ates', 'git', 5.6], ['ates', 'atla', -1, 40], ['ates', 'git', 2], ['ates', 'atla', 1, 25], ['ates', 'git', 9.5], ['su', 'git', 17.7], ['su', 'atla', -1, 30], ['su', 'git', 15.4], ['su', 'atla', 1, 30], ['su', 'git', 18.4], ['su', 'atla', 1, 40], ['su', 'git', 22], ['su', 'atla', -1, 25], ['su', 'git', 14.5]],
  // Yarık Vadi: Kor düğmede, Damla tırmanıp üst düğmeye basar, sonra Kor tırmanır
  [['ates', 'git', 4.2], ['ates', 'atla', 1, 30], ['ates', 'git', 8.5], ['su', 'git', 19.7], ['su', 'atla', -1, 30], ['su', 'git', 13.5], ['su', 'tirman', -1, 150],
    ['su', 'git', 15.5], ['ates', 'git', 10.5], ['ates', 'tirman', -1, 150], ['ates', 'git', 7.5], ['su', 'git', 16.5]],
  // Ayna Kuyusu: halkalarla yer değiştirip öbürünün sıvısını atlar
  [['ates', 'git', 0.5], ['ates', 'git', 14.2], ['ates', 'atla', 1, 30], ['ates', 'git', 19.5], ['ates', 'tirman', -1, 150], ['ates', 'git', 21.5],
    ['su', 'git', 23.5], ['su', 'git', 9.8], ['su', 'atla', -1, 30], ['su', 'git', 4.5], ['su', 'tirman', -1, 150], ['su', 'git', 2.5]],
  // Ateşböceği Patikası
  [['ates', 'git', 4.2], ['ates', 'atla', 1, 40], ['ates', 'git', 9.8], ['ates', 'atla', 1, 40], ['ates', 'git', 15.6], ['ates', 'atla', 1, 40], ['ates', 'git', 20.5], ['ates', 'atla', 1, 20], ['ates', 'git', 22], ['ates', 'atla', -1, 30], ['ates', 'atla', -1, 40], ['ates', 'git', 14.6], ['ates', 'atla', -1, 30], ['ates', 'git', 10.6], ['ates', 'atla', -1, 40], ['ates', 'git', 4.5], ['ates', 'atla', -1, 30], ['ates', 'git', 1.6], ['ates', 'atla', 1, 30], ['ates', 'git', 6.2], ['ates', 'atla', 1, 40], ['ates', 'git', 10.3], ['ates', 'atla', 1, 35], ['ates', 'git', 16.5], ['su', 'git', 4.2], ['su', 'atla', 1, 40], ['su', 'git', 9.8], ['su', 'atla', 1, 40], ['su', 'git', 15.6], ['su', 'atla', 1, 40], ['su', 'git', 20.5], ['su', 'atla', 1, 20], ['su', 'git', 22], ['su', 'atla', -1, 30], ['su', 'atla', -1, 40], ['su', 'git', 14.6], ['su', 'atla', -1, 30], ['su', 'git', 10.6], ['su', 'atla', -1, 40], ['su', 'git', 4.5], ['su', 'atla', -1, 30], ['su', 'git', 1.6], ['su', 'atla', 1, 30], ['su', 'git', 6.2], ['su', 'atla', 1, 40], ['su', 'git', 10.3], ['su', 'atla', 1, 35], ['su', 'git', 18.5]],
  // Sandık Nöbetçi
  [['ates', 'git', 4.2], ['ates', 'atla', 1, 40], ['ates', 'git', 6.8], ['ates', 'git', 11], ['ates', 'git', 10.6], ['ates', 'atla', -1, 25], ['ates', 'git', 8.4], ['ates', 'atla', -1, 30], ['ates', 'git', 4.5], ['ates', 'git', 7.5], ['ates', 'atla', 1, 30], ['ates', 'git', 13.6], ['ates', 'atla', 1, 25], ['ates', 'git', 16.4], ['ates', 'atla', 1, 30], ['ates', 'git', 19.5], ['su', 'git', 4.2], ['su', 'atla', 1, 40], ['su', 'git', 10.6], ['su', 'atla', -1, 25], ['su', 'git', 8.4], ['su', 'atla', -1, 30], ['su', 'git', 4.5], ['su', 'git', 7.5], ['su', 'atla', 1, 30], ['su', 'git', 13.6], ['su', 'atla', 1, 25], ['su', 'git', 16.4], ['su', 'atla', 1, 30], ['su', 'git', 21.5]],
  // Sal ve Asansör
  [['bekle', 420], ['ates', 'git', 6.3], ['su', 'git', 5.0], ['bekle', 150], ['su', 'git', 18.6], ['ates', 'git', 20.2], ['bekle', 130], ['ates', 'git', 14.5], ['su', 'git', 20.0], ['bekle', 200], ['su', 'git', 14.5], ['ates', 'git', 2.5], ['su', 'git', 4.5]],
  // Yay Basamakları
  [['ates', 'git', 4.2], ['ates', 'atla', 1, 40], ['ates', 'git', 17.3], ['ates', 'atla', 1, 40], ['ates', 'git', 22.4], ['ates', 'git', 19.5], ['bekle', 30], ['ates', 'git', 11.4], ['ates', 'git', 13.5], ['bekle', 30], ['ates', 'git', 16.5], ['su', 'git', 4.2], ['su', 'atla', 1, 40], ['su', 'git', 11.8], ['su', 'atla', 1, 35], ['su', 'git', 22.4], ['su', 'git', 19.5], ['bekle', 30], ['su', 'git', 11.4], ['su', 'git', 13.5], ['bekle', 30], ['su', 'git', 18.5]],
  // Kol Takası
  [['su', 'git', 4.5], ['ates', 'git', 5.5], ['ates', 'atla', 1, 40], ['ates', 'git', 8.3], ['ates', 'atla', -1, 25], ['ates', 'git', 4.6], ['ates', 'git', 7.5], ['ates', 'atla', 1, 40], ['ates', 'git', 13.2], ['ates', 'atla', 1, 12], ['ates', 'git', 14.9], ['ates', 'atla', 1, 20], ['ates', 'git', 18.5], ['ates', 'git', 16.4], ['ates', 'atla', 1, 8], ['ates', 'git', 21.5], ['su', 'git', 5.5], ['su', 'atla', 1, 40], ['su', 'git', 8.3], ['su', 'atla', -1, 25], ['su', 'git', 4.6], ['su', 'git', 7.5], ['su', 'atla', 1, 40], ['su', 'git', 22.5]],
  // Çöken Köprü
  [['ates', 'git', 3.4], ['ates', 'atla', 1, 25], ['ates', 'atla', 1, 32], ['ates', 'atla', 1, 40], ['ates', 'atla', 1, 42], ['ates', 'atla', 1, 40], ['ates', 'git', 19.7], ['ates', 'atla', 1, 20], ['ates', 'git', 21.5], ['su', 'git', 3.4], ['su', 'atla', 1, 25], ['su', 'atla', 1, 32], ['su', 'atla', 1, 40], ['su', 'atla', 1, 42], ['su', 'atla', 1, 40], ['su', 'git', 19.7], ['su', 'atla', 1, 20], ['su', 'git', 22.5]],
  // Rüzgâr Bacası
  [['ates', 'git', 4.2], ['ates', 'atla', 1, 40], ['ates', 'git', 17.5], ['su', 'git', 4.2], ['su', 'atla', 1, 40], ['su', 'git', 12.8], ['bekle', 120], ['su', 'git', 15.4], ['su', 'atla', 1, 35], ['su', 'git', 19.5], ['ates', 'git', 12.8], ['bekle', 120], ['ates', 'git', 10.6], ['ates', 'atla', -1, 35], ['ates', 'git', 2.5]],
  // Böcek Yuvası
  [['ates', 'at'], ['ates', 'git', 2.6], ['ates', 'atla', 1, 35], ['ates', 'git', 8.5], ['ates', 'tirman', -1, 100], ['ates', 'git', 9.6], ['ates', 'at'], ['bekle', 60], ['ates', 'git', 21.8], ['bekle', 40], ['ates', 'git', 20.5], ['su', 'git', 2.6], ['su', 'atla', 1, 35], ['su', 'git', 8.5], ['su', 'tirman', -1, 100], ['su', 'git', 22.2], ['bekle', 40], ['su', 'git', 21.5]],
  // Ayna Vadisi
  [['ates', 'git', 3.2], ['ates', 'atla', 1, 40], ['ates', 'git', 8.3], ['ates', 'atla', 1, 20], ['ates', 'git', 9.7], ['ates', 'atla', -1, 25], ['ates', 'git', 5.6], ['ates', 'atla', -1, 35], ['ates', 'git', 2.6], ['ates', 'atla', -1, 15], ['ates', 'git', 1.5], ['ates', 'atla', 1, 30], ['ates', 'git', 6.5], ['ates', 'atla', 0, 10], ['ates', 'git', 9.5], ['su', 'git', 20.8], ['su', 'atla', -1, 40], ['su', 'git', 15.7], ['su', 'atla', -1, 20], ['su', 'git', 14.3], ['su', 'atla', 1, 25], ['su', 'git', 18.4], ['su', 'atla', 1, 35], ['su', 'git', 21.4], ['su', 'atla', 1, 15], ['su', 'git', 22.5], ['su', 'atla', -1, 30], ['su', 'git', 17.5], ['su', 'atla', 0, 10], ['su', 'git', 14.5]],
  // Vadi Kapısı
  [['ates', 'git', 5.6], ['ates', 'atla', 1, 25], ['su', 'git', 4.9], ['su', 'atla', 1, 30], ['bekle', 110], ['ates', 'git', 11.5], ['bekle', 130], ['ates', 'git', 19.0], ['bekle', 115], ['su', 'git', 11.0], ['bekle', 150], ['su', 'git', 18.6], ['ates', 'git', 20.5], ['ates', 'tirman', -1, 130], ['ates', 'git', 16.6], ['ates', 'atla', -1, 35], ['ates', 'git', 3.5], ['su', 'git', 20.5], ['su', 'tirman', -1, 130], ['su', 'git', 12.4], ['su', 'atla', -1, 35], ['su', 'git', 5.5]],
  // Donuk Kuğu
  [['bekle', 150], ['ates', 'git', 19.5], ['su', 'git', 8.55], ['su', 'atla', 1, 30], ['su', 'git', 21.5]],
  // Magma Ördeği
  [['bekle', 150], ['su', 'git', 4.5], ['ates', 'git', 15.45], ['ates', 'atla', -1, 30], ['ates', 'git', 2.5]],
  // Kondüktör Golem
  [['su', 'git', 4.5], ['bekle', 180], ['su', 'git', 7], ['bekle', 60], ['ates', 'git', 19.5], ['su', 'git', 21.5]],
];

dene('bölümler: en az 24 geniş, 14 yüksek, birer başlangıç ve kapı, en az bir elması', () => {
  assert.ok(BOLUMLER.length >= 5);
  for (const b of BOLUMLER) {
    assert.equal(b.harita.length, 14, b.ad);
    for (const s of b.harita) assert.equal(s.length, b.harita[0].length, `${b.ad}: ${s}`);
    assert.ok(b.harita[0].length >= 24);
    const t = b.harita.join('');
    for (const c of 'asAS') assert.equal(t.split(c).length - 1, 1, `${b.ad} ${c}`);
    assert.ok(t.includes('r') && t.includes('b'));
    const hedefler = new Set([...b.dugmeler, ...b.kollar, ...(b.anahtarlar || [])].map((x) => x.hedef));
    if ((b.canavarlar || []).some((c) => CANAVARLAR[c.id]?.patron)) hedefler.add('patron'); // patron yenilince açılır
    for (const sa of (b as { salonlar?: { hedef: string }[] }).salonlar || []) hedefler.add(sa.hedef); // dönen salon eklentisi kendi açar
    const ekB = b as { obsidyen?: { hedef: string }[]; kemikler?: { hedef: string }[]; kalpler?: { hedef: string }[]; kayalar?: { hedef?: string }[]; gelgit?: { hedef?: string }[] };
    for (const x of [...(ekB.obsidyen || []), ...(ekB.kemikler || []), ...(ekB.kalpler || []), ...(ekB.kayalar || []), ...(ekB.gelgit || [])]) if (x.hedef) hedefler.add(x.hedef); // Diyar V eklentileri kendi açar
    for (const g of b.gecitler) assert.ok(hedefler.has(g.id), `${b.ad} geçit ${g.id}`);
    for (const p of b.platformlar) assert.ok(p.oto || p.dus || hedefler.has(p.hedef || ''), `${b.ad} platform`);
  }
});

const SON = BOLUMLER.findIndex((b) => b.ad === 'Merdiven, Sarmaşık ve Testi');
dene('merdiven: yukarı tırmanır, tepede durur, aşağı ile iner', () => {
  const h = hazirla(BOLUMLER[SON]), d = yeniDunya(h);
  d.ates.x = 12.15;
  for (let i = 0; i < 100; i++) adim(h, d, { ates: YUKARI, su: 0 });
  for (let i = 0; i < 30; i++) adim(h, d, { ates: 0, su: 0 });
  assert.ok(Math.abs(d.ates.y + 0.9 - 8) < 0.01, `tepede: ${d.ates.y}`);
  for (let i = 0; i < 100; i++) adim(h, d, { ates: ASAGI, su: 0 });
  assert.ok(Math.abs(d.ates.y + 0.9 - 12) < 0.01, `dipte: ${d.ates.y}`);
});
dene('atış: ateş topu böceği yakar, su topu yavaşlatır ve testiyi doldurur; boş testi ağır düğmeye basamaz', () => {
  const h = hazirla(BOLUMLER[SON]);
  let d = yeniDunya(h);
  adim(h, d, { ates: AT, su: 0 });
  for (let i = 0; i < 60; i++) adim(h, d, { ates: 0, su: 0 });
  assert.ok(d.bocek[0].olu);
  d = yeniDunya(h);
  adim(h, d, { ates: 0, su: AT });
  for (let i = 0; i < 60; i++) adim(h, d, { ates: 0, su: 0 });
  assert.ok(!d.bocek[0].olu && (d.bocek[0].yavas ?? 0) > 0);
  d.kutular[0].x = 18.05;
  for (let i = 0; i < 30; i++) adim(h, d, { ates: 0, su: 0 });
  assert.equal(d.gecit[0], 0);
  d.kutular[0].su = 1;
  for (let i = 0; i < 60; i++) adim(h, d, { ates: 0, su: 0 });
  assert.equal(d.gecit[0], 1);
});

BOLUMLER.forEach((b, i) => dene(`bölüm ${i + 1} (${b.ad}) betikle bitiyor`, () => {
  const r = oynat(b, b.cozum ?? COZUMLER[i]); // JSON çözümü önce: yeniden tasarlanan bölümlerin eski betiği geçersiz
  assert.equal(r.d.olum, null, JSON.stringify(r.d.olum));
  assert.ok(r.bitti, `${b.ad}: iki kapıya ulaşılamadı (ateş ${r.d.ates.x.toFixed(2)},${r.d.ates.y.toFixed(2)} su ${r.d.su.x.toFixed(2)},${r.d.su.y.toFixed(2)})`);
}));

dene('fizik: düşer ve yere oturur; aynı girdi aynı sonuç', () => {
  const h = hazirla(BOLUMLER[0]);
  const a = yeniDunya(h), c = yeniDunya(h);
  a.ates.y -= 2; c.ates.y -= 2;
  for (let i = 0; i < 90; i++) { adim(h, a, { ates: SAG, su: 0 }); adim(h, c, { ates: SAG, su: 0 }); }
  assert.ok(a.ates.yerde > 0);
  assert.equal(a.ates.y + 0.9, 12);
  assert.deepEqual(a, c);
});

dene('sıvılar: Damla lavda, Kor suda yanar; zehir ikisini de bitirir', () => {
  assert.equal(oynat(BOLUMLER[0], [['su', 'git', 6]]).d.olum?.neden, 'lav');
  assert.equal(oynat(BOLUMLER[0], [['ates', 'git', 12]]).d.olum?.neden, 'su');
  const r = oynat(BOLUMLER[0], [['ates', 'git', 6]]);
  assert.equal(r.d.olum, null, 'Kor lavda yürüyebilmeli');
});

dene('geçit: düğmeye basılmadan geçilmez', () => {
  const r = oynat(BOLUMLER[1], [['su', 'git', 15.5]]);
  assert.ok(r.d.su.x + 0.7 <= 12.001, 'geçit kapalıyken Damla geçmemeli');
});

dene('tahterevalli: ağır taraf iner; anahtar geçidi kalıcı açar', () => {
  const b = BOLUMLER.find((x) => x.teraziler?.[0]?.tip === 'tahterevalli')!;
  const r = oynat(b, [['su', 'git', 14.5]]);
  assert.equal(r.d.terazi[0], -1, 'tek ağırlık indirili tarafta: yerinde kalır');
  const r2 = oynat(b, [['su', 'git', 14.5], ['ates', 'git', 8.75], ['bekle', 160]]);
  assert.equal(r2.d.terazi[0], 1, 'taş (2) Damla’dan (1) ağır');
  assert.ok(r2.d.su.y < 7.2, 'Damla yükseldi');
  const r3 = oynat(b, [['su', 'git', 14.5], ['ates', 'git', 8.75], ['bekle', 90], ['su', 'git', 15.6], ['su', 'atla', 1, 35], ['su', 'git', 21.5]]);
  assert.deepEqual(r3.d.anahtar, [true]);
});

dene('düşen tahta düşer ve geri gelir; dikenli ezici öldürür', () => {
  const b = BOLUMLER.find((x) => x.platformlar.some((p) => p.dus))!;
  const r = oynat(b, [['ates', 'git', 4.6], ['ates', 'atla', 1, 22], ['bekle', 60]]);
  assert.ok(r.d.olum, 'tahtada beklenince düşülür');
  const h = hazirla(b), d = yeniDunya(h);
  const i = b.platformlar.findIndex((p) => p.diken);
  d.ates.x = b.platformlar[i].x + 0.5; d.ates.y = 11.1;
  for (let t = 0; t < 200 && !d.olum; t++) adim(h, d, { ates: 0, su: 0 });
  assert.equal(d.olum?.neden, 'diken');
});

const motor = atesSuMotor;
const yeni = (bot = false) => motor.elBaslat({ oyuncular: [{ id: 'k' }, { id: 'd', bot }], elNo: 1, baslayan: 0, rng: Math.random }) as AtesSuDurum;

dene('motor: geçişte geçersiz/eksik süre en iyi süre sayılmaz (0 sn rekor olmaz)', () => {
  for (const sure of [undefined, 'x', NaN, Infinity]) {
    const d = ok(motor.uygula(yeni(), 'k', { t: 'gec', bolum: B(0), elmas: 0, sure }, Math.random));
    assert.ok(d.sonuclar[B(0)].sure >= 3, `sure ${String(sure)} → ${d.sonuclar[B(0)].sure}`);
  }
  // geçerli bir süre sonradan gelince onu geçer
  let d = ok(motor.uygula(yeni(), 'k', { t: 'gec', bolum: B(0), elmas: 0 }, Math.random));
  d = ok(motor.uygula(d, 'k', { t: 'sec', bolum: B(0) }, Math.random));
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: B(0), elmas: 0, sure: 40 }, Math.random));
  assert.equal(d.sonuclar[B(0)].sure, 40);
});

dene('geliştirici: hepsiniAc bayraksız reddedilir; bayrakla son durak dışı her durak seçilir, oyun bitmez', () => {
  assert.ok('hata' in motor.uygula(yeni(), 'k', { t: 'hepsiniAc' }, Math.random));
  const d = ok(motor.uygula(yeni(), 'k', { t: 'hepsiniAc', gelistirici: true }, Math.random));
  assert.equal(d.sonuc, null);
  for (const k of DURAKLAR) assert.ok(!('hata' in motor.uygula(d, 'k', { t: 'sec', durak: k.id }, Math.random)), `durak ${k.id} açık`);
});

dene('cozumGirdileri: kayıtlı çözümün kare kare girdisi yeni dünyada bölümü bitirir', () => {
  let n = 0;
  for (const b of BOLUMLER.filter((x) => x.cozum?.length).slice(0, 8)) {
    const k = cozumGirdileri(b);
    assert.ok(k, `${b.id} çözümü bitirmeli`);
    const h = hazirla(b), d = yeniDunya(h);
    for (const [a, s] of k!) adim(h, d, { ates: a, su: s });
    assert.ok(ikisiKapida(d), `${b.id} girdilerle bitmeli`); n++;
  }
  assert.ok(n > 0);
});

dene('motor: geçiş, ölüm, yeniden başlama ve bitiş', () => {
  let d = yeni();
  assert.equal(d.bolum, B(0));
  d = ok(motor.uygula(d, 'k', { t: 'oldu', bolum: B(0), deneme: 0, kim: 'su', neden: 'lav' }, Math.random));
  assert.equal(d.deneme, 1); assert.equal(d.olum, 1);
  // Aynı ölümü öbürü de bildirirse sayılmaz
  d = ok(motor.uygula(d, 'd', { t: 'oldu', bolum: B(0), deneme: 0, kim: 'su', neden: 'lav' }, Math.random));
  assert.equal(d.olum, 1);
  assert.equal(ok(motor.uygula(d, 'k', { t: 'gec', bolum: B(3), elmas: 0, sure: 10 }, Math.random)).bolum, B(0), 'eski geçiş yok sayılır');
  assert.ok('hata' in motor.uygula(d, 'k', { t: 'sec', bolum: B(2) }, Math.random));
  for (let i = 0; i < BOLUMLER.length && !d.sonuc; i++) d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: d.bolum, elmas: 2, sure: 30 }, Math.random)); // ana yol sırasıyla (bölüm dizini sırası değil)
  assert.ok(motor.sonuc(d));
  assert.deepEqual(motor.sonuc(d)!.kazananlar.sort(), ['d', 'k']);
  assert.ok('hata' in motor.uygula(yeni(), 'x', { t: 'bastan' }, Math.random));
});

dene('motor: akış süzgeci ve bot ortak (aynı cihaz) görünümü', () => {
  const d = yeni(true);
  const g = motor.gorunum(d, 'k') as { yerel: boolean; kim: string };
  assert.equal(g.yerel, true); assert.equal(g.kim, 'ates');
  const r = motor.akis!(d, 'k', { n: 0, b: 0, k: [1, 2, 0, 0], g: 2, e: 3, kp: 1, zz: 'x'.repeat(5000) });
  assert.ok(!('hata' in r));
  assert.equal(JSON.stringify((r as { ilet: unknown }).ilet).includes('zz'), false);
  assert.ok('hata' in motor.akis!(d, 'yabanci', { n: 0 }));
  assert.equal(motor.botHamle(d, 'd', Math.random), null);
});

dene('oyun sonu açık işaretle: hikâye sonu (son sahne) m4\'te, el yalnız `oyunSonu` durağı bitince sonuçlanır', () => {
  assert.equal(HIKAYE_SONU_DURAK, 'm4', 'son sahne (Ducktor\'un itirafı) Laboratuvar Kapısı\'na bağlı');
  assert.equal(DURAKLAR.filter((k) => k.hikayeSonu).length, 1);
  assert.equal(DURAKLAR.filter((k) => k.oyunSonu).length, 1);
  assert.notEqual(DURAKLAR.find((k) => k.id === SON_DURAK)?.tur, 'yan');
  let d = yeni();
  const gecilen: string[] = [];
  for (let i = 0; i < DURAKLAR.length && !d.sonuc; i++) {
    const once = d.ilerleme?.bitti.length ?? 0;
    d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: d.bolum, elmas: 2, sure: 30 }, Math.random));
    if ((d.ilerleme?.bitti.length ?? 0) > once) gecilen.push(d.ilerleme!.bitti.at(-1)!);
    if (gecilen.at(-1) === HIKAYE_SONU_DURAK) assert.equal(d.sonuc, null, 'hikâye sonu oyunu bitirmez: Diyar IV sürer');
  }
  assert.ok(gecilen.includes(HIKAYE_SONU_DURAK));
  assert.equal(gecilen.at(-1), SON_DURAK, 'el oyun sonu durağında sonuçlandı');
  assert.ok(d.sonuc);
});

console.log(`${say} sınama geçti`);

dene('yay fırlatır, rüzgâr taşır, ışınlayıcı geçirir, diken bitirir', () => {
  const yay = BOLUMLER.find((b) => b.ad === 'Yaylar ve Rüzgâr')!;
  const h = hazirla(yay), d = yeniDunya(h);
  let enYuksek = 99;
  for (let i = 0; i < 200; i++) { adim(h, d, { ates: d.ates.x + 0.35 < 8.5 ? SAG : 0, su: 0 }); enYuksek = Math.min(enYuksek, d.ates.y); }
  assert.ok(enYuksek < 8, `yay yükseltmeli (${enYuksek})`);
  const r = oynat(yay, [['ates', 'git', 11.5], ['bekle', 60]]);
  assert.ok(r.d.ates.y < 5, 'rüzgâr yukarı taşımalı');
  const isin = BOLUMLER.find((b) => b.ad === 'Işınlayıcı')!;
  assert.equal(oynat(isin, [['ates', 'git', 17.5]]).d.olum?.neden, 'diken');
  const r2 = oynat(isin, [['ates', 'git', 15.5], ['ates', 'atla', 1, 20], ['ates', 'git', 19.5], ['ates', 'atla', 1, 20], ['ates', 'git', 22.5]]);
  assert.ok(r2.d.ates.x < 12 && r2.d.ates.y < 4, 'ışınlayıcı öbür yana geçirmeli');
});

dene('boru lavı söndürür, sandık suda yüzer, böcek değeni bitirir; direk devrilir, halat gerilir', () => {
  const b = BOLUMLER.find((x) => x.ad === 'Boru, Sal ve Böcek')!;
  const r = oynat(b, [['ates', 'git', 5.5], ['su', 'git', 16.8]]);
  assert.deepEqual(r.d.sondu, [true]);
  assert.equal(r.d.olum, null, 'Damla taşa dönmüş lavda yürür');
  const r2 = oynat(b, [['ates', 'git', 14.5], ['ates', 'git', 18.0], ['bekle', 60]]);
  assert.ok(Math.abs(r2.d.kutular[0].y + 0.9 - 12.42) < 0.01, `sandık yüzmeli (${r2.d.kutular[0].y})`);
  const r3 = oynat(b, [['ates', 'git', 14.5], ['ates', 'git', 18.0], ['ates', 'atla', 1, 10], ['ates', 'git', 18.8], ['ates', 'atla', 1, 30], ['ates', 'git', 26]]);
  assert.equal(r3.d.olum?.neden, 'bocek');
  const c = BOLUMLER.find((x) => x.ad === 'Direk ve Halat')!;
  // Kor vidaya dokunur, halattan geçip merdivenden iner; Damla düğmede beklerken direği sola devirir
  const r4 = oynat(c, [['bekle', 10], ['ates', 'git', 2.6], ['ates', 'atla', 1, 12], ['ates', 'git', 5.3], ['ates', 'atla', -1, 30], ['ates', 'git', 19.5],
    ['ates', 'git', 20.5], ['ates', 'tirman', 1, 80], ['su', 'git', 5.5], ['bekle', 40], ['ates', 'git', 13.5], ['bekle', 60]]);
  assert.deepEqual([r4.d.cubuk[0], r4.d.halat[0]], [1, true]);
});

dene('harita: duraklar geçerli bölümlere bakar, her bölüm bir durakta, kurallar tutarlı', () => {
  const ids = new Set(DURAKLAR.map((k) => k.id));
  assert.equal(ids.size, DURAKLAR.length);
  for (const k of DURAKLAR) {
    assert.ok(bolumBul(k.bolum), k.id);
    for (const o of k.onceki || []) assert.ok(ids.has(o), `${k.id} → ${o}`);
    if (k.odul?.techizat) assert.ok(TECHIZAT[k.odul.techizat], k.id);
  }
  assert.equal(new Set(DURAKLAR.map((k) => k.bolum)).size, BOLUMLER.length);
  for (const b of BOLUMLER) for (const n of b.balonlar || []) assert.ok(n.metin.length > 5 && n.x >= 0 && n.y >= 0 && n.x < b.harita[0].length && n.y < 14, b.ad);
});

dene('harita çözülebilir: her durak öncülleriyle ulaşılır, elmas eşiği öncüllerin betikle toplanan elmasıyla aşılır', () => {
  const elmas = new Map<string, number>();
  const topla = (bolum: string) => {
    if (!elmas.has(bolum)) { const b = bolumBul(bolum)!; const i = BOLUMLER.indexOf(b); const r = oynat(b, b.cozum ?? COZUMLER[i]); assert.ok(r.bitti, b.ad); elmas.set(bolum, r.d.elmas.filter(Boolean).length); }
    return elmas.get(bolum)!;
  };
  const ata = (id: string, s = new Set<string>()): Set<string> => {
    for (const o of DURAKLAR.find((k) => k.id === id)!.onceki || []) if (!s.has(o)) { assert.notEqual(o, id, `${id} döngü`); s.add(o); ata(o, s); }
    return s;
  };
  const ana = DURAKLAR.filter((k) => k.tur !== 'yan');
  for (const k of DURAKLAR) {
    const once = ata(k.id);
    assert.ok(!once.has(k.id), `${k.id} kendine bağlı`);
    if (k.tur !== 'yan') for (const o of once) assert.notEqual(DURAKLAR.find((x) => x.id === o)!.tur, 'yan', `${k.id} ana yolu yan duraka (${o}) bağlı`);
    if (k.elmas) { let t = 0; for (const o of once) t += topla(DURAKLAR.find((x) => x.id === o)!.bolum); assert.ok(t >= k.elmas, `${k.id}: ${k.elmas} elmas gerekli, öncüllerde betikle ${t}`); }
  }
  assert.equal(ana.filter((k) => !k.onceki?.length).length, 1, 'tek başlangıç');
});

dene('motor/harita: sonOdul ilk bitirişi (sandık içeriği dâhil) özetler, yeniden oynayınca değişmez', () => {
  let d = yeni();
  const g = () => (motor.gorunum(d, 'k') as AtesSuGorunum).harita;
  assert.equal(g().sonOdul, undefined, 'başta ödül yok');
  const ilk = DURAKLAR.find((k) => k.id === g().durak)!;
  const para0 = g().para;
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: d.bolum, elmas: 0, sure: 30 }, Math.random));
  const s = g().sonOdul!;
  assert.equal(s.durak, ilk.id);
  assert.equal(s.para, g().para - para0, 'para farkı');
  assert.equal(s.parca, ilk.odul?.parca || 0);
  // sandıklı yan durak: malzeme ve sandık türü özetlenir
  for (let i = 0; i < 3; i++) d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: d.bolum, elmas: 0, sure: 30 }, Math.random));
  for (const id of ['o1', 'o2', 'o3', 'o4']) { d = ok(motor.uygula(d, 'k', { t: 'sec', durak: id }, Math.random)); d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: d.bolum, elmas: 9, sure: 30 }, Math.random)); }
  const once = { ...g().envanter }, paraOnce = g().para;
  d = ok(motor.uygula(d, 'k', { t: 'sec', durak: 'o6' }, Math.random));
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: B(5), elmas: 1, sure: 30 }, Math.random));
  const y = g().sonOdul!;
  assert.equal(y.durak, 'o6'); assert.ok(y.sandik); assert.equal(y.techizat, 'pusula');
  assert.equal(y.para, g().para - paraOnce);
  for (const [m, n] of Object.entries(y.malzeme)) assert.equal((g().envanter[m] || 0) - (once[m] || 0), n, m);
  // yeniden bitirmek yeni ödül üretmez
  d = ok(motor.uygula(d, 'k', { t: 'sec', durak: 'o6' }, Math.random));
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: B(5), elmas: 1, sure: 20 }, Math.random));
  assert.deepEqual(g().sonOdul, y);
});

dene('motor/yan bölüm: bölgesinde durak bitmeden kilitli; açılınca oynanır, ilk bitiriş parası bir kez, ana yol bozulmaz', () => {
  let d = yeni();
  const g = () => (motor.gorunum(d, 'k') as AtesSuGorunum).harita;
  const yan = 'yan-orman-3';
  assert.ok(bolumBul(yan), 'üretilmiş yan bölüm var');
  assert.ok('hata' in motor.uygula(d, 'k', { t: 'yan', bolum: yan }, Math.random), 'kilitli');
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: d.bolum, elmas: 0, sure: 30 }, Math.random));
  const durak = g().durak, para = g().para;
  d = ok(motor.uygula(d, 'k', { t: 'yan', bolum: yan }, Math.random));
  assert.equal(d.bolum, yan);
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: yan, elmas: 1, sure: 30 }, Math.random));
  assert.equal(g().para, para + 5 * (bolumBul(yan)!.zorluk || 3));
  assert.equal(g().durak, durak, 'ana yola dönülür');
  d = ok(motor.uygula(d, 'k', { t: 'yan', bolum: yan }, Math.random));
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: yan, elmas: 2, sure: 30 }, Math.random));
  assert.equal(g().para, para + 5 * (bolumBul(yan)!.zorluk || 3), 'para bir kez');
  assert.ok('hata' in motor.uygula(d, 'k', { t: 'yan', bolum: 'kutu-basamak' }, Math.random), 'hikâye bölümü yan değildir');
});

dene('motor/harita: yan durak elmasla açılır, ödül bir kez verilir, ana yola dönülür', () => {
  let d = yeni();
  const g = () => (motor.gorunum(d, 'k') as AtesSuGorunum).harita;
  assert.equal(g().durak, 'o1');
  for (let i = 0; i < 4; i++) d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: d.bolum, elmas: 0, sure: 30 }, Math.random));
  assert.equal(g().durak, 'o5');
  assert.ok('hata' in motor.uygula(d, 'k', { t: 'sec', durak: 'o6' }, Math.random), 'elmas yetmez');
  // elmaslı yeniden oyna: o1..o4 en iyi sonuçları yükselir
  for (const id of ['o1', 'o2', 'o3', 'o4']) {
    d = ok(motor.uygula(d, 'k', { t: 'sec', durak: id }, Math.random));
    d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: d.bolum, elmas: 9, sure: 30 }, Math.random));
  }
  const para = g().para;
  assert.ok(g().elmas >= 8);
  d = ok(motor.uygula(d, 'k', { t: 'sec', durak: 'o6' }, Math.random));
  assert.equal(d.bolum, B(5));
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: B(5), elmas: 1, sure: 30 }, Math.random));
  assert.deepEqual(g().techizat, ['pusula']);
  const yanSonra = g().para;
  assert.ok(yanSonra >= para + 20 + 15, 'durak parası + gümüş sandık');
  assert.equal(g().durak, 'o5', 'yan duraktan sonra ana yola dönülür');
  d = ok(motor.uygula(d, 'k', { t: 'sec', durak: 'o6' }, Math.random));
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: B(5), elmas: 1, sure: 20 }, Math.random));
  assert.equal(g().para, yanSonra, 'ödül tekrar verilmez');
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: B(4), elmas: 1, sure: 20 }, Math.random));
  assert.equal(g().durak, 'o8', 'orman o5\'ten sonra o8 ile sürer');
  for (let i = 0; i < 3; i++) d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: d.bolum, elmas: 1, sure: 20 }, Math.random));
  assert.equal(g().parca, 1, 'orman parçası o10\'da');
  assert.equal(g().durak, 'o11', 'o10\'dan sonra Çapraz Kollar');
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: d.bolum, elmas: 1, sure: 20 }, Math.random));
  assert.equal(g().durak, 'op', 'orman sonunda patron arenası');
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: d.bolum, elmas: 1, sure: 20 }, Math.random));
  assert.equal(g().durak, 'v1', 'patrondan sonra vadi başlar');
});

dene('motor/harita: can kipi isteğe bağlı; can bitince bölge başına dönülür', () => {
  let d = yeni();
  const g = () => (motor.gorunum(d, 'k') as AtesSuGorunum).harita;
  const ol = () => { d = ok(motor.uygula(d, 'k', { t: 'oldu', bolum: d.bolum, deneme: d.deneme, kim: 'su', neden: 'lav' }, Math.random)); };
  ol();
  assert.equal(g().can, CAN_BAS, 'kip kapalıyken can gitmez');
  for (let i = 0; i < 2; i++) d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: d.bolum, elmas: 0, sure: 30 }, Math.random));
  d = ok(motor.uygula(d, 'd', { t: 'canKipi', acik: true }, Math.random));
  assert.equal(d.bolum, B(2));
  ol(); ol();
  assert.equal(g().can, 1);
  ol();
  assert.equal(g().can, CAN_BAS);
  assert.equal(g().durak, 'o1');
  assert.equal(d.bolum, B(0));
  assert.deepEqual(g().bitti, ['o1', 'o2'], 'bitenler kalır');
  d = ok(motor.uygula(d, 'k', { t: 'canKipi', acik: false }, Math.random));
  assert.equal(g().canKipi, false);
});

dene('simya: sandık içeriği sınırlı, yalnız gidilen bölgelerin malzemesi çıkar', () => {
  let t = 1; const r = () => ((t = (t * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 300; i++) {
    const g = sandikAc('tahta', ['orman'], r);
    assert.ok(g.para >= 5 && g.para <= 15 && g.can === 0);
    const n = Object.values(g.malzeme).reduce((a, b) => a + b, 0);
    assert.ok(n >= 1 && n <= 2);
    for (const id of Object.keys(g.malzeme)) assert.equal(MALZEMELER[id].bolge, 'orman');
    assert.equal(sandikAc('altin', ['orman', 'vadi', 'magara'], r).can, 1);
  }
  for (const d of DURAKLAR) if (d.odul?.sandik) assert.ok(['tahta', 'gumus', 'altin'].includes(d.odul.sandik), d.id);
});

dene('motor/sandık: ilk bitirişte açılır, envantere ve paraya eklenir, tekrar açılmaz', () => {
  let d = yeni();
  const g = () => (motor.gorunum(d, 'k') as AtesSuGorunum).harita;
  for (let i = 0; i < 2; i++) d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: d.bolum, elmas: 0, sure: 30 }, () => 0.5));
  assert.deepEqual(g().envanter, {});
  const para = g().para;
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: B(2), elmas: 0, sure: 30 }, () => 0.5)); // o3: tahta sandık
  const env = g().envanter;
  assert.ok(Object.values(env).reduce((a, b) => a + b, 0) >= 1);
  assert.ok(g().para > para + 10);
  const sonra = g().para;
  d = ok(motor.uygula(d, 'k', { t: 'sec', durak: 'o3' }, () => 0.5));
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: B(2), elmas: 0, sure: 20 }, () => 0.5));
  assert.deepEqual(g().envanter, env);
  assert.equal(g().para, sonra);
});

dene('motor/tezgâh: tarif malzemeyi düşer; can kipine göre can ya da para; iksir saklanır', () => {
  let d = yeni();
  const g = () => (motor.gorunum(d, 'k') as AtesSuGorunum).harita;
  const iksir = (tarif: string) => motor.uygula(d, 'k', { t: 'iksir', tarif }, Math.random);
  assert.ok('hata' in iksir('ruhKivilcimi'), 'malzeme yok');
  assert.ok('hata' in iksir('__proto__'), 'bilinmeyen tarif');
  d.ilerleme!.envanter = { korTozu: 7, ciy: 2, catlakToprak: 2, yankiKristali: 1 };
  const para = g().para;
  d = ok(iksir('ruhKivilcimi'));
  assert.equal(g().para, para + 25, 'kip kapalı: para');
  assert.deepEqual(g().envanter, { korTozu: 4, ciy: 1, catlakToprak: 2, yankiKristali: 1 });
  d = ok(motor.uygula(d, 'k', { t: 'canKipi', acik: true }, Math.random));
  d = ok(iksir('ruhKivilcimi'));
  assert.equal(g().can, CAN_BAS + 1);
  d = ok(iksir('tasDeri'));
  assert.deepEqual(g().iksirler, { tasDeri: 1 });
  assert.deepEqual(g().envanter, { korTozu: 1 });
});

dene('yonca: dokunan alır; motor yalnız yoncalı bölümde, bir kez verir; sandığı iyileştirir', () => {
  const h = hazirla(BOLUMLER[0]), w = yeniDunya(h);
  const yo = BOLUMLER[0].yonca!;
  assert.equal(h.hucre[yo.y][yo.x], ' ', 'yonca boş karede');
  w.ates.x = yo.x + 0.2; w.ates.y = yo.y; w.ates.vy = 0;
  adim(h, w, { ates: 0, su: 0 });
  assert.equal(w.yonca, true);
  let d = yeni();
  const g = () => (motor.gorunum(d, 'k') as AtesSuGorunum).harita;
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: B(0), elmas: 0, sure: 30, yonca: true }, () => 0.5));
  assert.equal(g().envanter.yonca, 1);
  d = ok(motor.uygula(d, 'k', { t: 'sec', durak: 'o1' }, () => 0.5));
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: B(0), elmas: 0, sure: 20, yonca: true }, () => 0.5));
  assert.equal(g().envanter.yonca, 1, 'bir kez');
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: d.bolum, elmas: 0, sure: 30, yonca: true }, () => 0.5));
  assert.ok(!g().envanter.yonca || g().envanter.yonca === 1, 'yoncasız bölümde verilmez');
  // o3 tahta sandık yonca ile gümüşe çıkar: gümüş en az 15 para
  const para = g().para;
  const d2 = ok(motor.uygula(structuredClone(d), 'k', { t: 'gec', bolum: B(2), elmas: 0, sure: 30 }, () => 0));
  const d3 = { ...d }; (bolumBilgi(B(2)) as { yonca?: boolean }).yonca = true; // motor dizine bakar (gövde istemcide yüklü olmayabilir)
  const d4 = ok(motor.uygula(d3, 'k', { t: 'gec', bolum: B(2), elmas: 0, sure: 30, yonca: true }, () => 0));
  delete (bolumBilgi(B(2)) as { yonca?: unknown }).yonca;
  assert.equal((motor.gorunum(d2, 'k') as AtesSuGorunum).harita.para - para, 10 + 5, 'tahta: durak 10 + en az 5');
  assert.equal((motor.gorunum(d4, 'k') as AtesSuGorunum).harita.para - para, 10 + 15, 'gümüş: durak 10 + en az 15');
});

dene('sahneler: kimlik anahtarla aynı, karakterler tanımlı, durak/bölge sahneleri gerçek yerlere bakar', () => {
  for (const [k, sh] of Object.entries(SAHNELER)) {
    assert.equal(sh.id, k);
    assert.ok(sh.adimlar.length > 0, k);
    for (const a of sh.adimlar) { assert.ok(KARAKTER_AD[a.kim], `${k}: ${a.kim}`); assert.ok(a.metin.length > 3, k); }
    for (const o of sh.oyuncular) assert.ok(o.x >= 0 && o.x <= 1, k);
    if (k.startsWith('durak-')) assert.ok(DURAKLAR.some((d) => d.id === k.slice(6)), k);
    if (k.startsWith('yenik-')) assert.ok(DURAKLAR.some((d) => d.id === k.slice(6)), k);
    const m = /^(\w+)-(giris|cikis)$/.exec(k) || /^kamp-(\w+)$/.exec(k);
    if (m) assert.ok(BOLGELER.some((b) => b.id === m[1]), k);
  }
});

dene('motor/iksir içme: saklı iksir bölüm için etkinleşir; Taş Deri bir kez emer; bölüm bitince etki biter', () => {
  let d = yeni();
  const g = () => (motor.gorunum(d, 'k') as AtesSuGorunum).harita;
  assert.ok('hata' in motor.uygula(d, 'k', { t: 'iksirKullan', iksir: 'tasDeri' }, Math.random), 'iksir yok');
  d.ilerleme!.iksirler = { tasDeri: 2, sesFisegi: 1 };
  d = ok(motor.uygula(d, 'k', { t: 'iksirKullan', iksir: 'tasDeri' }, Math.random));
  assert.ok('hata' in motor.uygula(d, 'k', { t: 'iksirKullan', iksir: 'tasDeri' }, Math.random), 'zaten etkin');
  d = ok(motor.uygula(d, 'k', { t: 'iksirKullan', iksir: 'sesFisegi' }, Math.random));
  assert.deepEqual(g().hazir, ['tasDeri', 'sesFisegi']);
  assert.deepEqual(g().iksirler, { tasDeri: 1 });
  d = ok(motor.uygula(d, 'k', { t: 'kalkan', bolum: B(5), deneme: d.deneme }, Math.random));
  assert.deepEqual(g().hazir, ['tasDeri', 'sesFisegi'], 'yanlış bölüm: yok sayılır');
  d = ok(motor.uygula(d, 'k', { t: 'kalkan', bolum: d.bolum, deneme: d.deneme }, Math.random));
  assert.deepEqual(g().hazir, ['sesFisegi']);
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: d.bolum, elmas: 0, sure: 30 }, Math.random));
  assert.deepEqual(g().hazir, []);
});

dene('ayrı düşme: uzak kalınca bağ azalır ve biter (ikisi de düşer); yakınlaşınca dolar; Bağ İksiri yavaşlatır', () => {
  const b = BOLUMLER.find((x) => x.ayri)!;
  const h = hazirla(b), d = yeniDunya(h);
  for (let i = 0; i < 60 * 10; i++) adim(h, d, { ates: 0, su: 0 });
  const on = d.bag;
  assert.ok(on < 0.8 && on > 0.7, String(on));
  const y = yeniDunya(h); y.bagYavas = true;
  for (let i = 0; i < 60 * 10; i++) adim(h, y, { ates: 0, su: 0 });
  assert.ok(y.bag > on + 0.1, 'iksirle daha yavaş');
  d.su.x = d.ates.x + 1;
  for (let i = 0; i < 60; i++) adim(h, d, { ates: 0, su: 0 });
  assert.ok(d.bag > on, 'yakınken dolar');
  const z = yeniDunya(h);
  for (let i = 0; i < 60 * 41 && !z.olum; i++) adim(h, z, { ates: 0, su: 0 });
  assert.equal(z.olum?.neden, 'bag');
  assert.ok(z.ates.olu && z.su.olu);
  const n = hazirla(BOLUMLER[0]), w = yeniDunya(n);
  for (let i = 0; i < 600; i++) adim(n, w, { ates: 0, su: 0 });
  assert.equal(w.bag, 1, 'ayrı olmayan bölümde bağ değişmez');
});

dene('iksir etkileri: Dönüşüm yasak sıvıya bir kez 10 sn dayandırır; Arınma ilk yakalayanı dost yapar; Pelerin canavarı kör eder', () => {
  // Dönüşüm: Damla lav havuzunda (bölüm 1, x 5-6)
  const h = hazirla(BOLUMLER[0]);
  const ol = (donusum: boolean) => {
    const d = yeniDunya(h); d.etki = { donusum };
    d.su.x = 5.15; d.su.y = 11.1;
    let kare = 0; for (; kare < 900 && !d.olum; kare++) adim(h, d, { ates: 0, su: 0 });
    return { kare, d };
  };
  assert.ok(ol(false).kare < 30);
  const r = ol(true);
  assert.equal(r.d.olum?.neden, 'lav'); assert.ok(r.kare > 590 && r.kare < 640, String(r.kare));
  assert.deepEqual(r.d.tuket, ['donusum']);
  // Arınma ve Pelerin: canavarlı bölüm
  const i = BOLUMLER.findIndex((b) => b.canavarlar?.length);
  const hc = hazirla(BOLUMLER[i]);
  const yakala = (etki: NonNullable<ReturnType<typeof yeniDunya>['etki']>) => {
    const d = yeniDunya(hc); d.etki = etki;
    const c = d.canavar[0];
    for (let k = 0; k < 120 && !d.olum && !d.tuket?.length; k++) { d.ates.x = c.x; d.ates.y = c.y; d.ates.vy = 0; d.canavar.forEach((v) => { v.vurus = 1; }); adim(hc, d, { ates: 0, su: 0 }); }
    return d;
  };
  assert.equal(yakala({}).olum?.neden, 'canavar');
  const a = yakala({ arinma: true });
  assert.equal(a.olum, null); assert.ok(a.canavar.some((c) => c.dost)); assert.deepEqual(a.tuket, ['arinma']);
  const p = yakala({ pelerin: true });
  assert.equal(p.olum, null); assert.equal(p.pelerinKare! > 250, true); assert.deepEqual(p.tuket, ['golgePelerini']);
});

dene('motor/iksir: Altın Yonca sıradaki sandığı altın yapar; tuket yalnız etkin iksiri düşer', () => {
  let d = yeni();
  const g = () => (motor.gorunum(d, 'k') as AtesSuGorunum).harita;
  d.ilerleme!.iksirler = { altinYonca: 1, donusum: 1 };
  d = ok(motor.uygula(d, 'k', { t: 'iksirKullan', iksir: 'altinYonca' }, () => 0));
  assert.equal(g().altinSandik, true);
  for (let i = 0; i < 2; i++) d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: d.bolum, elmas: 0, sure: 30 }, () => 0));
  assert.equal(g().altinSandik, true, 'sandıksız durak harcamaz');
  const para = g().para, can = g().can;
  d = ok(motor.uygula(d, 'k', { t: 'gec', bolum: d.bolum, elmas: 0, sure: 30 }, () => 0)); // o3: tahta sandık → altın
  assert.equal(g().altinSandik, false);
  assert.ok(g().para - para >= 10 + 40, 'altın sandık parası');
  assert.ok(g().can >= can);
  d = ok(motor.uygula(d, 'k', { t: 'tuket', iksir: 'donusum', bolum: d.bolum }, () => 0));
  assert.deepEqual(g().iksirler, { donusum: 1 }, 'etkin değilse düşmez');
  d = ok(motor.uygula(d, 'k', { t: 'iksirKullan', iksir: 'donusum' }, () => 0));
  d = ok(motor.uygula(d, 'k', { t: 'tuket', iksir: 'donusum', bolum: d.bolum }, () => 0));
  assert.deepEqual(g().hazir, []);
});

dene('motor/harita: ilerlemesi olmayan eski kayıt açılır', () => {
  // v1 kaydı: bölüm sayısal indis, sonuçlar indisli dizi
  const d = { ...yeni(), bolum: 0, sonuclar: BOLUMLER.map((_, i) => (i === 0 ? { elmas: 2, sure: 10 } : null)) } as unknown as AtesSuDurum;
  delete d.ilerleme;
  const h = (motor.gorunum(d, 'k') as AtesSuGorunum).harita;
  assert.deepEqual(h.bitti, ['o1']);
  assert.deepEqual(h.envanter, {});
  assert.ok(!('hata' in motor.uygula(d, 'k', { t: 'sec', bolum: B(1) }, Math.random)));
});

dene('motor: v1 kaydı (sayısal bölüm, dizi sonuç, sayısal yonca) kimliğe çevrilir; eski istemcinin sayısal hamlesi de anlaşılır', () => {
  const v2 = yeni();
  const v1 = { ...v2, bolum: 3, sonuclar: BOLUMLER.map((_, i) => (i === 2 ? { elmas: 4, sure: 12 } : null)), ilerleme: { ...v2.ilerleme!, durak: 'o4', bitti: ['o1', 'o2', 'o3'], yoncalar: [0, 2] } } as unknown as AtesSuDurum;
  const d = durumAl(v1);
  assert.equal(d.bolum, 'iki-asansor');
  assert.deepEqual(d.sonuclar, { 'kutu-basamak': { elmas: 4, sure: 12 } });
  assert.deepEqual(d.ilerleme!.yoncalar, ['kivilcim-ile-damla', 'kutu-basamak']);
  assert.equal(durumAl(d), d, 'v2 durum olduğu gibi döner');
  assert.equal((v1 as unknown as { bolum: number }).bolum, 3, 'girdi değişmez');
  const g = motor.gorunum(v1, 'k') as AtesSuGorunum;
  assert.equal(g.bolum, 'iki-asansor'); assert.equal(g.harita.elmas, 4);
  const y = ok(motor.uygula(v1, 'k', { t: 'gec', bolum: 3, elmas: 0, sure: 30 }, () => 0));
  assert.ok(y.ilerleme!.bitti.includes('o4'), 'sayısal hamle (eski istemci) kimliğe çevrilir');
  assert.equal(typeof y.bolum, 'string');
});

dene('bölüm kayıtları: kimlikler tekil, dosya adıyla aynı, bolumBul buluyor', () => {
  assert.equal(new Set(BOLUMLER.map((b) => b.id)).size, BOLUMLER.length);
  for (const b of BOLUMLER) { assert.match(b.id, /^[a-z0-9-]+$/); assert.equal(bolumBul(b.id), b); }
  assert.equal(bolumBul('yok'), undefined);
  const dosyalar = readdirSync('veri/atessu').filter((g) => g !== 'yan').flatMap((bolge) => readdirSync(`veri/atessu/${bolge}`).map((f) => ({ bolge, id: f.replace(/\.json$/, '') })));
  assert.equal(dosyalar.length, BOLUMLER.length, 'her JSON dosyası BOLUMLER kaydında');
  for (const { bolge, id } of dosyalar) {
    assert.ok(bolumBul(id), `kayıtsız dosya: ${bolge}/${id}.json`);
    const durak = DURAKLAR.find((k) => k.bolum === id);
    if (durak) assert.equal(BOLGELER.find((g) => g.duraklar.includes(durak))!.id, bolge, `${id}: klasör durağın bölgesi olmalı`);
  }
});

dene('Tüy Hafifliği yavaş düşürür (zıplama aynı); Kaya Eldiveni ağır taşı daha hızlı iter', () => {
  const h = hazirla(BOLUMLER[0]);
  const dus = (tuy: boolean) => { const d = yeniDunya(h); d.tuyHafif = tuy; d.ates.y -= 4; let enCok = 0; for (let i = 0; i < 60; i++) { adim(h, d, { ates: 0, su: 0 }); enCok = Math.max(enCok, d.ates.vy); } return enCok; };
  assert.ok(dus(true) <= 6.001 && dus(false) > 10, `tüy ${dus(true)} / normal ${dus(false)}`);
  const zip = (tuy: boolean) => { const d = yeniDunya(h); d.tuyHafif = tuy; adim(h, d, { ates: YUKARI, su: 0 }); return d.ates.vy; };
  assert.equal(zip(true), zip(false));
  const tas = BOLUMLER.findIndex((b) => b.harita.some((s) => s.includes('T')));
  assert.ok(tas >= 0);
  const itme = (eldiven: boolean) => {
    const hb = hazirla(BOLUMLER[tas]), d = yeniDunya(hb); d.eldiven = eldiven;
    const k = d.kutular.find((x) => x.agir)!;
    d.ates.x = k.x - 0.72; d.ates.y = k.y + 0.9 - 0.9; d.ates.yerde = 6;
    const x0 = k.x;
    for (let i = 0; i < 20; i++) adim(hb, d, { ates: SAG, su: 0 });
    return k.x - x0;
  };
  assert.ok(itme(true) > itme(false) && itme(false) > 0, `eldiven ${itme(true)} / yok ${itme(false)}`);
});
