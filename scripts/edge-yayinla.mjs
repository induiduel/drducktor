// Edge Function'ı Supabase CLI ile yayınlar. Belirteç yalnız gizli/.env'den (SUPABASE_ACCESS_TOKEN) okunur.
import { execFileSync } from 'node:child_process';
if (!process.env.SUPABASE_ACCESS_TOKEN) { console.error('gizli/.env içinde SUPABASE_ACCESS_TOKEN yok.'); process.exit(1); }
execFileSync('npx', ['-y', 'supabase@2', 'functions', 'deploy', 'api', '--project-ref', 'ldqijclhyshqihihuqrj', '--no-verify-jwt', '--use-api'], { stdio: 'inherit' });
