/**
 * Ponto de entrada do NÚCLEO do sistema (área logada). Carregado via import() dinâmico
 * somente quando há sessão ativa, ?impersonate= ou após um login bem-sucedido.
 */
import './bridge.js';
import { AppState } from './state.js';
import { renderAll, registerShellRenderer } from './render.js';
import { renderAppShell } from './shell.js';
import {
  startSpyMode,
  refreshAdminWorkspaceCloud,
  refreshResidentWorkspaceCloud
} from './cloud-sync.js';
import { applyUrlParamsNavigation } from './url-nav.js';
import { loadScript, VENDOR_URLS } from '../utils/vendor.js';

let activation = null;
let refreshTimer = null;

function startBackgroundRefresh() {
  if (refreshTimer) return;
  refreshTimer = setInterval(() => {
    refreshAdminWorkspaceCloud(true);
    // No modo espião apenas o workspace do gestor é atualizado (comportamento original).
    if (!AppState.impersonatingManagerId) refreshResidentWorkspaceCloud(true);
  }, 20000);
}

/** Idempotente: registra o renderizador logado imediatamente e carrega libs opcionais em paralelo. */
export function activateCore() {
  if (!activation) {
    registerShellRenderer(renderAppShell);
    startBackgroundRefresh();
    activation = Promise.all([
      loadScript(VENDOR_URLS.xlsx),
      loadScript(VENDOR_URLS.qrcode)
    ]).then(() => {
      if (!AppState.activeModal && ['adm-qrcodes', 'adm-condominos', 'adm-relatorio'].includes(AppState.adminScreen)) {
        renderAll();
      }
    }).catch(e => {
      console.warn('[ProCondominios] biblioteca opcional indisponível:', e);
    });
  }
  return Promise.resolve();
}

/** Inicialização quando o carregamento da página já encontra sessão (ou ?impersonate=). */
export async function bootCore(impersonateId) {
  await activateCore();

  if (impersonateId) {
    const ok = await startSpyMode(impersonateId);
    if (ok) return;
  }

  if (AppState.db.session && AppState.db.session.isLoggedIn && AppState.db.session.activeRole) {
    AppState.viewMode = AppState.db.session.activeRole;
  }
  const scrollTargetId = applyUrlParamsNavigation();
  renderAll();
  if (scrollTargetId) {
    import('../landing/landing.js').then(m => setTimeout(() => m.scrollToLandingSection(scrollTargetId), 120));
  }

  await Promise.all([
    refreshAdminWorkspaceCloud(false),
    refreshResidentWorkspaceCloud(false)
  ]);
}
