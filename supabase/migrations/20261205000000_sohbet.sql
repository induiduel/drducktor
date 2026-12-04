-- Arkadaş sohbeti ve gruplar (oyun dışı). Erişim yalnız Edge Function (service role) üzerinden; RLS açık, politika yok.
create table if not exists sohbet (
  id text primary key,
  tur text not null check (tur in ('kisi', 'grup')),
  ad text,
  renk text,
  ikili text unique,               -- kisi sohbetinde 'uidA:uidB' (sıralı); aynı çift için tek sohbet
  kurucu text references hesap(uid) on delete set null,
  olusturma bigint not null,
  guncel bigint not null
);
create table if not exists sohbet_uye (
  sohbet_id text not null references sohbet(id) on delete cascade,
  uid text not null references hesap(uid) on delete cascade,
  okundu bigint not null default 0,  -- son okunan mesajın zamanı
  primary key (sohbet_id, uid)
);
create index if not exists sohbet_uye_uid on sohbet_uye(uid);
create table if not exists sohbet_mesaj (
  id bigserial primary key,
  sohbet_id text not null references sohbet(id) on delete cascade,
  uid text not null references hesap(uid) on delete cascade,
  metin text not null check (char_length(metin) between 1 and 1000),
  zaman bigint not null
);
create index if not exists sohbet_mesaj_sohbet on sohbet_mesaj(sohbet_id, zaman desc);

do $$ declare t text; begin
  foreach t in array array['sohbet','sohbet_uye','sohbet_mesaj'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated', t);
  end loop;
end $$;
