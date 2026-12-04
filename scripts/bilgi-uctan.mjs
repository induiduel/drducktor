// Uçtan uca Bilgi Yarışması: 1 insan + 3 bot, 10 soru; botların düşünme süresi, açılış, istatistik. node scripts/bilgi-uctan.mjs [port]
import WebSocket from 'ws';
const PORT = process.argv[2] || 5180, KOK = `http://localhost:${PORT}`;
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const hata = (m) => { console.error('✗', m); process.exit(1); };
const { jeton } = await (await fetch(`${KOK}/api/hesap/oturum`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"ad":"Sınayıcı"}' })).json();
const ws = new WebSocket(`ws://localhost:${PORT}/api/masa/ws`);
const y = (x) => ws.send(JSON.stringify(x));
let ben = '', oda = null, bitti = false, son = -1, soruBas = 0;
const botZaman = []; const hatalar = [];
ws.on('message', (m) => {
  const v = JSON.parse(m);
  if (v.t === 'girdi') ben = v.ben;
  if (v.t === 'hata') hatalar.push(v.mesaj);
  if (v.t !== 'durum') return;
  oda = v.oda; const g = oda.oyun;
  if (oda.asama === 'bitti' || oda.asama === 'elSonu') { bitti = true; return; }
  for (const o of v.olaylar) if (o.t === 'cevapladi' && o.o !== ben && soruBas) botZaman.push(Date.now() - soruBas);
  if (g?.asama === 'soru' && g.no !== son) { son = g.no; soruBas = Date.now(); setTimeout(() => y({ t: 'hamle', h: g.tip === 'c' ? { t: 'cevap', i: 0 } : { t: 'cevap', n: 100 } }), 300); }
});
await new Promise((r) => ws.on('open', r));
y({ t: 'gir', jeton, ad: 'Sınayıcı' }); await bekle(150);
y({ t: 'kur', tur: 'bilgi', ayar: { elSayisi: 1, bilgiSoru: 10, bilgiSure: 10 } }); await bekle(200);
for (let i = 0; i < 3; i++) y({ t: 'botEkle' }); await bekle(150); y({ t: 'baslat' });
const t0 = Date.now();
for (let i = 0; i < 1600 && !bitti; i++) await bekle(100);
if (!bitti) hata('maç bitmedi');
console.log(`✓ 10 soru bitti (${Math.round((Date.now() - t0) / 1000)} sn)`);
const ort = botZaman.reduce((a, b) => a + b, 0) / botZaman.length;
console.log(`✓ bot cevap sayısı ${botZaman.length}, ortalama düşünme ${Math.round(ort)} ms (en az ${Math.min(...botZaman)} ms)`);
if (Math.min(...botZaman) < 1200) hata('bot çok hızlı cevapladı');
const ist = await (await fetch(`${KOK}/api/masa/istatistik`, { headers: { authorization: `Bearer ${jeton}` } })).json();
const b = ist.genel.find((g) => g.tur === 'bilgi');
if (!b) hata('istatistikte bilgi yok');
console.log('✓ istatistik:', b, '| son el açıklaması geçmişte:', ist.son[0]?.tur);
console.log('beklenmeyen hatalar:', hatalar.length ? hatalar : 'yok');
ws.close(); process.exit(hatalar.length ? 1 : 0);
