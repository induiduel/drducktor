/**
 * Yönetim paneli ek bölümleri: Canlı izleme · Performans · Etkinlik · Kullanıcı ayrıntısı · Mesaj denetimi · Site ayarları.
 * Sunucu: sunucu/izleme.ts, sunucu/yonetim.ts.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Bell, Cpu, Pencil, Radio, Search, Trash2 } from 'lucide-react';
import { yonetim, yonetimEk, type Ayar, type Canli, type Dakika, type Etkinlik, type KullaniciAyrinti, type Olay, type Performans, type Sistem, type YMesaj } from '../services/ebeveyn';
import { zamanYaz } from '../hesap/UstCubuk';
import { Hata, sayi, useVeri } from './YonetimSayfa';

const MB = (n: number) => `${(n / 1048576).toLocaleString('tr-TR', { maximumFractionDigits: 0 })} MB`;
const ms = (n: number) => `${sayi(Math.round(n))} ms`;
const sure = (s: number) => { const g = Math.floor(s / 86400), sa = Math.floor((s % 86400) / 3600), d = Math.floor((s % 3600) / 60); return g ? `${g} g ${sa} sa` : sa ? `${sa} sa ${d} dk` : `${d} dk`; };
const saat = (z: number) => new Date(z).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const TUR_AD: Record<string, string> = { giris: 'Siteye girdi', sayfa: 'Sayfa', islem: 'İşlem', js_hata: 'Tarayıcı hatası' };
/** Eşik rengi: iyi / orta / kötü */
const durum = (n: number, iyi: number, kotu: number) => (n <= iyi ? 'is-iyi' : n <= kotu ? 'is-orta' : 'is-kotu');

/** Küçük sütun grafiği (kütüphanesiz) */
function Cubuklar({ veri, deger, etiket, renk, yukseklik = 90 }: { veri: unknown[]; deger: (i: number) => number; etiket: (i: number) => string; renk?: (i: number) => string; yukseklik?: number }) {
  const n = veri.length, enCok = Math.max(1, ...veri.map((_, i) => deger(i)));
  return (
    <div className="yn-cubuklar" style={{ height: yukseklik }} role="img" aria-label="Grafik">
      {veri.map((_, i) => <span key={i} title={etiket(i)} style={{ height: `${Math.max(2, (deger(i) / enCok) * 100)}%`, width: `${100 / n}%`, background: renk?.(i) }} />)}
    </div>
  );
}

function SistemKart({ s }: { s: Sistem }) {
  const bellekYuzde = Math.round(((s.bellek.sistemTop - s.bellek.sistemBos) / s.bellek.sistemTop) * 100);
  const ogeler: [string, string, string][] = [
    ['İşlemci (süreç)', `%${s.cpu}`, durum(s.cpu, 50, 85)],
    ['Sistem yükü', s.yuk.join(' · '), durum(s.yuk[0] / s.cekirdek, 0.7, 1.2)],
    ['Bellek (süreç)', MB(s.bellek.rss), durum(s.bellek.rss / 1048576, 400, 800)],
    ['Sunucu belleği', `%${bellekYuzde}`, durum(bellekYuzde, 75, 90)],
    ['Olay döngüsü p99', ms(s.dongu.p99), durum(s.dongu.p99, 50, 200)],
    ['WebSocket', `${sayi(s.ws)} bağlantı · ${sayi(s.oda)} oda`, ''],
    ['Veritabanı', MB(s.vt), ''],
    ['Atılan işaretçi', sayi(s.atilan), s.atilan ? 'is-orta' : ''],
    ['Çalışma süresi', `${sure(s.calisma)} · ${s.node}`, ''],
  ];
  return (
    <section className="a-kart">
      <h2 className="yn-baslik"><Cpu size={18} aria-hidden="true" /> Sunucu sağlığı</h2>
      <div className="yn-olcum">{ogeler.map(([ad, d, c]) => <div key={ad} className={c}><small>{ad}</small><b>{d}</b></div>)}</div>
    </section>
  );
}

