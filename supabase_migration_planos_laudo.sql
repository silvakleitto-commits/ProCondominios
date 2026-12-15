-- ============================================================================
-- ProCondominios - Migração Incremental e Idempotente
-- Escopo 1: Controle automático de planos no backend (limites + triggers)
-- Escopo 2: Laudo de vistoria em PDF com trilha de auditoria e aceite digital
-- Execute este arquivo no SQL Editor do seu projeto Supabase.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Colunas de limites de plano em public.profiles
--    (-1 ou NULL = ilimitado)
-- ----------------------------------------------------------------------------
alter table public.profiles
  add column if not exists max_condominios integer,
  add column if not exists max_unidades integer;

-- Backfill seguro apenas para contas existentes que ainda não possuem limites definidos
update public.profiles
set
  max_condominios = coalesce(max_condominios, case coalesce(plan_id, 'essencial')
    when 'administradora' then -1
    when 'profissional' then 8
    else 2
  end),
  max_unidades = coalesce(max_unidades, case coalesce(plan_id, 'essencial')
    when 'administradora' then -1
    when 'profissional' then 600
    else 150
  end)
where max_condominios is null or max_unidades is null;

-- Helper para obter limites padrão por plan_id
create or replace function public.get_default_plan_limits(p_plan_id text)
returns table(max_condominios integer, max_unidades integer)
language sql
immutable
as $$
  select
    case coalesce(p_plan_id, 'essencial')
      when 'administradora' then -1
      when 'profissional' then 8
      else 2
    end as max_condominios,
    case coalesce(p_plan_id, 'essencial')
      when 'administradora' then -1
      when 'profissional' then 600
      else 150
    end as max_unidades;
$$;

-- ----------------------------------------------------------------------------
-- 2. Triggers BEFORE INSERT para validar limites de Condomínios e Unidades
-- ----------------------------------------------------------------------------
create or replace function public.enforce_condo_plan_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_max_condos integer;
  v_plan_id text;
  v_current_count integer;
begin
  select p.max_condominios, coalesce(p.plan_id, 'essencial')
    into v_max_condos, v_plan_id
  from public.profiles p
  where p.id = new.syndic_id;

  -- Fallback para o padrão do plano caso max_condominios esteja nulo?
  -- Regra: NULL ou -1 = ilimitado (enterprise/administradora).
  if v_max_condos is null or v_max_condos < 0 then
    return new;
  end if;

  select count(*) into v_current_count
  from public.condos c
  where c.syndic_id = new.syndic_id
    and c.id <> new.id;

  if v_current_count >= v_max_condos then
    raise exception 'LIMITE_CONDOMINIOS_ATINGIDO: Limite de % condomínio(s) do plano (%) atingido.', v_max_condos, v_plan_id
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_condo_plan_limit on public.condos;
create trigger trg_enforce_condo_plan_limit
  before insert on public.condos
  for each row
  execute function public.enforce_condo_plan_limit();

create or replace function public.enforce_resident_plan_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_max_units integer;
  v_plan_id text;
  v_current_count integer;
begin
  -- Vistoriadores da equipe usam a tabela residents com prefixo __VISTORIADOR__: e não consomem cota de unidades
  if coalesce(new.unit, '') like '__VISTORIADOR__:%' then
    return new;
  end if;

  select p.max_unidades, coalesce(p.plan_id, 'essencial')
    into v_max_units, v_plan_id
  from public.profiles p
  where p.id = new.syndic_id;

  -- NULL ou -1 = ilimitado
  if v_max_units is null or v_max_units < 0 then
    return new;
  end if;

  select count(*) into v_current_count
  from public.residents r
  where r.syndic_id = new.syndic_id
    and r.id <> new.id
    and coalesce(r.unit, '') not like '__VISTORIADOR__:%';

  if v_current_count >= v_max_units then
    raise exception 'LIMITE_UNIDADES_ATINGIDO: Limite de % unidade(s)/morador(es) do plano (%) atingido.', v_max_units, v_plan_id
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_resident_plan_limit on public.residents;
create trigger trg_enforce_resident_plan_limit
  before insert on public.residents
  for each row
  execute function public.enforce_resident_plan_limit();

-- ----------------------------------------------------------------------------
-- 3. Colunas de Laudo, Comparativo, Trilha de Auditoria e Aceite Digital
--    em public.inspections
-- ----------------------------------------------------------------------------
alter table public.inspections
  add column if not exists unit text default '',
  add column if not exists reference_inspection_id text,
  add column if not exists audit_trail jsonb not null default '{}'::jsonb,
  add column if not exists digital_acceptance jsonb not null default '{}'::jsonb;

-- ----------------------------------------------------------------------------
-- 4. Atualização das RPCs do Super Admin e Assinaturas (sem conflito de overload)
-- ----------------------------------------------------------------------------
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
        'maxCondominios', coalesce(p.max_condominios, case coalesce(p.plan_id, 'essencial') when 'administradora' then -1 when 'profissional' then 8 else 2 end),
        'maxUnidades', coalesce(p.max_unidades, case coalesce(p.plan_id, 'essencial') when 'administradora' then -1 when 'profissional' then 600 else 150 end),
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

