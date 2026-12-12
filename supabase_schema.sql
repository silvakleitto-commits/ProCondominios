-- ============================================================================
-- CondoGest - Schema Completo para Supabase (PostgreSQL)
-- Execute este script no SQL Editor do seu projeto Supabase.
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Perfis de Síndicos / Gestores (vinculados ao auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  cpf text not null unique,
  email text not null,
  phone text default '',
  role text not null default 'admin',
  created_at timestamptz not null default now()
);

-- 2. Condomínios cadastrados pelo Síndico
create table if not exists public.condos (
  id text primary key,
  syndic_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  city text default '',
  address text default '',
  units integer not null default 0,
  syndic text default '',
  status text not null default 'Ativo',
  conformity numeric not null default 100,
  created_at timestamptz not null default now()
);

-- 3. Condôminos / Moradores cadastrados pelo Síndico
create table if not exists public.residents (
  id text primary key,
  syndic_id uuid not null references public.profiles(id) on delete cascade,
  condo_id text not null references public.condos(id) on delete cascade,
  condo_name text not null,
  full_name text not null,
  cpf text not null unique,
  email text default '',
  unit text not null,
  password_hash text not null,
  status text not null default 'Ativo',
  created_at timestamptz not null default now()
);

-- 4. Boletos
create table if not exists public.boletos (
  id text primary key,
  syndic_id uuid not null references public.profiles(id) on delete cascade,
  condo_name text default '',
  resident_cpf text default '',
  month text not null,
  type text default 'Cobrança Condominial',
  due_date text not null,
  paid_date text,
  amount numeric not null default 0,
  status text not null default 'Em aberto',
  unit text default '',
  barcode text default '',
  receipt_id text,
  breakdown jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 5. Chamados
create table if not exists public.tickets (
  id text primary key,
  syndic_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  category text default 'Manutenção Predial',
  description text default '',
  date text not null,
  short_date text not null,
  status text not null default 'Aberto',
  priority text not null default 'Média',
  condo_name text default '',
  unit text default '',
  author text default '',
  resident_cpf text default '',
  visible_to_resident boolean not null default true,
  linked_pending_id text,
  photos jsonb not null default '[]'::jsonb,
  history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 6. Vistorias
create table if not exists public.inspections (
  id text primary key,
  syndic_id uuid not null references public.profiles(id) on delete cascade,
  condo_name text not null,
  type text not null,
  date text not null,
  time text not null,
  status text not null default 'Pendente',
  inspector text default '',
  observations text default '',
  photos jsonb not null default '[]'::jsonb,
  checklist jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 7. Pendências
create table if not exists public.pendings (
  id text primary key,
  syndic_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  subtitle text default '',
  condo_name text default '',
  date text not null,
  priority text not null default 'Média',
  status text not null default 'Em análise',
  origin text default 'Cadastro manual',
  linked_ticket_id text,
  created_at timestamptz not null default now()
);

-- 8. Documentos
create table if not exists public.documents (
  id text primary key,
  syndic_id uuid not null references public.profiles(id) on delete cascade,
  condo_name text default '',
  title text not null,
  category text not null default 'Regulamentos',
  size text default 'PDF',
  updated_at text not null,
  summary text default '',
  created_at timestamptz not null default now()
);

-- 9. Áreas Comuns e Reservas
create table if not exists public.spaces (
  id text primary key,
  syndic_id uuid not null references public.profiles(id) on delete cascade,
  condo_name text default '',
  name text not null,
  subtitle text default '',
  fee text default 'Gratuito',
  rules text default '',
  reservations jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 10. Comunicados
create table if not exists public.notices (
  id text primary key,
  syndic_id uuid not null references public.profiles(id) on delete cascade,
  condo_name text default '',
  title text not null,
  date_label text not null,
  category text default 'Comunicado',
  content text default '',
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.condos enable row level security;
alter table public.residents enable row level security;
alter table public.boletos enable row level security;
alter table public.tickets enable row level security;
alter table public.inspections enable row level security;
alter table public.pendings enable row level security;
alter table public.documents enable row level security;
alter table public.spaces enable row level security;
alter table public.notices enable row level security;

-- Políticas para Síndico autenticado (auth.uid() = syndic_id / id)
create policy "Syndic manages own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "Syndic manages own condos" on public.condos
  for all using (auth.uid() = syndic_id) with check (auth.uid() = syndic_id);

create policy "Syndic manages own residents" on public.residents
  for all using (auth.uid() = syndic_id) with check (auth.uid() = syndic_id);

create policy "Syndic manages own boletos" on public.boletos
  for all using (auth.uid() = syndic_id) with check (auth.uid() = syndic_id);

create policy "Syndic manages own tickets" on public.tickets
  for all using (auth.uid() = syndic_id) with check (auth.uid() = syndic_id);

create policy "Syndic manages own inspections" on public.inspections
  for all using (auth.uid() = syndic_id) with check (auth.uid() = syndic_id);

create policy "Syndic manages own pendings" on public.pendings
  for all using (auth.uid() = syndic_id) with check (auth.uid() = syndic_id);

create policy "Syndic manages own documents" on public.documents
  for all using (auth.uid() = syndic_id) with check (auth.uid() = syndic_id);

create policy "Syndic manages own spaces" on public.spaces
  for all using (auth.uid() = syndic_id) with check (auth.uid() = syndic_id);

create policy "Syndic manages own notices" on public.notices
  for all using (auth.uid() = syndic_id) with check (auth.uid() = syndic_id);

-- ============================================================================
-- RPCs Seguras para Cadastro de Condômino (hash de senha) e Acesso do Morador
-- ============================================================================

-- Síndico cadastra condômino com senha criptografada
create or replace function public.create_resident_account(
  p_id text,
  p_condo_id text,
  p_condo_name text,
  p_full_name text,
  p_cpf text,
  p_email text,
  p_unit text,
  p_password text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado';
  end if;

  insert into public.residents (
    id, syndic_id, condo_id, condo_name, full_name, cpf, email, unit, password_hash
  ) values (
    p_id, v_uid, p_condo_id, p_condo_name, p_full_name, p_cpf, coalesce(p_email, ''), p_unit,
    crypt(p_password, gen_salt('bf'))
  );

  return jsonb_build_object(
    'id', p_id,
    'condo_id', p_condo_id,
    'condo_name', p_condo_name,
    'full_name', p_full_name,
    'cpf', p_cpf,
    'email', coalesce(p_email, ''),
    'unit', p_unit,
    'status', 'Ativo'
  );
end;
$$;

-- Condômino faz login com CPF + Senha e recebe apenas os dados do seu condomínio/unidade
create or replace function public.resident_login_and_fetch(
  p_cpf text,
  p_password text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_res public.residents%rowtype;
begin
  select * into v_res
  from public.residents
  where regexp_replace(cpf, '\D', '', 'g') = regexp_replace(p_cpf, '\D', '', 'g')
    and status = 'Ativo'
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'CPF não encontrado. Solicite o cadastro ao seu síndico.');
  end if;

  if v_res.password_hash <> crypt(p_password, v_res.password_hash) then
    return jsonb_build_object('ok', false, 'error', 'Senha incorreta.');
  end if;

  return jsonb_build_object(
    'ok', true,
    'resident', jsonb_build_object(
      'id', v_res.id,
      'syndic_id', v_res.syndic_id,
      'condoId', v_res.condo_id,
      'condoName', v_res.condo_name,
      'fullName', v_res.full_name,
      'name', split_part(v_res.full_name, ' ', 1),
      'cpf', v_res.cpf,
      'email', v_res.email,
      'unit', v_res.unit
    ),
    'condos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'name', c.name, 'city', c.city, 'address', c.address,
        'units', c.units, 'syndic', c.syndic, 'status', c.status, 'conformity', c.conformity
      ))
      from public.condos c
      where c.id = v_res.condo_id
    ), '[]'::jsonb),
    'boletos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', b.id, 'condoName', b.condo_name, 'residentCpf', b.resident_cpf,
        'month', b.month, 'type', b.type, 'dueDate', b.due_date,
        'paidDate', b.paid_date, 'amount', b.amount, 'status', b.status,
        'unit', b.unit, 'barcode', b.barcode, 'receiptId', b.receipt_id, 'breakdown', b.breakdown
      ) order by b.created_at desc)
      from public.boletos b
      where b.syndic_id = v_res.syndic_id
        and (
          regexp_replace(coalesce(b.resident_cpf, ''), '\D', '', 'g') = regexp_replace(v_res.cpf, '\D', '', 'g')
          or (
            coalesce(b.resident_cpf, '') = ''
            and lower(trim(coalesce(b.unit, ''))) = lower(trim(coalesce(v_res.unit, '')))
            and (coalesce(b.condo_name, '') = '' or b.condo_name = v_res.condo_name)
          )
        )
    ), '[]'::jsonb),
    'tickets', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', t.id, 'title', t.title, 'category', t.category, 'description', t.description,
        'date', t.date, 'shortDate', t.short_date, 'status', t.status, 'priority', t.priority,
        'condoName', t.condo_name, 'unit', t.unit, 'author', t.author, 'residentCpf', t.resident_cpf,
        'visibleToResident', t.visible_to_resident, 'linkedPendingId', t.linked_pending_id,
        'photos', t.photos, 'history', t.history
      ) order by t.created_at desc)
      from public.tickets t
      where t.syndic_id = v_res.syndic_id
        and regexp_replace(coalesce(t.resident_cpf, ''), '\D', '', 'g') = regexp_replace(v_res.cpf, '\D', '', 'g')
    ), '[]'::jsonb),
    'documents', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', d.id, 'title', d.title, 'category', d.category, 'size', d.size,
        'updatedAt', d.updated_at, 'summary', d.summary
      ) order by d.created_at desc)
      from public.documents d
      where d.syndic_id = v_res.syndic_id
    ), '[]'::jsonb),
    'spaces', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id, 'name', s.name, 'subtitle', s.subtitle, 'fee', s.fee,
        'rules', s.rules, 'reservations', s.reservations
      ) order by s.created_at asc)
      from public.spaces s
      where s.syndic_id = v_res.syndic_id
    ), '[]'::jsonb),
    'notices', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', n.id, 'title', n.title, 'dateLabel', n.date_label,
        'category', n.category, 'content', n.content
      ) order by n.created_at desc)
      from public.notices n
      where n.syndic_id = v_res.syndic_id
    ), '[]'::jsonb)
  );
