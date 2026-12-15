import { AppState } from './state.js';

export function isInspectorUser() {
  return Boolean(AppState.db.currentUser?.admin?.isInspector);
}
export function hasAdminPermission(permKey) {
  if (!isInspectorUser()) return true;
  if (['condominios', 'condominos', 'equipe', 'documentos', 'comunicados', 'espacos', 'emergencia', 'qrcodes'].includes(permKey)) {
    return false;
  }
  const perms = AppState.db.currentUser?.admin?.permissions || {};
  return perms[permKey] !== false;
}
export function getFirstAllowedAdminScreen() {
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
export function filterByInspectorCondos(list, condoField = 'condoName') {
  const arr = Array.isArray(list) ? list : [];
  if (!isInspectorUser()) return arr;
  const allowed = AppState.db.currentUser?.admin?.allowedCondos || [];
  if (allowed.includes('Todos')) return arr;
  const allowedLower = allowed.map(c => String(c || '').trim().toLowerCase()).filter(Boolean);
  if (allowedLower.length === 0) return [];
  return arr.filter(item => allowedLower.includes(String(item?.[condoField] || '').trim().toLowerCase()));
}