-- Remove assinaturas antigas para evitar conflito de overload no PostgreSQL
drop function if exists public.superadmin_update_manager_billing(uuid, text, numeric, date, text, text, boolean);
drop function if exists public.superadmin_update_manager_billing(uuid, text, numeric, date, text, text, boolean, text);
drop function if exists public.superadmin_update_manager_billing(uuid, text, numeric, date, text, text, boolean, text, integer, integer);

create or replace function public.superadmin_update_manager_billing(
  p_manager_id uuid,
  p_plan_id text,
  p_monthly_fee numeric,
  p_due_date date,
  p_billing_status text,
  p_phone text default null,
  p_reactivate boolean default false,
  p_payment_link text default null,
  p_max_condominios integer default null,
  p_max_unidades integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_super boolean;
  v_name text;
  v_def_condos integer;
  v_def_units integer;
  v_eff_plan text;
begin
  select exists(
    select 1 from public.profiles where id = auth.uid() and role = 'superadmin'
  ) into v_is_super;
  if not v_is_super then
    return jsonb_build_object('ok', false, 'error', 'Não autorizado.');
  end if;

  select coalesce(nullif(p_plan_id, ''), plan_id, 'essencial')
    into v_eff_plan
  from public.profiles
  where id = p_manager_id;

  select d.max_condominios, d.max_unidades
    into v_def_condos, v_def_units
  from public.get_default_plan_limits(v_eff_plan) d;

  update public.profiles
  set plan_id = coalesce(nullif(p_plan_id, ''), plan_id),
      monthly_fee = coalesce(p_monthly_fee, monthly_fee),
      due_date = coalesce(p_due_date, due_date),
      billing_status = coalesce(nullif(p_billing_status, ''), billing_status),
      phone = coalesce(p_phone, phone),
      payment_link = coalesce(p_payment_link, payment_link),
      max_condominios = coalesce(p_max_condominios, max_condominios, v_def_condos),
      max_unidades = coalesce(p_max_unidades, max_unidades, v_def_units),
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
    format('Plano: %s | Valor: R$ %s | Vencimento: %s | Status: %s | Limites: %s cond. / %s unid.',
      p_plan_id, p_monthly_fee, p_due_date, p_billing_status,
      coalesce(p_max_condominios, v_def_condos), coalesce(p_max_unidades, v_def_units)),
    auth.uid()
  );

  return jsonb_build_object('ok', true);
end;
$$;

-- Atualiza redeem_invite_code_for_syndic para aplicar os limites do plano do código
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
  v_def_condos integer;
  v_def_units integer;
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

  select d.max_condominios, d.max_unidades
    into v_def_condos, v_def_units
  from public.get_default_plan_limits(v_ic.plan_id) d;

  update public.invite_codes
  set uses_count = uses_count + 1
  where code = v_ic.code;

  update public.profiles
  set plan_id = v_ic.plan_id,
      monthly_fee = v_fee,
      max_condominios = v_def_condos,
      max_unidades = v_def_units,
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

  return jsonb_build_object(
    'ok', true,
    'planId', v_ic.plan_id,
    'trialDays', v_ic.trial_days,
    'dueDate', v_due,
    'maxCondominios', v_def_condos,
    'maxUnidades', v_def_units
  );
end;
$$;

-- Atualiza superadmin_impersonate_manager para incluir os novos campos de inspections e profiles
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
    return jsonb_build_object('ok', false, 'error', 'Acesso restrito ao Super Admin.');
  end if;

  select * into v_mgr from public.profiles where id = p_manager_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Gestor não encontrado.');
  end if;

  return jsonb_build_object(
    'ok', true,
    'manager', jsonb_build_object(
      'id', v_mgr.id,
      'full_name', v_mgr.full_name,
      'cpf', v_mgr.cpf,
      'email', v_mgr.email,
      'phone', v_mgr.phone,
      'plan_id', coalesce(v_mgr.plan_id, 'essencial'),
      'max_condominios', v_mgr.max_condominios,
      'max_unidades', v_mgr.max_unidades,
      'monthly_fee', coalesce(v_mgr.monthly_fee, 97),
      'due_date', v_mgr.due_date,
      'billing_status', coalesce(v_mgr.billing_status, 'Em dia'),
      'access_paused', coalesce(v_mgr.access_paused, false),
      'payment_link', coalesce(v_mgr.payment_link, '')
    ),
    'condos', coalesce((select jsonb_agg(to_jsonb(c)) from public.condos c where c.syndic_id = p_manager_id), '[]'::jsonb),
    'residents', coalesce((select jsonb_agg(to_jsonb(r)) from public.residents r where r.syndic_id = p_manager_id), '[]'::jsonb),
    'boletos', coalesce((select jsonb_agg(to_jsonb(b)) from public.boletos b where b.syndic_id = p_manager_id), '[]'::jsonb),
    'tickets', coalesce((select jsonb_agg(to_jsonb(t)) from public.tickets t where t.syndic_id = p_manager_id), '[]'::jsonb),
    'inspections', coalesce((select jsonb_agg(to_jsonb(i)) from public.inspections i where i.syndic_id = p_manager_id), '[]'::jsonb),
    'pendings', coalesce((select jsonb_agg(to_jsonb(p)) from public.pendings p where p.syndic_id = p_manager_id), '[]'::jsonb),
    'documents', coalesce((select jsonb_agg(to_jsonb(d)) from public.documents d where d.syndic_id = p_manager_id), '[]'::jsonb),
    'spaces', coalesce((select jsonb_agg(to_jsonb(s)) from public.spaces s where s.syndic_id = p_manager_id), '[]'::jsonb),
    'notices', coalesce((select jsonb_agg(to_jsonb(n)) from public.notices n where n.syndic_id = p_manager_id), '[]'::jsonb)
  );
