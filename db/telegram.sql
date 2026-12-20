begin;
create table if not exists smm_wallet (
  owner text primary key, balance integer not null default 3, held integer not null default 0,
  check (balance >= held and held >= 0)
);
create table if not exists smm_channel (
  id uuid primary key, owner text not null references smm_wallet, brand smallint not null,
  chat text not null, title text not null, secret text not null, seller boolean not null,
  prices jsonb, unique(owner,brand,chat)
);
create table if not exists smm_job (
  id uuid primary key, channel uuid not null references smm_channel on delete cascade,
  due timestamptz not null, title text not null, payload jsonb,
  state text not null default 'queued', started timestamptz, message_id bigint,
  check ((state='sent') = (message_id is not null and message_id>0))
);
create index if not exists smm_due on smm_job(due) where state='queued';
create table if not exists smm_pass (
  channel uuid references smm_channel on delete cascade, person text not null,
  plan text not null, price bigint not null, expires timestamptz, link text,
  until_at timestamptz, approved boolean not null default false, primary key(channel,person)
);
alter table smm_wallet add column if not exists last_voice timestamptz;
commit;
