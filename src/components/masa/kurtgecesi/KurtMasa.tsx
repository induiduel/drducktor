/**
 * Kurt Gecesi masası: rol kartı (basılı tutunca görünür), gece/gündüz evresi, oyuncu ızgarası (seçim ve oy), olay günlüğü.
 * Tartışma masanın sohbet penceresinde yapılır.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Eye, Moon, Shield, Skull, Sun, Vote } from 'lucide-react';
import type { OdaGorunum } from '../../../services/masa/tipler';
import { masa } from '../../../services/masa/istemci';
import { ROL_AD, type KurtGorunum, type KurtRol } from '../../../services/masa/motor/kurtGecesi';
import { sesCal, titret } from '../ortak';
import { Avatar, sadeAd } from '../kabukOrtak';
import '../../../styles/masa/kurtgecesi.css';

const ROL_ACIKLAMA: Record<KurtRol, string> = {
  kurt: 'Gece ortaklarınla bir köylüyü avla. Gündüz kendini belli etme.',
  kahin: 'Her gece birine bak: kurt mu değil mi öğrenirsin. Bildiğini ne zaman söyleyeceğini iyi seç.',
  doktor: 'Her gece birini koru (kendini de). Aynı kişiyi iki gece üst üste koruyamazsın.',
  koylu: 'Gece uyursun. Gündüz konuş, dinle ve kurtları bul.',
};
const ROL_EMOJI: Record<KurtRol, string> = { kurt: '🐺', kahin: '🔮', doktor: '🩺', koylu: '🌾' };

export default function KurtMasa({ oda }: { oda: OdaGorunum }) {
  const g = (oda.oyun as unknown as KurtGorunum | undefined)?.tur === 'kurtgecesi' ? (oda.oyun as unknown as KurtGorunum) : null;
  if (!g) return null;
  return <Masa oda={oda} g={g} />;
}

function useKalan(bitis: number) {
  const [simdi, setSimdi] = useState(() => masa.sunucuSaat());
  useEffect(() => { const t = setInterval(() => setSimdi(masa.sunucuSaat()), 250); return () => clearInterval(t); }, [bitis]);
  return Math.max(0, Math.ceil((bitis - simdi) / 1000));
}

function Masa({ oda, g }: { oda: OdaGorunum; g: KurtGorunum }) {
  const oy = useMemo(() => Object.fromEntries(oda.oyuncular.map((o) => [o.id, o])), [oda.oyuncular]);
  const ad = (id?: string | null) => (id ? (id === oda.ben ? 'Sen' : sadeAd(oy[id]?.ad || '?')) : '');
  const ben = oda.ben;
  const kalan = useKalan(g.bitis);
  const [rolAcik, setRolAcik] = useState(false);
  const rol = g.benimRolum;
  const canli = g.yasiyorum && oda.asama === 'oyun' && !oda.durdu;

  useEffect(() => masa.olayDinle((olaylar) => {
    for (const o of olaylar) {
      if (o.t === 'gece') sesCal('dagit');
      else if (o.t === 'gunduz') sesCal('sira');
      else if (o.t === 'oldu') { sesCal(o.o === ben ? 'kaybet' : 'ceza'); if (o.o === ben) titret([60, 40, 60]); }
      else if (o.t === 'oylama') { sesCal('dagit'); titret(15); }
      else if (o.t === 'oyunBitti') sesCal('kazan');
    }
  }), [ben]);

  // Gece: rolüne göre seçilebilecekler
  const geceSecebilir = (id: string) => {
    const p = g.oyuncular.find((x) => x.id === id)!;
    if (!p.yasiyor || !rol || rol === 'koylu') return false;
    if (rol === 'kurt') return p.rol !== 'kurt';
    if (rol === 'kahin') return id !== ben;
    return id !== g.dunKorunan;
  };
  const oySecebilir = (id: string) => id !== ben && !!g.oyuncular.find((x) => x.id === id)?.yasiyor;
  const tikla = (id: string) => {
    if (!canli) return;
    if (g.asama === 'gece' && geceSecebilir(id)) { masa.hamle({ t: 'sec', hedef: id } as never); titret(10); }
    else if (g.asama === 'oy' && oySecebilir(id)) { masa.hamle({ t: 'oy', hedef: id } as never); titret(10); }
  };
  const geceGorev = rol === 'kurt' ? 'Avını seç' : rol === 'kahin' ? 'Kime bakacaksın?' : rol === 'doktor' ? 'Kimi koruyacaksın?' : 'Uyuyorsun… Sabahı bekle.';
  const yasayanSay = g.oyuncular.filter((p) => p.yasiyor).length;
  const hazirSay = g.oyuncular.filter((p) => p.yasiyor && p.hazir).length;
  const benimHazir = g.oyuncular.find((p) => p.id === ben)?.hazir;
  // Oy sayımı (açıksa)
  const oySayim: Record<string, number> = {};
  for (const h of Object.values(g.oylar ?? {})) oySayim[h] = (oySayim[h] || 0) + 1;

  return (
    <div className={`kg is-${g.asama}`}>
      <header className="kg-ust">
        <span className="kg-evre">
          {g.asama === 'gece' ? <><Moon size={18} aria-hidden="true" /> {g.gun}. gece</> : g.asama === 'gunduz' ? <><Sun size={18} aria-hidden="true" /> {g.gun}. gün · tartışma</> : g.asama === 'oy' ? <><Vote size={18} aria-hidden="true" /> {g.gun}. gün · oylama</> : 'Oyun bitti'}
        </span>
        <span className="kg-roller">{(['kurt', 'kahin', 'doktor', 'koylu'] as KurtRol[]).filter((r) => g.rolSayilari[r]).map((r) => `${ROL_EMOJI[r]} ${g.rolSayilari[r]}`).join('  ')}</span>
        {g.asama !== 'bitti' && <span className={`kg-sn${kalan <= 10 ? ' is-az' : ''}`} role="timer" aria-label={`${kalan} saniye`}>{kalan}</span>}
      </header>

      {rol && (
        <button type="button" className={`kg-rol is-${rol}${rolAcik || g.asama === 'bitti' || !g.yasiyorum ? ' is-acik' : ''}`}
          onPointerDown={() => setRolAcik(true)} onPointerUp={() => setRolAcik(false)} onPointerLeave={() => setRolAcik(false)}
          onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') setRolAcik(true); }} onKeyUp={() => setRolAcik(false)}
          aria-label="Rolünü görmek için basılı tut">
          {rolAcik || g.asama === 'bitti' || !g.yasiyorum ? (
            <><span className="kg-rol-emoji" aria-hidden="true">{ROL_EMOJI[rol]}</span><span><b>{ROL_AD[rol]}{!g.yasiyorum ? ' · öldün' : ''}</b><small>{!g.yasiyorum ? 'Artık herkesin rolünü görüyorsun; sohbette ipucu verme.' : ROL_ACIKLAMA[rol]}</small></span></>
          ) : <><Eye size={22} aria-hidden="true" /><span><b>Rolünü görmek için basılı tut</b><small>Yanındakiler görmesin.</small></span></>}
        </button>
      )}

      <p className="kg-gorev" aria-live="polite">
        {g.asama === 'bitti' ? (g.kazanan === 'koy' ? 'Köy kazandı: bütün kurtlar yakalandı!' : 'Kurtlar kazandı: köy onlara yetmiyor!')
          : !g.yasiyorum ? 'Öldün. Oyunu izliyorsun.'
            : g.asama === 'gece' ? (g.secimim && rol !== 'koylu' ? `Seçimin: ${ad(g.secimim)} (değiştirebilirsin)` : geceGorev)
              : g.asama === 'gunduz' ? `Sohbette tartışın. Oylamaya geçmek için ${Math.floor(yasayanSay / 2) + 1} kişi hazır demeli (${hazirSay} hazır).`
                : g.benimOyum ? `Oyun: ${g.benimOyum === 'kimse' ? 'kimse' : ad(g.benimOyum)} (değiştirebilirsin)` : 'Kimi idam edelim? Bir oyuncu seç ya da “Kimse”.'}
      </p>

      <ul className="kg-izgara">
        {g.oyuncular.map((p) => {
          const secili = (g.asama === 'gece' && g.secimim === p.id) || (g.asama === 'oy' && g.benimOyum === p.id);
          const secilebilir = canli && ((g.asama === 'gece' && geceSecebilir(p.id)) || (g.asama === 'oy' && oySecebilir(p.id)));
          const kurtHedefi = g.kurtSecimleri ? Object.entries(g.kurtSecimleri).filter(([, h]) => h === p.id).map(([k]) => k) : [];
          const bilinen = g.bildiklerim[p.id];
          return (
            <li key={p.id}>
              <button type="button" disabled={!secilebilir} onClick={() => tikla(p.id)}
                className={`kg-kisi${p.yasiyor ? '' : ' is-olu'}${secili ? ' is-secili' : ''}${secilebilir ? ' is-secilebilir' : ''}${p.rol === 'kurt' ? ' is-kurt' : ''}`}>
                <Avatar ad={oy[p.id]?.ad || '?'} foto={oy[p.id]?.foto} bot={oy[p.id]?.bot} id={p.id} boy={40} />
                <span className="kg-kisi-ad">{ad(p.id)}</span>
                <span className="kg-etiketler">
                  {!p.yasiyor && <Skull size={14} aria-label="öldü" />}
                  {p.rol && p.id !== ben && <em>{ROL_EMOJI[p.rol]} {ROL_AD[p.rol]}</em>}
                  {bilinen !== undefined && p.yasiyor && !p.rol && <em className={bilinen ? 'is-kotu' : 'is-iyi'}>{bilinen ? 'Kurt!' : 'Kurt değil'}</em>}
                  {g.dunKorunan === p.id && g.asama === 'gece' && <em><Shield size={12} aria-hidden="true" /> dün korundu</em>}
                  {kurtHedefi.length > 0 && <em className="is-kotu">🐺 {kurtHedefi.map((k) => ad(k)).join(', ')}</em>}
                  {g.asama === 'gunduz' && p.yasiyor && p.hazir && <em>hazır</em>}
                  {g.asama === 'oy' && p.oyVerdi && <em>oy verdi</em>}
                  {g.oylar && oySayim[p.id] ? <em className="is-kotu">{oySayim[p.id]} oy</em> : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {canli && g.asama === 'gunduz' && <button type="button" className="mk-dugme mk-dugme--birincil kg-hazir" disabled={benimHazir} onClick={() => masa.hamle({ t: 'hazir' } as never)}><Vote size={18} aria-hidden="true" /> {benimHazir ? 'Oylamaya hazırsın' : 'Oylamaya geç'}</button>}
      {canli && g.asama === 'oy' && <button type="button" className={`mk-dugme kg-kimse${g.benimOyum === 'kimse' ? ' is-on' : ''}`} onClick={() => masa.hamle({ t: 'oy', hedef: 'kimse' } as never)}>Kimseyi idam etme</button>}

      <section className="kg-gunluk" aria-label="Olanlar">
        <h3>Olanlar</h3>
        <ol>
          {[...g.kayit].reverse().map((k, i) => (
            <li key={i} className={`is-${k.tur}`}>
              <span>{k.gun}. {k.tur === 'idam' || k.tur === 'iddia' ? 'gün' : 'gece'}</span>
              {k.tur === 'gece' && <b>{ad(k.o)} gece öldürüldü ({k.rol ? ROL_AD[k.rol] : '?'})</b>}
              {k.tur === 'korundu' && <b>Kurtlar saldırdı ama doktor kurbanı kurtardı</b>}
              {k.tur === 'kimse' && <b>{k.metin === 'oy' ? 'Oylar dağıldı: kimse idam edilmedi' : 'Gece sakin geçti'}</b>}
              {k.tur === 'idam' && <b>{ad(k.o)} idam edildi ({k.rol ? ROL_AD[k.rol] : '?'})</b>}
              {k.tur === 'iddia' && <b>{ad(k.o)}: “Ben kâhinim, {ad(k.metin)} kurt!”</b>}
            </li>
          ))}
          {!g.kayit.length && <li><b>İlk gece başladı. Köy uyuyor…</b></li>}
        </ol>
      </section>
    </div>
  );
}