end;
$$;

-- Atualiza resident_login_and_fetch para retornar também vistorias do condomínio/unidade
-- (mantendo compatibilidade total com __VISTORIADOR__:% e portais de condômino)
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
  v_is_inspector boolean := false;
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

  v_is_inspector := coalesce(v_res.unit, '') like '__VISTORIADOR__:%';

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
      where (v_is_inspector and c.syndic_id = v_res.syndic_id) or (not v_is_inspector and c.id = v_res.condo_id)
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
        and (v_is_inspector or regexp_replace(coalesce(t.resident_cpf, ''), '\D', '', 'g') = regexp_replace(v_res.cpf, '\D', '', 'g'))
    ), '[]'::jsonb),
    'inspections', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', i.id, 'condoName', i.condo_name, 'type', i.type, 'date', i.date, 'time', i.time,
        'status', i.status, 'inspector', i.inspector, 'observations', i.observations,
        'photos', i.photos, 'checklist', i.checklist,
        'unit', coalesce(i.unit, ''),
        'referenceInspectionId', i.reference_inspection_id,
        'auditTrail', coalesce(i.audit_trail, '{}'::jsonb),
        'digitalAcceptance', coalesce(i.digital_acceptance, '{}'::jsonb)
      ) order by i.created_at desc)
      from public.inspections i
      where i.syndic_id = v_res.syndic_id
        and (
          v_is_inspector
          or (
            lower(trim(coalesce(i.condo_name, ''))) = lower(trim(coalesce(v_res.condo_name, '')))
            and (
              coalesce(trim(i.unit), '') = ''
              or lower(trim(i.unit)) = lower(trim(coalesce(v_res.unit, '')))
            )
          )
        )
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

-- RPC para aceite digital remoto pelo condômino logado
create or replace function public.resident_accept_inspection(
  p_cpf text,
  p_password text,
  p_inspection_id text,
  p_full_name text,
  p_document text,
  p_signature_data text default '',
  p_user_agent text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_res public.residents%rowtype;
  v_ins public.inspections%rowtype;
  v_acc jsonb;
  v_now timestamptz := now();
begin
  select * into v_res
  from public.residents
  where regexp_replace(cpf, '\D', '', 'g') = regexp_replace(p_cpf, '\D', '', 'g')
    and status = 'Ativo'
  limit 1;

  if not found or v_res.password_hash <> crypt(p_password, v_res.password_hash) then
    return jsonb_build_object('ok', false, 'error', 'Credenciais do condômino inválidas.');
  end if;

  select * into v_ins
  from public.inspections
  where id = p_inspection_id
    and syndic_id = v_res.syndic_id
    and lower(trim(coalesce(condo_name, ''))) = lower(trim(coalesce(v_res.condo_name, '')));

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Vistoria não encontrada para este condomínio.');
  end if;

  v_acc := coalesce(v_ins.digital_acceptance, '{}'::jsonb) || jsonb_build_object(
    'resident', jsonb_build_object(
      'name', coalesce(nullif(trim(p_full_name), ''), v_res.full_name),
      'document', coalesce(nullif(trim(p_document), ''), v_res.cpf),
      'unit', v_res.unit,
      'acceptedAt', to_char(v_now at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
      'acceptedAtLocal', to_char(v_now at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI:SS'),
      'mode', 'Portal do Condômino (remoto)',
      'userAgent', coalesce(p_user_agent, ''),
      'signatureData', coalesce(p_signature_data, '')
    )
  );

  update public.inspections
  set digital_acceptance = v_acc
  where id = v_ins.id;

  return jsonb_build_object('ok', true, 'digitalAcceptance', v_acc);
end;
$$;

grant execute on function public.get_default_plan_limits(text) to authenticated;
grant execute on function public.superadmin_list_managers() to authenticated;
grant execute on function public.superadmin_update_manager_billing(uuid, text, numeric, date, text, text, boolean, text, integer, integer) to authenticated;
grant execute on function public.redeem_invite_code_for_syndic(text) to authenticated;
grant execute on function public.superadmin_impersonate_manager(uuid) to authenticated;
grant execute on function public.resident_login_and_fetch(text, text) to anon, authenticated;
grant execute on function public.resident_accept_inspection(text, text, text, text, text, text, text) to anon, authenticated;

notify pgrst, 'reload schema';
