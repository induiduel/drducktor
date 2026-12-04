/**
 * Sohbet: arkadaşlarla birebir ve grup sohbeti (tuval: Sohbet.dc.html, tablet/TSohbet.dc.html).
 * Telefonda liste ↔ konuşma ↔ yeni grup ekranları; tablette liste | konuşma iki bölme.
 * Yol: /sohbet, /sohbet/:id, /sohbet/yeni. Açık konuşma 3 sn, liste 10 sn arayla yenilenir (sekme görünürken).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, MessageCirclePlus, Search, Send, Users, X } from 'lucide-react';
import { safeJsonFetch } from '../services/api';
import { gonder, grupKur, mesajlar as mesajGetir, okundu, sohbetler as sohbetGetir, type Mesaj, type SohbetOzet } from '../services/sohbet';
import { nabizAt, useProfil } from './depo';
import { geri, git, useYol } from '../vitrin/yol';
import '../styles/arayuz/sohbet.css';

interface Kisi { kimlik: string; ad: string; renk: string; cevrimici: boolean }
type Suzgec = 'hepsi' | 'okunmamis' | 'kisi' | 'grup';
const SUZGEC: { id: Suzgec; ad: string }[] = [{ id: 'hepsi', ad: 'Tümü' }, { id: 'okunmamis', ad: 'Okunmamış' }, { id: 'kisi', ad: 'Kişiler' }, { id: 'grup', ad: 'Gruplar' }];

const bas = (ad: string) => ad.split(/\s+/).map((p) => p[0] || '').join('').slice(0, 2).toLocaleUpperCase('tr-TR');
const saat = (z: number) => {
  const d = new Date(z), bugun = new Date();
  return d.toDateString() === bugun.toDateString() ? d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
};
function useGorunurAralik(f: () => void, ms: number, etkin = true) {
  const ref = useRef(f); ref.current = f;
  useEffect(() => {
    if (!etkin) return;
    ref.current();
    const t = setInterval(() => { if (document.visibilityState === 'visible') ref.current(); }, ms);
    return () => clearInterval(t);
  }, [ms, etkin]);
}

export default function Sohbet() {
  const yol = useYol();
  const secili = yol.match(/^\/sohbet\/([^/]+)/)?.[1];
  const yeni = secili === 'yeni';
  const kime = new URLSearchParams(location.search).get('kime');
  const [liste, setListe] = useState<SohbetOzet[] | null>(null);
  const [hata, setHata] = useState(false);

  const yukle = useCallback(async () => {
    const r = await sohbetGetir();
    if (r.ok && r.data) { setListe(r.data.sohbetler); setHata(false); } else { setHata(true); setListe((x) => x ?? []); }
  }, []);
  useGorunurAralik(() => void yukle(), 10_000);

  const acik = !yeni && secili ? liste?.find((s) => s.id === secili) : undefined;
  return (
    <div className={`sh${secili || kime ? ' is-icerde' : ''}`}>
      <Liste liste={liste} hata={hata} secili={secili} />
      <section className="sh-sag" aria-label="Konuşma">
        {yeni ? <YeniGrup kurildi={(id) => { void yukle(); git(`/sohbet/${id}`, true); }} />
          : secili || kime ? <Konusma key={secili || kime!} id={secili} kime={kime} ozet={acik} degisti={() => void yukle()} />
          : <div className="sh-bos-sag"><MessageCirclePlus size={40} aria-hidden="true" /><b>Bir sohbet seç</b><span>Arkadaşlarınla yaz, grup kur, masaya çağır.</span></div>}
      </section>
    </div>
  );
}

function Liste({ liste, hata, secili }: { liste: SohbetOzet[] | null; hata: boolean; secili?: string }) {
  const [s, setS] = useState<Suzgec>('hepsi');
  const [ara, setAra] = useState('');
  const q = ara.trim().toLocaleLowerCase('tr-TR');
  const gor = useMemo(() => (liste || []).filter((x) => (s === 'hepsi' || (s === 'okunmamis' ? x.okunmamis > 0 : x.tur === s)) && (!q || x.ad.toLocaleLowerCase('tr-TR').includes(q))), [liste, s, q]);
  return (
    <section className="sh-sol" aria-label="Sohbetler">
      <header className="sh-bas">
        <h1>Sohbet</h1>
        <button type="button" className="a-ikon" aria-label="Yeni grup" onClick={() => git('/sohbet/yeni')}><Users /></button>
      </header>
      <label className="sh-ara"><Search size={18} aria-hidden="true" /><input type="search" placeholder="Sohbetlerde ara" aria-label="Sohbetlerde ara" value={ara} onChange={(e) => setAra(e.target.value)} /></label>
      <div className="sh-suzgec" role="tablist" aria-label="Süzgeç">
        {SUZGEC.map((x) => <button key={x.id} type="button" role="tab" className="a-cip" aria-selected={s === x.id} onClick={() => setS(x.id)}>{x.ad}</button>)}
      </div>
      {liste === null ? <p className="sh-not">Yükleniyor…</p>
        : hata && !liste.length ? <p className="sh-not">Sohbetler alınamadı. Bağlantını kontrol et.</p>
        : !gor.length ? <div className="sh-not"><p>{liste.length ? 'Bu süzgece uyan sohbet yok.' : 'Henüz sohbetin yok. Bir arkadaşına yaz ya da grup kur.'}</p><Arkadaslar /></div>
        : (
          <ul className="sh-liste">
            {gor.map((x) => (
              <li key={x.id}>
                <a href={`/sohbet/${x.id}`} onClick={(e) => { e.preventDefault(); git(`/sohbet/${x.id}`); }} aria-current={x.id === secili ? 'true' : undefined} className="sh-satir">
                  <span className="a-avatar" style={{ background: x.renk, color: '#fff' }}>{x.tur === 'grup' ? <Users size={20} aria-hidden="true" /> : bas(x.ad)}</span>
                  <span className="sh-satir-orta"><b>{x.ad}</b><small>{x.son ? x.son.metin : x.tur === 'grup' ? `${x.uyeler.length} üye` : 'Yeni sohbet'}</small></span>
                  <span className="sh-satir-sag">{x.son && <time>{saat(x.son.zaman)}</time>}{x.okunmamis > 0 && <i className="sh-rozet" aria-label={`${x.okunmamis} okunmamış`}>{x.okunmamis > 99 ? '99+' : x.okunmamis}</i>}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
    </section>
  );
}

/** Sohbeti olmayan arkadaşlara hızlı başlangıç */
function Arkadaslar() {
  const [l, setL] = useState<Kisi[]>([]);
  useEffect(() => { void safeJsonFetch<{ arkadaslar: Kisi[] }>('/api/arkadas').then((r) => r.ok && r.data && setL(r.data.arkadaslar)); }, []);
  if (!l.length) return <button type="button" className="a-dugme" onClick={() => git('/arkadaslar')}>Arkadaş ekle</button>;
  return (
    <div className="sh-hizli">
      {l.map((k) => (
        <button key={k.kimlik} type="button" className="sh-hizli-kisi" onClick={() => git(`/sohbet?kime=${encodeURIComponent(k.kimlik)}`)}>
          <span className="a-avatar" style={{ background: k.renk, color: '#fff' }}>{bas(k.ad)}{k.cevrimici && <i className="sh-cevrim" aria-label="çevrim içi" />}</span><small>{k.ad}</small>
        </button>
      ))}
    </div>
  );
}

