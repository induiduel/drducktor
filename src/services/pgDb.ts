/**
 * Veritabanı köprüsü. PostgreSQL bağlantısı DATABASE_URL verilince açılır (pg paketi isteğe bağlı yüklenir);
 * yoksa oyunlar yalnız RAM'de çalışır (sunucu yeniden başlarsa odalar düşer, istatistik tutulmaz).
 */
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
let havuz: any = null;
export let pgHazir = false;

export async function pgBaslat(): Promise<boolean> {
  const url = process.env.DATABASE_URL;
  if (!url) return false;
  try {
    const { Pool } = require('pg');
    havuz = new Pool({ connectionString: url, max: 5 });
    await havuz.query('select 1');
    pgHazir = true;
    console.log('🗄️  [pg] PostgreSQL bağlı.');
  } catch (e: any) {
    console.warn('🗄️  [pg] Bağlanamadı, RAM kipinde sürülüyor:', e?.message || e);
  }
  return pgHazir;
}

export const pgDb = {
  async query(sql: string, params?: unknown[]): Promise<{ rows: any[]; rowCount: number }> {
    if (!havuz || !pgHazir) throw new Error('pg yok');
    return havuz.query(sql, params);
  },
};
