import assert from 'node:assert/strict';
import { basarimlar, bolumElmasi } from './atesSuBasarim';
import { BOLUMLER, YAN_BOLUMLER } from './atesSuBolumler';
import { BOLGELER } from './atesSuHarita';

const bos = { bitti: [], sonuclar: {}, para: 0, techizat: [], yoncalar: [], parca: 0 };
const b0 = basarimlar(bos);
assert.equal(b0.filter((b) => b.acik).length, 0, 'boş ilerlemede başarım yok');
assert.equal(new Set(b0.map((b) => b.id)).size, b0.length, 'kimlikler tekil');

const ilk = BOLUMLER[0];
const n = bolumElmasi(ilk.id);
assert.ok(n > 0, 'ilk bölümde elmas var');
const orman = BOLGELER[0].duraklar.filter((d) => d.tur !== 'yan').map((d) => d.id);
const yan = Object.fromEntries(YAN_BOLUMLER.slice(0, 10).map((b) => [b.id, { elmas: 1, sure: 40 }]));
const b1 = basarimlar({ ...bos, bitti: orman, sonuclar: { [ilk.id]: { elmas: n, sure: 15 }, ...yan }, para: 250 });
const acik = new Set(b1.filter((b) => b.acik).map((b) => b.id));
for (const id of ['ilk-adim', 'bolge-orman', 'kusursuz', 'hizli', 'yan-10', 'para-200']) assert.ok(acik.has(id), id);
assert.ok(!acik.has('bolge-vadi') && !acik.has('yan-50'));
console.log('başarım: 3 sınama tamam');
