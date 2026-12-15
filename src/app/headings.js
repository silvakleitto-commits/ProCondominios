import { isInspectorUser } from './permissions.js';
import { AppState } from './state.js';

export function getResidentAvailableSpaces() {
  const user = AppState.db.currentUser.resident || {};
  const userCondo = (user.condoName || '').trim().toLowerCase();
  return (AppState.db.spaces || []).filter(sp => {
    if (!sp.condoName || sp.condoName === 'Todos') return true;
    if (!userCondo) return true;
    return sp.condoName.trim().toLowerCase() === userCondo;
  });
}
export function getResidentPageHeading() {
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
export function getAdminPageHeading() {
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
