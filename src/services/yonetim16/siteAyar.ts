/** Site bayrakları (özellik aç/kapa). Şimdilik ortam değişkeninden: KAPALI_BAYRAKLAR=oyun_masa,... */
const kapali = new Set(String(process.env.KAPALI_BAYRAKLAR || '').split(',').map((s) => s.trim()).filter(Boolean));
export const bayrakAcik = (ad: string) => !kapali.has(ad);
