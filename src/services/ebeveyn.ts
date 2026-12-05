/** Ebeveyn denetimi ve yönetim paneli istemcisi. Sunucu: sunucu/ebeveyn.ts, sunucu/yonetim.ts, edge/*Pg.ts */
import { safeJsonFetch } from './api';

export interface EbeveynAyar { gunlukDk: 0 | 30 | 60 | 90 | 120; sohbet: boolean; yabanciMasa: boolean; kartOyunlari: boolean; geceKilidi: boolean }
export interface Cocuk { kimlik: string; ad: string; renk: string; bugunDk: number; hafta: number[]; ayar: EbeveynAyar }
export interface Kisi { kimlik: string; ad: string; renk: string }
export interface EbeveynDurum { cocuklar: Cocuk[]; ebeveynler: Kisi[]; benimAyarim: EbeveynAyar | null; bugunDk: number }

const post = <T>(yol: string, govde: unknown = {}) => safeJsonFetch<T>(yol, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) });

export const ebeveyn = {
  durum: () => safeJsonFetch<EbeveynDurum>('/api/ebeveyn'),
  kodUret: () => post<{ kod: string; bitis: number }>('/api/ebeveyn/kod'),
  bagla: (kod: string) => post<{ cocuk: Cocuk }>('/api/ebeveyn/bagla', { kod }),
  ayar: (kimlik: string, ayar: Partial<EbeveynAyar>) => post<{ ayar: EbeveynAyar }>('/api/ebeveyn/ayar', { kimlik, ayar }),
  coz: (kimlik: string) => post<{ ok: true }>('/api/ebeveyn/coz', { kimlik }),
  sure: () => post<{ bugunDk: number; ayar: EbeveynAyar | null }>('/api/ebeveyn/sure'),
};

export interface Ozet { kullanici: number; cevrimici: number; yeniBugun: number; aktifMasa: number; mesajBugun: number; son7: { gun: string; kayit: number; mesaj: number }[] }
export interface YKullanici { kimlik: string; ad: string; renk: string; olusturma: number; sonGorulme: number; engelli: boolean }
export interface YMasa { kod: string; tur: string; asama: string; oyuncular: string[]; guncel: number }
export interface Bayrak { ad: string; acik: boolean; aciklama: string }
export interface Kayit { kimlik: string; eylem: string; ayrinti: string; zaman: number }

export const yonetim = {
  ben: () => safeJsonFetch<{ yonetici: boolean }>('/api/yonetim/ben'),
  ozet: () => safeJsonFetch<Ozet>('/api/yonetim/ozet'),
  kullanicilar: (ara: string, sayfa: number) => safeJsonFetch<{ ogeler: YKullanici[]; toplam: number }>(`/api/yonetim/kullanicilar?ara=${encodeURIComponent(ara)}&sayfa=${sayfa}`),
  engelle: (kimlik: string, engelli: boolean) => post<{ ok: true }>('/api/yonetim/engelle', { kimlik, engelli }),
  masalar: () => safeJsonFetch<{ ogeler: YMasa[] }>('/api/yonetim/masalar'),
  bayraklar: () => safeJsonFetch<{ bayraklar: Bayrak[] }>('/api/yonetim/bayraklar'),
  bayrak: (ad: string, acik: boolean) => post<{ ok: true }>('/api/yonetim/bayrak', { ad, acik }),
  duyuru: (baslik: string, mesaj: string) => post<{ gonderilen: number }>('/api/yonetim/duyuru', { baslik, mesaj }),
  kayit: () => safeJsonFetch<{ ogeler: Kayit[] }>('/api/yonetim/kayit'),
};

