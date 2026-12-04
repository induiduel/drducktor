/** Site üst çubuğu: marka, gezinme (Oyunlar · Arkadaşlar · Ayarlar), bildirim zili; yeni davetler köşede kart olarak çıkar. */
import { useEffect, useRef, useState } from 'react';
import { Bell, Gamepad2, History, Settings, Users, X } from 'lucide-react';
import { masa } from '../services/masa/istemci';
import { adr, bagTikla, git, useYol } from '../vitrin/yol';
import { bildirimOkundu, useNabiz, useProfil, type Bildirim } from './depo';

const masaKodu = (b: Bildirim) => b.baglanti?.match(/masa=([A-Z0-9]{5})/)?.[1] || null;

export function bildirimAc(b: Bildirim) {
  void bildirimOkundu([b.id]);
  const kod = masaKodu(b);
  if (kod) { git('/'); masa.katil(kod); }
  else if (b.baglanti) git(b.baglanti);
}

export default function UstCubuk() {
  const yol = useYol();
  const profil = useProfil();
  const { bildirimler, istek } = useNabiz();
  const [ac, setAc] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ac) return;
    const kapat = (e: PointerEvent) => { if (!panel.current?.contains(e.target as Node)) setAc(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAc(false); };
    document.addEventListener('pointerdown', kapat); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', kapat); document.removeEventListener('keydown', esc); };
  }, [ac]);

  const sekme = (href: string, ad: string, ikon: React.ReactNode, rozet?: number) => {
    const etkin = href === '/' ? yol === '/' || yol.startsWith('/oyun/') : yol.startsWith(href);
    return (
      <a href={adr(href)} onClick={bagTikla} className={`su-sekme${etkin ? ' is-on' : ''}`} aria-current={etkin ? 'page' : undefined}>
        {ikon}<span>{ad}</span>{!!rozet && <i className="su-rozet">{rozet > 9 ? '9+' : rozet}</i>}
      </a>
    );
  };

  return (
    <header className="site-ust">
      <a className="site-marka" href={adr('/')} onClick={bagTikla}><img src={adr('/ikon/ikon.svg')} alt="" width={28} height={28} /> <span>Oyun Masası</span></a>
      <nav className="su-gez" aria-label="Ana gezinme">
        {sekme('/', 'Oyunlar', <Gamepad2 size={18} />)}
        {sekme('/arkadaslar', 'Arkadaşlar', <Users size={18} />, istek)}
        {sekme('/gecmis', 'Geçmiş', <History size={18} />)}
        {sekme('/ayarlar', 'Ayarlar', <Settings size={18} />)}
      </nav>
      <div className="su-sag" ref={panel}>
        <button type="button" className="su-zil" aria-label={`Bildirimler${bildirimler.length ? ` (${bildirimler.length} yeni)` : ''}`} aria-expanded={ac} onClick={() => git('/bildirimler')}>
          <Bell size={20} />{!!bildirimler.length && <i className="su-rozet">{bildirimler.length > 9 ? '9+' : bildirimler.length}</i>}
        </button>
        {profil && <a href={adr('/ayarlar')} onClick={bagTikla} className="su-avatar" style={{ background: profil.renk }} aria-label={`Profil: ${profil.ad}`}>{profil.ad.slice(0, 1).toLocaleUpperCase('tr-TR')}</a>}
        {ac && (
          <div className="su-panel" role="dialog" aria-label="Bildirimler">
            <div className="su-panel-bas"><b>Bildirimler</b>{!!bildirimler.length && <button type="button" onClick={() => void bildirimOkundu()}>Tümünü okundu say</button>}</div>
            {!bildirimler.length ? <p className="su-bos">Yeni bildirim yok.</p> : (
              <ul>{bildirimler.map((b) => (
                <li key={b.id}>
                  <button type="button" className="su-bildirim" onClick={() => { setAc(false); bildirimAc(b); }}>
                    <b>{b.baslik}</b><span>{b.mesaj}</span><small>{zamanYaz(b.zaman)}</small>
                  </button>
                </li>
              ))}</ul>
            )}
          </div>
        )}
      </div>
      <DavetKarti />
    </header>
  );
}

/** Yeni masa daveti: köşede 20 sn görünen kart */
function DavetKarti() {
  const { bildirimler } = useNabiz();
  const goruldu = useRef(new Set<number>());
  const [kart, setKart] = useState<Bildirim | null>(null);
  useEffect(() => {
    const yeni = bildirimler.find((b) => b.tur === 'davet' && !goruldu.current.has(b.id) && Date.now() - b.zaman < 120_000);
    bildirimler.forEach((b) => goruldu.current.add(b.id));
    if (yeni) setKart(yeni);
  }, [bildirimler]);
  useEffect(() => { if (!kart) return; const t = setTimeout(() => setKart(null), 20_000); return () => clearTimeout(t); }, [kart]);
  if (!kart) return null;
  return (
    <div className="su-davet" role="alert">
      <span><b>{kart.baslik}</b><small>{kart.mesaj}</small></span>
      <button type="button" className="vt-dugme is-ana is-ince" onClick={() => { setKart(null); bildirimAc(kart); }}>Katıl</button>
      <button type="button" className="su-davet-kapat" aria-label="Kapat" onClick={() => { setKart(null); void bildirimOkundu([kart.id]); }}><X size={16} /></button>
    </div>
  );
}

export function zamanYaz(z: number) {
  const s = Math.round((Date.now() - z) / 1000);
  if (s < 60) return 'az önce';
  if (s < 3600) return `${Math.floor(s / 60)} dk önce`;
  if (s < 86400) return `${Math.floor(s / 3600)} sa önce`;
  return new Date(z).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}
