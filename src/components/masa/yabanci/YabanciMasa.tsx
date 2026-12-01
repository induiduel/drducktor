/**
 * Aramızdaki Yabancı masası: rol kartı (kelime ya da "Sen yabancısın"), 12 aday, ipucu akışı, oylama, yabancının tahmini.
 * "Kelimemi gizle" ayarı: kelime yalnız basılı tutunca görünür (yan yana oynayanlar için).
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Eye, Send, UserSearch, Vote } from 'lucide-react';
import type { OdaGorunum, YabanciGorunum } from '../../../services/masa/tipler';
import { masa } from '../../../services/masa/istemci';
import { sesCal, titret } from '../ortak';
import { Avatar, sadeAd } from '../kabukOrtak';
import { useOyunAyar } from '../../../oyunlar/ayarlar';
import { anlat } from '../../../ses/anlatici';
import '../../../styles/masa/yabanci.css';

export default function YabanciMasa({ oda }: { oda: OdaGorunum }) {
  const g = oda.oyun?.tur === 'yabanci' ? (oda.oyun as YabanciGorunum) : null;
  if (!g) return null;
  return <Masa oda={oda} g={g} />;
}

function useKalan(bitis: number) {
  const [simdi, setSimdi] = useState(() => masa.sunucuSaat());
  useEffect(() => { const t = setInterval(() => setSimdi(masa.sunucuSaat()), 250); return () => clearInterval(t); }, [bitis]);
  return Math.max(0, Math.ceil((bitis - simdi) / 1000));
}

function Masa({ oda, g }: { oda: OdaGorunum; g: YabanciGorunum }) {
  const oy = useMemo(() => Object.fromEntries(oda.oyuncular.map((o) => [o.id, o])), [oda.oyuncular]);
  const ad = (id?: string | null) => (id ? sadeAd(oy[id]?.ad || '?') : '');
  const ayar = useOyunAyar('yabanci');
  const kalan = useKalan(g.bitis);
  const ben = oda.ben;
  const [goster, setGoster] = useState(false);
  const [erkenKip, setErkenKip] = useState(false);
  const erkenOlur = g.rol === 'yabanci' && (g.asama === 'ipucu' || g.asama === 'oy');

  useEffect(() => masa.olayDinle((olaylar) => {
    for (const o of olaylar) {
      if (o.t === 'sira' && o.o === ben) { sesCal('sira'); titret(15); }
      else if (o.t === 'oylama') { sesCal('dagit'); void anlat('yabanci.oylama'); }
      else if (o.t === 'yakalandi') { sesCal(o.o === ben ? 'kaybet' : 'kazan'); void anlat('yabanci.yakalandi'); }
      else if (o.t === 'elBitti') sesCal((o.kazanan === 'yabanci') === (g.rol === 'yabanci') ? 'kazan' : 'kaybet');
    }
  }), [ben, g.rol]);

  // El başında rolünü söyle (bir kez)
  useEffect(() => { if (g.asama === 'ipucu' && g.ipuclari.length === 0 && g.rol !== 'izleyici') void anlat(g.rol === 'yabanci' ? 'yabanci.yabanci_sensin' : 'yabanci.halk', 20000); }, [g.rol, g.asama, g.ipuclari.length]);
  const kelimeGorunur = !ayar.gizle || goster || g.asama === 'bitti';
  return (
    <div className="yb">
      <header className="yb-ust">
        <span className="yb-evre">{g.asama === 'ipucu' ? `İpucu turu ${Math.min(g.tur_, g.ipucuTur)}/${g.ipucuTur}` : g.asama === 'oy' ? 'Oylama' : g.asama === 'tahmin' ? 'Yabancının tahmini' : 'Sonuç'}</span>
        <span className="yb-paket">{g.paket}</span>
        {g.asama !== 'bitti' && <span className={`yb-sn${kalan <= 10 ? ' is-az' : ''}`} role="timer" aria-label={`${kalan} saniye`}>{kalan}</span>}
      </header>

      <section className={`yb-rol is-${g.rol}`} aria-live="polite">
        {g.rol === 'yabanci' && g.asama !== 'bitti' ? (
          <><UserSearch size={28} aria-hidden="true" /><div><b>Sen yabancısın!</b><small>Kelimeyi bilmiyorsun. İpuçlarından anla, belli etme.</small></div></>
        ) : g.rol === 'izleyici' ? (<div><b>İzliyorsun</b></div>) : (
          <button type="button" className="yb-kelime" aria-label={kelimeGorunur ? `Kelime: ${g.kelime}` : 'Kelimeyi görmek için basılı tut'}
            onPointerDown={() => setGoster(true)} onPointerUp={() => setGoster(false)} onPointerLeave={() => setGoster(false)} onKeyDown={(e) => e.key === ' ' && setGoster(true)} onKeyUp={() => setGoster(false)}>
            <small>Kelime</small><b>{kelimeGorunur ? g.kelime : '••••••'}</b>{ayar.gizle && g.asama !== 'bitti' && <em><Eye size={14} /> basılı tut</em>}
          </button>
        )}
      </section>

      <details className="yb-adaylar" open={g.rol === 'yabanci' || g.asama === 'tahmin'}>
        <summary>Olası kelimeler ({g.adaylar.length})</summary>
        {erkenOlur && (
          <p className="yb-erken">
            <button type="button" className={`mk-dugme${erkenKip ? ' is-ana' : ''}`} aria-pressed={erkenKip} onClick={() => setErkenKip((x) => !x)}>
              {erkenKip ? 'Vazgeç' : 'Kelimeyi biliyorum!'}
            </button>
            <small>{erkenKip ? 'Bir kelimeye dokun: doğruysa hemen kazanırsın (+4), yanlışsa halk kazanır.' : 'Erken tahmin: büyük ödül, büyük risk.'}</small>
          </p>
        )}
        <ul>{g.adaylar.map((k) => (
          <li key={k}>
            {g.asama === 'tahmin' && g.rol === 'yabanci'
              ? <button type="button" className="mk-cip" onClick={() => masa.hamle({ t: 'tahmin', kelime: k })}>{k}</button>
              : erkenOlur && erkenKip
              ? <button type="button" className="mk-cip is-erken" onClick={() => { if (window.confirm(`“${k}” diye ilan edilsin mi? Yanlışsa halk kazanır.`)) { setErkenKip(false); masa.hamle({ t: 'erken', kelime: k }); } }}>{k}</button>
              : <span className={`${g.asama === 'bitti' && k === g.kelime ? 'is-dogru' : ''}${g.tahmin === k && k !== g.kelime ? ' is-yanlis' : ''}`}>{k}</span>}
          </li>
        ))}</ul>
      </details>

      <ol className="yb-ipuclari" aria-label="İpuçları">
        {g.ipuclari.map((x, i) => <li key={i} className={x.o === g.yabanci ? 'is-yabanci' : ''}><Avatar ad={oy[x.o]?.ad || '?'} id={x.o} boy={24} /><b>{ad(x.o)}</b><span>{x.metin}</span></li>)}
        {g.asama === 'ipucu' && <li className="is-bekle"><b>{ad(g.sira)}</b><span>{g.sira === ben ? 'sıra sende…' : 'yazıyor…'}</span></li>}
      </ol>

      {g.asama === 'ipucu' && g.sira === ben && <IpucuKutusu />}
      {g.asama === 'oy' && g.rol !== 'izleyici' && (
        <section className="yb-oy" aria-label="Oylama">
          <h3><Vote size={18} /> Yabancı kim?</h3>
          <div>{g.oyuncular.filter((o) => o !== ben).map((o) => (
            <button key={o} type="button" aria-pressed={g.benimOyum === o} className={`yb-aday${g.benimOyum === o ? ' is-on' : ''}`} onClick={() => masa.hamle({ t: 'oy', hedef: o })}>
              <Avatar ad={oy[o]?.ad || '?'} id={o} boy={32} /><span>{ad(o)}</span>{g.oyVerenler.includes(o) && <small>oy verdi</small>}
            </button>
          ))}
          {g.kucuk && <button type="button" aria-pressed={g.benimOyum === 'yok'} className={`yb-aday is-yok${g.benimOyum === 'yok' ? ' is-on' : ''}`} onClick={() => masa.hamle({ t: 'oy', hedef: 'yok' })}><span>Yabancı yok</span></button>}
          </div>
          {g.kucuk && <p className="yb-not">Küçük masa: yabancı olmayabilir! Yalnız halkın oyu sayılır.</p>}
          <p className="yb-not">{g.oyVerenler.length}/{g.oyuncular.length} oy verildi. Süre bitene dek oyunu değiştirebilirsin.</p>
        </section>
      )}
      {g.asama === 'tahmin' && <p className="yb-durum">{g.rol === 'yabanci' ? 'Yakalandın! Kelimeyi listeden seç; bilirsen yine kazanırsın.' : `${ad(g.yabanci)} yakalandı! Kelimeyi tahmin ediyor…`}</p>}
      {g.asama === 'bitti' && (
        <section className={`yb-sonuc is-${g.kazanan}`} role="status">
          <h3>{g.kazanan === 'yabanci' ? 'Yabancı kazandı!' : g.kazanan === 'kimse' ? 'Yanlış alarm!' : 'Halk kazandı!'}</h3>
          <p>{g.yabanci ? <>Yabancı: <b>{ad(g.yabanci)}</b></> : <b>Bu elde yabancı yoktu.</b>} · Kelime: <b>{g.kelime}</b>{g.tahmin ? ` · ${g.erken ? 'Erken tahmini' : 'Tahmini'}: ${g.tahmin}` : ''}{!g.yakalanan ? ' · Kimse yakalanmadı' : g.yakalanan === 'yok' ? ' · Oylama: yabancı yok' : g.yakalanan !== g.yabanci ? ` · Yanlış kişi seçildi: ${ad(g.yakalanan)}` : ''}</p>
          {g.oylar && <ul>{Object.entries(g.oylar).map(([o, h]) => <li key={o}>{ad(o)} → {h === 'yok' ? 'yabancı yok' : ad(h)}</li>)}</ul>}
        </section>
      )}
    </div>
  );
}

function IpucuKutusu() {
  const [metin, setMetin] = useState('');
  const gonder = (e: React.FormEvent) => { e.preventDefault(); if (metin.trim()) { masa.hamle({ t: 'ipucu', metin: metin.trim() }); setMetin(''); } };
  return (
    <form className="yb-yaz" onSubmit={gonder}>
      <input className="mk-giris" autoFocus value={metin} maxLength={60} placeholder="Tek satır ipucu (kelimenin kendisi olmaz)" aria-label="İpucu" autoComplete="off" onChange={(e) => setMetin(e.target.value)} />
      <button type="submit" className="mk-dugme is-ana" disabled={!metin.trim()} aria-label="Gönder"><Send size={18} /></button>
    </form>
  );
}
