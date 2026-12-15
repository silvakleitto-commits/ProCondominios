import { AppState } from '../state.js';
import { escapeAttr } from '../../utils/dom.js';

/* ==========================================================================
   VISÃO DO GESTOR / ADMINISTRADORA
   ========================================================================== */
export function getAdminPlanLimits() {
  const admin = AppState.db.currentUser?.admin || {};
  const planId = admin.planId || 'essencial';
  const plans = (window.CONDOGEST_CONFIG && window.CONDOGEST_CONFIG.PLANS) || [];
  const found = plans.find(p => p.id === planId);
  const fallbackCondos = found && found.maxCondos ? found.maxCondos : 2;
  const fallbackUnits = found && found.maxUnits ? found.maxUnits : 150;

  const rawCondos = admin.maxCondominios !== undefined && admin.maxCondominios !== null
    ? Number(admin.maxCondominios)
    : fallbackCondos;
  const rawUnits = admin.maxUnidades !== undefined && admin.maxUnidades !== null
    ? Number(admin.maxUnidades)
    : fallbackUnits;

  return {
    planId,
    name: found ? found.name : (planId === 'personalizado' ? 'Personalizado' : 'Essencial'),
    maxCondos: rawCondos < 0 ? Infinity : rawCondos,
    maxUnits: rawUnits < 0 ? Infinity : rawUnits
  };
}
export function formatPlanLimitError(errMsg, fallbackMsg = 'Erro ao salvar na nuvem.') {
  const raw = String(errMsg || '');
  const limits = getAdminPlanLimits();
  if (raw.includes('LIMITE_CONDOMINIOS_ATINGIDO')) {
    const cap = Number.isFinite(limits.maxCondos) ? ` (${limits.maxCondos})` : '';
    return `Limite de condomínios do plano ${limits.name}${cap} atingido. Faça upgrade ou solicite ampliação ao suporte.`;
  }
  if (raw.includes('LIMITE_UNIDADES_ATINGIDO')) {
    const cap = Number.isFinite(limits.maxUnits) ? ` (${limits.maxUnits})` : '';
    return `Limite de unidades/moradores do plano ${limits.name}${cap} atingido. Faça upgrade ou solicite ampliação ao suporte.`;
  }
  return raw ? `${fallbackMsg} ${raw}` : fallbackMsg;
}
export function renderAdminBillingBanner() {
  let spyBanner = '';
  if (AppState.impersonatingManagerId && AppState.impersonatingManager) {
    const m = AppState.impersonatingManager;
    spyBanner = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:10px 14px;margin-bottom:12px;border-radius:10px;background:#312e81;color:#fff;font-size:13px;box-shadow:0 4px 12px rgba(49,46,129,.25);">
        <div>
          <strong>👁️ MODO ESPIÃO / SUPORTE (Somente Leitura)</strong> — Visualizando toda a plataforma como <strong>${escapeAttr(m.full_name || m.email)}</strong> (${escapeAttr(m.email || '')})
        </div>
        <button class="btn-outline-sm" style="background:#fff;color:#312e81;border:none;font-weight:700;" onclick="exitSpyMode()">← Voltar ao Gerenciamento de Clientes</button>
      </div>
    `;
  }

  const admin = AppState.db.currentUser?.admin;
  if (!admin || admin.isInspector || !admin.dueDate || AppState.billingBannerDismissed) return spyBanner;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(String(admin.dueDate).slice(0, 10) + 'T00:00:00');
  if (Number.isNaN(due.getTime())) return spyBanner;
  const days = Math.round((due - today) / (1000 * 60 * 60 * 24));
  const isTrial = admin.billingStatus === 'Trial';

  if (!isTrial && days > 3 && admin.billingStatus !== 'Em débito') return spyBanner;

  const dueBr = String(admin.dueDate).slice(0, 10).split('-').reverse().join('/');
  const waNum = (window.CONDOGEST_CONFIG && window.CONDOGEST_CONFIG.WHATSAPP_NUMBER) || '5555992076676';
  const payUrl = admin.paymentLink || `https://wa.me/${waNum}?text=${encodeURIComponent(`Olá! Quero regularizar/renovar meu plano ${getAdminPlanLimits().name} no ProCondomínios (${admin.email || admin.fullName}).`)}`;
  const isUrgent = days <= 0 || admin.billingStatus === 'Em débito';
  const bg = isUrgent ? '#fef2f2' : isTrial ? '#eff6ff' : '#fffbeb';
  const border = isUrgent ? '#fecaca' : isTrial ? '#bfdbfe' : '#fde68a';
  const color = isUrgent ? '#991b1b' : isTrial ? '#1e40af' : '#92400e';

  const msg = isUrgent
    ? `⚠️ Sua assinatura (${getAdminPlanLimits().name}) ${days < 0 ? `venceu há ${Math.abs(days)} dia(s)` : 'vence hoje'} (${dueBr}). Regularize para evitar a suspensão automática.`
    : isTrial
      ? `🧪 Período de Teste (${getAdminPlanLimits().name}): restam ${days} dia(s) (até ${dueBr}).`
      : `⏳ Aviso de vencimento: seu plano ${getAdminPlanLimits().name} vence em ${days} dia(s) (${dueBr}).`;

  return spyBanner + `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:10px 14px;margin-bottom:14px;border-radius:10px;background:${bg};border:1px solid ${border};color:${color};font-size:13px;">
      <div style="font-weight:600;">${msg}</div>
      <div style="display:flex;align-items:center;gap:8px;">
        <a href="${escapeAttr(payUrl)}" target="_blank" rel="noopener" class="btn-solid-sm" style="background:${isUrgent ? '#dc2626' : '#2563eb'};text-decoration:none;">💳 Regularizar Agora</a>
        <button class="btn-outline-sm" onclick="AppState.billingBannerDismissed=true;renderAll();">Ocultar</button>
      </div>
    </div>
  `;
}
