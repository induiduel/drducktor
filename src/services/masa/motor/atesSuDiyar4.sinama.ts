// Diyar IV düzenekleri (eklenti): gelgit ve hava kabarcığı gerçekten oyunu değiştiriyor mu, belirlenimci mi
import assert from 'node:assert/strict';
import './eklentiler';
import { bolumBul, type AtesSuBolum } from './atesSuBolumler';
import { adim, hazirla, SAG, yeniDunya, type Dunya } from './atesSuFizik';
import { GELGIT_AD, gelgitYuzey, type GelgitDurum } from './eklentiler/gelgit';
import { HAVA_AD, HAVA_KARE, type HavaDurum } from './eklentiler/havaKabarcigi';
import { oynat } from './atesSuOyna';

let say = 0;
const dene = (ad: string, f: () => void) => { f(); say++; console.log('✓', ad); };
const B = (id: string) => bolumBul(id)!;
/** Kor `n` adım sağa yürür (Damla durur) */
function korYuru(b: AtesSuBolum, n: number, bekle = 0): Dunya {
  const h = hazirla(b), d = yeniDunya(h);
  for (let i = 0; i < bekle && !d.olum; i++) adim(h, d, { ates: 0, su: 0 });
  for (let i = 0; i < n && !d.olum; i++) adim(h, d, { ates: SAG, su: 0 });
  return d;
}

dene('gelgit: yüzey alt ile üst arasında gidip gelir; faz 0 en düşük, yarı periyot en yüksek', () => {
  const g = { x: 0, w: 1, ust: 10, alt: 12, periyot: 2 };
  assert.equal(gelgitYuzey(g, 0), 12);
  assert.ok(Math.abs(gelgitYuzey(g, 60) - 10) < 1e-9);
  assert.ok(Math.abs(gelgitYuzey(g, 120) - 12) < 1e-9);
});

dene('gelgit: su yüksekken havzaya giren Kor söner, Damla sönmez; çekilince Kor geçer', () => {
  const b = B('gelgit-magarasi');
  const d = korYuru(b, 200);
  assert.deepEqual(d.olum, { kim: 'ates', neden: 'su' }, 'yüksek suda Kor söner');
  const h = hazirla(b), d2 = yeniDunya(h);
  for (let i = 0; i < 300 && !d2.olum; i++) adim(h, d2, { ates: 0, su: SAG });
  assert.equal(d2.olum, null, 'Damla suda yürür');
  assert.ok((d2.ek![GELGIT_AD] as GelgitDurum).yuzey.length === 1);
});

dene('hava kabarcığı: kabarcıksız Kor suda söner; kabarcıkla geçer, süre bitince yine söner', () => {
  const b = B('hava-kabarcigi');
  const kabarciksiz = { ...b, kabarciklar: [] } as AtesSuBolum;
  assert.equal(korYuru(kabarciksiz, 200).olum?.neden, 'su');
  const h = hazirla(b), d = yeniDunya(h);
  let aldi = false;
  for (let i = 0; i < 90 && !d.olum; i++) { adim(h, d, { ates: SAG, su: 0 }); aldi ||= (d.ek![HAVA_AD] as HavaDurum).hava > 0; }
  assert.ok(aldi, 'kabarcık alındı');
  assert.equal(d.olum, null, 'kabarcıkla suda yürüyor');
  for (let i = 0; i < HAVA_KARE && !d.olum; i++) adim(h, d, { ates: 0, su: 0 });
  assert.equal(d.olum?.neden, 'su', 'hava bitince söner');
});

dene('Diyar IV bölümleri: kayıtlı çözüm biter ve iki kez oynatınca aynı sonuç (belirlenimci)', () => {
  for (const id of ['gelgit-magarasi', 'ada-tasi', 'nobetci-kaya', 'kiyi-kapisi', 'hava-kabarcigi', 'kabarciktan-kabarciga', 'ates-mercani', 'mercan-kapisi']) {
    const b = B(id);
    assert.ok(b.cozum, `${id}: çözüm yok`);
    const r1 = oynat(b, b.cozum!), r2 = oynat(b, b.cozum!);
    assert.ok(r1.bitti, `${id}: çözüm bitmiyor`);
    assert.equal(JSON.stringify(r1.d), JSON.stringify(r2.d), id);
  }
});

console.log(`diyar4: ${say} sınama tamam`);
