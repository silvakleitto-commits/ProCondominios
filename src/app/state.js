import { loadDB } from '../data/condo-data.js';

/**
 * ProCondominios - Sistema Web de Gestão Condominial
 * Layout de Site Normal (Sem moldura de celular), com:
 * 1) Portal de Login Inicial (Escolha Gestor ou Inquilino)
 * 2) Menu Lateral + Topo + Área de Conteúdo Responsiva
 * 3) Banco de Dados Limpo para preenchimento manual nos testes locais
 */

export const AppState = {
  db: loadDB(),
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
  admDashboardCondoFilter: 'Todos',
  admDashboardFeedTab: 'chamados',
  qrCustomLabel: '',
  qrCustomUrl: '',
  qrSelectedCondo: 'Todos',

  authLoading: false,
  publicView: 'landing', // 'landing' | 'login'
  draftPhotos: [],
  mobileDrawerOpen: false,
  activeModal: null
};
