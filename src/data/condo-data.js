import { getCloudConfig, saveCloudConfig, getSupabaseClient, isCloudEnabled } from '../config/supabase.js';

/**
 * CondoGest - Camada de Dados, Sessão e Integração Supabase
 * Funciona com Supabase na nuvem (multi-dispositivo) e mantém cache local em LocalStorage.
 */

const STORAGE_KEY = 'condogest_prod_db_v8';
const BACKUP_STORAGE_KEY = 'condogest_prod_backup_v8';
const LEGACY_STORAGE_KEYS = [
  'condogest_prod_db_v7',
  'condogest_prod_db_v6',
  'condogest_prod_db_v5',
  'condogest_prod_db_v4',
  'condogest_prod_db_v3'
];

const INITIAL_DATA = {
  session: {
    isLoggedIn: false,
    activeRole: null, // 'resident' | 'admin'
    loginChoiceRole: 'resident',
    authMode: 'login', // 'login' | 'signup'
    residentAuth: null // { cpf, password } usado para RPCs do morador no Supabase
  },
  currentUser: {
    resident: {
      id: null,
      name: 'Condômino',
      fullName: 'Condômino',
      cpf: '',
      email: '',
      unit: '',
      condoId: null,
      condoName: ''
    },
    admin: {
      id: null,
      name: 'Gestor',
      fullName: 'Gestor',
      cpf: '',
      role: 'Gestor / Administradora',
      email: '',
      phone: '',
      dateLabel: ''
    }
  },
  syndicAccounts: [],
  teamMembers: [],
  condos: [],
  residents: [],
  boletos: [],
  tickets: [],
  inspections: [],
  pendings: [],
  documents: [],
  spaces: [],
  notices: [],
  emergencyContacts: []
};

function createFreshDB() {
  return JSON.parse(JSON.stringify(INITIAL_DATA));
}

function clearLegacyStorage() {
  try {
    LEGACY_STORAGE_KEYS.forEach(key => localStorage.removeItem(key));
  } catch (e) {
    // Ignora erro caso localStorage não esteja disponível
  }
}

function normalizeDB(parsed) {
  const base = createFreshDB();
  return {
    session: { ...base.session, ...(parsed.session || {}) },
    currentUser: {
      resident: { ...base.currentUser.resident, ...(parsed.currentUser?.resident || {}) },
      admin: { ...base.currentUser.admin, ...(parsed.currentUser?.admin || {}) }
    },
    syndicAccounts: Array.isArray(parsed.syndicAccounts) ? parsed.syndicAccounts : [],
    teamMembers: Array.isArray(parsed.teamMembers) ? parsed.teamMembers : [],
    condos: Array.isArray(parsed.condos) ? parsed.condos : [],
    residents: Array.isArray(parsed.residents) ? parsed.residents : [],
    boletos: Array.isArray(parsed.boletos) ? parsed.boletos : [],
    tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
    inspections: Array.isArray(parsed.inspections) ? parsed.inspections : [],
    pendings: Array.isArray(parsed.pendings) ? parsed.pendings : [],
    documents: Array.isArray(parsed.documents) ? parsed.documents : [],
    spaces: Array.isArray(parsed.spaces) ? parsed.spaces : [],
    notices: Array.isArray(parsed.notices) ? parsed.notices : [],
    emergencyContacts: Array.isArray(parsed.emergencyContacts) ? parsed.emergencyContacts : []
  };
}

function hasNonEmptyWorkspaceData(db) {
  if (!db) return false;
  return ['condos', 'residents', 'teamMembers', 'tickets', 'inspections', 'pendings', 'documents', 'spaces', 'notices']
    .some(k => Array.isArray(db[k]) && db[k].length > 0);
}

