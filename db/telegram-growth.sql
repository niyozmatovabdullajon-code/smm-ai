begin;
alter table smm_channel add column if not exists next_sample timestamptz not null default now();
alter table smm_seller add column if not exists alert_chat text;
alter table smm_seller add column if not exists alert_code text;
alter table smm_seller add column if not exists alert_until timestamptz;
create table if not exists smm_knowledge (
 owner text references smm_wallet, brand smallint check(brand in (0,1)),
 facts jsonb not null, ai boolean not null default false, comments boolean not null default false,
 primary key(owner,brand)
);
create table if not exists smm_series (
 id uuid primary key, channel uuid not null references smm_channel on delete cascade,
 items jsonb not null check(jsonb_array_length(items) between 1 and 30),
 minutes int not null check(minutes in (3,5,30)),
 paused boolean not null default false, sent int not null default 0,
 created timestamptz not null default now(), finished timestamptz
);
create unique index if not exists smm_series_active on smm_series(channel) where finished is null;
alter table smm_job add column if not exists series uuid references smm_series on delete cascade;
alter table smm_job add column if not exists ordinal int;
alter table smm_job add column if not exists category text;
alter table smm_job add column if not exists sent_at timestamptz;
alter table smm_job add column if not exists ad_bot text;
alter table smm_job add column if not exists views int check(views>=0);
alter table smm_job add column if not exists forwards int check(forwards>=0);
alter table smm_job add column if not exists joined int check(joined>=0);
alter table smm_job add column if not exists measured_at timestamptz;
create unique index if not exists smm_once on smm_job(series,ordinal);
create index if not exists smm_history on smm_job(channel,sent_at desc);
create table if not exists smm_audience (
 channel uuid references smm_channel on delete cascade, sampled timestamptz not null default now(),
 members int not null check(members>=0), primary key(channel,sampled)
);
create table if not exists smm_ad_lead (
 account text,person text, job uuid not null references smm_job on delete cascade,
 interested timestamptz not null default now(),ready timestamptz,notified boolean not null default false,
 primary key(account,person,job),foreign key(account,person) references smm_lead on delete cascade
);
create table if not exists smm_comment (
 account text, event text, primary key(account,event), created timestamptz not null default now()
);
alter table smm_knowledge enable row level security;
alter table smm_series enable row level security;
alter table smm_audience enable row level security;
alter table smm_ad_lead enable row level security;
alter table smm_comment enable row level security;
alter table smm_job enable row level security;
alter table smm_channel enable row level security;
revoke all on smm_knowledge,smm_series,smm_audience,smm_ad_lead,smm_comment from public;

-- Only one question is queued. Advance in the same transaction as the wallet settlement.
create or replace function smm_job_progress() returns trigger language plpgsql as $$
declare batch smm_series%rowtype; item jsonb;
begin
 if tg_op='INSERT' then
   new.category:=coalesce(new.category,new.payload->>'kind');
   return new;
 end if;
 if new.state=old.state then return new; end if;
 if new.state='sent' then new.sent_at:=clock_timestamp(); end if;
 if new.series is null then return new; end if;
 if new.state in ('failed','empty','unknown') then
   update smm_series set paused=true where id=new.series;
   new.payload:=old.payload;
 elsif new.state='sent' then
   update smm_series set sent=sent+1,
    finished=case when new.ordinal=jsonb_array_length(items) then now() end
    where id=new.series returning * into batch;
   if batch.finished is null then
    item:=batch.items->new.ordinal;
    insert into smm_job(id,channel,series,ordinal,title,payload,due)
    values(gen_random_uuid(),batch.channel,batch.id,new.ordinal+1,left(item->>'text',80),item,
    new.sent_at+make_interval(mins=>batch.minutes));
   end if;
 end if;
 return new;
end $$;
drop trigger if exists smm_progress on smm_job;
create trigger smm_progress before insert or update of state on smm_job
 for each row execute function smm_job_progress();
commit;
