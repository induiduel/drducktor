/** Ayarlar'da aile ve yönetim girişleri (telefonda yan menü yok; bu sayfalara buradan gidilir). */
import { ChevronRight, Shield, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { yonetim } from '../services/ebeveyn';
import { adr, bagTikla } from '../vitrin/yol';

/** Ayarlar'ın en üstünde, yalnız yöneticiye görünen Yönetim bölümü */
export function YonetimBaglantisi() {
  const [yonetici, setYonetici] = useState(false);
  useEffect(() => { void yonetim.ben().then((r) => setYonetici(!!(r.ok && r.data?.yonetici))); }, []);
  if (!yonetici) return null;
  return (
    <section className="vt-bolum">
      <h2 className="vt-baslik">Yönetim</h2>
      <div className="a-kart" style={{ padding: '4px 16px' }}>
        <a className="a-satir" href={adr('/yonetim')} onClick={bagTikla} style={{ color: 'inherit', textDecoration: 'none' }}>
          <Shield size={22} aria-hidden="true" /><span className="a-esnek"><b>Yönetim paneli</b><br /><small style={{ color: 'var(--a-yazi-3)' }}>Kullanıcılar, masalar, site bayrakları</small></span><ChevronRight size={20} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}

export function AileBaglantilari() {
  return (
    <section className="vt-bolum">
      <h2 className="vt-baslik">Aile</h2>
      <div className="a-kart" style={{ padding: '4px 16px' }}>
        <a className="a-satir" href={adr('/ebeveyn')} onClick={bagTikla} style={{ color: 'inherit', textDecoration: 'none' }}>
          <ShieldCheck size={22} aria-hidden="true" /><span className="a-esnek"><b>Ebeveyn paneli</b><br /><small style={{ color: 'var(--a-yazi-3)' }}>Çocuğunun süresini ve izinlerini yönet ya da ebeveynine bağlan</small></span><ChevronRight size={20} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