export function loadDB() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = normalizeDB(JSON.parse(raw));
      if (hasNonEmptyWorkspaceData(parsed)) return parsed;
      // Se o registro principal estiver vazio, tenta restaurar dados de backup/legado preservando a sessão
      for (const key of [BACKUP_STORAGE_KEY, ...LEGACY_STORAGE_KEYS]) {
        const bRaw = localStorage.getItem(key);
        if (!bRaw) continue;
        try {
          const bParsed = normalizeDB(JSON.parse(bRaw));
          if (hasNonEmptyWorkspaceData(bParsed)) {
            bParsed.session = parsed.session;
            bParsed.currentUser = parsed.currentUser?.admin?.id || parsed.currentUser?.resident?.id ? parsed.currentUser : bParsed.currentUser;
            return bParsed;
          }
        } catch (e) {}
      }
      return parsed;
    }
    for (const key of [BACKUP_STORAGE_KEY, ...LEGACY_STORAGE_KEYS]) {
      const bRaw = localStorage.getItem(key);
      if (!bRaw) continue;
      try {
        const bParsed = normalizeDB(JSON.parse(bRaw));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(bParsed));
        return bParsed;
      } catch (e) {}
    }
    const fresh = createFreshDB();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    return fresh;
  } catch (e) {
    console.error('Erro ao carregar dados do LocalStorage:', e);
    return createFreshDB();
  }
}

export function saveDB(db) {
  try {
    const serialized = JSON.stringify(db);
    localStorage.setItem(STORAGE_KEY, serialized);
    if (hasNonEmptyWorkspaceData(db)) {
      localStorage.setItem(BACKUP_STORAGE_KEY, serialized);
    }
  } catch (e) {
    console.error('Erro ao salvar dados no LocalStorage:', e);
  }
}

export function resetDB() {
  clearLegacyStorage();
  const fresh = createFreshDB();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  return fresh;
}

/* ==========================================================================
   Cliente Supabase (Nuvem)
   ========================================================================== */

async function signupSyndicCloud({ fullName, cpf, email, phone, password, planId = 'essencial', inviteCode = '' }) {
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, error: 'Supabase não configurado.' };

  const chosenPlan = planId || 'essencial';
  const feeMap = { essencial: 97, profissional: 197, administradora: 347 };
  const chosenFee = feeMap[chosenPlan] || 97;

  const { data, error } = await sb.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, cpf }
    }
  });
  if (error) return { ok: false, error: error.message };

  const user = data.user;
  if (!user) return { ok: false, error: 'Não foi possível criar o usuário.' };

  let activatedWithCode = false;
  let trialDays = 0;
  let activePlanId = chosenPlan;
  let invalidCodeWarning = '';

  if (data.session) {
    const todayIso = new Date().toISOString().slice(0, 10);
    const { error: profErr } = await sb.from('profiles').upsert({
      id: user.id,
      full_name: fullName,
      cpf,
      email,
      phone: phone || '',
      role: 'admin',
      plan_id: chosenPlan,
      monthly_fee: chosenFee,
      billing_status: 'Aguardando Pagamento',
      due_date: todayIso,
      access_paused: true,
      paused_reason: 'Cadastro recebido! Conclua a assinatura ou informe um código de liberação ao suporte para ativar seu acesso.'
    });
    if (profErr) return { ok: false, error: profErr.message };

    const cleanCode = String(inviteCode || '').trim();
    if (cleanCode) {
      const { data: codeRes, error: codeErr } = await sb.rpc('redeem_invite_code_for_syndic', { p_code: cleanCode });
      if (!codeErr && codeRes && codeRes.ok) {
        activatedWithCode = true;
        trialDays = Number(codeRes.trialDays || 14);
        activePlanId = codeRes.planId || chosenPlan;
      } else {
        invalidCodeWarning = codeRes?.error || codeErr?.message || 'Código de liberação inválido.';
      }
    }

    if (!activatedWithCode) {
      await sb.auth.signOut().catch(() => {});
    }
  }

  return {
    ok: true,
    needsEmailConfirm: !data.session,
    pendingPayment: Boolean(data.session && !activatedWithCode),
    activatedWithCode,
    trialDays,
    planId: activePlanId,
    invalidCodeWarning,
    userId: user.id
  };
}

