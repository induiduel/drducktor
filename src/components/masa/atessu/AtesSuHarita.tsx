/**
 * Ateş ve Su — hikâye haritası katmanı. Kodla çizilmiş özgün SVG dünya haritası: bölgeler, kıvrılan yol,
 * türüne göre durak simgeleri (eğitim / hikâye / yan), kilitler, ödüller, elmas–para–can göstergesi ve profesör hikâyesi.
 * Veri: motor/atesSuHarita.ts; seçim `sec` (durak), can kipi `canKipi` hamlesiyle.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import AtesSuDefter from './AtesSuDefter';
import AtesSuBarinak from './AtesSuBarinak';
import AtesSuSahne from './AtesSuSahne';
import { gorulenler, sahneGoruldu } from './atesSuGorulen';
import { bolgeSahnesi, durakSahnesi, kampSahnesi, SAHNELER, type Sahne, yenikSahnesi } from '../../../services/masa/motor/atesSuSahneler';
import { yerlestir } from './atesSuCizOrtak';
import { KARAKTER_CIZ } from './atesSuKarakterCiz';
import { Coins, Gem, Heart, Lock, Trophy, Map as HaritaSimge, Puzzle, Store, X } from 'lucide-react';
import type { AtesSuGorunum } from '../../../services/masa/tipler';
import { masa } from '../../../services/masa/istemci';
import {
  BOLGELER, CAN_BAS, DURAKLAR, durakAcikMi, dukkandaMi, durakBolgesi, HIKAYE_GIRIS, HIKAYE_SON, HIKAYE_SONU_DURAK, kilitNedeni, TECHIZAT, TECHIZAT_SIRASI, type Bolge, type Durak, type DurakOdul,
} from '../../../services/masa/motor/atesSuHarita';
import { BOLUM_IKSIRLERI, CAN_YERINE_PARA, HARITA_IKSIRLERI, MALZEMELER, MALZEME_SIRASI, SANDIK_ADI, TARIFLER, TARIF_SIRASI, yapilabilir } from '../../../services/masa/motor/atesSuSimya';
import { bolumBilgi, YAN_IDLER } from '../../../services/masa/motor/atesSuBolumler';
import { bolgeYukle } from '../../../services/masa/motor/atesSuYukle';
import { yanAcikMi, yanPara } from '../../../services/masa/motor/atesSu';
import { basarimlar } from '../../../services/masa/motor/atesSuBasarim';
import '../../../styles/masa/atessu-harita.css';
import '../../../styles/masa/atessu-tema.css';

const PARCA_TOPLAM = DURAKLAR.reduce((t, d) => t + (d.odul?.parca || 0), 0);
const ANA = DURAKLAR.filter((d) => d.tur !== 'yan');
/** günün yan bölümü: açık yan bölümlerden güne göre (UTC gün sayısı) seçilir; herkes aynı günü aynı bölümle görür */
export const gununYani = (aciklar: string[], gun = Math.floor(Date.now() / 86400000)) => (aciklar.length ? aciklar[gun % aciklar.length] : null);

