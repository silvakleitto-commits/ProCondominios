import { AppState } from './state.js';

export function applyUrlParamsNavigation() {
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
