/**
 * Çözülebilirlik kapısı: her bölüm ya kayıtlı bir çözümle (JSON `cozum` alanı ya da atesSu.sinama.ts COZUMLER) ya da
 * arayıcı çözücünün bulduğu çözümle baştan sona oynanarak doğrulanır. Ayrıca çözücünün kendisi, çözebildiği bilinen
 * bölümlerde sınanır (bulunan betik `oynat` ile kapıya varmalı).
 */
import assert from 'node:assert/strict';
import { BOLUMLER } from './atesSuBolumler';
import { coz, durumOzet } from './atesSuCozucu';
import { oynat } from './atesSuOyna';
import { hazirla, yeniDunya } from './atesSuFizik';
import { COZUMLER } from './atesSu.sinama';

let say = 0;
const dene = (ad: string, f: () => void) => { f(); say++; console.log('✓', ad); };

/**
 * Çözücünün sınırlı arama bütçesiyle (≤ 4 sn) bulamadığı bölümler: elle çözüm gerekli.
 * Bunlar CI'da yalnız kayıtlı çözümle doğrulanır; bu listedeki her bölümün kayıtlı çözümü OLMAK ZORUNDA.
 * (Nedenleri: çok aşamalı düğme/terazi/asansör sıralaması, taş/testi taşıma, uzun bekleme isteyen zamanlama.)
 */
export const ELLE_COZUM: readonly string[] = [
  'kutu-basamak', 'iki-asansor', 'zehir-golu', 'tahterevalli-ve-anahtar', 'makara-ve-tas',
  'merdiven-sarmasik-ve-testi', 'atesbocegi-patikasi', 'sal-ve-asansor', 'vadi-kapisi',
  // B1 yeniden tasarımları: geri alınamaz sıra, kol yönü, çöken tahta zamanlaması (elle girdi adımlarıyla)
  'sandik-nobetci', 'coken-kopru', 'direk-ve-halat',
];

/** CI'da çözücüyle yeniden çözülen bölümler (çabuk bulunanlar; çözücünün bozulmadığını gösterir) */
const COZUCU_SINAMA = ['asili-tuzaklar', 'boru-sal-ve-bocek',
  'donuk-kugu', 'magma-ordegi', 'yarik-vadi', 'yaylar-ve-ruzgar', 'konduktor-golem', 'isinlayici', 'catlak-magara', 'kol-takasi', 'yay-basamaklari'];

dene('çözücü bölüm listesi tutarlı', () => {
  const idler = new Set(BOLUMLER.map((b) => b.id));
  for (const id of [...ELLE_COZUM, ...COZUCU_SINAMA]) assert.ok(idler.has(id), id);
});

dene('durum özeti kareye yuvarlanır (küçük kayma aynı düğüm)', () => {
  const h = hazirla(BOLUMLER[0]), d = yeniDunya(h), e = yeniDunya(h);
  e.ates.x += 0.05;
  assert.equal(durumOzet(d), durumOzet(e));
  e.su.x += 2;
  assert.notEqual(durumOzet(d), durumOzet(e));
});

const bas = Date.now();
BOLUMLER.forEach((b, i) => dene(`çözülebilir: ${b.id}`, () => {
  const kayitli = b.cozum ?? COZUMLER[i];
  if (kayitli?.length) {
    const r = oynat(b, kayitli);
    assert.ok(r.bitti, `${b.id}: kayıtlı çözüm kapıya varmıyor (${JSON.stringify(r.d.olum)})`);
    return;
  }
  assert.ok(!ELLE_COZUM.includes(b.id), `${b.id}: elle çözüm gerekli ama kayıtlı çözüm yok`);
  const s = coz(b, { sureMs: 8000 });
  assert.ok(s, `${b.id}: kayıtlı çözüm yok ve çözücü bulamadı (çözümü kaydedin: node scripts/atessu-coz.mjs ${b.id})`);
  assert.ok(oynat(b, s.betik).bitti);
}));

for (const id of COZUCU_SINAMA) dene(`çözücü buluyor: ${id}`, () => {
  const b = BOLUMLER.find((x) => x.id === id)!;
  const s = coz(b, { dugum: 1500, sureMs: 30000 }); // düğüm bütçesi belirleyici (yüklü makinede süre sınırı oynamaz)
  assert.ok(s, `${id}: çözücü bulamadı`);
  assert.ok(s.betik.every((a) => a[0] === 'girdi' || a[0] === 'bekle'));
  assert.ok(oynat(b, s.betik).bitti);
});

dene('çözücü elmas kipi: bulunan çözüm bütün elmasları toplayıp kapıya varır (ayna-kuyusu)', () => {
  const b = BOLUMLER.find((x) => x.id === 'ayna-kuyusu')!;
  const s = coz(b, { dugum: 1500, sureMs: 60000, elmas: true });
  assert.ok(s, 'elmaslı çözüm bulunamadı');
  const r = oynat(b, s.betik);
  assert.ok(r.bitti && r.d.elmas.every(Boolean));
});

dene('çözücü bütçe dolunca null döner', () => {
  const b = BOLUMLER.find((x) => x.id === ELLE_COZUM[0])!;
  assert.equal(coz(b, { dugum: 3 }), null);
});

console.log(`${say} sınama geçti (${((Date.now() - bas) / 1000).toFixed(1)} sn)`);
