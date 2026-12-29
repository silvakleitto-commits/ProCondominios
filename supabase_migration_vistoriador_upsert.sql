-- ============================================================================
-- ProCondominios - Migração: Persistência segura para Vistoriador (Equipe)
-- Permite que Vistoriadores ativos gravem registros operacionais
-- (inspections, pendings e tickets) via RPC team_admin_upsert_row usando
-- o syndic_id (UUID) do Gestor, mantendo bloqueio total para exclusões e
-- demais tabelas administrativas.
-- ============================================================================

create or replace function public._verify_team_member(
  p_cpf text,
  p_password text,
  p_allowed_roles text[] default array['admin', 'inspector']
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_res public.residents%rowtype;
  v_meta jsonb := '{}'::jsonb;
  v_role text := 'inspector';
  v_paused boolean := false;
begin
  select * into v_res
  from public.residents
  where regexp_replace(cpf, '\D', '', 'g') = regexp_replace(coalesce(p_cpf, ''), '\D', '', 'g')
    and status = 'Ativo'
    and coalesce(unit, '') like '__VISTORIADOR__:%'
  limit 1;

  if not found or v_res.password_hash <> crypt(coalesce(p_password, ''), v_res.password_hash) then
    raise exception 'ACESSO_NEGADO_EQUIPE: Credenciais da equipe inválidas.' using errcode = 'P0001';
  end if;

  begin
    v_meta := substring(v_res.unit from length('__VISTORIADOR__:') + 1)::jsonb;
  exception when others then
    v_meta := '{}'::jsonb;
  end;

  v_role := coalesce(v_meta->>'role', 'inspector');
  if not (v_role = any(p_allowed_roles)) then
    raise exception 'ACESSO_NEGADO_ADMIN: Perfil (%) não autorizado para esta operação.', v_role using errcode = 'P0001';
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

  return jsonb_build_object(
    'syndic_id', v_res.syndic_id,
    'role', v_role
  );
end;
$$;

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
  v_auth jsonb;
  v_syndic_id uuid;
  v_role text;
  v_clean jsonb;
begin
  v_auth := public._verify_team_member(p_cpf, p_password, array['admin', 'inspector']);
  v_syndic_id := (v_auth->>'syndic_id')::uuid;
  v_role := v_auth->>'role';

  if v_role = 'inspector' and p_table not in ('inspections', 'pendings', 'tickets') then
    raise exception 'ACESSO_NEGADO_ADMIN: Vistoriador não tem permissão para gravar em %.', p_table using errcode = 'P0001';
  end if;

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
      coalesce(v_clean->>'category', 'Aviso Geral'), coalesce(v_clean->>'content', '')
    )
    on conflict (id) do update set
      title = excluded.title, date_label = excluded.date_label, category = excluded.category, content = excluded.content
    where public.notices.syndic_id = v_syndic_id;

  else
    raise exception 'TABELA_INVALIDA: Tabela % não suportada.', p_table using errcode = 'P0001';
  end if;

  return jsonb_build_object('ok', true);
end;
$$;

grant execute on function public.team_admin_upsert_row(text, text, text, jsonb) to anon, authenticated;
notify pgrst, 'reload schema';