async function loginSyndicCloud({ email, identifier, password }) {
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, error: 'Supabase não configurado.' };

  let loginEmail = String(email || identifier || '').trim();
  if (!loginEmail.includes('@')) {
    const cleanCpf = loginEmail.replace(/\D/g, '');
    if (cleanCpf.length !== 11) {
      return { ok: false, error: 'Informe um e-mail válido ou CPF com 11 dígitos.' };
    }

    let resolvedEmail = '';
    const rpcRes = await sb.rpc('get_syndic_email_by_cpf', { p_cpf: cleanCpf });
    if (!rpcRes.error && rpcRes.data) {
      resolvedEmail = String(rpcRes.data).trim();
    } else {
      const formattedCpf = cleanCpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
      const profLookup = await sb
        .from('profiles')
        .select('email')
        .or(`cpf.eq.${formattedCpf},cpf.eq.${cleanCpf}`)
        .limit(1)
        .maybeSingle();
      if (!profLookup.error && profLookup.data?.email) {
        resolvedEmail = String(profLookup.data.email).trim();
      } else if (rpcRes.error && /does not exist|PGRST202/i.test(String(rpcRes.error.message || rpcRes.error.code || ''))) {
        return { ok: false, error: 'Login por CPF requer executar a função get_syndic_email_by_cpf no Supabase (supabase_schema.sql). Entre com seu e-mail.' };
      }
    }

    if (!resolvedEmail) {
      return { ok: false, error: 'CPF não encontrado. Verifique o CPF ou entre com seu e-mail.' };
    }
    loginEmail = resolvedEmail;
  }

  const { data, error } = await sb.auth.signInWithPassword({ email: loginEmail, password });
  if (error) return { ok: false, error: error.message };

  const user = data.user;
  let { data: profile } = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();

  if (!profile) {
    const meta = user.user_metadata || {};
    const fallbackProfile = {
      id: user.id,
      full_name: meta.full_name || loginEmail.split('@')[0],
      cpf: meta.cpf || '',
      email: user.email || loginEmail,
      phone: '',
      role: 'admin'
    };
    await sb.from('profiles').upsert(fallbackProfile);
    profile = fallbackProfile;
  } else if (!profile.cpf && user.user_metadata?.cpf) {
    profile.cpf = user.user_metadata.cpf;
    await sb.from('profiles').update({ cpf: profile.cpf }).eq('id', user.id);
  }

  if (profile && profile.access_paused) {
    await sb.auth.signOut().catch(() => {});
    return {
      ok: false,
      suspended: true,
      error: profile.paused_reason || 'Acesso temporariamente suspenso por pendência financeira. Entre em contato com o suporte ProCondomínios.'
    };
  }

  return { ok: true, profile };
}

async function fetchSyndicWorkspaceCloud(syndicId) {
  const sb = getSupabaseClient();
  if (!sb || !syndicId) return null;

  // Proteção anti-extinção: nunca sobrescrever cache local se a sessão JWT do Supabase não estiver ativa
  const { data: sessionData, error: sessionErr } = await sb.auth.getSession();
  if (sessionErr || !sessionData?.session?.user || sessionData.session.user.id !== syndicId) {
    return null;
  }

  const [
    condosRes,
    residentsRes,
    boletosRes,
    ticketsRes,
    inspectionsRes,
    pendingsRes,
    documentsRes,
    spacesRes,
    noticesRes,
    profileRes
  ] = await Promise.all([
    sb.from('condos').select('*').eq('syndic_id', syndicId).order('created_at', { ascending: false }),
    sb.from('residents').select('id,syndic_id,condo_id,condo_name,full_name,cpf,email,unit,status,created_at').eq('syndic_id', syndicId).order('created_at', { ascending: false }),
    sb.from('boletos').select('*').eq('syndic_id', syndicId).order('created_at', { ascending: false }),
    sb.from('tickets').select('*').eq('syndic_id', syndicId).order('created_at', { ascending: false }),
    sb.from('inspections').select('*').eq('syndic_id', syndicId).order('created_at', { ascending: false }),
    sb.from('pendings').select('*').eq('syndic_id', syndicId).order('created_at', { ascending: false }),
    sb.from('documents').select('*').eq('syndic_id', syndicId).order('created_at', { ascending: false }),
    sb.from('spaces').select('*').eq('syndic_id', syndicId).order('created_at', { ascending: true }),
    sb.from('notices').select('*').eq('syndic_id', syndicId).order('created_at', { ascending: false }),
    sb.from('profiles').select('must_change_password,access_paused,paused_reason,plan_id,max_condominios,max_unidades').eq('id', syndicId).maybeSingle()
  ]);

  const anyErr = [condosRes, residentsRes, boletosRes, ticketsRes, inspectionsRes, pendingsRes, documentsRes, spacesRes, noticesRes, profileRes]
    .some(r => Boolean(r && r.error));
  if (anyErr || !profileRes?.data) {
    return null;
  }

  const ws = mapSyndicWorkspaceRows({
    condos: condosRes.data || [],
    residents: residentsRes.data || [],
    boletos: boletosRes.data || [],
    tickets: ticketsRes.data || [],
    inspections: inspectionsRes.data || [],
    pendings: pendingsRes.data || [],
    documents: documentsRes.data || [],
    spaces: spacesRes.data || [],
    notices: noticesRes.data || []
  });
  ws.profileStatus = profileRes?.data || null;
  return ws;
}

