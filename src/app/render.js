/**
 * Roteador de renderização. Mantém a API pública `renderAll()` usada por todo o código,
 * mas delega a renderização para:
 *  - o renderizador PÚBLICO (landing / login)  -> src/landing/entry.js (carregado sob demanda)
 *  - o renderizador do SISTEMA (logado)       -> src/app/main.js     (carregado sob demanda)
 * Não importa estaticamente nenhum dos dois, evitando dependências circulares e
 * garantindo que visitantes deslogados não baixem o núcleo do sistema.
 */
import { AppState } from './state.js';

let shellRenderer = null;
let publicRenderer = null;
let corePromise = null;
let publicPromise = null;

export function registerShellRenderer(fn) { shellRenderer = fn; }
export function registerPublicRenderer(fn) { publicRenderer = fn; }

export function loadCore() {
  if (!corePromise) corePromise = import('./main.js').then(m => m.activateCore());
  return corePromise;
}

export function loadPublic() {
  if (!publicPromise) publicPromise = import('../landing/entry.js').then(m => m.activatePublic());
  return publicPromise;
}

export function renderAll() {
  const isLoggedIn = AppState.db.session && AppState.db.session.isLoggedIn;
  if (isLoggedIn) {
    if (shellRenderer) { shellRenderer(); return; }
    loadCore().then(() => { if (shellRenderer) renderAll(); });
    return;
  }
  if (publicRenderer) { publicRenderer(); return; }
  loadPublic().then(() => { if (publicRenderer) renderAll(); });
}

export function closeModal() {
  AppState.activeModal = null;
  renderAll();
}
