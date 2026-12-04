/** İlk açılış girişi görüldü mü (cihaz başına). Var olan profili olan kullanıcıyı da bir kez karşılar. */
const ANAHTAR = 'giris-tamam';
export const girisGerekli = () => { try { return !localStorage.getItem(ANAHTAR); } catch { return false; } };
export const girisTamam = () => { try { localStorage.setItem(ANAHTAR, '1'); } catch { /* gizli sekme */ } };