function mapSyndicWorkspaceRows({ condos, residents, boletos, tickets, inspections, pendings, documents, spaces, notices }) {
  const condosRes = { data: condos };
  const residentsRes = { data: residents };
  const boletosRes = { data: boletos };
  const ticketsRes = { data: tickets };
  const inspectionsRes = { data: inspections };
  const pendingsRes = { data: pendings };
  const documentsRes = { data: documents };
  const spacesRes = { data: spaces };
  const noticesRes = { data: notices };
  return {
    condos: (condosRes.data || []).map(c => ({
      id: c.id,
      name: c.name,
      city: c.city,
      address: c.address,
      units: c.units,
      syndic: c.syndic,
      status: c.status,
      conformity: c.conformity
    })),
    residents: (residentsRes.data || []).filter(r => !String(r.unit || '').startsWith('__VISTORIADOR__:')).map(r => ({
      id: r.id,
      condoId: r.condo_id,
      condoName: r.condo_name,
      fullName: r.full_name,
      cpf: r.cpf,
      email: r.email,
      unit: r.unit,
      status: r.status
    })),
    teamMembers: (residentsRes.data || []).filter(r => String(r.unit || '').startsWith('__VISTORIADOR__:')).map(r => {
      let meta = {};
      try { meta = JSON.parse(String(r.unit).slice('__VISTORIADOR__:'.length)); } catch (e) {}
      const cleanCpf = String(r.cpf || '').replace(/\D/g, '');
      return {
        id: r.id,
        name: r.full_name,
        cpf: cleanCpf,
        password: meta.password || cleanCpf.slice(0, 6),
        teamRole: meta.role === 'admin' ? 'admin' : 'inspector',
        role: meta.role === 'admin' ? 'Administrador' : 'Vistoriador',
        active: meta.active !== false,
        condos: Array.isArray(meta.condos) ? meta.condos : ['Todos'],
        permissions: meta.permissions || { dashboard: true, agenda: true, vistoria: true, pendencias: true, chamados: true, relatorio: true },
        createdAt: r.created_at || ''
      };
    }),
    boletos: (boletosRes.data || []).map(b => ({
      id: b.id,
      condoName: b.condo_name,
      residentCpf: b.resident_cpf,
      month: b.month,
      type: b.type,
      dueDate: b.due_date,
      paidDate: b.paid_date,
      amount: Number(b.amount || 0),
      status: b.status,
      unit: b.unit,
      barcode: b.barcode,
      receiptId: b.receipt_id,
      breakdown: b.breakdown || []
    })),
    tickets: (ticketsRes.data || []).map(t => ({
      id: t.id,
      title: t.title,
      category: t.category,
      description: t.description,
      date: t.date,
      shortDate: t.short_date,
      status: t.status,
      priority: t.priority,
      condoName: t.condo_name,
      unit: t.unit,
      author: t.author,
      residentCpf: t.resident_cpf || '',
      visibleToResident: t.visible_to_resident,
      linkedPendingId: t.linked_pending_id,
      photos: t.photos || [],
      history: t.history || []
    })),
    inspections: (inspectionsRes.data || []).map(i => ({
      id: i.id,
      condoName: i.condo_name,
      type: i.type,
      date: i.date,
      time: i.time,
      status: i.status,
      inspector: i.inspector,
      observations: i.observations,
      photos: i.photos || [],
      checklist: i.checklist || [],
      unit: i.unit || '',
      referenceInspectionId: i.reference_inspection_id || null,
      auditTrail: i.audit_trail || {},
      digitalAcceptance: i.digital_acceptance || {}
    })),
    pendings: (pendingsRes.data || []).map(p => ({
      id: p.id,
      title: p.title,
      subtitle: p.subtitle,
      condoName: p.condo_name,
      date: p.date,
      priority: p.priority,
      status: p.status,
      origin: p.origin,
      linkedTicketId: p.linked_ticket_id
    })),
    documents: (documentsRes.data || []).map(d => {
      const rawSize = String(d.size || 'PDF');
      const [baseSize, encodedCondos] = rawSize.split('|');
      const targetCondos = encodedCondos
        ? encodedCondos.split(',').map(s => s.trim()).filter(Boolean)
        : ['Todos'];
      return {
        id: d.id,
        title: d.title,
        category: d.category,
        size: baseSize || 'PDF',
        targetCondos: targetCondos.length ? targetCondos : ['Todos'],
        updatedAt: d.updated_at,
        summary: d.summary
      };
    }),
    spaces: (spacesRes.data || []).map(s => ({
      id: s.id,
      condoName: s.condo_name || 'Todos',
      name: s.name,
      subtitle: s.subtitle,
      fee: s.fee,
      rules: s.rules,
      reservations: s.reservations || []
    })),
    notices: (noticesRes.data || []).map(n => ({
      id: n.id,
      title: n.title,
      dateLabel: n.date_label,
      category: n.category,
      content: n.content
    }))
  };
}

