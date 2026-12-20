begin;
create table if not exists smm_seller (
 account text primary key,
 owner text not null references smm_wallet,
 brand smallint not null check (brand in (0,1)),
 enabled boolean not null default false,
 replies jsonb not null,
 bot_name text,
 bot_secret text,
 hook_hash text unique,
 check ((account like 'tg:%') = (bot_secret is not null and hook_hash is not null))
);
alter table smm_seller enable row level security;
create unique index if not exists smm_one_bot_per_brand on smm_seller(owner,brand) where account like 'tg:%';
commit;