function Konusma({ id, kime, ozet, degisti }: { id?: string; kime: string | null; ozet?: SohbetOzet; degisti: () => void }) {
  const profil = useProfil();
  const [m, setM] = useState<Mesaj[] | null>(id ? null : []);
  const [metin, setMetin] = useState('');
  const [gonderiyor, setGonderiyor] = useState(false);
  const [hata, setHata] = useState('');
  const alt = useRef<HTMLDivElement>(null);
  const sonSayi = useRef(0);

  useGorunurAralik(async () => {
    if (!id) return;
    const r = await mesajGetir(id);
    if (r.ok && r.data) { setM(r.data.mesajlar); if (ozet?.okunmamis) { void okundu(id).then(() => { degisti(); void nabizAt(); }); } }
    else if (r.status === 403 || r.status === 404) { setHata('Bu sohbete erişimin yok.'); setM([]); }
  }, 3000, !!id);

  useEffect(() => {
    if (m && m.length !== sonSayi.current) { sonSayi.current = m.length; alt.current?.scrollIntoView({ block: 'end' }); }
  }, [m]);

  const yolla = async (e: React.FormEvent) => {
    e.preventDefault();
    const t = metin.trim();
    if (!t || gonderiyor) return;
    setGonderiyor(true); setHata('');
    const r = await gonder(id ? { id, metin: t } : { kime: kime!, metin: t });
    setGonderiyor(false);
    if (!r.ok || !r.data) { setHata(r.error || 'Mesaj gönderilemedi.'); return; }
    setMetin('');
    if (!id) { git(`/sohbet/${r.data.sohbetId}`, true); degisti(); return; }
    setM((x) => [...(x || []), r.data!.mesaj]);
    degisti();
  };

  const baslik = ozet?.ad || 'Yeni sohbet';
  const altYazi = ozet?.tur === 'grup' ? ozet.uyeler.map((u) => u.ad).join(', ') : '';
  return (
    <div className="sh-konusma">
      <header className="sh-konusma-bas">
        <button type="button" className="a-ikon sh-geri" aria-label="Sohbetlere dön" onClick={() => geri('/sohbet')}><ArrowLeft /></button>
        <span className="a-avatar" style={{ background: ozet?.renk || 'var(--a-vurgu)', color: '#fff' }}>{ozet?.tur === 'grup' ? <Users size={20} aria-hidden="true" /> : bas(baslik)}</span>
        <span className="sh-konusma-ad"><b>{baslik}</b>{altYazi && <small>{altYazi}</small>}</span>
      </header>
      <div className="sh-mesajlar" role="log" aria-live="polite" aria-label="Mesajlar">
        {m === null ? <p className="sh-not">Yükleniyor…</p> : !m.length && !hata ? <p className="sh-not">İlk mesajı sen yaz.</p> : m.map((x, i) => {
          const ben = x.uid === profil?.kimlik;
          const ayniKisi = i > 0 && m[i - 1].uid === x.uid;
          return (
            <div key={x.id} className={`sh-balon${ben ? ' is-ben' : ''}${ayniKisi ? ' is-devam' : ''}`}>
              {!ben && ozet?.tur === 'grup' && !ayniKisi && <b style={{ color: x.renk }}>{x.ad}</b>}
              <p>{x.metin}</p><time>{saat(x.zaman)}</time>
            </div>
          );
        })}
        <div ref={alt} />
      </div>
      {hata && <p className="sh-hata" role="alert">{hata}</p>}
      <form className="sh-yaz" onSubmit={yolla}>
        <input value={metin} onChange={(e) => setMetin(e.target.value.slice(0, 1000))} placeholder="Mesaj yaz" aria-label="Mesaj yaz" enterKeyHint="send" autoComplete="off" />
        <button type="submit" className="sh-gonder" aria-label="Gönder" disabled={!metin.trim() || gonderiyor}><Send size={20} aria-hidden="true" /></button>
      </form>
    </div>
  );
}