end;
$$;

-- Condômino abre chamado (e cria pendência vinculada) no Supabase
create or replace function public.resident_create_ticket(
  p_cpf text,
  p_password text,
  p_ticket_id text,
  p_pending_id text,
  p_title text,
  p_category text,
  p_description text,
  p_priority text,
  p_condo_name text,
  p_unit text,
  p_author text,
  p_date text,
  p_short_date text,
  p_photos jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_res public.residents%rowtype;
begin
  select * into v_res
  from public.residents
  where regexp_replace(cpf, '\D', '', 'g') = regexp_replace(p_cpf, '\D', '', 'g')
    and password_hash = crypt(p_password, password_hash)
    and status = 'Ativo'
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Sessão do morador inválida.');
  end if;

  insert into public.tickets (
    id, syndic_id, title, category, description, date, short_date, status, priority,
    condo_name, unit, author, resident_cpf, visible_to_resident, linked_pending_id, photos, history
  ) values (
    p_ticket_id, v_res.syndic_id, p_title, p_category, p_description, p_date, p_short_date,
    'Aberto', p_priority, p_condo_name, p_unit, p_author, v_res.cpf, true, p_pending_id,
    coalesce(p_photos, '[]'::jsonb),
    jsonb_build_array(jsonb_build_object('date', p_date, 'text', 'Chamado aberto pelo condômino e convertido em Pendência para a gestão.'))
  );

  insert into public.pendings (
    id, syndic_id, title, subtitle, condo_name, date, priority, status, origin, linked_ticket_id
  ) values (
    p_pending_id, v_res.syndic_id, p_title, left(p_description, 70), p_condo_name, p_short_date,
    case when p_priority = 'Alta' then 'Urgente' else 'Média' end,
    'Em análise', 'Chamado ' || p_ticket_id, p_ticket_id
  );

  return jsonb_build_object('ok', true);
end;
$$;

-- Condômino paga boleto no Supabase
create or replace function public.resident_pay_boleto(
  p_cpf text,
  p_password text,
  p_boleto_id text,
  p_paid_date text,
  p_receipt_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_res public.residents%rowtype;
begin
  select * into v_res
  from public.residents
  where regexp_replace(cpf, '\D', '', 'g') = regexp_replace(p_cpf, '\D', '', 'g')
    and password_hash = crypt(p_password, password_hash)
    and status = 'Ativo'
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Sessão do morador inválida.');
  end if;

  update public.boletos
  set status = 'Pago', paid_date = p_paid_date, receipt_id = p_receipt_id
  where id = p_boleto_id and syndic_id = v_res.syndic_id;

  return jsonb_build_object('ok', true);
end;
$$;

-- Condômino reserva área comum no Supabase
create or replace function public.resident_reserve_space(
  p_cpf text,
  p_password text,
  p_space_id text,
  p_reservation jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_res public.residents%rowtype;
begin
  select * into v_res
  from public.residents
  where regexp_replace(cpf, '\D', '', 'g') = regexp_replace(p_cpf, '\D', '', 'g')
    and password_hash = crypt(p_password, password_hash)
    and status = 'Ativo'
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Sessão do morador inválida.');
  end if;

  update public.spaces
  set reservations = reservations || jsonb_build_array(p_reservation)
  where id = p_space_id and syndic_id = v_res.syndic_id;

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.get_syndic_email_by_cpf(p_cpf text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clean_cpf text;
  v_email text;
begin
  v_clean_cpf := regexp_replace(coalesce(p_cpf, ''), '\D', '', 'g');
  if length(v_clean_cpf) <> 11 then
    return null;
  end if;

  select email into v_email
  from public.profiles
  where regexp_replace(coalesce(cpf, ''), '\D', '', 'g') = v_clean_cpf
  limit 1;

  return v_email;
end;
$$;

-- Permite chamadas das RPCs para usuários anônimos e autenticados
grant execute on function public.get_syndic_email_by_cpf(text) to anon, authenticated;
grant execute on function public.create_resident_account(text, text, text, text, text, text, text, text) to authenticated;
grant execute on function public.resident_login_and_fetch(text, text) to anon, authenticated;
grant execute on function public.resident_create_ticket(text, text, text, text, text, text, text, text, text, text, text, text, text, jsonb) to anon, authenticated;
grant execute on function public.resident_pay_boleto(text, text, text, text, text) to anon, authenticated;
grant execute on function public.resident_reserve_space(text, text, text, jsonb) to anon, authenticated;

-- Bucket público para fotos de chamados, vistorias e pendências (link direto no WhatsApp)
insert into storage.buckets (id, name, public)
values ('condo-photos', 'condo-photos', true)
on conflict (id) do update set public = true;

drop policy if exists "Public read condo-photos" on storage.objects;
create policy "Public read condo-photos" on storage.objects
  for select using (bucket_id = 'condo-photos');

drop policy if exists "Anyone can upload condo-photos" on storage.objects;
create policy "Anyone can upload condo-photos" on storage.objects
  for insert with check (bucket_id = 'condo-photos');

-- ============================================================================
-- MÓDULO GERENCIAMENTO DE CLIENTES (SaaS / Super Admin) + BLOQUEIO EM CASCATA
-- ============================================================================

-- 1. Colunas de assinatura e bloqueio em public.profiles
alter table public.profiles
  add column if not exists plan_id text not null default 'essencial',
  add column if not exists monthly_fee numeric not null default 97,
  add column if not exists due_date date not null default (current_date + interval '14 days')::date,
  add column if not exists billing_status text not null default 'Trial',
  add column if not exists access_paused boolean not null default false,
  add column if not exists paused_reason text not null default '',
  add column if not exists payment_link text not null default '',
  add column if not exists must_change_password boolean not null default false,
  add column if not exists last_notified_at timestamptz;

-- 2. Configurações da Plataforma (WhatsApp API, dias de antecedência, templates, webhook pagamento)
create table if not exists public.platform_settings (
  id text primary key default 'default',
  whatsapp_provider text not null default 'evolution',
  whatsapp_api_url text not null default '',
  whatsapp_api_token text not null default '',
  whatsapp_instance text not null default '',
  notify_days_before integer not null default 3,
  auto_pause_overdue_days integer not null default 5,
  trial_days integer not null default 14,
  default_payment_link text not null default '',
  webhook_secret text not null default 'pc_wh_troque_esta_chave',
  msg_template_due_soon text not null default 'Olá {nome}! Seu plano *{plano}* no ProCondomínios (R$ {valor}) vence em {dias} dia(s) ({vencimento}). Pague pelo link: {link_pagamento}',
  msg_template_overdue text not null default 'Olá {nome}! Constatamos pendência no plano *{plano}* (R$ {valor}, vencimento {vencimento}). Regularize em {link_pagamento} para evitar ou reativar a suspensão em cascata da sua equipe e moradores.',
  updated_at timestamptz not null default now()
);

alter table public.platform_settings
  add column if not exists trial_days integer not null default 14,
  add column if not exists default_payment_link text not null default '',
  add column if not exists webhook_secret text not null default 'pc_wh_troque_esta_chave';

alter table public.platform_settings enable row level security;

drop policy if exists "Superadmin manages platform_settings" on public.platform_settings;
create policy "Superadmin manages platform_settings" on public.platform_settings
  for all using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'superadmin')
  )
  with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'superadmin')
  );

