import { useEffect } from 'react';
import MasaView from './components/masa/MasaView';
import UstCubuk from './hesap/UstCubuk';
import { HataSiniri } from './components/masa/kabukOrtak';
import { hesapBaslat } from './hesap/depo';
import './styles/hesap.css';

export default function App() {
  useEffect(() => { hesapBaslat(); }, []);
  return (
    <div className="site">
      <UstCubuk />
      <main className="site-icerik">
        <HataSiniri yedek={(sifirla) => (
          <div className="vt-kutu" role="alert" style={{ maxWidth: 480, margin: '40px auto', textAlign: 'center' }}>
            <b>Bir şeyler ters gitti.</b>
            <p style={{ color: 'var(--yazi-2)' }}>Masan sunucuda güvende; yeniden denediğinde kaldığın yerden devam edersin.</p>
            <button type="button" className="vt-dugme is-ana is-ince" onClick={sifirla}>Yeniden dene</button>{' '}
            <button type="button" className="vt-dugme is-ince" onClick={() => location.reload()}>Sayfayı yenile</button>
          </div>
        )}><MasaView /></HataSiniri>
      </main>
    </div>
  );
}