function YeniGrup({ kurildi }: { kurildi: (id: string) => void }) {
  const [l, setL] = useState<Kisi[] | null>(null);
  const [ad, setAd] = useState('');
  const [sec, setSec] = useState<Set<string>>(new Set());
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  useEffect(() => { void safeJsonFetch<{ arkadaslar: Kisi[] }>('/api/arkadas').then((r) => setL(r.ok && r.data ? r.data.arkadaslar : [])); }, []);
  const degis = (k: string) => setSec((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const kur = async () => {
    setBekle(true); setHata('');
    const r = await grupKur(ad.trim(), [...sec]);
    setBekle(false);
    if (r.ok && r.data) kurildi(r.data.id); else setHata(r.error || 'Grup kurulamadı.');
  };
  return (
    <div className="sh-konusma">
      <header className="sh-konusma-bas">
        <button type="button" className="a-ikon sh-geri" aria-label="Vazgeç" onClick={() => geri('/sohbet')}><X /></button>
        <span className="sh-konusma-ad"><b>Yeni grup</b><small>{sec.size} kişi seçildi</small></span>
      </header>
      <div className="sh-grup">
        <label className="sh-etiket" htmlFor="sh-grup-ad">Grup adı</label>
        <input id="sh-grup-ad" className="sh-girdi" value={ad} maxLength={40} placeholder="Ör. Cuma okeycileri" onChange={(e) => setAd(e.target.value)} />
        <span className="sh-etiket">Arkadaşların</span>
        {l === null ? <p className="sh-not">Yükleniyor…</p> : !l.length ? <p className="sh-not">Grup kurmak için önce arkadaş ekle.</p> : (
          <ul className="sh-liste">
            {l.map((k) => (
              <li key={k.kimlik}>
                <label className="sh-satir">
                  <span className="a-avatar" style={{ background: k.renk, color: '#fff' }}>{bas(k.ad)}</span>
                  <span className="sh-satir-orta"><b>{k.ad}</b><small>{k.cevrimici ? 'çevrim içi' : 'çevrim dışı'}</small></span>
                  <input type="checkbox" className="sh-onay" checked={sec.has(k.kimlik)} onChange={() => degis(k.kimlik)} />
                  <span className="sh-onay-kutu" aria-hidden="true"><Check size={16} /></span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>
      {hata && <p className="sh-hata" role="alert">{hata}</p>}
      <div className="sh-grup-alt"><button type="button" className="a-dugme is-ana" disabled={!ad.trim() || !sec.size || bekle} onClick={() => void kur()}>{bekle ? 'Kuruluyor…' : 'Grubu kur'}</button></div>
    </div>
  );
}
