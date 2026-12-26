-- TidyStatement backend tables. All access goes through the edge function with the service key;
-- row level security is on with no policies, so the public key can read nothing.
create table if not exists orders (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  txn_id text unique not null,
  token text,
  payer_email text,
  gross numeric(10,2),
  fee numeric(10,2),
  currency text,
  status text,
  pending_reason text,
  country text,
  license_key text unique not null,
  verified text,
  revoked boolean not null default false
);
create index if not exists orders_token_idx on orders (token);
-- Polar orders: txn_id holds the Polar order ID.
alter table orders add column if not exists provider text not null default 'paypal';
alter table orders add column if not exists checkout_id text;
alter table orders add column if not exists invoice text;
alter table orders add column if not exists receipt text;
create index if not exists orders_checkout_idx on orders (checkout_id);

create table if not exists intents (
  token text primary key,
  created_at timestamptz not null default now(),
  src text
);

create table if not exists counters (
  day date not null default current_date,
  kind text not null,
  name text not null,
  n bigint not null default 0,
  primary key (day, kind, name)
);

create table if not exists messages (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  email text,
  body text,
  handled boolean not null default false
);

create table if not exists ipn_log (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  verified text,
  outcome text,
  txn_id text,
  status text,
  body text
);

alter table orders enable row level security;
alter table intents enable row level security;
alter table counters enable row level security;
alter table messages enable row level security;
alter table ipn_log enable row level security;

create or replace function bump(p_kind text, p_name text) returns void
language sql security definer set search_path = public as $$
  insert into counters (day, kind, name, n) values (current_date, p_kind, p_name, 1)
  on conflict (day, kind, name) do update set n = counters.n + 1;
$$;
revoke all on function bump(text, text) from public, anon, authenticated;
