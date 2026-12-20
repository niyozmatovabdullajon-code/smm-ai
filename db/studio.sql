begin;
alter table smm_wallet add column if not exists plan text not null default 'start';
alter table smm_wallet add column if not exists expires timestamptz;
create table if not exists smm_receipt(
 id uuid primary key default gen_random_uuid(),owner text not null references smm_wallet,
 plan text not null,amount integer not null,credits integer not null,proof text,
 state text not null default 'pending' check(state in ('pending','approved','rejected')),
 created timestamptz not null default now(),reviewed timestamptz
);
create unique index if not exists smm_pending on smm_receipt(owner) where state='pending';
create table if not exists smm_admin_attempt(bucket text primary key,started timestamptz not null default now(), attempts int not null);
create table if not exists smm_lead(
 account text, person text, name text not null, stage text not null default 'Yangi'
 check(stage in ('Yangi','Muzokara','Sotildi')),primary key(account,person));
create table if not exists smm_inbox(
 account text,event text,person text not null,source text not null,body text not null,
 keyword text,reply text,state text not null default 'new',created timestamptz not null default now(),
 primary key(account,event),foreign key(account,person) references smm_lead);
create index if not exists smm_inbox_time on smm_inbox(account,created desc);
alter table smm_inbox enable row level security;
alter table smm_lead enable row level security;
alter table smm_receipt enable row level security;
alter table smm_admin_attempt enable row level security;
alter table smm_wallet enable row level security;
create table if not exists smm_admin_session(token text primary key,expires timestamptz not null);
alter table smm_admin_session enable row level security;
commit;
