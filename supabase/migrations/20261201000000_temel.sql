-- drducktor — temel şema. Bütün tablolarda RLS AÇIK ve HİÇ politika yok: tarayıcı (anon) tablolara erişemez;
-- yalnız Edge Function (service role / doğrudan bağlantı) okur-yazar. Gizli imza anahtarı veritabanında üretilir.

create extension if not exists pgcrypto;

-- Sunucu gizlileri (yalnız sunucu tarafı okur)
create table if not exists gizli_ayar (ad text primary key, deger text not null);
insert into gizli_ayar (ad, deger) values ('jeton_anahtari', encode(gen_random_bytes(48), 'base64')) on conflict (ad) do nothing;

-- Hesaplar, arkadaşlık, bildirim (sunucu/hesap.ts ile aynı model)
create table if not exists hesap (
  uid text primary key, kimlik text not null unique, ad text not null, renk text not null default '#e8b04a',
  arkadas_kodu text not null unique, anahtar_ozet text unique, ayarlar jsonb not null default '{}'::jsonb,
  istek_acik boolean not null default true, olusturma bigint not null, son_gorulme bigint not null
);
create table if not exists arkadas (
  a text not null references hesap(uid) on delete cascade, b text not null references hesap(uid) on delete cascade,
  gonderen text not null, durum text not null check (durum in ('istek', 'kabul')), zaman bigint not null, primary key (a, b)
);
create index if not exists arkadas_b on arkadas(b);
create table if not exists bildirim (
  id bigserial primary key, uid text not null references hesap(uid) on delete cascade,
  tur text not null, baslik text not null, mesaj text not null, baglanti text, anahtar text,
  zaman bigint not null, okundu boolean not null default false
);
create index if not exists bildirim_uid on bildirim(uid, okundu);
create unique index if not exists bildirim_anahtar on bildirim(uid, anahtar) where anahtar is not null;

-- Masalar ve kayıt (sunucu/depo.ts ile aynı model)
create table if not exists masa_oda (kod text primary key, veri jsonb not null, asama text not null, guncel bigint not null, surum integer not null default 0);
create table if not exists mac (
  id text primary key, kod text not null, tur text not null, ayar jsonb not null, oyuncular jsonb not null,
  baslangic bigint not null, guncel bigint not null, bitis bigint, el_sayisi integer not null default 0, skor jsonb not null default '{}'::jsonb
);
create table if not exists mac_uye (mac_id text not null references mac(id) on delete cascade, uid text not null, primary key (mac_id, uid));
create index if not exists mac_uye_uid on mac_uye(uid);
create table if not exists mac_el (
  id bigserial primary key, mac_id text not null references mac(id) on delete cascade, kod text not null, tur text not null,
  el_no integer not null, neden text not null, kazananlar jsonb not null, at bigint not null
);
create index if not exists mac_el_mac on mac_el(mac_id);
create table if not exists mac_el_oyuncu (
  el_id bigint not null references mac_el(id) on delete cascade, uid text, kimlik text not null, ad text not null, bot boolean not null,
  takim text, puan integer not null, kalan integer not null, ceza integer not null, kazandi boolean not null, aciklama text
);
create index if not exists mac_el_oyuncu_uid on mac_el_oyuncu(uid);
create index if not exists mac_el_oyuncu_el on mac_el_oyuncu(el_id);
create table if not exists mac_hamle (
  mac_id text not null, el_no integer not null, sira integer not null, kimlik text not null, hamle jsonb not null, olaylar jsonb not null, z bigint not null,
  primary key (mac_id, el_no, sira)
);

-- RLS: açık, politika yok → anon/authenticated hiçbir satırı göremez
do $$ declare t text; begin
  foreach t in array array['gizli_ayar','hesap','arkadas','bildirim','masa_oda','mac','mac_uye','mac_el','mac_el_oyuncu','mac_hamle'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated', t);
  end loop;
end $$;
