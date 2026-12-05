/** Kayıtlı masaya sessizce oturma: masa yoksa/dolu ise MasaView hata göstermeden yedeği çalıştırır (ör. Ateş ve Su: yeni masa) */
import { masa } from '../../services/masa/istemci';

let yedek: (() => void) | null = null;
export function katilYoksaKur(kod: string, yedekKur: () => void) { yedek = yedekKur; masa.katil(kod); }
/** Bekleyen yedeği alır ve temizler */
export function yedekAl() { const f = yedek; yedek = null; return f; }
/** Masadan kendi isteğiyle çıkış zamanı: oyun sayfası hemen kendiliğinden yeniden açmasın */
export const CIKIS_KEY = 'masa_cikis_zaman';
