/** Uygulama kabuğu (DESIGN.md §6): telefonda alt sekme çubuğu, tablette yan menü. Masa ekranında gezinme gizlenir. */
import type { ReactNode } from 'react';
import { History, Home, LayoutGrid, MessageCircle, Play, Puzzle, Settings, Trophy, UserRound, Users } from 'lucide-react';
import Mevsim from './Mevsim';
import { adr, bagTikla, useYol } from '../vitrin/yol';
import { useNabiz } from '../hesap/depo';
import { useEffect, useState } from 'react';
import { Shield, ShieldCheck } from 'lucide-react';
import SureBekcisi from '../ebeveyn/SureBekcisi';
import { yonetim, yonetimEk } from '../services/ebeveyn';

/** Telefon: Lobi · Oyunlar · [Oyna] · Sohbet · Profil (tuval: AltCubuk.dc.html) */
const ALT_SOL = [{ href: '/', ad: 'Lobi', Ikon: Home }, { href: '/oyunlar', ad: 'Oyunlar', Ikon: LayoutGrid }] as const;
const ALT_SAG = [{ href: '/sohbet', ad: 'Sohbet', Ikon: MessageCircle }, { href: '/ayarlar', ad: 'Profil', Ikon: UserRound }] as const;
/** Tablet yan menü (tuval: tablet/YanMenu.dc.html) */
const YAN = [
  { href: '/', ad: 'Lobi', Ikon: Home }, { href: '/oyunlar', ad: 'Tüm oyunlar', Ikon: LayoutGrid }, { href: '/bulmaca', ad: 'Bulmaca', Ikon: Puzzle },
  { href: '/arkadaslar', ad: 'Arkadaşlar', Ikon: Users }, { href: '/sohbet', ad: 'Sohbet', Ikon: MessageCircle },
  { href: '/siralama', ad: 'Sıralama', Ikon: Trophy }, { href: '/gecmis', ad: 'Geçmiş', Ikon: History }, { href: '/ayarlar', ad: 'Ayarlar', Ikon: Settings },
] as const;
type Oge = { href: string; ad: string; Ikon: typeof Home };

const etkinMi = (yol: string, href: string) => (href === '/' ? yol === '/' || yol.startsWith('/oyun/') : yol.startsWith(href) || (href === '/bulmaca' && yol.startsWith('/kelime')) || (href === '/ayarlar' && yol.startsWith('/gecmis')));

function Bag({ o, yol, rozet }: { o: Oge; yol: string; rozet?: number }) {
  return (
    <a href={adr(o.href)} onClick={bagTikla} aria-current={etkinMi(yol, o.href) ? 'page' : undefined}>
      <o.Ikon size={22} aria-hidden="true" /><span>{o.ad}</span>
      {!!rozet && <i className="a-sayac" aria-label={`${rozet} yeni`}>{rozet > 9 ? '9+' : rozet}</i>}
    </a>
  );
}

function AltCubuk({ yol }: { yol: string }) {
  const { sohbetOkunmamis } = useNabiz();
  return (
    <div className="a-alt-kap">
      <nav className="a-alt-cubuk" aria-label="Ana gezinme">
        {ALT_SOL.map((o) => <Bag key={o.href} o={o} yol={yol} />)}
        <a className="a-alt-oyna" href={adr('/oyunlar')} onClick={bagTikla} aria-label="Oyna"><Play size={26} fill="currentColor" aria-hidden="true" /></a>
        {ALT_SAG.map((o) => <Bag key={o.href} o={o} yol={yol} rozet={o.href === '/sohbet' ? sohbetOkunmamis : undefined} />)}
      </nav>
    </div>
  );
}

/** Yönetici mi? Oturum başına bir kez sorulur. */
let yoneticiOnbellek: boolean | null = null;
function useYonetici() {
  const [y, setY] = useState(yoneticiOnbellek);
  useEffect(() => { if (yoneticiOnbellek === null) void yonetim.ben().then((r) => { yoneticiOnbellek = !!(r.ok && r.data?.yonetici); setY(yoneticiOnbellek); }); }, []);
  return !!y;
}

function YanMenu({ yol }: { yol: string }) {
  const { istek, sohbetOkunmamis } = useNabiz();
  const yonetici = useYonetici();
  return (
    <nav className="a-yan-menu" aria-label="Ana gezinme">
      <a className="a-marka" href={adr('/')} onClick={bagTikla}><img src={adr('/ikon/ikon.svg')} alt="" width={36} height={36} /> Oyun Masası</a>
      <a className="a-dugme is-ana a-yan-oyna" href={adr('/oyunlar')} onClick={bagTikla}><Play size={18} fill="currentColor" aria-hidden="true" /> Oyna</a>
      {YAN.map((o) => <Bag key={o.href} o={o} yol={yol} rozet={o.href === '/arkadaslar' ? istek : o.href === '/sohbet' ? sohbetOkunmamis : undefined} />)}
      <span className="a-yan-ayrac" aria-hidden="true" />
      <Bag o={{ href: '/ebeveyn', ad: 'Ebeveyn', Ikon: ShieldCheck }} yol={yol} />
      {yonetici && <Bag o={{ href: '/yonetim', ad: 'Yönetim', Ikon: Shield }} yol={yol} />}
    </nav>
  );
}

/** Yönetim panelinden yazılan site bandı (site_ayar.bant). Kapatılınca o metin bu oturumda yeniden çıkmaz. */
let bantOnbellek: { bant: string; tur: string } | null = null;
function SiteBandi() {
  const [b, setB] = useState(bantOnbellek);
  const [kapali, setKapali] = useState(() => { try { return sessionStorage.getItem('bant-kapali') || ''; } catch { return ''; } });
  useEffect(() => { if (!bantOnbellek) void yonetimEk.siteAyar().then((r) => { if (r.ok && r.data) { bantOnbellek = { bant: r.data.bant || '', tur: r.data.bant_tur || 'bilgi' }; setB(bantOnbellek); } }); }, []);
  if (!b?.bant || kapali === b.bant) return null;
  return (
    <div className={`a-site-bant is-${b.tur}`} role="status">
      <span>{b.bant}</span>
      <button type="button" aria-label="Bandı kapat" onClick={() => { setKapali(b.bant); try { sessionStorage.setItem('bant-kapali', b.bant); } catch { /* yok */ } }}>×</button>
    </div>
  );
}

export default function Kabuk({ ust, children }: { ust: ReactNode; children: ReactNode }) {
  const yol = useYol();
  const masada = yol.startsWith('/masa/') || yol.startsWith('/giris');
  /** Telefonda tam ekran: açık sohbet (alt çubuk yazma alanını kapatmasın) */
  const sohbette = /^\/sohbet\/./.test(yol) || (yol === '/sohbet' && location.search.includes('kime='));
  return (
    <div className={`a-kabuk${masada ? ' is-masa' : ''}${sohbette ? ' is-sohbet' : ''}`}>
      <div className="a-kabuk-izgara">
        {!masada && <YanMenu yol={yol} />}
        <div className="a-kabuk-ana">
          {ust}
          {!masada && <SiteBandi />}
          <main className="a-icerik">{children}</main>
        </div>
      </div>
      {!masada && !sohbette && <AltCubuk yol={yol} />}
      <SureBekcisi yol={yol} />
      {!masada && <Mevsim />}
    </div>
  );
}
