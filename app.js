/**
 * ProCondominios - Sistema Web de Gestão Condominial
 * Layout de Site Normal (Sem moldura de celular), com:
 * 1) Portal de Login Inicial (Escolha Gestor ou Inquilino)
 * 2) Menu Lateral + Topo + Área de Conteúdo Responsiva
 * 3) Banco de Dados Limpo para preenchimento manual nos testes locais
 */

const AppState = {
  db: window.CondoData.loadDB(),
  viewMode: 'resident', // 'resident' | 'admin'

  // Telas atuais
  residentScreen: 'res-home', // 'res-home','res-novo-chamado','res-meus-chamados','res-documentos','res-reservas'
  adminScreen: 'adm-dashboard', // 'adm-dashboard','adm-condominios','adm-condominos','adm-agenda','adm-vistoria','adm-pendencias','adm-chamados','adm-relatorio'

  // Abas internas
  myTicketsTab: 'Em aberto',
  docsTab: 'Regulamentos',
  reservasTab: 'Reservas',
  calendarYear: new Date().getFullYear(),
  calendarMonth: new Date().getMonth(),
  calendarSpaceFilter: 'ALL',
  resReportStart: new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10),
  resReportEnd: new Date().toISOString().slice(0, 10),
  resReportError: '',

  condosTab: 'Ativos',
  condosSearch: '',
  selectedCondoId: null,
  condominosTab: 'Lista', // 'Lista' | 'Importar' | 'Exportar'
  condominosSearch: '',
  condominosCondoFilter: 'Todos',
  exportCondoIds: null,
  admSpacesCondoFilter: 'Todos',
  admSelectedSpaceId: null,
  admCalendarYear: new Date().getFullYear(),
  admCalendarMonth: new Date().getMonth(),
  importCondoId: '',
  importIsOwner: false,
  importPasteText: '',
  importPreviewRows: [],
  importInProgress: false,
  importProgressText: '',
  activeInspectionId: null,
  vistoriaTab: 'Checklist',
  admPendingsTab: 'Em análise',
  admPendingsCondoFilter: 'Todos',
  admTicketsTab: 'Abertos',
  admTicketsCondoFilter: 'Todos',
  admTicketsSearch: '',
  admAgendaCondoFilter: 'Todos',
  admEmergenciaCondoFilter: 'Todos',
  relatorioTab: 'Resumo',
  relatorioType: 'vistoria',
  relatorioCondoFilter: 'Todos',
  relatorioStatusFilter: 'Todos',
  admDocsTab: 'Todos',
  admDocsCondoFilter: 'Todos',
  qrCustomLabel: '',
  qrCustomUrl: '',
  qrSelectedCondo: 'Todos',

  authLoading: false,
  publicView: 'landing', // 'landing' | 'login'
  draftPhotos: [],
  mobileDrawerOpen: false,
  activeModal: null
};

const Icons = {
  buildingLogo: `<svg width="34" height="34" viewBox="0 0 48 48" fill="none">
    <path d="M8 40V18L22 10V40" fill="#2563eb" fill-opacity="0.35" stroke="white" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M22 40V14L38 20V40" fill="#38bdf8" fill-opacity="0.3" stroke="#93c5fd" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M4 40H44" stroke="white" stroke-width="3.2" stroke-linecap="round"/>
  </svg>`,
  back: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>`,
  logout: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#f87171" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
  home: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1V9.5z" fill="#38bdf8" fill-opacity="0.25" stroke="#38bdf8" stroke-width="2.1"/></svg>`,
  barcode: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round"><path d="M3 5v14M7 5v14M11 5v14M15 5v14M19 5v14M21 5v14"/></svg>`,
  calendar: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3" fill="#fbbf24" fill-opacity="0.22" stroke="#f59e0b" stroke-width="2.1"/><line x1="16" y1="2" x2="16" y2="6" stroke="#f59e0b" stroke-width="2.2"/><line x1="8" y1="2" x2="8" y2="6" stroke="#f59e0b" stroke-width="2.2"/><line x1="3" y1="10" x2="21" y2="10" stroke="#f59e0b" stroke-width="2.1"/></svg>`,
  wrench: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" fill="#fb923c" fill-opacity="0.25" stroke="#f97316" stroke-width="2.1"/></svg>`,
  doc: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" fill="#818cf8" fill-opacity="0.24" stroke="#6366f1" stroke-width="2.1"/><polyline points="14 2 14 8 20 8" stroke="#6366f1" stroke-width="2.1"/><line x1="16" y1="13" x2="8" y2="13" stroke="#818cf8" stroke-width="2.1"/><line x1="16" y1="17" x2="8" y2="17" stroke="#818cf8" stroke-width="2.1"/></svg>`,
  megaphone: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l18-5v12L3 14v-3z" fill="#22d3ee" fill-opacity="0.25" stroke="#06b6d4" stroke-width="2.1"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" stroke="#06b6d4" stroke-width="2.1"/></svg>`,
  pool: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M2 16c2-1 4-1 6 0s4 1 6 0 4-1 6 0" stroke="#2dd4bf" stroke-width="2.2"/><path d="M2 20c2-1 4-1 6 0s4 1 6 0 4-1 6 0" stroke="#2dd4bf" stroke-width="2.2"/><path d="M7 12V4a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v8" fill="#2dd4bf" fill-opacity="0.22" stroke="#14b8a6" stroke-width="2.1"/></svg>`,
  check: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  copy: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
  camera: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" fill="#3b82f6" fill-opacity="0.2" stroke="#2563eb" stroke-width="2"/><circle cx="12" cy="13" r="4" fill="#60a5fa" fill-opacity="0.35" stroke="#2563eb" stroke-width="2"/></svg>`,
  chevronRight: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`,
  clipboard: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" fill="#34d399" fill-opacity="0.24" stroke="#10b981" stroke-width="2.1"/><rect x="8" y="2" width="8" height="4" rx="1" fill="#34d399" fill-opacity="0.4" stroke="#10b981" stroke-width="2.1"/></svg>`,
  building: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2" fill="#60a5fa" fill-opacity="0.24" stroke="#3b82f6" stroke-width="2.1"/><line x1="9" y1="6" x2="9" y2="6.01" stroke="#fde047" stroke-width="2.6"/><line x1="15" y1="6" x2="15" y2="6.01" stroke="#fde047" stroke-width="2.6"/><line x1="9" y1="10" x2="9" y2="10.01" stroke="#fde047" stroke-width="2.6"/><line x1="15" y1="10" x2="15" y2="10.01" stroke="#fde047" stroke-width="2.6"/><line x1="9" y1="14" x2="9" y2="14.01" stroke="#fde047" stroke-width="2.6"/><line x1="15" y1="14" x2="15" y2="14.01" stroke="#fde047" stroke-width="2.6"/><path d="M9 22v-4h6v4" stroke="#3b82f6" stroke-width="2.1"/></svg>`,
  users: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" fill="#a78bfa" fill-opacity="0.22" stroke="#8b5cf6" stroke-width="2.1"/><circle cx="9" cy="7" r="4" fill="#a78bfa" fill-opacity="0.3" stroke="#8b5cf6" stroke-width="2.1"/><path d="M23 21v-2a4 4 0 0 0-3-3.87" stroke="#a78bfa" stroke-width="2.1"/><path d="M16 3.13a4 4 0 0 1 0 7.75" stroke="#a78bfa" stroke-width="2.1"/></svg>`,
  phone: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" fill="#fb7185" fill-opacity="0.25" stroke="#f43f5e" stroke-width="2.1"/></svg>`,
  qr: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1" fill="#38bdf8" fill-opacity="0.25" stroke="#38bdf8" stroke-width="2"/><rect x="14" y="3" width="7" height="7" rx="1" fill="#38bdf8" fill-opacity="0.25" stroke="#38bdf8" stroke-width="2"/><rect x="3" y="14" width="7" height="7" rx="1" fill="#38bdf8" fill-opacity="0.25" stroke="#38bdf8" stroke-width="2"/><path d="M14 14h3v3h-3zM19 14h2v2h-2zM14 19h2v2h-2zM18 18h3v3h-3z" stroke="#38bdf8" stroke-width="2"/></svg>`
};

function showToast(msg) {
  const existing = document.querySelector('.toast-notification');
  if (existing) existing.remove();

  const el = document.createElement('div');
  el.className = 'toast-notification';
  el.innerHTML = `<span>✓</span> <span>${msg}</span>`;
  document.body.appendChild(el);
  setTimeout(() => {
    if (el.parentNode) el.remove();
  }, 3200);
}

function formatBRL(val) {
  return Number(val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function todayFormatted() {
  return new Date().toLocaleDateString('pt-BR');
}

/* ==========================================================================
   Autenticação e Controle de Sessão
   ========================================================================== */
function selectLoginRole(role) {
  AppState.db.session.loginChoiceRole = role;
  if (role === 'resident') {
    AppState.db.session.authMode = 'login';
  }
  window.CondoData.saveDB(AppState.db);
  renderAll();
}

function setAuthMode(mode) {
  AppState.db.session.authMode = mode;
  window.CondoData.saveDB(AppState.db);
  renderAll();
}

function formatCPFMask(input) {
  let v = input.value.replace(/\D/g, '').slice(0, 11);
  if (v.length > 9) {
    v = v.replace(/(\d{3})(\d{3})(\d{3})(\d{1,2})/, '$1.$2.$3-$4');
  } else if (v.length > 6) {
    v = v.replace(/(\d{3})(\d{3})(\d{1,3})/, '$1.$2.$3');
  } else if (v.length > 3) {
    v = v.replace(/(\d{3})(\d{1,3})/, '$1.$2');
  }
  input.value = v;
}

function getTodayLabel() {
  return new Date().toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
}

async function handleSyndicSignupSubmit(e) {
  e.preventDefault();
  const fullName = document.getElementById('signupNameInput')?.value.trim() || '';
  const cpf = document.getElementById('signupCpfInput')?.value.trim() || '';
  const email = document.getElementById('signupEmailInput')?.value.trim().toLowerCase() || '';
  const phone = document.getElementById('signupPhoneInput')?.value.trim() || '';
  const password = document.getElementById('signupPassInput')?.value || '';
  const planId = document.getElementById('signupPlanInput')?.value || 'essencial';
  const inviteCode = document.getElementById('signupInviteCodeInput')?.value.trim() || '';

  if (!fullName || !cpf || !email || password.length < 6) {
    showToast('Preencha nome, CPF, e-mail e senha (mín. 6 caracteres).');
    return;
  }

  if (window.CondoCloud && window.CondoCloud.isCloudEnabled()) {
    AppState.authLoading = true;
    renderAll();

    const res = await window.CondoCloud.signupSyndicCloud({ fullName, cpf, email, phone, password, planId, inviteCode });
    AppState.authLoading = false;

    if (!res.ok) {
      showToast('Erro ao criar conta: ' + res.error);
      renderAll();
      return;
    }

    if (res.needsEmailConfirm) {
      AppState.db.session.authMode = 'login';
      window.CondoData.saveDB(AppState.db);
      showToast('Conta criada! Confirme seu e-mail. Após confirmar, a liberação ocorre via pagamento ou código.');
      renderAll();
      return;
    }

    if (res.pendingPayment) {
      AppState.db.session.authMode = 'login';
      window.CondoData.saveDB(AppState.db);
      openPendingPaymentModal({ fullName, email, planId: res.planId || planId, invalidCodeWarning: res.invalidCodeWarning });
      return;
    }

    const activePlan = res.planId || planId;
    const feeMap = { essencial: 97, profissional: 197, administradora: 347 };
    const dueIso = new Date(Date.now() + (res.trialDays || 14) * 86400000).toISOString().slice(0, 10);

    AppState.db.currentUser.admin = {
      id: res.userId,
      name: fullName.split(' ')[0],
      fullName,
      cpf,
      role: 'Síndico / Gestor',
      email,
      phone,
      planId: activePlan,
      monthlyFee: feeMap[activePlan] || 97,
      dueDate: dueIso,
      billingStatus: 'Trial',
      dateLabel: getTodayLabel()
    };
    AppState.db.session.isLoggedIn = true;
    AppState.db.session.activeRole = 'admin';
    AppState.db.session.residentAuth = null;
    AppState.viewMode = 'admin';
    AppState.adminScreen = 'adm-dashboard';
    window.CondoData.saveDB(AppState.db);

    showToast(`Código validado! Período de teste de ${res.trialDays || 14} dias liberado.`);
    renderAll();
    return;
  }

  // Fallback local (caso Supabase ainda não esteja configurado)
  const exists = (AppState.db.syndicAccounts || []).some(a => a.email === email || a.cpf === cpf);
  if (exists) {
    showToast('Já existe uma conta local com este e-mail ou CPF.');
    return;
  }

  const newAcc = {
    id: 'syn-' + Date.now(),
    fullName,
    cpf,
    email,
    phone,
    password
  };
  AppState.db.syndicAccounts.push(newAcc);
  AppState.db.currentUser.admin = {
    id: newAcc.id,
    name: fullName.split(' ')[0],
    fullName,
    cpf,
    role: 'Síndico / Gestor',
    email,
    phone,
    dateLabel: getTodayLabel()
  };
  AppState.db.session.isLoggedIn = true;
  AppState.db.session.activeRole = 'admin';
  AppState.viewMode = 'admin';
  AppState.adminScreen = 'adm-dashboard';
  window.CondoData.saveDB(AppState.db);

  showToast('Conta de Síndico criada (modo local)!');
  renderAll();
}

async function handleUnifiedLoginSubmit(e) {
  e.preventDefault();
  const role = AppState.db.session.loginChoiceRole || 'resident';
  const cloudOn = window.CondoCloud && window.CondoCloud.isCloudEnabled();

  if (role === 'inspector') {
    const rawCpf = document.getElementById('loginCpfInput')?.value.trim() || '';
    const cleanCpf = rawCpf.replace(/\D/g, '');
    const formattedCpf = formatCPFFromDigits(cleanCpf);
    const password = (document.getElementById('loginPassInput')?.value || '').trim();
    if (cleanCpf.length !== 11 || !password) {
      showToast('Informe um CPF válido (11 dígitos) e a senha.');
      return;
    }

    if (cloudOn) {
      AppState.authLoading = true;
      renderAll();
      let cloudRes = await window.CondoCloud.loginResidentCloud({ cpf: formattedCpf, password });
      if (!cloudRes.ok && cleanCpf !== formattedCpf) {
        cloudRes = await window.CondoCloud.loginResidentCloud({ cpf: cleanCpf, password });
      }
      AppState.authLoading = false;

      if (cloudRes.ok && cloudRes.resident && String(cloudRes.resident.unit || '').startsWith('__VISTORIADOR__:')) {
        let meta = {};
        try { meta = JSON.parse(String(cloudRes.resident.unit).slice('__VISTORIADOR__:'.length)); } catch (e) {}
        if (meta.active === false) {
          showToast('Seu acesso foi desativado pelo Gestor.');
          renderAll();
          return;
        }

        AppState.db.condos = cloudRes.condos || [];
        AppState.db.tickets = cloudRes.tickets || [];
        AppState.db.inspections = cloudRes.inspections || [];
        AppState.db.pendings = cloudRes.pendings || [];
        AppState.db.documents = cloudRes.documents || [];
        AppState.db.spaces = cloudRes.spaces || [];
        AppState.db.notices = cloudRes.notices || [];

        const fullName = cloudRes.resident.fullName || 'Vistoriador';
        AppState.db.currentUser.admin = {
          id: cloudRes.resident.id,
          name: fullName.split(' ')[0],
          fullName,
          cpf: cleanCpf,
          role: 'Vistoriador',
          isInspector: true,
          allowedCondos: Array.isArray(meta.condos) ? meta.condos : ['Todos'],
          permissions: meta.permissions || {
            dashboard: true,
            agenda: true,
            vistoria: true,
            pendencias: true,
            chamados: true,
            relatorio: true
          },
          dateLabel: getTodayLabel()
        };
        AppState.db.session.isLoggedIn = true;
        AppState.db.session.activeRole = 'admin';
        AppState.db.session.residentAuth = null;
        AppState.viewMode = 'admin';
        AppState.adminScreen = getFirstAllowedAdminScreen();
        window.CondoData.saveDB(AppState.db);

        showToast(`Bem-vindo, ${AppState.db.currentUser.admin.name}!`);
        renderAll();
        return;
      }
    }

    const member = (AppState.db.teamMembers || []).find(m =>
      String(m.cpf || '').replace(/\D/g, '') === cleanCpf && String(m.password || '').trim() === password
    );
    if (!member) {
      showToast('CPF ou senha do vistoriador incorretos.');
      renderAll();
      return;
    }
    if (member.active === false) {
      showToast('Seu acesso foi desativado pelo Gestor.');
      renderAll();
      return;
    }

    AppState.db.currentUser.admin = {
      id: member.id,
      name: (member.name || 'Vistoriador').split(' ')[0],
      fullName: member.name || 'Vistoriador',
      cpf: member.cpf || cleanCpf,
      role: 'Vistoriador',
      isInspector: true,
      allowedCondos: Array.isArray(member.condos) ? member.condos : [],
      permissions: member.permissions || {
        dashboard: true,
        agenda: true,
        vistoria: true,
        pendencias: true,
        chamados: true,
        relatorio: true
      },
      dateLabel: getTodayLabel()
    };
    AppState.db.session.isLoggedIn = true;
    AppState.db.session.activeRole = 'admin';
    AppState.db.session.residentAuth = null;
    AppState.viewMode = 'admin';
    AppState.adminScreen = getFirstAllowedAdminScreen();
    window.CondoData.saveDB(AppState.db);

    showToast(`Bem-vindo, ${AppState.db.currentUser.admin.name}!`);
    renderAll();
    return;
  }

  if (role === 'admin') {
    const identifier = document.getElementById('loginEmailInput')?.value.trim() || '';
    const identifierLower = identifier.toLowerCase();
    const identifierDigits = identifier.replace(/\D/g, '');
    const password = document.getElementById('loginPassInput')?.value || '';
    if (!identifier || !password) {
      showToast('Informe seu e-mail ou CPF e a senha.');
      return;
    }

    if (cloudOn) {
      AppState.authLoading = true;
      renderAll();

      const res = await window.CondoCloud.loginSyndicCloud({ email: identifierLower, identifier, password });
      if (!res.ok) {
        AppState.authLoading = false;
        showToast('Erro no login: ' + res.error);
        renderAll();
        return;
      }

      const prof = res.profile;
      const workspace = await window.CondoCloud.fetchSyndicWorkspaceCloud(prof.id);
      AppState.authLoading = false;

      if (workspace) {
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
      }

      AppState.db.currentUser.admin = {
        id: prof.id,
        name: (prof.full_name || 'Gestor').split(' ')[0],
        fullName: prof.full_name || prof.email || identifier,
        cpf: prof.cpf || '',
        role: 'Síndico / Gestor',
        email: prof.email || (identifier.includes('@') ? identifierLower : ''),
        phone: prof.phone || '',
        planId: prof.plan_id || 'essencial',
        monthlyFee: Number(prof.monthly_fee || 97),
        dueDate: prof.due_date || '',
        billingStatus: prof.billing_status || 'Em dia',
        paymentLink: prof.payment_link || '',
        mustChangePassword: Boolean(prof.must_change_password),
        dateLabel: getTodayLabel()
      };
      AppState.db.session.isLoggedIn = true;
      AppState.db.session.activeRole = 'admin';
      AppState.db.session.residentAuth = null;
      AppState.viewMode = 'admin';
      AppState.adminScreen = 'adm-dashboard';
      window.CondoData.saveDB(AppState.db);

      showToast(`Bem-vindo, ${AppState.db.currentUser.admin.name}!`);
      renderAll();
      if (AppState.db.currentUser.admin.mustChangePassword) {
        openForcePasswordChangeModal();
      }
      return;
    }

    // Modo local
    const acc = (AppState.db.syndicAccounts || []).find(a => {
      const accEmail = String(a.email || '').trim().toLowerCase();
      const accCpfDigits = String(a.cpf || '').replace(/\D/g, '');
      const matchesEmail = identifier.includes('@') && accEmail === identifierLower;
      const matchesCpf = identifierDigits.length === 11 && accCpfDigits === identifierDigits;
      return (matchesEmail || matchesCpf || accEmail === identifierLower) && a.password === password;
    });
    if ((AppState.db.syndicAccounts || []).length > 0 && !acc) {
      showToast('E-mail, CPF ou senha incorretos.');
      return;
    }

    AppState.db.currentUser.admin = {
      id: acc?.id || 'syn-local',
      name: acc ? acc.fullName.split(' ')[0] : 'Gestor',
      fullName: acc ? acc.fullName : identifier,
      cpf: acc?.cpf || (identifierDigits.length === 11 ? formatCPFFromDigits(identifierDigits) : ''),
      role: 'Síndico / Gestor',
      email: acc?.email || (identifier.includes('@') ? identifierLower : ''),
      phone: acc?.phone || '',
      dateLabel: getTodayLabel()
    };
    AppState.db.session.isLoggedIn = true;
    AppState.db.session.activeRole = 'admin';
    AppState.viewMode = 'admin';
    AppState.adminScreen = 'adm-dashboard';
    window.CondoData.saveDB(AppState.db);

    showToast(`Acesso liberado!`);
    renderAll();
    return;
  }

  // Login do Condômino / Inquilino (CPF + Senha)
  const cpf = document.getElementById('loginCpfInput')?.value.trim() || '';
  const password = document.getElementById('loginPassInput')?.value || '';
  if (!cpf || !password) {
    showToast('Informe seu CPF e senha.');
    return;
  }

  if (cloudOn) {
    AppState.authLoading = true;
    renderAll();

    const res = await window.CondoCloud.loginResidentCloud({ cpf, password });
    AppState.authLoading = false;

    if (!res.ok) {
      showToast(res.error || 'CPF ou senha inválidos.');
      renderAll();
      return;
    }

    if (String(res.resident?.unit || '').startsWith('__VISTORIADOR__:')) {
      let meta = {};
      try { meta = JSON.parse(String(res.resident.unit).slice('__VISTORIADOR__:'.length)); } catch (e) {}
      if (meta.active === false) {
        showToast('Seu acesso foi desativado pelo Gestor.');
        renderAll();
        return;
      }
      AppState.db.condos = res.condos || [];
      AppState.db.tickets = res.tickets || [];
      AppState.db.inspections = res.inspections || [];
      AppState.db.pendings = res.pendings || [];
      AppState.db.documents = res.documents || [];
      AppState.db.spaces = res.spaces || [];
      AppState.db.notices = res.notices || [];
      const fullName = res.resident.fullName || 'Vistoriador';
      AppState.db.currentUser.admin = {
        id: res.resident.id,
        name: fullName.split(' ')[0],
        fullName,
        cpf: cpf.replace(/\D/g, ''),
        role: 'Vistoriador',
        isInspector: true,
        allowedCondos: Array.isArray(meta.condos) ? meta.condos : ['Todos'],
        permissions: meta.permissions || { dashboard: true, agenda: true, vistoria: true, pendencias: true, chamados: true, relatorio: true },
        dateLabel: getTodayLabel()
      };
      AppState.db.session.isLoggedIn = true;
      AppState.db.session.activeRole = 'admin';
      AppState.db.session.residentAuth = null;
      AppState.viewMode = 'admin';
      AppState.adminScreen = getFirstAllowedAdminScreen();
      window.CondoData.saveDB(AppState.db);
      showToast(`Bem-vindo, ${AppState.db.currentUser.admin.name}!`);
      renderAll();
      return;
    }

    AppState.db.currentUser.resident = res.resident;
    AppState.db.condos = res.condos || [];
    AppState.db.boletos = res.boletos || [];
    AppState.db.tickets = res.tickets || [];
    AppState.db.documents = res.documents || [];
    AppState.db.spaces = res.spaces || [];
    AppState.db.notices = res.notices || [];
    AppState.db.session.isLoggedIn = true;
    AppState.db.session.activeRole = 'resident';
    AppState.db.session.residentAuth = { cpf, password };
    AppState.viewMode = 'resident';
    AppState.residentScreen = 'res-home';
    window.CondoData.saveDB(AppState.db);

    showToast(`Bem-vindo, ${res.resident.name || 'Condômino'}!`);
    renderAll();
    return;
  }

  // Modo local: valida contra condôminos cadastrados pelo síndico
  const cleanCpf = cpf.replace(/\D/g, '');
  const resident = (AppState.db.residents || []).find(r =>
    r.cpf.replace(/\D/g, '') === cleanCpf && r.password === password
  );

  if (!resident) {
    showToast('CPF ou senha não encontrados. Cadastre o condômino no painel do Síndico primeiro.');
    return;
  }

  AppState.db.currentUser.resident = {
    id: resident.id,
    name: resident.fullName.split(' ')[0],
    fullName: resident.fullName,
    cpf: resident.cpf,
    email: resident.email || '',
    unit: resident.unit,
    condoId: resident.condoId,
    condoName: resident.condoName
  };
  AppState.db.session.isLoggedIn = true;
  AppState.db.session.activeRole = 'resident';
  AppState.viewMode = 'resident';
  AppState.residentScreen = 'res-home';
  window.CondoData.saveDB(AppState.db);

  showToast(`Bem-vindo, ${AppState.db.currentUser.resident.name}!`);
  renderAll();
}

function logoutSession() {
  if (window.CondoCloud) {
    window.CondoCloud.logoutCloud();
    if (window.CondoCloud.isCloudEnabled()) {
      AppState.db.condos = [];
      AppState.db.residents = [];
      AppState.db.boletos = [];
      AppState.db.tickets = [];
      AppState.db.inspections = [];
      AppState.db.pendings = [];
      AppState.db.documents = [];
      AppState.db.spaces = [];
      AppState.db.notices = [];
    }
  }
  AppState.db.session.isLoggedIn = false;
  AppState.db.session.activeRole = null;
  AppState.db.session.residentAuth = null;
  AppState.draftTicket = null;
  AppState.draftPhotos = [];
  AppState.activeModal = null;
  window.CondoData.saveDB(AppState.db);
  showToast('Você saiu da conta.');
  renderAll();
}

function switchProfileRole(role) {
  AppState.db.session.activeRole = role;
  AppState.viewMode = role;
  window.CondoData.saveDB(AppState.db);
  renderAll();
}

function toggleMobileDrawer(open) {
  AppState.mobileDrawerOpen = typeof open === 'boolean' ? open : !AppState.mobileDrawerOpen;
  renderAll();
}

function navigateResident(screen) {
  AppState.viewMode = 'resident';
  AppState.residentScreen = screen;
  AppState.mobileDrawerOpen = false;
  AppState.activeModal = null;
  renderAll();
  if (screen === 'res-meus-chamados' || screen === 'res-home') {
    refreshResidentWorkspaceCloud(true);
  }
}

function navigateAdmin(screen) {
  AppState.viewMode = 'admin';
  AppState.adminScreen = screen;
  AppState.selectedCondoId = null;
  AppState.mobileDrawerOpen = false;
  AppState.activeModal = null;
  renderAll();
}

function openCloudConfigModal() {
  const cfg = window.CondoCloud ? window.CondoCloud.getCloudConfig() : { url: '', anonKey: '' };
  AppState.activeModal = {
    title: 'Configurar Banco na Nuvem (Supabase)',
    html: `
      <p style="font-size:13px;color:#475569;line-height:1.5;margin-bottom:14px;">
        Conecte seu projeto gratuito do <strong>Supabase</strong> para que o Síndico cadastre condomínios e moradores no computador e os condôminos acessem pelo celular.
      </p>
      <div class="form-group">
        <label class="form-label">Supabase Project URL</label>
        <input type="url" id="sbUrlInput" class="form-control" placeholder="https://seu-projeto.supabase.co" value="${cfg.url}" />
      </div>
      <div class="form-group">
        <label class="form-label">Supabase Anon Public Key</label>
        <input type="text" id="sbKeyInput" class="form-control" placeholder="eyJhbGciOi..." value="${cfg.anonKey}" />
      </div>
      <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:10px 12px;font-size:12px;color:#1e40af;margin-bottom:14px;">
        Lembre-se de executar o arquivo <strong>supabase_schema.sql</strong> no SQL Editor do Supabase antes de testar.
      </div>
      <button class="btn-primary-blue" onclick="saveCloudConfigFromModal()">Salvar Conexão Supabase</button>
    `
  };
  renderAll();
}

function saveCloudConfigFromModal() {
  const url = document.getElementById('sbUrlInput')?.value.trim() || '';
  const key = document.getElementById('sbKeyInput')?.value.trim() || '';
  if (!url || !key) {
    showToast('Informe a URL e a Anon Key do Supabase.');
    return;
  }
  window.CondoCloud.saveCloudConfig(url, key);
  closeModal();
  showToast('Conexão Supabase salva! Agora você pode criar sua conta de Síndico.');
}

function clearAllData() {
  if (!confirm('Deseja apagar todos os registros locais cadastrados e zerar o sistema?')) {
    return;
  }
  const currentRole = AppState.viewMode;
  const savedUser = JSON.parse(JSON.stringify(AppState.db.currentUser));
  AppState.db = window.CondoData.resetDB();
  AppState.db.currentUser = savedUser;
  AppState.db.currentUser.resident.condoId = null;
  AppState.db.currentUser.resident.condoName = '';
  AppState.db.session.isLoggedIn = true;
  AppState.db.session.activeRole = currentRole;
  window.CondoData.saveDB(AppState.db);

  AppState.activeInspectionId = null;
  AppState.draftPhotos = [];
  AppState.condosSearch = '';
  AppState.condominosSearch = '';
  AppState.admTicketsSearch = '';
  AppState.activeModal = null;
  showToast('Dados locais limpos!');
  renderAll();
}

/* ==========================================================================
   Renderizador Principal do Site Web
   ========================================================================== */
function renderAll() {
  const root = document.getElementById('appRoot');
  const activeEl = document.activeElement;
  const preserveFocusId = activeEl && activeEl.id && (
    activeEl.id === 'condosSearchInput' ||
    activeEl.id === 'admTicketsSearchInput' ||
    activeEl.id === 'condominosSearchInput'
  ) ? activeEl.id : null;
  const selectionStart = preserveFocusId ? activeEl.selectionStart : null;
  const selectionEnd = preserveFocusId ? activeEl.selectionEnd : null;

  const isLoggedIn = AppState.db.session && AppState.db.session.isLoggedIn;

  // 1) Se não estiver logado -> Mostra Landing Page ou Tela de Login
  if (!isLoggedIn) {
    const showLanding = AppState.publicView !== 'login' && typeof renderLandingPage === 'function';
    root.innerHTML = `
      ${showLanding ? renderLandingPage() : renderWebLoginPage()}
      ${AppState.activeModal ? renderModal(AppState.activeModal) : ''}
    `;
    return;
  }

  // 2) Se estiver logado -> Mostra o Sistema Web Normal (Sidebar + Header + Conteúdo)
  const isRes = AppState.viewMode === 'resident';
  const currentUser = isRes ? AppState.db.currentUser.resident : AppState.db.currentUser.admin;
  const cleanUnit = String(currentUser.unit || '').startsWith('__VISTORIADOR__:') ? 'Vistoriador' : currentUser.unit;
  const residentSubtitle = [cleanUnit, currentUser.condoName || AppState.db.condos[0]?.name]
    .filter(Boolean)
    .join(' · ') || 'Portal do Condômino';
  const portalLabel = isRes
    ? 'Portal do Condômino'
    : (isInspectorUser() ? 'Portal do Vistoriador' : 'Portal do Gestor');
  const adminRoleLabel = isInspectorUser() ? 'Vistoriador' : (currentUser.role || 'Gestor');

  root.innerHTML = `
    <div class="web-app-layout">
      ${AppState.mobileDrawerOpen ? `<div class="mobile-drawer-backdrop" onclick="toggleMobileDrawer(false)"></div>` : ''}

      <!-- Menu Lateral (Sidebar / Drawer Mobile) -->
      <aside class="web-sidebar ${AppState.mobileDrawerOpen ? 'drawer-open' : ''}">
        <div>
          <div class="sidebar-brand" style="justify-content:space-between;">
            <div style="display:flex;align-items:center;gap:12px;">
              <div class="sidebar-brand-logo">${Icons.buildingLogo}</div>
              <div>
                <h2>ProCondominios</h2>
                <span>${portalLabel}</span>
              </div>
            </div>
            <button type="button" class="mobile-drawer-close" onclick="toggleMobileDrawer(false)" aria-label="Fechar menu">✕</button>
          </div>

          <nav class="sidebar-nav">
            ${isRes ? renderResidentSidebarLinks() : renderAdminSidebarLinks()}
          </nav>
        </div>

        <div class="sidebar-footer">
          <div class="sidebar-user-box" style="word-break:break-word;overflow-wrap:anywhere;">
            <strong>${currentUser.fullName || currentUser.name || 'Usuário'}</strong>
            <span>${isRes ? residentSubtitle : adminRoleLabel}</span>
          </div>

          ${!isRes ? `
            <button class="sidebar-link" onclick="clearAllData()" style="color:#fca5a5;">
              🗑️ Limpar Dados Locais
            </button>
          ` : ''}

          <button class="sidebar-link" onclick="logoutSession()">
            ${Icons.logout} Sair / Trocar Perfil
          </button>
        </div>
      </aside>

      <!-- Área Principal do Site -->
      <div class="web-main-area">
        <header class="web-topbar">
          <div class="web-topbar-left" style="display:flex;align-items:center;gap:10px;">
            <button type="button" class="mobile-menu-btn" onclick="toggleMobileDrawer(true)" aria-label="Abrir menu">☰</button>
            <div>
              <h1>${isRes ? getResidentPageHeading() : getAdminPageHeading()}</h1>
              <p>${isRes
                ? `${currentUser.fullName || 'Condômino'}`
                : `Gestão Condominial — ${currentUser.dateLabel || todayFormatted()}`
              }</p>
            </div>
          </div>

          <div class="web-topbar-right">
            <button class="btn-outline-sm" onclick="logoutSession()">
              ${Icons.logout} Sair
            </button>
          </div>
        </header>

        <main class="web-content-container">
          ${!isRes ? renderAdminNewTicketAlertCard() : ''}
          ${isRes ? renderResidentViewport() : renderAdminViewport()}
        </main>
      </div>

      <!-- Navegação Inferior apenas quando aberto em telas pequenas de smartphone -->
      <nav class="mobile-bottom-nav ${isRes ? 'res-nav' : ''}">
        ${isRes ? renderResidentMobileNav() : renderAdminMobileNav()}
      </nav>
    </div>

    ${AppState.activeModal ? renderModal(AppState.activeModal) : ''}
  `;

  if (preserveFocusId) {
    const input = document.getElementById(preserveFocusId);
    if (input) {
      input.focus();
      if (selectionStart !== null && selectionEnd !== null) {
        input.setSelectionRange(selectionStart, selectionEnd);
      }
    }
  }
}

function getResidentAvailableSpaces() {
  const user = AppState.db.currentUser.resident || {};
  const userCondo = (user.condoName || '').trim().toLowerCase();
  return (AppState.db.spaces || []).filter(sp => {
    if (!sp.condoName || sp.condoName === 'Todos') return true;
    if (!userCondo) return true;
    return sp.condoName.trim().toLowerCase() === userCondo;
  });
}

function renderResidentSidebarLinks() {
  const s = AppState.residentScreen;
  const hasSpaces = getResidentAvailableSpaces().length > 0;
  const items = [
    ['res-home', Icons.home, 'Página Inicial'],
    ['res-novo-chamado', Icons.wrench, 'Abrir Chamado'],
    ['res-meus-chamados', Icons.clipboard, 'Meus Chamados'],
    ['res-documentos', Icons.doc, 'Documentos']
  ];
  if (hasSpaces) {
    items.push(['res-reservas', Icons.calendar, 'Reserva de Área Comum']);
  }
  items.push(['res-vistorias', Icons.clipboard, 'Relatórios de Vistorias']);
  return `
    <div class="sidebar-section-label">Menu do Condômino</div>
    ${items.map(([id, icon, label]) => `
      <button class="sidebar-link res-theme ${s === id ? 'active' : ''}" onclick="navigateResident('${id}')">
        ${icon} <span>${label}</span>
      </button>
    `).join('')}
  `;
}

function isInspectorUser() {
  return Boolean(AppState.db.currentUser?.admin?.isInspector);
}

function hasAdminPermission(permKey) {
  if (!isInspectorUser()) return true;
  if (['condominios', 'condominos', 'equipe', 'documentos', 'comunicados', 'espacos', 'emergencia', 'qrcodes'].includes(permKey)) {
    return false;
  }
  const perms = AppState.db.currentUser?.admin?.permissions || {};
  return perms[permKey] !== false;
}

function getFirstAllowedAdminScreen() {
  if (!isInspectorUser()) return 'adm-dashboard';
  const order = [
    ['dashboard', 'adm-dashboard'],
    ['agenda', 'adm-agenda'],
    ['vistoria', 'adm-vistoria'],
    ['pendencias', 'adm-pendencias'],
    ['chamados', 'adm-chamados'],
    ['relatorio', 'adm-relatorio']
  ];
  const found = order.find(([p]) => hasAdminPermission(p));
  return found ? found[1] : 'adm-dashboard';
}

function filterByInspectorCondos(list, condoField = 'condoName') {
  const arr = Array.isArray(list) ? list : [];
  if (!isInspectorUser()) return arr;
  const allowed = AppState.db.currentUser?.admin?.allowedCondos || [];
  if (allowed.includes('Todos')) return arr;
  const allowedLower = allowed.map(c => String(c || '').trim().toLowerCase()).filter(Boolean);
  if (allowedLower.length === 0) return [];
  return arr.filter(item => allowedLower.includes(String(item?.[condoField] || '').trim().toLowerCase()));
}

function renderAdminSidebarLinks() {
  const s = AppState.adminScreen;
  const isInsp = isInspectorUser();
  const allItems = [
    ['adm-dashboard', Icons.home, 'Dashboard Geral', 'dashboard'],
    ['adm-vistoria', Icons.clipboard, 'Executar Vistoria', 'vistoria'],
    ['adm-condominios', Icons.building, 'Condomínios', 'condominios'],
    ['adm-condominos', Icons.users, 'Moradores', 'condominos'],
    ['adm-areas-comuns', Icons.calendar, 'Área Comum', 'espacos'],
    ['adm-emergencia', Icons.phone, 'Contato de Emergência', 'emergencia'],
    ['adm-equipe', Icons.users, 'Equipe / Vistoriadores', 'equipe'],
    ['adm-agenda', Icons.calendar, 'Agenda de Vistorias', 'agenda'],
    ['adm-pendencias', Icons.wrench, 'Pendências', 'pendencias'],
    ['adm-chamados', Icons.megaphone, 'Chamados de Moradores', 'chamados'],
    ['adm-documentos', Icons.doc, 'Documentos', 'documentos'],
    ['adm-relatorio', Icons.doc, 'Relatórios em PDF', 'relatorio'],
    ['adm-qrcodes', Icons.qr, 'QR Codes', 'qrcodes']
  ];
  const items = allItems.filter(([, , , perm]) => hasAdminPermission(perm));
  return `
    <div class="sidebar-section-label">${isInsp ? 'Menu do Vistoriador' : 'Menu da Gestão'}</div>
    ${items.map(([id, icon, label]) => `
      <button class="sidebar-link ${s === id ? 'active' : ''}" onclick="navigateAdmin('${id}')">
        ${icon} <span>${label}</span>
      </button>
    `).join('')}
  `;
}

function renderResidentMobileNav() {
  const s = AppState.residentScreen;
  const hasSpaces = getResidentAvailableSpaces().length > 0;
  return `
    <button class="mobile-nav-btn ${s === 'res-home' ? 'active' : ''}" onclick="navigateResident('res-home')">${Icons.home}<span>Início</span></button>
    <button class="mobile-nav-btn ${s === 'res-novo-chamado' ? 'active' : ''}" onclick="navigateResident('res-novo-chamado')">${Icons.wrench}<span>Abrir</span></button>
    <button class="mobile-nav-btn ${s === 'res-meus-chamados' ? 'active' : ''}" onclick="navigateResident('res-meus-chamados')">${Icons.clipboard}<span>Chamados</span></button>
    ${hasSpaces ? `<button class="mobile-nav-btn ${s === 'res-reservas' ? 'active' : ''}" onclick="navigateResident('res-reservas')">${Icons.calendar}<span>Reservas</span></button>` : ''}
    <button class="mobile-nav-btn ${s === 'res-vistorias' ? 'active' : ''}" onclick="navigateResident('res-vistorias')">${Icons.doc}<span>Vistorias</span></button>
  `;
}

function renderAdminMobileNav() {
  const s = AppState.adminScreen;
  if (isInspectorUser()) {
    return `
      ${hasAdminPermission('dashboard') ? `<button class="mobile-nav-btn ${s === 'adm-dashboard' ? 'active' : ''}" onclick="navigateAdmin('adm-dashboard')">${Icons.home}<span>Painel</span></button>` : ''}
      ${hasAdminPermission('agenda') ? `<button class="mobile-nav-btn ${s === 'adm-agenda' ? 'active' : ''}" onclick="navigateAdmin('adm-agenda')">${Icons.calendar}<span>Agenda</span></button>` : ''}
      ${hasAdminPermission('vistoria') ? `<button class="mobile-nav-btn ${s === 'adm-vistoria' ? 'active' : ''}" onclick="navigateAdmin('adm-vistoria')">${Icons.clipboard}<span>Vistoria</span></button>` : ''}
      ${hasAdminPermission('pendencias') ? `<button class="mobile-nav-btn ${s === 'adm-pendencias' ? 'active' : ''}" onclick="navigateAdmin('adm-pendencias')">${Icons.wrench}<span>Pendências</span></button>` : ''}
      ${hasAdminPermission('chamados') ? `<button class="mobile-nav-btn ${s === 'adm-chamados' ? 'active' : ''}" onclick="navigateAdmin('adm-chamados')">${Icons.megaphone}<span>Chamados</span></button>` : ''}
    `;
  }
  return `
    <button class="mobile-nav-btn ${s === 'adm-dashboard' ? 'active' : ''}" onclick="navigateAdmin('adm-dashboard')">${Icons.home}<span>Painel</span></button>
    <button class="mobile-nav-btn ${s === 'adm-condominios' ? 'active' : ''}" onclick="navigateAdmin('adm-condominios')">${Icons.building}<span>Prédios</span></button>
    <button class="mobile-nav-btn ${s === 'adm-vistoria' ? 'active' : ''}" onclick="navigateAdmin('adm-vistoria')">${Icons.clipboard}<span>Executar</span></button>
    <button class="mobile-nav-btn ${s === 'adm-agenda' ? 'active' : ''}" onclick="navigateAdmin('adm-agenda')">${Icons.calendar}<span>Agenda</span></button>
    <button class="mobile-nav-btn ${s === 'adm-chamados' || s === 'adm-pendencias' ? 'active' : ''}" onclick="navigateAdmin('adm-chamados')">${Icons.megaphone}<span>Chamados</span></button>
  `;
}

function getResidentPageHeading() {
  const map = {
    'res-home': 'Área do Condômino',
    'res-novo-chamado': 'Abrir Novo Chamado',
    'res-meus-chamados': 'Meus Chamados e Solicitações',
    'res-documentos': 'Documentos do Condomínio',
    'res-reservas': 'Reserva de Área Comum',
    'res-vistorias': 'Relatórios de Vistorias'
  };
  return map[AppState.residentScreen] || 'Portal do Condômino';
}

function getAdminPageHeading() {
  if (AppState.adminScreen === 'adm-condominios' && AppState.selectedCondoId) {
    const c = (AppState.db.condos || []).find(x => x.id === AppState.selectedCondoId);
    if (c) return `Dashboard — ${c.name}`;
  }
  const map = {
    'adm-dashboard': isInspectorUser() ? 'Painel do Vistoriador' : 'Painel Executivo da Gestão',
    'adm-condominios': 'Condomínios Administrados',
    'adm-condominos': 'Moradores',
    'adm-areas-comuns': 'Áreas Comuns e Reservas',
    'adm-emergencia': 'Contatos de Emergência',
    'adm-equipe': 'Equipe e Permissões de Vistoriadores',
    'adm-agenda': 'Agenda de Vistorias',
    'adm-vistoria': 'Execução de Vistoria e Checklist',
    'adm-pendencias': 'Controle de Pendências e Não-Conformidades',
    'adm-chamados': 'Central de Chamados dos Moradores',
    'adm-documentos': 'Documentos e Atas',
    'adm-relatorio': 'Central de Relatórios em PDF',
    'adm-qrcodes': 'Central de QR Codes'
  };
  return map[AppState.adminScreen] || 'Painel da Administradora';
}

/* ==========================================================================
   PÁGINA DE LOGIN E CADASTRO DO SÍNDICO
   ========================================================================== */
function renderWebLoginPage() {
  const role = AppState.db.session.loginChoiceRole || 'resident';
  const isRes = role === 'resident';
  const isInsp = role === 'inspector';
  const isAdmin = role === 'admin';
  const authMode = isAdmin && AppState.db.session.authMode === 'signup' ? 'signup' : 'login';
  const cloudOn = window.CondoCloud && window.CondoCloud.isCloudEnabled();

  return `
    <div class="web-login-wrapper">
      <!-- Coluna Institucional Esquerda -->
      <div class="web-login-hero">
        <div class="hero-brand">
          <div class="hero-brand-icon">${Icons.buildingLogo}</div>
          <div>
            <h1>ProCondominios</h1>
            <p>Condomínios mais simples.</p>
          </div>
        </div>

        <div class="hero-middle">
          <h2>Uma plataforma, experiências integradas.</h2>
          <p>
            O Síndico cria sua conta, cadastra seus condomínios, libera o acesso dos condôminos e define permissões para sua equipe de vistoriadores com CPF e senha.
          </p>

          <div class="hero-pillars">
            <div class="hero-pillar-card">
              <h4>🏢 Para o Síndico / Gestor</h4>
              <p>Gerencie condomínios, condôminos, equipe de vistoriadores, documentos e relatórios em PDF.</p>
            </div>
            <div class="hero-pillar-card">
              <h4>📋 Para o Vistoriador</h4>
              <p>Acesse com CPF e senha liberados pelo gestor para executar vistorias, pendências e chamados nos prédios autorizados.</p>
            </div>
            <div class="hero-pillar-card">
              <h4>🏠 Para o Condômino</h4>
              <p>Acesse com o CPF e senha para consultar documentos, reservar áreas, ver vistorias e abrir chamados.</p>
            </div>
          </div>
        </div>

        <div style="font-size:12.5px;color:#64748b;">
          © ProCondominios — Plataforma Web de Gestão Condominial
        </div>
      </div>

      <!-- Coluna Direita: Formulário de Acesso / Criação de Conta -->
      <div class="web-login-form-side">
        <div class="web-login-card">
          ${typeof renderLandingPage === 'function' ? `
            <div style="margin-bottom:12px;">
              <button type="button" onclick="backToLandingPage()" style="background:transparent;border:none;color:#93c5fd;font-size:12.5px;font-weight:600;cursor:pointer;padding:0;">
                ← Voltar para o site
              </button>
            </div>
          ` : ''}
          <div style="text-align:center;margin-bottom:18px;">
            <h2 style="font-size:22px;font-weight:800;">
              ${authMode === 'signup' ? 'Criar conta de Síndico' : 'Acesse sua conta'}
            </h2>
            <p style="font-size:13px;color:#94a3b8;margin-top:4px;">
              ${isRes
                ? 'Informe o CPF e senha cadastrados pelo seu síndico'
                : isInsp
                  ? 'Informe o CPF e senha liberados pelo gestor (senha inicial: 6 primeiros dígitos do CPF)'
                  : (authMode === 'signup'
                    ? 'Cadastre-se para gerenciar seus condomínios e equipe'
                    : 'Entre com seu e-mail ou CPF e senha de síndico/gestor')}
            </p>
          </div>

          <div class="role-choice-grid" style="grid-template-columns:repeat(3,1fr);">
            <div class="role-choice-card resident ${isRes ? 'selected' : ''}" onclick="selectLoginRole('resident')">
              <div class="role-emoji">🏠</div>
              <div class="role-title">Sou Inquilino</div>
              <div class="role-sub">Morador</div>
            </div>

            <div class="role-choice-card admin ${isInsp ? 'selected' : ''}" onclick="selectLoginRole('inspector')">
              <div class="role-emoji">📋</div>
              <div class="role-title">Sou Vistoriador</div>
              <div class="role-sub">Equipe</div>
            </div>

            <div class="role-choice-card admin ${isAdmin ? 'selected' : ''}" onclick="selectLoginRole('admin')">
              <div class="role-emoji">🏢</div>
              <div class="role-title">Sou Gestor</div>
              <div class="role-sub">Síndico</div>
            </div>
          </div>

          ${isAdmin ? `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:16px;background:rgba(255,255,255,0.06);padding:4px;border-radius:10px;">
              <button type="button" onclick="setAuthMode('login')" style="border:none;border-radius:8px;padding:8px;font-size:12.5px;font-weight:700;cursor:pointer;background:${authMode === 'login' ? '#2563eb' : 'transparent'};color:#fff;">
                Já tenho conta
              </button>
              <button type="button" onclick="setAuthMode('signup')" style="border:none;border-radius:8px;padding:8px;font-size:12.5px;font-weight:700;cursor:pointer;background:${authMode === 'signup' ? '#2563eb' : 'transparent'};color:#fff;">
                Criar conta
              </button>
            </div>
          ` : ''}

          ${isRes || isInsp ? `
            <form class="login-form-box" onsubmit="handleUnifiedLoginSubmit(event)">
              <div class="input-with-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                <input
                  type="text"
                  id="loginCpfInput"
                  placeholder="CPF (000.000.000-00)"
                  maxlength="14"
                  oninput="formatCPFMask(this)"
                  required
                />
              </div>

              <div class="input-with-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <input type="password" id="loginPassInput" placeholder="Senha (inicial: 6 primeiros dígitos do CPF)" required />
              </div>

              <button type="submit" class="btn-primary-blue" ${AppState.authLoading ? 'disabled' : ''} style="margin-top:6px;background:${isInsp ? 'linear-gradient(180deg,#2563eb,#1d4ed8)' : 'linear-gradient(180deg,#10b981,#059669)'}">
                ${AppState.authLoading ? 'Entrando...' : (isInsp ? 'Entrar como Vistoriador' : 'Entrar como Condômino')}
              </button>
            </form>
          ` : authMode === 'login' ? `
            <form class="login-form-box" onsubmit="handleUnifiedLoginSubmit(event)">
              <div class="input-with-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                <input type="text" id="loginEmailInput" placeholder="E-mail ou CPF do Síndico / Gestor" autocomplete="username" required />
              </div>

              <div class="input-with-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <input type="password" id="loginPassInput" placeholder="Senha" required />
              </div>

              <button type="submit" class="btn-primary-blue" ${AppState.authLoading ? 'disabled' : ''} style="margin-top:6px;background:linear-gradient(180deg,#2563eb,#1d4ed8)">
                ${AppState.authLoading ? 'Entrando...' : 'Entrar como Gestor'}
              </button>
            </form>
          ` : `
            <form class="login-form-box" onsubmit="handleSyndicSignupSubmit(event)">
              <div class="input-with-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                <input type="text" id="signupNameInput" placeholder="Nome completo do Síndico" required />
              </div>

              <div class="input-with-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="2"/><line x1="6" y1="10" x2="18" y2="10"/></svg>
                <input type="text" id="signupCpfInput" placeholder="CPF (000.000.000-00)" maxlength="14" oninput="formatCPFMask(this)" required />
              </div>

              <div class="input-with-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                <input type="email" id="signupEmailInput" placeholder="Seu melhor e-mail" required />
              </div>

              <div class="input-with-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                <input type="tel" id="signupPhoneInput" placeholder="Telefone / WhatsApp (opcional)" />
              </div>

              <div class="input-with-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <input type="password" id="signupPassInput" placeholder="Crie uma senha (mín. 6 caracteres)" minlength="6" required />
              </div>

              <div class="input-with-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
                <select id="signupPlanInput" style="border:none;background:transparent;width:100%;font-size:13.5px;color:#0f172a;outline:none;">
                  <option value="essencial">Plano Essencial (até 2 cond. · R$ 97/mês)</option>
                  <option value="profissional">Plano Profissional (até 8 cond. · R$ 197/mês)</option>
                  <option value="administradora">Plano Administradora (Ilimitado · R$ 347/mês)</option>
                </select>
              </div>

              <div class="input-with-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>
                <input type="text" id="signupInviteCodeInput" placeholder="Código de liberação (opcional, para Trial)" style="text-transform:uppercase;" />
              </div>

              <button type="submit" class="btn-primary-blue" ${AppState.authLoading ? 'disabled' : ''} style="margin-top:6px;background:linear-gradient(180deg,#2563eb,#1d4ed8)">
                ${AppState.authLoading ? 'Criando conta...' : 'Criar Conta de Síndico'}
              </button>
            </form>
          `}
        </div>
      </div>
    </div>
  `;
}

/* ==========================================================================
   VISÃO DO INQUILINO / CONDÔMINO
   ========================================================================== */
function renderResidentViewport() {
  switch (AppState.residentScreen) {
    case 'res-home': return renderResHome();
    case 'res-novo-chamado': return renderResNovoChamado();
    case 'res-meus-chamados': return renderResMeusChamados();
    case 'res-documentos': return renderResDocumentos();
    case 'res-reservas': return getResidentAvailableSpaces().length > 0 ? renderResReservas() : renderResHome();
    case 'res-vistorias': return renderResVistorias();
    default: return renderResHome();
  }
}

function renderResHome() {
  const hasSpaces = getResidentAvailableSpaces().length > 0;
  return `
    <div class="section-header-row">
      <h3>Serviços do Condomínio</h3>
    </div>

    <div class="shortcut-grid">
      <div class="shortcut-card" onclick="navigateResident('res-novo-chamado')">
        <div class="shortcut-icon blue">${Icons.wrench}</div>
        <span>Abrir Novo Chamado</span>
      </div>
      <div class="shortcut-card" onclick="navigateResident('res-meus-chamados')">
        <div class="shortcut-icon amber">${Icons.clipboard}</div>
        <span>Meus Chamados</span>
      </div>
      <div class="shortcut-card" onclick="navigateResident('res-vistorias')">
        <div class="shortcut-icon purple">${Icons.doc}</div>
        <span>Relatórios de Vistoria</span>
      </div>
      ${hasSpaces ? `
        <div class="shortcut-card" onclick="navigateResident('res-reservas')">
          <div class="shortcut-icon green">${Icons.calendar}</div>
          <span>Reserva de Área Comum</span>
        </div>
      ` : ''}
    </div>

    <div class="section-header-row">
      <h3>Comunicados recentes</h3>
    </div>

    ${AppState.db.notices.length === 0 ? `
      <div class="empty-state-box">
        <div class="empty-icon">📢</div>
        <h4>Nenhum comunicado publicado</h4>
        <p>Os avisos publicados pela administração aparecerão aqui.</p>
      </div>
    ` : `
      <div class="cards-grid-list">
        ${AppState.db.notices.map(n => `
          <div class="app-card clickable" onclick="openNoticeModal('${n.id}')">
            <div class="notice-item">
              <div class="notice-left">
                <div class="notice-icon-box" style="background:#dbeafe;color:#1d4ed8">📢</div>
                <div class="notice-info">
                  <h4>${n.title}</h4>
                  <p>${n.category} · ${n.dateLabel}</p>
                </div>
              </div>
              ${Icons.chevronRight}
            </div>
          </div>
        `).join('')}
      </div>
    `}
  `;
}

function updateTicketDraftField(field, val) {
  if (!AppState.draftTicket) AppState.draftTicket = {};
  AppState.draftTicket[field] = val;
}

function escapeAttr(val) {
  return String(val || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function renderResNovoChamado() {
  const user = AppState.db.currentUser.resident || {};
  const draft = AppState.draftTicket || {};
  const condoName = user.condoName || AppState.db.condos.find(c => c.id === user.condoId)?.name || AppState.db.condos[0]?.name || 'Condomínio não informado';
  const unitValue = user.unit || 'Unidade não informada';
  const titleValue = draft.title || '';
  const descValue = draft.desc || '';

  return `
    <div class="form-card-container">
      <form onsubmit="submitNewResidentTicket(event)">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div class="form-group">
            <label class="form-label">Condomínio</label>
            <input type="text" id="newTicketCondo" class="form-control" value="${escapeAttr(condoName)}" readonly style="background:#f1f5f9;color:#475569;cursor:not-allowed;" />
          </div>

          <div class="form-group">
            <label class="form-label">Unidade / Local</label>
            <input type="text" id="newTicketUnit" class="form-control" value="${escapeAttr(unitValue)}" readonly style="background:#f1f5f9;color:#475569;cursor:not-allowed;" />
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Fotografias (opcional)</label>
          <div class="photo-upload-dropzone" onclick="document.getElementById('realPhotoInput').click()">
            <div style="color:#64748b;margin-bottom:6px;">${Icons.camera}</div>
            <div style="font-size:13.5px;font-weight:600;color:#334155;">Clique para anexar fotos</div>
            <div style="font-size:12px;color:#94a3b8;margin-top:2px;">Selecione imagens do seu computador ou celular</div>
          </div>
          <input type="file" id="realPhotoInput" accept="image/*" style="display:none;" onchange="handleFilePhotoSelect(event)" />

          ${AppState.draftPhotos.length > 0 ? `
            <div class="photo-preview-strip">
              ${AppState.draftPhotos.map((p, idx) => `
                <div class="photo-thumb-item" onclick="removeDraftPhoto(${idx})" title="Clique para remover">
                  📷 ${p.caption} ✕
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>

        <div class="form-group">
          <label class="form-label">Título do Problema</label>
          <input type="text" id="newTicketTitle" class="form-control" placeholder="Ex: Vazamento na garagem" value="${escapeAttr(titleValue)}" oninput="updateTicketDraftField('title', this.value)" required />
        </div>

        <div class="form-group">
          <label class="form-label">Descrição Detalhada</label>
          <textarea id="newTicketDesc" class="form-control" placeholder="Descreva o problema e a localização exata..." oninput="updateTicketDraftField('desc', this.value)" required>${descValue}</textarea>
        </div>

        <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:12px 14px;margin-bottom:18px;font-size:12.5px;color:#1e40af;">
          <strong>🔄 Integração Automática:</strong> Ao registrar este chamado, uma Pendência é criada automaticamente para o Gestor acompanhar até a conclusão.
        </div>

        <button type="submit" class="btn-primary-blue">
          Enviar chamado para a Administradora
        </button>
      </form>
    </div>
  `;
}

function snapshotTicketDraft() {
  AppState.draftTicket = {
    title: document.getElementById('newTicketTitle')?.value || AppState.draftTicket?.title || '',
    desc: document.getElementById('newTicketDesc')?.value || AppState.draftTicket?.desc || ''
  };
}

function handleFilePhotoSelect(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;

  snapshotTicketDraft();
  const name = file.name.slice(0, 22);
  const reader = new FileReader();
  reader.onload = function(ev) {
    const img = new Image();
    img.onload = function() {
      const maxDim = 800;
      let w = img.width;
      let h = img.height;
      if (w > maxDim || h > maxDim) {
        if (w > h) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      AppState.draftPhotos.push({ caption: name, imageData: canvas.toDataURL('image/jpeg', 0.75) });
      showToast('Foto anexada!');
      renderAll();
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

function removeDraftPhoto(idx) {
  snapshotTicketDraft();
  AppState.draftPhotos.splice(idx, 1);
  renderAll();
}

async function submitNewResidentTicket(e) {
  e.preventDefault();
  const title = document.getElementById('newTicketTitle')?.value.trim() || '';
  const description = document.getElementById('newTicketDesc')?.value.trim() || '';
  if (!title) {
    showToast('Informe o título do problema.');
    return;
  }

  const user = AppState.db.currentUser.resident || {};
  const condoName = user.condoName || AppState.db.condos.find(c => c.id === user.condoId)?.name || AppState.db.condos[0]?.name || 'Condomínio';
  const unit = user.unit || 'Unidade não informada';

  const num = 1000 + AppState.db.tickets.length + 1;
  const newTicketId = `#CH-${num}`;
  const newPendingId = `pend-${Date.now()}`;
  const today = todayFormatted();

  const newTicket = {
    id: newTicketId,
    title,
    category: 'Geral',
    description,
    date: today,
    shortDate: today.slice(0, 5),
    status: 'Aberto',
    priority: 'Média',
    condoName,
    unit,
    author: user.fullName || 'Condômino',
    residentCpf: user.cpf || '',
    visibleToResident: true,
    linkedPendingId: newPendingId,
    photos: [...AppState.draftPhotos],
    history: [
      { date: today, text: 'Chamado aberto pelo condômino e convertido em Pendência para a gestão.' }
    ]
  };

  const newPending = {
    id: newPendingId,
    title,
    subtitle: description.slice(0, 70),
    condoName,
    date: today.slice(0, 5),
    priority: newTicket.priority === 'Alta' ? 'Urgente' : 'Média',
    status: 'Em análise',
    origin: `Chamado ${newTicketId}`,
    linkedTicketId: newTicketId
  };

  AppState.db.tickets.unshift(newTicket);
  AppState.db.pendings.unshift(newPending);
  window.CondoData.saveDB(AppState.db);

  if (window.CondoCloud && window.CondoCloud.isCloudEnabled()) {
    const resAuth = AppState.db.session.residentAuth;
    const sb = window.CondoCloud.getSupabaseClient();
    if (resAuth && sb) {
      try {
        const { error } = await sb.rpc('resident_create_ticket', {
          p_cpf: resAuth.cpf,
          p_password: resAuth.password,
          p_ticket_id: newTicket.id,
          p_pending_id: newPending.id,
          p_title: newTicket.title,
          p_category: newTicket.category,
          p_description: newTicket.description,
          p_priority: newTicket.priority,
          p_condo_name: newTicket.condoName,
          p_unit: newTicket.unit,
          p_author: newTicket.author,
          p_date: newTicket.date,
          p_short_date: newTicket.shortDate,
          p_photos: newTicket.photos
        });
        if (error) console.error('Erro RPC resident_create_ticket:', error);
      } catch (err) {
        console.error('Erro ao enviar chamado para nuvem:', err);
      }
    } else {
      syncAdminRow('tickets', {
        id: newTicket.id,
        title: newTicket.title,
        category: newTicket.category,
        description: newTicket.description,
        date: newTicket.date,
        short_date: newTicket.shortDate,
        status: newTicket.status,
        priority: newTicket.priority,
        condo_name: newTicket.condoName,
        unit: newTicket.unit,
        author: newTicket.author,
        resident_cpf: newTicket.residentCpf,
        visible_to_resident: newTicket.visibleToResident,
        linked_pending_id: newTicket.linkedPendingId,
        photos: newTicket.photos,
        history: newTicket.history
      });
      syncAdminRow('pendings', {
        id: newPending.id,
        title: newPending.title,
        subtitle: newPending.subtitle,
        condo_name: newPending.condoName,
        date: newPending.date,
        priority: newPending.priority,
        status: newPending.status,
        origin: newPending.origin,
        linked_ticket_id: newPending.linkedTicketId
      });
    }
  }

  AppState.draftPhotos = [];
  AppState.draftTicket = null;
  AppState.residentScreen = 'res-meus-chamados';
  showToast(`Chamado ${newTicketId} enviado com sucesso!`);
  renderAll();
}

function renderResMeusChamados() {
  const user = AppState.db.currentUser.resident || {};
  const userCpfDigits = String(user.cpf || '').replace(/\D/g, '');
  const myTickets = (AppState.db.tickets || []).filter(t => {
    if (!userCpfDigits) return true;
    const tCpfDigits = String(t.residentCpf || '').replace(/\D/g, '');
    if (tCpfDigits) return tCpfDigits === userCpfDigits;
    return t.author === user.fullName;
  });
  const openCount = myTickets.filter(t => t.status === 'Aberto').length;
  const inProgressCount = myTickets.filter(t => t.status === 'Em andamento').length;
  const doneCount = myTickets.filter(t => t.status === 'Concluído').length;

  const filtered = myTickets.filter(t => {
    if (AppState.myTicketsTab === 'Em andamento') return t.status === 'Em andamento';
    if (AppState.myTicketsTab === 'Concluídos') return t.status === 'Concluído';
    return t.status === 'Aberto';
  });

  return `
    <div class="section-header-row">
      <div class="filter-tabs" style="margin-bottom:0;">
        <button class="filter-pill ${AppState.myTicketsTab === 'Em aberto' ? 'active' : ''}" onclick="AppState.myTicketsTab='Em aberto'; renderAll();">
          Em aberto (${openCount})
        </button>
        <button class="filter-pill ${AppState.myTicketsTab === 'Em andamento' ? 'active' : ''}" onclick="AppState.myTicketsTab='Em andamento'; renderAll();">
          Em andamento (${inProgressCount})
        </button>
        <button class="filter-pill ${AppState.myTicketsTab === 'Concluídos' ? 'active' : ''}" onclick="AppState.myTicketsTab='Concluídos'; renderAll();">
          Concluídos (${doneCount})
        </button>
      </div>
      <button class="btn-solid-sm" onclick="navigateResident('res-novo-chamado')">+ Novo Chamado</button>
    </div>

    ${filtered.length === 0 ? `
      <div class="empty-state-box">
        <div class="empty-icon">🔧</div>
        <h4>Nenhum chamado registrado</h4>
        <p>Abra um chamado para reportar problemas ou solicitar manutenção no condomínio.</p>
        <button class="btn-solid-sm" onclick="navigateResident('res-novo-chamado')">+ Abrir Chamado</button>
      </div>
    ` : `
      <div class="cards-grid-list">
        ${filtered.map(t => {
          let badgeClass = 'info';
          let badgeIcon = '⏳';
          if (t.status === 'Em andamento') { badgeClass = 'open'; badgeIcon = '🔔'; }
          if (t.status === 'Concluído') { badgeClass = 'paid'; badgeIcon = '✓'; }
          const dlInfo = getTicketDeadlineInfo(t);

          return `
            <div class="app-card clickable" onclick="openTicketModal('resident', '${t.id}')">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <span style="font-size:12.5px;font-weight:700;color:#64748b;">${t.id}</span>
                <span class="status-badge ${badgeClass}">${badgeIcon} ${t.status}</span>
              </div>
              <h4 style="font-size:15px;font-weight:700;color:#0f172a;">${t.title}</h4>
              <p style="font-size:13px;color:#475569;margin-top:4px;">${t.description.slice(0, 80)}${t.description.length > 80 ? '...' : ''}</p>
              ${dlInfo.deadline || dlInfo.extendedText ? `
                <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;font-size:11.5px;">
                  ${dlInfo.deadline ? `<span style="background:#eff6ff;color:#1d4ed8;padding:3px 8px;border-radius:6px;font-weight:700;">⏱️ Prazo: ${dlInfo.deadline}</span>` : ''}
                  ${dlInfo.extendedText ? `<span style="background:#fffbeb;color:#b45309;padding:3px 8px;border-radius:6px;font-weight:700;">⏳ ${dlInfo.extendedText}</span>` : ''}
                </div>
              ` : ''}
              <div style="margin-top:12px;padding-top:10px;border-top:1px solid #f1f5f9;display:flex;justify-content:space-between;font-size:12px;color:#64748b;">
                <span>${t.condoName || 'Condomínio'}</span>
                <span>Aberto em ${t.date}</span>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}

function getTicketDeadlineInfo(t) {
  let deadline = t?.deadline || '';
  let extendedText = t?.extendedText || '';
  const hist = Array.isArray(t?.history) ? t.history : [];
  hist.forEach(h => {
    const txt = String(h?.text || '');
    const mDl = txt.match(/Prazo definido:\s*([^.]+)/i);
    if (mDl) deadline = mDl[1].trim();
    const mExt = txt.match(/(Prazo prorrogado em\s+[^.]+)/i);
    if (mExt) extendedText = mExt[1].trim();
  });
  return { deadline, extendedText };
}

function parseDocTargetCondos(doc) {
  if (!doc) return ['Todos'];
  if (Array.isArray(doc.targetCondos) && doc.targetCondos.length > 0) {
    return doc.targetCondos.map(s => String(s || '').trim()).filter(Boolean);
  }
  const rawSize = String(doc.size || 'PDF');
  if (rawSize.includes('|')) {
    const [, encoded] = rawSize.split('|');
    const list = String(encoded || '').split(',').map(s => s.trim()).filter(Boolean);
    if (list.length > 0) return list;
  }
  return ['Todos'];
}

function encodeDocSizeWithCondos(baseSize, targetCondos) {
  const cleanBase = String(baseSize || 'PDF').split('|')[0] || 'PDF';
  const list = Array.isArray(targetCondos) ? targetCondos.map(s => String(s || '').trim()).filter(Boolean) : [];
  if (list.length === 0 || list.includes('Todos')) return cleanBase;
  return `${cleanBase}|${list.join(',')}`;
}

function isDocVisibleForCondo(doc, condoName) {
  const targets = parseDocTargetCondos(doc);
  if (targets.includes('Todos')) return true;
  const normalizedCondo = String(condoName || '').trim().toLowerCase();
  if (!normalizedCondo) return false;
  return targets.some(t => t.toLowerCase() === normalizedCondo);
}

function renderResDocumentos() {
  const tabs = ['Regulamentos', 'Atas', 'Todos'];
  const residentCondo = AppState.db.currentUser?.resident?.condoName || '';
  const filtered = (AppState.db.documents || []).filter(d => {
    if (!isDocVisibleForCondo(d, residentCondo)) return false;
    if (AppState.docsTab === 'Todos') return true;
    return d.category === AppState.docsTab;
  });

  return `
    <div class="section-header-row">
      <div class="filter-tabs" style="margin-bottom:0;">
        ${tabs.map(t => `
          <button class="filter-pill ${AppState.docsTab === t ? 'active' : ''}" onclick="AppState.docsTab='${t}'; renderAll();">${t}</button>
        `).join('')}
      </div>
    </div>

    ${filtered.length === 0 ? `
      <div class="empty-state-box">
        <div class="empty-icon">📁</div>
        <h4>Nenhum documento disponível</h4>
        <p>Os regulamentos internos, atas de assembleia e documentos publicados pela administração aparecerão aqui para leitura.</p>
      </div>
    ` : `
      <div class="cards-grid-list">
        ${filtered.map(doc => `
          <div class="app-card clickable" onclick="openDocumentModal('${doc.id}')">
            <div class="notice-item">
              <div class="notice-left">
                <div class="notice-icon-box" style="background:#dbeafe;color:#1d4ed8">
                  ${Icons.doc}
                </div>
                <div class="notice-info">
                  <h4>${doc.title}</h4>
                  <p>${doc.category} · ${doc.size} · ${doc.updatedAt}</p>
                </div>
              </div>
              ${Icons.chevronRight}
            </div>
          </div>
        `).join('')}
      </div>
    `}
  `;
}

function changeReservationMonth(delta) {
  let y = AppState.calendarYear;
  let m = AppState.calendarMonth + delta;
  if (m < 0) { m = 11; y -= 1; }
  if (m > 11) { m = 0; y += 1; }
  AppState.calendarYear = y;
  AppState.calendarMonth = m;
  renderAll();
}

const SPACE_SHIFTS = [
  { id: 'Manhã', label: '🌅 Manhã (08h às 12h)', short: '🌅 Manhã' },
  { id: 'Tarde', label: '☀️ Tarde (13h às 18h)', short: '☀️ Tarde' },
  { id: 'Noite', label: '🌙 Noite (19h às 23h)', short: '🌙 Noite' },
  { id: 'Dia inteiro', label: '📅 Dia inteiro', short: '📅 Dia inteiro' }
];

function getShiftLabel(shiftId, short = false) {
  const found = SPACE_SHIFTS.find(s => s.id === shiftId);
  if (!found) return shiftId || '📅 Dia inteiro';
  return short ? found.short : found.label;
}

function hasShiftConflict(reservations, brDate, shiftId) {
  const dayRes = (reservations || []).filter(r => r.date === brDate);
  if (dayRes.length === 0) return false;
  if (dayRes.some(r => r.blocked)) return true;
  if (shiftId === 'Dia inteiro') return true;
  if (dayRes.some(r => !r.shift || r.shift === 'Dia inteiro')) return true;
  return dayRes.some(r => r.shift === shiftId);
}

function getSpaceDayStatus(space, brDate) {
  const dayRes = (space?.reservations || []).filter(r => r.date === brDate);
  if (dayRes.length === 0) return { state: 'free', dayRes, freeShifts: ['Manhã', 'Tarde', 'Noite', 'Dia inteiro'] };
  if (dayRes.some(r => r.blocked)) return { state: 'maintenance', dayRes, freeShifts: [] };
  if (dayRes.some(r => !r.shift || r.shift === 'Dia inteiro')) return { state: 'full', dayRes, freeShifts: [] };
  const bookedSet = new Set(dayRes.map(r => r.shift));
  const freePeriodShifts = ['Manhã', 'Tarde', 'Noite'].filter(s => !bookedSet.has(s));
  if (freePeriodShifts.length === 0) return { state: 'full', dayRes, freeShifts: [] };
  return { state: 'partial', dayRes, freeShifts: freePeriodShifts };
}

function handleCalendarDayClick(isoDate) {
  const spaces = getResidentAvailableSpaces();
  if (spaces.length === 0) return;

  const filterId = AppState.calendarSpaceFilter;
  if (filterId && filterId !== 'ALL') {
    const sp = spaces.find(s => s.id === filterId);
    if (sp) {
      openSpaceReserveModal(sp.id, isoDate);
      return;
    }
  }
  if (spaces.length === 1) {
    openSpaceReserveModal(spaces[0].id, isoDate);
    return;
  }

  const brDate = isoDate.split('-').reverse().join('/');
  AppState.activeModal = {
    title: `Disponibilidade em ${brDate}`,
    html: `
      <p style="font-size:13px;color:#475569;margin-bottom:12px;">Escolha qual área comum deseja reservar para o dia <strong>${brDate}</strong>:</p>
      <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:14px;">
        ${spaces.map(sp => {
          const st = getSpaceDayStatus(sp, brDate);
          const isBlocked = st.state === 'maintenance';
          const isFull = st.state === 'full';
          const isPartial = st.state === 'partial';
          const statusText = isBlocked
            ? `🔒 Manutenção (${st.dayRes[0]?.resident || 'Bloqueado'})`
            : isFull
              ? `Todos os turnos ocupados`
              : isPartial
                ? `${st.freeShifts.length} turno(s) livre(s): ${st.freeShifts.join(', ')}`
                : 'Todos os turnos disponíveis';
          return `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border:1px solid #e2e8f0;border-radius:10px;background:${isBlocked ? '#f1f5f9' : isFull ? '#fef2f2' : isPartial ? '#fffbeb' : '#f8fafc'};">
              <div>
                <div style="font-size:14px;font-weight:700;color:#0f172a;">${sp.name}</div>
                <div style="font-size:12px;color:#64748b;">${sp.fee} · ${statusText}</div>
              </div>
              ${(isBlocked || isFull)
                ? `<span class="status-badge ${isBlocked ? 'info' : 'danger'}">${isBlocked ? '🔒 Manutenção' : 'Lotado'}</span>`
                : `<button class="btn-solid-sm" onclick="openSpaceReserveModal('${sp.id}', '${isoDate}')">Reservar</button>`
              }
            </div>
          `;
        }).join('')}
      </div>
      <button class="btn-outline-sm" onclick="closeModal()">Fechar</button>
    `
  };
  renderAll();
}

function renderResReservas() {
  const spaces = getResidentAvailableSpaces();
  if (spaces.length === 0) {
    return `
      <div class="empty-state-box">
        <div class="empty-icon">📅</div>
        <h4>Nenhuma área comum disponível</h4>
        <p>Seu condomínio ainda não possui áreas comuns cadastradas para reserva.</p>
      </div>
    `;
  }

  const activeFilter = spaces.some(s => s.id === AppState.calendarSpaceFilter) ? AppState.calendarSpaceFilter : 'ALL';
  const filteredSpaces = activeFilter === 'ALL' ? spaces : spaces.filter(s => s.id === activeFilter);

  const year = AppState.calendarYear;
  const month = AppState.calendarMonth;
  const monthNames = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  let todayBrIso = '';
  try {
    todayBrIso = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
  } catch (e) {
    todayBrIso = new Date().toISOString().slice(0, 10);
  }

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push('<div></div>');
  for (let d = 1; d <= daysInMonth; d++) {
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    const iso = `${year}-${mm}-${dd}`;
    const br = `${dd}/${mm}/${year}`;
    const isToday = iso === todayBrIso;

    const statuses = filteredSpaces.map(sp => getSpaceDayStatus(sp, br));
    const allMaintenance = statuses.length > 0 && statuses.every(st => st.state === 'maintenance');
    const allFull = statuses.length > 0 && statuses.every(st => st.state === 'full' || st.state === 'maintenance');
    const anyPartialOrBooked = statuses.some(st => st.state === 'partial' || st.state === 'full' || st.state === 'maintenance');

    let bg = '#ffffff';
    let border = isToday ? '#2563eb' : '#e2e8f0';
    let badge = `<span style="font-size:10px;color:#059669;font-weight:600;">Livre</span>`;
    if (allMaintenance) {
      bg = '#f1f5f9';
      border = isToday ? '#2563eb' : '#cbd5e1';
      badge = `<span style="font-size:10px;color:#475569;font-weight:700;">🔒 Manutenção</span>`;
    } else if (allFull) {
      bg = '#fef2f2';
      border = isToday ? '#2563eb' : '#fecaca';
      badge = `<span style="font-size:10px;color:#dc2626;font-weight:700;">Ocupado</span>`;
    } else if (anyPartialOrBooked) {
      const freeCount = statuses.filter(st => st.state === 'free' || st.state === 'partial').length;
      bg = '#fffbeb';
      border = isToday ? '#2563eb' : '#fde68a';
      badge = `<span style="font-size:10px;color:#d97706;font-weight:700;">${filteredSpaces.length === 1 ? `${statuses[0].freeShifts.length} turno(s)` : `${freeCount} livre(s)`}</span>`;
    }

    cells.push(`
      <button type="button" onclick="handleCalendarDayClick('${iso}')" style="background:${bg};border:${isToday ? '2px' : '1px'} solid ${border};border-radius:10px;padding:8px 4px;min-height:58px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;cursor:pointer;">
        <span style="font-size:14px;font-weight:700;color:${isToday ? '#1d4ed8' : '#0f172a'};">${d}${isToday ? ' · Hoje' : ''}</span>
        ${badge}
      </button>
    `);
  }

  return `
    <div class="section-header-row" style="flex-wrap:wrap;gap:10px;">
      <div class="filter-tabs" style="margin-bottom:0;flex-wrap:wrap;">
        <button class="filter-pill ${activeFilter === 'ALL' ? 'active' : ''}" onclick="AppState.calendarSpaceFilter='ALL'; renderAll();">
          Todas as Áreas (${spaces.length})
        </button>
        ${spaces.map(sp => `
          <button class="filter-pill ${activeFilter === sp.id ? 'active' : ''}" onclick="AppState.calendarSpaceFilter='${sp.id}'; renderAll();">
            ${sp.name}
          </button>
        `).join('')}
      </div>
    </div>

    <div class="app-card" style="margin-bottom:20px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <button class="btn-outline-sm" onclick="changeReservationMonth(-1)">‹ Anterior</button>
        <div style="text-align:center;">
          <h4 style="font-size:16px;font-weight:800;color:#0f172a;margin:0;">${monthNames[month]} ${year}</h4>
          <span style="font-size:11.5px;color:#64748b;">Clique em uma data livre para reservar</span>
        </div>
        <button class="btn-outline-sm" onclick="changeReservationMonth(1)">Próximo ›</button>
      </div>

      <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-bottom:6px;text-align:center;">
        ${weekDays.map(w => `<div style="font-size:11.5px;font-weight:700;color:#64748b;padding:4px 0;">${w}</div>`).join('')}
      </div>

      <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;">
        ${cells.join('')}
      </div>

      <div style="display:flex;gap:16px;flex-wrap:wrap;margin-top:14px;padding-top:12px;border-top:1px solid #f1f5f9;font-size:12px;color:#475569;">
        <span>🟢 <strong>Livre:</strong> disponível para reserva</span>
        <span>🟡 <strong>Parcial:</strong> alguma área ainda livre</span>
        <span>🔴 <strong>Ocupado:</strong> sem disponibilidade</span>
      </div>
    </div>

    <div class="section-header-row">
      <h3>Áreas Comuns Disponíveis</h3>
    </div>

    <div class="cards-grid-list">
      ${spaces.map(sp => `
        <div class="app-card" style="display:flex;gap:16px;align-items:center;">
          <div style="width:64px;height:64px;border-radius:12px;background:linear-gradient(135deg,#2563eb,#1d4ed8);display:flex;align-items:center;justify-content:center;font-size:26px;flex-shrink:0;color:#fff;">
            🏛️
          </div>
          <div style="flex:1;">
            <h4 style="font-size:15px;font-weight:700;color:#0f172a;">${sp.name}</h4>
            <p style="font-size:12.5px;color:#64748b;margin:3px 0 6px;">${sp.subtitle} · ${sp.fee}</p>
            <p style="font-size:12px;color:#059669;margin-bottom:10px;">${(sp.reservations || []).length} reserva(s) agendada(s)</p>
            <button class="btn-solid-sm" onclick="openSpaceReserveModal('${sp.id}')">
              Agendar Reserva
            </button>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function parseInspectionDate(dateStr) {
  if (!dateStr) return null;
  const s = String(dateStr).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const [y, m, d] = s.slice(0, 10).split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  if (/^\d{2}\/\d{2}\/\d{4}/.test(s)) {
    const [d, m, y] = s.slice(0, 10).split('/').map(Number);
    return new Date(y, m - 1, d);
  }
  const dt = new Date(s);
  return isNaN(dt.getTime()) ? null : new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
}

function validateResReportRange(startIso, endIso) {
  if (!startIso || !endIso) return 'Selecione a data inicial e a data final.';
  const start = parseInspectionDate(startIso);
  const end = parseInspectionDate(endIso);
  if (!start || !end) return 'Datas inválidas.';
  if (end < start) return 'A data final deve ser igual ou posterior à data inicial.';
  const maxEnd = new Date(start.getFullYear() + 1, start.getMonth(), start.getDate());
  if (end > maxEnd) {
    return 'O período máximo permitido para o relatório de vistorias é de 12 meses.';
  }
  return '';
}

function setResReportPreset(months) {
  const end = new Date();
  const start = new Date(end.getFullYear(), end.getMonth() - months, end.getDate());
  const toIso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  AppState.resReportStart = toIso(start);
  AppState.resReportEnd = toIso(end);
  AppState.resReportError = '';
  renderAll();
}

function applyResReportRange() {
  const startIso = document.getElementById('resReportStartInput')?.value || AppState.resReportStart;
  const endIso = document.getElementById('resReportEndInput')?.value || AppState.resReportEnd;
  AppState.resReportStart = startIso;
  AppState.resReportEnd = endIso;
  AppState.resReportError = validateResReportRange(startIso, endIso);
  if (AppState.resReportError) {
    showToast(AppState.resReportError);
  } else {
    showToast('Relatório atualizado para o período selecionado!');
  }
  renderAll();
}

function renderResVistorias() {
  const user = AppState.db.currentUser.resident || {};
  const userCondo = (user.condoName || '').trim().toLowerCase();
  const startIso = AppState.resReportStart || '';
  const endIso = AppState.resReportEnd || '';
  const rangeError = AppState.resReportError || validateResReportRange(startIso, endIso);

  const startDt = parseInspectionDate(startIso);
  const endDt = parseInspectionDate(endIso);

  const condoInspections = (AppState.db.inspections || []).filter(ins => {
    if (!userCondo) return true;
    return (ins.condoName || '').trim().toLowerCase() === userCondo;
  });

  const filtered = rangeError ? [] : condoInspections.filter(ins => {
    const dt = parseInspectionDate(ins.date);
    if (!dt || !startDt || !endDt) return false;
    return dt >= startDt && dt <= endDt;
  });

  const doneCount = filtered.filter(i => i.status === 'Concluída').length;
  let sumConf = 0;
  filtered.forEach(ins => {
    const total = (ins.checklist || []).length;
    const checked = (ins.checklist || []).filter(c => c.checked).length;
    sumConf += total > 0 ? Math.round((checked / total) * 100) : 0;
  });
  const avgConformity = filtered.length > 0 ? Math.round(sumConf / filtered.length) : 0;

  return `
    <div class="app-card" style="margin-bottom:20px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;margin-bottom:14px;">
        <div>
          <h3 style="font-size:16px;font-weight:800;color:#0f172a;margin:0 0 4px;">Gerar Relatório de Vistorias</h3>
          <p style="font-size:12.5px;color:#64748b;margin:0;">Escolha o intervalo de datas desejado (máximo de 12 meses) para consultar ou exportar em PDF.</p>
        </div>
        ${!rangeError && filtered.length > 0 ? `
          <button class="btn-solid-sm" onclick="exportInspectionReportPDF()">📄 Exportar / Imprimir PDF</button>
        ` : ''}
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
        <button class="filter-pill" onclick="setResReportPreset(1)">Último 1 mês</button>
        <button class="filter-pill" onclick="setResReportPreset(3)">Últimos 3 meses</button>
        <button class="filter-pill" onclick="setResReportPreset(6)">Últimos 6 meses</button>
        <button class="filter-pill" onclick="setResReportPreset(12)">Últimos 12 meses</button>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;align-items:end;">
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Data Inicial</label>
          <input type="date" id="resReportStartInput" class="form-control" value="${escapeAttr(startIso)}" />
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Data Final (máx. 12 meses)</label>
          <input type="date" id="resReportEndInput" class="form-control" value="${escapeAttr(endIso)}" />
        </div>
        <div>
          <button class="btn-primary-blue" style="width:100%;" onclick="applyResReportRange()">Gerar Relatório</button>
        </div>
      </div>

      ${rangeError ? `
        <div style="margin-top:12px;padding:10px 14px;border-radius:10px;background:#fef2f2;border:1px solid #fecaca;color:#b91c1c;font-size:13px;font-weight:600;">
          ⚠️ ${rangeError}
        </div>
      ` : ''}
    </div>

    ${!rangeError ? `
      <div class="kpi-grid-2x3" style="margin-bottom:20px;">
        <div class="kpi-card">
          <div class="kpi-top">📋 Vistorias no Período</div>
          <div class="kpi-number">${filtered.length}</div>
          <div class="kpi-sub">${user.condoName || 'Seu condomínio'}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top">✓ Concluídas</div>
          <div class="kpi-number" style="color:#059669;">${doneCount}</div>
          <div class="kpi-sub">De ${filtered.length} registrada(s)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top">📊 Conformidade Média</div>
          <div class="kpi-number" style="color:#2563eb;">${avgConformity}%</div>
          <div class="kpi-sub">Itens verificados</div>
        </div>
      </div>

      ${filtered.length === 0 ? `
        <div class="empty-state-box">
          <div class="empty-icon">📑</div>
          <h4>Nenhuma vistoria encontrada neste período</h4>
          <p>Não há registros de vistorias entre ${startIso.split('-').reverse().join('/')} e ${endIso.split('-').reverse().join('/')}.</p>
        </div>
      ` : `
        <div class="cards-grid-list">
          ${filtered.map(ins => {
            const total = (ins.checklist || []).length;
            const checked = (ins.checklist || []).filter(c => c.checked).length;
            const conf = total > 0 ? Math.round((checked / total) * 100) : 0;
            const confColor = conf >= 80 ? '#059669' : conf >= 50 ? '#d97706' : '#dc2626';
            return `
              <div class="app-card">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
                  <div>
                    <h4 style="font-size:15px;font-weight:800;color:#0f172a;margin:0;">${ins.type}</h4>
                    <p style="font-size:12.5px;color:#64748b;margin:3px 0 0;">${ins.condoName} · ${ins.date} às ${ins.time || '09:00'} · Resp.: ${ins.inspector || 'Gestor'}</p>
                  </div>
                  <div style="display:flex;gap:8px;align-items:center;">
                    <span class="status-badge ${ins.status === 'Concluída' ? 'paid' : 'open'}">${ins.status}</span>
                    <span style="font-size:13px;font-weight:800;color:${confColor};">${conf}% conforme</span>
                  </div>
                </div>

                ${ins.observations ? `
                  <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px;font-size:13px;color:#334155;margin-bottom:10px;">
                    <strong>Observações:</strong> ${ins.observations}
                  </div>
                ` : ''}

                <div style="font-size:12.5px;color:#475569;margin-bottom:${(ins.photos || []).length > 0 ? '10px' : '0'};">
                  ✓ ${checked} de ${total} itens verificados no checklist · 📷 ${(ins.photos || []).length} foto(s)
                </div>

                ${(ins.photos || []).length > 0 ? `
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    ${ins.photos.map(p => p.imageData ? `
                      <img src="${p.imageData}" alt="${escapeAttr(p.caption || 'Foto')}" onclick="openPhotoZoomModal('${p.imageData}', '${escapeAttr(p.caption || ins.type)}')" style="width:72px;height:72px;object-fit:cover;border-radius:8px;border:1px solid #cbd5e1;cursor:pointer;" />
                    ` : '').join('')}
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      `}
    ` : ''}
  `;
}

/* ==========================================================================
   VISÃO DO GESTOR / ADMINISTRADORA
   ========================================================================== */
function getAdminPlanLimits() {
  const admin = AppState.db.currentUser?.admin || {};
  const planId = admin.planId || 'essencial';
  const plans = (window.CONDOGEST_CONFIG && window.CONDOGEST_CONFIG.PLANS) || [];
  const found = plans.find(p => p.id === planId);
  return {
    planId,
    name: found ? found.name : 'Essencial',
    maxCondos: found && found.maxCondos ? found.maxCondos : 2,
    maxUnits: found && found.maxUnits ? found.maxUnits : 150
  };
}

function renderAdminBillingBanner() {
  let spyBanner = '';
  if (AppState.impersonatingManagerId && AppState.impersonatingManager) {
    const m = AppState.impersonatingManager;
    spyBanner = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:10px 14px;margin-bottom:12px;border-radius:10px;background:#312e81;color:#fff;font-size:13px;box-shadow:0 4px 12px rgba(49,46,129,.25);">
        <div>
          <strong>👁️ MODO ESPIÃO / SUPORTE (Somente Leitura)</strong> — Visualizando toda a plataforma como <strong>${escapeAttr(m.full_name || m.email)}</strong> (${escapeAttr(m.email || '')})
        </div>
        <button class="btn-outline-sm" style="background:#fff;color:#312e81;border:none;font-weight:700;" onclick="exitSpyMode()">← Voltar ao Gerenciamento de Clientes</button>
      </div>
    `;
  }

  const admin = AppState.db.currentUser?.admin;
  if (!admin || admin.isInspector || !admin.dueDate || AppState.billingBannerDismissed) return spyBanner;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(String(admin.dueDate).slice(0, 10) + 'T00:00:00');
  if (Number.isNaN(due.getTime())) return spyBanner;
  const days = Math.round((due - today) / (1000 * 60 * 60 * 24));
  const isTrial = admin.billingStatus === 'Trial';

  if (!isTrial && days > 3 && admin.billingStatus !== 'Em débito') return spyBanner;

  const dueBr = String(admin.dueDate).slice(0, 10).split('-').reverse().join('/');
  const waNum = (window.CONDOGEST_CONFIG && window.CONDOGEST_CONFIG.WHATSAPP_NUMBER) || '5555992076676';
  const payUrl = admin.paymentLink || `https://wa.me/${waNum}?text=${encodeURIComponent(`Olá! Quero regularizar/renovar meu plano ${getAdminPlanLimits().name} no ProCondomínios (${admin.email || admin.fullName}).`)}`;
  const isUrgent = days <= 0 || admin.billingStatus === 'Em débito';
  const bg = isUrgent ? '#fef2f2' : isTrial ? '#eff6ff' : '#fffbeb';
  const border = isUrgent ? '#fecaca' : isTrial ? '#bfdbfe' : '#fde68a';
  const color = isUrgent ? '#991b1b' : isTrial ? '#1e40af' : '#92400e';

  const msg = isUrgent
    ? `⚠️ Sua assinatura (${getAdminPlanLimits().name}) ${days < 0 ? `venceu há ${Math.abs(days)} dia(s)` : 'vence hoje'} (${dueBr}). Regularize para evitar a suspensão automática.`
    : isTrial
      ? `🧪 Período de Teste (${getAdminPlanLimits().name}): restam ${days} dia(s) (até ${dueBr}).`
      : `⏳ Aviso de vencimento: seu plano ${getAdminPlanLimits().name} vence em ${days} dia(s) (${dueBr}).`;

  return spyBanner + `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:10px 14px;margin-bottom:14px;border-radius:10px;background:${bg};border:1px solid ${border};color:${color};font-size:13px;">
      <div style="font-weight:600;">${msg}</div>
      <div style="display:flex;align-items:center;gap:8px;">
        <a href="${escapeAttr(payUrl)}" target="_blank" rel="noopener" class="btn-solid-sm" style="background:${isUrgent ? '#dc2626' : '#2563eb'};text-decoration:none;">💳 Regularizar Agora</a>
        <button class="btn-outline-sm" onclick="AppState.billingBannerDismissed=true;renderAll();">Ocultar</button>
      </div>
    </div>
  `;
}

function openPendingPaymentModal({ fullName, email, planId, invalidCodeWarning }) {
  const plans = (window.CONDOGEST_CONFIG && window.CONDOGEST_CONFIG.PLANS) || [];
  const plan = plans.find(p => p.id === planId) || { name: 'Essencial', monthlyPrice: 97 };
  const waNum = (window.CONDOGEST_CONFIG && window.CONDOGEST_CONFIG.WHATSAPP_NUMBER) || '5555992076676';
  const waMsg = `Olá! Acabei de me cadastrar no ProCondomínios e quero liberar meu acesso.\nNome: ${fullName}\nE-mail: ${email}\nPlano: ${plan.name} (R$ ${plan.monthlyPrice}/mês)`;
  const waUrl = `https://wa.me/${waNum}?text=${encodeURIComponent(waMsg)}`;
  AppState.activeModal = {
    title: '⏳ Cadastro Recebido · Aguardando Liberação',
    html: `
      ${invalidCodeWarning ? `<div style="background:#fef2f2;border:1px solid #fecaca;color:#991b1b;padding:10px 12px;border-radius:8px;font-size:12.5px;margin-bottom:12px;">⚠️ ${escapeAttr(invalidCodeWarning)} Sua conta foi criada e aguarda liberação.</div>` : ''}
      <p style="font-size:13.5px;color:#334155;line-height:1.55;margin-bottom:14px;">
        Olá <strong>${escapeAttr(fullName)}</strong>! Sua conta para o e-mail <strong>${escapeAttr(email)}</strong> foi criada no plano <strong>${escapeAttr(plan.name)} (R$ ${plan.monthlyPrice}/mês)</strong>.
      </p>
      <p style="font-size:13px;color:#475569;line-height:1.55;margin-bottom:16px;">
        Para evitar uso não autorizado, o painel é liberado imediatamente após a confirmação da assinatura (ou via código de liberação fornecido pelo nosso atendimento).
      </p>
      <div style="display:flex;flex-direction:column;gap:8px;">
        <a href="${escapeAttr(waUrl)}" target="_blank" rel="noopener" class="btn-primary-blue" style="text-align:center;text-decoration:none;background:#16a34a;">
          📲 Finalizar Assinatura / Solicitar Liberação no WhatsApp
        </a>
        <button class="btn-outline-sm" onclick="closeModal()">Já paguei · Voltar para Login</button>
      </div>
    `
  };
  renderAll();
}

function openForcePasswordChangeModal() {
  AppState.activeModal = {
    title: '🔐 Alterar Senha Após Reset',
    noClose: true,
    html: `
      <p style="font-size:13px;color:#475569;margin-bottom:14px;">
        Sua senha foi redefinida pelo suporte da plataforma. Por segurança, defina uma <strong>nova senha pessoal</strong> para continuar usando o sistema.
      </p>
      <div class="form-group">
        <label class="form-label">Nova Senha (mínimo 6 caracteres)</label>
        <input type="password" id="forceModalNewPass" class="form-control" placeholder="Digite a nova senha" minlength="6" required />
      </div>
      <div class="form-group">
        <label class="form-label">Confirmar Nova Senha</label>
        <input type="password" id="forceModalConfirmPass" class="form-control" placeholder="Repita a nova senha" minlength="6" required />
      </div>
      <button class="btn-primary-blue" style="width:100%;" onclick="submitForcePasswordChange('modal')">Salvar Nova Senha e Acessar</button>
    `
  };
  renderAll();
}

async function submitForcePasswordChange(source = 'modal') {
  const newId = source === 'inline' ? 'forceInlineNewPass' : 'forceModalNewPass';
  const confId = source === 'inline' ? 'forceInlineConfirmPass' : 'forceModalConfirmPass';
  const p1 = (document.getElementById(newId)?.value || '').trim();
  const p2 = (document.getElementById(confId)?.value || '').trim();
  if (p1.length < 6) {
    showToast('A nova senha deve ter pelo menos 6 caracteres.');
    return;
  }
  if (p1 !== p2) {
    showToast('As senhas não conferem. Digite novamente.');
    return;
  }

  if (window.CondoCloud && window.CondoCloud.isCloudEnabled() && typeof window.CondoCloud.changeSyndicPasswordCloud === 'function') {
    const res = await window.CondoCloud.changeSyndicPasswordCloud(p1);
    if (!res.ok) {
      showToast('Erro ao atualizar senha: ' + (res.error || 'Tente novamente.'));
      return;
    }
  }

  if (AppState.db.currentUser?.admin) {
    AppState.db.currentUser.admin.mustChangePassword = false;
    window.CondoData.saveDB(AppState.db);
  }
  AppState.activeModal = null;
  showToast('Senha alterada com sucesso! Bem-vindo ao ProCondomínios.');
  renderAll();
}

function renderAdminViewport() {
  const admin = AppState.db.currentUser?.admin;
  if (admin && admin.mustChangePassword && !admin.isInspector && !AppState.impersonatingManagerId) {
    if (AppState.activeModal) {
      return `
        <div class="app-card" style="max-width:460px;margin:40px auto;padding:24px;text-align:center;">
          <h3 style="font-size:17px;font-weight:800;color:#0f172a;margin-bottom:6px;">🔐 Troca de Senha Obrigatória</h3>
          <p style="font-size:13px;color:#64748b;">Defina sua nova senha na janela aberta para liberar o painel.</p>
        </div>
      `;
    }
    return `
      <div class="app-card" style="max-width:460px;margin:40px auto;padding:24px;">
        <h3 style="font-size:18px;font-weight:800;color:#0f172a;margin-bottom:8px;">🔐 Defina sua Nova Senha</h3>
        <p style="font-size:13px;color:#475569;margin-bottom:16px;">
          Sua senha foi resetada pelo suporte. Crie uma nova senha pessoal (mín. 6 caracteres) para liberar o painel.
        </p>
        <div class="form-group">
          <label class="form-label">Nova Senha</label>
          <input type="password" id="forceInlineNewPass" class="form-control" placeholder="Mínimo 6 caracteres" minlength="6" required />
        </div>
        <div class="form-group">
          <label class="form-label">Confirmar Nova Senha</label>
          <input type="password" id="forceInlineConfirmPass" class="form-control" placeholder="Repita a nova senha" minlength="6" required />
        </div>
        <button class="btn-primary-blue" style="width:100%;" onclick="submitForcePasswordChange('inline')">Salvar Nova Senha e Continuar</button>
      </div>
    `;
  }
  const banner = renderAdminBillingBanner();
  let content = '';
  switch (AppState.adminScreen) {
    case 'adm-dashboard': content = renderAdmDashboard(); break;
    case 'adm-condominios': content = hasAdminPermission('condominios') ? renderAdmCondominios() : renderAdmDashboard(); break;
    case 'adm-condominos': content = hasAdminPermission('condominos') ? renderAdmCondominos() : renderAdmDashboard(); break;
    case 'adm-areas-comuns': content = hasAdminPermission('espacos') ? renderAdmAreasComuns() : renderAdmDashboard(); break;
    case 'adm-emergencia': content = hasAdminPermission('emergencia') ? renderAdmEmergencia() : renderAdmDashboard(); break;
    case 'adm-equipe': content = hasAdminPermission('equipe') ? renderAdmEquipe() : renderAdmDashboard(); break;
    case 'adm-agenda': content = hasAdminPermission('agenda') ? renderAdmAgenda() : renderAdmDashboard(); break;
    case 'adm-vistoria': content = hasAdminPermission('vistoria') ? renderAdmVistoria() : renderAdmDashboard(); break;
    case 'adm-pendencias': content = hasAdminPermission('pendencias') ? renderAdmPendencias() : renderAdmDashboard(); break;
    case 'adm-chamados': content = hasAdminPermission('chamados') ? renderAdmChamados() : renderAdmDashboard(); break;
    case 'adm-documentos': content = hasAdminPermission('documentos') ? renderAdmDocumentos() : renderAdmDashboard(); break;
    case 'adm-relatorio': content = hasAdminPermission('relatorio') ? renderAdmRelatorio() : renderAdmDashboard(); break;
    case 'adm-qrcodes': content = hasAdminPermission('qrcodes') ? renderAdmQRCodes() : renderAdmDashboard(); break;
    default: content = renderAdmDashboard();
  }
  return banner + content;
}

function renderAdminNewTicketAlertCard() {
  if (!hasAdminPermission('chamados')) return '';
  const visibleTickets = filterByInspectorCondos(AppState.db.tickets || []);
  const openNewTickets = visibleTickets.filter(t => String(t.status || '').trim().toLowerCase() === 'aberto');
  if (openNewTickets.length === 0) return '';

  const alertClickAction = openNewTickets.length === 1
    ? `AppState.admTicketsTab='Abertos'; navigateAdmin('adm-chamados'); openTicketModal('admin', '${openNewTickets[0].id}');`
    : `AppState.admTicketsTab='Abertos'; navigateAdmin('adm-chamados');`;

  return `
    <div class="pulse-alert-card" onclick="${alertClickAction}">
      <div style="display:flex;align-items:center;gap:12px;">
        <span class="pulse-dot-red"></span>
        <div>
          <div style="font-size:14.5px;font-weight:800;color:#991b1b;">
            🚨 ${openNewTickets.length === 1 ? 'Novo chamado aberto por morador!' : `${openNewTickets.length} novos chamados abertos por moradores!`}
          </div>
          <div style="font-size:12.5px;color:#b91c1c;margin-top:2px;">
            ${openNewTickets.length === 1
              ? `${openNewTickets[0].condoName} (${openNewTickets[0].unit || 'Unidade'}) · ${openNewTickets[0].title}`
              : `Condomínios: ${Array.from(new Set(openNewTickets.map(t => t.condoName))).join(', ')} · Clique para atender`}
          </div>
        </div>
      </div>
      <span style="font-size:12.5px;font-weight:800;color:#dc2626;white-space:nowrap;">Abrir Chamado →</span>
    </div>
  `;
}

function renderAdmDashboard() {
  const isInsp = isInspectorUser();
  const totalCondos = AppState.db.condos.length;
  const totalResidents = (AppState.db.residents || []).length;
  const totalUnits = AppState.db.condos.reduce((acc, c) => acc + Number(c.units || 0), 0);
  const occupiedSet = new Set(
    (AppState.db.residents || [])
      .map(r => `${String(r.condoName || '').trim().toLowerCase()}|${String(r.unit || '').trim().toLowerCase()}`)
      .filter(k => !k.endsWith('|') && !k.endsWith('|a definir'))
  );
  const rawOccupied = occupiedSet.size > 0 ? occupiedSet.size : totalResidents;
  const occupiedUnits = totalUnits > 0 ? Math.min(totalUnits, rawOccupied) : rawOccupied;
  const vacantUnits = Math.max(0, totalUnits - occupiedUnits);

  const visibleInspections = filterByInspectorCondos(AppState.db.inspections);
  const visibleTickets = filterByInspectorCondos(AppState.db.tickets);
  const visiblePendings = filterByInspectorCondos(AppState.db.pendings);

  const totalInspections = visibleInspections.length;
  const doneInspections = visibleInspections.filter(i => i.status === 'Concluída').length;
  const pendInspections = totalInspections - doneInspections;

  const activeTickets = visibleTickets.filter(t => t.status !== 'Concluído').length;
  const activePendings = visiblePendings.filter(p => p.status !== 'Resolvida').length;
  const allowedCondos = AppState.db.currentUser?.admin?.allowedCondos || [];

  return `
    ${isInsp ? `
      <div class="app-card" style="margin-bottom:16px;background:#eff6ff;border-color:#bfdbfe;">
        <div style="font-size:13.5px;font-weight:700;color:#1e40af;">
          📋 Acesso de Vistoriador · Condomínios liberados: ${allowedCondos.includes('Todos') ? 'Todos' : (allowedCondos.join(', ') || 'Nenhum')}
        </div>
      </div>
    ` : ''}

    <div class="kpi-grid-2x3">
      ${!isInsp ? `
        <div class="kpi-card" onclick="navigateAdmin('adm-condominios')">
          <div class="kpi-top">🏢 Condomínios</div>
          <div class="kpi-number">${totalCondos}</div>
          <div class="kpi-sub pos">Gerenciar carteira →</div>
        </div>

        <div class="kpi-card" onclick="navigateAdmin('adm-condominos')">
          <div class="kpi-top">👥 Moradores</div>
          <div class="kpi-number">${totalResidents}</div>
          <div class="kpi-sub pos">Cadastrar moradores →</div>
        </div>

        <div class="kpi-card" onclick="navigateAdmin('adm-condominios')">
          <div class="kpi-top">🔑 Unidades (${totalUnits})</div>
          <div class="kpi-number">${occupiedUnits}</div>
          <div class="kpi-sub">
            <span style="color:#059669;">✓ ${occupiedUnits} ocupadas</span> ·
            <span style="color:#d97706;">🏷️ ${vacantUnits} vazias p/ locação</span>
          </div>
        </div>
      ` : ''}

      ${hasAdminPermission('agenda') ? `
        <div class="kpi-card" onclick="navigateAdmin('adm-agenda')">
          <div class="kpi-top">📋 Vistorias</div>
          <div class="kpi-number">${totalInspections}</div>
          <div class="kpi-sub">
            <span style="color:#059669;">✓ ${doneInspections} concluídas</span>
            <span style="color:#d97706;">⏳ ${pendInspections} pendentes</span>
          </div>
        </div>
      ` : ''}

      ${hasAdminPermission('chamados') ? `
        <div class="kpi-card" onclick="navigateAdmin('adm-chamados')">
          <div class="kpi-top">🔧 Chamados Ativos</div>
          <div class="kpi-number">${activeTickets}</div>
          <div class="kpi-sub">Total registrado: ${visibleTickets.length}</div>
        </div>
      ` : ''}

      ${hasAdminPermission('pendencias') ? `
        <div class="kpi-card" onclick="navigateAdmin('adm-pendencias')">
          <div class="kpi-top">⚠️ Pendências</div>
          <div class="kpi-number">${activePendings}</div>
          <div class="kpi-sub">Aguardando solução</div>
        </div>
      ` : ''}

      ${hasAdminPermission('relatorio') ? `
        <div class="kpi-card" onclick="navigateAdmin('adm-relatorio')">
          <div class="kpi-top">📑 Relatórios PDF</div>
          <div class="kpi-number">${doneInspections}</div>
          <div class="kpi-sub pos">Consultar laudos →</div>
        </div>
      ` : ''}
    </div>

    <div class="section-header-row">
      <h3>${isInsp ? 'Ações Rápidas do Vistoriador' : 'Cadastros Rápidos da Administradora'}</h3>
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px;">
      ${!isInsp ? `
        <button class="btn-outline-sm" style="padding:14px;" onclick="openNewCondoModal()">🏢 + Cadastrar Condomínio</button>
        <button class="btn-outline-sm" style="padding:14px;" onclick="openNewResidentModal()">👥 + Cadastrar Morador</button>
        <button class="btn-outline-sm" style="padding:14px;" onclick="navigateAdmin('adm-equipe')">🛡️ Gerenciar Equipe</button>
      ` : ''}
      ${hasAdminPermission('agenda') ? `<button class="btn-outline-sm" style="padding:14px;" onclick="openNewInspectionModal()">📋 + Agendar Vistoria</button>` : ''}
      ${hasAdminPermission('pendencias') ? `<button class="btn-outline-sm" style="padding:14px;" onclick="openNewPendingModal()">⚠️ + Registrar Pendência</button>` : ''}
      ${!isInsp ? `
        <button class="btn-outline-sm" style="padding:14px;" onclick="openNewNoticeModal()">📢 + Publicar Comunicado</button>
        <button class="btn-outline-sm" style="padding:14px;" onclick="openNewSpaceModal()">🏛️ + Cadastrar Área Comum</button>
        <button class="btn-outline-sm" style="padding:14px;" onclick="openNewDocumentModal()">📁 + Publicar Documento</button>
      ` : ''}
    </div>
  `;
}

function openCondoDashboard(condoId) {
  AppState.selectedCondoId = condoId;
  AppState.activeModal = null;
  renderAll();
}

function renderCondoDashboard(c) {
  const condoNameLower = String(c.name || '').trim().toLowerCase();
  const condoResidents = (AppState.db.residents || []).filter(r =>
    r.condoId === c.id || String(r.condoName || '').trim().toLowerCase() === condoNameLower
  );
  const totalUnits = Number(c.units || 0);
  const occupiedSet = new Set(
    condoResidents
      .map(r => String(r.unit || '').trim().toLowerCase())
      .filter(u => u && u !== 'a definir')
  );
  const rawOccupied = occupiedSet.size > 0 ? occupiedSet.size : condoResidents.length;
  const occupiedUnits = totalUnits > 0 ? Math.min(totalUnits, rawOccupied) : rawOccupied;
  const vacantUnits = Math.max(0, totalUnits - occupiedUnits);

  const condoInspections = (AppState.db.inspections || []).filter(i =>
    String(i.condoName || '').trim().toLowerCase() === condoNameLower
  );
  const doneInspections = condoInspections.filter(i => i.status === 'Concluída').length;
  const pendInspections = condoInspections.length - doneInspections;

  const condoTickets = (AppState.db.tickets || []).filter(t =>
    String(t.condoName || '').trim().toLowerCase() === condoNameLower
  );
  const openTicketsList = condoTickets.filter(t => t.status !== 'Concluído');
  const newTicketsCount = condoTickets.filter(t => String(t.status || '').trim().toLowerCase() === 'aberto').length;
  const doneTicketsCount = condoTickets.filter(t => t.status === 'Concluído').length;

  const condoPendings = (AppState.db.pendings || []).filter(p =>
    String(p.condoName || '').trim().toLowerCase() === condoNameLower
  );
  const openPendingsList = condoPendings.filter(p => p.status !== 'Resolvida');
  const urgentPendingsCount = openPendingsList.filter(p => p.priority === 'Urgente').length;
  const resolvedPendingsCount = condoPendings.filter(p => p.status === 'Resolvida').length;

  const condoSpaces = (AppState.db.spaces || []).filter(sp => {
    const spCondo = String(sp.condoName || '').trim().toLowerCase();
    return !spCondo || spCondo === 'todos' || spCondo === condoNameLower;
  });
  const condoReservationsCount = condoSpaces.reduce((acc, sp) => acc + (sp.reservations || []).length, 0);

  const conformity = Number(c.conformity !== undefined ? c.conformity : 100);

  return `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:16px;">
      <button class="btn-outline-sm" onclick="AppState.selectedCondoId=null; renderAll();">
        ← Voltar para Condomínios
      </button>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn-solid-sm" onclick="openNewResidentModal('${c.id}')">👥 + Morador</button>
        <button class="btn-outline-sm" onclick="openNewSpaceModal('${escapeAttr(c.name)}')">📅 + Área Comum</button>
        <button class="btn-outline-sm" onclick="openNewInspectionModal('${escapeAttr(c.name)}')">📋 Agendar Vistoria</button>
        <button class="btn-outline-sm" onclick="openNewPendingModal('${escapeAttr(c.name)}')">⚠️ + Pendência</button>
        <button class="btn-outline-sm" onclick="exportCondoFullReport('${c.id}')">📄 Exportar Relatório Completo</button>
        <button class="btn-outline-sm" onclick="openCondoDetailModal('${c.id}')">⚙️ Gerenciar / Excluir</button>
      </div>
    </div>

    <div class="app-card" style="margin-bottom:18px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
        <div style="display:flex;align-items:center;gap:14px;">
          <div class="shortcut-icon blue" style="flex-shrink:0;">${Icons.building}</div>
          <div>
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <h3 style="font-size:18px;font-weight:800;color:#0f172a;">${c.name}</h3>
              <span class="status-badge ${c.status === 'Ativo' ? 'paid' : 'open'}">${c.status}</span>
            </div>
            <p style="font-size:13px;color:#475569;margin-top:4px;">
              📍 ${c.address || c.city || 'Endereço não informado'}${c.city && c.address ? ` · ${c.city}` : ''}
            </p>
            <p style="font-size:12.5px;color:#64748b;margin-top:2px;">
              👤 Síndico: <strong>${c.syndic || 'Não informado'}</strong>
            </p>
          </div>
        </div>
      </div>
    </div>

    <div class="kpi-grid-2x3">
      <div class="kpi-card" onclick="AppState.condominosCondoFilter='${escapeAttr(c.id)}'; navigateAdmin('adm-condominos');">
        <div class="kpi-top">🔑 Unidades (${totalUnits})</div>
        <div class="kpi-number">${occupiedUnits} <span style="font-size:14px;font-weight:600;color:#64748b;">ocupadas</span></div>
        <div class="kpi-sub ${vacantUnits > 0 ? 'warn' : 'pos'}">${vacantUnits} para locação</div>
      </div>

      <div class="kpi-card" onclick="AppState.condominosCondoFilter='${escapeAttr(c.id)}'; navigateAdmin('adm-condominos');">
        <div class="kpi-top">👥 Moradores</div>
        <div class="kpi-number">${condoResidents.length}</div>
        <div class="kpi-sub pos">Gerenciar moradores →</div>
      </div>

      <div class="kpi-card" onclick="navigateAdmin('adm-areas-comuns'); AppState.admSpacesCondoFilter='${escapeAttr(c.name)}'; renderAll();">
        <div class="kpi-top">📅 Área Comum</div>
        <div class="kpi-number">${condoSpaces.length}</div>
        <div class="kpi-sub pos">${condoReservationsCount} reserva(s) · Criar / Gerenciar →</div>
      </div>

      <div class="kpi-card" onclick="AppState.admAgendaCondoFilter='${escapeAttr(c.name)}'; navigateAdmin('adm-agenda');">
        <div class="kpi-top">📋 Vistorias</div>
        <div class="kpi-number">${condoInspections.length}</div>
        <div class="kpi-sub pos">${doneInspections} concluídas · ${pendInspections} agendadas</div>
      </div>

      <div class="kpi-card" onclick="AppState.admTicketsCondoFilter='${escapeAttr(c.name)}'; navigateAdmin('adm-chamados');">
        <div class="kpi-top">🔧 Chamados</div>
        <div class="kpi-number">${openTicketsList.length}</div>
        <div class="kpi-sub ${newTicketsCount > 0 ? 'warn' : 'pos'}">${newTicketsCount} novos · ${doneTicketsCount} concluídos</div>
      </div>

      <div class="kpi-card" onclick="AppState.admPendingsCondoFilter='${escapeAttr(c.name)}'; navigateAdmin('adm-pendencias');">
        <div class="kpi-top">⚠️ Pendências</div>
        <div class="kpi-number">${openPendingsList.length}</div>
        <div class="kpi-sub ${urgentPendingsCount > 0 ? 'warn' : 'pos'}">${urgentPendingsCount} urgentes · ${resolvedPendingsCount} concluídas</div>
      </div>

      <div class="kpi-card" onclick="openCondoDetailModal('${c.id}')">
        <div class="kpi-top">📊 Conformidade</div>
        <div class="kpi-number">${conformity}%</div>
        <div class="kpi-sub ${conformity >= 80 ? 'pos' : 'warn'}">Status: ${c.status}</div>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;margin-top:18px;">
      <div class="app-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <h4 style="font-size:15px;font-weight:700;color:#0f172a;">⚠️ Pendências em Aberto (${openPendingsList.length})</h4>
          <button class="btn-outline-sm" onclick="AppState.admPendingsCondoFilter='${escapeAttr(c.name)}'; navigateAdmin('adm-pendencias');">Ver todas →</button>
        </div>
        ${openPendingsList.length === 0 ? `
          <p style="font-size:13px;color:#64748b;">Nenhuma pendência em aberto neste condomínio.</p>
        ` : openPendingsList.slice(0, 5).map(p => `
          <div class="clickable" onclick="openPendingDetailModal('${p.id}')" style="padding:10px;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:8px;background:#f8fafc;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <strong style="font-size:13.5px;color:#0f172a;">${p.title}</strong>
              <span class="status-badge ${p.priority === 'Urgente' ? 'overdue' : p.priority === 'Baixa' ? 'info' : 'open'}">${p.priority}</span>
            </div>
            <div style="font-size:12px;color:#64748b;margin-top:4px;">${p.subtitle}</div>
          </div>
        `).join('')}
      </div>

      <div class="app-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <h4 style="font-size:15px;font-weight:700;color:#0f172a;">🔧 Chamados Recentes (${condoTickets.length})</h4>
          <button class="btn-outline-sm" onclick="AppState.admTicketsCondoFilter='${escapeAttr(c.name)}'; navigateAdmin('adm-chamados');">Ver todos →</button>
        </div>
        ${condoTickets.length === 0 ? `
          <p style="font-size:13px;color:#64748b;">Nenhum chamado registrado neste condomínio.</p>
        ` : condoTickets.slice(0, 5).map(t => `
          <div class="clickable" onclick="openTicketModal('admin', '${t.id}')" style="padding:10px;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:8px;background:#f8fafc;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <strong style="font-size:13.5px;color:#0f172a;">${t.id} · ${t.title}</strong>
              <span class="status-badge ${t.status === 'Concluído' ? 'paid' : t.status === 'Em andamento' ? 'open' : 'info'}">${t.status}</span>
            </div>
            <div style="font-size:12px;color:#64748b;margin-top:4px;">Unidade ${t.unit || '-'} · ${t.author || 'Morador'} · ${t.date}</div>
          </div>
        `).join('')}
      </div>
    </div>

    <div class="app-card" style="margin-top:16px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <h4 style="font-size:15px;font-weight:700;color:#0f172a;">📋 Vistorias do Condomínio (${condoInspections.length})</h4>
        <button class="btn-outline-sm" onclick="AppState.admAgendaCondoFilter='${escapeAttr(c.name)}'; navigateAdmin('adm-agenda');">Abrir Agenda →</button>
      </div>
      ${condoInspections.length === 0 ? `
        <p style="font-size:13px;color:#64748b;">Nenhuma vistoria agendada ou realizada para este condomínio.</p>
      ` : `
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px;">
          ${condoInspections.slice(0, 6).map(ins => `
            <div class="clickable" onclick="AppState.activeInspectionId='${ins.id}'; navigateAdmin('adm-vistoria');" style="padding:10px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <strong style="font-size:13px;color:#0f172a;">${ins.type || 'Vistoria'}</strong>
                <span class="status-badge ${ins.status === 'Concluída' ? 'paid' : 'open'}">${ins.status}</span>
              </div>
              <div style="font-size:12px;color:#64748b;margin-top:4px;">📅 ${ins.date}${ins.time ? ` às ${ins.time}` : ''} · ${ins.inspector || 'Vistoriador'}</div>
            </div>
          `).join('')}
        </div>
      `}
    </div>
  `;
}

function renderAdmCondominios() {
  if (AppState.selectedCondoId) {
    const selectedCondo = (AppState.db.condos || []).find(c => c.id === AppState.selectedCondoId);
    if (selectedCondo) return renderCondoDashboard(selectedCondo);
    AppState.selectedCondoId = null;
  }

  const activeCount = AppState.db.condos.filter(c => c.status === 'Ativo').length;
  const inactiveCount = AppState.db.condos.filter(c => c.status !== 'Ativo').length;
  const condos = AppState.db.condos.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(AppState.condosSearch.toLowerCase()) ||
                          c.city.toLowerCase().includes(AppState.condosSearch.toLowerCase());
    if (!matchesSearch) return false;
    if (AppState.condosTab === 'Inativos') return c.status !== 'Ativo';
    return c.status === 'Ativo';
  });

  return `
    <div class="section-header-row">
      <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;flex:1;">
        <input
          id="condosSearchInput"
          type="text"
          class="form-control"
          style="max-width:340px;"
          placeholder="🔍 Buscar condomínio ou cidade..."
          value="${AppState.condosSearch}"
          oninput="AppState.condosSearch = this.value; renderAll();"
        />
        <div class="filter-tabs" style="margin-bottom:0;">
          <button class="filter-pill ${AppState.condosTab === 'Ativos' ? 'active' : ''}" onclick="AppState.condosTab='Ativos'; renderAll();">
            Ativos (${activeCount})
          </button>
          <button class="filter-pill ${AppState.condosTab === 'Inativos' ? 'active' : ''}" onclick="AppState.condosTab='Inativos'; renderAll();">
            Inativos (${inactiveCount})
          </button>
        </div>
      </div>

      <button class="btn-solid-sm" onclick="openNewCondoModal()">+ Novo Condomínio</button>
    </div>

    ${condos.length === 0 ? `
      <div class="empty-state-box">
        <div class="empty-icon">🏢</div>
        <h4>Nenhum condomínio cadastrado</h4>
        <p>Cadastre os prédios e condomínios administrados para gerenciar unidades e vistorias.</p>
        <button class="btn-solid-sm" onclick="openNewCondoModal()">+ Cadastrar Primeiro Condomínio</button>
      </div>
    ` : `
      <div class="cards-grid-list">
        ${condos.map(c => `
          <div class="app-card clickable" onclick="openCondoDashboard('${c.id}')">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
              <div style="display:flex;align-items:center;gap:14px;">
                <div class="shortcut-icon blue" style="flex-shrink:0;">${Icons.building}</div>
                <div>
                  <h4 style="font-size:15px;font-weight:700;color:#0f172a;">${c.name}</h4>
                  <p style="font-size:12.5px;color:#64748b;">${c.city}</p>
                  <p style="font-size:12.5px;font-weight:600;color:#334155;margin-top:3px;">${c.units} unidades · Síndico: ${c.syndic}</p>
                </div>
              </div>
              <span class="status-badge ${c.status === 'Ativo' ? 'paid' : 'open'}">${c.status}</span>
            </div>
          </div>
        `).join('')}
      </div>
    `}
  `;
}

function exportCondoFullReport(condoId) {
  const c = (AppState.db.condos || []).find(x => x.id === condoId);
  if (!c) return;
  const condoNameLower = String(c.name || '').trim().toLowerCase();
  const residents = (AppState.db.residents || []).filter(r =>
    r.condoId === c.id || String(r.condoName || '').trim().toLowerCase() === condoNameLower
  );
  const inspections = (AppState.db.inspections || []).filter(i =>
    String(i.condoName || '').trim().toLowerCase() === condoNameLower
  );
  const pendings = (AppState.db.pendings || []).filter(p =>
    String(p.condoName || '').trim().toLowerCase() === condoNameLower
  );
  const tickets = (AppState.db.tickets || []).filter(t =>
    String(t.condoName || '').trim().toLowerCase() === condoNameLower
  );
  const spaces = (AppState.db.spaces || []).filter(sp => {
    const spCondo = String(sp.condoName || '').trim().toLowerCase();
    return !spCondo || spCondo === 'todos' || spCondo === condoNameLower;
  });

  AppState.activeModal = {
    title: `Relatório Completo — ${c.name}`,
    maximized: true,
    headerActions: `
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn-outline-sm" onclick="downloadCondoReportXLSX('${c.id}')">📊 Baixar Excel (.xlsx)</button>
        <button class="btn-solid-sm" onclick="exportInspectionReportPDF()">🖨️ Imprimir / Salvar PDF</button>
      </div>
    `,
    html: `
      <div style="font-size:13px;color:#334155;line-height:1.6;">
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;margin-bottom:14px;">
          <div style="font-size:16px;font-weight:800;color:#0f172a;margin-bottom:4px;">🏢 ${c.name} (${c.status})</div>
          <div>📍 ${c.address || '-'} · ${c.city || '-'}</div>
          <div>👤 Síndico: <strong>${c.syndic || '-'}</strong> · 🔑 Unidades: <strong>${c.units || 0}</strong> · 📊 Conformidade: <strong>${c.conformity ?? 100}%</strong></div>
          <div style="margin-top:6px;font-size:12px;color:#64748b;">Gerado em ${todayFormatted()}</div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-bottom:16px;">
          <div style="background:#eff6ff;padding:10px;border-radius:8px;text-align:center;"><div style="font-size:11px;color:#1d4ed8;font-weight:700;">MORADORES</div><div style="font-size:20px;font-weight:800;color:#0f172a;">${residents.length}</div></div>
          <div style="background:#f0fdf4;padding:10px;border-radius:8px;text-align:center;"><div style="font-size:11px;color:#15803d;font-weight:700;">ÁREAS COMUNS</div><div style="font-size:20px;font-weight:800;color:#0f172a;">${spaces.length}</div></div>
          <div style="background:#fefce8;padding:10px;border-radius:8px;text-align:center;"><div style="font-size:11px;color:#a16207;font-weight:700;">PENDÊNCIAS</div><div style="font-size:20px;font-weight:800;color:#0f172a;">${pendings.length}</div></div>
          <div style="background:#fdf2f8;padding:10px;border-radius:8px;text-align:center;"><div style="font-size:11px;color:#be185d;font-weight:700;">CHAMADOS</div><div style="font-size:20px;font-weight:800;color:#0f172a;">${tickets.length}</div></div>
          <div style="background:#f1f5f9;padding:10px;border-radius:8px;text-align:center;"><div style="font-size:11px;color:#334155;font-weight:700;">VISTORIAS</div><div style="font-size:20px;font-weight:800;color:#0f172a;">${inspections.length}</div></div>
        </div>

        <h4 style="font-size:14px;font-weight:800;margin:12px 0 6px;">👥 Moradores (${residents.length})</h4>
        ${residents.length === 0 ? '<p style="color:#64748b;">Nenhum morador cadastrado.</p>' : `
          <ul style="margin:0 0 12px 18px;padding:0;">
            ${residents.map(r => `<li><strong>${r.fullName}</strong> — Unidade ${r.unit || '-'} · CPF: ${r.cpf || '-'}</li>`).join('')}
          </ul>
        `}

        <h4 style="font-size:14px;font-weight:800;margin:12px 0 6px;">⚠️ Pendências (${pendings.length})</h4>
        ${pendings.length === 0 ? '<p style="color:#64748b;">Nenhuma pendência registrada.</p>' : `
          <ul style="margin:0 0 12px 18px;padding:0;">
            ${pendings.map(p => `<li><strong>${p.title}</strong> (${p.priority} · ${p.status}) — ${p.subtitle}</li>`).join('')}
          </ul>
        `}

        <h4 style="font-size:14px;font-weight:800;margin:12px 0 6px;">🔧 Chamados (${tickets.length})</h4>
        ${tickets.length === 0 ? '<p style="color:#64748b;">Nenhum chamado registrado.</p>' : `
          <ul style="margin:0 0 12px 18px;padding:0;">
            ${tickets.map(t => `<li><strong>${t.id} · ${t.title}</strong> (${t.status}) — Unidade ${t.unit || '-'} · ${t.date}</li>`).join('')}
          </ul>
        `}

        <h4 style="font-size:14px;font-weight:800;margin:12px 0 6px;">📋 Vistorias (${inspections.length})</h4>
        ${inspections.length === 0 ? '<p style="color:#64748b;">Nenhuma vistoria registrada.</p>' : `
          <ul style="margin:0 0 12px 18px;padding:0;">
            ${inspections.map(i => `<li><strong>${i.type || 'Vistoria'}</strong> (${i.status}) — ${i.date} · ${i.inspector || '-'}</li>`).join('')}
          </ul>
        `}

        <h4 style="font-size:14px;font-weight:800;margin:12px 0 6px;">📅 Áreas Comuns (${spaces.length})</h4>
        ${spaces.length === 0 ? '<p style="color:#64748b;">Nenhuma área comum cadastrada.</p>' : `
          <ul style="margin:0 0 12px 18px;padding:0;">
            ${spaces.map(s => `<li><strong>${s.name}</strong> — ${s.subtitle || ''} · Taxa: ${s.fee || 'Gratuito'} · ${(s.reservations || []).length} reserva(s)</li>`).join('')}
          </ul>
        `}
      </div>
    `
  };
  renderAll();
}

function downloadCondoReportXLSX(condoId) {
  if (!window.XLSX) {
    showToast('Biblioteca Excel não carregada. Use Imprimir / PDF.');
    return;
  }
  const c = (AppState.db.condos || []).find(x => x.id === condoId);
  if (!c) return;
  const condoNameLower = String(c.name || '').trim().toLowerCase();
  const residents = (AppState.db.residents || []).filter(r =>
    r.condoId === c.id || String(r.condoName || '').trim().toLowerCase() === condoNameLower
  );
  const inspections = (AppState.db.inspections || []).filter(i =>
    String(i.condoName || '').trim().toLowerCase() === condoNameLower
  );
  const pendings = (AppState.db.pendings || []).filter(p =>
    String(p.condoName || '').trim().toLowerCase() === condoNameLower
  );
  const tickets = (AppState.db.tickets || []).filter(t =>
    String(t.condoName || '').trim().toLowerCase() === condoNameLower
  );
  const spaces = (AppState.db.spaces || []).filter(sp => {
    const spCondo = String(sp.condoName || '').trim().toLowerCase();
    return !spCondo || spCondo === 'todos' || spCondo === condoNameLower;
  });

  const wb = window.XLSX.utils.book_new();
  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet([{
    Condominio: c.name,
    Cidade: c.city || '',
    Endereco: c.address || '',
    Sindico: c.syndic || '',
    Status: c.status,
    Unidades: c.units || 0,
    Moradores: residents.length,
    AreasComuns: spaces.length,
    Pendencias: pendings.length,
    Chamados: tickets.length,
    Vistorias: inspections.length,
    Conformidade: `${c.conformity ?? 100}%`
  }]), 'Resumo');

  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(
    residents.map(r => ({ Nome: r.fullName, Unidade: r.unit, CPF: r.cpf, Email: r.email || '' }))
  ), 'Moradores');

  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(
    pendings.map(p => ({ Titulo: p.title, Descricao: p.subtitle, Prioridade: p.priority, Status: p.status, Origem: p.origin, Data: p.date }))
  ), 'Pendencias');

  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(
    tickets.map(t => ({ ID: t.id, Titulo: t.title, Unidade: t.unit, Morador: t.author, Status: t.status, Prioridade: t.priority, Data: t.date }))
  ), 'Chamados');

  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(
    inspections.map(i => ({ Tipo: i.type, Data: i.date, Hora: i.time || '', Status: i.status, Vistoriador: i.inspector || '' }))
  ), 'Vistorias');

  const safeName = String(c.name || 'condominio').replace(/[^a-zA-Z0-9_-]+/g, '_');
  window.XLSX.writeFile(wb, `Relatorio_${safeName}.xlsx`);
  showToast('Relatório Excel baixado!');
}

function renderAdmAreasComuns() {
  const condos = AppState.db.condos || [];
  const allSpaces = AppState.db.spaces || [];
  const selectedCondo = AppState.admSpacesCondoFilter || 'Todos';

  const spaces = allSpaces.filter(sp => {
    if (selectedCondo === 'Todos') return true;
    const spCondo = String(sp.condoName || '').trim().toLowerCase();
    return spCondo === selectedCondo.trim().toLowerCase() || spCondo === 'todos' || !spCondo;
  });

  const selectedSpace = spaces.find(sp => sp.id === AppState.admSelectedSpaceId) || null;
  if (AppState.admSelectedSpaceId && !selectedSpace) {
    AppState.admSelectedSpaceId = null;
  }

  let calendarHtml = '';
  if (selectedSpace) {
    const year = AppState.admCalendarYear;
    const month = AppState.admCalendarMonth;
    const monthNames = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
    const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    let todayBrIso = '';
    try {
      todayBrIso = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
    } catch (e) {
      todayBrIso = new Date().toISOString().slice(0, 10);
    }

    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push('<div></div>');
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(month + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      const iso = `${year}-${mm}-${dd}`;
      const br = `${dd}/${mm}/${year}`;
      const isToday = iso === todayBrIso;
      const st = getSpaceDayStatus(selectedSpace, br);
      const isBlocked = st.state === 'maintenance';
      const isFull = st.state === 'full';
      const isPartial = st.state === 'partial';
      const bg = isBlocked ? '#f1f5f9' : isFull ? '#fef2f2' : isPartial ? '#fffbeb' : '#ffffff';
      const border = isToday ? '#2563eb' : (isBlocked ? '#cbd5e1' : isFull ? '#fecaca' : isPartial ? '#fde68a' : '#e2e8f0');
      const badge = isBlocked
        ? `<span style="font-size:10px;color:#475569;font-weight:700;">🔒 Manutenção</span>`
        : isFull
          ? `<span style="font-size:10px;color:#dc2626;font-weight:700;">Ocupado</span>`
          : isPartial
            ? `<span style="font-size:10px;color:#d97706;font-weight:700;">${st.dayRes.length}/3 turnos</span>`
            : `<span style="font-size:10px;color:#059669;font-weight:600;">Livre</span>`;

      cells.push(`
        <button type="button" onclick="handleAdminSpaceDayClick('${selectedSpace.id}', '${iso}')" style="background:${bg};border:${isToday ? '2px' : '1px'} solid ${border};border-radius:10px;padding:8px 4px;min-height:58px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;cursor:pointer;">
          <span style="font-size:14px;font-weight:700;color:${isToday ? '#1d4ed8' : '#0f172a'};">${d}${isToday ? ' · Hoje' : ''}</span>
          ${badge}
        </button>
      `);
    }

    const reservations = selectedSpace.reservations || [];
    calendarHtml = `
      <div style="margin-top:20px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
          <div>
            <h3 style="font-size:16px;font-weight:800;color:#0f172a;margin:0;">📅 Calendário — ${selectedSpace.name}</h3>
            <span style="font-size:12.5px;color:#64748b;">🏢 ${selectedSpace.condoName || 'Todos'} · ${selectedSpace.subtitle || ''} · Taxa: ${selectedSpace.fee || 'Gratuito'}</span>
          </div>
          <button class="btn-outline-sm" onclick="AppState.admSelectedSpaceId=null; renderAll();">Fechar Calendário</button>
        </div>

        <div class="app-card" style="margin-bottom:16px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
            <button class="btn-outline-sm" onclick="changeAdmSpaceMonth(-1)">‹ Anterior</button>
            <div style="text-align:center;">
              <h4 style="font-size:16px;font-weight:800;color:#0f172a;margin:0;">${monthNames[month]} ${year}</h4>
              <span style="font-size:11.5px;color:#64748b;">Mesmo calendário disponibilizado para o morador · Clique em um dia para reservar ou bloquear turnos</span>
            </div>
            <button class="btn-outline-sm" onclick="changeAdmSpaceMonth(1)">Próximo ›</button>
          </div>

          <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-bottom:6px;text-align:center;">
            ${weekDays.map(w => `<div style="font-size:11.5px;font-weight:700;color:#64748b;padding:4px 0;">${w}</div>`).join('')}
          </div>

          <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;">
            ${cells.join('')}
          </div>

          <div style="display:flex;gap:16px;flex-wrap:wrap;margin-top:14px;padding-top:12px;border-top:1px solid #f1f5f9;font-size:12px;color:#475569;">
            <span>🟢 <strong>Livre:</strong> todos os turnos livres</span>
            <span>🟡 <strong>Parcial:</strong> turnos ainda disponíveis</span>
            <span>🔴 <strong>Ocupado:</strong> todos os turnos ocupados</span>
            <span>🔒 <strong>Manutenção:</strong> bloqueado pela gestão</span>
          </div>
        </div>

        <div class="app-card">
          <h4 style="font-size:14.5px;font-weight:700;color:#0f172a;margin-bottom:10px;">Reservas e Bloqueios (${reservations.length})</h4>
          ${reservations.length === 0 ? `<p style="font-size:13px;color:#64748b;">Nenhuma reserva ou bloqueio registrado nesta área comum.</p>` : reservations.map(r => `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px;border:1px solid #e2e8f0;border-radius:8px;margin-bottom:8px;background:${r.blocked ? '#f1f5f9' : '#f8fafc'};">
              <div>
                <strong style="font-size:13.5px;color:#0f172a;">${r.blocked ? '🔒' : '📅'} ${r.date} · ${getShiftLabel(r.shift || 'Dia inteiro', true)}</strong>
                <div style="font-size:12px;color:#64748b;">${r.blocked ? `Manutenção: ${r.resident || 'Bloqueado'}` : `Unidade ${r.unit || '-'} · ${r.resident || 'Morador'}`}</div>
              </div>
              <button class="btn-outline-sm" style="color:#dc2626;border-color:#fecaca;" onclick="cancelAdminSpaceReservation('${selectedSpace.id}', '${escapeAttr(r.date)}', '${escapeAttr(r.shift || '')}')">${r.blocked ? 'Desbloquear' : 'Cancelar Reserva'}</button>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  return `
    <div class="section-header-row" style="flex-wrap:wrap;gap:10px;">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
        <label style="font-size:13px;font-weight:700;color:#475569;">Condomínio:</label>
        <select class="form-control" style="max-width:280px;" onchange="AppState.admSpacesCondoFilter=this.value; AppState.admSelectedSpaceId=null; renderAll();">
          <option value="Todos" ${selectedCondo === 'Todos' ? 'selected' : ''}>Todos os condomínios (${allSpaces.length})</option>
          ${condos.map(c => `<option value="${escapeAttr(c.name)}" ${selectedCondo === c.name ? 'selected' : ''}>${c.name}</option>`).join('')}
        </select>
      </div>
      <button class="btn-solid-sm" onclick="openNewSpaceModal('${selectedCondo !== 'Todos' ? escapeAttr(selectedCondo) : ''}')">+ Nova Área Comum</button>
    </div>

    ${spaces.length === 0 ? `
      <div class="empty-state-box">
        <div class="empty-icon">📅</div>
        <h4>Nenhuma área comum cadastrada</h4>
        <p>Cadastre salão de festas, churrasqueira ou outros espaços para liberar o calendário de reservas aos moradores.</p>
        <button class="btn-solid-sm" onclick="openNewSpaceModal('${selectedCondo !== 'Todos' ? escapeAttr(selectedCondo) : ''}')">+ Cadastrar Área Comum</button>
      </div>
    ` : `
      <div class="cards-grid-list">
        ${spaces.map(sp => {
          const isSel = selectedSpace && selectedSpace.id === sp.id;
          return `
            <div class="app-card clickable" onclick="AppState.admSelectedSpaceId='${sp.id}'; renderAll();" style="border-color:${isSel ? '#2563eb' : '#e2e8f0'};background:${isSel ? '#eff6ff' : '#ffffff'};">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
                <div>
                  <h4 style="font-size:15px;font-weight:700;color:#0f172a;">📅 ${sp.name}</h4>
                  <p style="font-size:12.5px;color:#475569;margin-top:3px;">${sp.subtitle || 'Área comum'}</p>
                  <p style="font-size:12px;color:#64748b;margin-top:6px;">🏢 ${sp.condoName || 'Todos'} · Taxa: <strong>${sp.fee || 'Gratuito'}</strong></p>
                </div>
                <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px;">
                  <span class="status-badge info">${(sp.reservations || []).length} reserva(s)</span>
                  <div style="display:flex;gap:6px;">
                    <button class="btn-outline-sm" style="padding:3px 8px;font-size:11px;" onclick="event.stopPropagation(); openEditSpaceModal('${sp.id}');">✏️ Editar</button>
                    <button class="btn-outline-sm" style="padding:3px 8px;font-size:11px;color:#dc2626;border-color:#fecaca;" onclick="event.stopPropagation(); deleteSpace('${sp.id}');">🗑️</button>
                  </div>
                  <span style="font-size:11.5px;font-weight:700;color:#2563eb;">Abrir Calendário →</span>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}

    ${calendarHtml}
  `;
}

function openEditSpaceModal(spaceId) {
  const sp = (AppState.db.spaces || []).find(x => x.id === spaceId);
  if (!sp) return;
  const condos = AppState.db.condos || [];
  AppState.activeModal = {
    title: `Editar Área Comum — ${sp.name}`,
    html: `
      <div class="form-group">
        <label class="form-label">Condomínio</label>
        <select id="editSpCondo" class="form-control">
          <option value="Todos" ${!sp.condoName || sp.condoName === 'Todos' ? 'selected' : ''}>Todos os condomínios</option>
          ${condos.map(c => `<option value="${escapeAttr(c.name)}" ${c.name === sp.condoName ? 'selected' : ''}>${c.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Nome do Espaço</label>
        <input type="text" id="editSpName" class="form-control" value="${escapeAttr(sp.name || '')}" />
      </div>
      <div class="form-group">
        <label class="form-label">Capacidade / Horário</label>
        <input type="text" id="editSpSub" class="form-control" value="${escapeAttr(sp.subtitle || '')}" />
      </div>
      <div class="form-group">
        <label class="form-label">Taxa de Reserva</label>
        <input type="text" id="editSpFee" class="form-control" value="${escapeAttr(sp.fee || 'Gratuito')}" />
      </div>
      <div class="form-group">
        <label class="form-label">Regras de Uso</label>
        <textarea id="editSpRules" class="form-control" rows="2">${sp.rules || ''}</textarea>
      </div>
      <div style="display:flex;gap:10px;justify-content:flex-end;">
        <button class="btn-outline-sm" onclick="closeModal()">Cancelar</button>
        <button class="btn-primary-blue" style="width:auto;" onclick="saveEditedSpace('${sp.id}')">💾 Salvar Alterações</button>
      </div>
    `
  };
  renderAll();
}

function saveEditedSpace(spaceId) {
  const sp = (AppState.db.spaces || []).find(x => x.id === spaceId);
  if (!sp) return;
  const name = document.getElementById('editSpName')?.value.trim() || '';
  if (!name) {
    showToast('Informe o nome do espaço.');
    return;
  }
  sp.condoName = document.getElementById('editSpCondo')?.value || 'Todos';
  sp.name = name;
  sp.subtitle = document.getElementById('editSpSub')?.value.trim() || 'Área comum do condomínio';
  sp.fee = document.getElementById('editSpFee')?.value.trim() || 'Gratuito';
  sp.rules = document.getElementById('editSpRules')?.value.trim() || sp.rules || '';

  window.CondoData.saveDB(AppState.db);
  syncAdminRow('spaces', {
    id: sp.id,
    condo_name: sp.condoName,
    name: sp.name,
    subtitle: sp.subtitle,
    fee: sp.fee,
    rules: sp.rules,
    reservations: sp.reservations || []
  });
  closeModal();
  showToast(`Área comum "${sp.name}" atualizada!`);
}

function deleteSpace(spaceId) {
  AppState.db.spaces = (AppState.db.spaces || []).filter(sp => sp.id !== spaceId);
  if (AppState.admSelectedSpaceId === spaceId) AppState.admSelectedSpaceId = null;
  window.CondoData.saveDB(AppState.db);
  syncDeleteAdminRow('spaces', spaceId);
  showToast('Área comum removida.');
  renderAll();
}

function changeAdmSpaceMonth(delta) {
  let m = AppState.admCalendarMonth + delta;
  let y = AppState.admCalendarYear;
  if (m < 0) { m = 11; y -= 1; }
  if (m > 11) { m = 0; y += 1; }
  AppState.admCalendarMonth = m;
  AppState.admCalendarYear = y;
  renderAll();
}

function handleAdminSpaceDayClick(spaceId, isoDate) {
  const sp = (AppState.db.spaces || []).find(x => x.id === spaceId);
  if (!sp) return;
  const [y, m, d] = isoDate.split('-');
  const brDate = `${d}/${m}/${y}`;
  const st = getSpaceDayStatus(sp, brDate);
  const existingList = st.dayRes || [];
  const availableShifts = SPACE_SHIFTS.filter(sh => !hasShiftConflict(sp.reservations, brDate, sh.id));

  AppState.activeModal = {
    title: `${sp.name} (${brDate})`,
    html: `
      ${existingList.length > 0 ? `
        <div style="margin-bottom:14px;">
          <label class="form-label">Agendamentos / Bloqueios neste dia (${existingList.length})</label>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${existingList.map(r => {
              const isBlocked = Boolean(r.blocked);
              const rShift = r.shift || 'Dia inteiro';
              return `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px;border:1px solid #e2e8f0;border-radius:10px;background:${isBlocked ? '#f1f5f9' : '#fef2f2'};">
                  <div>
                    <div style="font-size:13px;font-weight:700;color:#0f172a;">${isBlocked ? '🔒' : '📅'} ${getShiftLabel(rShift, true)}</div>
                    <div style="font-size:12px;color:#475569;">${isBlocked ? `Manutenção: ${r.resident || 'Bloqueado'}` : `${r.resident || 'Morador'} (Unid. ${r.unit || '-'})`}</div>
                  </div>
                  <button class="btn-outline-sm" style="color:#dc2626;border-color:#fecaca;" onclick="cancelAdminSpaceReservation('${sp.id}', '${escapeAttr(brDate)}', '${escapeAttr(r.shift || '')}'); handleAdminSpaceDayClick('${sp.id}', '${isoDate}');">${isBlocked ? 'Desbloquear' : 'Cancelar'}</button>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}

      ${availableShifts.length > 0 ? `
        <div style="border-top:${existingList.length > 0 ? '1px solid #e2e8f0;padding-top:12px;' : ''}">
          <div class="form-group">
            <label class="form-label">Turno</label>
            <select id="admResShift" class="form-control">
              ${availableShifts.map(sh => `<option value="${escapeAttr(sh.id)}">${sh.label}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Morador / Responsável (ou Motivo da Manutenção)</label>
            <input type="text" id="admResName" class="form-control" placeholder="Ex: João Silva ou Manutenção elétrica" value="Administração" />
          </div>
          <div class="form-group">
            <label class="form-label">Unidade (para reserva)</label>
            <input type="text" id="admResUnit" class="form-control" placeholder="Ex: 101" value="Gestão" />
          </div>
          <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;">
            <button class="btn-outline-sm" onclick="closeModal()">Fechar</button>
            <button class="btn-outline-sm" style="border-color:#475569;color:#334155;" onclick="confirmAdminSpaceReservation('${sp.id}', '${escapeAttr(brDate)}', true)">🔒 Bloquear p/ Manutenção</button>
            <button class="btn-solid-sm" onclick="confirmAdminSpaceReservation('${sp.id}', '${escapeAttr(brDate)}', false)">Confirmar Reserva</button>
          </div>
        </div>
      ` : `
        <div style="display:flex;justify-content:flex-end;">
          <button class="btn-outline-sm" onclick="closeModal()">Fechar</button>
        </div>
      `}
    `
  };
  renderAll();
}

function confirmAdminSpaceReservation(spaceId, brDate, isBlocked = false) {
  const sp = (AppState.db.spaces || []).find(x => x.id === spaceId);
  if (!sp) return;
  const shift = isBlocked ? 'Dia inteiro' : (document.getElementById('admResShift')?.value || 'Dia inteiro');
  const rawName = document.getElementById('admResName')?.value.trim() || '';
  const resident = isBlocked ? (rawName && rawName !== 'Administração' ? rawName : 'Manutenção programada') : (rawName || 'Administração');
  const unit = isBlocked ? 'MANUTENÇÃO' : (document.getElementById('admResUnit')?.value.trim() || 'Gestão');
  if (!Array.isArray(sp.reservations)) sp.reservations = [];
  if (hasShiftConflict(sp.reservations, brDate, shift)) {
    showToast('Este turno/data já está ocupado.');
    return;
  }
  sp.reservations.push({ date: brDate, shift, unit, resident, blocked: Boolean(isBlocked) });
  window.CondoData.saveDB(AppState.db);
  syncAdminRow('spaces', {
    id: sp.id,
    condo_name: sp.condoName || 'Todos',
    name: sp.name,
    subtitle: sp.subtitle,
    fee: sp.fee,
    rules: sp.rules,
    reservations: sp.reservations
  });
  closeModal();
  showToast(isBlocked ? `Data ${brDate} bloqueada para manutenção!` : `Reserva (${shift}) confirmada para ${brDate}!`);
}

function cancelAdminSpaceReservation(spaceId, brDate, shift = '') {
  const sp = (AppState.db.spaces || []).find(x => x.id === spaceId);
  if (!sp) return;
  sp.reservations = (sp.reservations || []).filter(r => {
    if (r.date !== brDate) return true;
    if (!shift) return false;
    return (r.shift || '') !== shift;
  });
  window.CondoData.saveDB(AppState.db);
  syncAdminRow('spaces', {
    id: sp.id,
    condo_name: sp.condoName || 'Todos',
    name: sp.name,
    subtitle: sp.subtitle,
    fee: sp.fee,
    rules: sp.rules,
    reservations: sp.reservations
  });
  showToast(`Reserva de ${brDate}${shift ? ` (${shift})` : ''} cancelada.`);
  renderAll();
}

function formatWhatsAppPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10 || digits.length === 11) return '55' + digits;
  return digits;
}

function renderAdmEmergencia() {
  const condos = AppState.db.condos || [];
  const allContacts = AppState.db.emergencyContacts || [];
  const selectedCondo = AppState.admEmergenciaCondoFilter || 'Todos';
  const contacts = allContacts.filter(c => {
    if (selectedCondo === 'Todos') return true;
    const cCondo = String(c.condoName || '').trim().toLowerCase();
    return !cCondo || cCondo === 'todos' || cCondo === selectedCondo.trim().toLowerCase();
  });

  return `
    <div class="section-header-row" style="flex-wrap:wrap;gap:10px;">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
        <label style="font-size:13px;font-weight:700;color:#475569;">Condomínio:</label>
        <select class="form-control" style="max-width:260px;" onchange="AppState.admEmergenciaCondoFilter=this.value; renderAll();">
          <option value="Todos" ${selectedCondo === 'Todos' ? 'selected' : ''}>Todos os condomínios (${allContacts.length})</option>
          ${condos.map(c => `<option value="${escapeAttr(c.name)}" ${selectedCondo === c.name ? 'selected' : ''}>${c.name}</option>`).join('')}
        </select>
      </div>
      <button class="btn-solid-sm" onclick="openNewEmergencyContactModal()">+ Novo Contato de Emergência</button>
    </div>

    ${contacts.length === 0 ? `
      <div class="empty-state-box">
        <div class="empty-icon">📞</div>
        <h4>Nenhum contato de emergência cadastrado</h4>
        <p>Cadastre eletricistas, encanadores, técnicos de elevador ou portarias 24h para direcionar pendências via WhatsApp.</p>
        <button class="btn-solid-sm" onclick="openNewEmergencyContactModal()">+ Cadastrar Primeiro Contato</button>
      </div>
    ` : `
      <div class="cards-grid-list">
        ${contacts.map(c => {
          const waPhone = formatWhatsAppPhone(c.phone);
          return `
            <div class="app-card">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
                <div>
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    <h4 style="font-size:15px;font-weight:700;color:#0f172a;">📞 ${c.name}</h4>
                    <span class="status-badge info">${c.category || 'Geral'}</span>
                  </div>
                  <p style="font-size:13px;color:#15803d;font-weight:700;margin-top:6px;">WhatsApp: ${c.phone}</p>
                  <p style="font-size:12px;color:#64748b;margin-top:4px;">🏢 ${c.condoName || 'Todos os condomínios'}${c.notes ? ` · ${c.notes}` : ''}</p>
                </div>
                <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px;">
                  ${waPhone ? `<a href="https://wa.me/${waPhone}" target="_blank" rel="noopener" class="btn-solid-sm" style="background:#16a34a;text-decoration:none;">📲 Abrir WhatsApp</a>` : ''}
                  <div style="display:flex;gap:6px;">
                    <button class="btn-outline-sm" style="padding:4px 8px;font-size:11.5px;" onclick="openNewEmergencyContactModal('${c.id}')">✏️ Editar</button>
                    <button class="btn-outline-sm" style="padding:4px 8px;font-size:11.5px;color:#dc2626;border-color:#fecaca;" onclick="deleteEmergencyContact('${c.id}')">🗑️</button>
                  </div>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}

function openNewEmergencyContactModal(editId = '') {
  const condos = AppState.db.condos || [];
  const existing = editId ? (AppState.db.emergencyContacts || []).find(c => c.id === editId) : null;
  const defaultCondo = existing ? existing.condoName : (AppState.admEmergenciaCondoFilter !== 'Todos' ? AppState.admEmergenciaCondoFilter : 'Todos');
  const categories = ['Elétrica', 'Hidráulica', 'Elevador', 'Serralheria / Portão', 'Incêndio / Bombeiros', 'Limpeza', 'Geral'];

  AppState.activeModal = {
    title: existing ? `Editar Contato — ${existing.name}` : 'Novo Contato de Emergência',
    html: `
      <div class="form-group">
        <label class="form-label">Nome / Empresa</label>
        <input type="text" id="emgNameInput" class="form-control" value="${escapeAttr(existing?.name || '')}" placeholder="Ex: João Eletricista 24h" />
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div class="form-group">
          <label class="form-label">Especialidade / Categoria</label>
          <select id="emgCatInput" class="form-control">
            ${categories.map(cat => `<option value="${cat}" ${existing?.category === cat ? 'selected' : ''}>${cat}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">WhatsApp / Telefone (com DDD)</label>
          <input type="text" id="emgPhoneInput" class="form-control" value="${escapeAttr(existing?.phone || '')}" placeholder="Ex: (55) 99999-9999" />
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Condomínio Atendido</label>
        <select id="emgCondoInput" class="form-control">
          <option value="Todos" ${!defaultCondo || defaultCondo === 'Todos' ? 'selected' : ''}>Todos os condomínios</option>
          ${condos.map(c => `<option value="${escapeAttr(c.name)}" ${c.name === defaultCondo ? 'selected' : ''}>${c.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Observações (opcional)</label>
        <input type="text" id="emgNotesInput" class="form-control" value="${escapeAttr(existing?.notes || '')}" placeholder="Ex: Plantão 24h, atendimento urgente" />
      </div>
      <div style="display:flex;gap:10px;justify-content:flex-end;">
        <button class="btn-outline-sm" onclick="closeModal()">Cancelar</button>
        <button class="btn-primary-blue" style="width:auto;" onclick="saveEmergencyContact('${existing ? existing.id : ''}')">💾 Salvar Contato</button>
      </div>
    `
  };
  renderAll();
}

function saveEmergencyContact(editId = '') {
  const name = document.getElementById('emgNameInput')?.value.trim() || '';
  const phone = document.getElementById('emgPhoneInput')?.value.trim() || '';
  const category = document.getElementById('emgCatInput')?.value || 'Geral';
  const condoName = document.getElementById('emgCondoInput')?.value || 'Todos';
  const notes = document.getElementById('emgNotesInput')?.value.trim() || '';

  if (!name || !phone) {
    showToast('Informe o nome e o telefone/WhatsApp do contato.');
    return;
  }
  if (!Array.isArray(AppState.db.emergencyContacts)) AppState.db.emergencyContacts = [];

  if (editId) {
    const idx = AppState.db.emergencyContacts.findIndex(c => c.id === editId);
    if (idx >= 0) {
      AppState.db.emergencyContacts[idx] = { ...AppState.db.emergencyContacts[idx], name, phone, category, condoName, notes };
    }
  } else {
    AppState.db.emergencyContacts.unshift({
      id: 'emg-' + Date.now(),
      name,
      phone,
      category,
      condoName,
      notes
    });
  }

  window.CondoData.saveDB(AppState.db);
  closeModal();
  showToast(editId ? 'Contato de emergência atualizado!' : 'Contato de emergência cadastrado!');
}

function deleteEmergencyContact(contactId) {
  AppState.db.emergencyContacts = (AppState.db.emergencyContacts || []).filter(c => c.id !== contactId);
  window.CondoData.saveDB(AppState.db);
  showToast('Contato removido.');
  renderAll();
}

function getSelectedExportCondoIds() {
  const condos = AppState.db.condos || [];
  if (!Array.isArray(AppState.exportCondoIds)) {
    return condos.map(c => c.id);
  }
  return AppState.exportCondoIds.filter(id => condos.some(c => c.id === id));
}

function toggleExportCondoId(condoId) {
  const current = new Set(getSelectedExportCondoIds());
  if (current.has(condoId)) current.delete(condoId);
  else current.add(condoId);
  AppState.exportCondoIds = Array.from(current);
  renderAll();
}

function setAllExportCondos(selectAll) {
  AppState.exportCondoIds = selectAll ? (AppState.db.condos || []).map(c => c.id) : [];
  renderAll();
}

function renderAdmCondominosExport() {
  const condos = AppState.db.condos || [];
  const residentsAll = AppState.db.residents || [];
  const selectedIds = getSelectedExportCondoIds();
  const selectedCondos = condos.filter(c => selectedIds.includes(c.id));

  const summaryRows = selectedCondos.map(c => {
    const cNameLower = String(c.name || '').trim().toLowerCase();
    const resList = residentsAll.filter(r =>
      r.condoId === c.id || String(r.condoName || '').trim().toLowerCase() === cNameLower
    );
    return { condo: c, count: resList.length, residents: resList };
  });
  const totalSelectedResidents = summaryRows.reduce((acc, row) => acc + row.count, 0);

  return `
    <div class="app-card" style="margin-top:8px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
        <div>
          <h4 style="font-size:16px;font-weight:800;color:#0f172a;margin:0;">📤 Exportar Relatório de Moradores em Lote</h4>
          <p style="font-size:13px;color:#64748b;margin-top:4px;">Selecione os condomínios desejados para visualizar a quantidade de moradores e exportar o relatório.</p>
        </div>
        <div style="display:flex;gap:8px;">
          <button class="btn-outline-sm" onclick="setAllExportCondos(true)">Selecionar Todos</button>
          <button class="btn-outline-sm" onclick="setAllExportCondos(false)">Limpar Seleção</button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;margin-bottom:16px;">
        ${condos.map(c => {
          const checked = selectedIds.includes(c.id);
          const cNameLower = String(c.name || '').trim().toLowerCase();
          const cnt = residentsAll.filter(r => r.condoId === c.id || String(r.condoName || '').trim().toLowerCase() === cNameLower).length;
          return `
            <label style="display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid ${checked ? '#2563eb' : '#e2e8f0'};background:${checked ? '#eff6ff' : '#ffffff'};border-radius:10px;cursor:pointer;">
              <input type="checkbox" ${checked ? 'checked' : ''} onchange="toggleExportCondoId('${c.id}')" />
              <div>
                <div style="font-size:13.5px;font-weight:700;color:#0f172a;">${c.name}</div>
                <div style="font-size:12px;color:#64748b;">${cnt} morador(es) · ${c.units || 0} unid.</div>
              </div>
            </label>
          `;
        }).join('')}
      </div>

      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;margin-bottom:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
          <strong style="font-size:14px;color:#0f172a;">Resumo da Exportação (${selectedCondos.length} condomínio(s))</strong>
          <span class="status-badge paid">Total: ${totalSelectedResidents} morador(es)</span>
        </div>
        ${summaryRows.length === 0 ? `<p style="font-size:13px;color:#64748b;">Selecione ao menos um condomínio acima.</p>` : `
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px;">
            ${summaryRows.map(row => `
              <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;padding:8px 10px;font-size:12.5px;">
                <div style="font-weight:700;color:#0f172a;">${row.condo.name}</div>
                <div style="color:#475569;">Moradores: <strong>${row.count}</strong> / ${row.condo.units || 0} unid.</div>
              </div>
            `).join('')}
          </div>
        `}
      </div>

      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        <button class="btn-solid-sm" onclick="exportResidentsBatchXLSX()" ${selectedCondos.length === 0 ? 'disabled' : ''}>📊 Exportar Excel (.xlsx)</button>
        <button class="btn-outline-sm" onclick="exportResidentsBatchPDF()" ${selectedCondos.length === 0 ? 'disabled' : ''}>🖨️ Imprimir / Salvar PDF</button>
      </div>
    </div>
  `;
}

function exportResidentsBatchXLSX() {
  if (!window.XLSX) {
    showToast('Biblioteca Excel não carregada.');
    return;
  }
  const condos = AppState.db.condos || [];
  const residentsAll = AppState.db.residents || [];
  const selectedIds = getSelectedExportCondoIds();
  const selectedCondos = condos.filter(c => selectedIds.includes(c.id));
  if (selectedCondos.length === 0) {
    showToast('Selecione ao menos um condomínio.');
    return;
  }

  const summarySheetRows = [];
  const residentsSheetRows = [];
  let grandTotal = 0;

  selectedCondos.forEach(c => {
    const cNameLower = String(c.name || '').trim().toLowerCase();
    const resList = residentsAll.filter(r =>
      r.condoId === c.id || String(r.condoName || '').trim().toLowerCase() === cNameLower
    );
    grandTotal += resList.length;
    summarySheetRows.push({
      Condominio: c.name,
      Cidade: c.city || '',
      Unidades: Number(c.units || 0),
      MoradoresCadastrados: resList.length
    });
    resList.forEach(r => {
      residentsSheetRows.push({
        Condominio: c.name,
        Unidade: r.unit || '',
        NomeCompleto: r.fullName || '',
        CPF: r.cpf || '',
        Email: r.email || ''
      });
    });
  });

  summarySheetRows.push({
    Condominio: 'TOTAL GERAL',
    Cidade: '',
    Unidades: selectedCondos.reduce((a, c) => a + Number(c.units || 0), 0),
    MoradoresCadastrados: grandTotal
  });

  const wb = window.XLSX.utils.book_new();
  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(summarySheetRows), 'Resumo por Condominio');
  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(
    residentsSheetRows.length > 0 ? residentsSheetRows : [{ Condominio: '-', Unidade: '-', NomeCompleto: 'Sem moradores', CPF: '-', Email: '-' }]
  ), 'Moradores');
  window.XLSX.writeFile(wb, `Relatorio_Moradores_${todayFormatted().replace(/\//g, '-')}.xlsx`);
  showToast(`Exportação concluída (${grandTotal} moradores)!`);
}

function exportResidentsBatchPDF() {
  const condos = AppState.db.condos || [];
  const residentsAll = AppState.db.residents || [];
  const selectedIds = getSelectedExportCondoIds();
  const selectedCondos = condos.filter(c => selectedIds.includes(c.id));
  if (selectedCondos.length === 0) {
    showToast('Selecione ao menos um condomínio.');
    return;
  }
  const total = selectedCondos.reduce((acc, c) => {
    const cNameLower = String(c.name || '').trim().toLowerCase();
    return acc + residentsAll.filter(r => r.condoId === c.id || String(r.condoName || '').trim().toLowerCase() === cNameLower).length;
  }, 0);

  AppState.activeModal = {
    title: 'Relatório de Moradores por Condomínio',
    maximized: true,
    headerActions: `<button class="btn-solid-sm" onclick="exportInspectionReportPDF()">🖨️ Imprimir / Salvar PDF</button>`,
    html: `
      <div style="font-size:13px;color:#334155;">
        <p style="margin-bottom:12px;">Total selecionado: <strong>${selectedCondos.length} condomínio(s)</strong> · <strong>${total} morador(es)</strong> · Gerado em ${todayFormatted()}</p>
        ${selectedCondos.map(c => {
          const cNameLower = String(c.name || '').trim().toLowerCase();
          const resList = residentsAll.filter(r => r.condoId === c.id || String(r.condoName || '').trim().toLowerCase() === cNameLower);
          return `
            <div style="border:1px solid #e2e8f0;border-radius:10px;padding:12px;margin-bottom:12px;">
              <div style="font-size:14.5px;font-weight:800;color:#0f172a;margin-bottom:6px;">🏢 ${c.name} — ${resList.length} morador(es) / ${c.units || 0} unidades</div>
              ${resList.length === 0 ? '<p style="color:#64748b;margin:0;">Nenhum morador cadastrado.</p>' : `
                <ul style="margin:0 0 0 18px;padding:0;">
                  ${resList.map(r => `<li><strong>${r.fullName}</strong> · Unidade ${r.unit || '-'} · CPF: ${r.cpf || '-'}</li>`).join('')}
                </ul>
              `}
            </div>
          `;
        }).join('')}
      </div>
    `
  };
  renderAll();
}

function renderAdmCondominos() {
  const hasCondos = AppState.db.condos.length > 0;
  const residentsAll = AppState.db.residents || [];
  const activeTab = AppState.condominosTab === 'Importar'
    ? 'Importar'
    : (AppState.condominosTab === 'Exportar' ? 'Exportar' : 'Lista');

  const residents = residentsAll.filter(r => {
    const q = AppState.condominosSearch.toLowerCase();
    const matchesSearch = !q ||
      r.fullName.toLowerCase().includes(q) ||
      r.cpf.toLowerCase().includes(q) ||
      r.unit.toLowerCase().includes(q) ||
      r.condoName.toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (AppState.condominosCondoFilter !== 'Todos') {
      return r.condoId === AppState.condominosCondoFilter || r.condoName === AppState.condominosCondoFilter;
    }
    return true;
  });

  return `
    <div class="section-header-row">
      <div class="filter-tabs" style="margin-bottom:0;">
        <button class="filter-pill ${activeTab === 'Lista' ? 'active' : ''}" onclick="AppState.condominosTab='Lista'; renderAll();">
          👥 Lista de Moradores (${residentsAll.length})
        </button>
        <button class="filter-pill ${activeTab === 'Importar' ? 'active' : ''}" onclick="AppState.condominosTab='Importar'; renderAll();">
          📥 Importar em Lote
        </button>
        <button class="filter-pill ${activeTab === 'Exportar' ? 'active' : ''}" onclick="AppState.condominosTab='Exportar'; renderAll();">
          📤 Exportar em Lote
        </button>
      </div>

      ${hasCondos ? `
        <button class="btn-solid-sm" onclick="openNewResidentModal()">+ Cadastrar Morador</button>
      ` : `
        <button class="btn-solid-sm" onclick="openNewCondoModal()">+ Cadastrar Condomínio Primeiro</button>
      `}
    </div>

    ${!hasCondos ? `
      <div class="empty-state-box">
        <div class="empty-icon">🏢</div>
        <h4>Cadastre um condomínio primeiro</h4>
        <p>Para cadastrar, importar ou exportar seus moradores, primeiro cadastre ao menos um condomínio.</p>
        <button class="btn-solid-sm" onclick="openNewCondoModal()">+ Cadastrar Primeiro Condomínio</button>
      </div>
    ` : activeTab === 'Importar' ? renderAdmCondominosImport() : activeTab === 'Exportar' ? renderAdmCondominosExport() : `
      <div class="section-header-row" style="margin-top:8px;">
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;flex:1;">
          <input
            id="condominosSearchInput"
            type="text"
            class="form-control"
            style="max-width:300px;"
            placeholder="🔍 Buscar morador, CPF ou unidade..."
            value="${AppState.condominosSearch}"
            oninput="AppState.condominosSearch = this.value; renderAll();"
          />
          <select class="form-control" style="max-width:240px;" onchange="AppState.condominosCondoFilter = this.value; renderAll();">
            <option value="Todos" ${AppState.condominosCondoFilter === 'Todos' ? 'selected' : ''}>Todos os condomínios (${residentsAll.length})</option>
            ${AppState.db.condos.map(c => `
              <option value="${c.id}" ${AppState.condominosCondoFilter === c.id ? 'selected' : ''}>${c.name}</option>
            `).join('')}
          </select>
        </div>
      </div>

      ${residents.length === 0 ? `
        <div class="empty-state-box">
          <div class="empty-icon">👥</div>
          <h4>Nenhum morador cadastrado</h4>
          <p>Cadastre um morador manualmente ou use a aba <strong>Importar em Lote</strong> para subir sua planilha de uma vez.</p>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
            <button class="btn-solid-sm" onclick="openNewResidentModal()">+ Cadastrar Morador</button>
            <button class="btn-outline-sm" onclick="AppState.condominosTab='Importar'; renderAll();">📥 Importar Planilha / Lista</button>
          </div>
        </div>
      ` : `
        <div class="cards-grid-list">
          ${residents.map(r => `
            <div class="app-card clickable" onclick="openResidentDetailModal('${r.id}')">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
                <div style="display:flex;align-items:center;gap:14px;">
                  <div class="shortcut-icon green" style="flex-shrink:0;">${Icons.users}</div>
                  <div>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                      <h4 style="font-size:15px;font-weight:700;color:#0f172a;">${r.fullName}</h4>
                      ${r.isOwner ? `<span class="status-badge info">🏠 Proprietário</span>` : ''}
                    </div>
                    <p style="font-size:12.5px;color:#64748b;">CPF: ${r.cpf}${r.email ? ` · ${r.email}` : ''}</p>
                    <p style="font-size:12.5px;font-weight:600;color:#334155;margin-top:3px;">🏢 ${r.condoName} · 🔑 ${r.unit}</p>
                  </div>
                </div>
                <span class="status-badge paid">${r.status || 'Ativo'}</span>
              </div>
            </div>
          `).join('')}
        </div>
      `}
    `}
  `;
}

function renderAdmCondominosImport() {
  const condos = AppState.db.condos || [];
  const selectedCondoId = AppState.importCondoId || condos[0]?.id || '';
  const rows = AppState.importPreviewRows || [];
  const validRows = rows.filter(r => r.valid);
  const invalidRows = rows.filter(r => !r.valid);

  return `
    <div class="app-card" style="margin-bottom:18px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
        <div>
          <h4 style="font-size:16px;font-weight:800;color:#0f172a;">Importar Moradores em Lote</h4>
          <p style="font-size:13px;color:#475569;margin-top:3px;">
            Envie uma planilha <strong>Excel (.xlsx / .xls)</strong>, <strong>CSV</strong> ou <strong>TXT</strong> com Nome e CPF (Unidade é opcional).
          </p>
        </div>
        <button class="btn-outline-sm" onclick="downloadResidentsTemplateCSV()">📄 Baixar Modelo (.csv)</button>
      </div>

      <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:12px 14px;margin-bottom:16px;font-size:12.5px;color:#1e40af;">
        <strong>🔐 Senha padrão automática:</strong> A senha inicial de acesso de cada morador importado será automaticamente os <strong>6 primeiros dígitos do CPF</strong> (apenas números).
      </div>

      <div class="form-group">
        <label class="form-label">1. Selecione o Condomínio de Destino</label>
        <select id="importCondoSelect" class="form-control" style="max-width:420px;" onchange="AppState.importCondoId = this.value;">
          ${condos.map(c => `<option value="${c.id}" ${c.id === selectedCondoId ? 'selected' : ''}>${c.name}</option>`).join('')}
        </select>
      </div>

      <label style="display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;cursor:pointer;max-width:420px;margin-bottom:14px;">
        <input type="checkbox" id="importResIsOwner" ${AppState.importIsOwner ? 'checked' : ''} onchange="AppState.importIsOwner = this.checked; renderAll();" />
        <span style="font-size:13.5px;font-weight:700;color:#0f172a;">🏠 Proprietário</span>
      </label>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;margin-top:12px;">
        <div>
          <label class="form-label">2A. Enviar Arquivo (Excel, CSV ou TXT)</label>
          <div class="photo-upload-dropzone" onclick="document.getElementById('residentsImportFile').click()">
            <div style="font-size:26px;margin-bottom:6px;">📂</div>
            <div style="font-size:13.5px;font-weight:700;color:#334155;">Clique para selecionar o documento</div>
            <div style="font-size:12px;color:#64748b;margin-top:3px;">Colunas: Nome, CPF (e opcionalmente Unidade)</div>
          </div>
          <input type="file" id="residentsImportFile" accept=".xlsx,.xls,.csv,.txt" style="display:none;" onchange="handleResidentsImportFile(event)" />
        </div>

        <div>
          <label class="form-label">2B. Ou cole a lista diretamente aqui</label>
          <textarea
            id="importPasteTextarea"
            class="form-control"
            rows="4"
            placeholder="Exemplo (um morador por linha):&#10;Maria da Silva; 123.456.789-00; Apto 101&#10;João Souza, 98765432100"
            oninput="AppState.importPasteText = this.value;"
          >${AppState.importPasteText || ''}</textarea>
          <button class="btn-outline-sm" style="margin-top:8px;" onclick="parsePastedResidentsList()">
            🔍 Processar Lista Colada
          </button>
        </div>
      </div>
    </div>

    ${rows.length > 0 ? `
      <div class="app-card">
        <div class="section-header-row">
          <div>
            <h3>Pré-visualização (${rows.length} linha(s))</h3>
            <p style="font-size:12.5px;color:#64748b;margin-top:2px;">
              ✅ <strong style="color:#059669;">${validRows.length} pronto(s)</strong> · ⚠️ <strong style="color:#d97706;">${invalidRows.length} ignorado(s)</strong>
            </p>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button class="btn-outline-sm" onclick="clearResidentsImportPreview()" ${AppState.importInProgress ? 'disabled' : ''}>Limpar Lista</button>
            <button class="btn-solid-sm" onclick="executeResidentsBatchImport()" ${validRows.length === 0 || AppState.importInProgress ? 'disabled' : ''}>
              ${AppState.importInProgress ? (AppState.importProgressText || 'Importando...') : `✓ Confirmar Importação (${validRows.length})`}
            </button>
          </div>
        </div>

        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-size:13px;">
            <thead>
              <tr style="border-bottom:2px solid #e2e8f0;text-align:left;color:#475569;">
                <th style="padding:10px 8px;">Nome</th>
                <th style="padding:10px 8px;">CPF</th>
                <th style="padding:10px 8px;">Unidade</th>
                <th style="padding:10px 8px;">Senha Inicial</th>
                <th style="padding:10px 8px;">Status</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map(r => `
                <tr style="border-bottom:1px solid #f1f5f9;">
                  <td style="padding:10px 8px;font-weight:600;color:#0f172a;">${r.fullName || '—'}</td>
                  <td style="padding:10px 8px;font-family:monospace;">${r.cpf || r.rawCpf || '—'}</td>
                  <td style="padding:10px 8px;">${r.unit || 'A definir'}</td>
                  <td style="padding:10px 8px;font-family:monospace;color:#64748b;">${r.valid ? r.password : '—'}</td>
                  <td style="padding:10px 8px;">
                    <span class="status-badge ${r.valid ? 'paid' : 'overdue'}">
                      ${r.valid ? '✓ Pronto' : r.error}
                    </span>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : ''}
  `;
}

function formatCPFFromDigits(digits) {
  if (digits.length !== 11) return digits;
  return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
}

function normalizeHeaderKey(val) {
  return String(val || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function parseResidentRowsMatrix(matrix) {
  const cleanMatrix = (matrix || []).filter(row =>
    Array.isArray(row) && row.some(cell => String(cell ?? '').trim() !== '')
  );
  if (cleanMatrix.length === 0) {
    AppState.importPreviewRows = [];
    showToast('Nenhuma linha válida encontrada no documento.');
    renderAll();
    return;
  }

  const firstRowNorm = cleanMatrix[0].map(normalizeHeaderKey);
  const hasHeader = firstRowNorm.some(h => h.includes('nome') || h.includes('cpf') || h.includes('morador'));

  let nameIdx = 0;
  let cpfIdx = 1;
  let unitIdx = 2;
  let emailIdx = 3;
  let startRow = 0;

  if (hasHeader) {
    startRow = 1;
    const foundName = firstRowNorm.findIndex(h => h.includes('nome') || h.includes('morador'));
    const foundCpf = firstRowNorm.findIndex(h => h.includes('cpf'));
    const foundUnit = firstRowNorm.findIndex(h => h.includes('unidade') || h.includes('apto') || h.includes('apartamento') || h.includes('bloco'));
    const foundEmail = firstRowNorm.findIndex(h => h.includes('email') || h.includes('e-mail'));
    if (foundName !== -1) nameIdx = foundName;
    if (foundCpf !== -1) cpfIdx = foundCpf;
    unitIdx = foundUnit;
    emailIdx = foundEmail;
  }

  const existingCpfs = new Set((AppState.db.residents || []).map(r => String(r.cpf || '').replace(/\D/g, '')));
  const batchCpfs = new Set();
  const parsedRows = [];

  for (let i = startRow; i < cleanMatrix.length; i++) {
    const row = cleanMatrix[i];
    const fullName = String(row[nameIdx] ?? '').trim();
    const rawCpf = String(row[cpfIdx] ?? '').trim();
    const cpfDigits = rawCpf.replace(/\D/g, '');
    const unit = unitIdx >= 0 ? String(row[unitIdx] ?? '').trim() : '';
    const email = emailIdx >= 0 ? String(row[emailIdx] ?? '').trim() : '';

    if (!fullName && !rawCpf) continue;

    let error = '';
    if (!fullName) {
      error = 'Nome vazio';
    } else if (cpfDigits.length !== 11) {
      error = 'CPF inválido (11 dígitos)';
    } else if (existingCpfs.has(cpfDigits)) {
      error = 'CPF já cadastrado';
    } else if (batchCpfs.has(cpfDigits)) {
      error = 'Duplicado no arquivo';
    }

    if (!error) batchCpfs.add(cpfDigits);

    parsedRows.push({
      fullName,
      rawCpf,
      cpf: cpfDigits.length === 11 ? formatCPFFromDigits(cpfDigits) : rawCpf,
      cpfDigits,
      unit: unit || 'A definir',
      email,
      password: cpfDigits.length >= 6 ? cpfDigits.slice(0, 6) : '',
      valid: !error,
      error
    });
  }

  AppState.importPreviewRows = parsedRows;
  showToast(`${parsedRows.length} linha(s) analisada(s)!`);
  renderAll();
}

function splitDelimitedTextToMatrix(text) {
  return String(text || '')
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => {
      if (line.includes('\t')) return line.split('\t').map(s => s.trim());
      if (line.includes(';')) return line.split(';').map(s => s.trim());
      return line.split(',').map(s => s.trim());
    });
}

function handleResidentsImportFile(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  const isText = /\.(csv|txt)$/i.test(file.name);
  const reader = new FileReader();

  reader.onload = function(e) {
    try {
      if (window.XLSX && !isText) {
        const wb = window.XLSX.read(e.target.result, { type: 'array' });
        const firstSheet = wb.Sheets[wb.SheetNames[0]];
        const matrix = window.XLSX.utils.sheet_to_json(firstSheet, { header: 1, raw: false, defval: '' });
        parseResidentRowsMatrix(matrix);
      } else if (window.XLSX && isText) {
        const wb = window.XLSX.read(e.target.result, { type: 'string' });
        const firstSheet = wb.Sheets[wb.SheetNames[0]];
        const matrix = window.XLSX.utils.sheet_to_json(firstSheet, { header: 1, raw: false, defval: '' });
        parseResidentRowsMatrix(matrix);
      } else {
        parseResidentRowsMatrix(splitDelimitedTextToMatrix(e.target.result));
      }
    } catch (err) {
      console.error('Erro ao ler arquivo de importação:', err);
      showToast('Não foi possível ler o arquivo. Verifique o formato (.xlsx ou .csv).');
    }
  };

  if (isText) {
    reader.readAsText(file, 'UTF-8');
  } else {
    reader.readAsArrayBuffer(file);
  }
}

function parsePastedResidentsList() {
  const text = AppState.importPasteText || document.getElementById('importPasteTextarea')?.value || '';
  if (!text.trim()) {
    showToast('Cole a lista de moradores antes de processar.');
    return;
  }
  parseResidentRowsMatrix(splitDelimitedTextToMatrix(text));
}

function clearResidentsImportPreview() {
  AppState.importPreviewRows = [];
  AppState.importPasteText = '';
  renderAll();
}

function downloadResidentsTemplateCSV() {
  const csv = '\uFEFFNome;CPF;Unidade\nMaria da Silva;123.456.789-00;Apto 101 - Bloco A\nJoão Souza;987.654.321-00;Apto 102 - Bloco A\n';
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'modelo_condominos.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('Modelo CSV baixado!');
}

async function executeResidentsBatchImport() {
  const condoId = AppState.importCondoId || document.getElementById('importCondoSelect')?.value || AppState.db.condos[0]?.id;
  const condo = AppState.db.condos.find(c => c.id === condoId);
  const validRows = (AppState.importPreviewRows || []).filter(r => r.valid);

  if (!condo || validRows.length === 0) {
    showToast('Selecione um condomínio e tenha ao menos 1 morador válido.');
    return;
  }

  AppState.importInProgress = true;
  let importedCount = 0;
  let failedCount = 0;
  const cloudOn = window.CondoCloud && window.CondoCloud.isCloudEnabled() && AppState.db.currentUser.admin?.id;

  for (let i = 0; i < validRows.length; i++) {
    const r = validRows[i];
    AppState.importProgressText = `Importando ${i + 1} de ${validRows.length}...`;
    renderAll();

    const newId = `res-${Date.now()}-${i}`;
    if (cloudOn) {
      const cloudRes = await window.CondoCloud.createResidentCloud({
        id: newId,
        condoId: condo.id,
        condoName: condo.name,
        fullName: r.fullName,
        cpf: r.cpf,
        email: r.email || '',
        unit: r.unit || 'A definir',
        password: r.password
      });
      if (!cloudRes.ok) {
        failedCount++;
        continue;
      }
    }

    const isOwner = Boolean(r.isOwner ?? AppState.importIsOwner);
    AppState.db.residents.unshift({
      id: newId,
      condoId: condo.id,
      condoName: condo.name,
      fullName: r.fullName,
      cpf: r.cpf,
      email: r.email || '',
      unit: r.unit || 'A definir',
      password: r.password,
      isOwner,
      status: 'Ativo'
    });
    importedCount++;
  }

  window.CondoData.saveDB(AppState.db);
  AppState.importInProgress = false;
  AppState.importProgressText = '';
  AppState.importPreviewRows = [];
  AppState.importPasteText = '';
  AppState.importIsOwner = false;
  AppState.condominosTab = 'Lista';

  showToast(
    failedCount > 0
      ? `${importedCount} importado(s) e ${failedCount} falharam.`
      : `${importedCount} morador(es) importado(s) com sucesso!`
  );
  renderAll();
}

function renderAdmEquipe() {
  const team = AppState.db.teamMembers || [];
  const permLabels = {
    dashboard: 'Painel',
    agenda: 'Agenda',
    vistoria: 'Vistorias',
    pendencias: 'Pendências',
    chamados: 'Chamados',
    relatorio: 'Relatórios PDF'
  };

  return `
    <div class="section-header-row">
      <div>
        <h3 style="margin:0;">Equipe de Vistoriadores (${team.length})</h3>
        <p style="font-size:12.5px;color:#64748b;margin:4px 0 0;">Cadastre vistoriadores com CPF, defina os condomínios liberados e personalize o que cada um pode acessar.</p>
      </div>
      <button class="btn-solid-sm" onclick="openNewTeamMemberModal()">+ Novo Vistoriador</button>
    </div>

    <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:12px 14px;margin-bottom:16px;font-size:12.5px;color:#1e40af;">
      <strong>🔑 Acesso do Vistoriador:</strong> O login é feito com <strong>CPF + senha</strong> na aba <em>Sou Vistoriador</em>. A senha inicial padrão é sempre os <strong>6 primeiros dígitos do CPF</strong>. Documentos, Condomínios, Condôminos e Equipe ficam ocultos automaticamente.
    </div>

    ${team.length === 0 ? `
      <div class="empty-state-box">
        <div class="empty-icon">🛡️</div>
        <h4>Nenhum vistoriador cadastrado</h4>
        <p>Adicione colaboradores da sua equipe e libere o acesso por condomínio e ferramenta.</p>
        <button class="btn-solid-sm" onclick="openNewTeamMemberModal()">+ Cadastrar Primeiro Vistoriador</button>
      </div>
    ` : `
      <div class="cards-grid-list">
        ${team.map(m => {
          const isActive = m.active !== false;
          const perms = m.permissions || {};
          const activePerms = Object.keys(permLabels).filter(k => perms[k] !== false);
          const condos = Array.isArray(m.condos) && m.condos.length > 0 ? m.condos : ['Nenhum'];
          return `
            <div class="app-card">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:10px;">
                <div>
                  <h4 style="font-size:15px;font-weight:800;color:#0f172a;margin:0;">${m.name}</h4>
                  <p style="font-size:12.5px;color:#64748b;margin:3px 0 0;">CPF: ${formatCPFFromDigits(m.cpf)} · Senha inicial: ${String(m.cpf || '').replace(/\D/g, '').slice(0, 6)}</p>
                </div>
                <span class="status-badge ${isActive ? 'paid' : 'overdue'}">${isActive ? 'Ativo' : 'Inativo'}</span>
              </div>

              <div style="font-size:12.5px;color:#334155;margin-bottom:8px;">
                <strong>Condomínios liberados:</strong> ${condos.includes('Todos') ? 'Todos os condomínios' : condos.join(', ')}
              </div>

              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
                ${activePerms.map(k => `<span class="status-badge info">${permLabels[k]}</span>`).join('')}
              </div>

              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="btn-outline-sm" onclick="openNewTeamMemberModal('${m.id}')">✏️ Editar Permissões</button>
                <button class="btn-outline-sm" onclick="toggleTeamMemberActive('${m.id}')">${isActive ? '⏸️ Desativar' : '▶️ Ativar'}</button>
                <button class="btn-outline-sm" onclick="resetTeamMemberPassword('${m.id}')">🔑 Resetar Senha</button>
                <button class="btn-outline-sm" style="color:#dc2626;border-color:#fecaca;" onclick="deleteTeamMember('${m.id}')">🗑️ Remover</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}

function openNewTeamMemberModal(editId = '') {
  const condos = AppState.db.condos || [];
  const existing = editId ? (AppState.db.teamMembers || []).find(m => m.id === editId) : null;
  const selCondos = existing?.condos || (condos.length > 0 ? [] : ['Todos']);
  const perms = existing?.permissions || {
    dashboard: true,
    agenda: true,
    vistoria: true,
    pendencias: true,
    chamados: true,
    relatorio: true
  };

  AppState.activeModal = {
    title: existing ? `Editar Vistoriador: ${existing.name}` : 'Cadastrar Vistoriador',
    html: `
      <div class="form-group">
        <label class="form-label">Nome Completo</label>
        <input type="text" id="tmNameInput" class="form-control" placeholder="Ex: João Pereira" value="${escapeAttr(existing?.name || '')}" />
      </div>
      <div class="form-group">
        <label class="form-label">CPF (usado para login)</label>
        <input type="text" id="tmCpfInput" class="form-control" placeholder="000.000.000-00" maxlength="14" oninput="formatCPFMask(this)" value="${escapeAttr(existing ? formatCPFFromDigits(existing.cpf) : '')}" />
        <small style="font-size:11.5px;color:#64748b;">🔑 A senha inicial será automaticamente os 6 primeiros dígitos do CPF.</small>
      </div>

      <div class="form-group">
        <label class="form-label">Condomínios Liberados</label>
        <div style="border:1px solid #e2e8f0;border-radius:10px;padding:10px;max-height:150px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;background:#f8fafc;">
          <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;cursor:pointer;">
            <input type="checkbox" class="tm-condo-cb" value="Todos" ${selCondos.includes('Todos') ? 'checked' : ''} />
            Todos os condomínios da carteira
          </label>
          ${condos.map(c => `
            <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;">
              <input type="checkbox" class="tm-condo-cb" value="${escapeAttr(c.name)}" ${selCondos.includes(c.name) ? 'checked' : ''} />
              ${c.name}
            </label>
          `).join('')}
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">Ferramentas Permitidas</label>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;border:1px solid #e2e8f0;border-radius:10px;padding:10px;background:#f8fafc;">
          <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;">
            <input type="checkbox" id="tmPermAgenda" ${perms.agenda !== false ? 'checked' : ''} /> Agenda de Vistorias
          </label>
          <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;">
            <input type="checkbox" id="tmPermVistoria" ${perms.vistoria !== false ? 'checked' : ''} /> Executar Vistorias
          </label>
          <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;">
            <input type="checkbox" id="tmPermPendencias" ${perms.pendencias !== false ? 'checked' : ''} /> Pendências
          </label>
          <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;">
            <input type="checkbox" id="tmPermChamados" ${perms.chamados !== false ? 'checked' : ''} /> Chamados
          </label>
          <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;">
            <input type="checkbox" id="tmPermRelatorio" ${perms.relatorio !== false ? 'checked' : ''} /> Relatórios PDF
          </label>
        </div>
      </div>

      <button class="btn-primary-blue" onclick="saveTeamMember('${escapeAttr(editId)}')">
        ${existing ? 'Salvar Alterações' : 'Cadastrar Vistoriador'}
      </button>
    `
  };
  renderAll();
}

async function syncTeamMemberCloud(member, isUpdate = false) {
  if (!window.CondoCloud || !window.CondoCloud.isCloudEnabled() || !AppState.db.currentUser.admin?.id) return;
  if (isInspectorUser()) return;
  const cleanCpf = String(member.cpf || '').replace(/\D/g, '');
  const formattedCpf = formatCPFFromDigits(cleanCpf);
  const firstCondo = (AppState.db.condos || [])[0];
  if (!firstCondo) return;
  if (isUpdate) {
    await window.CondoCloud.deleteResidentCloud(member.id);
  }
  await window.CondoCloud.createResidentCloud({
    id: member.id,
    condoId: firstCondo.id,
    condoName: (member.condos || []).join(', ') || firstCondo.name,
    fullName: member.name,
    cpf: formattedCpf,
    email: '',
    unit: '__VISTORIADOR__:' + JSON.stringify({
      active: member.active !== false,
      condos: member.condos || [],
      permissions: member.permissions || {},
      password: member.password
    }),
    password: member.password
  });
}

async function saveTeamMember(editId = '') {
  const name = document.getElementById('tmNameInput')?.value.trim() || '';
  const rawCpf = document.getElementById('tmCpfInput')?.value.trim() || '';
  const cleanCpf = rawCpf.replace(/\D/g, '');
  if (!name || cleanCpf.length !== 11) {
    showToast('Informe o nome completo e um CPF válido (11 dígitos).');
    return;
  }

  const condos = Array.from(document.querySelectorAll('.tm-condo-cb:checked')).map(cb => cb.value);
  if (condos.length === 0) {
    showToast('Selecione ao menos um condomínio para o vistoriador.');
    return;
  }

  const permissions = {
    dashboard: true,
    agenda: Boolean(document.getElementById('tmPermAgenda')?.checked),
    vistoria: Boolean(document.getElementById('tmPermVistoria')?.checked),
    pendencias: Boolean(document.getElementById('tmPermPendencias')?.checked),
    chamados: Boolean(document.getElementById('tmPermChamados')?.checked),
    relatorio: Boolean(document.getElementById('tmPermRelatorio')?.checked)
  };

  if (!Array.isArray(AppState.db.teamMembers)) AppState.db.teamMembers = [];
  const duplicate = AppState.db.teamMembers.find(m =>
    m.id !== editId && String(m.cpf || '').replace(/\D/g, '') === cleanCpf
  );
  if (duplicate) {
    showToast('Já existe um vistoriador cadastrado com este CPF.');
    return;
  }

  const initialPassword = cleanCpf.slice(0, 6);
  let targetMember = null;
  if (editId) {
    const existing = AppState.db.teamMembers.find(m => m.id === editId);
    if (existing) {
      existing.name = name;
      existing.cpf = cleanCpf;
      existing.condos = condos;
      existing.permissions = permissions;
      if (!existing.password) existing.password = initialPassword;
      targetMember = existing;
    }
    showToast(`Permissões de "${name}" atualizadas!`);
  } else {
    targetMember = {
      id: 'tm-' + Date.now(),
      name,
      cpf: cleanCpf,
      password: initialPassword,
      role: 'Vistoriador',
      active: true,
      condos,
      permissions,
      createdAt: todayFormatted()
    };
    AppState.db.teamMembers.push(targetMember);
    showToast(`Vistoriador "${name}" cadastrado! Senha inicial: ${initialPassword}`);
  }

  window.CondoData.saveDB(AppState.db);
  closeModal();
  if (targetMember) {
    await syncTeamMemberCloud(targetMember, Boolean(editId));
  }
}

async function toggleTeamMemberActive(memberId) {
  const m = (AppState.db.teamMembers || []).find(x => x.id === memberId);
  if (!m) return;
  m.active = m.active === false;
  window.CondoData.saveDB(AppState.db);
  showToast(m.active ? `Acesso de "${m.name}" ativado.` : `Acesso de "${m.name}" desativado.`);
  renderAll();
  await syncTeamMemberCloud(m, true);
}

async function resetTeamMemberPassword(memberId) {
  const m = (AppState.db.teamMembers || []).find(x => x.id === memberId);
  if (!m) return;
  const newPass = String(m.cpf || '').replace(/\D/g, '').slice(0, 6);
  m.password = newPass;
  window.CondoData.saveDB(AppState.db);
  showToast(`Senha de "${m.name}" redefinida para ${newPass} (6 primeiros dígitos do CPF).`);
  renderAll();
  await syncTeamMemberCloud(m, true);
}

async function deleteTeamMember(memberId) {
  AppState.db.teamMembers = (AppState.db.teamMembers || []).filter(x => x.id !== memberId);
  window.CondoData.saveDB(AppState.db);
  showToast('Vistoriador removido da equipe.');
  renderAll();
  if (window.CondoCloud && window.CondoCloud.isCloudEnabled() && !isInspectorUser()) {
    await window.CondoCloud.deleteResidentCloud(memberId);
  }
}

function isInspectionCompleted(ins) {
  return String(ins?.status || '').startsWith('Concluída');
}

function openCompletedInspectionModal(insId, isMaximized = false) {
  const ins = (AppState.db.inspections || []).find(i => i.id === insId);
  if (!ins) return;
  const checklist = ins.checklist || [];
  const totalItems = checklist.length;
  const checkedItems = checklist.filter(c => c.checked).length;
  const uncheckedItems = checklist.filter(c => !c.checked);
  const conformity = totalItems > 0 ? Math.round((checkedItems / totalItems) * 100) : 0;
  const allOk = totalItems > 0 && uncheckedItems.length === 0;
  const originLabel = `Vistoria ${ins.date} (${ins.id})`;
  const relatedPendings = (AppState.db.pendings || []).filter(p =>
    p.origin === originLabel || (p.condoName === ins.condoName && uncheckedItems.some(u => p.title === `Pendência: ${u.name}`))
  );
  const photos = ins.photos || [];

  AppState.activeModal = {
    title: `Vistoria Concluída · ${ins.condoName}`,
    maximized: isMaximized,
    headerActions: `
      <button class="btn-outline-sm" onclick="openCompletedInspectionModal('${ins.id}', ${!isMaximized})">
        ${isMaximized ? '🗗 Restaurar' : '⛶ Maximizar'}
      </button>
    `,
    html: `
      <div style="${isMaximized ? 'overflow-y:auto;flex:1;padding-right:4px;' : 'max-height:68vh;overflow-y:auto;padding-right:4px;'}">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;padding:12px;border-radius:10px;background:${allOk ? '#ecfdf5' : '#fffbeb'};border:1px solid ${allOk ? '#a7f3d0' : '#fde68a'};margin-bottom:14px;">
          <div>
            <div style="font-size:14px;font-weight:800;color:${allOk ? '#065f46' : '#92400e'};">
              ${allOk ? '✓ Tudo OK — 100% Conforme' : `⚠️ Concluída com ${uncheckedItems.length} pendência(s)`}
            </div>
            <div style="font-size:12px;color:#475569;margin-top:2px;">
              ${ins.type} · ${ins.date} às ${ins.time || '09:00'} · Resp.: ${ins.inspector || 'Gestor'} · Conformidade: <strong>${conformity}%</strong>
            </div>
          </div>
          <span class="status-badge ${allOk ? 'paid' : 'open'}">${ins.status}</span>
        </div>

        ${ins.observations ? `
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px;margin-bottom:14px;">
            <div style="font-size:12px;font-weight:700;color:#475569;margin-bottom:4px;">Observações de Campo</div>
            <div style="font-size:13.5px;color:#1e293b;line-height:1.5;white-space:pre-wrap;">${ins.observations}</div>
          </div>
        ` : ''}

        <div style="font-size:13px;font-weight:800;color:#0f172a;margin-bottom:8px;">Checklist (${checkedItems}/${totalItems} OK)</div>
        <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:16px;">
          ${checklist.map(item => {
            const itemPhotos = [
              ...(Array.isArray(item.photos) ? item.photos : []),
              ...photos.filter(p => p.checklistItemId === item.id)
            ];
            return `
              <div style="padding:8px 12px;border-radius:8px;border:1px solid ${item.checked ? '#d1fae5' : '#fecaca'};background:${item.checked ? '#f0fdf4' : '#fef2f2'};">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <div>
                    <div style="font-size:13px;font-weight:600;color:#0f172a;">${item.name}</div>
                    ${item.note ? `<div style="font-size:11.5px;color:#64748b;">${item.note}</div>` : ''}
                  </div>
                  <span class="status-badge ${item.checked ? 'paid' : 'overdue'}">${item.checked ? '✓ OK' : '⚠️ Pendente'}</span>
                </div>
                ${itemPhotos.length > 0 ? `
                  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
                    ${itemPhotos.map(p => p.imageData ? `
                      <img src="${p.imageData}" alt="${escapeAttr(p.caption || item.name)}" onclick="openPhotoZoomModal('${p.imageData}', '${escapeAttr(p.caption || item.name)}')" style="width:56px;height:56px;object-fit:cover;border-radius:6px;border:1px solid #cbd5e1;cursor:pointer;" />
                    ` : '').join('')}
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>

        ${relatedPendings.length > 0 ? `
          <div style="font-size:13px;font-weight:800;color:#0f172a;margin-bottom:8px;">Pendências Vinculadas (${relatedPendings.length})</div>
          <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:16px;">
            ${relatedPendings.map(p => `
              <div style="padding:8px 12px;border-radius:8px;border:1px solid #e2e8f0;background:#fff;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <div style="flex:1;">
                  <div style="font-size:13px;font-weight:700;color:#0f172a;">${p.title}</div>
                  <div style="font-size:11.5px;color:#64748b;">${p.subtitle}</div>
                </div>
                <div style="display:flex;align-items:center;gap:8px;">
                  <span class="status-badge ${p.status === 'Resolvida' ? 'paid' : 'open'}">${p.status === 'Resolvida' ? '✓ Concluída' : p.status}</span>
                  ${p.status !== 'Resolvida' ? `
                    <button type="button" class="btn-solid-sm" style="background:#059669;padding:5px 10px;font-size:11.5px;" onclick="resolvePendingFromInspectionModal('${ins.id}', '${p.id}')">
                      ✓ Concluir
                    </button>
                  ` : ''}
                </div>
              </div>
            `).join('')}
          </div>
        ` : ''}

        <div style="font-size:13px;font-weight:800;color:#0f172a;margin-bottom:8px;">Registro Fotográfico (${photos.length})</div>
        ${photos.length === 0 ? `
          <p style="font-size:12.5px;color:#64748b;margin-bottom:14px;">Nenhuma foto registrada nesta vistoria.</p>
        ` : `
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px;margin-bottom:16px;">
            ${photos.map(p => `
              <div style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;background:#fff;">
                ${p.imageData ? `<img src="${p.imageData}" alt="${escapeAttr(p.caption)}" onclick="openPhotoZoomModal('${p.imageData}', '${escapeAttr(p.caption)}')" style="width:100%;height:110px;object-fit:cover;cursor:pointer;display:block;" />` : ''}
                <div style="padding:6px 8px;font-size:11.5px;">
                  <div style="font-weight:700;color:#0f172a;">${p.caption || 'Foto'}</div>
                  <div style="color:#64748b;">${p.area || ''} · ${p.tag || ''}</div>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>

      <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:12px;padding-top:10px;border-top:1px solid #f1f5f9;">
        <button class="btn-outline-sm" onclick="closeModal(); AppState.activeInspectionId='${ins.id}'; AppState.adminScreen='adm-relatorio'; renderAll(); exportInspectionReportPDF();">📄 Imprimir / PDF</button>
        <button class="btn-primary-blue" onclick="closeModal()">Fechar</button>
      </div>
    `
  };
  renderAll();
}

function deleteScheduledInspection(insId) {
  const ins = (AppState.db.inspections || []).find(i => i.id === insId);
  if (!ins) return;
  if (!confirm(`Deseja excluir a vistoria agendada em "${ins.condoName}" (${ins.date})?`)) {
    return;
  }
  AppState.db.inspections = (AppState.db.inspections || []).filter(i => i.id !== insId);
  if (AppState.activeInspectionId === insId) {
    AppState.activeInspectionId = null;
  }
  window.CondoData.saveDB(AppState.db);
  syncDeleteAdminRow('inspections', insId);
  showToast('Vistoria excluída da agenda.');
  renderAll();
}

function renderAdmAgenda() {
  const allByRole = filterByInspectorCondos(AppState.db.inspections);
  const condoNamesSet = new Set();
  filterByInspectorCondos(AppState.db.condos, 'name').forEach(c => { if (c.name) condoNamesSet.add(c.name); });
  allByRole.forEach(i => { if (i.condoName) condoNamesSet.add(i.condoName); });
  const condoNames = Array.from(condoNamesSet);
  const selectedCondo = (AppState.admAgendaCondoFilter === 'Todos' || condoNames.includes(AppState.admAgendaCondoFilter))
    ? AppState.admAgendaCondoFilter
    : 'Todos';
  const inspections = selectedCondo === 'Todos'
    ? allByRole
    : allByRole.filter(i => String(i.condoName || '').trim().toLowerCase() === selectedCondo.trim().toLowerCase());

  return `
    <div class="section-header-row" style="flex-wrap:wrap;gap:10px;">
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
        <h3 style="margin:0;">Programação de Inspeções Prediais</h3>
        ${condoNames.length > 0 ? `
          <select class="form-control" style="max-width:250px;" onchange="AppState.admAgendaCondoFilter=this.value; renderAll();">
            <option value="Todos" ${selectedCondo === 'Todos' ? 'selected' : ''}>Todos os condomínios (${allByRole.length})</option>
            ${condoNames.map(cName => `<option value="${escapeAttr(cName)}" ${selectedCondo === cName ? 'selected' : ''}>${cName}</option>`).join('')}
          </select>
        ` : ''}
      </div>
      <button class="btn-solid-sm" onclick="openNewInspectionModal('${selectedCondo !== 'Todos' ? escapeAttr(selectedCondo) : ''}')">+ Agendar Nova Vistoria</button>
    </div>

    ${inspections.length === 0 ? `
      <div class="empty-state-box">
        <div class="empty-icon">📋</div>
        <h4>Nenhuma vistoria agendada</h4>
        <p>${selectedCondo === 'Todos' ? 'Agende uma vistoria para preencher o checklist, anexar fotos de campo e gerar laudos.' : `Nenhuma vistoria encontrada para ${selectedCondo}.`}</p>
        <button class="btn-solid-sm" onclick="openNewInspectionModal('${selectedCondo !== 'Todos' ? escapeAttr(selectedCondo) : ''}')">+ Agendar Vistoria</button>
      </div>
    ` : `
      <div class="cards-grid-list">
        ${inspections.map(ins => {
          const completed = isInspectionCompleted(ins);
          return `
            <div class="app-card clickable" onclick="openInspectionScreen('${ins.id}')">
              <div class="timeline-item">
                <div class="timeline-hour">${ins.time}</div>
                <div style="flex:1;">
                  <h4 style="font-size:15px;font-weight:700;color:#0f172a;">${ins.condoName}</h4>
                  <p style="font-size:12.5px;color:#64748b;">${ins.type} · Data: ${ins.date}</p>
                  <p style="font-size:12px;color:#475569;margin-top:2px;">Responsável: ${ins.inspector} · ${completed ? 'Clique para visualizar resumo e fotos' : 'Clique para executar'}</p>
                </div>
                <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
                  <span class="status-badge ${ins.status === 'Concluída' ? 'paid' : completed ? 'info' : 'open'}">${ins.status}</span>
                  <button
                    type="button"
                    class="btn-outline-sm"
                    style="color:#dc2626;border-color:#fecaca;padding:6px 10px;"
                    onclick="event.stopPropagation(); deleteScheduledInspection('${ins.id}')"
                    title="Excluir vistoria"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}

function resolvePendingFromInspectionModal(insId, pendId) {
  const p = (AppState.db.pendings || []).find(x => x.id === pendId);
  if (p) {
    p.status = 'Resolvida';
    if (p.linkedTicketId) {
      const t = (AppState.db.tickets || []).find(x => x.id === p.linkedTicketId);
      if (t) {
        t.status = 'Concluído';
        if (!Array.isArray(t.history)) t.history = [];
        t.history.push({ date: todayFormatted(), text: 'Pendência resolvida pela equipe de gestão.' });
        syncTicketRowCloud(t);
      }
    }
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
    window.CondoData.saveDB(AppState.db);
    showToast('Pendência marcada como concluída!');
  }
  openCompletedInspectionModal(insId);
}

function startImmediateInspection() {
  const condoName = document.getElementById('quickStartCondoSelect')?.value.trim() || '';
  if (!condoName) {
    showToast('Selecione ou informe o condomínio para iniciar a vistoria.');
    return;
  }
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const newIns = {
    id: 'vist-' + Date.now(),
    condoName,
    type: 'Vistoria periódica',
    date: todayFormatted(),
    time: `${hh}:${mm}`,
    status: 'Em andamento',
    inspector: AppState.db.currentUser.admin.fullName || 'Gestor',
    observations: '',
    photos: [],
    checklist: [
      { id: 'c1-' + Date.now(), name: 'Hall de entrada', category: 'Áreas comuns', checked: false, rating: 'Bom', note: '', photos: [] },
      { id: 'c2-' + Date.now(), name: 'Elevadores', category: 'Áreas comuns', checked: false, rating: 'Bom', note: '', photos: [] },
      { id: 'c3-' + Date.now(), name: 'Escada de emergência', category: 'Áreas comuns', checked: false, rating: 'Bom', note: '', photos: [] },
      { id: 'c4-' + Date.now(), name: 'Garagens', category: 'Áreas comuns', checked: false, rating: 'Bom', note: '', photos: [] },
      { id: 'c5-' + Date.now(), name: 'Salão de festas / Lazer', category: 'Áreas comuns', checked: false, rating: 'Bom', note: '', photos: [] },
      ...(AppState.db.globalChecklistItems || []).map((g, idx) => ({
        id: 'cg-' + Date.now() + '-' + idx,
        name: g.name,
        category: 'Geral',
        checked: false,
        rating: 'Bom',
        note: g.note || '',
        photos: []
      }))
    ]
  };
  AppState.db.inspections.unshift(newIns);
  AppState.activeInspectionId = newIns.id;
  AppState.vistoriaTab = 'Checklist';
  window.CondoData.saveDB(AppState.db);
  syncInspectionCloud(newIns);
  showToast(`Vistoria iniciada em ${condoName}!`);
  renderAll();
}

function triggerChecklistItemPhoto(insId, chkId) {
  AppState.pendingChkPhotoTarget = { insId, chkId };
  const input = document.getElementById('chkItemPhotoInput');
  if (input) input.click();
}

function handleChecklistItemPhotoFile(event) {
  const file = event.target.files && event.target.files[0];
  const target = AppState.pendingChkPhotoTarget;
  if (!file || !target) return;

  const ins = (AppState.db.inspections || []).find(i => i.id === target.insId);
  const item = ins ? (ins.checklist || []).find(c => c.id === target.chkId) : null;
  if (!ins || !item) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    const img = new Image();
    img.onload = function() {
      const maxDim = 900;
      let w = img.width;
      let h = img.height;
      if (w > maxDim || h > maxDim) {
        if (w > h) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      const imageData = canvas.toDataURL('image/jpeg', 0.78);
      const photoObj = {
        id: 'ph-' + Date.now(),
        area: item.name,
        checklistItemId: item.id,
        caption: `${item.name} (${file.name.slice(0, 18)})`,
        date: todayFormatted(),
        tag: item.checked ? 'Conforme' : 'Registro de Campo',
        imageData
      };
      if (!Array.isArray(item.photos)) item.photos = [];
      item.photos.push(photoObj);
      if (!Array.isArray(ins.photos)) ins.photos = [];
      ins.photos.unshift(photoObj);
      AppState.pendingChkPhotoTarget = null;
      window.CondoData.saveDB(AppState.db);
      syncInspectionCloud(ins);
      showToast(`Foto anexada ao item "${item.name}"!`);
      renderAll();
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function openInspectionScreen(insId) {
  const ins = (AppState.db.inspections || []).find(i => i.id === insId);
  if (ins && isInspectionCompleted(ins)) {
    openCompletedInspectionModal(insId);
    return;
  }
  AppState.activeInspectionId = insId;
  AppState.adminScreen = 'adm-vistoria';
  renderAll();
}

function renderAdmVistoria() {
  const availableCondos = filterByInspectorCondos(AppState.db.condos, 'name');
  const visibleInspections = filterByInspectorCondos(AppState.db.inspections);
  const pendingInspections = visibleInspections.filter(i => !isInspectionCompleted(i));
  const ins = pendingInspections.find(i => i.id === AppState.activeInspectionId) || pendingInspections[0];

  if (!ins) {
    return `
      <div class="app-card" style="max-width:620px;margin:0 auto;">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
          <div class="shortcut-icon blue">${Icons.clipboard}</div>
          <div>
            <h3 style="font-size:17px;font-weight:800;color:#0f172a;margin:0;">Iniciar Vistoria</h3>
            <p style="font-size:13px;color:#64748b;margin:2px 0 0;">Escolha o condomínio abaixo para iniciar a vistoria imediatamente (não precisa agendar antes).</p>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Qual condomínio deseja vistoriar?</label>
          ${availableCondos.length > 0 ? `
            <select id="quickStartCondoSelect" class="form-control">
              ${availableCondos.map(c => `<option value="${escapeAttr(c.name)}">${c.name}</option>`).join('')}
            </select>
          ` : `
            <input type="text" id="quickStartCondoSelect" class="form-control" placeholder="Digite o nome do condomínio" />
          `}
        </div>

        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button type="button" class="btn-primary-blue" style="flex:1;" onclick="startImmediateInspection()">
            ▶️ Iniciar Vistoria Agora
          </button>
          <button type="button" class="btn-outline-sm" onclick="navigateAdmin('adm-relatorio')">
            📑 Ver Concluídas / PDF
          </button>
        </div>
      </div>
    `;
  }

  const tabs = [
    { key: 'Checklist', label: `Checklist (${ins.checklist.length})` },
    { key: 'Fotos', label: `Fotos (${ins.photos.length})` },
    { key: 'Observações', label: 'Observações de Campo' }
  ];

  return `
    <div class="app-card" style="margin-bottom:14px;padding:12px 16px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;flex:1;">
          <label style="font-size:12.5px;font-weight:700;color:#475569;">Vistoria em andamento:</label>
          <select id="admVistoriaSelect" class="form-control" style="max-width:340px;" onchange="AppState.activeInspectionId=this.value; renderAll();">
            ${pendingInspections.map(v => `
              <option value="${escapeAttr(v.id)}" ${v.id === ins.id ? 'selected' : ''}>
                ${v.condoName} · ${v.type} (${v.date} ${v.time || ''})
              </option>
            `).join('')}
          </select>
        </div>

        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          ${availableCondos.length > 0 ? `
            <select id="quickStartCondoSelect" class="form-control" style="max-width:220px;">
              ${availableCondos.map(c => `<option value="${escapeAttr(c.name)}">${c.name}</option>`).join('')}
            </select>
            <button type="button" class="btn-solid-sm" onclick="startImmediateInspection()">▶️ Iniciar Nova</button>
          ` : `
            <button type="button" class="btn-outline-sm" onclick="openNewInspectionModal()">+ Nova Vistoria</button>
          `}
        </div>
      </div>
    </div>

    <div class="app-card" style="margin-bottom:20px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
        <div style="display:flex;gap:14px;align-items:center;">
          <div class="shortcut-icon blue">${Icons.building}</div>
          <div>
            <h4 style="font-size:17px;font-weight:800;color:#0f172a;">${ins.condoName}</h4>
            <p style="font-size:13px;color:#1d4ed8;font-weight:600;">${ins.type} · 📅 ${ins.date} às ${ins.time} · 👤 ${ins.inspector}</p>
          </div>
        </div>
        <div style="display:flex;gap:10px;align-items:center;">
          <span class="status-badge ${ins.status === 'Concluída' ? 'paid' : 'open'}">${ins.status}</span>
          <button class="btn-outline-sm" onclick="navigateAdmin('adm-relatorio')">Ver Relatório PDF</button>
        </div>
      </div>
    </div>

    <div class="section-header-row">
      <div class="filter-tabs" style="margin-bottom:0;">
        ${tabs.map(t => `
          <button class="filter-pill ${AppState.vistoriaTab === t.key ? 'active' : ''}" onclick="AppState.vistoriaTab='${t.key}'; renderAll();">
            ${t.label}
          </button>
        `).join('')}
      </div>

      ${AppState.vistoriaTab === 'Checklist' ? `
        <button class="btn-outline-sm" onclick="openAddChecklistItemModal('${ins.id}')">✏️ Editar / Adicionar Checklist</button>
      ` : AppState.vistoriaTab === 'Fotos' ? `
        <button class="btn-outline-sm" onclick="openAddVistoriaPhotoModal('${ins.id}')">📷 + Adicionar Foto</button>
      ` : ''}
    </div>

    ${AppState.vistoriaTab === 'Checklist' ? `
      <input type="file" id="chkItemPhotoInput" accept="image/*" style="display:none;" onchange="handleChecklistItemPhotoFile(event)" />
      <div>
        ${ins.checklist.map(item => {
          const itemPhotos = [
            ...(Array.isArray(item.photos) ? item.photos : []),
            ...(ins.photos || []).filter(p => p.checklistItemId === item.id && !(item.photos || []).some(ip => ip.id === p.id))
          ];
          return `
            <div class="checklist-row" onclick="toggleChecklistItem('${ins.id}', '${item.id}')" style="flex-direction:column;align-items:stretch;gap:8px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                <div class="checklist-left">
                  <div class="chk-box ${item.checked ? 'checked' : ''}">
                    ${item.checked ? Icons.check : ''}
                  </div>
                  <div>
                    <div style="font-size:14px;font-weight:600;color:#0f172a;">${item.name}</div>
                    ${item.note ? `<div style="font-size:12px;color:#64748b;">${item.note}</div>` : ''}
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
                  <button
                    type="button"
                    class="btn-outline-sm"
                    style="padding:5px 10px;font-size:12px;"
                    onclick="event.stopPropagation(); triggerChecklistItemPhoto('${ins.id}', '${item.id}')"
                    title="Anexar foto deste item"
                  >
                    📷 Anexar Foto
                  </button>
                  <span class="status-badge ${item.checked ? 'paid' : 'open'}">
                    ${item.checked ? '✓ Verificado' : 'Pendente'}
                  </span>
                </div>
              </div>
              ${itemPhotos.length > 0 ? `
                <div style="display:flex;gap:8px;flex-wrap:wrap;padding-left:34px;">
                  ${itemPhotos.map(p => p.imageData ? `
                    <img src="${p.imageData}" alt="${escapeAttr(p.caption || item.name)}" onclick="event.stopPropagation(); openPhotoZoomModal('${p.imageData}', '${escapeAttr(p.caption || item.name)}')" style="width:54px;height:54px;object-fit:cover;border-radius:8px;border:1px solid #cbd5e1;cursor:pointer;" />
                  ` : '').join('')}
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}
      </div>
    ` : ''}

    ${AppState.vistoriaTab === 'Fotos' ? (
      ins.photos.length === 0 ? `
        <div class="empty-state-box">
          <div class="empty-icon">📷</div>
          <h4>Nenhuma foto adicionada nesta vistoria</h4>
          <p>Registre fotos das áreas vistoriadas para compor o relatório final.</p>
          <button class="btn-solid-sm" onclick="openAddVistoriaPhotoModal('${ins.id}')">📷 Adicionar Foto</button>
        </div>
      ` : `
        <div class="cards-grid-list">
          ${ins.photos.map(ph => `
            <div class="app-card" style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
              <div style="display:flex;align-items:center;gap:12px;">
                ${ph.imageData ? `<img src="${ph.imageData}" alt="${ph.caption}" style="width:64px;height:64px;object-fit:cover;border-radius:10px;border:1px solid #e2e8f0;flex-shrink:0;" />` : ''}
                <div>
                  <span style="font-size:11.5px;font-weight:700;color:#1d4ed8;">${ph.area}</span>
                  <h4 style="font-size:14px;font-weight:700;color:#0f172a;margin:3px 0;">${ph.caption}</h4>
                  <p style="font-size:12px;color:#64748b;">${ph.date}</p>
                </div>
              </div>
              <span class="status-badge ${ph.tag === 'Pendência' ? 'overdue' : 'paid'}">${ph.tag}</span>
            </div>
          `).join('')}
        </div>
      `
    ) : ''}

    ${AppState.vistoriaTab === 'Observações' ? `
      <div class="form-card-container">
        <div class="form-group">
          <label class="form-label">Laudo e Observações de Campo</label>
          <textarea class="form-control" rows="5" placeholder="Digite aqui todas as observações técnicas da vistoria..." oninput="updateInspectionObs('${ins.id}', this.value)">${ins.observations}</textarea>
        </div>
        <button class="btn-outline-sm" onclick="openNewPendingModal('${ins.condoName}')">
          ⚠️ Registrar Não-Conformidade / Pendência desta Vistoria
        </button>
      </div>
    ` : ''}

    <div class="Dual-action-footer">
      <button class="btn-outline-sm" style="flex:1;height:44px;" onclick="saveInspectionDraft()">
        Salvar Rascunho
      </button>
      <button class="btn-primary-blue" style="flex:1;height:44px;" onclick="completeInspection('${ins.id}')">
        ✓ Concluir Vistoria
      </button>
    </div>
  `;
}

function syncInspectionCloud(ins) {
  if (!ins) return;
  syncAdminRow('inspections', {
    id: ins.id,
    condo_name: ins.condoName,
    type: ins.type,
    date: ins.date,
    time: ins.time,
    status: ins.status,
    inspector: ins.inspector,
    observations: ins.observations,
    photos: ins.photos,
    checklist: ins.checklist
  });
}

function toggleChecklistItem(insId, chkId) {
  const ins = AppState.db.inspections.find(i => i.id === insId);
  if (!ins) return;
  if (isInspectionCompleted(ins)) {
    showToast('Vistoria já concluída não pode ser alterada.');
    return;
  }
  const item = ins.checklist.find(c => c.id === chkId);
  if (item) {
    item.checked = !item.checked;
    window.CondoData.saveDB(AppState.db);
    syncInspectionCloud(ins);
    renderAll();
  }
}

function updateInspectionObs(insId, val) {
  const ins = AppState.db.inspections.find(i => i.id === insId);
  if (!ins || isInspectionCompleted(ins)) return;
  ins.observations = val;
  window.CondoData.saveDB(AppState.db);
}

function saveInspectionDraft() {
  const ins = AppState.db.inspections.find(i => i.id === AppState.activeInspectionId) || AppState.db.inspections[0];
  window.CondoData.saveDB(AppState.db);
  syncInspectionCloud(ins);
  showToast('Progresso da vistoria salvo!');
}

function createPendingRecord({ title, subtitle, condoName, priority = 'Média', origin = 'Vistoria' }) {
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

function completeInspection(insId) {
  const ins = AppState.db.inspections.find(i => i.id === insId);
  if (!ins) return;
  if (isInspectionCompleted(ins)) {
    showToast('Esta vistoria já foi concluída.');
    AppState.adminScreen = 'adm-relatorio';
    renderAll();
    return;
  }
  const total = ins.checklist.length;
  const checked = ins.checklist.filter(c => c.checked).length;
  ins.status = (total > 0 && checked === total) ? 'Concluída' : 'Concluída (Com Pendências)';

  const uncheckedItems = ins.checklist.filter(c => !c.checked);
  uncheckedItems.forEach(item => {
    const originLabel = `Vistoria ${ins.date} (${ins.id})`;
    const alreadyExists = AppState.db.pendings.some(p =>
      p.condoName === ins.condoName && p.title === `Pendência: ${item.name}` && p.origin === originLabel
    );
    if (!alreadyExists) {
      createPendingRecord({
        title: `Pendência: ${item.name}`,
        subtitle: item.note || `Item não verificado / não conforme na vistoria (${ins.type})`,
        condoName: ins.condoName,
        priority: 'Média',
        origin: originLabel
      });
    }
  });

  window.CondoData.saveDB(AppState.db);
  syncInspectionCloud(ins);
  showToast('Vistoria finalizada! Relatório e pendências atualizados.');
  AppState.adminScreen = 'adm-relatorio';
  renderAll();
}

function renderAdmPendencias() {
  const allByRole = filterByInspectorCondos(AppState.db.pendings);
  const condoNamesSet = new Set();
  filterByInspectorCondos(AppState.db.condos, 'name').forEach(c => { if (c.name) condoNamesSet.add(c.name); });
  allByRole.forEach(p => { if (p.condoName) condoNamesSet.add(p.condoName); });
  const condoNames = Array.from(condoNamesSet);

  const selectedCondo = (AppState.admPendingsCondoFilter === 'Todos' || condoNames.includes(AppState.admPendingsCondoFilter))
    ? AppState.admPendingsCondoFilter
    : 'Todos';

  const all = selectedCondo === 'Todos'
    ? allByRole
    : allByRole.filter(p => (p.condoName || '').trim().toLowerCase() === selectedCondo.trim().toLowerCase());

  const openCount = all.filter(p => p.status !== 'Resolvida').length;
  const urgentCount = all.filter(p => p.priority === 'Urgente' && p.status !== 'Resolvida').length;
  const mediumCount = all.filter(p => p.priority === 'Média' && p.status !== 'Resolvida').length;
  const lowCount = all.filter(p => p.priority === 'Baixa' && p.status !== 'Resolvida').length;
  const resolvedCount = all.filter(p => p.status === 'Resolvida').length;

  const filtered = all.filter(p => {
    if (AppState.admPendingsTab === 'Urgentes') return p.priority === 'Urgente' && p.status !== 'Resolvida';
    if (AppState.admPendingsTab === 'Média') return p.priority === 'Média' && p.status !== 'Resolvida';
    if (AppState.admPendingsTab === 'Baixa') return p.priority === 'Baixa' && p.status !== 'Resolvida';
    if (AppState.admPendingsTab === 'Resolvidas') return p.status === 'Resolvida';
    return p.status !== 'Resolvida';
  });

  return `
    ${condoNames.length > 0 ? `
      <div style="margin-bottom:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:10px;">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <label style="font-size:13px;font-weight:700;color:#475569;">Filtrar por Condomínio:</label>
            <select id="admPendingsCondoSelect" class="form-control" style="max-width:280px;" onchange="AppState.admPendingsCondoFilter=this.value; renderAll();">
              <option value="Todos" ${selectedCondo === 'Todos' ? 'selected' : ''}>Todos os condomínios (${allByRole.length})</option>
              ${condoNames.map(cName => {
                const cnt = allByRole.filter(p => p.condoName === cName && p.status !== 'Resolvida').length;
                return `<option value="${escapeAttr(cName)}" ${selectedCondo === cName ? 'selected' : ''}>${cName} (${cnt} em aberto)</option>`;
              }).join('')}
            </select>
          </div>
          <button class="btn-solid-sm" onclick="openNewPendingModal()">+ Nova Pendência</button>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px;">
          <div class="app-card clickable" onclick="AppState.admPendingsCondoFilter='Todos'; renderAll();" style="padding:12px;border-color:${selectedCondo === 'Todos' ? '#2563eb' : '#e2e8f0'};background:${selectedCondo === 'Todos' ? '#eff6ff' : '#ffffff'};">
            <div style="font-size:12px;font-weight:700;color:#1d4ed8;">🏢 Todos</div>
            <div style="font-size:18px;font-weight:800;color:#0f172a;margin-top:2px;">${allByRole.filter(p => p.status !== 'Resolvida').length} em aberto</div>
          </div>
          ${condoNames.map(cName => {
            const openCnt = allByRole.filter(p => p.condoName === cName && p.status !== 'Resolvida').length;
            const totalCnt = allByRole.filter(p => p.condoName === cName).length;
            const isSel = selectedCondo === cName;
            return `
              <div class="app-card clickable" onclick="AppState.admPendingsCondoFilter='${escapeAttr(cName)}'; renderAll();" style="padding:12px;border-color:${isSel ? '#2563eb' : '#e2e8f0'};background:${isSel ? '#eff6ff' : '#ffffff'};">
                <div style="font-size:12.5px;font-weight:700;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">🏢 ${cName}</div>
                <div style="font-size:12px;color:${openCnt > 0 ? '#d97706' : '#059669'};font-weight:700;margin-top:4px;">${openCnt} em aberto · ${totalCnt} total</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    ` : ''}

    <div class="section-header-row">
      <div class="filter-tabs" style="margin-bottom:0;">
        <button class="filter-pill ${AppState.admPendingsTab === 'Em análise' ? 'active' : ''}" onclick="AppState.admPendingsTab='Em análise'; renderAll();">
          Em aberto (${openCount})
        </button>
        <button class="filter-pill ${AppState.admPendingsTab === 'Urgentes' ? 'active' : ''}" onclick="AppState.admPendingsTab='Urgentes'; renderAll();">
          ❗ Urgentes (${urgentCount})
        </button>
        <button class="filter-pill ${AppState.admPendingsTab === 'Média' ? 'active' : ''}" onclick="AppState.admPendingsTab='Média'; renderAll();">
          Média (${mediumCount})
        </button>
        <button class="filter-pill ${AppState.admPendingsTab === 'Baixa' ? 'active' : ''}" onclick="AppState.admPendingsTab='Baixa'; renderAll();">
          Baixa (${lowCount})
        </button>
        <button class="filter-pill ${AppState.admPendingsTab === 'Resolvidas' ? 'active' : ''}" onclick="AppState.admPendingsTab='Resolvidas'; renderAll();">
          Concluídas (${resolvedCount})
        </button>
      </div>
      ${condoNames.length === 0 ? `<button class="btn-solid-sm" onclick="openNewPendingModal()">+ Nova Pendência</button>` : ''}
    </div>

    ${filtered.length === 0 ? `
      <div class="empty-state-box">
        <div class="empty-icon">⚠️</div>
        <h4>Nenhuma pendência encontrada</h4>
        <p>${selectedCondo === 'Todos' ? 'Problemas identificados nas vistorias ou chamados abertos por moradores aparecem aqui.' : `Nenhuma pendência encontrada em ${selectedCondo}.`}</p>
        <button class="btn-solid-sm" onclick="openNewPendingModal()">+ Registrar Pendência</button>
      </div>
    ` : `
      <div class="cards-grid-list">
        ${filtered.map(p => {
          let badgeClass = 'open';
          if (p.priority === 'Urgente') badgeClass = 'overdue';
          if (p.priority === 'Baixa') badgeClass = 'info';
          if (p.status === 'Resolvida') badgeClass = 'paid';
          const linkedTicket = p.linkedTicketId ? (AppState.db.tickets || []).find(t => t.id === p.linkedTicketId) : null;
          const dlInfo = linkedTicket ? getTicketDeadlineInfo(linkedTicket) : { deadline: p.deadline || '', extendedText: p.extendedText || '' };

          return `
            <div class="app-card clickable" onclick="openPendingDetailModal('${p.id}')">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
                <div>
                  <h4 style="font-size:15px;font-weight:700;color:#0f172a;">${p.title}</h4>
                  <p style="font-size:13px;color:#475569;margin-top:4px;">${p.subtitle}</p>
                  ${dlInfo.deadline || dlInfo.extendedText ? `
                    <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;font-size:11.5px;">
                      ${dlInfo.deadline ? `<span style="background:#eff6ff;color:#1d4ed8;padding:3px 8px;border-radius:6px;font-weight:700;">⏱️ Prazo: ${dlInfo.deadline}</span>` : ''}
                      ${dlInfo.extendedText ? `<span style="background:#fffbeb;color:#b45309;padding:3px 8px;border-radius:6px;font-weight:700;">⏳ ${dlInfo.extendedText}</span>` : ''}
                    </div>
                  ` : ''}
                  <p style="font-size:12px;color:#64748b;margin-top:8px;">🏢 ${p.condoName} · Origem: ${p.origin}</p>
                </div>
                <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px;">
                  <span class="status-badge ${badgeClass}">
                    ${p.status === 'Resolvida' ? '✓ Resolvida' : p.priority}
                  </span>
                  <span style="font-size:11.5px;color:#94a3b8;">${p.date}</span>
                  <span style="font-size:11.5px;font-weight:700;color:#2563eb;">✏️ Editar</span>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}

function renderAdmChamados() {
  const allByRole = filterByInspectorCondos(AppState.db.tickets);
  const condoNamesSet = new Set();
  filterByInspectorCondos(AppState.db.condos, 'name').forEach(c => { if (c.name) condoNamesSet.add(c.name); });
  allByRole.forEach(t => { if (t.condoName) condoNamesSet.add(t.condoName); });
  const condoNames = Array.from(condoNamesSet);
  const selectedCondo = (AppState.admTicketsCondoFilter === 'Todos' || condoNames.includes(AppState.admTicketsCondoFilter))
    ? AppState.admTicketsCondoFilter
    : 'Todos';
  const visibleTickets = selectedCondo === 'Todos'
    ? allByRole
    : allByRole.filter(t => String(t.condoName || '').trim().toLowerCase() === selectedCondo.trim().toLowerCase());

  const openCount = visibleTickets.filter(t => t.status === 'Aberto').length;
  const inProgressCount = visibleTickets.filter(t => t.status === 'Em andamento').length;
  const doneCount = visibleTickets.filter(t => t.status === 'Concluído').length;

  const filtered = visibleTickets.filter(t => {
    const matchesSearch = t.title.toLowerCase().includes(AppState.admTicketsSearch.toLowerCase()) ||
                          t.id.toLowerCase().includes(AppState.admTicketsSearch.toLowerCase()) ||
                          t.condoName.toLowerCase().includes(AppState.admTicketsSearch.toLowerCase());
    if (!matchesSearch) return false;
    if (AppState.admTicketsTab === 'Em andamento') return t.status === 'Em andamento';
    if (AppState.admTicketsTab === 'Concluídos') return t.status === 'Concluído';
    return t.status === 'Aberto';
  });

  return `
    <div class="section-header-row">
      <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;flex:1;">
        <input
          id="admTicketsSearchInput"
          type="text"
          class="form-control"
          style="max-width:260px;"
          placeholder="🔍 Buscar chamados..."
          value="${AppState.admTicketsSearch}"
          oninput="AppState.admTicketsSearch = this.value; renderAll();"
        />
        ${condoNames.length > 0 ? `
          <select class="form-control" style="max-width:220px;" onchange="AppState.admTicketsCondoFilter=this.value; renderAll();">
            <option value="Todos" ${selectedCondo === 'Todos' ? 'selected' : ''}>Todos os condomínios (${allByRole.length})</option>
            ${condoNames.map(cName => `<option value="${escapeAttr(cName)}" ${selectedCondo === cName ? 'selected' : ''}>${cName}</option>`).join('')}
          </select>
        ` : ''}
        <div class="filter-tabs" style="margin-bottom:0;">
          <button class="filter-pill ${AppState.admTicketsTab === 'Abertos' ? 'active' : ''}" onclick="AppState.admTicketsTab='Abertos'; renderAll();">
            Em aberto (${openCount})
          </button>
          <button class="filter-pill ${AppState.admTicketsTab === 'Em andamento' ? 'active' : ''}" onclick="AppState.admTicketsTab='Em andamento'; renderAll();">
            Em andamento (${inProgressCount})
          </button>
          <button class="filter-pill ${AppState.admTicketsTab === 'Concluídos' ? 'active' : ''}" onclick="AppState.admTicketsTab='Concluídos'; renderAll();">
            Concluídos (${doneCount})
          </button>
        </div>
      </div>

      <button class="btn-solid-sm" onclick="openAdminNewTicketModal()">+ Novo Chamado</button>
    </div>

    ${filtered.length === 0 ? `
      <div class="empty-state-box">
        <div class="empty-icon">🛠️</div>
        <h4>Nenhum chamado registrado</h4>
        <p>Solicitações enviadas pelos moradores ou ordens de serviço internas aparecerão aqui.</p>
        <button class="btn-solid-sm" onclick="openAdminNewTicketModal()">+ Abrir Chamado</button>
      </div>
    ` : `
      <div class="cards-grid-list">
        ${filtered.map(t => {
          let statusClass = 'info';
          if (t.status === 'Concluído') statusClass = 'paid';
          else if (t.status === 'Em andamento') statusClass = 'open';
          const prioClass = (t.priority === 'Urgente' || t.priority === 'Alta') ? 'overdue' : t.priority === 'Baixa' ? 'info' : 'open';
          const dlInfo = getTicketDeadlineInfo(t);
          const photoCount = Array.isArray(t.photos) ? t.photos.length : 0;

          return `
            <div class="app-card clickable" onclick="openTicketModal('admin', '${t.id}')">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:8px;flex-wrap:wrap;">
                <span style="font-size:12.5px;font-weight:700;color:#64748b;">${t.id}</span>
                <div style="display:flex;gap:6px;align-items:center;">
                  <span class="status-badge ${prioClass}">Prioridade: ${t.priority || 'Média'}</span>
                  <span class="status-badge ${statusClass}">${t.status === 'Concluído' ? '✓ Concluído' : t.status}</span>
                </div>
              </div>
              <h4 style="font-size:15px;font-weight:700;color:#0f172a;">${t.title}</h4>
              <p style="font-size:13px;color:#475569;margin-top:4px;">${t.description}</p>
              ${dlInfo.deadline || dlInfo.extendedText ? `
                <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;font-size:11.5px;">
                  ${dlInfo.deadline ? `<span style="background:#eff6ff;color:#1d4ed8;padding:3px 8px;border-radius:6px;font-weight:700;">⏱️ Prazo: ${dlInfo.deadline}</span>` : ''}
                  ${dlInfo.extendedText ? `<span style="background:#fffbeb;color:#b45309;padding:3px 8px;border-radius:6px;font-weight:700;">⏳ ${dlInfo.extendedText}</span>` : ''}
                </div>
              ` : ''}
              <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;padding-top:10px;border-top:1px solid #f1f5f9;font-size:12px;color:#64748b;gap:8px;flex-wrap:wrap;">
                <span>🏢 ${t.condoName} (${t.unit})</span>
                <div style="display:flex;align-items:center;gap:8px;">
                  ${photoCount > 0 ? `<span style="color:#1d4ed8;font-weight:700;">📷 ${photoCount} mídia(s)</span>` : ''}
                  <span>📅 ${t.date}</span>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}

function getRelatorioAvailableTypes() {
  const types = [
    { id: 'vistoria', label: '📋 Laudo de Vistoria', perm: 'relatorio' },
    { id: 'condominio', label: '🏢 Relatório do Condomínio', perm: 'condominios' },
    { id: 'moradores', label: '👥 Moradores por Condomínio', perm: 'condominos' },
    { id: 'pendencias', label: '⚠️ Pendências', perm: 'pendencias' },
    { id: 'chamados', label: '📣 Chamados', perm: 'chamados' }
  ];
  return types.filter(t => hasAdminPermission(t.perm));
}

function setRelatorioType(type) {
  AppState.relatorioType = type;
  AppState.relatorioStatusFilter = 'Todos';
  renderAll();
}

function openRelatorioDocumentModal(type) {
  AppState.relatorioType = type;

  if (type === 'condominio') {
    const visibleCondos = filterByInspectorCondos(AppState.db.condos || [], 'name');
    if (visibleCondos.length === 0) {
      showToast('Nenhum condomínio cadastrado para gerar relatório.');
      return;
    }
    const selEl = typeof document !== 'undefined' ? document.getElementById('relCondoSelect') : null;
    const chosenName = selEl ? selEl.value : AppState.relatorioCondoFilter;
    const targetCondo = visibleCondos.find(c => c.name === chosenName) || visibleCondos[0];
    exportCondoFullReport(targetCondo.id);
    return;
  }

  if (type === 'vistoria') {
    const visibleInspections = filterByInspectorCondos(AppState.db.inspections || []);
    if (visibleInspections.length === 0) {
      showToast('Nenhuma vistoria cadastrada para gerar laudo.');
      return;
    }
    const selEl = typeof document !== 'undefined' ? document.getElementById('relVistoriaSelect') : null;
    const chosenId = selEl ? selEl.value : AppState.activeInspectionId;
    if (chosenId) AppState.activeInspectionId = chosenId;
    const ins = visibleInspections.find(i => i.id === AppState.activeInspectionId) || visibleInspections[0];
    AppState.activeModal = {
      title: `Laudo de Vistoria — ${ins.condoName}`,
      maximized: true,
      isStructuredPrint: true,
      headerActions: `<button class="btn-solid-sm" onclick="exportInspectionReportPDF()">🖨️ Imprimir / Salvar PDF</button>`,
      html: buildStructuredInspectionPrintHtml(ins)
    };
    renderAll();
    return;
  }

  if (type === 'moradores') {
    const selEl = typeof document !== 'undefined' ? document.getElementById('relMoradoresCondoSelect') : null;
    if (selEl) AppState.relatorioCondoFilter = selEl.value;
    AppState.activeModal = {
      title: 'Relatório de Moradores',
      maximized: true,
      isStructuredPrint: true,
      headerActions: `<button class="btn-solid-sm" onclick="exportInspectionReportPDF()">🖨️ Imprimir / Salvar PDF</button>`,
      html: buildStructuredRelatorioPrintHtml('moradores')
    };
    renderAll();
    return;
  }

  if (type === 'pendencias') {
    const condoEl = typeof document !== 'undefined' ? document.getElementById('relPendCondoSelect') : null;
    const statusEl = typeof document !== 'undefined' ? document.getElementById('relPendStatusSelect') : null;
    if (condoEl) AppState.relatorioCondoFilter = condoEl.value;
    if (statusEl) AppState.relatorioStatusFilter = statusEl.value;
    AppState.activeModal = {
      title: 'Relatório de Pendências',
      maximized: true,
      isStructuredPrint: true,
      headerActions: `<button class="btn-solid-sm" onclick="exportInspectionReportPDF()">🖨️ Imprimir / Salvar PDF</button>`,
      html: buildStructuredRelatorioPrintHtml('pendencias')
    };
    renderAll();
    return;
  }

  if (type === 'chamados') {
    const condoEl = typeof document !== 'undefined' ? document.getElementById('relChamCondoSelect') : null;
    const statusEl = typeof document !== 'undefined' ? document.getElementById('relChamStatusSelect') : null;
    if (condoEl) AppState.relatorioCondoFilter = condoEl.value;
    if (statusEl) AppState.relatorioStatusFilter = statusEl.value;
    AppState.activeModal = {
      title: 'Relatório de Chamados',
      maximized: true,
      isStructuredPrint: true,
      headerActions: `<button class="btn-solid-sm" onclick="exportInspectionReportPDF()">🖨️ Imprimir / Salvar PDF</button>`,
      html: buildStructuredRelatorioPrintHtml('chamados')
    };
    renderAll();
  }
}

function renderAdmRelatorio() {
  const visibleCondos = filterByInspectorCondos(AppState.db.condos || [], 'name');
  const visibleInspections = filterByInspectorCondos(AppState.db.inspections || []);
  const activeIns = visibleInspections.find(i => i.id === AppState.activeInspectionId) || visibleInspections[0];
  const condoNames = ['Todos', ...visibleCondos.map(c => c.name)];
  const selectedCondo = condoNames.includes(AppState.relatorioCondoFilter) ? AppState.relatorioCondoFilter : 'Todos';

  const pendStatuses = ['Todos', 'Em análise', 'Aprovada', 'Concluída', 'Resolvida'];
  const ticketStatuses = ['Todos', 'Aberto', 'Em atendimento', 'Concluído'];

  const cards = [];

  if (hasAdminPermission('relatorio')) {
    cards.push(`
      <div class="app-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
        <div>
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">
            <div class="shortcut-icon blue" style="flex-shrink:0;">📋</div>
            <div>
              <h4 style="font-size:15.5px;font-weight:800;color:#0f172a;margin:0;">Laudo Técnico de Vistoria</h4>
              <p style="font-size:12.5px;color:#64748b;margin:2px 0 0;">Checklist completo, conformidade, fotos e pendências.</p>
            </div>
          </div>
          ${visibleInspections.length === 0 ? `
            <div style="font-size:12.5px;color:#64748b;background:#f8fafc;padding:10px;border-radius:8px;border:1px dashed #cbd5e1;">
              Nenhuma vistoria registrada ainda.
            </div>
          ` : `
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" style="font-size:12px;">Selecionar vistoria</label>
              <select id="relVistoriaSelect" class="form-control" onchange="AppState.activeInspectionId=this.value;">
                ${visibleInspections.map(v => `
                  <option value="${escapeAttr(v.id)}" ${activeIns && v.id === activeIns.id ? 'selected' : ''}>
                    ${v.condoName} · ${v.date} (${v.status})
                  </option>
                `).join('')}
              </select>
            </div>
          `}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid #f1f5f9;padding-top:12px;">
          ${visibleInspections.length === 0
            ? `<button class="btn-outline-sm" onclick="openNewInspectionModal()">+ Agendar Vistoria</button>`
            : `<button class="btn-solid-sm" style="width:100%;" onclick="openRelatorioDocumentModal('vistoria')">📄 Gerar Laudo em PDF</button>`}
        </div>
      </div>
    `);
  }

  if (hasAdminPermission('condominios')) {
    const targetCondo = visibleCondos.find(c => c.name === selectedCondo) || visibleCondos[0];
    cards.push(`
      <div class="app-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
        <div>
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">
            <div class="shortcut-icon green" style="flex-shrink:0;">🏢</div>
            <div>
              <h4 style="font-size:15.5px;font-weight:800;color:#0f172a;margin:0;">Relatório do Condomínio</h4>
              <p style="font-size:12.5px;color:#64748b;margin:2px 0 0;">Resumo completo de unidades, moradores, vistorias e chamados.</p>
            </div>
          </div>
          ${visibleCondos.length === 0 ? `
            <div style="font-size:12.5px;color:#64748b;background:#f8fafc;padding:10px;border-radius:8px;border:1px dashed #cbd5e1;">
              Nenhum condomínio cadastrado.
            </div>
          ` : `
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" style="font-size:12px;">Selecionar condomínio</label>
              <select id="relCondoSelect" class="form-control" onchange="AppState.relatorioCondoFilter=this.value;">
                ${visibleCondos.map(c => `
                  <option value="${escapeAttr(c.name)}" ${targetCondo && c.id === targetCondo.id ? 'selected' : ''}>${c.name}</option>
                `).join('')}
              </select>
            </div>
          `}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid #f1f5f9;padding-top:12px;">
          <button class="btn-solid-sm" style="width:100%;" ${visibleCondos.length === 0 ? 'disabled' : ''} onclick="openRelatorioDocumentModal('condominio')">📄 Gerar Relatório em PDF</button>
        </div>
      </div>
    `);
  }

  if (hasAdminPermission('condominos')) {
    cards.push(`
      <div class="app-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
        <div>
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">
            <div class="shortcut-icon purple" style="flex-shrink:0;">👥</div>
            <div>
              <h4 style="font-size:15.5px;font-weight:800;color:#0f172a;margin:0;">Moradores por Condomínio</h4>
              <p style="font-size:12.5px;color:#64748b;margin:2px 0 0;">Listagem organizada com unidade, CPF e e-mail dos moradores.</p>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" style="font-size:12px;">Filtrar por condomínio</label>
            <select id="relMoradoresCondoSelect" class="form-control" onchange="AppState.relatorioCondoFilter=this.value;">
              ${condoNames.map(cn => `<option value="${escapeAttr(cn)}" ${cn === selectedCondo ? 'selected' : ''}>${cn === 'Todos' ? 'Todos os condomínios' : cn}</option>`).join('')}
            </select>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid #f1f5f9;padding-top:12px;">
          <button class="btn-solid-sm" style="flex:1;" onclick="openRelatorioDocumentModal('moradores')">📄 Gerar PDF</button>
          ${typeof window !== 'undefined' && window.XLSX ? `<button class="btn-outline-sm" onclick="exportResidentsBatchExcel()">📊 Excel</button>` : ''}
        </div>
      </div>
    `);
  }

  if (hasAdminPermission('pendencias')) {
    cards.push(`
      <div class="app-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
        <div>
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">
            <div class="shortcut-icon amber" style="flex-shrink:0;">⚠️</div>
            <div>
              <h4 style="font-size:15.5px;font-weight:800;color:#0f172a;margin:0;">Relatório de Pendências</h4>
              <p style="font-size:12.5px;color:#64748b;margin:2px 0 0;">Não-conformidades e manutenções por condomínio e status.</p>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <select id="relPendCondoSelect" class="form-control" onchange="AppState.relatorioCondoFilter=this.value;">
              ${condoNames.map(cn => `<option value="${escapeAttr(cn)}" ${cn === selectedCondo ? 'selected' : ''}>${cn === 'Todos' ? 'Todos os condomínios' : cn}</option>`).join('')}
            </select>
            <select id="relPendStatusSelect" class="form-control" onchange="AppState.relatorioStatusFilter=this.value;">
              ${pendStatuses.map(st => `<option value="${escapeAttr(st)}" ${st === AppState.relatorioStatusFilter ? 'selected' : ''}>Status: ${st}</option>`).join('')}
            </select>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid #f1f5f9;padding-top:12px;">
          <button class="btn-solid-sm" style="width:100%;" onclick="openRelatorioDocumentModal('pendencias')">📄 Gerar Pendências em PDF</button>
        </div>
      </div>
    `);
  }

  if (hasAdminPermission('chamados')) {
    cards.push(`
      <div class="app-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
        <div>
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">
            <div class="shortcut-icon blue" style="flex-shrink:0;">📣</div>
            <div>
              <h4 style="font-size:15.5px;font-weight:800;color:#0f172a;margin:0;">Relatório de Chamados</h4>
              <p style="font-size:12.5px;color:#64748b;margin:2px 0 0;">Solicitações de moradores filtradas por condomínio e andamento.</p>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <select id="relChamCondoSelect" class="form-control" onchange="AppState.relatorioCondoFilter=this.value;">
              ${condoNames.map(cn => `<option value="${escapeAttr(cn)}" ${cn === selectedCondo ? 'selected' : ''}>${cn === 'Todos' ? 'Todos os condomínios' : cn}</option>`).join('')}
            </select>
            <select id="relChamStatusSelect" class="form-control" onchange="AppState.relatorioStatusFilter=this.value;">
              ${ticketStatuses.map(st => `<option value="${escapeAttr(st)}" ${st === AppState.relatorioStatusFilter ? 'selected' : ''}>Status: ${st}</option>`).join('')}
            </select>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid #f1f5f9;padding-top:12px;">
          <button class="btn-solid-sm" style="width:100%;" onclick="openRelatorioDocumentModal('chamados')">📄 Gerar Chamados em PDF</button>
        </div>
      </div>
    `);
  }

  return `
    <div class="app-card" style="margin-bottom:18px;background:linear-gradient(135deg,#eff6ff 0%,#f8fafc 100%);border-color:#bfdbfe;">
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
        <div class="shortcut-icon blue">📑</div>
        <div>
          <h4 style="font-size:16px;font-weight:800;color:#0f172a;margin:0;">Central de Exportação de Relatórios</h4>
          <p style="font-size:13px;color:#475569;margin:3px 0 0;">Escolha abaixo o relatório desejado, ajuste os filtros e clique para gerar o documento organizado em PDF.</p>
        </div>
      </div>
    </div>

    <div class="cards-grid-list">
      ${cards.join('')}
    </div>
  `;
}

function renderAdmDocumentos() {
  const tabs = ['Todos', 'Regulamentos', 'Atas'];
  const condos = AppState.db.condos || [];
  const condoFilter = AppState.admDocsCondoFilter || 'Todos';
  const docs = (AppState.db.documents || []).filter(d => {
    if (AppState.admDocsTab !== 'Todos' && d.category !== AppState.admDocsTab) return false;
    if (condoFilter !== 'Todos' && !isDocVisibleForCondo(d, condoFilter)) return false;
    return true;
  });

  return `
    <div class="section-header-row" style="margin-bottom:14px;flex-wrap:wrap;gap:10px;">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
        <div class="filter-tabs" style="margin-bottom:0;">
          ${tabs.map(t => `
            <button class="filter-pill ${AppState.admDocsTab === t ? 'active' : ''}" onclick="AppState.admDocsTab='${t}'; renderAll();">${t}</button>
          `).join('')}
        </div>
        <select class="form-control" style="max-width:240px;" onchange="AppState.admDocsCondoFilter=this.value; renderAll();">
          <option value="Todos" ${condoFilter === 'Todos' ? 'selected' : ''}>Todos os condomínios</option>
          ${condos.map(c => `<option value="${escapeAttr(c.name)}" ${condoFilter === c.name ? 'selected' : ''}>${c.name}</option>`).join('')}
        </select>
      </div>
      <button class="btn-solid-sm" onclick="openNewDocumentModal()">+ Publicar Documento</button>
    </div>

    ${docs.length === 0 ? `
      <div class="empty-state-box">
        <div class="empty-icon">📁</div>
        <h4>Nenhum documento publicado</h4>
        <p>Publique regulamentos, atas de assembleia e comunicados oficiais para os moradores visualizarem no portal.</p>
        <button class="btn-solid-sm" onclick="openNewDocumentModal()">+ Publicar Primeiro Documento</button>
      </div>
    ` : `
      <div class="cards-grid-list">
        ${docs.map(doc => {
          const targets = parseDocTargetCondos(doc);
          const isAll = targets.includes('Todos');
          const scopeLabel = isAll ? '🌐 Todos os condomínios' : `🏢 ${targets.join(', ')}`;
          return `
            <div class="app-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
              <div>
                <div class="card-row-top">
                  <span class="badge-blue">${doc.category || 'Regulamentos'}</span>
                  <span style="font-size:11.5px;color:#64748b;">${doc.updatedAt || ''}</span>
                </div>
                <div style="font-size:15px;font-weight:800;color:#0f172a;margin-top:4px;">${doc.title}</div>
                <div style="font-size:12px;font-weight:700;color:${isAll ? '#059669' : '#1d4ed8'};margin-top:4px;">${scopeLabel}</div>
                <p style="font-size:12.5px;color:#475569;margin-top:6px;line-height:1.45;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;">${doc.summary || ''}</p>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid #f1f5f9;padding-top:10px;">
                <button class="btn-outline-sm" onclick="openDocumentModal('${escapeAttr(doc.id)}')">👁️ Visualizar</button>
                <button class="btn-outline-sm" onclick="openNewDocumentModal('${escapeAttr(doc.id)}')">✏️ Editar</button>
                <button class="btn-outline-sm" style="color:#dc2626;border-color:#fecaca;" onclick="deleteDocument('${escapeAttr(doc.id)}')">🗑️ Excluir</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}

function deleteDocument(docId) {
  const doc = (AppState.db.documents || []).find(d => d.id === docId);
  if (!doc) return;
  if (typeof confirm === 'function' && !confirm(`Deseja realmente excluir o documento "${doc.title}"?`)) return;
  AppState.db.documents = (AppState.db.documents || []).filter(d => d.id !== docId);
  window.CondoData.saveDB(AppState.db);
  syncDeleteAdminRow('documents', docId);
  showToast('Documento excluído.');
  renderAll();
}

function getBaseAppUrl() {
  if (typeof window !== 'undefined' && window.location && /^https?:/.test(window.location.protocol)) {
    return `${window.location.origin}${window.location.pathname || '/'}`.replace(/\/+$/, '');
  }
  return 'https://procondominios.com.br';
}

function buildQrDataUrl(text, cellSize = 6) {
  const value = String(text || '').trim();
  if (!value) return '';
  if (typeof window !== 'undefined' && typeof window.qrcode === 'function') {
    try {
      const qr = window.qrcode(0, 'M');
      qr.addData(value);
      qr.make();
      return qr.createDataURL(cellSize, 4);
    } catch (e) {}
  }
  const px = cellSize * 40;
  return `https://api.qrserver.com/v1/create-qr-code/?size=${px}x${px}&data=${encodeURIComponent(value)}`;
}

function copyQrUrl(url) {
  if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(() => showToast('Link copiado!'));
  } else {
    showToast(url);
  }
}

function downloadQrCode(url, filename = 'qrcode-procondominios.gif') {
  const dataUrl = buildQrDataUrl(url, 8);
  if (!dataUrl || typeof document === 'undefined') return;
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  a.target = '_blank';
  document.body.appendChild(a);
  a.click();
  a.remove();
  showToast('Download do QR Code iniciado!');
}

function printQrPosterModal(title, subtitle, url) {
  const qrSrc = buildQrDataUrl(url, 8);
  const posterHtml = `
    <div style="text-align:center;padding:24px 18px;border:2px solid #0f172a;border-radius:18px;background:#ffffff;max-width:540px;margin:0 auto;">
      <div style="font-size:12px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:#2563eb;margin-bottom:6px;">ProCondominios</div>
      <h2 style="font-size:24px;font-weight:800;color:#0f172a;margin:0 0 8px;">${title}</h2>
      <p style="font-size:14px;color:#475569;margin:0 0 20px;line-height:1.5;">${subtitle}</p>
      <div style="display:inline-block;padding:16px;background:#ffffff;border:1px solid #cbd5e1;border-radius:16px;margin-bottom:18px;">
        <img src="${qrSrc}" alt="QR Code" style="width:240px;height:240px;display:block;" />
      </div>
      <div style="font-size:13px;font-weight:700;color:#0f172a;margin-bottom:4px;">Aponte a câmera do celular para acessar</div>
      <div style="font-size:11.5px;color:#64748b;word-break:break-all;">${url}</div>
    </div>
  `;
  AppState.activeModal = {
    title: `Cartaz QR Code — ${title}`,
    maximized: true,
    isStructuredPrint: true,
    headerActions: `<button class="btn-solid-sm" onclick="exportInspectionReportPDF()">🖨️ Imprimir Cartaz A4 / PDF</button>`,
    html: posterHtml
  };
  renderAll();
}

function openPlatformQrModal(dest = 'home') {
  const baseUrl = getBaseAppUrl();
  const urls = {
    home: `${baseUrl}/`,
    planos: `${baseUrl}/?secao=planos`,
    calculadora: `${baseUrl}/?secao=calculadora`,
    signup: `${baseUrl}/?portal=admin&modo=signup`,
    resident: `${baseUrl}/?portal=resident`
  };
  const titles = {
    home: 'Acesse a Plataforma ProCondominios',
    planos: 'Conheça os Planos ProCondominios',
    calculadora: 'Simule seu Plano Ideal',
    signup: 'Crie sua Conta de Síndico',
    resident: 'Portal do Condômino'
  };
  const url = urls[dest] || urls.home;
  const title = titles[dest] || titles.home;
  const qrSrc = buildQrDataUrl(url, 7);

  AppState.activeModal = {
    title: '📲 QR Code da Plataforma',
    html: `
      <div style="text-align:center;">
        <p style="font-size:13.5px;color:#475569;margin:0 0 14px;">
          Mostre este QR Code para o novo cliente escanear com a câmera do celular e acessar direto a plataforma:
        </p>
        <div style="display:inline-block;padding:14px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:16px;margin-bottom:12px;">
          <img src="${qrSrc}" alt="QR Code ProCondominios" style="width:220px;height:220px;display:block;background:#fff;border-radius:8px;" />
        </div>
        <div style="font-size:14px;font-weight:800;color:#0f172a;margin-bottom:4px;">${title}</div>
        <div style="font-size:12px;color:#64748b;word-break:break-all;margin-bottom:16px;">${url}</div>
        <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
          <button class="btn-outline-sm" onclick="copyQrUrl('${escapeAttr(url)}')">📋 Copiar Link</button>
          <button class="btn-outline-sm" onclick="downloadQrCode('${escapeAttr(url)}', 'qrcode-procondominios.gif')">⬇️ Baixar QR Code</button>
          <button class="btn-solid-sm" onclick="printQrPosterModal('${escapeAttr(title)}', 'Aponte a câmera do seu celular para acessar a plataforma ProCondominios.', '${escapeAttr(url)}')">🖨️ Imprimir Cartaz A4</button>
        </div>
      </div>
    `
  };
  renderAll();
}

function renderAdmQRCodes() {
  const baseUrl = getBaseAppUrl();
  const dest = AppState.qrSelectedCondo || 'home';
  const options = [
    { id: 'home', label: '🌐 Página Inicial (Novo Cliente)', title: 'Conheça a Plataforma ProCondominios', sub: 'Aponte a câmera do celular para conhecer a plataforma ProCondominios.', url: `${baseUrl}/` },
    { id: 'signup', label: '📝 Criar Conta de Síndico', title: 'Crie sua Conta no ProCondominios', sub: 'Escaneie para cadastrar sua conta de Síndico / Gestor.', url: `${baseUrl}/?portal=admin&modo=signup` },
    { id: 'planos', label: '💎 Planos e Assinatura', title: 'Planos ProCondominios', sub: 'Escaneie para ver os planos e valores da plataforma.', url: `${baseUrl}/?secao=planos` },
    { id: 'calculadora', label: '🧮 Calculadora de Plano', title: 'Calculadora de Plano Ideal', sub: 'Escaneie para simular condomínios, unidades e descontos.', url: `${baseUrl}/?secao=calculadora` },
    { id: 'resident', label: '🏠 Portal do Condômino', title: 'Portal do Condômino', sub: 'Escaneie para acessar comunicados, documentos, reservas e chamados.', url: `${baseUrl}/?portal=resident` }
  ];
  const current = options.find(o => o.id === dest) || options[0];
  const qrSrc = buildQrDataUrl(current.url, 7);

  return `
    <div class="app-card" style="max-width:680px;margin:0 auto;text-align:center;padding:28px 24px;">
      <span class="badge-blue" style="margin-bottom:8px;display:inline-block;">QR Code de Acesso à Plataforma</span>
      <h3 style="font-size:20px;font-weight:800;color:#0f172a;margin:4px 0 6px;">Direcionar Novo Cliente para a Plataforma</h3>
      <p style="font-size:13.5px;color:#475569;margin:0 0 18px;">
        Escolha o destino abaixo e mostre o QR Code na tela, baixe a imagem ou imprima o cartaz A4.
      </p>

      <div class="filter-tabs" style="justify-content:center;flex-wrap:wrap;gap:8px;margin-bottom:20px;">
        ${options.map(o => `
          <button class="filter-pill ${current.id === o.id ? 'active' : ''}" onclick="AppState.qrSelectedCondo='${o.id}'; renderAll();">${o.label}</button>
        `).join('')}
      </div>

      <div style="display:inline-block;padding:18px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:18px;margin-bottom:14px;">
        <img src="${qrSrc}" alt="${escapeAttr(current.title)}" style="width:230px;height:230px;display:block;background:#fff;border-radius:10px;padding:6px;" />
      </div>

      <div style="font-size:15px;font-weight:800;color:#0f172a;margin-bottom:4px;">${current.title}</div>
      <div style="font-size:12px;color:#64748b;word-break:break-all;margin-bottom:18px;">${current.url}</div>

      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
        <button class="btn-outline-sm" onclick="copyQrUrl('${escapeAttr(current.url)}')">📋 Copiar Link</button>
        <button class="btn-outline-sm" onclick="downloadQrCode('${escapeAttr(current.url)}', 'qrcode-procondominios-${current.id}.gif')">⬇️ Baixar QR Code</button>
        <button class="btn-solid-sm" onclick="printQrPosterModal('${escapeAttr(current.title)}', '${escapeAttr(current.sub)}', '${escapeAttr(current.url)}')">🖨️ Imprimir Cartaz A4</button>
      </div>
    </div>
  `;
}

/* ==========================================================================
   Modais de Criação e Detalhes (Centralizados na Tela)
   ========================================================================== */
function closeModal() {
  AppState.activeModal = null;
  renderAll();
}

function renderModal(modalObj) {
  const sheetStyle = modalObj.maximized
    ? 'max-width:96vw;width:96vw;height:90vh;max-height:90vh;display:flex;flex-direction:column;'
    : '';
  return `
    <div class="modal-backdrop" ${modalObj.noClose ? '' : 'onclick="if(event.target===this) closeModal()"'}>
      <div class="modal-sheet" style="${sheetStyle}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:16px;">
          <h3 style="font-size:17px;font-weight:800;color:#0f172a;margin:0;">${modalObj.title}</h3>
          <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
            ${modalObj.headerActions || ''}
            ${modalObj.noClose ? '' : '<button class="back-icon-btn" onclick="closeModal()">✕</button>'}
          </div>
        </div>
        ${modalObj.html}
      </div>
    </div>
  `;
}

function toggleDocAllCondos(checked) {
  const box = document.getElementById('newDocCondosBox');
  if (box) box.style.display = checked ? 'none' : 'flex';
}

function openNewDocumentModal(editId = '') {
  const existing = editId ? (AppState.db.documents || []).find(d => d.id === editId) : null;
  const condos = AppState.db.condos || [];
  const targets = existing ? parseDocTargetCondos(existing) : ['Todos'];
  const isAll = targets.includes('Todos');

  AppState.activeModal = {
    title: existing ? 'Editar Documento' : 'Publicar Documento',
    html: `
      <div class="form-group">
        <label class="form-label">Título do Documento</label>
        <input type="text" id="newDocTitle" class="form-control" value="${escapeAttr(existing?.title || '')}" placeholder="Ex: Regimento Interno / Ata de Assembleia" />
      </div>
      <div class="form-group">
        <label class="form-label">Categoria</label>
        <select id="newDocCat" class="form-control">
          <option value="Regulamentos" ${(!existing || existing.category === 'Regulamentos') ? 'selected' : ''}>Regulamentos</option>
          <option value="Atas" ${existing?.category === 'Atas' ? 'selected' : ''}>Atas</option>
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Visibilidade para Condomínios</label>
        <label style="display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:700;color:#0f172a;cursor:pointer;margin-bottom:8px;">
          <input type="checkbox" id="newDocAllCondos" ${isAll ? 'checked' : ''} onchange="toggleDocAllCondos(this.checked)" />
          <span>Todos os condomínios</span>
        </label>
        <div id="newDocCondosBox" style="display:${isAll ? 'none' : 'flex'};flex-direction:column;gap:6px;max-height:160px;overflow-y:auto;padding:10px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;">
          ${condos.length === 0 ? '<span style="font-size:12.5px;color:#64748b;">Nenhum condomínio cadastrado.</span>' : condos.map(c => `
            <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:#334155;cursor:pointer;">
              <input type="checkbox" class="newDocCondoCb" value="${escapeAttr(c.name)}" ${!isAll && targets.includes(c.name) ? 'checked' : ''} />
              <span>${c.name}</span>
            </label>
          `).join('')}
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Resumo / Conteúdo</label>
        <textarea id="newDocSummary" class="form-control" style="min-height:110px;" placeholder="Descreva o conteúdo do documento...">${existing?.summary || ''}</textarea>
      </div>
      <button class="btn-primary-blue" onclick="saveNewDocument('${escapeAttr(existing?.id || '')}')">${existing ? 'Salvar Alterações' : 'Salvar Documento'}</button>
    `
  };
  renderAll();
}

function saveNewDocument(editId = '') {
  const title = document.getElementById('newDocTitle').value.trim();
  const category = document.getElementById('newDocCat').value;
  const summary = document.getElementById('newDocSummary').value.trim() || 'Documento oficial do condomínio.';
  if (!title) {
    showToast('Informe o título do documento.');
    return;
  }

  const isAll = !!document.getElementById('newDocAllCondos')?.checked;
  let targetCondos = ['Todos'];
  if (!isAll) {
    const selected = Array.from(document.querySelectorAll('.newDocCondoCb:checked')).map(el => el.value.trim()).filter(Boolean);
    if (selected.length === 0) {
      showToast('Selecione pelo menos um condomínio ou marque "Todos os condomínios".');
      return;
    }
    targetCondos = selected;
  }

  const encodedSize = encodeDocSizeWithCondos('PDF', targetCondos);
  const existing = editId ? (AppState.db.documents || []).find(d => d.id === editId) : null;

  if (existing) {
    existing.title = title;
    existing.category = category;
    existing.size = 'PDF';
    existing.targetCondos = targetCondos;
    existing.updatedAt = todayFormatted();
    existing.summary = summary;
    window.CondoData.saveDB(AppState.db);
    syncAdminRow('documents', {
      id: existing.id,
      title: existing.title,
      category: existing.category,
      size: encodedSize,
      updated_at: existing.updatedAt,
      summary: existing.summary
    });
    closeModal();
    showToast('Documento atualizado!');
    return;
  }

  const newDoc = {
    id: 'doc-' + Date.now(),
    title,
    category,
    size: 'PDF',
    targetCondos,
    updatedAt: todayFormatted(),
    summary
  };
  AppState.db.documents.unshift(newDoc);
  window.CondoData.saveDB(AppState.db);
  syncAdminRow('documents', {
    id: newDoc.id,
    title: newDoc.title,
    category: newDoc.category,
    size: encodedSize,
    updated_at: newDoc.updatedAt,
    summary: newDoc.summary
  });
  closeModal();
  showToast('Documento publicado!');
}

function openNewSpaceModal(defaultCondo = '') {
  const condos = AppState.db.condos || [];
  AppState.activeModal = {
    title: 'Cadastrar Área Comum',
    html: `
      <div class="form-group">
        <label class="form-label">Condomínio</label>
        <select id="newSpCondo" class="form-control">
          <option value="Todos" ${!defaultCondo || defaultCondo === 'Todos' ? 'selected' : ''}>Todos os condomínios</option>
          ${condos.map(c => `<option value="${escapeAttr(c.name)}" ${c.name === defaultCondo ? 'selected' : ''}>${c.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Nome do Espaço</label>
        <input type="text" id="newSpName" class="form-control" placeholder="Ex: Salão de Festas / Churrasqueira" />
      </div>
      <div class="form-group">
        <label class="form-label">Capacidade / Horário</label>
        <input type="text" id="newSpSub" class="form-control" placeholder="Ex: Capacidade 50 pessoas" />
      </div>
      <div class="form-group">
        <label class="form-label">Taxa de Reserva</label>
        <input type="text" id="newSpFee" class="form-control" placeholder="Ex: R$ 100,00 ou Gratuito" value="Gratuito" />
      </div>
      <button class="btn-primary-blue" onclick="saveNewSpace()">Cadastrar Espaço</button>
    `
  };
  renderAll();
}

function saveNewSpace() {
  const condoName = document.getElementById('newSpCondo')?.value || 'Todos';
  const name = document.getElementById('newSpName').value.trim();
  const subtitle = document.getElementById('newSpSub').value.trim() || 'Área comum do condomínio';
  const fee = document.getElementById('newSpFee').value.trim() || 'Gratuito';
  if (!name) {
    showToast('Informe o nome do espaço.');
    return;
  }

  const newSp = {
    id: 'sp-' + Date.now(),
    condoName,
    name,
    subtitle,
    fee,
    rules: 'Respeitar as normas de horário e limpeza do condomínio.',
    reservations: []
  };
  AppState.db.spaces.push(newSp);
  window.CondoData.saveDB(AppState.db);
  syncAdminRow('spaces', {
    id: newSp.id,
    condo_name: newSp.condoName,
    name: newSp.name,
    subtitle: newSp.subtitle,
    fee: newSp.fee,
    rules: newSp.rules,
    reservations: newSp.reservations
  });
  closeModal();
  showToast(`Espaço "${name}" cadastrado!`);
}

function openNewNoticeModal() {
  AppState.activeModal = {
    title: 'Publicar Comunicado',
    html: `
      <div class="form-group">
        <label class="form-label">Título do Aviso</label>
        <input type="text" id="newNotTitle" class="form-control" placeholder="Ex: Manutenção programada dos elevadores" />
      </div>
      <div class="form-group">
        <label class="form-label">Categoria</label>
        <input type="text" id="newNotCat" class="form-control" placeholder="Ex: Manutenção / Assembleia / Aviso" value="Comunicado" />
      </div>
      <div class="form-group">
        <label class="form-label">Mensagem</label>
        <textarea id="newNotContent" class="form-control" placeholder="Escreva os detalhes do comunicado..."></textarea>
      </div>
      <button class="btn-primary-blue" onclick="saveNewNotice()">Publicar Comunicado</button>
    `
  };
  renderAll();
}

function saveNewNotice() {
  const title = document.getElementById('newNotTitle').value.trim();
  const category = document.getElementById('newNotCat').value.trim() || 'Aviso';
  const content = document.getElementById('newNotContent').value.trim();
  if (!title) {
    showToast('Informe o título do comunicado.');
    return;
  }

  const newNotice = {
    id: 'not-' + Date.now(),
    title,
    dateLabel: todayFormatted(),
    category,
    content: content || title
  };
  AppState.db.notices.unshift(newNotice);
  window.CondoData.saveDB(AppState.db);
  syncAdminRow('notices', {
    id: newNotice.id,
    title: newNotice.title,
    date_label: newNotice.dateLabel,
    category: newNotice.category,
    content: newNotice.content
  });
  closeModal();
  showToast('Comunicado publicado!');
}

function openAddChecklistItemModal(insId) {
  const ins = AppState.db.inspections.find(i => i.id === insId);
  if (!ins) return;
  const items = ins.checklist || [];
  const canApplyAll = !isInspectorUser();

  AppState.activeModal = {
    title: 'Editar / Adicionar Checklist',
    html: `
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px;margin-bottom:16px;">
        <div style="font-size:13px;font-weight:800;color:#0f172a;margin-bottom:8px;">+ Adicionar Novo Item</div>
        <div class="form-group" style="margin-bottom:8px;">
          <input type="text" id="newChkName" class="form-control" placeholder="Nome da área / item (Ex: Casa de bombas, Extintores)" />
        </div>
        <div class="form-group" style="margin-bottom:10px;">
          <input type="text" id="newChkNote" class="form-control" placeholder="Observação (opcional)" />
        </div>
        ${canApplyAll ? `
          <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:600;color:#1e40af;margin-bottom:10px;cursor:pointer;">
            <input type="checkbox" id="newChkAllCondos" />
            Adicionar este item a todos os condomínios do gestor (vistorias atuais e futuras)
          </label>
        ` : ''}
        <button type="button" class="btn-solid-sm" onclick="saveNewChecklistItem('${insId}')">+ Adicionar Item</button>
      </div>

      <div style="font-size:13px;font-weight:800;color:#0f172a;margin-bottom:8px;">Itens do Checklist Atual (${items.length})</div>
      ${items.length === 0 ? `
        <p style="font-size:12.5px;color:#64748b;margin-bottom:14px;">Nenhum item neste checklist.</p>
      ` : `
        <div style="max-height:260px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;margin-bottom:14px;padding-right:4px;">
          ${items.map((item, idx) => `
            <div style="border:1px solid #e2e8f0;border-radius:10px;padding:10px;background:#ffffff;display:flex;gap:8px;align-items:flex-start;">
              <div style="flex:1;display:flex;flex-direction:column;gap:6px;">
                <input type="text" class="form-control chk-edit-name" data-chk-id="${escapeAttr(item.id)}" value="${escapeAttr(item.name)}" placeholder="Nome do item #${idx + 1}" />
                <input type="text" class="form-control chk-edit-note" data-chk-id="${escapeAttr(item.id)}" value="${escapeAttr(item.note || '')}" placeholder="Observação (opcional)" style="font-size:12px;" />
              </div>
              <button type="button" class="btn-outline-sm" style="color:#dc2626;border-color:#fecaca;padding:8px 10px;flex-shrink:0;" onclick="deleteChecklistItemInModal('${insId}', '${escapeAttr(item.id)}')" title="Excluir item">
                🗑️
              </button>
            </div>
          `).join('')}
        </div>
      `}

      <div style="display:flex;gap:10px;justify-content:flex-end;">
        <button type="button" class="btn-outline-sm" onclick="closeModal()">Fechar</button>
        ${items.length > 0 ? `<button type="button" class="btn-primary-blue" onclick="saveChecklistEdits('${insId}')">Salvar Alterações</button>` : ''}
      </div>
    `
  };
  renderAll();
}

function saveNewChecklistItem(insId) {
  const ins = AppState.db.inspections.find(i => i.id === insId);
  const name = document.getElementById('newChkName')?.value.trim() || '';
  const note = document.getElementById('newChkNote')?.value.trim() || '';
  const applyAll = Boolean(document.getElementById('newChkAllCondos')?.checked);
  if (!ins || !name) {
    showToast('Informe o nome do item do checklist.');
    return;
  }

  const makeItem = (suffix = '') => ({
    id: 'chk-' + Date.now() + suffix,
    name,
    category: 'Geral',
    checked: false,
    rating: 'Bom',
    note
  });

  if (applyAll && !isInspectorUser()) {
    if (!Array.isArray(AppState.db.globalChecklistItems)) AppState.db.globalChecklistItems = [];
    if (!AppState.db.globalChecklistItems.some(g => String(g.name || '').trim().toLowerCase() === name.toLowerCase())) {
      AppState.db.globalChecklistItems.push({ name, note });
    }
    let updatedCount = 0;
    (AppState.db.inspections || []).forEach((targetIns, idx) => {
      if (!Array.isArray(targetIns.checklist)) targetIns.checklist = [];
      const exists = targetIns.checklist.some(c => String(c.name || '').trim().toLowerCase() === name.toLowerCase());
      if (!exists) {
        targetIns.checklist.push(makeItem('-' + idx));
        syncInspectionCloud(targetIns);
        updatedCount++;
      }
    });
    window.CondoData.saveDB(AppState.db);
    showToast(`Item adicionado a todos os condomínios (${updatedCount} vistoria(s) atualizada(s))!`);
  } else {
    ins.checklist.push(makeItem());
    window.CondoData.saveDB(AppState.db);
    syncInspectionCloud(ins);
    showToast('Item adicionado ao checklist!');
  }

  openAddChecklistItemModal(insId);
}

function deleteChecklistItemInModal(insId, chkId) {
  const ins = AppState.db.inspections.find(i => i.id === insId);
  if (!ins) return;
  ins.checklist = (ins.checklist || []).filter(c => c.id !== chkId);
  window.CondoData.saveDB(AppState.db);
  syncInspectionCloud(ins);
  showToast('Item removido do checklist.');
  openAddChecklistItemModal(insId);
}

function saveChecklistEdits(insId) {
  const ins = AppState.db.inspections.find(i => i.id === insId);
  if (!ins) return;
  const nameInputs = Array.from(document.querySelectorAll('.chk-edit-name'));
  const noteInputs = Array.from(document.querySelectorAll('.chk-edit-note'));
  const noteMap = {};
  noteInputs.forEach(inp => {
    noteMap[inp.getAttribute('data-chk-id')] = inp.value.trim();
  });

  nameInputs.forEach(inp => {
    const id = inp.getAttribute('data-chk-id');
    const val = inp.value.trim();
    const item = (ins.checklist || []).find(c => c.id === id);
    if (item && val) {
      item.name = val;
      item.note = noteMap[id] || '';
    }
  });

  window.CondoData.saveDB(AppState.db);
  syncInspectionCloud(ins);
  closeModal();
  showToast('Checklist atualizado com sucesso!');
}

function handleVistoriaPhotoFile(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    const img = new Image();
    img.onload = function() {
      const maxDim = 800;
      let w = img.width;
      let h = img.height;
      if (w > maxDim || h > maxDim) {
        if (w > h) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      const compressed = canvas.toDataURL('image/jpeg', 0.75);
      AppState.draftVistoriaPhotoData = compressed;

      const preview = document.getElementById('phPreviewImg');
      const placeholder = document.getElementById('phUploadPlaceholder');
      if (preview) {
        preview.src = compressed;
        preview.style.display = 'block';
      }
      if (placeholder) {
        placeholder.style.display = 'none';
      }
      showToast('Foto carregada!');
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function openAddVistoriaPhotoModal(insId) {
  AppState.draftVistoriaPhotoData = null;
  AppState.activeModal = {
    title: 'Registrar Foto na Vistoria',
    html: `
      <div class="form-group">
        <label class="form-label">Selecionar Foto</label>
        <div class="photo-upload-dropzone" onclick="document.getElementById('phFileInput').click()">
          <div id="phUploadPlaceholder">
            <div style="color:#64748b;margin-bottom:6px;">${Icons.camera}</div>
            <div style="font-size:13.5px;font-weight:600;color:#334155;">Clique para escolher ou tirar uma foto</div>
            <div style="font-size:12px;color:#94a3b8;margin-top:2px;">JPG, PNG ou WebP</div>
          </div>
          <img id="phPreviewImg" src="" alt="Pré-visualização" style="display:none;max-width:100%;max-height:180px;border-radius:10px;margin:0 auto;object-fit:cover;" />
        </div>
        <input type="file" id="phFileInput" accept="image/*" style="display:none;" onchange="handleVistoriaPhotoFile(event)" />
      </div>
      <div class="form-group">
        <label class="form-label">Ambiente / Local</label>
        <input type="text" id="phAreaInput" class="form-control" placeholder="Ex: Garagem / Elevador / Fachada" />
      </div>
      <div class="form-group">
        <label class="form-label">Legenda da Foto</label>
        <input type="text" id="phCaptionInput" class="form-control" placeholder="Ex: Pintura concluída ou infiltração no teto" />
      </div>
      <div class="form-group">
        <label class="form-label">Classificação</label>
        <select id="phTagInput" class="form-control">
          <option value="Conforme">Conforme</option>
          <option value="Pendência">Pendência / Irregularidade</option>
        </select>
      </div>
      <button class="btn-primary-blue" onclick="saveVistoriaPhoto('${insId}')">Salvar Registro Fotográfico</button>
    `
  };
  renderAll();
}

function saveVistoriaPhoto(insId) {
  const ins = AppState.db.inspections.find(i => i.id === insId);
  if (!ins) return;
  const area = document.getElementById('phAreaInput').value.trim() || 'Área Comum';
  const caption = document.getElementById('phCaptionInput').value.trim() || 'Registro fotográfico';
  const tag = document.getElementById('phTagInput').value;
  const imageData = AppState.draftVistoriaPhotoData || null;

  ins.photos.unshift({
    id: 'ph-' + Date.now(),
    area,
    caption,
    date: todayFormatted() + ' ' + new Date().toTimeString().slice(0, 5),
    tag,
    imageData
  });

  if (tag === 'Pendência') {
    createPendingRecord({
      title: `${area}: ${caption}`,
      subtitle: `Irregularidade registrada por foto na vistoria (${ins.type})`,
      condoName: ins.condoName,
      priority: 'Média',
      origin: `Vistoria ${ins.date} (Foto)`
    });
  }

  AppState.draftVistoriaPhotoData = null;
  window.CondoData.saveDB(AppState.db);
  syncInspectionCloud(ins);
  closeModal();
  showToast(tag === 'Pendência' ? 'Foto salva e pendência registrada!' : 'Foto registrada na vistoria!');
}

function openNewPendingModal(defaultCondo = '') {
  const hasCondos = AppState.db.condos.length > 0;
  AppState.activeModal = {
    title: 'Registrar Nova Pendência',
    html: `
      <div class="form-group">
        <label class="form-label">Problema / Item</label>
        <input type="text" id="pendTitleInput" class="form-control" placeholder="Ex: Vazamento casa de máquinas" />
      </div>
      <div class="form-group">
        <label class="form-label">Descrição / Providência</label>
        <input type="text" id="pendSubInput" class="form-control" placeholder="Ex: Acionar empresa de manutenção" />
      </div>
      <div class="form-group">
        <label class="form-label">Condomínio</label>
        ${hasCondos ? `
          <select id="pendCondoInput" class="form-control">
            ${AppState.db.condos.map(c => `<option value="${c.name}" ${c.name === defaultCondo ? 'selected' : ''}>${c.name}</option>`).join('')}
          </select>
        ` : `
          <input type="text" id="pendCondoInput" class="form-control" value="${defaultCondo}" placeholder="Nome do condomínio" />
        `}
      </div>
      <div class="form-group">
        <label class="form-label">Prioridade</label>
        <select id="pendPrioInput" class="form-control">
          <option value="Urgente">Urgente</option>
          <option value="Média" selected>Média</option>
          <option value="Baixa">Baixa</option>
        </select>
      </div>
      <button class="btn-primary-blue" onclick="saveManualPending()">Salvar Pendência</button>
    `
  };
  renderAll();
}

function saveManualPending() {
  const title = document.getElementById('pendTitleInput').value.trim();
  const subtitle = document.getElementById('pendSubInput').value.trim() || 'Aguardando manutenção';
  const condoName = document.getElementById('pendCondoInput').value.trim() || 'Condomínio';
  const priority = document.getElementById('pendPrioInput').value;
  if (!title) {
    showToast('Informe o título da pendência.');
    return;
  }

  createPendingRecord({
    title,
    subtitle,
    condoName,
    priority,
    origin: 'Cadastro manual / Vistoria'
  });
  window.CondoData.saveDB(AppState.db);
  closeModal();
  showToast('Pendência registrada!');
}

function openTicketPhotoZoomModal(side, ticketId, idx) {
  const t = AppState.db.tickets.find(x => x.id === ticketId);
  const p = t && Array.isArray(t.photos) ? t.photos[idx] : null;
  if (!p || !p.imageData) return;

  AppState.activeModal = {
    title: `${t.id} — ${p.caption || 'Mídia anexada'}`,
    html: `
      <div style="text-align:center;margin-bottom:14px;">
        <img src="${p.imageData}" alt="${p.caption || 'Foto do chamado'}" style="max-width:100%;max-height:65vh;border-radius:12px;border:1px solid #e2e8f0;object-fit:contain;" />
      </div>
      <button class="btn-primary-blue" onclick="openTicketModal('${side}', '${ticketId}')">← Voltar ao chamado</button>
    `
  };
  renderAll();
}

function openTicketModal(side, ticketId) {
  const t = AppState.db.tickets.find(x => x.id === ticketId);
  if (!t) return;

  const isAdmin = side === 'admin' || AppState.viewMode === 'admin';
  const photos = Array.isArray(t.photos) ? t.photos : [];
  const dlInfo = getTicketDeadlineInfo(t);
  const prio = t.priority || 'Média';
  const prioClass = (prio === 'Urgente' || prio === 'Alta') ? 'overdue' : prio === 'Baixa' ? 'info' : 'open';

  AppState.activeModal = {
    title: `${t.id} — ${t.title}`,
    html: `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
          ${isAdmin ? `<span class="status-badge ${prioClass}">Prioridade: ${prio}</span>` : `<span class="status-badge info">Chamado</span>`}
        </div>
        <span class="status-badge ${t.status === 'Concluído' ? 'paid' : t.status === 'Em andamento' ? 'open' : 'info'}">${t.status}</span>
      </div>
      <p style="font-size:13.5px;color:#334155;line-height:1.5;margin-bottom:12px;">${t.description}</p>
      <div style="font-size:12px;color:#64748b;margin-bottom:14px;">
        <div>🏢 <strong>Condomínio:</strong> ${t.condoName} (${t.unit})</div>
        <div>👤 <strong>Solicitante:</strong> ${t.author} · ${t.date}</div>
        ${dlInfo.deadline ? `<div style="margin-top:4px;color:#1d4ed8;font-weight:700;">⏱️ Prazo de conclusão: ${dlInfo.deadline}</div>` : ''}
        ${dlInfo.extendedText ? `<div style="margin-top:4px;color:#b45309;font-weight:700;">⏳ ${dlInfo.extendedText}</div>` : ''}
      </div>

      ${photos.length > 0 ? `
        <h5 style="font-size:12.5px;font-weight:700;color:#0f172a;margin-bottom:8px;">Mídias Anexadas (${photos.length})</h5>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px;margin-bottom:14px;">
          ${photos.map((p, idx) => p.imageData ? `
            <div onclick="openTicketPhotoZoomModal('${side}', '${t.id}', ${idx})" style="cursor:pointer;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;background:#f8fafc;" title="Clique para ampliar">
              <img src="${p.imageData}" alt="${p.caption || 'Mídia'}" style="width:100%;height:96px;object-fit:cover;display:block;" />
              <div style="padding:5px 8px;font-size:11px;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">🔍 ${p.caption || 'Ampliar'}</div>
            </div>
          ` : `
            <div style="border:1px solid #e2e8f0;border-radius:10px;padding:10px;font-size:12px;color:#475569;background:#f8fafc;">
              📷 ${p.caption || 'Foto anexada'}
            </div>
          `).join('')}
        </div>
      ` : ''}

      <h5 style="font-size:12.5px;font-weight:700;color:#0f172a;margin-bottom:6px;">Histórico de Atendimento</h5>
      <div style="background:#f8fafc;border-radius:8px;padding:10px;margin-bottom:14px;max-height:130px;overflow-y:auto;">
        ${(t.history || []).map(h => `
          <div style="font-size:12px;margin-bottom:6px;padding-bottom:6px;border-bottom:1px solid #e2e8f0;">
            <strong style="color:#1d4ed8;">${h.date}:</strong> ${h.text}
          </div>
        `).join('')}
      </div>

      ${isAdmin ? `
        <div style="border-top:1px solid #e2e8f0;padding-top:12px;margin-bottom:12px;">
          <label class="form-label">Classificar Prioridade e Definir Prazo (oculta prioridade ao morador)</label>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
            <select id="ticketPrioSelect" class="form-control">
              ${['Baixa', 'Média', 'Alta', 'Urgente'].map(p => `<option value="${p}" ${p === prio ? 'selected' : ''}>Prioridade: ${p}</option>`).join('')}
            </select>
            <input type="text" id="ticketDeadlineInput" class="form-control" value="${escapeAttr(dlInfo.deadline || '24h para a conclusão')}" placeholder="Ex: 24h para a conclusão" />
          </div>
          <button class="btn-primary-blue" style="margin-bottom:12px;" onclick="classifyAndSetTicketDeadline('${t.id}')">
            ✓ Salvar Classificação / Prazo (Em andamento)
          </button>

          <label class="form-label">Atualizar Status do Chamado</label>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <button class="btn-outline-sm" onclick="updateTicketStatus('${t.id}', 'Em andamento')">🔧 Em andamento</button>
            <button class="btn-solid-sm" style="background:#059669;" onclick="updateTicketStatus('${t.id}', 'Concluído')">✓ Concluir Chamado</button>
          </div>
        </div>
      ` : ''}
    `
  };
  renderAll();
}

function syncTicketRowCloud(t) {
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

function classifyAndSetTicketDeadline(ticketId) {
  const t = AppState.db.tickets.find(x => x.id === ticketId);
  if (!t) return;
  const newPrio = document.getElementById('ticketPrioSelect')?.value || 'Média';
  const deadline = document.getElementById('ticketDeadlineInput')?.value.trim() || '24h para a conclusão';

  t.priority = newPrio;
  t.deadline = deadline;
  if (t.status === 'Aberto') {
    t.status = 'Em andamento';
  }
  if (!Array.isArray(t.history)) t.history = [];
  t.history.push({
    date: todayFormatted(),
    text: `Chamado classificado pela gestão e colocado em andamento. Prazo definido: ${deadline}.`
  });

  if (t.linkedPendingId) {
    const p = AppState.db.pendings.find(x => x.id === t.linkedPendingId);
    if (p) {
      p.priority = (newPrio === 'Urgente' || newPrio === 'Alta') ? 'Urgente' : newPrio;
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
  }

  window.CondoData.saveDB(AppState.db);
  syncTicketRowCloud(t);
  showToast(`Chamado ${t.id} classificado (${newPrio}) e em andamento!`);
  openTicketModal('admin', t.id);
}

function updateTicketStatus(ticketId, newStatus) {
  const t = AppState.db.tickets.find(x => x.id === ticketId);
  if (!t) return;
  t.status = newStatus;
  if (!Array.isArray(t.history)) t.history = [];
  t.history.push({
    date: todayFormatted(),
    text: `Status alterado pelo Gestor para "${newStatus}".`
  });

  syncTicketRowCloud(t);

  if (t.linkedPendingId) {
    const p = AppState.db.pendings.find(x => x.id === t.linkedPendingId);
    if (p) {
      p.status = newStatus === 'Concluído' ? 'Resolvida' : 'Em análise';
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
  }

  window.CondoData.saveDB(AppState.db);
  closeModal();
  showToast(`Chamado ${t.id} atualizado para "${newStatus}"!`);
}

function syncPendingRowCloud(p) {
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

function getPendingPhotos(p, linkedTicket) {
  const photos = [];
  if (Array.isArray(p?.photos)) photos.push(...p.photos);
  if (Array.isArray(linkedTicket?.photos)) photos.push(...linkedTicket.photos);
  const originMatch = String(p?.origin || '').match(/\((ins-[^)]+)\)/i);
  if (originMatch) {
    const ins = (AppState.db.inspections || []).find(i => i.id === originMatch[1]);
    if (ins) {
      (ins.checklist || []).forEach(chk => {
        if (Array.isArray(chk.photos) && String(p?.title || '').toLowerCase().includes(String(chk.label || '').toLowerCase())) {
          photos.push(...chk.photos);
        }
      });
      if (photos.length === 0 && Array.isArray(ins.photos)) {
        photos.push(...ins.photos);
      }
    }
  }
  return photos;
}

function getAvailableEmergencyContactsForCondo(condoName) {
  const all = AppState.db.emergencyContacts || [];
  const target = String(condoName || '').trim().toLowerCase();
  const filtered = all.filter(c => {
    const cCondo = String(c.condoName || '').trim().toLowerCase();
    return !cCondo || cCondo === 'todos' || cCondo === target;
  });
  return filtered.length > 0 ? filtered : all;
}

async function copyImageDataToClipboard(imageData) {
  if (!imageData || typeof navigator === 'undefined' || !navigator.clipboard || typeof ClipboardItem === 'undefined') {
    return false;
  }
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = imageData;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const pngBlob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!pngBlob) return false;
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
    return true;
  } catch (e) {
    return false;
  }
}

async function copyPendingPhoto(pendId, idx) {
  const p = (AppState.db.pendings || []).find(x => x.id === pendId);
  if (!p) return;
  const linkedTicket = p.linkedTicketId ? (AppState.db.tickets || []).find(t => t.id === p.linkedTicketId) : null;
  const photos = getPendingPhotos(p, linkedTicket);
  const ph = photos[idx];
  if (!ph || !ph.imageData) return;
  const ok = await copyImageDataToClipboard(ph.imageData);
  showToast(ok ? 'Imagem copiada! Cole (Ctrl+V) no WhatsApp.' : 'Não foi possível copiar automaticamente. Use o botão Baixar.');
}

async function ensurePendingPhotoUrls(photos, linkedTicket) {
  const urls = [];
  let updatedTicket = false;
  if (window.CondoCloud && window.CondoCloud.isCloudEnabled && window.CondoCloud.isCloudEnabled() && typeof window.CondoCloud.uploadPhotoCloud === 'function') {
    for (const ph of photos) {
      if (!ph) continue;
      if (ph.imageUrl && /^https?:\/\//i.test(ph.imageUrl)) {
        urls.push(ph.imageUrl);
        continue;
      }
      if (ph.imageData && /^https?:\/\//i.test(ph.imageData)) {
        urls.push(ph.imageData);
        continue;
      }
      if (ph.imageData) {
        const uploadedUrl = await window.CondoCloud.uploadPhotoCloud(ph.imageData, 'pendencias');
        if (uploadedUrl) {
          ph.imageUrl = uploadedUrl;
          urls.push(uploadedUrl);
          updatedTicket = true;
        }
      }
    }
    if (updatedTicket) {
      window.CondoData.saveDB(AppState.db);
      if (linkedTicket) syncTicketRowCloud(linkedTicket);
    }
  } else {
    photos.forEach(ph => {
      if (ph?.imageUrl && /^https?:\/\//i.test(ph.imageUrl)) urls.push(ph.imageUrl);
      else if (ph?.imageData && /^https?:\/\//i.test(ph.imageData)) urls.push(ph.imageData);
    });
  }
  return urls;
}

async function dispatchPendingWhatsApp(pendId) {
  const p = (AppState.db.pendings || []).find(x => x.id === pendId);
  if (!p) return;
  const contactId = document.getElementById('pendEmergencyContactSelect')?.value || '';
  const contact = (AppState.db.emergencyContacts || []).find(c => c.id === contactId);
  if (!contact) {
    showToast('Selecione um contato de emergência primeiro.');
    return;
  }
  const waPhone = formatWhatsAppPhone(contact.phone);
  if (!waPhone) {
    showToast('Telefone/WhatsApp do contato inválido.');
    return;
  }

  const linkedTicket = p.linkedTicketId ? (AppState.db.tickets || []).find(t => t.id === p.linkedTicketId) : null;
  const dlInfo = linkedTicket ? getTicketDeadlineInfo(linkedTicket) : { deadline: p.deadline || '', extendedText: p.extendedText || '' };
  const photos = getPendingPhotos(p, linkedTicket);
  const unitText = linkedTicket?.unit || p.unit || 'Área Comum / Geral';
  const deadlineParts = [];
  if (dlInfo.deadline) deadlineParts.push(dlInfo.deadline);
  if (dlInfo.extendedText) deadlineParts.push(dlInfo.extendedText);
  const deadlineText = deadlineParts.length > 0 ? deadlineParts.join(' · ') : 'A definir';

  const needsUpload = photos.some(ph => ph && ph.imageData && !/^https?:\/\//i.test(ph.imageData) && !ph.imageUrl) &&
    window.CondoCloud && window.CondoCloud.isCloudEnabled && window.CondoCloud.isCloudEnabled() && typeof window.CondoCloud.uploadPhotoCloud === 'function';

  let waWin = null;
  if (needsUpload && typeof window !== 'undefined' && typeof window.open === 'function') {
    waWin = window.open('about:blank', '_blank');
  }

  const photoUrls = await ensurePendingPhotoUrls(photos, linkedTicket);

  const lines = [
    `*DIRECIONAMENTO DE PENDÊNCIA*`,
    `*Edifício:* ${p.condoName || 'Condomínio'}`,
    `*Unidade:* ${unitText}`,
    `*Pendência:* ${p.title || '-'}`,
    `*Resumo:* ${p.subtitle || '-'}`,
    `*Prioridade:* ${p.priority || 'Média'}`,
    `*Prazo:* ${deadlineText}`
  ];
  if (photoUrls.length > 0) {
    lines.push(`*Foto(s):*`);
    photoUrls.slice(0, 5).forEach(u => lines.push(u));
  }

  const msg = lines.join('\n');
  const url = `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`;

  if (waWin) {
    waWin.location.href = url;
  } else if (typeof window !== 'undefined' && typeof window.open === 'function') {
    window.open(url, '_blank', 'noopener');
  }

  const photosWithData = photos.filter(ph => ph && ph.imageData);
  if (photoUrls.length > 0) {
    showToast(`Direcionando pendência com ${photoUrls.length} foto(s) para ${contact.name}!`);
  } else if (photosWithData.length > 0) {
    copyImageDataToClipboard(photosWithData[0].imageData).then(copied => {
      showToast(copied
        ? `WhatsApp aberto! Foto copiada — cole na conversa para enviar a imagem.`
        : `WhatsApp aberto para ${contact.name}! Baixe a foto abaixo para anexar.`
      );
    });
  } else {
    showToast(`Direcionando pendência para ${contact.name} no WhatsApp!`);
  }
  return url;
}

function openPendingDetailModal(pendId) {
  const p = AppState.db.pendings.find(x => x.id === pendId);
  if (!p) return;
  const availableCondos = filterByInspectorCondos(AppState.db.condos, 'name');
  const condoOptions = Array.from(new Set([
    ...availableCondos.map(c => c.name).filter(Boolean),
    p.condoName
  ].filter(Boolean)));
  const linkedTicket = p.linkedTicketId ? (AppState.db.tickets || []).find(t => t.id === p.linkedTicketId) : null;
  const dlInfo = linkedTicket ? getTicketDeadlineInfo(linkedTicket) : { deadline: p.deadline || '', extendedText: p.extendedText || '' };
  const photos = getPendingPhotos(p, linkedTicket);
  const emergencyContacts = getAvailableEmergencyContactsForCondo(p.condoName);

  AppState.activeModal = {
    title: `Editar Pendência: ${p.title}`,
    html: `
      <div style="font-size:12px;color:#64748b;margin-bottom:12px;">
        Origem: <strong>${p.origin || 'Manual'}</strong> · Registrada em <strong>${p.date || todayFormatted().slice(0, 5)}</strong>
        ${linkedTicket?.unit ? ` · Unidade: <strong>${linkedTicket.unit}</strong>` : ''}
      </div>

      ${dlInfo.deadline || dlInfo.extendedText ? `
        <div style="margin-bottom:12px;display:flex;flex-wrap:wrap;gap:6px;font-size:12px;">
          ${dlInfo.deadline ? `<span style="background:#eff6ff;color:#1d4ed8;padding:4px 10px;border-radius:6px;font-weight:700;">⏱️ Prazo: ${dlInfo.deadline}</span>` : ''}
          ${dlInfo.extendedText ? `<span style="background:#fffbeb;color:#b45309;padding:4px 10px;border-radius:6px;font-weight:700;">⏳ ${dlInfo.extendedText}</span>` : ''}
        </div>
      ` : ''}

      <div class="form-group">
        <label class="form-label">Problema / Item</label>
        <input type="text" id="pendEditTitle" class="form-control" value="${escapeAttr(p.title || '')}" />
      </div>

      <div class="form-group">
        <label class="form-label">Descrição / Providência</label>
        <textarea id="pendEditSubtitle" class="form-control" rows="3">${p.subtitle || ''}</textarea>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:14px;">
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Condomínio</label>
          ${condoOptions.length > 0 ? `
            <select id="pendEditCondo" class="form-control">
              ${condoOptions.map(cName => `<option value="${escapeAttr(cName)}" ${cName === p.condoName ? 'selected' : ''}>${cName}</option>`).join('')}
            </select>
          ` : `
            <input type="text" id="pendEditCondo" class="form-control" value="${escapeAttr(p.condoName || '')}" />
          `}
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Prioridade</label>
          <select id="pendEditPriority" class="form-control">
            ${['Urgente', 'Média', 'Baixa'].map(pr => `<option value="${pr}" ${p.priority === pr ? 'selected' : ''}>${pr}</option>`).join('')}
          </select>
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Status</label>
          <select id="pendEditStatus" class="form-control">
            ${['Em análise', 'Resolvida'].map(st => `<option value="${st}" ${p.status === st ? 'selected' : ''}>${st === 'Em análise' ? 'Em aberto' : 'Resolvida'}</option>`).join('')}
          </select>
        </div>
      </div>

      ${photos.length > 0 ? `
        <div style="margin-bottom:14px;">
          <label class="form-label">📷 Registro Fotográfico (${photos.length}) — clique em Copiar e cole (Ctrl+V) no WhatsApp</label>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px;">
            ${photos.map((ph, idx) => ph.imageData ? `
              <div style="border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;background:#f8fafc;">
                <img src="${ph.imageData}" alt="${escapeAttr(ph.caption || 'Foto')}" style="width:100%;height:74px;object-fit:cover;display:block;" />
                <div style="display:flex;gap:4px;padding:4px;">
                  <button type="button" class="btn-outline-sm" style="flex:1;padding:2px 4px;font-size:10.5px;" onclick="copyPendingPhoto('${p.id}', ${idx})">📋 Copiar</button>
                  <a href="${ph.imageData}" download="${escapeAttr(ph.caption || `pendencia_${idx + 1}.jpg`)}" class="btn-outline-sm" style="padding:2px 6px;font-size:10.5px;text-decoration:none;">⬇️</a>
                </div>
              </div>
            ` : `
              <div style="border:1px solid #e2e8f0;border-radius:8px;padding:8px;font-size:11px;color:#475569;background:#f8fafc;">📷 ${ph.caption || 'Foto'}</div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <div style="border-top:1px solid #e2e8f0;padding-top:12px;margin-bottom:14px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:12px;">
        <label class="form-label" style="color:#166534;">📲 Direcionar Pendência (WhatsApp)</label>
        ${emergencyContacts.length === 0 ? `
          <p style="font-size:12px;color:#475569;margin:0;">
            Nenhum contato de emergência cadastrado. ${!isInspectorUser() ? `<button type="button" class="btn-outline-sm" style="margin-left:6px;padding:3px 8px;font-size:11px;" onclick="closeModal(); navigateAdmin('adm-emergencia');">+ Cadastrar Contato</button>` : 'Solicite ao Gestor o cadastro na aba Contato de Emergência.'}
          </p>
        ` : `
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <select id="pendEmergencyContactSelect" class="form-control" style="flex:1;min-width:200px;">
              ${emergencyContacts.map(c => `<option value="${c.id}">${c.name} (${c.category || 'Geral'}) — ${c.phone}</option>`).join('')}
            </select>
            <button type="button" class="btn-solid-sm" style="background:#16a34a;" onclick="dispatchPendingWhatsApp('${p.id}')">📲 Direcionar Pendência</button>
          </div>
        `}
      </div>

      ${p.status !== 'Resolvida' ? `
        <div style="border-top:1px solid #e2e8f0;padding-top:12px;margin-bottom:14px;">
          <label class="form-label">Prorrogar Prazo ${linkedTicket ? '(exibido ao morador no chamado)' : '(opcional)'}</label>
          <div style="display:flex;gap:8px;align-items:center;">
            <input type="number" id="pendingExtendAmount" class="form-control" value="24" min="1" style="max-width:90px;" />
            <select id="pendingExtendUnit" class="form-control" style="max-width:120px;">
              <option value="horas">horas</option>
              <option value="dias">dias</option>
            </select>
            <button class="btn-outline-sm" onclick="extendPendingDeadline('${p.id}')">⏳ Prorrogar Prazo</button>
          </div>
        </div>
      ` : ''}

      <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end;">
        <button class="btn-outline-sm" onclick="closeModal()">Fechar</button>
        <button class="btn-primary-blue" style="width:auto;" onclick="savePendingEdit('${p.id}')">💾 Salvar Alterações</button>
        ${p.status !== 'Resolvida' ? `<button class="btn-solid-sm" style="background:#059669;" onclick="resolvePendingItem('${p.id}')">✓ Marcar Resolvida</button>` : ''}
      </div>
    `
  };
  renderAll();
}

function savePendingEdit(pendId) {
  const p = AppState.db.pendings.find(x => x.id === pendId);
  if (!p) return;
  const title = document.getElementById('pendEditTitle')?.value.trim() || '';
  if (!title) {
    showToast('Informe o título da pendência.');
    return;
  }
  const subtitle = document.getElementById('pendEditSubtitle')?.value.trim() || 'Aguardando manutenção';
  const condoName = document.getElementById('pendEditCondo')?.value.trim() || p.condoName || 'Condomínio';
  const priority = document.getElementById('pendEditPriority')?.value || p.priority || 'Média';
  const status = document.getElementById('pendEditStatus')?.value || p.status || 'Em análise';

  p.title = title;
  p.subtitle = subtitle;
  p.condoName = condoName;
  p.priority = priority;
  p.status = status;

  if (p.linkedTicketId) {
    const t = AppState.db.tickets.find(x => x.id === p.linkedTicketId);
    if (t) {
      if (!Array.isArray(t.history)) t.history = [];
      if (status === 'Resolvida' && t.status !== 'Concluído') {
        t.status = 'Concluído';
        t.history.push({ date: todayFormatted(), text: 'Pendência resolvida pela equipe de gestão.' });
      } else if (status !== 'Resolvida' && t.status === 'Concluído') {
        t.status = 'Em andamento';
        t.history.push({ date: todayFormatted(), text: 'Pendência reaberta pela equipe de gestão.' });
      }
      syncTicketRowCloud(t);
    }
  }

  window.CondoData.saveDB(AppState.db);
  syncPendingRowCloud(p);
  closeModal();
  showToast('Pendência atualizada com sucesso!');
}

function extendPendingDeadline(pendId) {
  const p = AppState.db.pendings.find(x => x.id === pendId);
  if (!p) return;
  const amount = Math.max(1, Number(document.getElementById('pendingExtendAmount')?.value || 24));
  const unit = document.getElementById('pendingExtendUnit')?.value || 'horas';
  const extMsg = `Prazo prorrogado em ${amount} ${unit}`;

  p.extendedText = extMsg;
  if (p.linkedTicketId) {
    const t = AppState.db.tickets.find(x => x.id === p.linkedTicketId);
    if (t) {
      t.extendedText = extMsg;
      if (t.status === 'Aberto') t.status = 'Em andamento';
      if (!Array.isArray(t.history)) t.history = [];
      t.history.push({
        date: todayFormatted(),
        text: `${extMsg}.`
      });
      syncTicketRowCloud(t);
    }
  }

  window.CondoData.saveDB(AppState.db);
  syncPendingRowCloud(p);
  showToast(extMsg);
  openPendingDetailModal(p.id);
}

function resolvePendingItem(pendId) {
  const p = AppState.db.pendings.find(x => x.id === pendId);
  if (p) {
    p.status = 'Resolvida';
    if (p.linkedTicketId) {
      const t = AppState.db.tickets.find(x => x.id === p.linkedTicketId);
      if (t) {
        t.status = 'Concluído';
        if (!Array.isArray(t.history)) t.history = [];
        t.history.push({ date: todayFormatted(), text: 'Pendência resolvida pela equipe de gestão.' });
        syncTicketRowCloud(t);
      }
    }
    window.CondoData.saveDB(AppState.db);
    syncPendingRowCloud(p);
  }
  closeModal();
  showToast('Pendência marcada como resolvida!');
}

function openDocumentModal(docId, isMaximized = false) {
  const doc = AppState.db.documents.find(d => d.id === docId);
  if (!doc) return;
  const contentStyle = isMaximized
    ? 'background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:18px;font-size:15px;color:#1e293b;line-height:1.7;margin-bottom:16px;white-space:pre-wrap;overflow-y:auto;flex:1;'
    : 'background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;font-size:13.5px;color:#334155;line-height:1.6;margin-bottom:16px;white-space:pre-wrap;max-height:50vh;overflow-y:auto;';
  AppState.activeModal = {
    title: doc.title,
    maximized: isMaximized,
    headerActions: `
      <button class="btn-outline-sm" onclick="openDocumentModal('${doc.id}', ${!isMaximized})" title="${isMaximized ? 'Restaurar tamanho' : 'Maximizar leitura'}">
        ${isMaximized ? '🗗 Restaurar' : '⛶ Maximizar'}
      </button>
    `,
    html: `
      <div style="font-size:12px;color:#64748b;margin-bottom:10px;">${doc.category} · ${doc.updatedAt}</div>
      <div style="${contentStyle}">
        ${doc.summary || ''}
      </div>
      <button class="btn-primary-blue" onclick="closeModal()">Fechar</button>
    `
  };
  renderAll();
}

function openNoticeModal(noticeId) {
  const n = AppState.db.notices.find(x => x.id === noticeId);
  if (!n) return;
  AppState.activeModal = {
    title: n.title,
    html: `
      <div style="font-size:12px;color:#2563eb;font-weight:700;margin-bottom:10px;">${n.category} · ${n.dateLabel}</div>
      <p style="font-size:14px;color:#334155;line-height:1.6;margin-bottom:18px;">${n.content}</p>
      <button class="btn-primary-blue" onclick="closeModal()">Entendi</button>
    `
  };
  renderAll();
}

function openSpaceReserveModal(spaceId, preselectedDate = '', preselectedShift = '') {
  const sp = AppState.db.spaces.find(x => x.id === spaceId);
  if (!sp) return;
  const user = AppState.db.currentUser.resident || {};
  const brDate = preselectedDate && preselectedDate.includes('-') ? preselectedDate.split('-').reverse().join('/') : preselectedDate;
  const shiftOptionsHtml = SPACE_SHIFTS.map(s => {
    const occupied = brDate ? hasShiftConflict(sp.reservations, brDate, s.id) : false;
    const selected = preselectedShift === s.id ? 'selected' : '';
    return `<option value="${s.id}" ${occupied ? 'disabled' : ''} ${selected}>${s.label}${occupied ? ' (Indisponível)' : ''}</option>`;
  }).join('');
  AppState.activeModal = {
    title: `Reservar ${sp.name}`,
    html: `
      <p style="font-size:13px;color:#475569;margin-bottom:10px;">${sp.subtitle} — Taxa: <strong>${sp.fee}</strong></p>
      <div class="form-group">
        <label class="form-label">Escolha a Data da Reserva</label>
        <input type="date" id="reserveDateInput" class="form-control" value="${escapeAttr(preselectedDate)}" onchange="openSpaceReserveModal('${sp.id}', this.value)" required />
      </div>
      <div class="form-group">
        <label class="form-label">Turno</label>
        <select id="reserveShiftSelect" class="form-control" required>
          ${shiftOptionsHtml}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Unidade</label>
        <input type="text" id="reserveUnitInput" class="form-control" value="${escapeAttr(user.unit || 'Unidade não informada')}" readonly style="background:#f1f5f9;color:#475569;cursor:not-allowed;" />
      </div>
      <div style="margin-bottom:14px;font-size:12px;color:#64748b;">
        <strong>Reservas agendadas (${(sp.reservations || []).length}):</strong>
        ${(sp.reservations || []).map(r => `<div>• ${r.date} · ${getShiftLabel(r.shift || 'Dia inteiro', true)} — ${r.unit} (${r.resident})</div>`).join('') || '<div>Nenhuma data reservada ainda.</div>'}
      </div>
      <button class="btn-primary-blue" onclick="confirmSpaceReservation('${sp.id}')">
        Confirmar Reserva
      </button>
    `
  };
  renderAll();
}

async function confirmSpaceReservation(spaceId) {
  const sp = AppState.db.spaces.find(x => x.id === spaceId);
  const dateInput = document.getElementById('reserveDateInput');
  const shiftSelect = document.getElementById('reserveShiftSelect');
  const rawDate = dateInput && dateInput.value ? dateInput.value : '';
  const shift = shiftSelect && shiftSelect.value ? shiftSelect.value : 'Dia inteiro';
  if (!rawDate) {
    showToast('Selecione uma data para a reserva.');
    return;
  }
  const formatted = rawDate.includes('-') ? rawDate.split('-').reverse().join('/') : rawDate;
  const user = AppState.db.currentUser.resident || {};
  const unitVal = user.unit || 'Unidade não informada';

  if (sp) {
    if (hasShiftConflict(sp.reservations, formatted, shift)) {
      showToast('Este turno/data já está reservado para esta área comum.');
      return;
    }
    const newReservation = {
      date: formatted,
      shift,
      unit: unitVal,
      resident: user.fullName || 'Condômino'
    };
    sp.reservations.push(newReservation);
    window.CondoData.saveDB(AppState.db);

    if (window.CondoCloud && window.CondoCloud.isCloudEnabled()) {
      const resAuth = AppState.db.session.residentAuth;
      const sb = window.CondoCloud.getSupabaseClient();
      if (resAuth && sb) {
        try {
          await sb.rpc('resident_reserve_space', {
            p_cpf: resAuth.cpf,
            p_password: resAuth.password,
            p_space_id: sp.id,
            p_reservation: newReservation
          });
        } catch (err) {
          console.error('Erro RPC resident_reserve_space:', err);
        }
      } else {
        syncAdminRow('spaces', {
          id: sp.id,
          name: sp.name,
          subtitle: sp.subtitle,
          fee: sp.fee,
          rules: sp.rules,
          reservations: sp.reservations
        });
      }
    }
  }
  closeModal();
  showToast(`Reserva de ${sp.name} confirmada para ${formatted}!`);
}

function openCondoDetailModal(condoId) {
  const c = AppState.db.condos.find(x => x.id === condoId);
  if (!c) return;
  const condoResCount = (AppState.db.residents || []).filter(r => r.condoId === c.id || r.condoName === c.name).length;
  AppState.activeModal = {
    title: c.name,
    html: `
      <p style="font-size:13px;color:#475569;margin-bottom:12px;">📍 ${c.address}</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px;font-size:13px;">
        <div style="background:#f8fafc;padding:10px;border-radius:8px;">Unidades: <strong>${c.units}</strong></div>
        <div style="background:#f8fafc;padding:10px;border-radius:8px;">Síndico: <strong>${c.syndic}</strong></div>
        <div style="background:#f8fafc;padding:10px;border-radius:8px;">Moradores: <strong>${condoResCount}</strong></div>
        <div style="background:#f8fafc;padding:10px;border-radius:8px;">Status: <strong>${c.status}</strong></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">
        <button class="btn-solid-sm" onclick="closeModal(); openNewResidentModal('${c.id}');">👥 + Morador</button>
        <button class="btn-outline-sm" onclick="closeModal(); openNewInspectionModal('${c.name}');">📋 Agendar Vistoria</button>
      </div>
      <button class="btn-solid-sm" style="background:#dc2626;width:100%;" onclick="deleteCondo('${c.id}')">Excluir Condomínio</button>
    `
  };
  renderAll();
}

function deleteCondo(condoId) {
  if (AppState.selectedCondoId === condoId) AppState.selectedCondoId = null;
  AppState.db.condos = AppState.db.condos.filter(c => c.id !== condoId);
  AppState.db.residents = (AppState.db.residents || []).filter(r => r.condoId !== condoId);
  window.CondoData.saveDB(AppState.db);
  syncDeleteAdminRow('condos', condoId);
  closeModal();
  showToast('Condomínio removido.');
}

function openNewCondoModal() {
  AppState.activeModal = {
    title: 'Cadastrar Condomínio',
    html: `
      <div class="form-group">
        <label class="form-label">Nome do Condomínio</label>
        <input type="text" id="newCondoName" class="form-control" placeholder="Ex: Ed. Solar das Flores" />
      </div>
      <div class="form-group">
        <label class="form-label">Cidade / Endereço</label>
        <input type="text" id="newCondoCity" class="form-control" placeholder="Ex: São Paulo - SP" />
      </div>
      <div class="form-group">
        <label class="form-label">Quantidade de Unidades</label>
        <input type="number" id="newCondoUnits" class="form-control" placeholder="Ex: 120" />
      </div>
      <div class="form-group">
        <label class="form-label">Síndico / Responsável</label>
        <input type="text" id="newCondoSyndic" class="form-control" placeholder="Nome do síndico" />
      </div>
      <button class="btn-primary-blue" onclick="saveNewCondo()">Salvar Condomínio</button>
    `
  };
  renderAll();
}

function saveNewCondo() {
  const limits = getAdminPlanLimits();
  if ((AppState.db.condos || []).length >= limits.maxCondos) {
    showToast(`Limite do plano ${limits.name} atingido (${limits.maxCondos} condomínios). Faça upgrade para adicionar mais.`);
    return;
  }
  const name = document.getElementById('newCondoName').value.trim();
  const city = document.getElementById('newCondoCity').value.trim() || 'Não informado';
  const units = parseInt(document.getElementById('newCondoUnits').value, 10) || 0;
  const syndic = document.getElementById('newCondoSyndic').value.trim() || 'Administração';
  if (!name) {
    showToast('Informe o nome do condomínio.');
    return;
  }

  const newCondo = {
    id: 'condo-' + Date.now(),
    name,
    city,
    address: city,
    units,
    status: 'Ativo',
    syndic,
    conformity: 100
  };
  AppState.db.condos.unshift(newCondo);
  window.CondoData.saveDB(AppState.db);
  syncAdminRow('condos', {
    id: newCondo.id,
    name: newCondo.name,
    city: newCondo.city,
    address: newCondo.address,
    units: newCondo.units,
    syndic: newCondo.syndic,
    status: newCondo.status,
    conformity: newCondo.conformity
  });
  closeModal();
  showToast(`Condomínio "${name}" cadastrado!`);
}

function openNewResidentModal(defaultCondoId = '') {
  const condos = AppState.db.condos || [];
  if (condos.length === 0) {
    showToast('Cadastre um condomínio primeiro antes de adicionar moradores.');
    openNewCondoModal();
    return;
  }

  AppState.activeModal = {
    title: 'Cadastrar Morador',
    html: `
      <div class="form-group">
        <label class="form-label">Condomínio</label>
        <select id="newResCondo" class="form-control">
          ${condos.map(c => `<option value="${c.id}" ${c.id === defaultCondoId ? 'selected' : ''}>${c.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Nome Completo do Morador</label>
        <input type="text" id="newResName" class="form-control" placeholder="Ex: Maria da Silva" />
      </div>
      <div class="form-group">
        <label class="form-label">CPF (será usado para login do morador)</label>
        <input type="text" id="newResCpf" class="form-control" placeholder="000.000.000-00" maxlength="14" oninput="formatCPFMask(this)" />
      </div>
      <div class="form-group">
        <label class="form-label">Unidade / Apartamento</label>
        <input type="text" id="newResUnit" class="form-control" placeholder="Ex: Apto. 101 - Torre A" />
      </div>
      <label style="display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;cursor:pointer;margin-bottom:14px;">
        <input type="checkbox" id="newResIsOwner" />
        <span style="font-size:13.5px;font-weight:700;color:#0f172a;">🏠 Proprietário</span>
      </label>
      <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:10px 12px;margin-bottom:14px;font-size:12px;color:#1e40af;">
        <strong>🔑 Senha Inicial Automática:</strong> Será definida automaticamente como os <strong>6 primeiros dígitos do CPF</strong>.
      </div>
      <button class="btn-primary-blue" onclick="saveNewResident()">Cadastrar Morador</button>
    `
  };
  renderAll();
}

async function saveNewResident() {
  const limits = getAdminPlanLimits();
  if ((AppState.db.residents || []).length >= limits.maxUnits) {
    showToast(`Limite do plano ${limits.name} atingido (${limits.maxUnits} unidades/moradores). Faça upgrade para cadastrar mais.`);
    return;
  }
  const condoId = document.getElementById('newResCondo')?.value || '';
  const condo = AppState.db.condos.find(c => c.id === condoId);
  const fullName = document.getElementById('newResName')?.value.trim() || '';
  const cpf = document.getElementById('newResCpf')?.value.trim() || '';
  const unit = document.getElementById('newResUnit')?.value.trim() || '';
  const email = '';
  const isOwner = Boolean(document.getElementById('newResIsOwner')?.checked);
  const cleanCpf = cpf.replace(/\D/g, '');

  if (!condo || !fullName || cleanCpf.length !== 11 || !unit) {
    showToast('Preencha condomínio, nome, CPF válido (11 dígitos) e unidade.');
    return;
  }

  const password = cleanCpf.slice(0, 6);
  if ((AppState.db.residents || []).some(r => r.cpf.replace(/\D/g, '') === cleanCpf)) {
    showToast('Já existe um morador cadastrado com este CPF.');
    return;
  }

  const newId = 'res-' + Date.now();
  if (window.CondoCloud && window.CondoCloud.isCloudEnabled() && AppState.db.currentUser.admin?.id) {
    const cloudRes = await window.CondoCloud.createResidentCloud({
      id: newId,
      condoId: condo.id,
      condoName: condo.name,
      fullName,
      cpf,
      email,
      unit,
      password
    });
    if (!cloudRes.ok) {
      showToast('Erro ao salvar morador na nuvem: ' + cloudRes.error);
      return;
    }
  }

  AppState.db.residents.unshift({
    id: newId,
    condoId: condo.id,
    condoName: condo.name,
    fullName,
    cpf,
    email,
    unit,
    password,
    isOwner,
    status: 'Ativo'
  });
  window.CondoData.saveDB(AppState.db);
  closeModal();
  showToast(`Morador "${fullName}" cadastrado!`);
}

function openResidentDetailModal(resId) {
  const r = (AppState.db.residents || []).find(x => x.id === resId);
  if (!r) return;
  AppState.activeModal = {
    title: r.fullName,
    html: `
      <div style="display:grid;gap:8px;margin-bottom:16px;font-size:13px;">
        <div style="background:#f8fafc;padding:10px;border-radius:8px;">🏢 Condomínio: <strong>${r.condoName}</strong></div>
        <div style="background:#f8fafc;padding:10px;border-radius:8px;">🔑 Unidade: <strong>${r.unit}</strong></div>
        <div style="background:#f8fafc;padding:10px;border-radius:8px;">🪪 CPF (Login): <strong>${r.cpf}</strong></div>
        <div style="background:#f8fafc;padding:10px;border-radius:8px;">🏠 Perfil: <strong>${r.isOwner ? 'Proprietário' : 'Morador / Inquilino'}</strong></div>
        ${r.email ? `<div style="background:#f8fafc;padding:10px;border-radius:8px;">✉️ E-mail: <strong>${r.email}</strong></div>` : ''}
      </div>
      <button class="btn-solid-sm" style="background:#dc2626;width:100%;" onclick="deleteResident('${r.id}')">Excluir Morador</button>
    `
  };
  renderAll();
}

function deleteResident(resId) {
  AppState.db.residents = (AppState.db.residents || []).filter(r => r.id !== resId);
  window.CondoData.saveDB(AppState.db);
  if (window.CondoCloud && window.CondoCloud.isCloudEnabled()) {
    window.CondoCloud.deleteResidentCloud(resId);
  }
  closeModal();
  showToast('Morador removido.');
}

function syncAdminRow(table, row) {
  if (AppState.impersonatingManagerId) {
    showToast('Modo Espião (somente leitura): alterações não são gravadas na conta do gestor.');
    return;
  }
  const syndicId = AppState.db.currentUser.admin?.id;
  if (!syndicId || !window.CondoCloud || !window.CondoCloud.isCloudEnabled()) return;
  window.CondoCloud.upsertRowCloud(table, { ...row, syndic_id: syndicId });
}

function syncDeleteAdminRow(table, id) {
  if (AppState.impersonatingManagerId) {
    showToast('Modo Espião (somente leitura): exclusões não são gravadas na conta do gestor.');
    return;
  }
  const syndicId = AppState.db.currentUser.admin?.id;
  if (!syndicId || !window.CondoCloud || !window.CondoCloud.isCloudEnabled()) return;
  window.CondoCloud.deleteRowCloud(table, id);
}

function openNewInspectionModal(defaultCondo = '') {
  const availableCondos = filterByInspectorCondos(AppState.db.condos, 'name');
  const hasCondos = availableCondos.length > 0;
  AppState.activeModal = {
    title: 'Agendar Nova Vistoria',
    html: `
      <div class="form-group">
        <label class="form-label">Condomínio</label>
        ${hasCondos ? `
          <select id="newInsCondo" class="form-control">
            ${availableCondos.map(c => `<option value="${c.name}" ${c.name === defaultCondo ? 'selected' : ''}>${c.name}</option>`).join('')}
          </select>
        ` : `
          <input type="text" id="newInsCondo" class="form-control" placeholder="Digite o nome do condomínio" value="${defaultCondo}" />
        `}
      </div>
      <div class="form-group">
        <label class="form-label">Tipo de Vistoria</label>
        <input type="text" id="newInsType" class="form-control" placeholder="Ex: Vistoria periódica / Elevadores / Garagem" value="Vistoria periódica" />
      </div>
      <div class="form-group">
        <label class="form-label">Data</label>
        <input type="text" id="newInsDate" class="form-control" value="${todayFormatted()}" />
      </div>
      <div class="form-group">
        <label class="form-label">Horário</label>
        <input type="time" id="newInsTime" class="form-control" value="09:00" />
      </div>
      <button class="btn-primary-blue" onclick="saveNewInspection()">Confirmar Agendamento</button>
    `
  };
  renderAll();
}

function saveNewInspection() {
  const condoName = document.getElementById('newInsCondo').value.trim() || 'Condomínio';
  const type = document.getElementById('newInsType').value.trim() || 'Vistoria periódica';
  const date = document.getElementById('newInsDate').value.trim() || todayFormatted();
  const time = document.getElementById('newInsTime').value || '09:00';

  const newIns = {
    id: 'vist-' + Date.now(),
    condoName,
    type,
    date,
    time,
    status: 'Pendente',
    inspector: AppState.db.currentUser.admin.fullName || 'Gestor',
    observations: '',
    photos: [],
    checklist: [
      { id: 'c1-' + Date.now(), name: 'Hall de entrada', category: 'Áreas comuns', checked: false, rating: 'Bom', note: '' },
      { id: 'c2-' + Date.now(), name: 'Elevadores', category: 'Áreas comuns', checked: false, rating: 'Bom', note: '' },
      { id: 'c3-' + Date.now(), name: 'Escada de emergência', category: 'Áreas comuns', checked: false, rating: 'Bom', note: '' },
      { id: 'c4-' + Date.now(), name: 'Garagens', category: 'Áreas comuns', checked: false, rating: 'Bom', note: '' },
      { id: 'c5-' + Date.now(), name: 'Salão de festas / Lazer', category: 'Áreas comuns', checked: false, rating: 'Bom', note: '' },
      ...(AppState.db.globalChecklistItems || []).map((g, idx) => ({
        id: 'cg-' + Date.now() + '-' + idx,
        name: g.name,
        category: 'Geral',
        checked: false,
        rating: 'Bom',
        note: g.note || ''
      }))
    ]
  };

  AppState.db.inspections.unshift(newIns);
  AppState.activeInspectionId = newIns.id;
  window.CondoData.saveDB(AppState.db);
  syncAdminRow('inspections', {
    id: newIns.id,
    condo_name: newIns.condoName,
    type: newIns.type,
    date: newIns.date,
    time: newIns.time,
    status: newIns.status,
    inspector: newIns.inspector,
    observations: newIns.observations,
    photos: newIns.photos,
    checklist: newIns.checklist
  });
  closeModal();
  showToast(`Vistoria em ${condoName} agendada!`);
}

function snapshotAdminTicketDraft() {
  AppState.admDraftTicket = {
    condo: document.getElementById('admTicketCondo')?.value || AppState.admDraftTicket?.condo || '',
    statusType: AppState.admDraftTicket?.statusType || 'Pendente',
    deadline: document.getElementById('admTicketDeadline')?.value ?? AppState.admDraftTicket?.deadline ?? '24h para a conclusão',
    desc: document.getElementById('admTicketDesc')?.value ?? AppState.admDraftTicket?.desc ?? '',
    prio: document.getElementById('admTicketPrio')?.value || AppState.admDraftTicket?.prio || 'Média'
  };
}

function setAdminTicketStatusType(statusType) {
  snapshotAdminTicketDraft();
  AppState.admDraftTicket.statusType = statusType;
  openAdminNewTicketModal(true);
}

function handleAdminTicketPhotoSelect(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;

  snapshotAdminTicketDraft();
  if (!Array.isArray(AppState.admDraftPhotos)) AppState.admDraftPhotos = [];
  const name = file.name.slice(0, 22);
  const reader = new FileReader();
  reader.onload = function(ev) {
    const img = new Image();
    img.onload = function() {
      const maxDim = 800;
      let w = img.width;
      let h = img.height;
      if (w > maxDim || h > maxDim) {
        if (w > h) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      AppState.admDraftPhotos.push({ caption: name, imageData: canvas.toDataURL('image/jpeg', 0.75) });
      showToast('Foto anexada!');
      openAdminNewTicketModal(true);
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

function removeAdminDraftPhoto(idx) {
  snapshotAdminTicketDraft();
  if (Array.isArray(AppState.admDraftPhotos)) {
    AppState.admDraftPhotos.splice(idx, 1);
  }
  openAdminNewTicketModal(true);
}

function openAdminNewTicketModal(keepDraft = false) {
  if (!keepDraft) {
    AppState.admDraftTicket = { statusType: 'Pendente', deadline: '24h para a conclusão' };
    AppState.admDraftPhotos = [];
  }
  const availableCondos = filterByInspectorCondos(AppState.db.condos, 'name');
  const hasCondos = availableCondos.length > 0;
  const draft = AppState.admDraftTicket || {};
  const photos = Array.isArray(AppState.admDraftPhotos) ? AppState.admDraftPhotos : [];
  const selCondo = draft.condo || availableCondos[0]?.name || '';
  const statusType = draft.statusType === 'Conforme' ? 'Conforme' : 'Pendente';
  const deadlineVal = draft.deadline !== undefined ? draft.deadline : '24h para a conclusão';
  const selPrio = draft.prio || 'Média';

  AppState.activeModal = {
    title: 'Abrir Chamado / Registrar Ocorrência',
    html: `
      <div class="form-group">
        <label class="form-label">Condomínio</label>
        ${hasCondos ? `
          <select id="admTicketCondo" class="form-control" onchange="snapshotAdminTicketDraft()">
            ${availableCondos.map(c => `<option value="${escapeAttr(c.name)}" ${c.name === selCondo ? 'selected' : ''}>${c.name}</option>`).join('')}
          </select>
        ` : `
          <input type="text" id="admTicketCondo" class="form-control" placeholder="Nome do condomínio" value="${escapeAttr(selCondo)}" oninput="snapshotAdminTicketDraft()" />
        `}
      </div>

      <div class="form-group">
        <label class="form-label">Fotografias (opcional)</label>
        <div class="photo-upload-dropzone" onclick="document.getElementById('admTicketPhotoInput').click()">
          <div style="color:#64748b;margin-bottom:6px;">${Icons.camera}</div>
          <div style="font-size:13.5px;font-weight:600;color:#334155;">Clique para anexar fotos</div>
          <div style="font-size:12px;color:#94a3b8;margin-top:2px;">Selecione imagens do seu computador ou celular</div>
        </div>
        <input type="file" id="admTicketPhotoInput" accept="image/*" style="display:none;" onchange="handleAdminTicketPhotoSelect(event)" />

        ${photos.length > 0 ? `
          <div class="photo-preview-strip">
            ${photos.map((p, idx) => `
              <div class="photo-thumb-item" onclick="removeAdminDraftPhoto(${idx})" title="Clique para remover">
                📷 ${p.caption} ✕
              </div>
            `).join('')}
          </div>
        ` : ''}
      </div>

      <div class="form-group">
        <label class="form-label">Status</label>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <button
            type="button"
            onclick="setAdminTicketStatusType('Conforme')"
            style="padding:11px 12px;border-radius:10px;font-size:13.5px;font-weight:700;cursor:pointer;border:2px solid ${statusType === 'Conforme' ? '#059669' : '#cbd5e1'};background:${statusType === 'Conforme' ? '#ecfdf5' : '#ffffff'};color:${statusType === 'Conforme' ? '#059669' : '#475569'};"
          >
            ✓ Conforme (OK)
          </button>
          <button
            type="button"
            onclick="setAdminTicketStatusType('Pendente')"
            style="padding:11px 12px;border-radius:10px;font-size:13.5px;font-weight:700;cursor:pointer;border:2px solid ${statusType === 'Pendente' ? '#d97706' : '#cbd5e1'};background:${statusType === 'Pendente' ? '#fffbeb' : '#ffffff'};color:${statusType === 'Pendente' ? '#b45309' : '#475569'};"
          >
            ⚠️ Pendente
          </button>
        </div>
      </div>

      ${statusType === 'Pendente' ? `
        <div class="form-group">
          <label class="form-label">Prazo para Conclusão</label>
          <input type="text" id="admTicketDeadline" class="form-control" value="${escapeAttr(deadlineVal)}" placeholder="Ex: 24h para a conclusão / 48h / 3 dias" oninput="snapshotAdminTicketDraft()" />
        </div>
      ` : ''}

      <div class="form-group">
        <label class="form-label">Descrição Detalhada</label>
        <textarea id="admTicketDesc" class="form-control" placeholder="Descreva os detalhes e a localização exata..." oninput="snapshotAdminTicketDraft()">${draft.desc || ''}</textarea>
      </div>

      ${statusType === 'Pendente' ? `
        <div class="form-group">
          <label class="form-label">Prioridade (visível apenas para Gestor / Vistoriador)</label>
          <select id="admTicketPrio" class="form-control" onchange="snapshotAdminTicketDraft()">
            <option value="Urgente" ${selPrio === 'Urgente' ? 'selected' : ''}>Urgente</option>
            <option value="Alta" ${selPrio === 'Alta' ? 'selected' : ''}>Alta</option>
            <option value="Média" ${selPrio === 'Média' ? 'selected' : ''}>Média</option>
            <option value="Baixa" ${selPrio === 'Baixa' ? 'selected' : ''}>Baixa</option>
          </select>
        </div>
      ` : ''}

      <button class="btn-primary-blue" onclick="saveAdminNewTicket()">Registrar</button>
    `
  };
  renderAll();
}

function saveAdminNewTicket() {
  const condoName = document.getElementById('admTicketCondo')?.value.trim() || 'Condomínio';
  const statusType = AppState.admDraftTicket?.statusType === 'Conforme' ? 'Conforme' : 'Pendente';
  const deadline = statusType === 'Pendente' ? (document.getElementById('admTicketDeadline')?.value.trim() || '24h para a conclusão') : '';
  const description = document.getElementById('admTicketDesc')?.value.trim() || '';
  const priority = statusType === 'Pendente' ? (document.getElementById('admTicketPrio')?.value || 'Média') : 'Baixa';

  if (!description) {
    showToast('Informe a descrição detalhada.');
    return;
  }

  const today = todayFormatted();
  const id = `#CH-${1000 + AppState.db.tickets.length + 1}`;
  const autoTitle = statusType === 'Conforme'
    ? `Conforme — ${description.slice(0, 50)}`
    : description.slice(0, 60);

  let linkedPendingId = null;
  if (statusType === 'Pendente') {
    const pendingPriority = (priority === 'Urgente' || priority === 'Alta') ? 'Urgente' : priority;
    const newPending = createPendingRecord({
      title: autoTitle,
      subtitle: description.slice(0, 70),
      condoName,
      priority: pendingPriority,
      origin: `Chamado ${id}`
    });
    linkedPendingId = newPending.id;
    newPending.linkedTicketId = id;
  }

  const history = [
    {
      date: today,
      text: statusType === 'Conforme'
        ? 'Registro marcado como Conforme (OK) pela equipe de gestão.'
        : `Chamado registrado como Pendente pela equipe de gestão. Prazo definido: ${deadline}.`
    }
  ];

  const newTicket = {
    id,
    title: autoTitle,
    category: 'Geral',
    description,
    date: today,
    shortDate: today.slice(0, 5),
    status: statusType === 'Conforme' ? 'Concluído' : 'Em andamento',
    priority,
    deadline,
    condoName,
    unit: 'Administração',
    author: AppState.db.currentUser.admin.fullName || 'Gestor',
    visibleToResident: true,
    linkedPendingId,
    photos: [...(AppState.admDraftPhotos || [])],
    history
  };

  AppState.db.tickets.unshift(newTicket);
  AppState.admDraftTicket = {};
  AppState.admDraftPhotos = [];
  window.CondoData.saveDB(AppState.db);
  syncTicketRowCloud(newTicket);
  closeModal();
  showToast(statusType === 'Conforme' ? `Registro ${id} salvo como Conforme!` : `Chamado ${id} e pendência registrados!`);
}

function buildStructuredInspectionPrintHtml(ins) {
  if (!ins) return '<p>Nenhuma vistoria selecionada.</p>';
  const checklist = Array.isArray(ins.checklist) ? ins.checklist : [];
  const total = checklist.length;
  const checked = checklist.filter(c => c.checked).length;
  const rate = total > 0 ? Math.round((checked / total) * 100) : 100;
  const photos = Array.isArray(ins.photos) ? ins.photos : [];

  return `
    <div class="print-doc-header">
      <div>
        <div class="print-doc-brand">ProCondominios · Laudo de Vistoria Predial</div>
        <div class="print-doc-title">${ins.condoName || 'Condomínio'} — ${ins.type || 'Vistoria'}</div>
      </div>
      <div class="print-doc-meta">
        <div>Data: <strong>${ins.date || '-'}${ins.time ? ` às ${ins.time}` : ''}</strong></div>
        <div>Vistoriador: <strong>${ins.inspector || '-'}</strong></div>
        <div>Emitido em: ${todayFormatted()}</div>
      </div>
    </div>

    <div class="print-doc-kpis">
      <div class="print-doc-kpi">
        <div class="print-doc-kpi-label">Status</div>
        <div class="print-doc-kpi-val" style="font-size:13px;">${ins.status || '-'}</div>
      </div>
      <div class="print-doc-kpi">
        <div class="print-doc-kpi-label">Itens Verificados</div>
        <div class="print-doc-kpi-val">${checked} / ${total}</div>
      </div>
      <div class="print-doc-kpi">
        <div class="print-doc-kpi-label">Conformidade</div>
        <div class="print-doc-kpi-val">${rate}%</div>
      </div>
      <div class="print-doc-kpi">
        <div class="print-doc-kpi-label">Fotos Gerais</div>
        <div class="print-doc-kpi-val">${photos.length}</div>
      </div>
    </div>

    <div class="print-doc-section">
      <h3>Checklist da Vistoria</h3>
      ${checklist.length === 0 ? '<p>Nenhum item de checklist registrado.</p>' : `
        <table class="print-doc-table">
          <thead>
            <tr>
              <th style="width:32px;">#</th>
              <th>Item Inspecionado</th>
              <th style="width:120px;">Situação</th>
            </tr>
          </thead>
          <tbody>
            ${checklist.map((item, idx) => `
              <tr>
                <td>${idx + 1}</td>
                <td>
                  <strong>${item.label || '-'}</strong>
                  ${Array.isArray(item.photos) && item.photos.length > 0 ? `
                    <div class="print-doc-photos">
                      ${item.photos.map(ph => ph.imageData ? `
                        <div class="print-doc-photo-card">
                          <img src="${ph.imageData}" alt="${escapeAttr(ph.caption || 'Foto')}" />
                          <div class="print-doc-photo-cap">${ph.caption || 'Registro'}</div>
                        </div>
                      ` : '').join('')}
                    </div>
                  ` : ''}
                </td>
                <td><strong>${item.checked ? '✓ Conforme' : '⚠️ Pendente'}</strong></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `}
    </div>

    ${ins.observations ? `
      <div class="print-doc-section">
        <h3>Observações Técnicas</h3>
        <p style="white-space:pre-wrap;">${ins.observations}</p>
      </div>
    ` : ''}

    ${photos.length > 0 ? `
      <div class="print-doc-section">
        <h3>Registro Fotográfico Geral (${photos.length})</h3>
        <div class="print-doc-photos">
          ${photos.map(ph => ph.imageData ? `
            <div class="print-doc-photo-card">
              <img src="${ph.imageData}" alt="${escapeAttr(ph.caption || 'Foto')}" />
              <div class="print-doc-photo-cap">${ph.caption || 'Foto da vistoria'}</div>
            </div>
          ` : '').join('')}
        </div>
      </div>
    ` : ''}
  `;
}

function buildStructuredRelatorioPrintHtml(type) {
  const visibleCondos = filterByInspectorCondos(AppState.db.condos || [], 'name');
  const selectedCondo = AppState.relatorioCondoFilter || 'Todos';
  const selectedStatus = AppState.relatorioStatusFilter || 'Todos';

  if (type === 'moradores') {
    const residentsAll = AppState.db.residents || [];
    const targetCondo = visibleCondos.find(c => c.name === selectedCondo);
    const filtered = residentsAll.filter(r => {
      if (selectedCondo === 'Todos') {
        return visibleCondos.some(c => r.condoId === c.id || String(r.condoName || '').trim().toLowerCase() === String(c.name || '').trim().toLowerCase());
      }
      return targetCondo && (r.condoId === targetCondo.id || String(r.condoName || '').trim().toLowerCase() === String(targetCondo.name || '').trim().toLowerCase());
    });
    return `
      <div class="print-doc-header">
        <div>
          <div class="print-doc-brand">ProCondominios · Relatório Oficial</div>
          <div class="print-doc-title">Relatório de Moradores — ${selectedCondo === 'Todos' ? 'Todos os Condomínios' : selectedCondo}</div>
        </div>
        <div class="print-doc-meta">
          <div>Emitido em: <strong>${todayFormatted()}</strong></div>
          <div>Total: <strong>${filtered.length} morador(es)</strong></div>
        </div>
      </div>
      <div class="print-doc-section">
        <table class="print-doc-table">
          <thead>
            <tr><th>Nome</th><th>Condomínio</th><th>Unidade</th><th>CPF</th><th>E-mail</th></tr>
          </thead>
          <tbody>
            ${filtered.map(r => `
              <tr>
                <td><strong>${r.fullName || '-'}</strong></td>
                <td>${r.condoName || '-'}</td>
                <td>${r.unit || '-'}</td>
                <td>${r.cpf || '-'}</td>
                <td>${r.email || '-'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  if (type === 'pendencias') {
    const pendings = filterByInspectorCondos(AppState.db.pendings || []).filter(p => {
      if (selectedCondo !== 'Todos' && String(p.condoName || '').trim().toLowerCase() !== selectedCondo.toLowerCase()) return false;
      if (selectedStatus !== 'Todos' && p.status !== selectedStatus) return false;
      return true;
    });
    return `
      <div class="print-doc-header">
        <div>
          <div class="print-doc-brand">ProCondominios · Relatório Oficial</div>
          <div class="print-doc-title">Relatório de Pendências — ${selectedCondo === 'Todos' ? 'Todos os Condomínios' : selectedCondo}</div>
        </div>
        <div class="print-doc-meta">
          <div>Emitido em: <strong>${todayFormatted()}</strong></div>
          <div>Status: <strong>${selectedStatus}</strong> · Total: <strong>${pendings.length}</strong></div>
        </div>
      </div>
      <div class="print-doc-section">
        <table class="print-doc-table">
          <thead>
            <tr><th>Condomínio</th><th>Título / Descrição</th><th>Prioridade</th><th>Status</th><th>Data</th></tr>
          </thead>
          <tbody>
            ${pendings.map(p => `
              <tr>
                <td>${p.condoName || '-'}</td>
                <td><strong>${p.title}</strong><div style="font-size:11px;color:#475569;">${p.subtitle || ''}</div></td>
                <td>${p.priority || p.severity || 'Média'}</td>
                <td>${p.status || '-'}</td>
                <td>${p.date || '-'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  // chamados
  const tickets = filterByInspectorCondos(AppState.db.tickets || []).filter(t => {
    if (selectedCondo !== 'Todos' && String(t.condoName || '').trim().toLowerCase() !== selectedCondo.toLowerCase()) return false;
    if (selectedStatus !== 'Todos' && t.status !== selectedStatus) return false;
    return true;
  });
  return `
    <div class="print-doc-header">
      <div>
        <div class="print-doc-brand">ProCondominios · Relatório Oficial</div>
        <div class="print-doc-title">Relatório de Chamados — ${selectedCondo === 'Todos' ? 'Todos os Condomínios' : selectedCondo}</div>
      </div>
      <div class="print-doc-meta">
        <div>Emitido em: <strong>${todayFormatted()}</strong></div>
        <div>Status: <strong>${selectedStatus}</strong> · Total: <strong>${tickets.length}</strong></div>
      </div>
    </div>
    <div class="print-doc-section">
      <table class="print-doc-table">
        <thead>
          <tr><th>Condomínio / Unidade</th><th>Chamado</th><th>Categoria</th><th>Status</th><th>Morador</th></tr>
        </thead>
        <tbody>
          ${tickets.map(t => `
            <tr>
              <td>${t.condoName || '-'} · Unid. ${t.unit || '-'}</td>
              <td><strong>${t.title}</strong><div style="font-size:11px;color:#475569;">${t.description || ''}</div></td>
              <td>${t.category || 'Geral'}</td>
              <td>${t.status || '-'}</td>
              <td>${t.residentName || '-'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function buildPrintDocumentHtml() {
  if (AppState.activeModal && AppState.activeModal.html) {
    if (AppState.activeModal.isStructuredPrint) {
      return AppState.activeModal.html;
    }
    return `
      <div class="print-doc-header">
        <div>
          <div class="print-doc-brand">ProCondominios · Documento Oficial</div>
          <div class="print-doc-title">${AppState.activeModal.title || 'Relatório'}</div>
        </div>
        <div class="print-doc-meta">
          <div>Emitido em: <strong>${todayFormatted()}</strong></div>
        </div>
      </div>
      <div class="print-doc-body">
        ${AppState.activeModal.html}
      </div>
    `;
  }

  if (AppState.viewMode === 'admin' && AppState.adminScreen === 'adm-relatorio') {
    if (AppState.relatorioType && AppState.relatorioType !== 'vistoria') {
      return buildStructuredRelatorioPrintHtml(AppState.relatorioType);
    }
    const ins = (AppState.db.inspections || []).find(i => i.id === AppState.activeInspectionId) || (AppState.db.inspections || [])[0];
    return buildStructuredInspectionPrintHtml(ins);
  }

  if (AppState.viewMode === 'resident' && AppState.residentScreen === 'res-vistorias') {
    const ins = (AppState.db.inspections || []).find(i => i.id === AppState.activeInspectionId) || (AppState.db.inspections || [])[0];
    return buildStructuredInspectionPrintHtml(ins);
  }

  const mainEl = typeof document !== 'undefined' ? document.querySelector('.web-content-container') : null;
  const heading = AppState.viewMode === 'resident' ? getResidentPageHeading() : getAdminPageHeading();
  return `
    <div class="print-doc-header">
      <div>
        <div class="print-doc-brand">ProCondominios · Documento Oficial</div>
        <div class="print-doc-title">${heading}</div>
      </div>
      <div class="print-doc-meta">
        <div>Emitido em: <strong>${todayFormatted()}</strong></div>
      </div>
    </div>
    <div class="print-doc-body">
      ${mainEl ? mainEl.innerHTML : ''}
    </div>
  `;
}

function exportInspectionReportPDF() {
  const printRoot = typeof document !== 'undefined' ? document.getElementById('printDocumentRoot') : null;
  if (printRoot) {
    printRoot.innerHTML = buildPrintDocumentHtml();
  }
  showToast('Preparando documento organizado para impressão / PDF...');
  setTimeout(() => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  }, 250);
}

async function startSpyMode(managerId) {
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

function exitSpyMode() {
  AppState.impersonatingManagerId = null;
  AppState.impersonatingManager = null;
  try { sessionStorage.removeItem('condogest_impersonate_id'); } catch (e) {}
  AppState.db = window.CondoData.resetDB();
  window.location.href = 'gerenciamentoclientes/index.html';
}

async function refreshAdminWorkspaceCloud(skipRenderIfModal = false) {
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

async function refreshResidentWorkspaceCloud(skipRenderIfModal = false) {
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

function syncMobileBottomNavViewport() {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const docEl = document.documentElement;
  if (!docEl || !docEl.style) return;
  const vv = window.visualViewport;
  let bottomOffset = 0;
  if (vv) {
    const layoutH = docEl.clientHeight || window.innerHeight || vv.height;
    const visibleBottom = vv.height + (vv.offsetTop || 0);
    bottomOffset = Math.max(0, Math.round(layoutH - visibleBottom));
  }
  docEl.style.setProperty('--vv-bottom-offset', `${bottomOffset}px`);
}

function applyUrlParamsNavigation() {
  if (typeof window === 'undefined' || typeof URLSearchParams === 'undefined') return null;
  const params = new URLSearchParams(window.location.search || '');
  const portal = (params.get('portal') || '').trim().toLowerCase();
  const modo = (params.get('modo') || '').trim().toLowerCase();
  const secao = (params.get('secao') || '').trim().toLowerCase();
  const plano = (params.get('plano') || '').trim().toLowerCase();

  if (['resident', 'admin', 'inspector'].includes(portal) && !AppState.db.session?.isLoggedIn) {
    AppState.publicView = 'login';
    AppState.db.session.loginChoiceRole = portal;
    AppState.db.session.authMode = (portal === 'admin' && modo === 'signup') ? 'signup' : 'login';
    return null;
  }

  if (secao && !AppState.db.session?.isLoggedIn) {
    AppState.publicView = 'landing';
    return `lp-${secao}`;
  }

  if (plano && !AppState.db.session?.isLoggedIn) {
    AppState.publicView = 'landing';
    return 'lp-planos';
  }
  return null;
}

window.addEventListener('DOMContentLoaded', async () => {
  syncMobileBottomNavViewport();
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncMobileBottomNavViewport);
    window.visualViewport.addEventListener('scroll', syncMobileBottomNavViewport);
  }
  window.addEventListener('resize', syncMobileBottomNavViewport);
  window.addEventListener('orientationchange', syncMobileBottomNavViewport);

  const params = new URLSearchParams(window.location.search);
  const impersonateId = params.get('impersonate') || (() => { try { return sessionStorage.getItem('condogest_impersonate_id'); } catch (e) { return null; } })();
  if (impersonateId) {
    const ok = await startSpyMode(impersonateId);
    if (ok) {
      setInterval(() => {
        refreshAdminWorkspaceCloud(true);
      }, 20000);
      return;
    }
  }

  if (AppState.db.session && AppState.db.session.isLoggedIn && AppState.db.session.activeRole) {
    AppState.viewMode = AppState.db.session.activeRole;
  }
  const scrollTargetId = applyUrlParamsNavigation();
  renderAll();
  if (scrollTargetId && typeof scrollToLandingSection === 'function') {
    setTimeout(() => scrollToLandingSection(scrollTargetId), 120);
  }

  await Promise.all([
    refreshAdminWorkspaceCloud(false),
    refreshResidentWorkspaceCloud(false)
  ]);

  setInterval(() => {
    refreshAdminWorkspaceCloud(true);
    refreshResidentWorkspaceCloud(true);
  }, 20000);
});