function YanBolumler({ bitti, sonuclar, kurucu, onGit }: { bitti: string[]; sonuclar: AtesSuGorunum['sonuclar']; kurucu: boolean; onGit: () => void }) {
  const [hepsi, setHepsi] = useState(false);
  const aciklar = useMemo(() => YAN_IDLER.filter((id) => yanAcikMi(id, bitti)).map((id) => ({ id, ...bolumBilgi(id)! })), [bitti]);
  if (!aciklar.length) return null;
  const gunun = gununYani(aciklar.map((b) => b.id));
  const sirali = [...aciklar].sort((a, b) => (a.id === gunun ? -1 : b.id === gunun ? 1 : (sonuclar[a.id] ? 1 : 0) - (sonuclar[b.id] ? 1 : 0) || (a.zorluk || 0) - (b.zorluk || 0)));
  const liste = hepsi ? sirali : sirali.slice(0, 6);
  const biten = aciklar.filter((b) => sonuclar[b.id]).length;
  return (
    <section className="ash-tezgah ash-yan" aria-label="Yan bölümler">
      <h3><Puzzle size={15} aria-hidden="true" /> Yan bölümler <small>{biten}/{aciklar.length}</small></h3>
      <ul>
        {liste.map((b) => (
          <li key={b.id} className={b.id === gunun ? 'is-gunun' : ''}>
            <div>
              <strong>{b.ad}{b.id === gunun && <em> · Günün bölümü</em>}</strong>
              <small aria-label={`zorluk ${b.zorluk} / 10`}>{'●'.repeat(Math.ceil((b.zorluk || 1) / 2))}{'○'.repeat(5 - Math.ceil((b.zorluk || 1) / 2))} · {sonuclar[b.id] ? `en iyi ${sonuclar[b.id]!.elmas} elmas` : `${yanPara(b.zorluk)} para`}</small>
            </div>
            {kurucu && <button type="button" onClick={() => { masa.hamle({ t: 'yan', bolum: b.id }); onGit(); }}>Oyna</button>}
          </li>
        ))}
      </ul>
      {aciklar.length > 6 && <button type="button" className="ash-baglanti" onClick={() => setHepsi(!hepsi)}>{hepsi ? 'Daha az göster' : `Tümünü göster (${aciklar.length})`}</button>}
    </section>
  );
}

