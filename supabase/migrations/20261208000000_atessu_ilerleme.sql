-- Ateş ve Su: hesaba kalıcı ilerleme (kişi başı bir satır). sunucu/depo.ts (SQLite) ile aynı model.
-- Yazan yalnız sunucudur (Edge Function, edge/depoPg.ts): masa el başında oturan hesapların kaydını okur, ilerleme
-- değiştikçe kaydı sunucu tarafında birleştirip yazar (src/services/masa/motor/atesSuIlerleme.ts). İstemci ilerleme bildirmez.
-- Erişim düzeni öbür tablolarla aynı: RLS AÇIK, politika YOK, anon/authenticated yetkisiz → tarayıcı bu tabloya hiç erişemez;
-- "kişi yalnız kendi satırı" kuralı Edge Function'da jetondan çözülen uid ile uygulanır (hesaplar Supabase Auth değil, hesap.uid).
-- Uzaktaki veritabanına ELLE uygulanır.

create table if not exists atessu_ilerleme (
  uid text primary key references hesap(uid) on delete cascade,
  ilerleme jsonb not null default '{}'::jsonb,
  guncel bigint not null
);

alter table atessu_ilerleme enable row level security;
revoke all on atessu_ilerleme from anon, authenticated;
