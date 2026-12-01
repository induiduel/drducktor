-- Öğrenen sözlük: Kelime Zinciri'nde sözlükte olmayan kelimelere verilen oylar, kişi başına bir satır.
-- En az 3 kişi kabul etmiş ve kabul ≥ 2 × red ise sunucu kelimeyi sözlüğe katar.
drop table if exists public.kelime_onay;
create table if not exists public.kelime_oy (
  kelime text not null,
  kimlik text not null,
  kabul boolean not null,
  guncel bigint not null,
  primary key (kelime, kimlik)
);
alter table public.kelime_oy enable row level security;
-- Politika yok: yalnız sunucu (service_role) okur ve yazar.
