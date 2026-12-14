/**
 * Bridge de handlers globais — Landing Page + Login (bundle público).
 * Ponte de transição: o HTML gerado por template strings usa atributos inline
 * (onclick="fn()"), que só enxergam o escopo global. Cada função usada por esses
 * atributos é exposta explicitamente em window. Este módulo é importado ANTES de
 * qualquer renderAll() do respectivo ponto de entrada.
 */

import { handleSyndicSignupSubmit, handleUnifiedLoginSubmit, logoutSession, saveCloudConfigFromModal, selectLoginRole, setAuthMode, submitForcePasswordChange } from '../app/auth.js';
import { closeModal, renderAll } from '../app/render.js';
import { AppState } from '../app/state.js';
import { backToLandingPage, hireCalculatedPlanOnWhatsApp, openPortalFromLanding, scrollToLandingSection, selectPlanForWhatsApp, setLandingCalcBilling, setLandingTourTab, submitLandingChecklistLead, submitLandingQuoteForm, toggleLandingBilling, updateLandingCalculator } from './landing.js';
import { escapeAttr } from '../utils/dom.js';
import { formatCPFMask } from '../utils/masks.js';

Object.assign(window, {
  AppState,
  backToLandingPage,
  closeModal,
  escapeAttr,
  formatCPFMask,
  handleSyndicSignupSubmit,
  handleUnifiedLoginSubmit,
  hireCalculatedPlanOnWhatsApp,
  logoutSession,
  openPortalFromLanding,
  renderAll,
  saveCloudConfigFromModal,
  scrollToLandingSection,
  selectLoginRole,
  selectPlanForWhatsApp,
  setAuthMode,
  setLandingCalcBilling,
  setLandingTourTab,
  submitForcePasswordChange,
  submitLandingChecklistLead,
  submitLandingQuoteForm,
  toggleLandingBilling,
  updateLandingCalculator
});
