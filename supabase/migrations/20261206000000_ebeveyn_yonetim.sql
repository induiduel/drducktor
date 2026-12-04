-- Ebeveyn denetimi ve yönetim paneli (sunucu/ebeveyn.ts, sunucu/yonetim.ts ile aynı model).
-- Erişim yalnız Edge Function (service role) üzerinden; RLS açık, politika yok.
create table if not exists ebeveyn_bag (
  ebeveyn text not null references hesap(uid) on delete cascade,
  cocuk text not null references hesap(uid) on delete cascade,
  zaman bigint not null,
  primary key (ebeveyn, cocuk)
);
create index if not exists ebeveyn_bag_cocuk on ebeveyn_bag(cocuk);
create table if not exists ebeveyn_ayar (   -- çocuk başına tek ayar (bağlı ebeveynlerin hepsi düzenler)
  cocuk text primary key references hesap(uid) on delete cascade,
  ayar jsonb not null,
  guncel bigint not null
);
create table if not exists ebeveyn_kod (    -- çocuğun ürettiği 6 haneli bağlama kodu (10 dk; çocuk başına bir tane)
  cocuk text primary key references hesap(uid) on delete cascade,
  kod text not null unique,
  bitis bigint not null
);
create table if not exists oyun_sure (      -- günlük oyun süresi (gün: Europe/Istanbul, 'YYYY-MM-DD'; 14 gün tutulur)
  uid text not null references hesap(uid) on delete cascade,
  gun text not null,
  dk integer not null default 0,
  son bigint not null default 0,
  primary key (uid, gun)
);
create table if not exists hesap_engel (
  uid text primary key references hesap(uid) on delete cascade,
  zaman bigint not null
);
create table if not exists site_bayrak (    -- KAPALI_BAYRAKLAR ortam değişkenini ezer
  ad text primary key,
  acik boolean not null,
  guncel bigint not null
);
create table if not exists yonetim_kayit (
  id bigserial primary key,
  kimlik text not null,                    -- yöneticinin genel kimliği
  eylem text not null,
  ayrinti text not null,
  zaman bigint not null
);
create index if not exists hesap_son_gorulme on hesap(son_gorulme desc);
create index if not exists hesap_olusturma on hesap(olusturma);

do $$ declare t text; begin
  foreach t in array array['ebeveyn_bag','ebeveyn_ayar','ebeveyn_kod','oyun_sure','hesap_engel','site_bayrak','yonetim_kayit'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated', t);
  end loop;
end $$;
