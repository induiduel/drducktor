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
