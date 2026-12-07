/**
 * Mekanizma kayıt dizini — bu dosya bir kez içe aktarılınca bütün mekanizmalar kendini kaydeder.
 * Sıra = çalışma sırası (World her adımda bu sırayla çağırır). Bağımlılık yok; her dosya bağımsız.
 */
import './akinti';
import './gelgit';
import './buz';
import './egikGuverte';
import './koruk';
import './kukurt';
import './dusenKaya';
import './kemikKopru';
import './fenerBaligi';
import './havaKabarcigi';
import './golgeBulutu';
import './donenSalon';
import './lavSurfu';
import './isinlanma';
import './boru';
import './miktaris';
import './sarmasik';
import './vagon';
import './kirilganBulut';
// klasik Ateş ve Su ek paketi
import './diken';
import './testere';
import './yay';
import './bant';
import './vantilator';
import './musluk';
import './taskin';
import './isik';

export { mekanikleriKur, mekanikHedefleri, mekanikler, mekanikBul, mekanikKaydet, type Mekanik, type MekanikBaglam, type KuruluMekanik } from './motor';