insert into public.platform_settings (id) values ('default') on conflict (id) do nothing;

-- 3. Histórico de Cobranças, Pausas e Disparos WhatsApp
create table if not exists public.billing_logs (
  id text primary key,
  manager_id uuid references public.profiles(id) on delete cascade,
  manager_name text not null default '',
  action_type text not null, -- 'pause' | 'reactivate' | 'payment' | 'whatsapp_api' | 'whatsapp_manual' | 'edit'
  details text not null default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.billing_logs enable row level security;

drop policy if exists "Superadmin manages billing_logs" on public.billing_logs;
create policy "Superadmin manages billing_logs" on public.billing_logs
  for all using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'superadmin')
  )
  with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'superadmin')
  );

-- 4. Atualizar RPCs do Morador/Equipe para bloquear acesso em cascata se o Gestor estiver pausado
create or replace function public.resident_login_and_fetch(
  p_cpf text,
  p_password text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_res public.residents%rowtype;
  v_paused boolean := false;
begin
  select * into v_res
  from public.residents
  where regexp_replace(cpf, '\D', '', 'g') = regexp_replace(p_cpf, '\D', '', 'g')
    and status = 'Ativo'
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'CPF não encontrado. Solicite o cadastro ao seu síndico.');
  end if;

  select coalesce(access_paused, false) into v_paused
  from public.profiles
  where id = v_res.syndic_id;

  if v_paused then
    return jsonb_build_object(
      'ok', false,
      'suspended', true,
      'error', 'Acesso temporariamente suspenso. Entre em contato com a administração do seu condomínio.'
    );
  end if;

  if v_res.password_hash <> crypt(p_password, v_res.password_hash) then
    return jsonb_build_object('ok', false, 'error', 'Senha incorreta.');
  end if;

  return jsonb_build_object(
    'ok', true,
    'resident', jsonb_build_object(
      'id', v_res.id,
      'syndic_id', v_res.syndic_id,
      'condoId', v_res.condo_id,
      'condoName', v_res.condo_name,
      'fullName', v_res.full_name,
      'name', split_part(v_res.full_name, ' ', 1),
      'cpf', v_res.cpf,
      'email', v_res.email,
      'unit', v_res.unit
    ),
    'condos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'name', c.name, 'city', c.city, 'address', c.address,
        'units', c.units, 'syndic', c.syndic, 'status', c.status, 'conformity', c.conformity
      ))
      from public.condos c
      where c.id = v_res.condo_id
    ), '[]'::jsonb),
    'boletos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', b.id, 'condoName', b.condo_name, 'residentCpf', b.resident_cpf,
        'month', b.month, 'type', b.type, 'dueDate', b.due_date,
        'paidDate', b.paid_date, 'amount', b.amount, 'status', b.status,
        'unit', b.unit, 'barcode', b.barcode, 'receiptId', b.receipt_id, 'breakdown', b.breakdown
      ) order by b.created_at desc)
      from public.boletos b
      where b.syndic_id = v_res.syndic_id
        and (
          regexp_replace(coalesce(b.resident_cpf, ''), '\D', '', 'g') = regexp_replace(v_res.cpf, '\D', '', 'g')
          or (
            coalesce(b.resident_cpf, '') = ''
            and lower(trim(coalesce(b.unit, ''))) = lower(trim(coalesce(v_res.unit, '')))
            and (coalesce(b.condo_name, '') = '' or b.condo_name = v_res.condo_name)
          )
        )
    ), '[]'::jsonb),
    'tickets', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', t.id, 'title', t.title, 'category', t.category, 'description', t.description,
        'date', t.date, 'shortDate', t.short_date, 'status', t.status, 'priority', t.priority,
        'condoName', t.condo_name, 'unit', t.unit, 'author', t.author, 'residentCpf', t.resident_cpf,
        'visibleToResident', t.visible_to_resident, 'linkedPendingId', t.linked_pending_id,
        'photos', t.photos, 'history', t.history
      ) order by t.created_at desc)
      from public.tickets t
      where t.syndic_id = v_res.syndic_id
        and regexp_replace(coalesce(t.resident_cpf, ''), '\D', '', 'g') = regexp_replace(v_res.cpf, '\D', '', 'g')
    ), '[]'::jsonb),
    'documents', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', d.id, 'title', d.title, 'category', d.category, 'size', d.size,
        'updatedAt', d.updated_at, 'summary', d.summary
      ) order by d.created_at desc)
      from public.documents d
      where d.syndic_id = v_res.syndic_id
    ), '[]'::jsonb),
    'spaces', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id, 'name', s.name, 'subtitle', s.subtitle, 'fee', s.fee,
        'rules', s.rules, 'reservations', s.reservations
      ) order by s.created_at asc)
      from public.spaces s
      where s.syndic_id = v_res.syndic_id
    ), '[]'::jsonb),
    'notices', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', n.id, 'title', n.title, 'dateLabel', n.date_label,
        'category', n.category, 'content', n.content
      ) order by n.created_at desc)
      from public.notices n
      where n.syndic_id = v_res.syndic_id
    ), '[]'::jsonb)
  );
