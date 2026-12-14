/**
 * Bootstrap da aplicação (único <script type="module"> do index.html).
 *  - Sem sessão ativa  -> carrega apenas o bundle público (Landing + Login).
 *  - Com sessão ativa ou ?impersonate= -> importa dinamicamente o núcleo (src/app/main.js).
 * Após um login bem-sucedido, renderAll() (src/app/render.js) carrega o núcleo sob demanda.
 */
import { AppState } from './app/state.js';
import { syncMobileBottomNavViewport } from './utils/viewport.js';

syncMobileBottomNavViewport();
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', syncMobileBottomNavViewport);
  window.visualViewport.addEventListener('scroll', syncMobileBottomNavViewport);
}
window.addEventListener('resize', syncMobileBottomNavViewport);
window.addEventListener('orientationchange', syncMobileBottomNavViewport);

const params = new URLSearchParams(window.location.search);
const impersonateId = params.get('impersonate') || (() => {
  try { return sessionStorage.getItem('condogest_impersonate_id'); } catch (e) { return null; }
})();

const hasActiveSession = Boolean(AppState.db.session && AppState.db.session.isLoggedIn) || Boolean(impersonateId);

if (hasActiveSession) {
  const core = await import('./app/main.js');
  await core.bootCore(impersonateId);
} else {
  const pub = await import('./landing/entry.js');
  await pub.bootPublic();
}
