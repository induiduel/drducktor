/** Postgres bağlantısı: Supabase Edge Function ortamı SUPABASE_DB_URL'i kendisi verir (gizli; koda yazılmaz). */
import postgres, { type Sql } from 'npm:postgres@3.4.5';
export const sql: Sql = postgres(Deno.env.get('SUPABASE_DB_URL')!, { prepare: false, max: 4, idle_timeout: 20 });