end;
$$;

-- 5. RPCs do Painel Super Admin (/gerenciamentoclientes)
create or replace function public.superadmin_list_managers()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_super boolean;
begin
  select exists(
    select 1 from public.profiles where id = auth.uid() and role = 'superadmin'
  ) into v_is_super;

  if not v_is_super then
    return jsonb_build_object('ok', false, 'error', 'Acesso restrito ao Super Admin da plataforma.');
  end if;

  return jsonb_build_object(
    'ok', true,
    'managers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id,
        'fullName', p.full_name,
        'cpf', p.cpf,
        'email', p.email,
        'phone', p.phone,
        'planId', coalesce(p.plan_id, 'essencial'),
        'monthlyFee', coalesce(p.monthly_fee, 97),
        'dueDate', p.due_date,
        'billingStatus', coalesce(p.billing_status, 'Em dia'),
        'accessPaused', coalesce(p.access_paused, false),
        'pausedReason', coalesce(p.paused_reason, ''),
        'lastNotifiedAt', p.last_notified_at,
        'createdAt', p.created_at,
        'condoCount', (select count(*) from public.condos c where c.syndic_id = p.id),
        'residentCount', (select count(*) from public.residents r where r.syndic_id = p.id and coalesce(r.unit, '') not like '__VISTORIADOR__:%'),
        'teamCount', (select count(*) from public.residents r where r.syndic_id = p.id and coalesce(r.unit, '') like '__VISTORIADOR__:%')
      ) order by p.created_at desc)
      from public.profiles p
      where p.role <> 'superadmin'
    ), '[]'::jsonb),
    'settings', (select to_jsonb(s) from public.platform_settings s where s.id = 'default'),
    'logs', coalesce((
      select jsonb_agg(to_jsonb(l) order by l.created_at desc)
      from (select * from public.billing_logs order by created_at desc limit 100) l
    ), '[]'::jsonb),
    'inviteCodes', coalesce((
      select jsonb_agg(to_jsonb(ic) order by ic.created_at desc)
      from public.invite_codes ic
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.superadmin_toggle_manager_access(
  p_manager_id uuid,
  p_paused boolean,
  p_reason text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_super boolean;
  v_name text;
begin
  select exists(
    select 1 from public.profiles where id = auth.uid() and role = 'superadmin'
  ) into v_is_super;
  if not v_is_super then
    return jsonb_build_object('ok', false, 'error', 'Não autorizado.');
  end if;

  update public.profiles
  set access_paused = p_paused,
      paused_reason = case when p_paused then coalesce(nullif(p_reason, ''), 'Acesso suspenso por pendência financeira.') else '' end,
      billing_status = case when p_paused then 'Em débito' else 'Em dia' end
  where id = p_manager_id
  returning full_name into v_name;

  insert into public.billing_logs (id, manager_id, manager_name, action_type, details, created_by)
  values (
    'LOG-' || extract(epoch from now())::bigint || '-' || substr(md5(random()::text), 1, 5),
    p_manager_id,
    coalesce(v_name, ''),
    case when p_paused then 'pause' else 'reactivate' end,
    case when p_paused then 'Acesso pausado em cascata (Gestor + Equipe + Moradores). Motivo: ' || coalesce(nullif(p_reason, ''), 'Pendência financeira') else 'Acesso reativado em cascata.' end,
    auth.uid()
  );

  return jsonb_build_object('ok', true);
end;
$$;

drop function if exists public.superadmin_update_manager_billing(uuid, text, numeric, date, text, text, boolean);
create or replace function public.superadmin_update_manager_billing(
  p_manager_id uuid,
  p_plan_id text,
  p_monthly_fee numeric,
  p_due_date date,
  p_billing_status text,
  p_phone text default null,
  p_reactivate boolean default false,
  p_payment_link text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_super boolean;
  v_name text;
begin
  select exists(
    select 1 from public.profiles where id = auth.uid() and role = 'superadmin'
  ) into v_is_super;
  if not v_is_super then
    return jsonb_build_object('ok', false, 'error', 'Não autorizado.');
  end if;

  update public.profiles
  set plan_id = coalesce(nullif(p_plan_id, ''), plan_id),
      monthly_fee = coalesce(p_monthly_fee, monthly_fee),
      due_date = coalesce(p_due_date, due_date),
      billing_status = coalesce(nullif(p_billing_status, ''), billing_status),
      phone = coalesce(p_phone, phone),
      payment_link = coalesce(p_payment_link, payment_link),
      access_paused = case when p_reactivate then false else access_paused end,
      paused_reason = case when p_reactivate then '' else paused_reason end
  where id = p_manager_id
  returning full_name into v_name;

  insert into public.billing_logs (id, manager_id, manager_name, action_type, details, created_by)
  values (
    'LOG-' || extract(epoch from now())::bigint || '-' || substr(md5(random()::text), 1, 5),
    p_manager_id,
    coalesce(v_name, ''),
    case when p_reactivate then 'payment' else 'edit' end,
    format('Plano: %s | Valor: R$ %s | Vencimento: %s | Status: %s', p_plan_id, p_monthly_fee, p_due_date, p_billing_status),
    auth.uid()
  );

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.superadmin_log_notification(
  p_manager_id uuid,
  p_action_type text,
  p_details text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_super boolean;
  v_name text;
begin
  select exists(
    select 1 from public.profiles where id = auth.uid() and role = 'superadmin'
  ) into v_is_super;
  if not v_is_super then
    return jsonb_build_object('ok', false, 'error', 'Não autorizado.');
  end if;

  update public.profiles
  set last_notified_at = now()
  where id = p_manager_id
  returning full_name into v_name;

  insert into public.billing_logs (id, manager_id, manager_name, action_type, details, created_by)
  values (
    'LOG-' || extract(epoch from now())::bigint || '-' || substr(md5(random()::text), 1, 5),
    p_manager_id,
    coalesce(v_name, ''),
    p_action_type,
    p_details,
    auth.uid()
  );

  return jsonb_build_object('ok', true);
end;
$$;

-- Impersonate / Modo Espião (Super Admin visualiza toda a plataforma com a mesma visão do Gestor)
create or replace function public.superadmin_impersonate_manager(p_manager_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_super boolean;
  v_mgr public.profiles%rowtype;
begin
  select exists(
    select 1 from public.profiles where id = auth.uid() and role = 'superadmin'
  ) into v_is_super;
  if not v_is_super then
    return jsonb_build_object('ok', false, 'error', 'Não autorizado.');
  end if;

  select * into v_mgr from public.profiles where id = p_manager_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Gestor não encontrado.');
  end if;

  return jsonb_build_object(
    'ok', true,
    'manager', jsonb_build_object(
      'id', v_mgr.id, 'full_name', v_mgr.full_name, 'cpf', v_mgr.cpf,
      'email', v_mgr.email, 'phone', v_mgr.phone,
      'plan_id', coalesce(v_mgr.plan_id, 'essencial'),
      'monthly_fee', coalesce(v_mgr.monthly_fee, 97),
      'due_date', v_mgr.due_date,
      'billing_status', coalesce(v_mgr.billing_status, 'Em dia'),
      'payment_link', coalesce(v_mgr.payment_link, '')
    ),
    'condos', coalesce((select jsonb_agg(to_jsonb(c) order by c.created_at desc) from public.condos c where c.syndic_id = p_manager_id), '[]'::jsonb),
    'residents', coalesce((select jsonb_agg(jsonb_build_object(
      'id', r.id, 'syndic_id', r.syndic_id, 'condo_id', r.condo_id, 'condo_name', r.condo_name,
      'full_name', r.full_name, 'cpf', r.cpf, 'email', r.email, 'unit', r.unit, 'status', r.status, 'created_at', r.created_at
    ) order by r.created_at desc) from public.residents r where r.syndic_id = p_manager_id), '[]'::jsonb),
    'boletos', coalesce((select jsonb_agg(to_jsonb(b) order by b.created_at desc) from public.boletos b where b.syndic_id = p_manager_id), '[]'::jsonb),
    'tickets', coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at desc) from public.tickets t where t.syndic_id = p_manager_id), '[]'::jsonb),
    'inspections', coalesce((select jsonb_agg(to_jsonb(i) order by i.created_at desc) from public.inspections i where i.syndic_id = p_manager_id), '[]'::jsonb),
    'pendings', coalesce((select jsonb_agg(to_jsonb(p) order by p.created_at desc) from public.pendings p where p.syndic_id = p_manager_id), '[]'::jsonb),
    'documents', coalesce((select jsonb_agg(to_jsonb(d) order by d.created_at desc) from public.documents d where d.syndic_id = p_manager_id), '[]'::jsonb),
    'spaces', coalesce((select jsonb_agg(to_jsonb(s) order by s.created_at asc) from public.spaces s where s.syndic_id = p_manager_id), '[]'::jsonb),
    'notices', coalesce((select jsonb_agg(to_jsonb(n) order by n.created_at desc) from public.notices n where n.syndic_id = p_manager_id), '[]'::jsonb)
  );
end;
$$;

-- Webhook de confirmação automática de pagamento (Pix / Asaas / Mercado Pago / Stripe)
create or replace function public.webhook_confirm_payment(
  p_secret text,
  p_identifier text,
  p_days integer default 30
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_expected_secret text;
  v_mgr public.profiles%rowtype;
  v_new_due date;
begin
  select webhook_secret into v_expected_secret from public.platform_settings where id = 'default';
  if coalesce(v_expected_secret, '') = '' or p_secret <> v_expected_secret then
    return jsonb_build_object('ok', false, 'error', 'Webhook secret inválido.');
  end if;

  select * into v_mgr
  from public.profiles
  where lower(email) = lower(trim(p_identifier))
     or regexp_replace(cpf, '\D', '', 'g') = regexp_replace(p_identifier, '\D', '', 'g')
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Gestor não encontrado para identificador informado.');
  end if;

  v_new_due := (greatest(coalesce(v_mgr.due_date, current_date), current_date) + make_interval(days => greatest(1, coalesce(p_days, 30))))::date;

  update public.profiles
  set due_date = v_new_due,
      billing_status = 'Em dia',
      access_paused = false,
      paused_reason = ''
  where id = v_mgr.id;

  insert into public.billing_logs (id, manager_id, manager_name, action_type, details)
  values (
    'LOG-' || extract(epoch from now())::bigint || '-' || substr(md5(random()::text), 1, 5),
    v_mgr.id,
    v_mgr.full_name,
    'payment',
    format('Baixa automática via Webhook (%s dias). Novo vencimento: %s.', p_days, v_new_due)
  );

  return jsonb_build_object('ok', true, 'managerId', v_mgr.id, 'newDueDate', v_new_due);
end;
$$;

create or replace function public.superadmin_reset_manager_password(
  p_manager_id uuid,
  p_temp_password text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, auth
as $$
declare
  v_is_super boolean;
  v_name text;
begin
  select exists(
    select 1 from public.profiles where id = auth.uid() and role = 'superadmin'
  ) into v_is_super;
  if not v_is_super then
    return jsonb_build_object('ok', false, 'error', 'Não autorizado.');
  end if;

  if length(coalesce(p_temp_password, '')) < 6 then
    return jsonb_build_object('ok', false, 'error', 'A senha temporária deve ter pelo menos 6 caracteres.');
  end if;

  update auth.users
  set encrypted_password = extensions.crypt(p_temp_password, extensions.gen_salt('bf')),
      updated_at = now()
  where id = p_manager_id;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Usuário não encontrado em auth.users.');
  end if;

  update public.profiles
  set must_change_password = true
  where id = p_manager_id
  returning full_name into v_name;

  insert into public.billing_logs (id, manager_id, manager_name, action_type, details, created_by)
  values (
    'LOG-' || extract(epoch from now())::bigint || '-' || substr(md5(random()::text), 1, 5),
    p_manager_id,
    coalesce(v_name, ''),
    'password_reset',
    'Senha temporária gerada pelo Super Admin (troca obrigatória no próximo login).',
    auth.uid()
  );

  return jsonb_build_object('ok', true);
end;
$$;

-- 6. Códigos de Liberação / Convite (Controle de Trial e Assinatura)
create table if not exists public.invite_codes (
  code text primary key,
  plan_id text not null default 'essencial',
  trial_days integer not null default 14,
  max_uses integer not null default 1,
  uses_count integer not null default 0,
  active boolean not null default true,
  note text not null default '',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.invite_codes enable row level security;

drop policy if exists "Superadmin manages invite_codes" on public.invite_codes;
create policy "Superadmin manages invite_codes" on public.invite_codes
  for all using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'superadmin')
  )
  with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'superadmin')
  );

create or replace function public.superadmin_create_invite_code(
  p_code text,
  p_plan_id text default 'essencial',
  p_trial_days integer default 14,
  p_max_uses integer default 1,
  p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_super boolean;
  v_clean text := upper(regexp_replace(coalesce(p_code, ''), '\s+', '', 'g'));
begin
  select exists(select 1 from public.profiles where id = auth.uid() and role = 'superadmin') into v_is_super;
  if not v_is_super then
    return jsonb_build_object('ok', false, 'error', 'Não autorizado.');
  end if;
  if length(v_clean) < 4 then
    return jsonb_build_object('ok', false, 'error', 'O código deve ter pelo menos 4 caracteres.');
  end if;

  insert into public.invite_codes (code, plan_id, trial_days, max_uses, note, created_by)
  values (v_clean, coalesce(nullif(p_plan_id, ''), 'essencial'), greatest(1, coalesce(p_trial_days, 14)), greatest(1, coalesce(p_max_uses, 1)), coalesce(p_note, ''), auth.uid());

  return jsonb_build_object('ok', true, 'code', v_clean);
exception when unique_violation then
  return jsonb_build_object('ok', false, 'error', 'Este código já existe.');
end;
$$;

create or replace function public.superadmin_toggle_invite_code(
  p_code text,
  p_active boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_super boolean;
begin
  select exists(select 1 from public.profiles where id = auth.uid() and role = 'superadmin') into v_is_super;
  if not v_is_super then
    return jsonb_build_object('ok', false, 'error', 'Não autorizado.');
  end if;
  update public.invite_codes set active = p_active where code = upper(trim(p_code));
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.redeem_invite_code_for_syndic(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_clean text := upper(regexp_replace(coalesce(p_code, ''), '\s+', '', 'g'));
  v_ic public.invite_codes%rowtype;
  v_fee numeric;
  v_due date;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Usuário não autenticado.');
  end if;
  if v_clean = '' then
    return jsonb_build_object('ok', false, 'error', 'Código não informado.');
  end if;

  select * into v_ic from public.invite_codes
  where code = v_clean and active = true and uses_count < max_uses
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Código de liberação inválido, expirado ou já utilizado.');
  end if;

  v_fee := case v_ic.plan_id
    when 'profissional' then 197
    when 'administradora' then 347
    else 97
  end;
  v_due := (current_date + make_interval(days => greatest(1, coalesce(v_ic.trial_days, 14))))::date;

  update public.invite_codes
  set uses_count = uses_count + 1
  where code = v_ic.code;

  update public.profiles
  set plan_id = v_ic.plan_id,
      monthly_fee = v_fee,
      billing_status = 'Trial',
      due_date = v_due,
      access_paused = false,
      paused_reason = ''
  where id = v_uid;

  insert into public.billing_logs (id, manager_id, manager_name, action_type, details)
  values (
    'LOG-' || extract(epoch from now())::bigint || '-' || substr(md5(random()::text), 1, 5),
    v_uid,
    coalesce((select full_name from public.profiles where id = v_uid), ''),
    'invite_code',
    format('Trial (%s dias) liberado via código %s (Plano %s).', v_ic.trial_days, v_ic.code, v_ic.plan_id)
  );

  return jsonb_build_object('ok', true, 'planId', v_ic.plan_id, 'trialDays', v_ic.trial_days, 'dueDate', v_due);
end;
$$;

grant execute on function public.superadmin_list_managers() to authenticated;
grant execute on function public.superadmin_toggle_manager_access(uuid, boolean, text) to authenticated;
grant execute on function public.superadmin_update_manager_billing(uuid, text, numeric, date, text, text, boolean, text) to authenticated;
grant execute on function public.superadmin_log_notification(uuid, text, text) to authenticated;
grant execute on function public.superadmin_impersonate_manager(uuid) to authenticated;
grant execute on function public.superadmin_reset_manager_password(uuid, text) to authenticated;
grant execute on function public.superadmin_create_invite_code(text, text, integer, integer, text) to authenticated;
grant execute on function public.superadmin_toggle_invite_code(text, boolean) to authenticated;
grant execute on function public.redeem_invite_code_for_syndic(text) to authenticated;
grant execute on function public.webhook_confirm_payment(text, text, integer) to anon, authenticated;

notify pgrst, 'reload schema';