/* ---------- genişletilmiş yönetim: izleme ve düzenleme (sunucu/izleme.ts, sunucu/yonetim.ts) ---------- */
export interface Sistem { calisma: number; node: string; cpu: number; yuk: number[]; cekirdek: number; bellek: { rss: number; yigin: number; yiginTop: number; sistemBos: number; sistemTop: number }; dongu: { ort: number; p99: number; max: number }; vt: number; ws: number; oda: number; atilan: number }
export interface Dakika { dk: number; n: number; hata: number; istemciHata: number; ort: number; p95: number; sayfa: number; lcp: number; ttfb: number }
export interface Olay { id: number; zaman: number; ad: string; tur: string; yol: string; ayrinti: string }
export interface Canli { olaylar: Olay[]; aktif: { oturum: string; ad: string; kimlik: string; yol: string; cihaz: string; sure: number; sayfa: number; son: number }[]; aktifSay: number; uyeSay: number; sayfalar: { yol: string; n: number }[]; sistem: Sistem; dakika: Dakika[] }
export interface Performans { sistem: Sistem; dakika: Dakika[]; yollar: { ad: string; n: number; hata: number; ort: number; p95: number; max: number; son: number }[]; hatalar: { zaman: number; yol: string; durum: number; ms: number }[]; web: { ornek: number; lcp: number; fcp: number; ttfb: number; yukleme: number; cls: number; sayfalar: { yol: string; n: number; lcp: number; ttfb: number }[] } }
export interface Etkinlik { ogeler: { id: number; zaman: number; tur: string; yol: string; ayrinti: string; ad: string | null; kimlik: string | null }[]; seri: { saat: number; sayfa: number; kisi: number }[]; encok: { yol: string; n: number }[]; turler: { tur: string; n: number }[]; tekil: { gun: number; hafta: number } }
export interface KullaniciAyrinti { kimlik: string; ad: string; renk: string; olusturma: number; sonGorulme: number; eposta: string; arkadasKodu: string; engelli: boolean; yonetici: boolean; arkadas: number; mesaj: number; bildirim: number; etkinlik: { tur: string; yol: string; ayrinti: string; zaman: number }[]; mesajlar: { id: number; metin: string; zaman: number }[] }
export interface YMesaj { id: number; metin: string; zaman: number; tur: string | null; grup: string | null; ad: string; kimlik: string }
export interface Ayar { ad: string; aciklama: string; uzun: number; secenek?: string[]; deger: string }

export const yonetimEk = {
  canli: (son: number) => safeJsonFetch<Canli>(`/api/yonetim/canli?son=${son}`),
  performans: () => safeJsonFetch<Performans>('/api/yonetim/performans'),
  etkinlik: (f: { tur?: string; kimlik?: string; once?: number }) => safeJsonFetch<Etkinlik>(`/api/yonetim/etkinlik?tur=${encodeURIComponent(f.tur || '')}&kimlik=${encodeURIComponent(f.kimlik || '')}&once=${f.once || 0}`),
  kullanici: (kimlik: string) => safeJsonFetch<KullaniciAyrinti>(`/api/yonetim/kullanici/${encodeURIComponent(kimlik)}`),
  adDegistir: (kimlik: string, ad: string) => post<{ ok: true; ad: string }>('/api/yonetim/kullanici/ad', { kimlik, ad }),
  kisiBildirim: (kimlik: string, baslik: string, mesaj: string) => post<{ ok: true }>('/api/yonetim/kullanici/bildirim', { kimlik, baslik, mesaj }),
  mesajlariSil: (kimlik: string) => post<{ silinen: number }>('/api/yonetim/kullanici/mesajlari-sil', { kimlik }),
  mesajlar: (ara: string) => safeJsonFetch<{ ogeler: YMesaj[] }>(`/api/yonetim/mesajlar?ara=${encodeURIComponent(ara)}`),
  mesajSil: (id: number) => post<{ ok: true }>('/api/yonetim/mesaj/sil', { id }),
  masaKapat: (kod: string) => post<{ ok: true }>('/api/yonetim/masa/kapat', { kod }),
  ayarlar: () => safeJsonFetch<{ ayarlar: Ayar[] }>('/api/yonetim/ayarlar'),
  ayar: (ad: string, deger: string) => post<{ ok: true; deger: string }>('/api/yonetim/ayar', { ad, deger }),
  siteAyar: () => safeJsonFetch<Record<string, string>>('/api/site-ayar'),
};
