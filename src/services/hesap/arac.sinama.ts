/** QR kodlayıcı ve mevsim tarihi sınaması: `npx tsx src/services/hesap/arac.sinama.ts` */
import assert from 'node:assert/strict';
import { qrMatris, qrYol } from '../../utils/qr';
import { yilbasiMi } from '../../temalar/mevsim';
import { randomBytes } from 'node:crypto';
import { KOD_ABECE, KOD_UZUNLUK, kodTemiz, kodUret } from './ebeveynKod';

let say = 0;
const dene = (ad: string, f: () => void) => { f(); say++; console.log('✓', ad); };

dene('qr: boyut sürüme göre büyür, bulucu desenleri yerinde', () => {
  const k = qrMatris('ABC');
  assert.equal(k.length, 21);
  const uzun = qrMatris('https://oyun.example/arkadaslar/ekle?kod=AB12CD');
  assert.ok(uzun.length > 21 && (uzun.length - 17) % 4 === 0);
  for (const m of [k, uzun]) {
    const n = m.length;
    for (const [x, y] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
      for (let i = 0; i < 7; i++) { assert.ok(m[y][x + i] && m[y + 6][x + i] && m[y + i][x] && m[y + i][x + 6]); }
      assert.ok(m[y + 3][x + 3]);
      assert.ok(!m[y + 1][x + 1]);
    }
  }
  assert.equal(qrYol('ABC').boyut, 21);
});

dene('mevsim: 1 Aralık – 6 Ocak', () => {
  assert.ok(yilbasiMi(new Date(2026, 11, 1)));
  assert.ok(yilbasiMi(new Date(2027, 0, 6)));
  assert.ok(!yilbasiMi(new Date(2027, 0, 7)));
  assert.ok(!yilbasiMi(new Date(2026, 10, 30)));
});

dene('ebeveyn kodu: 8 karakter, abeceden, temizleme', () => {
  const l = new Set(Array.from({ length: 500 }, () => kodUret((n) => randomBytes(n))));
  assert.ok(l.size > 495);
  for (const k of l) { assert.equal(k.length, KOD_UZUNLUK); assert.ok([...k].every((h) => KOD_ABECE.includes(h))); }
  assert.equal(kodTemiz(' abcd-2345 '), 'ABCD2345');
  assert.equal(kodTemiz('O0I1L'), '');
  assert.equal(kodTemiz('123456'), '23456');
});

console.log(`araç: ${say} sınama tamam`);