async function loginResidentCloud({ cpf, password }) {
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, error: 'Supabase não configurado.' };

  const { data, error } = await sb.rpc('resident_login_and_fetch', {
    p_cpf: cpf,
    p_password: password
  });
  if (error) return { ok: false, error: error.message };
  if (!data || !data.ok) return { ok: false, error: data?.error || 'Falha no login do morador.' };
  return data;
}

async function createResidentCloud({ id, condoId, condoName, fullName, cpf, email, unit, password }) {
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, error: 'Supabase não configurado.' };

  const { data, error } = await sb.rpc('create_resident_account', {
    p_id: id,
    p_condo_id: condoId,
    p_condo_name: condoName,
    p_full_name: fullName,
    p_cpf: cpf,
    p_email: email || '',
    p_unit: unit,
    p_password: password
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true, data };
}

async function deleteResidentCloud(residentId) {
  const sb = getSupabaseClient();
  if (!sb) return;
  await sb.from('residents').delete().eq('id', residentId);
}

async function upsertRowCloud(table, row) {
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, error: 'Supabase não configurado.' };
  const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (row && Object.prototype.hasOwnProperty.call(row, 'syndic_id') && !uuidRe.test(String(row.syndic_id || ''))) {
    return { ok: false, error: 'Identificador do gestor inválido (UUID ausente).' };
  }
  const { error } = await sb.from(table).upsert(row);
  if (error) {
    console.error(`Erro Supabase (${table}):`, error);
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

async function deleteRowCloud(table, id) {
  const sb = getSupabaseClient();
  if (!sb) return;
  await sb.from(table).delete().eq('id', id);
}

async function uploadPhotoCloud(dataUrl, folder = 'pendencias') {
  const sb = getSupabaseClient();
  if (!sb || !dataUrl) return null;
  if (String(dataUrl).startsWith('http://') || String(dataUrl).startsWith('https://')) {
    return dataUrl;
  }
  const match = String(dataUrl).match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  const mime = match[1];
  const b64 = match[2];
  const ext = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : 'jpg';
  try {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const blob = new Blob([bytes], { type: mime });
    const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await sb.storage.from('condo-photos').upload(filePath, blob, {
      contentType: mime,
      upsert: false
    });
    if (error) {
      console.error('Erro upload condo-photos:', error);
      return null;
    }
    const { data } = sb.storage.from('condo-photos').getPublicUrl(filePath);
    return data?.publicUrl || null;
  } catch (e) {
    console.error('Erro ao enviar foto para Storage:', e);
    return null;
  }
}

async function impersonateManagerCloud(managerId) {
  const sb = getSupabaseClient();
  if (!sb || !managerId) return { ok: false, error: 'Supabase não configurado.' };
  const { data, error } = await sb.rpc('superadmin_impersonate_manager', { p_manager_id: managerId });
  if (error) return { ok: false, error: error.message };
  if (!data || !data.ok) return { ok: false, error: data?.error || 'Falha ao carregar visão do gestor.' };
  return {
    ok: true,
    manager: data.manager,
    workspace: mapSyndicWorkspaceRows(data)
  };
}

async function changeSyndicPasswordCloud(newPassword) {
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, error: 'Supabase não configurado.' };
  const { data: userRes, error: authErr } = await sb.auth.updateUser({ password: newPassword });
  if (authErr) return { ok: false, error: authErr.message };
  const uid = userRes?.user?.id;
  if (uid) {
    const { error: profErr } = await sb.from('profiles').update({ must_change_password: false }).eq('id', uid);
    if (profErr) return { ok: false, error: profErr.message };
  }
  return { ok: true };
}

