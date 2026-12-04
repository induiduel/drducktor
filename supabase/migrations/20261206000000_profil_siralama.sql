-- Genişletilmiş profil (ad soyad, kullanıcı adı, e-posta, doğum yılı, avatar, gizlilik), engelleme ve sıralama dizinleri.
-- sunucu/profilEk.ts (SQLite) ile aynı model. Erişim yalnız Edge Function üzerinden; RLS açık, politika yok.
alter table hesap
  add column if not exists kullanici_adi text,
  add column if not exists soyad text not null default '',
  add column if not exists eposta text not null default '',
  add column if not exists dogum_yili integer,
  add column if not exists avatar text not null default 't0',
  add column if not exists gizlilik jsonb not null default '{}'::jsonb,
  add column if not exists istek_kim text not null default 'herkes',
  add column if not exists ebeveyn_onay boolean not null default false;

do $$ begin
  alter table hesap add constraint hesap_kadi_bicim check (kullanici_adi is null or kullanici_adi ~ '^[a-z0-9_]{3,20}$');
exception when duplicate_object then null; end $$;
do $$ begin
  alter table hesap add constraint hesap_istek_kim check (istek_kim in ('herkes', 'masa', 'kimse'));
exception when duplicate_object then null; end $$;
create unique index if not exists hesap_kadi on hesap(kullanici_adi) where kullanici_adi is not null;

-- Eski "istek kapalı" hesaplar yeni tercihte de kapalı kalsın
update hesap set istek_kim = 'kimse' where not istek_acik and istek_kim = 'herkes';

create table if not exists engel (
  uid text not null references hesap(uid) on delete cascade,
  hedef text not null references hesap(uid) on delete cascade,
  zaman bigint not null,
  primary key (uid, hedef)
);
create index if not exists engel_hedef on engel(hedef);

-- Sıralama sorguları (haftalık pencere)
create index if not exists mac_el_at on mac_el(at);
create index if not exists mac_baslangic on mac(baslangic);

alter table engel enable row level security;
revoke all on engel from anon, authenticated;
