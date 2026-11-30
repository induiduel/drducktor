// Uçtan uca: Aramızdaki Yabancı, İsim Şehir, Çiz Zinciri — 4 gerçek hesapla tam maç. node scripts/parti-uctan.mjs [port]
import WebSocket from 'ws';
const PORT = process.argv[2] || 5180, KOK = `http://localhost:${PORT}`;
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const hata = (m) => { console.error('✗', m); process.exit(1); };
const jetonlar = {};
async function oyuncu(ad, davranis) {
  if (!jetonlar[ad]) {
    const r = await fetch(`${KOK}/api/hesap/oturum`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ad }) });
    const d = await r.json();
    if (!d.jeton) hata(`hesap açılamadı (${r.status}): ${d.error || ''}`);
    jetonlar[ad] = d.jeton;
  }
  const jeton = jetonlar[ad];
  const ws = new WebSocket(`ws://localhost:${PORT}/api/masa/ws`);
  const o = { ad, jeton, ws, oda: null, hatalar: [], son: '' };
  o.yolla = (x) => ws.send(JSON.stringify(x));
  ws.on('message', (m) => { const v = JSON.parse(m); if (v.t === 'girdi') o.ben = v.ben; if (v.t === 'hata') o.hatalar.push(v.mesaj); if (v.t === 'durum') { o.oda = v.oda; if (v.oda.oyun && v.oda.asama === 'oyun') davranis(o, v.oda.oyun); } });
  await new Promise((r) => ws.on('open', r));
  o.yolla({ t: 'gir', jeton, ad }); await bekle(120);
  return o;
}
const hamle = (o, h, gecikme = 80) => setTimeout(() => o.yolla({ t: 'hamle', h }), gecikme);
const bir = (o, anahtar, f) => { if (o.son === anahtar) return; o.son = anahtar; f(); };

const DAVRANIS = {
  yabanci: (o, g) => {
    if (g.asama === 'ipucu' && g.sira === o.ben) bir(o, `i${g.ipuclari.length}`, () => hamle(o, { t: 'ipucu', metin: g.rol === 'yabanci' ? 'herkesin bildiği bir yer' : 'sık gidilir' }));
    if (g.asama === 'oy' && !g.benimOyum) bir(o, 'oy', () => hamle(o, { t: 'oy', hedef: g.oyuncular.find((x) => x !== o.ben) }));
    if (g.asama === 'tahmin' && g.rol === 'yabanci') bir(o, 'th', () => hamle(o, { t: 'tahmin', kelime: g.adaylar[0] }));
  },
  isimsehir: (o, g) => {
    const H = g.harf;
    if (g.asama === 'yaz') bir(o, `y${g.no}`, () => { hamle(o, { t: 'yaz', cevaplar: Object.fromEntries(g.kategoriler.map((k) => [k.id, `${H}${o.ad.toLowerCase()}`])) }); hamle(o, { t: 'bitti' }, 300); });
    if (g.asama === 'itiraz' && g.cevaplar) bir(o, `it${g.no}`, () => { const hedef = g.oyuncular.find((x) => x !== o.ben); hamle(o, { t: 'itiraz', hedef, kat: 'isim' }); });
  },
  zincir: (o, g) => {
    if (g.asama === 'adim' && !g.benTamam && g.gorev) bir(o, `a${g.adim}`, () => {
      if (g.gorev.tip === 'ciz') { o.yolla({ t: 'akis', v: { id: g.adim - 1, n: 0, r: 1, k: 6, p: [100, 100, 400, 300] } }); hamle(o, { t: 'tamam' }, 200); }
      else hamle(o, { t: 'yaz', metin: 'bilmiyorum' });
    });
    if (g.asama === 'sergi') bir(o, `s${g.sergiNo}`, () => { if (o.ben === g.oyuncular[0]) hamle(o, { t: 'ileri' }, 150); });
  },
};

for (const tur of (process.argv[3] || 'yabanci,isimsehir,zincir').split(',')) {
  const hepsi = await Promise.all(['Ayla', 'Baran', 'Cem', 'Deniz'].map((ad) => oyuncu(ad, DAVRANIS[tur])));
  const [k] = hepsi;
  k.yolla({ t: 'kur', tur, ayar: { elSayisi: 1, yabanciTur: 1, isimTur: 3 } }); await bekle(200);
  for (const o of hepsi.slice(1)) o.yolla({ t: 'katil', kod: k.oda.kod }); await bekle(300);
  k.yolla({ t: 'baslat' });
  const t0 = Date.now();
  for (let i = 0; i < 3000 && !['elSonu', 'bitti'].includes(k.oda?.asama); i++) await bekle(100);
  if (!['elSonu', 'bitti'].includes(k.oda?.asama)) hata(`${tur} bitmedi (aşama ${k.oda?.oyun?.asama})`);
  const sonuc = k.oda.elSonuc;
  const beklenmeyen = hepsi.flatMap((o) => o.hatalar.map((h) => `${o.ad}: ${h}`)).filter((h) => !/Bu kategori listeyle|zaten “Bitti!”/.test(h));
  console.log(`✓ ${tur}: ${Math.round((Date.now() - t0) / 1000)} sn, kazanan ${sonuc.kazananlar.map((id) => k.oda.oyuncular.find((x) => x.id === id)?.ad).join(', ') || '—'}; puanlar ${sonuc.satirlar.map((s) => s.puan).join('/')}; beklenmeyen hata: ${beklenmeyen.length ? beklenmeyen : 'yok'}`);
  if (beklenmeyen.length) process.exit(1);
  hepsi.forEach((o) => o.ws.close()); await bekle(200);
}
process.exit(0);
