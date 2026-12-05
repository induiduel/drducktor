/**
 * Ateş ve Su son masa kaydı kimliğe bağlıdır (K4 N1): `npx tsx src/services/masa/motor/atesSuSonMasa.sinama.ts`
 * Kimlik değişince (çıkış, misafir, başka hesap) oyun sayfası eski kişinin masasına götürmez (izleyici olunmaz), yeni masa kurar.
 */
import assert from 'node:assert/strict';

const depo = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => depo.get(k) ?? null, setItem: (k: string, v: string) => void depo.set(k, v), removeItem: (k: string) => void depo.delete(k),
  clear: () => depo.clear(), key: () => null, length: 0,
};
const { sonMasaAl, sonMasaYaz } = await import('../../../components/masa/atessu/atesSuGorulen');

let say = 0;
const dene = (ad: string, f: () => void) => { f(); say++; console.log('✓', ad); };

dene('aynı kimlik kendi son masasını alır, başka kimlik almaz', () => {
  depo.clear();
  sonMasaYaz({ kod: 'AAAAA', durak: 'o1', bitti: 3, zaman: Date.now(), ben: 'kisi-1' });
  assert.equal(sonMasaAl('kisi-1')?.kod, 'AAAAA');
  assert.equal(sonMasaAl('kisi-2'), null, 'başka kimlik eski masaya gönderilmez');
  assert.equal(sonMasaAl(''), null, 'kimlik bilinmiyorsa masa seçilmez');
});

dene('kimliksiz eski kayıt yok sayılır', () => {
  depo.clear();
  localStorage.setItem('atessu-son-masa', JSON.stringify({ kod: 'BBBBB', durak: 'o1', bitti: 9, zaman: Date.now() }));
  assert.equal(sonMasaAl('kisi-1'), null);
});

dene('yeni kimliğin masası, eski kimliğin daha ileri kaydının yerine yazılır', () => {
  depo.clear();
  sonMasaYaz({ kod: 'AAAAA', durak: 'o5', bitti: 9, zaman: Date.now(), ben: 'kisi-1' });
  sonMasaYaz({ kod: 'CCCCC', durak: 'o1', bitti: 0, zaman: Date.now(), ben: 'kisi-2' });
  assert.equal(sonMasaAl('kisi-2')?.kod, 'CCCCC');
  // aynı kimlikte daha geri yeni masa ileri kaydı ezmez (eski kural korunur)
  sonMasaYaz({ kod: 'DDDDD', durak: 'o1', bitti: 0, zaman: Date.now(), ben: 'kisi-2' });
  assert.equal(sonMasaAl('kisi-2')?.kod, 'DDDDD', 'eşit ilerlemede yeni masa yazılır');
  sonMasaYaz({ kod: 'CCCCC', durak: 'o3', bitti: 4, zaman: Date.now(), ben: 'kisi-2' });
  sonMasaYaz({ kod: 'EEEEE', durak: 'o1', bitti: 1, zaman: Date.now(), ben: 'kisi-2' });
  assert.equal(sonMasaAl('kisi-2')?.kod, 'CCCCC', 'daha geri masa ileri kaydı ezmez');
});

console.log(`${say} sınama geçti`);
