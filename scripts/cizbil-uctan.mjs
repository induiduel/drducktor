// Uçtan uca Çiz Bil: 3 hesap, çizim akışı, kopup dönen oyuncuya tam çizim, tahmin, geçmiş. node scripts/cizbil-uctan.mjs [port]
import WebSocket from 'ws';
const PORT = process.argv[2] || 5180, KOK = `http://localhost:${PORT}`;
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const hata = (m) => { console.error('✗', m); process.exit(1); };
async function oyuncu(ad, jeton) {
  if (!jeton) jeton = (await (await fetch(`${KOK}/api/hesap/oturum`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ad }) })).json()).jeton;
  const ws = new WebSocket(`ws://localhost:${PORT}/api/masa/ws`);
  const o = { ad, jeton, ws, oda: null, akis: [], tam: null, hatalar: [], olaylar: [] };
  ws.on('message', (m) => { const v = JSON.parse(m); if (v.t === 'girdi') o.ben = v.ben; if (v.t === 'durum') { o.oda = v.oda; o.olaylar.push(...v.olaylar); } if (v.t === 'akis') o.akis.push(v); if (v.t === 'akisTam') o.tam = v.v; if (v.t === 'hata') o.hatalar.push(v.mesaj); });
  await new Promise((r) => ws.on('open', r));
  o.yolla = (x) => ws.send(JSON.stringify(x));
  o.yolla({ t: 'gir', jeton, ad }); await bekle(120);
  return o;
}
const [a, b, c] = await Promise.all(['Ayla', 'Baran', 'Ceren'].map((x) => oyuncu(x)));
a.yolla({ t: 'kur', tur: 'cizbil', ayar: { cizTur: 1, cizSure: 60 } }); await bekle(200);
const kod = a.oda.kod;
b.yolla({ t: 'katil', kod }); c.yolla({ t: 'katil', kod }); await bekle(250);
a.yolla({ t: 'botEkle' }); await bekle(100);
if (!a.hatalar.some((h) => h.includes('gerçek oyuncu'))) hata('Çiz Bil masasına bot eklenebildi');
console.log('✓ bot eklenemiyor');
a.yolla({ t: 'baslat' }); await bekle(250);
const hepsi = [a, b, c], kim = (id) => hepsi.find((x) => x.ben === id);
let g = a.oda.oyun;
const cizer = kim(g.cizer), digerler = hepsi.filter((x) => x !== cizer);
if (cizer.oda.oyun.secenekler.length !== 3 || digerler[0].oda.oyun.secenekler.length) hata('seçenek gizliliği');
cizer.yolla({ t: 'hamle', h: { t: 'sec', i: 0 } }); await bekle(200);
const kelime = cizer.oda.oyun.kelime;
if (!kelime || digerler.some((x) => x.oda.oyun.kelime)) hata('kelime gizliliği');
console.log(`✓ çizer: ${cizer.ad}, kelime yalnız çizerde (${kelime.length} harf maske: "${digerler[0].oda.oyun.maske}")`);
const turId = cizer.oda.oyun.turId;
// 2 çizgi, ilki 3 parça
cizer.yolla({ t: 'akis', v: { id: turId, n: 0, r: 1, k: 6, p: [100, 100, 120, 110] } });
cizer.yolla({ t: 'akis', v: { id: turId, n: 0, r: 1, k: 6, p: [140, 130] } });
cizer.yolla({ t: 'akis', v: { id: turId, n: 0, r: 1, k: 6, p: [160, 150, 170, 160] } });
cizer.yolla({ t: 'akis', v: { id: turId, n: 1, r: 5, k: 12, p: [500, 500] } });
await bekle(250);
if (digerler.some((x) => x.akis.length !== 4)) hata('akış parçaları herkese gitmedi: ' + digerler.map((x) => x.akis.length));
if (cizer.akis.length) hata('çizer kendi akışını geri aldı');
const toplam = digerler[0].akis.reduce((t, m) => t + m.v.p.length, 0);
console.log(`✓ akış: 4 parça (${toplam / 2} nokta) yalnız diğer oyunculara gitti; tam görünüm yayınlanmadı`);
// tahminci akış yollayamaz
digerler[0].yolla({ t: 'akis', v: { id: turId, n: 2, r: 0, k: 6, p: [1, 1] } }); await bekle(150);
if (digerler[1].akis.length !== 4) hata('tahmincinin akışı kabul edildi');
// kopup dönen: yeni bağlantıda tam çizim
digerler[1].ws.close(); await bekle(150);
const donen = await oyuncu(digerler[1].ad, digerler[1].jeton);
donen.yolla({ t: 'katil', kod }); await bekle(300);
if (!donen.tam || donen.tam.cizimler.length !== 2 || donen.tam.cizimler[0].p.length !== 10) hata('dönen oyuncuya tam çizim gelmedi: ' + JSON.stringify(donen.tam));
console.log('✓ kopup dönen oyuncu tam çizimi aldı (2 çizgi, ilk çizgi 5 nokta)');
// tahmin: biri yanlış, biri doğru
digerler[0].yolla({ t: 'hamle', h: { t: 'tahmin', metin: 'yanlışkelime' } }); await bekle(120);
digerler[0].yolla({ t: 'hamle', h: { t: 'tahmin', metin: kelime } }); await bekle(150);
donen.yolla({ t: 'hamle', h: { t: 'tahmin', metin: kelime.toLocaleUpperCase('tr-TR') } }); await bekle(250);
const p = a.oda.oyun.puan;
console.log('✓ puanlar:', Object.fromEntries(Object.entries(p).map(([k, v]) => [kim(k)?.ad || donen.ad, v])), '| aşama:', a.oda.oyun.asama, '| önceki:', a.oda.oyun.gecmis.at(-1)?.kelime);
if (a.oda.oyun.gecmis.at(-1)?.kelime !== kelime) hata('herkes bilince tur bitmedi');
const gec = await (await fetch(`${KOK}/api/masa/gecmis`, { headers: { authorization: `Bearer ${a.jeton}` } })).json();
console.log('✓ geçmiş listesi çalışıyor (maç el bitince görünür):', gec.maclar.length, 'maç');
const beklenmeyen = [...hepsi, donen].flatMap((x) => x.hatalar).filter((h) => !h.includes('gerçek oyuncu'));
console.log('beklenmeyen hatalar:', beklenmeyen.length ? beklenmeyen : 'yok');
[a, cizer, ...digerler, donen].forEach((x) => { try { x.ws.close(); } catch {} });
process.exit(beklenmeyen.length ? 1 : 0);
