import { useEffect } from 'react';
import MasaView from './components/masa/MasaView';
import UstCubuk from './hesap/UstCubuk';
import Kabuk from './kabuk/Kabuk';
import { HataSiniri } from './components/masa/kabukOrtak';
import { hesapBaslat } from './hesap/depo';
import './styles/hesap.css';

export default function App() {
  useEffect(() => { hesapBaslat(); }, []);
  return (
    <Kabuk ust={<UstCubuk />}>
      <HataSiniri yedek={(sifirla) => (
        <div className="a-kart" role="alert" style={{ maxWidth: 480, margin: '40px auto', textAlign: 'center' }}>
          <b>Bir şeyler ters gitti.</b>
          <p style={{ color: 'var(--a-yazi-2)' }}>Masan sunucuda güvende; yeniden denediğinde kaldığın yerden devam edersin.</p>
          <button type="button" className="a-dugme is-ana" onClick={sifirla}>Yeniden dene</button>{' '}
          <button type="button" className="a-dugme" onClick={() => location.reload()}>Sayfayı yenile</button>
        </div>
      )}><MasaView /></HataSiniri>
    </Kabuk>
  );
}
