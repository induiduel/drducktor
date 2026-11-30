// Uçtan uca: bota karşı 2 ellik XOX maçı oynanır; istatistik, geçmiş ve hamle kaydı doğrulanır. node scripts/istatistik-uctan.mjs [port]
import WebSocket from 'ws';
const PORT = process.argv[2] || 5180, KOK = `http://localhost:${PORT}`;
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const hata = (m) => { console.error('✗', m); process.exit(1); };
const r = await fetch(`${KOK}/api/hesap/oturum`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ad: 'Sınayıcı' }) });
const jeton = process.env.JETON || (await r.json()).jeton;
const api = (y) => fetch(`${KOK}${y}`, { headers: { authorization: `Bearer ${jeton}` } }).then((x) => x.json());
const ws = new WebSocket(`ws://localhost:${PORT}/api/masa/ws`);
let oda = null, ben = null, bitti = false;
const yolla = (x) => ws.send(JSON.stringify(x));
ws.on('message', (m) => {
  const v = JSON.parse(m);
  if (v.t === 'girdi') ben = v.ben;
  if (v.t === 'hata') console.log('  sunucu:', v.mesaj);
  if (v.t !== 'durum') return;
  oda = v.oda;
  if (oda.asama === 'bitti') { bitti = true; return; }
  if (oda.asama === 'elSonu') { setTimeout(() => yolla({ t: 'sonrakiEl' }), 100); return; }
  const g = oda.oyun;
  if (oda.asama === 'oyun' && g && !g.bitti && g.sira === ben) {
    const i = g.tahta.findIndex((x) => !x);
    if (i >= 0) setTimeout(() => yolla({ t: 'hamle', h: { t: 'koy', i } }), 30);
  }
});
await new Promise((ok) => ws.on('open', ok));
yolla({ t: 'gir', jeton, ad: 'Sınayıcı' }); await bekle(150);
yolla({ t: 'kur', tur: 'xox', ayar: { elSayisi: 1, xoxBoyut: 3, botZorluk: 'kolay' } }); await bekle(200);
yolla({ t: 'botEkle' }); await bekle(100); yolla({ t: 'baslat' });
for (let i = 0; i < 100 && !bitti; i++) await bekle(100);
if (!bitti) hata('maç bitmedi');
console.log('✓ maç bitti, skor', oda.skor);
const ist = await api('/api/masa/istatistik');
const xox = ist.genel.find((g) => g.tur === 'xox');
if (!xox || xox.el < 1) hata('istatistikte xox yok: ' + JSON.stringify(ist));
console.log('✓ istatistik xox:', xox, '| son el:', ist.son[0]?.tur, ist.son[0]?.kazandi ? 'kazandı' : 'kazanamadı');
const { maclar } = await api('/api/masa/gecmis');
if (!maclar.length) hata('geçmiş boş');
const m = maclar[0]; console.log('✓ geçmiş:', m.tur, m.elSayisi, 'el', m.bitis ? 'bitti' : 'sürüyor');
const d = await api(`/api/masa/gecmis/${m.id}`);
if (!d.eller?.length) hata('maç ayrıntısı boş');
const { adimlar } = await api(`/api/masa/gecmis/${m.id}/el/1`);
if (!adimlar?.length) hata('hamle kaydı boş');
console.log(`✓ el 1: ${adimlar.length} adım →`, adimlar.slice(0, 4).map((a) => `${a.kimlik === d.ben ? 'ben' : 'bot'}:${a.hamle?.t}${a.hamle?.i ?? ''}`).join(' '));
// başka hesap bu maçı göremez
const r2 = await fetch(`${KOK}/api/hesap/oturum`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
const j2 = (await r2.json()).jeton;
const yabanci = await fetch(`${KOK}/api/masa/gecmis/${m.id}`, { headers: { authorization: `Bearer ${j2}` } });
if (yabanci.status !== 404) hata('yabancı maçı gördü');
console.log('✓ başka hesap bu maçın ayrıntısını göremez (404)');
ws.close(); process.exit(0);
