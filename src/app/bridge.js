/**
 * Bridge de handlers globais — sistema logado (núcleo).
 * Ponte de transição: o HTML gerado por template strings usa atributos inline
 * (onclick="fn()"), que só enxergam o escopo global. Cada função usada por esses
 * atributos é exposta explicitamente em window. Este módulo é importado ANTES de
 * qualquer renderAll() do respectivo ponto de entrada.
 */

import { handleSyndicSignupSubmit, handleUnifiedLoginSubmit, logoutSession, saveCloudConfigFromModal, selectLoginRole, setAuthMode, submitForcePasswordChange } from './auth.js';
import { exitSpyMode } from './cloud-sync.js';
import { deleteCondo, downloadCondoReportXLSX, exportCondoFullReport, openCondoDetailModal, openNewCondoModal, saveNewCondo } from './modules/condos.js';
import { openCondoDashboard } from './modules/dashboard.js';
import { deleteDocument, openDocumentModal, openNewDocumentModal, saveNewDocument, toggleDocAllCondos } from './modules/documents.js';
import { deleteEmergencyContact, openNewEmergencyContactModal, saveEmergencyContact } from './modules/emergency.js';
import { clearAcceptanceCanvas, completeInspection, deleteChecklistItemInModal, deleteScheduledInspection, handleChecklistItemPhotoFile, handleVistoriaPhotoFile, openAddChecklistItemModal, openAddVistoriaPhotoModal, openCompletedInspectionModal, openInspectionAcceptanceModal, openInspectionScreen, openNewInspectionModal, saveChecklistEdits, saveInspectionAcceptance, saveInspectionDraft, saveNewChecklistItem, saveNewInspection, saveVistoriaPhoto, startImmediateInspection, toggleChecklistItem, triggerChecklistItemPhoto, updateInspectionObs } from './modules/inspections.js';
import { openNewNoticeModal, openNoticeModal, saveNewNotice } from './modules/notices.js';
import { copyPendingPhoto, dispatchPendingWhatsApp, extendPendingDeadline, openNewPendingModal, openPendingDetailModal, resolvePendingFromInspectionModal, resolvePendingItem, saveManualPending, savePendingEdit } from './modules/pendings.js';
import { copyQrUrl, downloadQrCode, openPlatformQrModal, printQrPosterModal } from './modules/qrcodes.js';
import { exportInspectionReportPDF, openRelatorioDocumentModal } from './modules/reports.js';
import { applyResReportRange, changeReservationMonth, handleCalendarDayClick, handleFilePhotoSelect, openResidentInspectionAcceptanceModal, removeDraftPhoto, setResReportPreset, submitNewResidentTicket, submitResidentInspectionAcceptance, updateTicketDraftField } from './modules/resident.js';
import { clearResidentsImportPreview, deleteResident, downloadResidentsTemplateCSV, executeResidentsBatchImport, exportResidentsBatchPDF, exportResidentsBatchXLSX, handleResidentsImportFile, openNewResidentModal, openResidentDetailModal, parsePastedResidentsList, saveNewResident, setAllExportCondos, toggleExportCondoId } from './modules/residents.js';
import { cancelAdminSpaceReservation, changeAdmSpaceMonth, confirmAdminSpaceReservation, confirmSpaceReservation, deleteSpace, handleAdminSpaceDayClick, openEditSpaceModal, openNewSpaceModal, openSpaceReserveModal, saveEditedSpace, saveNewSpace } from './modules/spaces.js';
import { deleteTeamMember, openNewTeamMemberModal, resetTeamMemberPassword, saveTeamMember, toggleTeamMemberActive } from './modules/team.js';
import { classifyAndSetTicketDeadline, handleAdminTicketPhotoSelect, openAdminNewTicketModal, openTicketModal, openTicketPhotoZoomModal, removeAdminDraftPhoto, saveAdminNewTicket, setAdminTicketStatusType, snapshotAdminTicketDraft, updateTicketStatus } from './modules/tickets.js';
import { closeModal, renderAll } from './render.js';
import { clearAllData, navigateAdmin, navigateResident, toggleMobileDrawer } from './shell.js';
import { AppState } from './state.js';
import { escapeAttr } from '../utils/dom.js';
import { formatCPFMask } from '../utils/masks.js';

