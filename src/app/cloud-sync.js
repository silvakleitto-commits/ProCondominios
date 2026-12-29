import { logoutSession, openForcePasswordChangeModal } from './auth.js';
import { isInspectorUser } from './permissions.js';
import { renderAll } from './render.js';
import { AppState } from './state.js';
import { getTodayLabel, todayFormatted } from '../utils/format.js';
import { showToast } from '../utils/toast.js';

export function createPendingRecord({ title, subtitle, condoName, priority = 'Média', origin = 'Vistoria' }) {
  const newPend = {
    id: 'pend-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    title,
    subtitle: subtitle || 'Item pendente identificado na vistoria',
    condoName: condoName || 'Condomínio',
    date: todayFormatted().slice(0, 5),
    priority,
    status: 'Em análise',
    origin,
    linkedTicketId: null
  };
  AppState.db.pendings.unshift(newPend);
  syncAdminRow('pendings', {
    id: newPend.id,
    title: newPend.title,
    subtitle: newPend.subtitle,
    condo_name: newPend.condoName,
    date: newPend.date,
    priority: newPend.priority,
    status: newPend.status,
    origin: newPend.origin,
    linked_ticket_id: newPend.linkedTicketId
  });
  return newPend;
}
export function syncTicketRowCloud(t) {
  if (!t) return;
  const row = {
    id: t.id,
    title: t.title,
    category: t.category,
    description: t.description,
    date: t.date,
    short_date: t.shortDate,
    status: t.status,
    priority: t.priority,
    condo_name: t.condoName,
    unit: t.unit,
    author: t.author,
    visible_to_resident: t.visibleToResident,
    linked_pending_id: t.linkedPendingId,
    photos: t.photos,
    history: t.history
  };
  if (t.residentCpf) {
    row.resident_cpf = t.residentCpf;
  }
  syncAdminRow('tickets', row);
}
export function syncPendingRowCloud(p) {
  if (!p) return;
  syncAdminRow('pendings', {
    id: p.id,
    title: p.title,
    subtitle: p.subtitle,
    condo_name: p.condoName,
    date: p.date,
    priority: p.priority,
    status: p.status,
    origin: p.origin,
    linked_ticket_id: p.linkedTicketId
  });
}
export function syncAdminRow(table, row) {
  if (AppState.impersonatingManagerId) {
    showToast('Modo Espião (somente leitura): alterações não são gravadas na conta do gestor.');
    return Promise.resolve({ ok: false, error: 'Modo Espião (somente leitura).' });
  }
  const notifyCloudFailure = (res) => {
    if (res && res.ok === false && !res.localOnly) {
      showToast(`Erro ao salvar no servidor (${table}): ${res.error || 'Tente novamente.'}`);
    }
    return res;
  };
  const teamAuth = AppState.db.session?.teamAdminAuth;
  if (teamAuth?.cpf && teamAuth?.password && window.CondoCloud && window.CondoCloud.isCloudEnabled()) {
    return window.CondoCloud.teamAdminUpsertRowCloud({
      cpf: teamAuth.cpf,
      password: teamAuth.password,
      table,
      row
    }).then(notifyCloudFailure);
  }
  const syndicId = AppState.db.currentUser.admin?.id;
  if (!syndicId || !window.CondoCloud || !window.CondoCloud.isCloudEnabled()) {
    return Promise.resolve({ ok: true, localOnly: true });
  }
  return window.CondoCloud.upsertRowCloud(table, { ...row, syndic_id: syndicId }).then(notifyCloudFailure);
}
export function syncDeleteAdminRow(table, id) {
  if (AppState.impersonatingManagerId) {
    showToast('Modo Espião (somente leitura): exclusões não são gravadas na conta do gestor.');
    return;
  }
  const teamAuth = AppState.db.session?.teamAdminAuth;
  if (teamAuth?.cpf && teamAuth?.password && window.CondoCloud && window.CondoCloud.isCloudEnabled()) {
    window.CondoCloud.teamAdminDeleteRowCloud({
      cpf: teamAuth.cpf,
      password: teamAuth.password,
      table,
      id
    });
    return;
  }
  const syndicId = AppState.db.currentUser.admin?.id;
  if (!syndicId || !window.CondoCloud || !window.CondoCloud.isCloudEnabled()) return;
  window.CondoCloud.deleteRowCloud(table, id);
}
export async function syncCreateResident(payload) {
  if (!window.CondoCloud || !window.CondoCloud.isCloudEnabled() || !AppState.db.currentUser.admin?.id) {
    return { ok: true, localOnly: true };
  }
  const teamAuth = AppState.db.session?.teamAdminAuth;
  if (teamAuth?.cpf && teamAuth?.password) {
    return window.CondoCloud.teamAdminCreateResidentCloud({
      authCpf: teamAuth.cpf,
      authPassword: teamAuth.password,
      ...payload
    });
  }
  return window.CondoCloud.createResidentCloud(payload);
}
export async function syncDeleteResident(residentId) {
  if (!window.CondoCloud || !window.CondoCloud.isCloudEnabled()) return;
  const teamAuth = AppState.db.session?.teamAdminAuth;
  if (teamAuth?.cpf && teamAuth?.password) {
    await window.CondoCloud.teamAdminDeleteRowCloud({
      cpf: teamAuth.cpf,
      password: teamAuth.password,
      table: 'residents',
      id: residentId
    });
    return;
  }
  await window.CondoCloud.deleteResidentCloud(residentId);
}
export async function startSpyMode(managerId) {
  if (!managerId || !window.CondoCloud || !window.CondoCloud.isCloudEnabled()) return false;
  const res = await window.CondoCloud.impersonateManagerCloud(managerId);
  if (!res.ok) {
    showToast('Modo Espião: ' + (res.error || 'Acesso não autorizado.'));
    try { sessionStorage.removeItem('condogest_impersonate_id'); } catch (e) {}
    return false;
  }
  const mgr = res.manager || {};
  const ws = res.workspace || {};
  AppState.impersonatingManagerId = managerId;
  AppState.impersonatingManager = mgr;
  try { sessionStorage.setItem('condogest_impersonate_id', managerId); } catch (e) {}

  AppState.db.condos = ws.condos || [];
  AppState.db.residents = ws.residents || [];
  AppState.db.teamMembers = ws.teamMembers || [];
  AppState.db.boletos = ws.boletos || [];
  AppState.db.tickets = ws.tickets || [];
  AppState.db.inspections = ws.inspections || [];
  AppState.db.pendings = ws.pendings || [];
  AppState.db.documents = ws.documents || [];
  AppState.db.spaces = ws.spaces || [];
  AppState.db.notices = ws.notices || [];

  AppState.db.currentUser.admin = {
    id: mgr.id,
    name: (mgr.full_name || 'Gestor').split(' ')[0],
    fullName: mgr.full_name || mgr.email || 'Gestor',
    cpf: mgr.cpf || '',
    role: 'Síndico / Gestor (Modo Espião)',
    email: mgr.email || '',
    phone: mgr.phone || '',
    planId: mgr.plan_id || 'essencial',
    maxCondominios: mgr.max_condominios ?? null,
    maxUnidades: mgr.max_unidades ?? null,
    monthlyFee: Number(mgr.monthly_fee || 97),
    dueDate: mgr.due_date || '',
    billingStatus: mgr.billing_status || 'Em dia',
    paymentLink: mgr.payment_link || '',
    dateLabel: getTodayLabel()
  };
  AppState.db.session.isLoggedIn = true;
  AppState.db.session.activeRole = 'admin';
  AppState.db.session.residentAuth = null;
  AppState.viewMode = 'admin';
  AppState.adminScreen = 'adm-dashboard';
  renderAll();
  return true;
}
export function exitSpyMode() {
  AppState.impersonatingManagerId = null;
  AppState.impersonatingManager = null;
  try { sessionStorage.removeItem('condogest_impersonate_id'); } catch (e) {}
  AppState.db = window.CondoData.resetDB();
  window.location.href = 'gerenciamentoclientes/index.html';
}
export async function refreshAdminWorkspaceCloud(skipRenderIfModal = false) {
  if (AppState.impersonatingManagerId && window.CondoCloud && window.CondoCloud.isCloudEnabled()) {
    const res = await window.CondoCloud.impersonateManagerCloud(AppState.impersonatingManagerId);
    if (res.ok && res.workspace) {
      const ws = res.workspace;
      AppState.db.condos = ws.condos || [];
      AppState.db.residents = ws.residents || [];
      AppState.db.teamMembers = ws.teamMembers || [];
      AppState.db.boletos = ws.boletos || [];
      AppState.db.tickets = ws.tickets || [];
      AppState.db.inspections = ws.inspections || [];
      AppState.db.pendings = ws.pendings || [];
      AppState.db.documents = ws.documents || [];
      AppState.db.spaces = ws.spaces || [];
      AppState.db.notices = ws.notices || [];
      if (!(skipRenderIfModal && AppState.activeModal)) renderAll();
    }
    return;
  }

  const teamAuth = AppState.db.session?.teamAdminAuth;
  if (
    window.CondoCloud &&
    window.CondoCloud.isCloudEnabled() &&
    AppState.db.session?.isLoggedIn &&
    AppState.db.session?.activeRole === 'admin' &&
    teamAuth?.cpf &&
    teamAuth?.password
  ) {
    const res = await window.CondoCloud.loginResidentCloud({
      cpf: teamAuth.cpf,
      password: teamAuth.password
    });
    if (!res || !res.ok || !res.resident) {
      if (res?.suspended) {
        showToast(res.error || 'Acesso suspenso.');
        logoutSession();
      }
      return;
    }
    let meta = {};
    try { meta = JSON.parse(String(res.resident.unit || '').slice('__VISTORIADOR__:'.length)); } catch (e) {}
    if (meta.active === false || meta.role !== 'admin') {
      showToast('Seu acesso de Administrador foi desativado pelo Gestor.');
      logoutSession();
      return;
    }
    const mapped = window.CondoCloud.mapSyndicWorkspaceRows({
      condos: [],
      residents: res.residents || [],
      boletos: [],
      tickets: [],
      inspections: [],
      pendings: [],
      documents: [],
      spaces: [],
      notices: []
    });
    AppState.db.condos = res.condos || [];
    AppState.db.residents = mapped.residents || [];
    AppState.db.teamMembers = mapped.teamMembers || [];
    AppState.db.boletos = res.boletos || [];
    AppState.db.tickets = res.tickets || [];
    AppState.db.inspections = res.inspections || [];
    AppState.db.pendings = res.pendings || [];
    AppState.db.documents = res.documents || [];
    AppState.db.spaces = res.spaces || [];
    AppState.db.notices = res.notices || [];
    if (res.syndicProfile && AppState.db.currentUser.admin) {
      AppState.db.currentUser.admin.planId = res.syndicProfile.planId || AppState.db.currentUser.admin.planId;
      AppState.db.currentUser.admin.maxCondominios = res.syndicProfile.maxCondominios ?? null;
      AppState.db.currentUser.admin.maxUnidades = res.syndicProfile.maxUnidades ?? null;
    }
    window.CondoData.saveDB(AppState.db);
    if (!(skipRenderIfModal && AppState.activeModal)) {
      renderAll();
    }
    return;
  }

  if (
    window.CondoCloud &&
    window.CondoCloud.isCloudEnabled() &&
    AppState.db.session?.isLoggedIn &&
    AppState.db.session?.activeRole === 'admin' &&
    !isInspectorUser() &&
    AppState.db.currentUser.admin?.id
  ) {
    const workspace = await window.CondoCloud.fetchSyndicWorkspaceCloud(AppState.db.currentUser.admin.id);
    if (workspace) {
      const incomingEmpty = (workspace.condos?.length || 0) === 0
        && (workspace.residents?.length || 0) === 0
        && (workspace.tickets?.length || 0) === 0
        && (workspace.inspections?.length || 0) === 0;
      const localHasData = (AppState.db.condos?.length || 0) > 0
        || (AppState.db.residents?.length || 0) > 0
        || (AppState.db.tickets?.length || 0) > 0
        || (AppState.db.inspections?.length || 0) > 0;
      if (incomingEmpty && localHasData && !workspace.profileStatus) {
        return;
      }
      AppState.db.condos = workspace.condos;
      AppState.db.residents = workspace.residents;
      AppState.db.teamMembers = workspace.teamMembers || [];
      AppState.db.boletos = workspace.boletos;
      AppState.db.tickets = workspace.tickets;
      AppState.db.inspections = workspace.inspections;
      AppState.db.pendings = workspace.pendings;
      AppState.db.documents = workspace.documents;
      AppState.db.spaces = workspace.spaces;
      AppState.db.notices = workspace.notices;
      if (workspace.profileStatus && AppState.db.currentUser.admin) {
        if (workspace.profileStatus.access_paused) {
          showToast(workspace.profileStatus.paused_reason || 'Acesso suspenso.');
          logoutSession();
          return;
        }
        AppState.db.currentUser.admin.mustChangePassword = Boolean(workspace.profileStatus.must_change_password);
        if (workspace.profileStatus.plan_id) {
          AppState.db.currentUser.admin.planId = workspace.profileStatus.plan_id;
        }
        if (workspace.profileStatus.max_condominios !== undefined) {
          AppState.db.currentUser.admin.maxCondominios = workspace.profileStatus.max_condominios;
        }
        if (workspace.profileStatus.max_unidades !== undefined) {
          AppState.db.currentUser.admin.maxUnidades = workspace.profileStatus.max_unidades;
        }
      }
      window.CondoData.saveDB(AppState.db);
      if (AppState.db.currentUser.admin?.mustChangePassword && !AppState.activeModal) {
        openForcePasswordChangeModal();
        return;
      }
      if (!(skipRenderIfModal && AppState.activeModal)) {
        renderAll();
      }
    }
  }
}
export async function refreshResidentWorkspaceCloud(skipRenderIfModal = false) {
  const resAuth = AppState.db.session?.residentAuth;
  if (
    window.CondoCloud &&
    window.CondoCloud.isCloudEnabled() &&
    AppState.db.session?.isLoggedIn &&
    AppState.db.session?.activeRole === 'resident' &&
    resAuth?.cpf &&
    resAuth?.password
  ) {
    const res = await window.CondoCloud.loginResidentCloud({
      cpf: resAuth.cpf,
      password: resAuth.password
    });
    if (res && res.ok && res.resident) {
      AppState.db.currentUser.resident = res.resident;
      AppState.db.condos = res.condos || [];
      AppState.db.boletos = res.boletos || [];
      AppState.db.tickets = res.tickets || [];
      AppState.db.inspections = res.inspections || [];
      AppState.db.documents = res.documents || [];
      AppState.db.spaces = res.spaces || [];
      AppState.db.notices = res.notices || [];
      window.CondoData.saveDB(AppState.db);
      if (!(skipRenderIfModal && AppState.activeModal)) {
        renderAll();
      }
    }
  }
}