/* ================================ CANLI ================================ */
export function CanliB({ sec }: { sec: (k: string) => void }) {
  const [v, setV] = useState<Canli | null>(null);
  const [akis, setAkis] = useState<Olay[]>([]);
  const [hata, setHata] = useState('');
  const [durdu, setDurdu] = useState(false);
  const son = useRef(0);
  const yukle = useCallback(async () => {
    const r = await yonetimEk.canli(son.current);
    if (!r.ok || !r.data) { setHata(r.error || 'Canlı veri alınamadı (izleme yalnız kendi sunucumuzda çalışır).'); return; }
    setHata(''); setV(r.data);
    if (r.data.olaylar.length) { son.current = r.data.olaylar[r.data.olaylar.length - 1].id; setAkis((a) => [...r.data!.olaylar.slice().reverse(), ...a].slice(0, 200)); }
  }, []);
  useEffect(() => { if (durdu) return; void yukle(); const t = setInterval(() => void yukle(), 3000); return () => clearInterval(t); }, [yukle, durdu]);
  if (!v) return hata ? <Hata m={hata} /> : <p className="yn-not">Bağlanıyor…</p>;
  const sonDk = v.dakika[v.dakika.length - 1];
  return (
    <>
      <div className="yn-canli-ust">
        <span className={`yn-nabiz${durdu ? ' is-durdu' : ''}`} aria-hidden="true" /><b>{durdu ? 'Duraklatıldı' : 'Canlı · 3 sn'}</b>
        <button type="button" className="a-dugme yn-kucuk" onClick={() => setDurdu((d) => !d)}>{durdu ? 'Sürdür' : 'Duraklat'}</button>
      </div>
      <Hata m={hata} />
      <div className="yn-kpi">
        {([['Şu an sitede', v.aktifSay], ['Üye', v.uyeSay], ['Misafir', v.aktifSay - v.uyeSay], ['İstek / dk', sonDk?.n ?? 0], ['Sayfa / dk', sonDk?.sayfa ?? 0]] as const).map(([ad, n]) => <div key={ad} className="a-kart"><small>{ad}</small><b>{sayi(n)}</b></div>)}
      </div>
      <div className="yn-iki">
        <section className="a-kart yn-tablo-kart">
          <h2 className="yn-baslik"><Radio size={18} aria-hidden="true" /> Şu an kim nerede</h2>
          {!v.aktif.length ? <p className="yn-not">Son 2 dakikada kimse yok.</p> : (
            <ul className="yn-liste yn-sik">
              {v.aktif.map((a) => (
                <li key={a.oturum}>
                  {a.kimlik ? <button type="button" className="yn-ad yn-bagla" onClick={() => sec(a.kimlik)}><b>{a.ad}</b><small>{a.cihaz} · {sayi(a.sayfa)} sayfa · {sure(Math.round(a.sure / 1000))}</small></button>
                    : <span className="yn-ad"><b>Misafir <code>{a.oturum}</code></b><small>{a.cihaz} · {sayi(a.sayfa)} sayfa · {sure(Math.round(a.sure / 1000))}</small></span>}
                  <code className="yn-yol">{a.yol}</code>
                </li>
              ))}
            </ul>
          )}
          {!!v.sayfalar.length && <><h3 className="yn-alt">En kalabalık sayfalar</h3><ul className="yn-cetvel">{v.sayfalar.map((p) => <li key={p.yol}><code>{p.yol}</code><span style={{ width: `${(p.n / v.sayfalar[0].n) * 100}%` }} /><b>{p.n}</b></li>)}</ul></>}
        </section>
        <section className="a-kart yn-tablo-kart">
          <h2 className="yn-baslik"><span className="yn-nokta" aria-hidden="true" /> Olay akışı</h2>
          {!akis.length ? <p className="yn-not">Henüz olay yok; yeni olaylar burada belirir.</p> : (
            <ul className="yn-akis">
              {akis.map((o) => (
                <li key={o.id} className={`is-${o.tur}`}>
                  <time>{saat(o.zaman)}</time>
                  <span><b>{o.ad || 'Misafir'}</b> {TUR_AD[o.tur] || o.tur} <code>{o.yol}</code>{o.ayrinti && <small> · {o.ayrinti}</small>}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <SistemKart s={v.sistem} />
    </>
  );
}

/* ================================ PERFORMANS ================================ */
export function PerformansB() {
  const { v, hata, yukle } = useVeri<Performans>(yonetimEk.performans, 10_000);
  if (!v) return hata ? <Hata m={hata} /> : <p className="yn-not">Yükleniyor…</p>;
  const d = v.dakika, top = d.reduce((t, x) => t + x.n, 0), hataTop = d.reduce((t, x) => t + x.hata, 0);
  const agirlik = d.reduce((t, x) => t + x.ort * x.n, 0) / Math.max(1, top);
  const etiket = (x: Dakika) => new Date(x.dk).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  return (
    <>
      <div className="yn-canli-ust"><b>Son 60 dakika · 10 sn'de bir yenilenir</b><button type="button" className="a-dugme yn-kucuk" onClick={() => void yukle()}>Yenile</button></div>
      <div className="yn-kpi">
        {([['İstek (60 dk)', sayi(top), ''], ['Ort. yanıt', ms(agirlik), durum(agirlik, 100, 400)], ['Sunucu hatası', sayi(hataTop), hataTop ? 'is-kotu' : 'is-iyi'],
          ['LCP (p75)', v.web.ornek ? ms(v.web.lcp) : '—', v.web.ornek ? durum(v.web.lcp, 2500, 4000) : ''], ['CLS (p75)', v.web.ornek ? String(v.web.cls) : '—', v.web.ornek ? durum(v.web.cls, 0.1, 0.25) : '']] as const)
          .map(([ad, n, c]) => <div key={ad} className={`a-kart ${c}`}><small>{ad}</small><b>{n}</b></div>)}
      </div>
      <div className="yn-iki">
        <section className="a-kart">
          <h2 className="yn-baslik">Dakikalık istek</h2>
          <Cubuklar veri={d} deger={(i) => d[i].n} etiket={(i) => `${etiket(d[i])}: ${d[i].n} istek, ${d[i].hata} hata`} renk={(i) => (d[i].hata ? 'var(--a-hata)' : undefined)} />
        </section>
        <section className="a-kart">
          <h2 className="yn-baslik">Yanıt süresi p95</h2>
          <Cubuklar veri={d} deger={(i) => d[i].p95} etiket={(i) => `${etiket(d[i])}: p95 ${d[i].p95} ms, ort ${d[i].ort} ms`} renk={(i) => (d[i].p95 > 400 ? 'var(--a-hata)' : undefined)} />
        </section>
      </div>
      <SistemKart s={v.sistem} />
      <section className="a-kart yn-tablo-kart">
        <h2 className="yn-baslik">En yavaş uçlar</h2>
        {!v.yollar.length ? <p className="yn-not">Henüz istek yok.</p> : (
          <div className="yn-tablo-kap"><table className="yn-tablo">
            <thead><tr><th>Uç</th><th>İstek</th><th>Ort.</th><th>p95</th><th>En çok</th><th>Hata</th></tr></thead>
            <tbody>{v.yollar.map((y) => <tr key={y.ad}><td><code>{y.ad}</code></td><td>{sayi(y.n)}</td><td>{ms(y.ort)}</td><td className={durum(y.p95, 150, 500)}>{ms(y.p95)}</td><td>{ms(y.max)}</td><td className={y.hata ? 'is-kotu' : ''}>{y.hata}</td></tr>)}</tbody>
          </table></div>
        )}
      </section>
      <section className="a-kart yn-tablo-kart">
        <h2 className="yn-baslik">Tarayıcı ölçümleri ({sayi(v.web.ornek)} ziyaret)</h2>
        <p className="yn-not-kucuk">FCP {ms(v.web.fcp)} · TTFB {ms(v.web.ttfb)} · Tam yükleme {ms(v.web.yukleme)} (hepsi p75). İyi: LCP &lt; 2,5 sn, CLS &lt; 0,1.</p>
        {!!v.web.sayfalar.length && (
          <div className="yn-tablo-kap"><table className="yn-tablo">
            <thead><tr><th>Sayfa</th><th>Ölçüm</th><th>LCP p75</th><th>TTFB p75</th></tr></thead>
            <tbody>{v.web.sayfalar.map((p) => <tr key={p.yol}><td><code>{p.yol}</code></td><td>{p.n}</td><td className={durum(p.lcp, 2500, 4000)}>{ms(p.lcp)}</td><td className={durum(p.ttfb, 800, 1800)}>{ms(p.ttfb)}</td></tr>)}</tbody>
          </table></div>
        )}
      </section>
      {!!v.hatalar.length && (
        <section className="a-kart yn-tablo-kart">
          <h2 className="yn-baslik">Son sunucu hataları</h2>
          <ul className="yn-liste yn-sik">{v.hatalar.map((h, i) => <li key={i}><span className="yn-ad"><b><code>{h.yol}</code></b><small>{h.durum} · {ms(h.ms)}</small></span><time>{zamanYaz(h.zaman)}</time></li>)}</ul>
        </section>
      )}
    </>
  );
}

/* ================================ ETKİNLİK ================================ */
export function EtkinlikB({ sec }: { sec: (k: string) => void }) {
  const [tur, setTur] = useState('');
  const al = useCallback(() => yonetimEk.etkinlik({ tur }), [tur]);
  const { v, hata, setV } = useVeri<Etkinlik>(al, 30_000);
  const dahaFazla = async () => {
    if (!v?.ogeler.length) return;
    const r = await yonetimEk.etkinlik({ tur, once: v.ogeler[v.ogeler.length - 1].id });
    if (r.ok && r.data) setV({ ...v, ogeler: [...v.ogeler, ...r.data.ogeler] });
  };
  if (!v) return hata ? <Hata m={hata} /> : <p className="yn-not">Yükleniyor…</p>;
  const s = v.seri;
  return (
    <>
      <div className="yn-kpi">
        {([['Tekil ziyaretçi (24 sa)', v.tekil.gun], ['Tekil ziyaretçi (7 gün)', v.tekil.hafta], ['Sayfa (24 sa)', s.reduce((t, x) => t + x.sayfa, 0)], ...v.turler.slice(0, 2).map((t) => [`${TUR_AD[t.tur] || t.tur} (24 sa)`, t.n])] as [string, number][])
          .map(([ad, n]) => <div key={ad} className="a-kart"><small>{ad}</small><b>{sayi(n)}</b></div>)}
      </div>
      <div className="yn-iki">
        <section className="a-kart">
          <h2 className="yn-baslik">Saatlik ziyaret (24 sa)</h2>
          <Cubuklar veri={s} deger={(i) => s[i].kisi} etiket={(i) => `${new Date(s[i].saat).getHours()}:00 — ${s[i].kisi} kişi, ${s[i].sayfa} sayfa`} yukseklik={110} />
        </section>
        <section className="a-kart">
          <h2 className="yn-baslik">En çok ziyaret edilen (24 sa)</h2>
          {!v.encok.length ? <p className="yn-not">Veri yok.</p> : <ul className="yn-cetvel">{v.encok.map((p) => <li key={p.yol}><code>{p.yol}</code><span style={{ width: `${(p.n / v.encok[0].n) * 100}%` }} /><b>{sayi(p.n)}</b></li>)}</ul>}
        </section>
      </div>
      <section className="a-kart yn-tablo-kart">
        <div className="yn-suzgec" role="group" aria-label="Olay türü">
          {[['', 'Hepsi'], ['giris', 'Girişler'], ['sayfa', 'Sayfalar'], ['islem', 'İşlemler'], ['js_hata', 'Hatalar']].map(([k, ad]) => <button key={k} type="button" aria-pressed={tur === k} onClick={() => setTur(k)}>{ad}</button>)}
        </div>
        <Hata m={hata} />
        {!v.ogeler.length ? <p className="yn-not">Kayıt yok.</p> : (
          <ul className="yn-liste yn-sik">
            {v.ogeler.map((o) => (
              <li key={o.id}>
                {o.kimlik ? <button type="button" className="yn-ad yn-bagla" onClick={() => sec(o.kimlik!)}><b>{o.ad}</b><small>{TUR_AD[o.tur] || o.tur} · <code>{o.yol}</code>{o.ayrinti && ` · ${o.ayrinti}`}</small></button>
                  : <span className="yn-ad"><b>Misafir</b><small>{TUR_AD[o.tur] || o.tur} · <code>{o.yol}</code>{o.ayrinti && ` · ${o.ayrinti}`}</small></span>}
                <time>{zamanYaz(o.zaman)}</time>
              </li>
            ))}
          </ul>
        )}
        {v.ogeler.length >= 100 && <button type="button" className="a-dugme yn-kucuk" onClick={() => void dahaFazla()}>Daha eski</button>}
      </section>
    </>
  );
}

/* ================================ KULLANICI AYRINTISI ================================ */
export function KullaniciAyrintiB({ kimlik, kapat }: { kimlik: string; kapat: () => void }) {
  const al = useCallback(() => yonetimEk.kullanici(kimlik), [kimlik]);
  const { v, hata, setV, yukle } = useVeri<KullaniciAyrinti>(al);
  const [ad, setAd] = useState('');
  const [bb, setBb] = useState(''); const [bm, setBm] = useState('');
  const [onay, setOnay] = useState(false);
  const [m, setM] = useState<{ m: string; hata?: boolean } | null>(null);
  useEffect(() => { if (v) setAd(v.ad); }, [v]);
  const sonuc = (r: { ok: boolean; error?: string }, iyi: string) => setM(r.ok ? { m: iyi } : { m: r.error || 'İşlem yapılamadı.', hata: true });
  if (!v) return <>{hata ? <Hata m={hata} /> : <p className="yn-not">Yükleniyor…</p>}<button type="button" className="a-dugme yn-kucuk" onClick={kapat}><ArrowLeft size={16} /> Geri</button></>;
  return (
    <>
      <div className="yn-canli-ust"><button type="button" className="a-dugme yn-kucuk" onClick={kapat}><ArrowLeft size={16} aria-hidden="true" /> Geri</button></div>
      <section className="a-kart yn-profil">
        <span className="a-avatar" style={{ background: v.renk, color: '#fff' }}>{v.ad.slice(0, 1).toLocaleUpperCase('tr-TR')}</span>
        <div className="yn-ad">
          <b>{v.ad} {v.yonetici && <span className="a-rozet">Yönetici</span>} {v.engelli && <span className="a-rozet yn-kirmizi">Kısıtlı</span>}</b>
          <small><code>{v.kimlik}</code> · kod <code>{v.arkadasKodu}</code>{v.eposta && <> · {v.eposta}</>}</small>
          <small>Katıldı {new Date(v.olusturma).toLocaleDateString('tr-TR')} · son görülme {zamanYaz(v.sonGorulme)}</small>
        </div>
      </section>
      <div className="yn-kpi">{([['Arkadaş', v.arkadas], ['Mesaj', v.mesaj], ['Okunmamış bildirim', v.bildirim]] as const).map(([a, n]) => <div key={a} className="a-kart"><small>{a}</small><b>{sayi(n)}</b></div>)}</div>
      {m && <p className={m.hata ? 'yn-hata' : 'yn-tamam'} role="status">{m.m}</p>}
      <div className="yn-iki">
        <section className="a-kart yn-duyuru">
          <h2 className="yn-baslik"><Pencil size={18} aria-hidden="true" /> Adı düzenle</h2>
          <input aria-label="Ad" maxLength={20} value={ad} onChange={(e) => setAd(e.target.value)} />
          <button type="button" className="a-dugme is-ana" disabled={ad.trim() === v.ad || ad.trim().length < 2} onClick={async () => { const r = await yonetimEk.adDegistir(v.kimlik, ad); sonuc(r, 'Ad değiştirildi.'); if (r.ok && r.data) setV({ ...v, ad: r.data.ad }); }}>Kaydet</button>
          <h2 className="yn-baslik"><Bell size={18} aria-hidden="true" /> Kişisel bildirim</h2>
          <input aria-label="Bildirim başlığı" placeholder="Başlık" maxLength={60} value={bb} onChange={(e) => setBb(e.target.value)} />
          <textarea aria-label="Bildirim mesajı" placeholder="Mesaj" rows={3} maxLength={300} value={bm} onChange={(e) => setBm(e.target.value)} />
          <button type="button" className="a-dugme is-ana" disabled={!bb.trim() || !bm.trim()} onClick={async () => { const r = await yonetimEk.kisiBildirim(v.kimlik, bb, bm); sonuc(r, 'Bildirim gönderildi.'); if (r.ok) { setBb(''); setBm(''); } }}>Gönder</button>
          <h2 className="yn-baslik"><Trash2 size={18} aria-hidden="true" /> Tehlikeli</h2>
          <div className="yn-onay">
            <button type="button" className="a-dugme yn-kucuk" onClick={async () => { const r = await yonetim.engelle(v.kimlik, !v.engelli); sonuc(r, v.engelli ? 'Kısıt kaldırıldı.' : 'Hesap kısıtlandı.'); if (r.ok) setV({ ...v, engelli: !v.engelli }); }}>{v.engelli ? 'Kısıtı kaldır' : 'Kısıtla'}</button>
            {onay ? <><span>{sayi(v.mesaj)} mesaj silinsin mi?</span><button type="button" className="a-dugme yn-kucuk" onClick={() => setOnay(false)}>Vazgeç</button>
              <button type="button" className="a-dugme yn-kucuk yn-tehlike" onClick={async () => { setOnay(false); const r = await yonetimEk.mesajlariSil(v.kimlik); sonuc(r, `${r.data?.silinen ?? 0} mesaj silindi.`); void yukle(); }}>Sil</button></>
              : <button type="button" className="a-dugme yn-kucuk yn-tehlike" disabled={!v.mesaj} onClick={() => setOnay(true)}>Tüm mesajlarını sil</button>}
          </div>
        </section>
        <section className="a-kart yn-tablo-kart">
          <h2 className="yn-baslik">Son etkinlik</h2>
          {!v.etkinlik.length ? <p className="yn-not">Kayıt yok.</p> : <ul className="yn-liste yn-sik">{v.etkinlik.map((e, i) => <li key={i}><span className="yn-ad"><b>{TUR_AD[e.tur] || e.tur}</b><small><code>{e.yol}</code>{e.ayrinti && ` · ${e.ayrinti}`}</small></span><time>{zamanYaz(e.zaman)}</time></li>)}</ul>}
          <h2 className="yn-baslik">Son mesajlar</h2>
          {!v.mesajlar.length ? <p className="yn-not">Mesaj yok.</p> : <ul className="yn-liste yn-sik">{v.mesajlar.map((x) => <li key={x.id}><span className="yn-ad"><span>{x.metin}</span></span><time>{zamanYaz(x.zaman)}</time></li>)}</ul>}
        </section>
      </div>
    </>
  );
}

/* ================================ MESAJ DENETİMİ ================================ */
export function MesajB({ sec }: { sec: (k: string) => void }) {
  const [ara, setAra] = useState('');
  const al = useCallback(() => yonetimEk.mesajlar(ara.trim()), [ara]);
  const { v, hata, setV } = useVeri<{ ogeler: YMesaj[] }>(al, 20_000);
  const [onay, setOnay] = useState(0);
  const [islemHata, setIslemHata] = useState('');
  const sil = async (id: number) => {
    setOnay(0);
    const r = await yonetimEk.mesajSil(id);
    if (r.ok) setV((x) => x && { ogeler: x.ogeler.filter((m) => m.id !== id) }); else setIslemHata(r.error || 'Silinemedi.');
  };
  return (
    <section className="a-kart yn-tablo-kart">
      <label className="yn-ara"><Search size={18} aria-hidden="true" /><input type="search" placeholder="Mesajlarda ara" aria-label="Mesajlarda ara" value={ara} onChange={(e) => setAra(e.target.value)} /></label>
      <Hata m={hata || islemHata} />
      {!v ? <p className="yn-not">Yükleniyor…</p> : !v.ogeler.length ? <p className="yn-not">Mesaj yok.</p> : (
        <ul className="yn-liste">
          {v.ogeler.map((m) => (
            <li key={m.id}>
              <button type="button" className="yn-ad yn-bagla" onClick={() => sec(m.kimlik)}><b>{m.ad} <small>{m.tur === 'grup' ? `· ${m.grup || 'grup'}` : '· özel'}</small></b><span className="yn-metin">{m.metin}</span></button>
              <time>{zamanYaz(m.zaman)}</time>
              {onay === m.id ? <span className="yn-onay"><button type="button" className="a-dugme yn-kucuk" onClick={() => setOnay(0)}>Vazgeç</button><button type="button" className="a-dugme yn-kucuk yn-tehlike" onClick={() => void sil(m.id)}>Sil</button></span>
                : <button type="button" className="a-dugme yn-kucuk" aria-label="Mesajı sil" onClick={() => setOnay(m.id)}><Trash2 size={16} aria-hidden="true" /></button>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ================================ SİTE AYARLARI ================================ */
export function AyarB() {
  const { v, hata, setV } = useVeri<{ ayarlar: Ayar[] }>(yonetimEk.ayarlar);
  const [taslak, setTaslak] = useState<Record<string, string>>({});
  const [m, setM] = useState<{ m: string; hata?: boolean } | null>(null);
  const kaydet = async (a: Ayar, deger: string) => {
    const r = await yonetimEk.ayar(a.ad, deger);
    if (r.ok && r.data) { setV((x) => x && { ayarlar: x.ayarlar.map((y) => (y.ad === a.ad ? { ...y, deger: r.data!.deger } : y)) }); setTaslak((t) => { const n = { ...t }; delete n[a.ad]; return n; }); setM({ m: `${a.ad} kaydedildi.` }); }
    else setM({ m: r.error || 'Kaydedilemedi.', hata: true });
  };
  return (
    <section className="a-kart yn-tablo-kart">
      <p className="yn-not-kucuk">Değişiklikler anında herkese yansır (sayfayı yeniden açanlara). Her değişiklik işlem kaydına yazılır.</p>
      <Hata m={hata} />
      {m && <p className={m.hata ? 'yn-hata' : 'yn-tamam'} role="status">{m.m}</p>}
      {!v ? <p className="yn-not">Yükleniyor…</p> : v.ayarlar.map((a) => {
        const d = taslak[a.ad] ?? a.deger;
        return (
          <div key={a.ad} className="yn-ayar">
            <span><b><code>{a.ad}</code></b><small>{a.aciklama}</small></span>
            {a.secenek
              ? <select aria-label={a.ad} value={d} onChange={(e) => void kaydet(a, e.target.value)}>{a.secenek.map((s) => <option key={s} value={s}>{s}</option>)}</select>
              : <><input aria-label={a.ad} maxLength={a.uzun} value={d} onChange={(e) => setTaslak((t) => ({ ...t, [a.ad]: e.target.value }))} />
                <button type="button" className="a-dugme yn-kucuk is-ana" disabled={d === a.deger} onClick={() => void kaydet(a, d)}>Kaydet</button>
                {a.deger !== '' && <button type="button" className="a-dugme yn-kucuk yn-tehlike" onClick={() => void kaydet(a, '')}>Kaldır</button>}</>}
          </div>
        );
      })}
    </section>
  );
}