const BASARIM_ANAHTAR = 'atessu-basarimlar';
function Basarimlar({ h, sonuclar }: { h: AtesSuGorunum['harita']; sonuclar: AtesSuGorunum['sonuclar'] }) {
  const [acik, setAcik] = useState(false);
  const liste = useMemo(() => basarimlar({ bitti: h.bitti || [], sonuclar: sonuclar || {}, para: h.para || 0, techizat: h.techizat || [], yoncalar: h.yoncalar || [], parca: h.parca || 0 }), [h, sonuclar]);
  const [gorulen] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(BASARIM_ANAHTAR) || '[]'); } catch { return []; } });
  const kazanilan = liste.filter((b) => b.acik);
  const yeni = kazanilan.filter((b) => !gorulen.includes(b.id));
  const kazanilanAnahtar = kazanilan.map((b) => b.id).join(',');
  useEffect(() => { try { localStorage.setItem(BASARIM_ANAHTAR, JSON.stringify(kazanilanAnahtar ? kazanilanAnahtar.split(',') : [])); } catch { /* yok */ } }, [kazanilanAnahtar]);
  return (
    <section className="ash-tezgah ash-basarim" aria-label="Başarımlar">
      <h3><Trophy size={15} aria-hidden="true" /> Başarımlar <small>{kazanilan.length}/{liste.length}</small></h3>
      {yeni.length > 0 && <p className="ash-basarim-yeni" role="status">Yeni: {yeni.map((b) => b.ad).join(', ')}</p>}
      {acik && (
        <ul>
          {liste.map((b) => (
            <li key={b.id} className={b.acik ? 'is-acik' : ''}>
              <div>
                <strong>{b.acik ? '★ ' : ''}{b.ad}</strong>
                <small>{b.aciklama}</small>
              </div>
              <meter min={0} max={b.ilerleme[1]} value={b.ilerleme[0]} aria-label={`${b.ad}: ${b.ilerleme[0]} / ${b.ilerleme[1]}`} />
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="ash-baglanti" onClick={() => setAcik(!acik)}>{acik ? 'Gizle' : 'Başarımları göster'}</button>
    </section>
  );
}

/** Noktalardan yumuşak (Catmull-Rom → Bezier) yol */
function yumusakYol(n: { x: number; y: number }[]): string {
  if (n.length < 2) return '';
  let s = `M${n[0].x},${n[0].y}`;
  for (let i = 0; i < n.length - 1; i++) {
    const p0 = n[i - 1] || n[i], p1 = n[i], p2 = n[i + 1], p3 = n[i + 2] || p2;
    s += ` C${p1.x + (p2.x - p0.x) / 6},${p1.y + (p2.y - p0.y) / 6} ${p2.x - (p3.x - p1.x) / 6},${p2.y - (p3.y - p1.y) / 6} ${p2.x},${p2.y}`;
  }
  return s;
}

const odulYazi = (o?: DurakOdul) => {
  if (!o) return [];
  const y: string[] = [];
  if (o.para) y.push(`${o.para} para`);
  if (o.can) y.push(`+${o.can} can`);
  if (o.techizat) y.push(TECHIZAT[o.techizat]?.ad || o.techizat);
  if (o.parca) y.push('harita parçası');
  if (o.sandik) y.push(SANDIK_ADI[o.sandik]);
  return y;
};
const TUR_AD = { egitim: 'Eğitim', hikaye: 'Hikâye', yan: 'Yan görev' } as const;

function BolgeCiz({ b }: { b: Bolge }) {
  const { x, y, w, h } = b.alan;
  // elle dalgalı kıyı: dört kenarı hafif şişkin kapalı eğri
  const d = `M${x + 30},${y} Q${x + w / 2},${y - 18} ${x + w - 30},${y + 6} Q${x + w + 14},${y + h / 2} ${x + w - 20},${y + h - 8} Q${x + w / 2},${y + h + 16} ${x + 24},${y + h - 4} Q${x - 16},${y + h / 2} ${x + 30},${y} Z`;
  return (
    <g className={`ash-bolge is-${b.tema}`}>
      <path d={d} className="ash-bolge-zemin" />
      {b.tema === 'orman' && [0, 1, 2, 3, 4, 5, 6].map((i) => {
        const tx = x + 40 + ((i * 97) % (w - 80)), ty = y + 40 + ((i * 61) % (h - 90));
        return <g key={i} className="ash-agac" transform={`translate(${tx} ${ty})`}><rect x="-2" y="6" width="4" height="8" /><circle r="11" /></g>;
      })}
      {b.tema === 'kuru' && [0, 1, 2, 3, 4].map((i) => {
        const tx = x + 50 + ((i * 83) % (w - 100)), ty = y + 50 + ((i * 71) % (h - 100));
        return <path key={i} className="ash-kaktus" d={`M${tx},${ty + 16} v-22 a4,4 0 0 1 8,0 v22 M${tx},${ty} h-7 v-8 M${tx + 8},${ty - 4} h7 v-8`} />;
      })}
      {b.tema === 'magara' && [0, 1, 2, 3].map((i) => {
        const tx = x + 40 + ((i * 113) % (w - 80)), ty = y + 60 + ((i * 89) % (h - 120));
        return <path key={i} className="ash-dag" d={`M${tx - 34},${ty + 22} L${tx},${ty - 26} L${tx + 34},${ty + 22} Z M${tx - 9},${ty - 13} L${tx},${ty - 26} L${tx + 9},${ty - 13} Z`} />;
      })}
      {b.tema === 'deniz' && [0, 1, 2].map((i) => { // mercan dalı ve kabarcıklar (Diyar IV: su altı)
        const tx = x + 28 + ((i * 53) % (w - 56)), ty = y + 40 + ((i * 67) % (h - 90));
        return (
          <g key={i} transform={`translate(${tx} ${ty})`}>
            <path className="ash-mercan" d="M0,14 v-10 m0,4 l-7,-8 m7,4 l6,-9" />
            <circle className="ash-kabarcik" cx="9" cy="-14" r="3" /><circle className="ash-kabarcik" cx="13" cy="-22" r="2" />
          </g>
        );
      })}
      <text x={x + w / 2} y={y + h - 14} className="ash-bolge-ad" textAnchor="middle">{b.ad}</text>
    </g>
  );
}

function DurakSimge({ d }: { d: Durak }) {
  if (d.tur === 'egitim') return <path d="M-7,-3 L0,-8 L7,-3 L0,2 Z M-4,0 v4 q4,3 8,0 v-4" className="ash-ic" />; // kep
  if (d.tur === 'yan') return <path d="M-8,-2 h16 v8 h-16 Z M-8,-2 q8,-9 16,0 M0,1 v3" className="ash-ic" />; // sandık
  if (d.hikayeSonu) return <path d="M-6,7 v-9 l-2,0 l8,-7 l8,7 l-2,0 v9 Z M-2,7 v-5 h4 v5" className="ash-ic" />; // laboratuvar
  return <path d="M-3,8 v-16 M-3,-8 l10,4 l-10,4" className="ash-ic" />; // bayrak
}

export default function AtesSuHarita({ g, kurucu, onKapat, onGit }: { g: AtesSuGorunum; kurucu: boolean; onKapat: () => void; /** bölüm seçildi: menüler de kapanır */ onGit?: () => void }) {
  const h = g.harita;
  const il = useMemo(() => ({ bitti: h.bitti, elmas: h.elmas }), [h.bitti, h.elmas]);
  const [secili, setSecili] = useState<string>(h.durak);
  const [defter, setDefter] = useState(false);
  const [barinak, setBarinak] = useState(false);
  // Ara sahneler: ilk açılışta önsöz, bir bölgeye ilk girişte giriş sahnesi, bölge bitince çıkış sahnesi, oyun bitince son.
  // Görülenler cihazda hatırlanır (localStorage); "Hikâyeyi oku" önsözü yeniden oynatır.
  const [hikaye, setHikaye] = useState<Sahne | null>(() => siradakiSahne(g));
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onKapat(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [onKapat]);
  const hikayeKapat = () => { if (hikaye) sahneGoruldu(hikaye.id); setHikaye(siradakiSahne(g)); };
  useEffect(() => { setHikaye((s) => s || siradakiSahne(g)); }, [g]);

  const ana = yumusakYol(ANA);
  const acikSon = ANA.reduce((n, d, i) => (h.bitti.includes(d.id) || d.id === h.durak ? i : n), 0);
  const gidilen = yumusakYol(ANA.slice(0, acikSon + 1));
  const sec = DURAKLAR.find((d) => d.id === secili) || DURAKLAR[0];
  const secAcik = durakAcikMi(sec, il);
  const bolge = durakBolgesi(sec.id);
  // Sayfalı yükleme: görünen (seçili durağın) bölgesi ve komşuları arka planda yüklenir; oyun açılınca bölüm hazır olur
  useEffect(() => { if (bolge) bolgeYukle(bolge.id, true).catch(() => undefined); }, [bolge]);
  const sis = Math.max(0, 1 - h.parca / Math.max(1, PARCA_TOPLAM));
  // Paslı Pusula: sıradaki durak (bulunulan, bitmemiş) parlar
  const pusula = h.techizat.includes('pusula') && !h.bitti.includes(h.durak) ? h.durak : null;
  const dukkan = TECHIZAT_SIRASI.filter((t) => !h.techizat.includes(t) && dukkandaMi(t, h));

  return (
    <div className="ash" role="dialog" aria-modal="true" aria-label="Hikâye haritası">
      <div className="ash-kart">
        <header className="ash-ust">
          <h2><HaritaSimge size={18} /> Profesörün İzinde</h2>
          <div className="ash-hud" aria-label="Kaynaklar">
            <span title="Toplam elmas"><Gem size={15} /> {h.elmas}</span>
            <span title="Para"><Coins size={15} /> {h.para}</span>
            {h.canKipi && <span title="Can" className="is-can"><Heart size={15} /> {h.can}</span>}
            <span title="Harita parçası" className="is-parca"><Puzzle size={15} /> {h.parca}/{PARCA_TOPLAM}</span>
          </div>
          <button type="button" className="ash-kapat" onClick={onKapat} aria-label="Haritayı kapat"><X size={18} /></button>
        </header>

        <div className="ash-sahne">
          <svg viewBox="0 0 1000 600" className="ash-svg" role="img" aria-label="Dünya haritası">
            <defs>
              <pattern id="ash-dalga" width="40" height="20" patternUnits="userSpaceOnUse"><path d="M0,10 q10,-6 20,0 t20,0" className="ash-dalga" /></pattern>
              <radialGradient id="ash-sis"><stop offset="0" className="ash-sis-ic" /><stop offset="1" className="ash-sis-dis" /></radialGradient>
            </defs>
            <rect width="1000" height="600" className="ash-deniz" />
            <rect width="1000" height="600" fill="url(#ash-dalga)" />
            {BOLGELER.map((b) => <BolgeCiz key={b.id} b={b} />)}
            {/* laboratuvar: harita parçaları sisi kaldırır */}
            <g className="ash-lab" transform="translate(905 70)">
              <rect x="-26" y="-10" width="52" height="40" rx="4" /><rect x="10" y="-38" width="10" height="30" /><circle cx="15" cy="-46" r="7" className="ash-duman" />
            </g>
            <circle cx="880" cy="95" r="120" fill="url(#ash-sis)" opacity={sis} className="ash-sis" />
            <path d={ana} className="ash-yol" />
            <path d={gidilen} className="ash-yol is-gidilen" />
            {DURAKLAR.filter((d) => d.tur === 'yan').map((d) => {
              const o = DURAKLAR.find((k) => k.id === d.onceki?.[0]);
              return o ? <path key={d.id} d={`M${o.x},${o.y} Q${(o.x + d.x) / 2},${(o.y + d.y) / 2 - 30} ${d.x},${d.y}`} className="ash-yol is-yan" /> : null;
            })}
            {DURAKLAR.map((d) => {
              const acik = durakAcikMi(d, il), bitti = h.bitti.includes(d.id), burada = d.id === h.durak;
              return (
                <g key={d.id} transform={`translate(${d.x} ${d.y})`} className={`ash-durak is-${d.tur}${acik ? '' : ' is-kilitli'}${bitti ? ' is-bitti' : ''}${burada ? ' is-burada' : ''}${secili === d.id ? ' is-secili' : ''}`}
                  role="button" tabIndex={0} aria-label={`${d.ad} (${TUR_AD[d.tur]}${acik ? '' : ', kilitli'}${bitti ? ', bitti' : ''})`}
                  onClick={() => setSecili(d.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSecili(d.id); } }}>
                  {burada && <circle r="24" className="ash-nabiz" />}
                  {pusula === d.id && <circle r="30" className="ash-pusula" />}
                  <circle r="17" className="ash-durak-zemin" />
                  {acik ? <DurakSimge d={d} /> : <path d="M-5,-1 v-4 a5,5 0 0 1 10,0 v4 M-7,-1 h14 v9 h-14 Z" className="ash-ic" />}
                  {bitti && <path d="M10,-16 l3,4 l6,-8" className="ash-tik" />}
                  {burada && <g className="ash-ikili" transform="translate(-10 -30)"><circle r="6" cx="0" className="is-kor" /><circle r="6" cx="14" className="is-damla" /></g>}
                </g>
              );
            })}
          </svg>
        </div>

        <aside className="ash-bilgi" aria-live="polite">
          <p className="ash-etiket">{bolge?.ad} · {TUR_AD[sec.tur]}</p>
          <h3>{secAcik || h.bitti.includes(sec.id) ? sec.ad : 'Sisli durak'}</h3>
          {sec.id === h.durak && bolge && <p className="ash-giris">{bolge.giris}</p>}
          {bolge && bolge.duraklar.every((d) => d.tur === 'yan' || h.bitti.includes(d.id)) && <p className="ash-giris">{bolge.cikis}</p>}
          {odulYazi(sec.odul).length > 0 && <p className="ash-odul">Ödül: {odulYazi(sec.odul).join(' · ')}{h.bitti.includes(sec.id) ? ' (alındı)' : ''}</p>}
          {g.sonuclar[sec.bolum] && <p className="ash-rekor">En iyi: {g.sonuclar[sec.bolum]!.elmas} elmas · {Math.round(g.sonuclar[sec.bolum]!.sure)} sn</p>}
          {!secAcik && <p className="ash-kilit"><Lock size={14} /> {kilitNedeni(sec, il)}</p>}
          <div className="ash-eylem">
            {kurucu ? (
              <button type="button" className="as-dugme is-birincil" disabled={!secAcik}
                onClick={() => { if (sec.id !== h.durak) masa.hamle({ t: 'sec', durak: sec.id }); onGit?.(); onKapat(); }}>{sec.id === h.durak ? 'Devam et' : 'Bu bölüme git'}</button>
            ) : <p className="ash-not">Bölümü masayı kuran seçer.</p>}
            {h.canKipi && <p className="ash-not">Can kipi açık ({CAN_BAS} can). Kipi ana menüden değiştirebilirsin.</p>}
          </div>
          {h.techizat.length > 0 && (
            <ul className="ash-techizat" aria-label="Teçhizat">{h.techizat.map((t) => <li key={t} title={TECHIZAT[t]?.aciklama}>{TECHIZAT[t]?.ad || t}</li>)}</ul>
          )}
          <Basarimlar h={h} sonuclar={g.sonuclar} />
          <YanBolumler bitti={h.bitti} sonuclar={g.sonuclar} kurucu={kurucu} onGit={() => { onGit?.(); onKapat(); }} />
          {dukkan.length > 0 && (
            <section className="ash-tezgah ash-dukkan" aria-label="Teçhizat dükkânı">
              <h3><Store size={15} aria-hidden="true" /> Gezgin dükkânı</h3>
              <ul>
                {dukkan.map((id) => {
                  const t = TECHIZAT[id];
                  return (
                    <li key={id}>
                      <div><strong>{t.ad}</strong><small>{t.aciklama}</small></div>
                      <button type="button" disabled={h.para < t.fiyat} onClick={() => masa.hamle({ t: 'satinAl', techizat: id })}
                        aria-label={`${t.ad} satın al, ${t.fiyat} para`}><Coins size={13} aria-hidden="true" /> {t.fiyat}</button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          {MALZEME_SIRASI.some((m) => h.envanter[m]) && (
            <ul className="ash-techizat ash-envanter" aria-label="Simya malzemeleri">
              {MALZEME_SIRASI.filter((m) => h.envanter[m]).map((m) => <li key={m} title={MALZEMELER[m].aciklama}>{MALZEMELER[m].ad} ×{h.envanter[m]}</li>)}
            </ul>
          )}
          {TARIF_SIRASI.some((t) => Object.keys(TARIFLER[t].girdi).some((m) => h.envanter[m])) && (
            <section className="ash-tezgah" aria-label="Simya tezgâhı">
              <h3>Simya tezgâhı</h3>
              <ul>
                {TARIF_SIRASI.map((id) => {
                  const t = TARIFLER[id], var_ = yapilabilir(t, h.envanter);
                  const girdi = Object.entries(t.girdi).map(([m, n]) => `${MALZEMELER[m]?.ad || m} ${h.envanter[m] || 0}/${n}`).join(' · ');
                  const aciklama = 'can' in t.cikti && !h.canKipi ? `Can kipi kapalı: ${CAN_YERINE_PARA} para verir.` : t.aciklama;
                  return (
                    <li key={id}>
                      <div><strong>{t.ad}</strong>{h.iksirler[id] ? ` ×${h.iksirler[id]}` : ''}<small>{aciklama}</small><small className="ash-tezgah-girdi">{girdi}</small></div>
                      <button type="button" disabled={!var_} onClick={() => masa.hamle({ t: 'iksir', tarif: id })}>Karıştır</button>
                      {(BOLUM_IKSIRLERI.includes(id) || HARITA_IKSIRLERI.includes(id)) && ((h.hazir || []).includes(id) || (id === 'altinYonca' && h.altinSandik)
                        ? <span className="ash-tezgah-hazir">Etkin</span>
                        : h.iksirler[id] > 0 && <button type="button" onClick={() => masa.hamle({ t: 'iksirKullan', iksir: id })}>İç</button>)}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          <button type="button" className="ash-baglanti" onClick={() => setHikaye(SAHNELER[g.bitti || h.bitti.includes(HIKAYE_SONU_DURAK) ? 'son' : 'onsoz'])}>Hikâyeyi oku</button>
          <button type="button" className="ash-baglanti" onClick={() => setDefter(true)}>Macera Defteri</button>
          <button type="button" className="ash-baglanti" onClick={() => setBarinak(true)}>Barınak ve mektuplar</button>
        </aside>

        {hikaye && <AtesSuSahne key={hikaye.id} sahne={hikaye} onKapat={hikayeKapat} />}
      </div>
      {defter && <AtesSuDefter onKapat={() => setDefter(false)} />}
      {barinak && <AtesSuBarinak bitti={h.bitti} onKapat={() => setBarinak(false)} />}
    </div>
  );
}

/** Henüz görülmemiş sıradaki sahne: önsöz → (biten bölgelerin çıkışı) → bulunulan bölgenin girişi → son */
function siradakiSahne(g: AtesSuGorunum): Sahne | null {
  const gor = gorulenler(), h = g.harita;
  const aday: (Sahne | null)[] = [SAHNELER.onsoz];
  for (const b of BOLGELER) {
    const bitti = b.duraklar.every((d) => d.tur === 'yan' || h.bitti.includes(d.id));
    const icinde = b.duraklar.some((d) => d.id === h.durak);
    if (bitti || icinde) aday.push(bolgeSahnesi(b.id, 'giris'));
    // kamp ateşi: bölgenin ana duraklarının yarısı bitince
    const ana = b.duraklar.filter((d) => d.tur !== 'yan');
    if (ana.filter((d) => h.bitti.includes(d.id)).length * 2 >= ana.length && ana.length > 1) aday.push(kampSahnesi(b.id));
    // patron yenildi: arenası bitmişse sonuç sahnesi (bölge çıkışından önce)
    for (const d of b.duraklar) if (h.bitti.includes(d.id)) aday.push(yenikSahnesi(d.id));
    if (bitti) aday.push(bolgeSahnesi(b.id, 'cikis'));
    // son sahne asıl hikâye sırasında: hikâye sonu durağı bitince, sonraki bölgelerin sahnelerinden önce
    if (b.duraklar.some((d) => d.id === HIKAYE_SONU_DURAK) && h.bitti.includes(HIKAYE_SONU_DURAK)) aday.push(SAHNELER.son);
  }
  aday.push(durakSahnesi(h.durak));
  // ödül anları (masada kaçırıldıysa haritada gösterilir)
  if (DURAKLAR.some((d) => d.odul?.sandik && h.bitti.includes(d.id))) aday.push(SAHNELER['ilk-sandik']);
  if (h.parca > 0) aday.push(SAHNELER['ilk-parca']);
  if (h.envanter.yonca || h.yoncalar?.length) aday.push(SAHNELER['ilk-yonca']);
  if (Object.keys(h.envanter).some((m) => m !== 'yonca') || Object.keys(h.iksirler).length) aday.push(SAHNELER['ilk-tezgah']);
  return aday.find((s): s is Sahne => !!s && !gor.includes(s.id)) || null;
}

/** Hikâye kartındaki canlı Dr. Ducktor portresi (tuval; atesSuKarakterCiz) */
function DucktorPortre({ ifade }: { ifade: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const cs = getComputedStyle(document.documentElement), renk = (j: string) => (j.startsWith('--') ? cs.getPropertyValue(j).trim() || '#888' : j);
    const az = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const tur = (simdi: number) => {
      const w = c.clientWidth, h = c.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
      if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
      const x = c.getContext('2d');
      if (x && w) { x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h); yerlestir(x, KARAKTER_CIZ.ducktor, w / 2, h * 0.96, h * 0.9, { t: az ? 0 : simdi / 1000, renk, ifade }); }
      if (!az) raf = requestAnimationFrame(tur);
    };
    raf = requestAnimationFrame(tur);
    return () => cancelAnimationFrame(raf);
  }, [ifade]);
  return <canvas ref={ref} className="ash-prof" aria-hidden="true" />;
}
