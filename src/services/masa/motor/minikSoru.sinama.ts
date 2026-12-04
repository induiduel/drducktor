/** Minik Dâhiler soru üreteci ve katalog sınamaları: npx tsx src/services/masa/motor/minikSoru.sinama.ts */
import assert from 'node:assert/strict';
import { MINIK_TURLER, type G, type Soru, type Zorluk } from '../../../minik/tipler';
import { URETEC, Yeniden, anahtar, doser, saatYazi, tl } from '../../../minik/uretec';
import { KOVA_HEDEF, imza, kova, mulberry, soruGetir, tumSorular, ZORLUKLAR } from '../../../minik/katalog';

let n = 0;
const t = (ad: string, f: () => void) => { f(); n++; console.log('  ✓', ad); };

/** Türe özgü bağımsız çözücü: doğru şıkkı sahneden yeniden hesaplar (olabilen türlerde) */
function coz(s: Pick<Soru, 'sahne' | 'secenek' | 'istem'> & { tur: string }): string | null {
  const g = s.sahne[0];
  if (s.tur === 'kup' && g?.k === 'kup') return anahtar({ k: 'sayi', n: g.h.flat().reduce((a, b) => a + b, 0) });
  if (s.tur === 'renk' && g?.k === 'yazi') return anahtar({ k: 'renk', r: s.istem.includes('zemin') && g.z ? g.z : g.r });
  if (s.tur === 'saat' && (s.istem.includes(' sonra') || s.istem.includes(' önce'))) {
    if (g?.k !== 'saat') return null;
    const dk = (s.istem.startsWith('Bir buçuk') ? 90 : s.istem.startsWith('1 saat') ? 60 : s.istem.startsWith('Çeyrek') ? 15 : 30) * (s.istem.includes('önce') ? -1 : 1);
    const t = ((((g.s % 12) * 60 + g.d + dk) % 720) + 720) % 720;
    return anahtar({ k: 'metin', m: saatYazi(Math.floor(t / 60) || 12, t % 60) });
  }
  if (s.tur === 'sifre' && g?.k === 'grup' && s.sahne[1]?.k === 'grup') {
    const harita = new Map<string, string>();
    for (let i = 0; i < g.l.length; i += 2) harita.set((g.l[i] as { e: string }).e, (g.l[i + 1] as { m: string }).m.slice(1));
    return anahtar({ k: 'sayi', n: Number((s.sahne[1] as Extract<G, { k: 'grup' }>).l.map((x) => harita.get((x as { e: string }).e)).join('')) });
  }
  if (s.tur === 'saat' && g?.k === 'saat') return anahtar({ k: 'metin', m: saatYazi(g.s, g.d) });
  if (s.tur === 'para' && g?.k === 'para') return anahtar({ k: 'metin', m: tl(g.l.reduce((a, b) => a + b, 0)) });
  if (s.tur === 'sayma' && g?.k === 'dizi') return anahtar({ k: 'sayi', n: g.l.length });
  if (s.tur === 'fark' && g?.k === 'grup') {
    const [a, b] = g.l as Extract<G, { k: 'izgara' }>[];
    return anahtar({ k: 'sayi', n: a.h.filter((x, i) => anahtar(x!) !== anahtar(b.h[i]!)).length });
  }
  if (s.tur === 'labirent' && g?.k === 'ipler') return anahtar({ k: 'emoji', e: g.son[g.y[g.q][g.y[g.q].length - 1]] });
  if (s.tur === 'yon' && g?.k === 'yonizgara') {
    let [r, c] = g.bas;
    for (const o of g.ok) { if (o === 'y') r--; else if (o === 'a') r++; else if (o === 's') c--; else c++; }
    const x = g.nesne.find(([y, xx]) => y === r && xx === c);
    return x ? anahtar({ k: 'emoji', e: x[2] }) : 'yok';
  }
  return null;
}

t('her tür, her zorluk, 200 tohum: tek doğru, şıklar farklı, çözücüyle uyumlu', () => {
  for (const tur of MINIK_TURLER) for (const z of ZORLUKLAR) {
    let uretilen = 0;
    for (let i = 0; i < 200; i++) {
      let c;
      try { c = URETEC[tur](mulberry(1000 + i * 7919 + z), z as Zorluk); } catch (e) { if (e instanceof Yeniden) continue; throw e; }
      uretilen++;
      assert.ok(c.secenek.length >= 3 && c.secenek.length <= 4, `${tur}/${z} şık sayısı ${c.secenek.length}`);
      assert.ok(Number.isInteger(c.d) && c.d >= 0 && c.d < c.secenek.length, `${tur}/${z} doğru şık`);
      assert.equal(new Set(c.secenek.map(anahtar)).size, c.secenek.length, `${tur}/${z} şıklar farklı olmalı`);
      assert.ok(c.istem.length > 5);
      const cz = coz({ ...c, tur });
      if (cz) assert.equal(anahtar(c.secenek[c.d]), cz, `${tur}/${z} çözücü`);
      // Doğru şık çözücüye uyuyorsa başka hiçbir şık uymamalı (tek doğru)
      if (cz) assert.equal(c.secenek.filter((x) => anahtar(x) === cz).length, 1);
      if (tur === 'hafiza') assert.ok(c.ezber && c.ezber.length >= 3);
    }
    assert.ok(uretilen >= 40, `${tur}/${z}: 200 tohumdan yalnız ${uretilen} soru`);
  }
});

t('parça-bütün: doğru parçalar şekli döşer, yanlışlar döşeyemez', () => {
  for (const z of ZORLUKLAR) for (const s of kova('parca', z)) {
    const hedef = s.sahne[0] as Extract<G, { k: 'piksel' }>;
    const hucre = (p: Extract<G, { k: 'piksel' }>) => p.h.flatMap((v, i) => (v ? [[Math.floor(i / p.n), i % p.n] as [number, number]] : []));
    s.secenek.forEach((g, i) => {
      const parcalar = (g as Extract<G, { k: 'grup' }>).l.map((p) => hucre(p as Extract<G, { k: 'piksel' }>));
      assert.equal(doser(hucre(hedef), parcalar), i === s.d, `${s.id} şık ${i}`);
    });
  }
});

t('katalog: en az 1000 benzersiz soru, kalıcı kimlik, tek doğru', () => {
  const l = tumSorular();
  assert.ok(l.length >= 1000, `katalog ${l.length}`);
  assert.equal(new Set(l.map((s) => s.id)).size, l.length);
  assert.equal(new Set(l.map(imza)).size, l.length, 'eş soru var');
  for (const tur of MINIK_TURLER) assert.ok(l.filter((s) => s.tur === tur).length >= 60, `${tur} az`);
  for (const s of l) { assert.ok(s.d >= 0 && s.d < s.secenek.length); assert.deepEqual(soruGetir(s.id), s); }
  assert.equal(soruGetir('oruntu-1-9999'), null);
  assert.equal(soruGetir('yok-1-0000'), null);
  console.log(`    katalog: ${l.length} soru (kova hedefi ${KOVA_HEDEF})`);
});

console.log(`${n} sınama geçti`);
