import { getFirstAllowedAdminScreen } from './permissions.js';
import { closeModal, renderAll } from './render.js';
import { AppState } from './state.js';
import { renderLandingPage } from '../landing/landing.js';
import { escapeAttr } from '../utils/dom.js';
import { getTodayLabel } from '../utils/format.js';
import { Icons } from '../utils/icons.js';
import { formatCPFFromDigits } from '../utils/masks.js';
import { showToast } from '../utils/toast.js';

/* ==========================================================================
   Autenticação e Controle de Sessão
   ========================================================================== */
export function selectLoginRole(role) {
  AppState.db.session.loginChoiceRole = role;
  if (role === 'resident') {
    AppState.db.session.authMode = 'login';
  }
  window.CondoData.saveDB(AppState.db);
  renderAll();
}
export function setAuthMode(mode) {
  AppState.db.session.authMode = mode;
  window.CondoData.saveDB(AppState.db);
  renderAll();
}
export async function handleSyndicSignupSubmit(e) {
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
function applyTeamMemberLoginCloud(cloudRes, cleanCpf, formattedCpf, password) {
  let meta = {};
  try { meta = JSON.parse(String(cloudRes.resident.unit).slice('__VISTORIADOR__:'.length)); } catch (e) {}
  if (meta.active === false) {
    showToast('Seu acesso foi desativado pelo Gestor.');
    renderAll();
    return;
  }

  const isAdminDelegate = meta.role === 'admin';
  AppState.db.condos = cloudRes.condos || [];
  AppState.db.tickets = cloudRes.tickets || [];
  AppState.db.inspections = cloudRes.inspections || [];
  AppState.db.pendings = cloudRes.pendings || [];
  AppState.db.documents = cloudRes.documents || [];
  AppState.db.spaces = cloudRes.spaces || [];
  AppState.db.notices = cloudRes.notices || [];

  if (isAdminDelegate) {
    const mapped = window.CondoCloud.mapSyndicWorkspaceRows({
      condos: [],
      residents: cloudRes.residents || [],
      boletos: [],
      tickets: [],
      inspections: [],
      pendings: [],
      documents: [],
      spaces: [],
      notices: []
    });
    AppState.db.residents = mapped.residents || [];
    AppState.db.teamMembers = mapped.teamMembers || [];
    AppState.db.boletos = cloudRes.boletos || [];
    const sp = cloudRes.syndicProfile || {};
    const fullName = cloudRes.resident.fullName || 'Administrador';
    AppState.db.currentUser.admin = {
      id: cloudRes.resident.syndic_id || cloudRes.resident.id,
      delegateId: cloudRes.resident.id,
      name: fullName.split(' ')[0],
      fullName,
      cpf: cleanCpf,
      role: 'Administrador',
      isInspector: false,
      isAdminDelegate: true,
      planId: sp.planId || 'essencial',
      maxCondominios: sp.maxCondominios ?? null,
      maxUnidades: sp.maxUnidades ?? null,
      monthlyFee: Number(sp.monthlyFee || 97),
      dueDate: sp.dueDate || '',
      billingStatus: sp.billingStatus || 'Em dia',
      paymentLink: sp.paymentLink || '',
      dateLabel: getTodayLabel()
    };
    AppState.db.session.teamAdminAuth = { cpf: formattedCpf, password };
    AppState.adminScreen = 'adm-dashboard';
  } else {
    const fullName = cloudRes.resident.fullName || 'Vistoriador';
    AppState.db.currentUser.admin = {
      id: cloudRes.resident.syndic_id || cloudRes.resident.id,
      delegateId: cloudRes.resident.id,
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
    AppState.db.session.teamAdminAuth = { cpf: formattedCpf, password, role: 'inspector' };
    AppState.adminScreen = getFirstAllowedAdminScreen();
  }

  AppState.db.session.isLoggedIn = true;
  AppState.db.session.activeRole = 'admin';
  AppState.db.session.residentAuth = null;
  AppState.viewMode = 'admin';
  window.CondoData.saveDB(AppState.db);
  showToast(`Bem-vindo, ${AppState.db.currentUser.admin.name}!`);
  renderAll();
}

export async function handleUnifiedLoginSubmit(e) {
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
        applyTeamMemberLoginCloud(cloudRes, cleanCpf, formattedCpf, password);
        return;
      }
    }

    const member = (AppState.db.teamMembers || []).find(m =>
      String(m.cpf || '').replace(/\D/g, '') === cleanCpf && String(m.password || '').trim() === password
    );
    if (!member) {
      showToast('CPF ou senha incorretos.');
      renderAll();
      return;
    }
    if (member.active === false) {
      showToast('Seu acesso foi desativado pelo Gestor.');
      renderAll();
      return;
    }

    const isAdminDelegate = member.teamRole === 'admin';
    AppState.db.currentUser.admin = isAdminDelegate ? {
      id: AppState.db.currentUser.admin?.id || 'syn-local',
      delegateId: member.id,
      name: (member.name || 'Administrador').split(' ')[0],
      fullName: member.name || 'Administrador',
      cpf: member.cpf || cleanCpf,
      role: 'Administrador',
      isInspector: false,
      isAdminDelegate: true,
      dateLabel: getTodayLabel()
    } : {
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
    AppState.db.session.teamAdminAuth = null;
    AppState.viewMode = 'admin';
    AppState.adminScreen = isAdminDelegate ? 'adm-dashboard' : getFirstAllowedAdminScreen();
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
        maxCondominios: prof.max_condominios ?? null,
        maxUnidades: prof.max_unidades ?? null,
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
      const cDigits = cpf.replace(/\D/g, '');
      applyTeamMemberLoginCloud(res, cDigits, formatCPFFromDigits(cDigits), password);
      return;
    }

    AppState.db.currentUser.resident = res.resident;
    AppState.db.condos = res.condos || [];
    AppState.db.boletos = res.boletos || [];
    AppState.db.tickets = res.tickets || [];
    AppState.db.inspections = res.inspections || [];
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
export async function logoutSession() {
  if (window.CondoCloud) {
    await window.CondoCloud.logoutCloud();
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
  AppState.db.session.teamAdminAuth = null;
  AppState.draftTicket = null;
  AppState.draftPhotos = [];
  AppState.activeModal = null;
  window.CondoData.saveDB(AppState.db);
  showToast('Você saiu da conta.');
  renderAll();
}
export function openCloudConfigModal() {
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
export function saveCloudConfigFromModal() {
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
/* ==========================================================================
   PÁGINA DE LOGIN E CADASTRO DO SÍNDICO
   ========================================================================== */
export function renderWebLoginPage() {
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
              <div class="role-emoji">🛡️</div>
              <div class="role-title">Vistoriador / Admin</div>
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
export function openPendingPaymentModal({ fullName, email, planId, invalidCodeWarning }) {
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
export function openForcePasswordChangeModal() {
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
export async function submitForcePasswordChange(source = 'modal') {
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
