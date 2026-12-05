// Uçtan uca Ateş ve Su arkadaş masası: sıfırdan (ilk durak) ve arkadaş kaydıyla devam (kayıttaki durak); hesap ilerlemesi yüklenmez.
// node scripts/atessu-ortak-uctan.mjs [port | https://adres]
import WebSocket from 'ws';
const ARG = process.argv[2] || '5180', KOK = /^https?:/.test(ARG) ? ARG.replace(/\/$/, '') : `http://localhost:${ARG}`, WS = KOK.replace(/^http/, 'ws');
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const hata = (m) => { console.error('✗', m); process.exit(1); };
async function oyuncu(ad) {
  const { jeton } = await (await fetch(`${KOK}/api/hesap/oturum`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ad }) })).json();
  const ws = new WebSocket(`${WS}/api/masa/ws`);
  const o = { ws, oda: null, hatalar: [], y: (x) => ws.send(JSON.stringify(x)) };
  ws.on('message', (m) => { const v = JSON.parse(m); if (v.t === 'hata') o.hatalar.push(v.mesaj); if (v.t === 'durum') o.oda = v.oda; });
  await new Promise((r) => ws.on('open', r));
  o.y({ t: 'gir', jeton, ad }); await bekle(150);
  return o;
}
async function dene(ayar) {
  const a = await oyuncu('Kor' + Math.random().toString(36).slice(2, 6)), b = await oyuncu('Damla' + Math.random().toString(36).slice(2, 6));
  a.y({ t: 'kur', tur: 'atessu', ayar }); await bekle(250);
  if (!a.oda) hata('masa kurulmadı: ' + a.hatalar);
  if (!a.oda.ayar.atessuOrtak) hata('atessuOrtak ayarı masaya geçmedi');
  b.y({ t: 'katil', kod: a.oda.kod }); await bekle(250);
  if (a.oda.asama !== 'oyun') { a.y({ t: 'baslat' }); await bekle(300); }
  const h = a.oda.oyun?.harita;
  if (!h) hata('oyun başlamadı: asama ' + a.oda.asama + ' ' + a.hatalar);
  a.ws.close(); b.ws.close();
  return h;
}
const sifir = await dene({ atessuOrtak: true });
if (sifir.durak !== 'o1' || sifir.bitti.length) hata('sıfırdan masa ilk durakta değil: ' + sifir.durak);
console.log('✓ yeni arkadaşla sıfırdan: durak', sifir.durak);
const devam = await dene({ atessuOrtak: true, atessuKayit: { surum: 1, ilerleme: { durak: 'o3', bitti: ['o1', 'o2'] }, sonuclar: {} } });
if (devam.durak !== 'o3' || devam.bitti.length !== 2) hata('arkadaş kaydı yüklenmedi: ' + devam.durak + ' ' + devam.bitti);
console.log('✓ arkadaşla kaldığın yerden: durak', devam.durak, 'bitti', devam.bitti.join(','));
process.exit(0);
