/**
 * Ponto de entrada do bundle PÚBLICO: Landing Page + Login/Cadastro.
 * Não importa nada de src/app/modules/ nem de src/app/main.js (núcleo logado).
 */
import './bridge.js';
import { AppState } from '../app/state.js';
import { renderAll, registerPublicRenderer } from '../app/render.js';
import { renderLandingPage, scrollToLandingSection } from './landing.js';
import { renderWebLoginPage } from '../app/auth.js';
import { applyUrlParamsNavigation } from '../app/url-nav.js';
import { renderModal } from '../utils/modal.js';

function renderPublic() {
  const root = document.getElementById('appRoot');
  const showLanding = AppState.publicView !== 'login';
  root.innerHTML = `
      ${showLanding ? renderLandingPage() : renderWebLoginPage()}
      ${AppState.activeModal ? renderModal(AppState.activeModal) : ''}
    `;
}

let activated = false;
export async function activatePublic() {
  if (activated) return;
  activated = true;
  registerPublicRenderer(renderPublic);
}

export async function bootPublic() {
  await activatePublic();
  if (AppState.db.session && AppState.db.session.isLoggedIn && AppState.db.session.activeRole) {
    AppState.viewMode = AppState.db.session.activeRole;
  }
  const scrollTargetId = applyUrlParamsNavigation();
  renderAll();
  if (scrollTargetId) {
    setTimeout(() => scrollToLandingSection(scrollTargetId), 120);
  }
}