Object.assign(window, {
  AppState,
  applyResReportRange,
  cancelAdminSpaceReservation,
  changeAdmSpaceMonth,
  changeReservationMonth,
  classifyAndSetTicketDeadline,
  clearAcceptanceCanvas,
  clearAllData,
  clearResidentsImportPreview,
  closeModal,
  completeInspection,
  confirmAdminSpaceReservation,
  confirmSpaceReservation,
  copyPendingPhoto,
  copyQrUrl,
  deleteChecklistItemInModal,
  deleteCondo,
  deleteDocument,
  deleteEmergencyContact,
  deleteResident,
  deleteScheduledInspection,
  deleteSpace,
  deleteTeamMember,
  dispatchPendingWhatsApp,
  downloadCondoReportXLSX,
  downloadQrCode,
  downloadResidentsTemplateCSV,
  escapeAttr,
  executeResidentsBatchImport,
  exitSpyMode,
  exportCondoFullReport,
  exportInspectionReportPDF,
  exportResidentsBatchPDF,
  exportResidentsBatchXLSX,
  extendPendingDeadline,
  formatCPFMask,
  handleAdminSpaceDayClick,
  handleAdminTicketPhotoSelect,
  handleCalendarDayClick,
  handleChecklistItemPhotoFile,
  handleFilePhotoSelect,
  handleResidentsImportFile,
  handleSyndicSignupSubmit,
  handleUnifiedLoginSubmit,
  handleVistoriaPhotoFile,
  logoutSession,
  navigateAdmin,
  navigateResident,
  openAddChecklistItemModal,
  openAddVistoriaPhotoModal,
  openAdminNewTicketModal,
  openCompletedInspectionModal,
  openCondoDashboard,
  openCondoDetailModal,
  openDocumentModal,
  openEditSpaceModal,
  openInspectionAcceptanceModal,
  openInspectionScreen,
  openNewCondoModal,
  openNewDocumentModal,
  openNewEmergencyContactModal,
  openNewInspectionModal,
  openNewNoticeModal,
  openNewPendingModal,
  openNewResidentModal,
  openNewSpaceModal,
  openNewTeamMemberModal,
  openNoticeModal,
  openPendingDetailModal,
  openPlatformQrModal,
  openRelatorioDocumentModal,
  openResidentDetailModal,
  openResidentInspectionAcceptanceModal,
  openSpaceReserveModal,
  openTicketModal,
  openTicketPhotoZoomModal,
  parsePastedResidentsList,
  printQrPosterModal,
  removeAdminDraftPhoto,
  removeDraftPhoto,
  renderAll,
  resetTeamMemberPassword,
  resolvePendingFromInspectionModal,
  resolvePendingItem,
  saveAdminNewTicket,
  saveChecklistEdits,
  saveCloudConfigFromModal,
  saveEditedSpace,
  saveEmergencyContact,
  saveInspectionAcceptance,
  saveInspectionDraft,
  saveManualPending,
  saveNewChecklistItem,
  saveNewCondo,
  saveNewDocument,
  saveNewInspection,
  saveNewNotice,
  saveNewResident,
  saveNewSpace,
  savePendingEdit,
  saveTeamMember,
  saveVistoriaPhoto,
  selectLoginRole,
  setAdminTicketStatusType,
  setAllExportCondos,
  setAuthMode,
  setResReportPreset,
  snapshotAdminTicketDraft,
  startImmediateInspection,
  submitForcePasswordChange,
  submitNewResidentTicket,
  submitResidentInspectionAcceptance,
  toggleChecklistItem,
  toggleDocAllCondos,
  toggleExportCondoId,
  toggleMobileDrawer,
  toggleTeamMemberActive,
  triggerChecklistItemPhoto,
  updateInspectionObs,
  updateTicketDraftField,
  updateTicketStatus
});
