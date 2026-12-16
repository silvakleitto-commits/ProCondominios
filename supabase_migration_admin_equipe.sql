-- ============================================================================
-- ProCondominios - Migração: Acesso de Administrador Delegado (Equipe)
-- Permite ao Gestor cadastrar Administradores com CPF + senha que possuem
-- os mesmos poderes operacionais (condomínios, moradores, vistorias, etc.),
-- respeitando os limites do plano do Gestor e políticas de segurança.
-- ============================================================================

-- 1. Helper interno para autenticar Administrador Delegado via CPF + senha
create or replace function public._verify_team_admin(
  p_cpf text,
  p_password text
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_res public.residents%rowtype;
  v_meta jsonb := '{}'::jsonb;
  v_paused boolean := false;
begin
  select * into v_res
  from public.residents
  where regexp_replace(cpf, '\D', '', 'g') = regexp_replace(coalesce(p_cpf, ''), '\D', '', 'g')
    and status = 'Ativo'
    and coalesce(unit, '') like '__VISTORIADOR__:%'
  limit 1;

  if not found or v_res.password_hash <> crypt(coalesce(p_password, ''), v_res.password_hash) then
    raise exception 'ACESSO_NEGADO_ADMIN: Credenciais de administrador inválidas.' using errcode = 'P0001';
  end if;

  begin
    v_meta := substring(v_res.unit from length('__VISTORIADOR__:') + 1)::jsonb;
  exception when others then
    v_meta := '{}'::jsonb;
  end;

  if coalesce(v_meta->>'role', 'inspector') <> 'admin' then
    raise exception 'ACESSO_NEGADO_ADMIN: Usuário não possui perfil de Administrador.' using errcode = 'P0001';
  end if;

  if coalesce(v_meta->>'active', 'true') = 'false' then
    raise exception 'ACESSO_NEGADO_ADMIN: Acesso desativado pelo Gestor.' using errcode = 'P0001';
  end if;

  select coalesce(access_paused, false) into v_paused
  from public.profiles
  where id = v_res.syndic_id;

  if v_paused then
    raise exception 'ACESSO_SUSPENSO: Acesso do gestor temporariamente suspenso.' using errcode = 'P0001';
  end if;

  return v_res.syndic_id;
end;
$$;

-- 2. Atualiza resident_login_and_fetch para retornar workspace completo
--    quando o membro da equipe tiver role = 'admin' (Administrador Delegado)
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
  v_is_admin_delegate boolean := false;
  v_meta jsonb := '{}'::jsonb;
  v_syndic public.profiles%rowtype;
begin
  select * into v_res
  from public.residents
  where regexp_replace(cpf, '\D', '', 'g') = regexp_replace(p_cpf, '\D', '', 'g')
    and status = 'Ativo'
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'CPF não encontrado. Solicite o cadastro ao seu síndico.');
  end if;

  select * into v_syndic
  from public.profiles
  where id = v_res.syndic_id;

  v_paused := coalesce(v_syndic.access_paused, false);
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
  if v_is_inspector then
    begin
      v_meta := substring(v_res.unit from length('__VISTORIADOR__:') + 1)::jsonb;
    exception when others then
      v_meta := '{}'::jsonb;
    end;
    v_is_admin_delegate := coalesce(v_meta->>'role', 'inspector') = 'admin';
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
    'syndicProfile', case when v_is_admin_delegate then jsonb_build_object(
      'id', v_syndic.id,
      'planId', coalesce(v_syndic.plan_id, 'essencial'),
      'maxCondominios', v_syndic.max_condominios,
      'maxUnidades', v_syndic.max_unidades,
      'monthlyFee', coalesce(v_syndic.monthly_fee, 97),
      'dueDate', v_syndic.due_date,
      'billingStatus', coalesce(v_syndic.billing_status, 'Em dia'),
      'paymentLink', coalesce(v_syndic.payment_link, '')
    ) else null end,
    'condos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'name', c.name, 'city', c.city, 'address', c.address,
        'units', c.units, 'syndic', c.syndic, 'status', c.status, 'conformity', c.conformity
      ) order by c.created_at desc)
      from public.condos c
      where (v_is_inspector and c.syndic_id = v_res.syndic_id) or (not v_is_inspector and c.id = v_res.condo_id)
    ), '[]'::jsonb),
    'residents', case when v_is_admin_delegate then coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', r.id, 'syndic_id', r.syndic_id, 'condo_id', r.condo_id, 'condo_name', r.condo_name,
        'full_name', r.full_name, 'cpf', r.cpf, 'email', r.email, 'unit', r.unit,
        'status', r.status, 'created_at', r.created_at
      ) order by r.created_at desc)
      from public.residents r
      where r.syndic_id = v_res.syndic_id
    ), '[]'::jsonb) else '[]'::jsonb end,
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
          v_is_admin_delegate
          or regexp_replace(coalesce(b.resident_cpf, ''), '\D', '', 'g') = regexp_replace(v_res.cpf, '\D', '', 'g')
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
    'pendings', case when v_is_inspector then coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'title', p.title, 'subtitle', p.subtitle, 'condoName', p.condo_name,
        'date', p.date, 'priority', p.priority, 'status', p.status,
        'origin', p.origin, 'linkedTicketId', p.linked_ticket_id
      ) order by p.created_at desc)
      from public.pendings p
      where p.syndic_id = v_res.syndic_id
    ), '[]'::jsonb) else '[]'::jsonb end,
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

