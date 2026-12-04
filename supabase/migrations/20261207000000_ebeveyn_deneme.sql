-- Ebeveyn bağlama: yanlış kod denemeleri (kullanıcı başına ve site geneli sınır; Edge örnekleri arasında ortak)
create table if not exists public.ebeveyn_deneme (uid text not null, zaman bigint not null);
create index if not exists ebeveyn_deneme_zaman on public.ebeveyn_deneme (zaman);
create index if not exists ebeveyn_deneme_uid on public.ebeveyn_deneme (uid, zaman);
alter table public.ebeveyn_deneme enable row level security;
revoke all on public.ebeveyn_deneme from anon, authenticated;
