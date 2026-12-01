create extension if not exists pgcrypto;
create table users(id uuid primary key default gen_random_uuid(), name text not null, phone text not null,
  email text unique not null, password_hash text not null, role text not null default 'customer' check(role in('customer','business')),
  created_at timestamptz default now());
create table businesses(id uuid primary key default gen_random_uuid(), owner_id uuid unique references users(id) on delete cascade,
  name text not null, kind text, location text, products_sold text, setup jsonb default '{}', created_at timestamptz default now());
create table media(id uuid primary key default gen_random_uuid(), path text unique not null, kind text check(kind in('image','video','poster')), created_at timestamptz default now());
create table products(id uuid primary key default gen_random_uuid(), slug text unique not null, name text not null,
  category text not null check(category in('livestock','processed','make','finished')), description text,
  price numeric(10,2), unit text default 'each', bg_color text default '#2f4a2a',
  image_path text, video_path text, poster_path text, business_id uuid references businesses(id),
  available boolean default true, created_at timestamptz default now());
create table orders(id uuid primary key default gen_random_uuid(), buyer_id uuid references users(id), buyer_name text, buyer_phone text, buyer_email text,
  items jsonb not null, total numeric(12,2) not null, bank text, status text default 'pending' check(status in('pending','awaiting_bank','paid','failed')),
  gateway_ref text, created_at timestamptz default now());
create table receipts(id uuid primary key default gen_random_uuid(), business_id uuid references businesses(id), period text not null,
  gross numeric(12,2) not null, fee numeric(12,2) not null, net numeric(12,2) not null, lines jsonb, code text unique not null,
  created_at timestamptz default now(), unique(business_id,period));
create table posts(id uuid primary key default gen_random_uuid(), business_id uuid references businesses(id) on delete cascade, body text not null, created_at timestamptz default now());
create table support_tickets(id uuid primary key default gen_random_uuid(), name text, email text, message text not null, created_at timestamptz default now());
-- All access goes through the Express server with the service key. Block direct anon access:
alter table users enable row level security; alter table businesses enable row level security; alter table media enable row level security;
alter table products enable row level security; alter table orders enable row level security; alter table receipts enable row level security;
alter table posts enable row level security; alter table support_tickets enable row level security;
-- Storage: create a PUBLIC bucket named "media" (Storage > New bucket).
