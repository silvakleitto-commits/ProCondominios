import { refreshResidentWorkspaceCloud } from './cloud-sync.js';
import { getAdminPageHeading, getResidentAvailableSpaces, getResidentPageHeading } from './headings.js';
import { renderAdminBillingBanner } from './modules/billing.js';
import { renderAdmCondominios } from './modules/condos.js';
import { renderAdmDashboard } from './modules/dashboard.js';
import { renderAdmDocumentos } from './modules/documents.js';
import { renderAdmEmergencia } from './modules/emergency.js';
import { renderAdmAgenda, renderAdmVistoria } from './modules/inspections.js';
import { renderAdmPendencias } from './modules/pendings.js';
import { renderAdmRelatorio } from './modules/reports.js';
import { renderResidentViewport } from './modules/resident.js';
import { renderAdmCondominos } from './modules/residents.js';
import { renderAdmAreasComuns } from './modules/spaces.js';
import { renderAdmEquipe } from './modules/team.js';
import { renderAdmChamados, renderAdminNewTicketAlertCard } from './modules/tickets.js';
import { hasAdminPermission, isInspectorUser } from './permissions.js';
import { renderAll } from './render.js';
import { AppState } from './state.js';
import { todayFormatted } from '../utils/format.js';
import { escapeAttr } from '../utils/dom.js';
import { Icons } from '../utils/icons.js';
import { renderModal } from '../utils/modal.js';
import { showToast } from '../utils/toast.js';

export function switchProfileRole(role) {
  AppState.db.session.activeRole = role;
  AppState.viewMode = role;
  window.CondoData.saveDB(AppState.db);
  renderAll();
}
export function toggleMobileDrawer(open) {
  AppState.mobileDrawerOpen = typeof open === 'boolean' ? open : !AppState.mobileDrawerOpen;
  renderAll();
}
export function navigateResident(screen) {
  AppState.viewMode = 'resident';
  AppState.residentScreen = screen;
  AppState.mobileDrawerOpen = false;
  AppState.activeModal = null;
  renderAll();
  if (screen === 'res-meus-chamados' || screen === 'res-home') {
    refreshResidentWorkspaceCloud(true);
  }
}
export function navigateAdmin(screen) {
  AppState.viewMode = 'admin';
  AppState.adminScreen = screen;
  AppState.selectedCondoId = null;
  AppState.mobileDrawerOpen = false;
  AppState.activeModal = null;
  renderAll();
}
export function clearAllData() {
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
export function renderAppShell() {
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

          ${!isRes && !isInspectorUser() ? `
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
            ${!isRes && AppState.adminScreen === 'adm-dashboard' && (AppState.db.condos || []).length > 0 ? `
              <select class="topbar-condo-select" aria-label="Filtrar painel por condomínio" onchange="AppState.admDashboardCondoFilter=this.value;renderAll();">
                <option value="Todos" ${(AppState.admDashboardCondoFilter || 'Todos') === 'Todos' ? 'selected' : ''}>Todos os condomínios</option>
                ${(AppState.db.condos || []).map(c => `
                  <option value="${escapeAttr(c.name)}" ${AppState.admDashboardCondoFilter === c.name ? 'selected' : ''}>${escapeAttr(c.name)}</option>
                `).join('')}
              </select>
            ` : ''}
            ${!isRes && hasAdminPermission('agenda') ? `
              <button type="button" class="btn-solid-sm topbar-cta-btn" onclick="openNewInspectionModal()">+ Nova Vistoria</button>
            ` : ''}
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
export function renderResidentSidebarLinks() {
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
export function renderAdminSidebarLinks() {
  const s = AppState.adminScreen;
  const isInsp = isInspectorUser();
  const groups = [
    {
      label: isInsp ? 'Painel do Vistoriador' : 'Visão Geral',
      items: [
        ['adm-dashboard', Icons.home, 'Dashboard Geral', 'dashboard']
      ]
    },
    {
      label: 'Cadastros',
      items: [
        ['adm-condominios', Icons.building, 'Condomínios', 'condominios'],
        ['adm-condominos', Icons.users, 'Moradores', 'condominos'],
        ['adm-areas-comuns', Icons.calendar, 'Área Comum', 'espacos'],
        ['adm-equipe', Icons.users, 'Equipe / Vistoriadores', 'equipe']
      ]
    },
    {
      label: 'Operação e Vistorias',
      items: [
        ['adm-agenda', Icons.calendar, 'Agenda de Vistorias', 'agenda'],
        ['adm-vistoria', Icons.clipboard, 'Executar Vistoria', 'vistoria'],
        ['adm-pendencias', Icons.wrench, 'Pendências', 'pendencias'],
        ['adm-chamados', Icons.megaphone, 'Chamados de Moradores', 'chamados']
      ]
    },
    {
      label: 'Documentos e Comunicação',
      items: [
        ['adm-documentos', Icons.doc, 'Documentos', 'documentos'],
        ['adm-relatorio', Icons.doc, 'Relatórios em PDF', 'relatorio'],
        ['adm-emergencia', Icons.phone, 'Contato de Emergência', 'emergencia']
      ]
    }
  ];

  return groups.map(g => {
    const allowed = g.items.filter(([, , , perm]) => hasAdminPermission(perm));
    if (allowed.length === 0) return '';
    return `
      <div class="sidebar-section-label">${g.label}</div>
      ${allowed.map(([id, icon, label]) => `
        <button class="sidebar-link ${s === id ? 'active' : ''}" onclick="navigateAdmin('${id}')">
          <span class="sidebar-ico">${icon}</span><span>${label}</span>
        </button>
      `).join('')}
    `;
  }).join('');
}
export function renderResidentMobileNav() {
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
export function renderAdminMobileNav() {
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
export function renderAdminViewport() {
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
    default: content = renderAdmDashboard();
  }
  return banner + content;
}