async function acceptInspectionResidentCloud({ cpf, password, inspectionId, fullName, document, signatureData, userAgent }) {
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, error: 'Supabase não configurado.' };
  const { data, error } = await sb.rpc('resident_accept_inspection', {
    p_cpf: cpf,
    p_password: password,
    p_inspection_id: inspectionId,
    p_full_name: fullName || '',
    p_document: document || '',
    p_signature_data: signatureData || '',
    p_user_agent: userAgent || ''
  });
  if (error) return { ok: false, error: error.message };
  if (!data || !data.ok) return { ok: false, error: data?.error || 'Falha ao registrar aceite digital.' };
  return data;
}

async function teamAdminUpsertRowCloud({ cpf, password, table, row }) {
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, error: 'Supabase não configurado.' };
  const { data, error } = await sb.rpc('team_admin_upsert_row', {
    p_cpf: cpf,
    p_password: password,
    p_table: table,
    p_row: row
  });
  if (error) return { ok: false, error: error.message };
  if (data && data.ok === false) return { ok: false, error: data.error || 'Falha ao salvar.' };
  return { ok: true };
}

async function teamAdminDeleteRowCloud({ cpf, password, table, id }) {
  const sb = getSupabaseClient();
  if (!sb) return { ok: false };
  const { data, error } = await sb.rpc('team_admin_delete_row', {
    p_cpf: cpf,
    p_password: password,
    p_table: table,
    p_id: id
  });
  if (error) return { ok: false, error: error.message };
  return { ok: Boolean(data?.ok) };
}

async function teamAdminCreateResidentCloud({ authCpf, authPassword, id, condoId, condoName, fullName, cpf, email, unit, password }) {
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, error: 'Supabase não configurado.' };
  const { data, error } = await sb.rpc('team_admin_create_resident', {
    p_cpf: authCpf,
    p_password: authPassword,
    p_id: id,
    p_condo_id: condoId,
    p_condo_name: condoName,
    p_full_name: fullName,
    p_res_cpf: cpf,
    p_email: email || '',
    p_unit: unit,
    p_res_password: password
  });
  if (error) return { ok: false, error: error.message };
  if (data && data.ok === false) return { ok: false, error: data.error || 'Falha ao cadastrar morador.' };
  return { ok: true, data };
}

async function logoutCloud() {
  const sb = getSupabaseClient();
  if (!sb) return;
  await sb.auth.signOut({ scope: 'local' }).catch(() => {});
}

window.CondoData = {
  loadDB,
  saveDB,
  resetDB
};

window.CondoCloud = {
  getCloudConfig,
  saveCloudConfig,
  getSupabaseClient,
  isCloudEnabled,
  signupSyndicCloud,
  loginSyndicCloud,
  fetchSyndicWorkspaceCloud,
  impersonateManagerCloud,
  changeSyndicPasswordCloud,
  loginResidentCloud,
  createResidentCloud,
  deleteResidentCloud,
  upsertRowCloud,
  deleteRowCloud,
  uploadPhotoCloud,
  acceptInspectionResidentCloud,
  teamAdminUpsertRowCloud,
  teamAdminDeleteRowCloud,
  teamAdminCreateResidentCloud,
  mapSyndicWorkspaceRows,
  logoutCloud
};
