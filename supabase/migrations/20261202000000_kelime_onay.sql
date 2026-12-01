-- Öğrenen sözlük: Kelime Zinciri'nde sözlükte olmayan kelimelerin oylama sonuçları.
-- Yeterince kabul gören kelime (kabul ≥ 3 ve kabul ≥ 2 × red) sunucu tarafından sözlüğe katılır.
create table if not exists public.kelime_onay (
  kelime text primary key,
  kabul integer not null default 0,
  red integer not null default 0,
  guncel bigint not null
);
alter table public.kelime_onay enable row level security;
-- Politika yok: yalnız sunucu (service_role) okur ve yazar.
