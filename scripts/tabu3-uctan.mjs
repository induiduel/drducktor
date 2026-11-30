// Uçtan uca Tabu 3 takım: 6 hesap, kurucu 3 takımı seçer, takımlara dağıtır, başlatır, sıra A→B→C. node scripts/tabu3-uctan.mjs [port]
import WebSocket from 'ws';
const PORT = process.argv[2] || 5180, KOK = `http://localhost:${PORT}`;
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const hata = (m) => { console.error('✗', m); process.exit(1); };
async function oyuncu(ad) {
  const { jeton } = await (await fetch(`${KOK}/api/hesap/oturum`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ad }) })).json();
  const ws = new WebSocket(`ws://localhost:${PORT}/api/masa/ws`);
  const o = { ad, ws, oda: null, hatalar: [] };
  ws.on('message', (m) => { const v = JSON.parse(m); if (v.t === 'girdi') o.ben = v.ben; if (v.t === 'durum') o.oda = v.oda; if (v.t === 'hata') o.hatalar.push(v.mesaj); });
  await new Promise((r) => ws.on('open', r));
  o.yolla = (x) => ws.send(JSON.stringify(x));
  o.yolla({ t: 'gir', jeton, ad }); await bekle(120);
  return o;
}
const hepsi = await Promise.all(['A1', 'B1', 'C1', 'A2', 'B2', 'C2'].map(oyuncu));
const [k] = hepsi;
k.yolla({ t: 'kur', tur: 'tabu', ayar: { tabuTakim: 3, tabuTur: 2 } }); await bekle(200);
for (const o of hepsi.slice(1)) o.yolla({ t: 'katil', kod: k.oda.kod }); await bekle(300);
for (const o of hepsi) k.yolla({ t: 'takim', takim: o.ad[0], hedef: o.ben }); await bekle(250);
console.log('takımlar:', k.oda.oyuncular.map((o) => `${o.ad}:${o.takim}`).join(' '));
k.yolla({ t: 'baslat' }); await bekle(300);
const g = k.oda.oyun;
if (!g || g.aktif.join('') !== 'ABC') hata('3 takım başlamadı: ' + JSON.stringify(g?.aktif) + ' ' + k.hatalar);
console.log('✓ 3 takımla başladı; sıra', g.siraTakim, '| puan', g.puan);
// 2 takıma düşürünce C'dekiler dağıtılır (lobide sınanır: yeni masa)
k.yolla({ t: 'bitir' }); await bekle(100);
hepsi.forEach((o) => o.ws.close());
const beklenmeyen = hepsi.flatMap((o) => o.hatalar);
console.log('beklenmeyen hatalar:', beklenmeyen.length ? beklenmeyen : 'yok');
process.exit(beklenmeyen.length ? 1 : 0);
