begin;
create table if not exists smm_campaign(
 id uuid primary key default gen_random_uuid(),
 account text not null references smm_seller(account),
 channel uuid not null references smm_channel(id) on delete restrict,
 kind text not null check(kind in ('gift','ref','web','vip')),
 paused boolean not null default false, title text not null, config jsonb not null, pdf bytea, created timestamptz not null default now()
);
create index if not exists smm_campaign_channel on smm_campaign(channel,created desc);
create table if not exists smm_gate(
 campaign uuid not null references smm_campaign, person text not null, payload text not null,
 expires timestamptz not null default now()+interval '1 day',primary key(campaign,person)
);
alter table smm_gate enable row level security;
create table if not exists smm_participant(
 id uuid primary key default gen_random_uuid(),
 campaign uuid not null references smm_campaign,
 person text not null, inviter uuid references smm_participant,
 binding uuid unique default gen_random_uuid(), wallet text references smm_wallet, unique(campaign,wallet),
 points int not null default 0, coupon uuid unique, redeemed boolean not null default false,
 unique(campaign,person)
);
create table if not exists smm_vip_order(
 id uuid primary key default gen_random_uuid(), campaign uuid not null references smm_campaign,
 person text not null, prompt bigint not null, receipt text, photo boolean, event bigint,
 state text not null default 'waiting' check(state in ('waiting','review','approved','rejected')),
 created timestamptz default now(), unique(campaign,person,prompt),unique(campaign,person,event)
);
create table if not exists smm_vip_access(
 account text not null references smm_seller, chat text not null, person text not null,
 campaign uuid not null references smm_campaign, expires timestamptz not null,
 invite text, stage text not null default 'active', primary key(account,chat,person)
);
create table if not exists smm_dispatch(
 id bigint generated always as identity primary key, campaign uuid not null references smm_campaign,
 person text not null, task text not null, due timestamptz not null, deadline timestamptz,
 done boolean not null default false, attempts int not null default 0, unique(campaign,person,task)
);
create index if not exists smm_dispatch_due on smm_dispatch(due) where not done;
alter table smm_campaign enable row level security;
alter table smm_participant enable row level security;
alter table smm_dispatch enable row level security;
alter table smm_vip_order enable row level security;
alter table smm_vip_access enable row level security;
commit;