-- 3. RPC para Upsert seguro em tabelas operacionais pelo Administrador Delegado
create or replace function public.team_admin_upsert_row(
  p_cpf text,
  p_password text,
  p_table text,
  p_row jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_syndic_id uuid;
  v_clean jsonb;
begin
  v_syndic_id := public._verify_team_admin(p_cpf, p_password);
  v_clean := coalesce(p_row, '{}'::jsonb) || jsonb_build_object('syndic_id', v_syndic_id);

  if p_table = 'condos' then
    insert into public.condos (id, syndic_id, name, city, address, units, syndic, status, conformity)
    values (
      v_clean->>'id', v_syndic_id, coalesce(v_clean->>'name', ''), coalesce(v_clean->>'city', ''),
      coalesce(v_clean->>'address', ''), coalesce((v_clean->>'units')::integer, 0),
      coalesce(v_clean->>'syndic', ''), coalesce(v_clean->>'status', 'Ativo'),
      coalesce((v_clean->>'conformity')::numeric, 100)
    )
    on conflict (id) do update set
      name = excluded.name, city = excluded.city, address = excluded.address,
      units = excluded.units, syndic = excluded.syndic, status = excluded.status, conformity = excluded.conformity
    where public.condos.syndic_id = v_syndic_id;

  elsif p_table = 'tickets' then
    insert into public.tickets (
      id, syndic_id, title, category, description, date, short_date, status, priority,
      condo_name, unit, author, resident_cpf, visible_to_resident, linked_pending_id, photos, history
    )
    values (
      v_clean->>'id', v_syndic_id, coalesce(v_clean->>'title', ''), coalesce(v_clean->>'category', 'Geral'),
      coalesce(v_clean->>'description', ''), coalesce(v_clean->>'date', ''), coalesce(v_clean->>'short_date', ''),
      coalesce(v_clean->>'status', 'Aberto'), coalesce(v_clean->>'priority', 'Média'),
      coalesce(v_clean->>'condo_name', ''), coalesce(v_clean->>'unit', ''), coalesce(v_clean->>'author', ''),
      coalesce(v_clean->>'resident_cpf', ''), coalesce((v_clean->>'visible_to_resident')::boolean, true),
      v_clean->>'linked_pending_id', coalesce(v_clean->'photos', '[]'::jsonb), coalesce(v_clean->'history', '[]'::jsonb)
    )
    on conflict (id) do update set
      title = excluded.title, category = excluded.category, description = excluded.description,
      status = excluded.status, priority = excluded.priority, condo_name = excluded.condo_name,
      unit = excluded.unit, visible_to_resident = excluded.visible_to_resident,
      linked_pending_id = excluded.linked_pending_id, photos = excluded.photos, history = excluded.history
    where public.tickets.syndic_id = v_syndic_id;

  elsif p_table = 'inspections' then
    insert into public.inspections (
      id, syndic_id, condo_name, type, date, time, status, inspector, observations, photos, checklist,
      unit, reference_inspection_id, audit_trail, digital_acceptance
    )
    values (
      v_clean->>'id', v_syndic_id, coalesce(v_clean->>'condo_name', ''), coalesce(v_clean->>'type', ''),
      coalesce(v_clean->>'date', ''), coalesce(v_clean->>'time', ''), coalesce(v_clean->>'status', 'Pendente'),
      coalesce(v_clean->>'inspector', ''), coalesce(v_clean->>'observations', ''),
      coalesce(v_clean->'photos', '[]'::jsonb), coalesce(v_clean->'checklist', '[]'::jsonb),
      coalesce(v_clean->>'unit', ''), v_clean->>'reference_inspection_id',
      coalesce(v_clean->'audit_trail', '{}'::jsonb), coalesce(v_clean->'digital_acceptance', '{}'::jsonb)
    )
    on conflict (id) do update set
      condo_name = excluded.condo_name, type = excluded.type, date = excluded.date, time = excluded.time,
      status = excluded.status, inspector = excluded.inspector, observations = excluded.observations,
      photos = excluded.photos, checklist = excluded.checklist, unit = excluded.unit,
      reference_inspection_id = excluded.reference_inspection_id,
      audit_trail = excluded.audit_trail, digital_acceptance = excluded.digital_acceptance
    where public.inspections.syndic_id = v_syndic_id;

  elsif p_table = 'pendings' then
    insert into public.pendings (id, syndic_id, title, subtitle, condo_name, date, priority, status, origin, linked_ticket_id)
    values (
      v_clean->>'id', v_syndic_id, coalesce(v_clean->>'title', ''), coalesce(v_clean->>'subtitle', ''),
      coalesce(v_clean->>'condo_name', ''), coalesce(v_clean->>'date', ''),
      coalesce(v_clean->>'priority', 'Média'), coalesce(v_clean->>'status', 'Em análise'),
      coalesce(v_clean->>'origin', 'Cadastro manual'), v_clean->>'linked_ticket_id'
    )
    on conflict (id) do update set
      title = excluded.title, subtitle = excluded.subtitle, condo_name = excluded.condo_name,
      date = excluded.date, priority = excluded.priority, status = excluded.status,
      origin = excluded.origin, linked_ticket_id = excluded.linked_ticket_id
    where public.pendings.syndic_id = v_syndic_id;

  elsif p_table = 'documents' then
    insert into public.documents (id, syndic_id, title, category, size, updated_at, summary)
    values (
      v_clean->>'id', v_syndic_id, coalesce(v_clean->>'title', ''), coalesce(v_clean->>'category', 'Geral'),
      coalesce(v_clean->>'size', 'PDF'), coalesce(v_clean->>'updated_at', ''), coalesce(v_clean->>'summary', '')
    )
    on conflict (id) do update set
      title = excluded.title, category = excluded.category, size = excluded.size,
      updated_at = excluded.updated_at, summary = excluded.summary
    where public.documents.syndic_id = v_syndic_id;

  elsif p_table = 'spaces' then
    insert into public.spaces (id, syndic_id, condo_name, name, subtitle, fee, rules, reservations)
    values (
      v_clean->>'id', v_syndic_id, coalesce(v_clean->>'condo_name', 'Todos'), coalesce(v_clean->>'name', ''),
      coalesce(v_clean->>'subtitle', ''), coalesce(v_clean->>'fee', ''),
      coalesce(v_clean->>'rules', ''), coalesce(v_clean->'reservations', '[]'::jsonb)
    )
    on conflict (id) do update set
      condo_name = excluded.condo_name, name = excluded.name, subtitle = excluded.subtitle,
      fee = excluded.fee, rules = excluded.rules, reservations = excluded.reservations
    where public.spaces.syndic_id = v_syndic_id;

  elsif p_table = 'notices' then
    insert into public.notices (id, syndic_id, title, date_label, category, content)
    values (
      v_clean->>'id', v_syndic_id, coalesce(v_clean->>'title', ''), coalesce(v_clean->>'date_label', ''),
      coalesce(v_clean->>'category', 'Aviso'), coalesce(v_clean->>'content', '')
    )
    on conflict (id) do update set
      title = excluded.title, date_label = excluded.date_label, category = excluded.category, content = excluded.content
    where public.notices.syndic_id = v_syndic_id;

  else
    return jsonb_build_object('ok', false, 'error', 'Tabela não permitida.');
  end if;

  return jsonb_build_object('ok', true);
end;
$$;

-- 4. RPC para exclusão segura pelo Administrador Delegado
create or replace function public.team_admin_delete_row(
  p_cpf text,
  p_password text,
  p_table text,
  p_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_syndic_id uuid;
begin
  v_syndic_id := public._verify_team_admin(p_cpf, p_password);

  if p_table = 'condos' then delete from public.condos where id = p_id and syndic_id = v_syndic_id;
  elsif p_table = 'residents' then delete from public.residents where id = p_id and syndic_id = v_syndic_id;
  elsif p_table = 'tickets' then delete from public.tickets where id = p_id and syndic_id = v_syndic_id;
  elsif p_table = 'inspections' then delete from public.inspections where id = p_id and syndic_id = v_syndic_id;
  elsif p_table = 'pendings' then delete from public.pendings where id = p_id and syndic_id = v_syndic_id;
  elsif p_table = 'documents' then delete from public.documents where id = p_id and syndic_id = v_syndic_id;
  elsif p_table = 'spaces' then delete from public.spaces where id = p_id and syndic_id = v_syndic_id;
  elsif p_table = 'notices' then delete from public.notices where id = p_id and syndic_id = v_syndic_id;
  else
    return jsonb_build_object('ok', false, 'error', 'Tabela não permitida.');
  end if;

  return jsonb_build_object('ok', true);
end;
$$;

-- 5. RPC para criação de morador / membro da equipe pelo Administrador Delegado
create or replace function public.team_admin_create_resident(
  p_cpf text,
  p_password text,
  p_id text,
  p_condo_id text,
  p_condo_name text,
  p_full_name text,
  p_res_cpf text,
  p_email text,
  p_unit text,
  p_res_password text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_syndic_id uuid;
begin
  v_syndic_id := public._verify_team_admin(p_cpf, p_password);

  insert into public.residents (
    id, syndic_id, condo_id, condo_name, full_name, cpf, email, unit, password_hash
  ) values (
    p_id, v_syndic_id, p_condo_id, p_condo_name, p_full_name, p_res_cpf,
    coalesce(p_email, ''), p_unit, crypt(p_res_password, gen_salt('bf'))
  );

  return jsonb_build_object('ok', true, 'id', p_id);
end;
$$;

grant execute on function public.resident_login_and_fetch(text, text) to anon, authenticated;
grant execute on function public.team_admin_upsert_row(text, text, text, jsonb) to anon, authenticated;
grant execute on function public.team_admin_delete_row(text, text, text, text) to anon, authenticated;
grant execute on function public.team_admin_create_resident(text, text, text, text, text, text, text, text, text, text) to anon, authenticated;

-- 4. Excluir Gestor (profiles.cpf) e Equipe (__VISTORIADOR__:/__ADMIN__:) da contagem de moradores e cota do plano
create or replace function public.enforce_resident_plan_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_max_units integer;
  v_plan_id text;
  v_syndic_cpf text;
  v_new_cpf text;
  v_current_count integer;
begin
  -- Equipe (vistoriadores e administradores delegados) não consome cota de unidades
  if coalesce(new.unit, '') like '__VISTORIADOR__:%' or coalesce(new.unit, '') like '__ADMIN__:%' then
    return new;
  end if;

  select p.max_unidades,
         coalesce(p.plan_id, 'essencial'),
         regexp_replace(coalesce(p.cpf, ''), '\D', '', 'g')
    into v_max_units, v_plan_id, v_syndic_cpf
  from public.profiles p
  where p.id = new.syndic_id;

  v_new_cpf := regexp_replace(coalesce(new.cpf, ''), '\D', '', 'g');
  if v_syndic_cpf <> '' and v_new_cpf = v_syndic_cpf then
    return new;
  end if;

  -- NULL ou -1 = ilimitado
  if v_max_units is null or v_max_units < 0 then
    return new;
  end if;

  select count(*) into v_current_count
  from public.residents r
  where r.syndic_id = new.syndic_id
    and r.id <> new.id
    and coalesce(r.unit, '') not like '__VISTORIADOR__:%'
    and coalesce(r.unit, '') not like '__ADMIN__:%'
    and (
      v_syndic_cpf = ''
      or regexp_replace(coalesce(r.cpf, ''), '\D', '', 'g') <> v_syndic_cpf
    );

  if v_current_count >= v_max_units then
    raise exception 'LIMITE_UNIDADES_ATINGIDO: Limite de % unidade(s)/morador(es) do plano (%) atingido.', v_max_units, v_plan_id
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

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
        'residentCount', (
          select count(*) from public.residents r
          where r.syndic_id = p.id
            and coalesce(r.unit, '') not like '__VISTORIADOR__:%'
            and coalesce(r.unit, '') not like '__ADMIN__:%'
            and (
              regexp_replace(coalesce(p.cpf, ''), '\D', '', 'g') = ''
              or regexp_replace(coalesce(r.cpf, ''), '\D', '', 'g') <> regexp_replace(coalesce(p.cpf, ''), '\D', '', 'g')
            )
        ),
        'teamCount', (
          select count(*) from public.residents r
          where r.syndic_id = p.id
            and (coalesce(r.unit, '') like '__VISTORIADOR__:%' or coalesce(r.unit, '') like '__ADMIN__:%')
        )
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

grant execute on function public.superadmin_list_managers() to authenticated;

notify pgrst, 'reload schema';
