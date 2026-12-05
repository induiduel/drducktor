/** UNO kart örneği (kurallar, lobi, mod seçici). kabukOrtak'tan ayrı: kart çizimleri ilk açılış paketine girmesin. */
import type { UnoKart, UnoYuz } from '../../services/masa/tipler';
import { HataSiniri } from './kabukOrtak';
import { KartGorsel } from './uno/Kart';

/** `yuz`: bayraklı kart (Flip koyu yüz, Flex, yalancı…) çizmek için; verilirse renk/deger yok sayılır */
export function KartOrnek({ renk, deger, tema = 'klasik', boy = 46, kapali, yuz }: { renk?: UnoKart['renk']; deger?: UnoKart['deger']; tema?: string; boy?: number; kapali?: boolean; yuz?: UnoYuz }) {
  const kart: UnoKart | undefined = yuz ? { id: -1, ...yuz } : deger ? { id: -1, renk: renk ?? null, deger } : undefined;
  return (
    <HataSiniri yedek={<span className="mk-kart-yedek" style={{ width: boy, height: boy * 1.5 }}>{deger || ''}</span>}>
      <KartGorsel kart={kart} tema={tema} boy={boy} kapali={kapali} />
    </HataSiniri>
  );
}
