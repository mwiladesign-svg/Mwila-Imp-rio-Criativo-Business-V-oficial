-- ============================================================
-- MWILA IMPÉRIO CRIATIVO BUSINESS — Esquema Supabase
-- Corre este ficheiro inteiro no SQL Editor do teu projeto Supabase
-- (Supabase Dashboard → SQL Editor → New query → colar → Run)
-- ============================================================

create extension if not exists "uuid-ossp";

-- ---------- EMPRESAS (multi-tenant: cada empresa só vê os seus dados) ----------
create table if not exists companies (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  nif text,
  created_at timestamptz not null default now()
);

-- ---------- PERFIS (liga cada utilizador Supabase Auth à sua empresa) ----------
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  full_name text,
  role text not null default 'admin',
  phone text,
  created_at timestamptz not null default now()
);

-- ---------- CLIENTES ----------
create table if not exists clients (
  id uuid primary key default uuid_generate_v4(),
  company_id uuid not null references companies(id) on delete cascade,
  name text not null,
  company text default '—',
  phone text default '—',
  email text default '—',
  nif text default '—',
  address text default '—',
  notes text default '',
  status text not null default 'ativo' check (status in ('ativo','atraso','inativo')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- PROJETOS ----------
create table if not exists projects (
  id uuid primary key default uuid_generate_v4(),
  company_id uuid not null references companies(id) on delete cascade,
  client_id uuid references clients(id) on delete set null,
  name text not null,
  description text default '',
  value numeric(14,2) not null default 0,
  status text not null default 'Novo' check (status in ('Novo','Em Produção','Em Revisão','Aguardando Cliente','Concluído','Cancelado')),
  start_date date,
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- PAGAMENTOS ----------
create table if not exists payments (
  id uuid primary key default uuid_generate_v4(),
  company_id uuid not null references companies(id) on delete cascade,
  client_id uuid references clients(id) on delete cascade,
  project_id uuid references projects(id) on delete set null,
  amount numeric(14,2) not null,
  method text not null default 'Transferência',
  status text not null default 'ok' check (status in ('ok','bad')),
  paid_at date not null default current_date,
  created_at timestamptz not null default now()
);

create index if not exists idx_clients_company on clients(company_id);
create index if not exists idx_projects_company on projects(company_id);
create index if not exists idx_projects_client on projects(client_id);
create index if not exists idx_payments_company on payments(company_id);
create index if not exists idx_payments_client on payments(client_id);

-- ============================================================
-- ROW LEVEL SECURITY — cada empresa só acede aos seus próprios dados
-- ============================================================
alter table companies enable row level security;
alter table profiles enable row level security;
alter table clients enable row level security;
alter table projects enable row level security;
alter table payments enable row level security;

create or replace function current_company_id()
returns uuid
language sql
security definer
stable
as $$
  select company_id from profiles where id = auth.uid();
$$;

create policy "ver a própria empresa" on companies
  for select using (id = current_company_id());

create policy "ver o próprio perfil" on profiles
  for select using (id = auth.uid());
create policy "actualizar o próprio perfil" on profiles
  for update using (id = auth.uid());

create policy "clientes da própria empresa - select" on clients
  for select using (company_id = current_company_id());
create policy "clientes da própria empresa - insert" on clients
  for insert with check (company_id = current_company_id());
create policy "clientes da própria empresa - update" on clients
  for update using (company_id = current_company_id());
create policy "clientes da própria empresa - delete" on clients
  for delete using (company_id = current_company_id());

create policy "projetos da própria empresa - select" on projects
  for select using (company_id = current_company_id());
create policy "projetos da própria empresa - insert" on projects
  for insert with check (company_id = current_company_id());
create policy "projetos da própria empresa - update" on projects
  for update using (company_id = current_company_id());
create policy "projetos da própria empresa - delete" on projects
  for delete using (company_id = current_company_id());

create policy "pagamentos da própria empresa - select" on payments
  for select using (company_id = current_company_id());
create policy "pagamentos da própria empresa - insert" on payments
  for insert with check (company_id = current_company_id());
create policy "pagamentos da própria empresa - update" on payments
  for update using (company_id = current_company_id());
create policy "pagamentos da própria empresa - delete" on payments
  for delete using (company_id = current_company_id());

-- ============================================================
-- AUTO-PROVISIONAMENTO: quando alguém regista uma conta nova,
-- cria automaticamente a empresa + o perfil, usando os metadados
-- enviados no signUp (company_name, full_name).
-- ============================================================
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_company_id uuid;
begin
  insert into companies (name, nif)
  values (
    coalesce(new.raw_user_meta_data->>'company_name', 'Minha Empresa'),
    new.raw_user_meta_data->>'company_nif'
  )
  returning id into new_company_id;

  insert into profiles (id, company_id, full_name, phone)
  values (
    new.id,
    new_company_id,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'phone'
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ============================================================
-- Fim. Depois de correres isto, vai a Project Settings → API
-- e copia o "Project URL" e a "anon public key" para o db.js
-- ============================================================
