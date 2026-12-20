begin;
create table if not exists smm_recovery (
  owner text primary key references smm_wallet(owner) on delete cascade,
  phone_key text unique not null,
  suffix text not null,
  salt text not null,
  verifier text not null,
  created_at timestamptz not null default now()
);
create table if not exists smm_device (
  session_hash text primary key,
  owner text not null references smm_recovery(owner) on delete cascade,
  expires_at timestamptz not null
);
create index if not exists smm_device_expiry on smm_device(expires_at);
create table if not exists smm_attempt (
  bucket text primary key, attempts integer not null, until_at timestamptz not null
);
create index if not exists smm_attempt_expiry on smm_attempt(until_at);
create table if not exists smm_brand (
  owner text references smm_wallet(owner) on delete cascade,
  slot smallint check(slot in (0,1)),
  profile jsonb not null,
  primary key(owner,slot)
);
alter table smm_recovery enable row level security;
alter table smm_device enable row level security;
alter table smm_attempt enable row level security;
alter table smm_brand enable row level security;
revoke all on smm_recovery, smm_device, smm_attempt, smm_brand from public;
commit;
