/**
 * ProCondomínios · Painel Super Admin (/gerenciamentoclientes)
 * Controle de adimplência de gestores, Trial, limites de plano, bloqueio em cascata,
 * régua automática D-3/D+0/D+5 WhatsApp, Webhook de pagamento e Modo Suporte.
 */

const State = {
  sb: null,
  session: null,
  loading: false,
  tab: 'clientes', // 'clientes' | 'codigos' | 'whatsapp' | 'qrcodes' | 'historico'
  qrTab: 'home',
  qrPosterModal: null,
  filter: 'todos', // 'todos' | 'trial' | 'em_dia' | 'vence_breve' | 'debito' | 'pausados'
  search: '',
  managers: [],
  settings: {
    whatsapp_provider: 'evolution',
    whatsapp_api_url: '',
    whatsapp_api_token: '',
    whatsapp_instance: '',
    notify_days_before: 3,
    auto_pause_overdue_days: 5,
    trial_days: 14,
    default_payment_link: '',
    webhook_secret: 'pc_wh_troque_esta_chave',
    msg_template_due_soon: 'Olá {nome}! Seu plano *{plano}* no ProCondomínios (R$ {valor}) vence em {dias} dia(s) ({vencimento}). Pague pelo link: {link_pagamento}',
    msg_template_overdue: 'Olá {nome}! Constatamos pendência no plano *{plano}* (R$ {valor}, vencimento {vencimento}). Regularize em {link_pagamento} para evitar ou reativar a suspensão em cascata da sua equipe e moradores.'
  },
  logs: [],
  inviteCodes: [],
  modal: null,
  supportModal: null,
  passwordResetModal: null,
  toast: ''
};

function getSb() {
  if (!State.sb) {
    const cfg = window.CONDOGEST_CONFIG || {};
    State.sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  }
  return State.sb;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(msg) {
  State.toast = msg;
  render();
  setTimeout(() => {
    if (State.toast === msg) {
      State.toast = '';
      render();
    }
  }, 4500);
}

function daysUntil(isoDate) {
  if (!isoDate) return 999;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(String(isoDate).slice(0, 10) + 'T00:00:00');
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

function formatBrDate(isoDate) {
  if (!isoDate) return '-';
  const parts = String(isoDate).slice(0, 10).split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : isoDate;
}

function getPlanConfig(planId) {
  const plans = (window.CONDOGEST_CONFIG && window.CONDOGEST_CONFIG.PLANS) || [];
  return plans.find(p => p.id === planId) || { id: planId || 'essencial', name: planId || 'Essencial', maxCondos: 2, maxUnits: 150 };
}

function getManagerEffectiveLimits(m) {
  const pCfg = getPlanConfig(m.planId);
  const rawCondos = m.maxCondominios !== undefined && m.maxCondominios !== null
    ? Number(m.maxCondominios)
    : (pCfg.maxCondos > 9999 ? -1 : pCfg.maxCondos);
  const rawUnits = m.maxUnidades !== undefined && m.maxUnidades !== null
    ? Number(m.maxUnidades)
    : (pCfg.maxUnits > 9999 ? -1 : pCfg.maxUnits);
  return {
    maxCondos: rawCondos,
    maxUnits: rawUnits,
    condosUnlimited: rawCondos < 0,
    unitsUnlimited: rawUnits < 0
  };
}

function onEditPlanChange(planId) {
  const cEl = document.getElementById('editMaxCondos');
  const uEl = document.getElementById('editMaxUnits');
  if (!cEl || !uEl) return;
  if (planId === 'administradora') {
    cEl.value = '-1';
    uEl.value = '-1';
  } else if (planId === 'profissional') {
    cEl.value = '8';
    uEl.value = '600';
  } else if (planId === 'essencial') {
    cEl.value = '2';
    uEl.value = '150';
  }
}

function getPlanLabel(planId) {
  return getPlanConfig(planId).name;
}

function getManagerCategory(m) {
  const days = daysUntil(m.dueDate);
  const notifyDays = Number(State.settings?.notify_days_before ?? 3);
  if (m.billingStatus === 'Aguardando Pagamento') return 'aguardando';
  if (m.accessPaused) return 'pausados';
  if (m.billingStatus === 'Em débito' || days < 0) return 'debito';
  if (m.billingStatus === 'Trial') return 'trial';
  if (days <= notifyDays) return 'vence_breve';
  return 'em_dia';
}

function buildWhatsAppMessage(m, type = 'auto') {
  const days = daysUntil(m.dueDate);
  const isOverdue = type === 'overdue' || (type === 'auto' && days < 0);
  const tpl = isOverdue
    ? (State.settings.msg_template_overdue || '')
    : (State.settings.msg_template_due_soon || '');
  const payLink = (m.paymentLink || State.settings.default_payment_link || 'https://procondominios.com.br').trim();

  return tpl
    .replace(/\{nome\}/g, m.fullName || 'Gestor')
    .replace(/\{plano\}/g, getPlanLabel(m.planId))
    .replace(/\{valor\}/g, Number(m.monthlyFee || 0).toFixed(2).replace('.', ','))
    .replace(/\{vencimento\}/g, formatBrDate(m.dueDate))
    .replace(/\{dias\}/g, String(Math.max(0, days)))
    .replace(/\{link_pagamento\}/g, payLink);
}

function cleanPhoneBR(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.startsWith('55') ? digits : '55' + digits;
}

async function init() {
  const sb = getSb();
  const { data } = await sb.auth.getSession();
  State.session = data?.session || null;
  if (State.session) {
    await loadDashboard();
  } else {
    render();
  }
}

async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('saEmail').value.trim();
  const password = document.getElementById('saPass').value;
  if (!email || !password) {
    showToast('Informe e-mail e senha do Super Admin.');
    return;
  }
  State.loading = true;
  render();
  const sb = getSb();
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) {
    State.loading = false;
    showToast('Erro no login: ' + error.message);
    return;
  }
  State.session = data.session;
  await loadDashboard();
}

async function handleLogout() {
  await getSb().auth.signOut().catch(() => {});
  State.session = null;
  State.managers = [];
  State.logs = [];
  render();
}

async function loadDashboard() {
  State.loading = true;
  render();
  const sb = getSb();
  const { data, error } = await sb.rpc('superadmin_list_managers');
  State.loading = false;

  if (error || !data || !data.ok) {
    const msg = error?.message || data?.error || 'Sem permissão de Super Admin.';
    await sb.auth.signOut().catch(() => {});
    State.session = null;
    showToast(msg);
    return;
  }

  State.managers = Array.isArray(data.managers) ? data.managers : [];
  if (data.settings) State.settings = { ...State.settings, ...data.settings };
  State.logs = Array.isArray(data.logs) ? data.logs : [];
  State.inviteCodes = Array.isArray(data.inviteCodes) ? data.inviteCodes : [];
  render();
}

function generateInviteCodeString() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) suffix += chars[Math.floor(Math.random() * chars.length)];
  const el = document.getElementById('icCode');
  if (el) el.value = 'PRO-' + suffix;
}

async function createInviteCode(e) {
  e.preventDefault();
  const code = (document.getElementById('icCode')?.value || '').trim().toUpperCase();
  const planId = document.getElementById('icPlan')?.value || 'essencial';
  const trialDays = Number(document.getElementById('icDays')?.value || 14);
  const maxUses = Number(document.getElementById('icMaxUses')?.value || 1);
  const note = (document.getElementById('icNote')?.value || '').trim();
  if (code.length < 4) {
    showToast('Informe um código com pelo menos 4 caracteres.');
    return;
  }
  State.loading = true;
  render();
  const { data, error } = await getSb().rpc('superadmin_create_invite_code', {
    p_code: code,
    p_plan_id: planId,
    p_trial_days: trialDays,
    p_max_uses: maxUses,
    p_note: note
  });
  State.loading = false;
  if (error || !data?.ok) {
    showToast('Erro ao criar código: ' + (error?.message || data?.error || 'Falha'));
    render();
    return;
  }
  showToast(`Código ${data.code} criado com sucesso!`);
  await loadDashboard();
}

async function toggleInviteCode(code, active) {
  State.loading = true;
  render();
  const { data, error } = await getSb().rpc('superadmin_toggle_invite_code', { p_code: code, p_active: active });
  State.loading = false;
  if (error || !data?.ok) {
    showToast('Erro ao atualizar código: ' + (error?.message || data?.error || 'Falha'));
    render();
    return;
  }
  showToast(active ? `Código ${code} reativado.` : `Código ${code} desativado.`);
  await loadDashboard();
}

async function toggleCascadePause(managerId, pause, skipConfirm = false, customReason = '') {
  const m = State.managers.find(x => x.id === managerId);
  if (!m) return false;
  const affected = Number(m.residentCount || 0) + Number(m.teamCount || 0);

  if (!skipConfirm) {
    const actionLabel = pause
      ? `PAUSAR o acesso de ${m.fullName}?\n\nIsso suspenderá automaticamente ${m.teamCount} membro(s) da equipe e ${m.residentCount} morador(es) (${affected} acessos em cascata).`
      : `REATIVAR o acesso de ${m.fullName} e liberar ${affected} acesso(s) de equipe/moradores?`;
    if (!confirm(actionLabel)) return false;
  }

  const reason = customReason || (pause && !skipConfirm
    ? (prompt('Motivo da suspensão (exibido ao gestor ao tentar logar):', 'Acesso suspenso por pendência financeira. Entre em contato com o suporte ProCondomínios.') || '')
    : (pause ? 'Suspensão automática por atraso na assinatura.' : ''));

  State.loading = true;
  render();
  const { data, error } = await getSb().rpc('superadmin_toggle_manager_access', {
    p_manager_id: managerId,
    p_paused: pause,
    p_reason: reason
  });
  State.loading = false;

  if (error || !data?.ok) {
    console.error('Erro superadmin_toggle_manager_access:', error, data);
    showToast('Erro ao atualizar acesso: ' + (error?.message || data?.error || 'Falha'));
    render();
    return false;
  }
  if (!skipConfirm) {
    showToast(pause ? 'Acesso pausado em cascata (Gestor + Equipe + Moradores).' : 'Acesso reativado em cascata!');
    await loadDashboard();
  }
  return true;
}

async function callUpdateManagerBilling(payload) {
  const sb = getSb();
  let res = await sb.rpc('superadmin_update_manager_billing', payload);
  if (res.error && /PGRST202|PGRST203|Could not (find|choose)/i.test(String(res.error.message || res.error.code || ''))) {
    const { p_payment_link, ...legacyPayload } = payload;
    res = await sb.rpc('superadmin_update_manager_billing', legacyPayload);
  }
  return res;
}

async function registerPayment30Days(managerId) {
  const m = State.managers.find(x => x.id === managerId);
  if (!m) return;
  const baseDate = m.dueDate && daysUntil(m.dueDate) > 0 ? new Date(String(m.dueDate).slice(0, 10) + 'T00:00:00') : new Date();
  baseDate.setDate(baseDate.getDate() + 30);
  const nextIso = baseDate.toISOString().slice(0, 10);

  if (!confirm(`Confirmar pagamento de R$ ${Number(m.monthlyFee || 0).toFixed(2)} para ${m.fullName}?\nNovo vencimento: ${formatBrDate(nextIso)} (e reativação automática).`)) {
    return;
  }

  State.loading = true;
  render();
  const { data, error } = await callUpdateManagerBilling({
    p_manager_id: managerId,
    p_plan_id: m.planId || 'essencial',
    p_monthly_fee: Number(m.monthlyFee || 97),
    p_due_date: nextIso,
    p_billing_status: 'Em dia',
    p_phone: m.phone || '',
    p_reactivate: true,
    p_payment_link: m.paymentLink || ''
  });
  State.loading = false;

  if (error || !data?.ok) {
    console.error('Erro superadmin_update_manager_billing:', error, data);
    showToast('Erro ao dar baixa: ' + (error?.message || data?.error || 'Falha'));
    render();
    return;
  }
  showToast('Pagamento registrado! Vencimento atualizado e acesso ativo.');
  await loadDashboard();
}

function openEditModal(managerId) {
  const m = State.managers.find(x => x.id === managerId);
  if (!m) return;
  State.modal = { ...m };
  render();
}

async function saveEditModal(e) {
  e.preventDefault();
  const m = State.modal;
  if (!m) return;
  const planId = document.getElementById('editPlan').value;
  const fee = Number(document.getElementById('editFee').value || 0);
  const dueDate = document.getElementById('editDue').value;
  const status = document.getElementById('editStatus').value;
  const phone = document.getElementById('editPhone').value.trim();
  const paymentLink = document.getElementById('editPayLink').value.trim();
  const maxCondosRaw = document.getElementById('editMaxCondos')?.value;
  const maxUnitsRaw = document.getElementById('editMaxUnits')?.value;
  const maxCondos = maxCondosRaw !== undefined && maxCondosRaw !== '' ? parseInt(maxCondosRaw, 10) : null;
  const maxUnits = maxUnitsRaw !== undefined && maxUnitsRaw !== '' ? parseInt(maxUnitsRaw, 10) : null;

  State.loading = true;
  render();
  const { data, error } = await callUpdateManagerBilling({
    p_manager_id: m.id,
    p_plan_id: planId,
    p_monthly_fee: fee,
    p_due_date: dueDate,
    p_billing_status: status,
    p_phone: phone,
    p_reactivate: status === 'Em dia' || status === 'Trial',
    p_payment_link: paymentLink,
    p_max_condominios: Number.isNaN(maxCondos) ? null : maxCondos,
    p_max_unidades: Number.isNaN(maxUnits) ? null : maxUnits
  });
  State.loading = false;
  State.modal = null;

  if (error || !data?.ok) {
    console.error('Erro saveEditModal:', error, data);
    showToast('Erro ao salvar: ' + (error?.message || data?.error || 'Falha'));
    render();
    return;
  }
  showToast('Dados financeiros do gestor atualizados.');
  await loadDashboard();
}

function openSupportImpersonate(managerId) {
  const targetUrl = `../index.html?impersonate=${encodeURIComponent(managerId)}`;
  const win = window.open(targetUrl, '_blank');
  if (!win) {
    window.location.href = targetUrl;
  }
}

function generateRandomPassword(length = 10) {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '@#$!';
  const all = upper + lower + digits + symbols;
  const pick = (pool) => pool[Math.floor(Math.random() * pool.length)];
  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  while (chars.length < length) chars.push(pick(all));
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

async function resetManagerPassword(managerId) {
  const m = State.managers.find(x => x.id === managerId);
  if (!m) return;
  if (!confirm(`Gerar uma nova senha aleatória temporária para ${m.fullName} (${m.email})?\n\nNo próximo login, o gestor será obrigado a cadastrar uma nova senha.`)) {
    return;
  }
  const tempPassword = generateRandomPassword(10);
  State.loading = true;
  render();
  const { data, error } = await getSb().rpc('superadmin_reset_manager_password', {
    p_manager_id: managerId,
    p_temp_password: tempPassword
  });
  State.loading = false;

  if (error || !data?.ok) {
    console.error('Erro superadmin_reset_manager_password:', error, data);
    showToast('Erro ao resetar senha: ' + (error?.message || data?.error || 'Falha'));
    render();
    return;
  }

  State.passwordResetModal = { manager: m, tempPassword };
  showToast('Senha temporária gerada com sucesso!');
  await loadDashboard();
}

function copyTempPassword(pw) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(pw).then(() => showToast('Senha temporária copiada!'));
  } else {
    showToast('Copie a senha manualmente: ' + pw);
  }
}

async function sendWhatsAppBilling(managerId, silent = false, forceType = 'auto') {
  const m = State.managers.find(x => x.id === managerId);
  if (!m) return { ok: false, error: 'Gestor não encontrado' };
  const waPhone = cleanPhoneBR(m.phone);
  if (!waPhone) {
    if (!silent) showToast(`Gestor ${m.fullName} não possui WhatsApp/telefone cadastrado.`);
    return { ok: false, error: 'Sem telefone' };
  }

  const msg = buildWhatsAppMessage(m, forceType);
  const apiUrl = String(State.settings.whatsapp_api_url || '').trim();
  const apiToken = String(State.settings.whatsapp_api_token || '').trim();

  if (apiUrl) {
    try {
      const resp = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(apiToken ? { Authorization: `Bearer ${apiToken}`, apikey: apiToken } : {})
        },
        body: JSON.stringify({
          provider: State.settings.whatsapp_provider || 'evolution',
          instance: State.settings.whatsapp_instance || '',
          number: waPhone,
          phone: waPhone,
          text: msg,
          message: msg,
          managerId: m.id,
          managerName: m.fullName,
          dueDate: m.dueDate
        })
      });
      if (!resp.ok) {
        const errTxt = await resp.text().catch(() => '');
        throw new Error(`HTTP ${resp.status} ${errTxt.slice(0, 80)}`);
      }
      await getSb().rpc('superadmin_log_notification', {
        p_manager_id: m.id,
        p_action_type: 'whatsapp_api',
        p_details: `Disparo automático via API (${State.settings.whatsapp_provider}) para +${waPhone}.`
      });
      if (!silent) {
        showToast(`Mensagem enviada via API WhatsApp para ${m.fullName}!`);
        await loadDashboard();
      }
      return { ok: true, mode: 'api' };
    } catch (err) {
      if (!silent) showToast('Falha no disparo via API: ' + err.message);
      return { ok: false, error: err.message };
    }
  } else {
    const waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`;
    if (!silent) window.open(waUrl, '_blank', 'noopener');
    await getSb().rpc('superadmin_log_notification', {
      p_manager_id: m.id,
      p_action_type: 'whatsapp_manual',
      p_details: `Link wa.me gerado para +${waPhone} (venc. ${formatBrDate(m.dueDate)}).`
    });
    if (!silent) {
      showToast(`WhatsApp aberto para ${m.fullName} com mensagem de cobrança.`);
      await loadDashboard();
    }
    return { ok: true, mode: 'manual', url: waUrl };
  }
}

async function saveWhatsAppSettings(e) {
  e.preventDefault();
  const payload = {
    id: 'default',
    whatsapp_provider: document.getElementById('waProvider').value,
    whatsapp_api_url: document.getElementById('waApiUrl').value.trim(),
    whatsapp_api_token: document.getElementById('waApiToken').value.trim(),
    whatsapp_instance: document.getElementById('waInstance').value.trim(),
    notify_days_before: Number(document.getElementById('waDaysBefore').value || 3),
    auto_pause_overdue_days: Number(document.getElementById('waAutoPauseDays').value || 0),
    trial_days: Number(document.getElementById('waTrialDays').value || 14),
    default_payment_link: document.getElementById('waDefaultPayLink').value.trim(),
    webhook_secret: document.getElementById('waWebhookSecret').value.trim(),
    msg_template_due_soon: document.getElementById('waTplSoon').value,
    msg_template_overdue: document.getElementById('waTplOverdue').value,
    updated_at: new Date().toISOString()
  };

  State.loading = true;
  render();
  const { error } = await getSb().from('platform_settings').upsert(payload);
  State.loading = false;
  if (error) {
    showToast('Erro ao salvar configurações: ' + error.message);
    return;
  }
  State.settings = { ...State.settings, ...payload };
  showToast('Configurações de automação, Trial e Webhook salvas!');
}

async function runAutoBillingSweep() {
  const notifyDays = Number(State.settings.notify_days_before ?? 3);
  const autoPauseDays = Number(State.settings.auto_pause_overdue_days ?? 0);
  const hasApi = Boolean(String(State.settings.whatsapp_api_url || '').trim());

  let autoPaused = 0;
  let notified = 0;
  let failed = 0;

  // 1. Régua D+X: Auto-suspensão programada para vencidos há >= autoPauseDays
  if (autoPauseDays > 0) {
    const toPause = State.managers.filter(m => !m.accessPaused && daysUntil(m.dueDate) <= -autoPauseDays);
    for (const m of toPause) {
      const ok = await toggleCascadePause(m.id, true, true, `Suspensão automática após ${autoPauseDays} dia(s) de atraso.`);
      if (ok) autoPaused++;
    }
  }

  // 2. Régua D-3 / D+0 / D+5: Disparo WhatsApp via API para elegíveis com telefone
  const eligible = State.managers.filter(m => {
    const d = daysUntil(m.dueDate);
    return (d <= notifyDays || m.billingStatus === 'Em débito') && cleanPhoneBR(m.phone);
  });

  if (eligible.length === 0 && autoPaused === 0) {
    showToast('Nenhum gestor elegível na régua D-3/D+0/D+5 neste momento.');
    return;
  }

  if (hasApi) {
    for (const m of eligible) {
      const res = await sendWhatsAppBilling(m.id, true);
      if (res.ok) notified++;
      else failed++;
    }
  }

  showToast(`Régua executada: ${autoPaused} auto-pausado(s) · ${hasApi ? `${notified} WhatsApp(s) via API (${failed} falhas)` : `${eligible.length} na fila manual wa.me`}.`);
  await loadDashboard();
}

async function simulatePaymentWebhook() {
  const emailOrCpf = prompt('Informe o E-mail ou CPF do gestor para simular confirmação automática de pagamento (Pix/Asaas):');
  if (!emailOrCpf) return;
  const secret = State.settings.webhook_secret || 'pc_wh_troque_esta_chave';
  const { data, error } = await getSb().rpc('webhook_confirm_payment', {
    p_secret: secret,
    p_identifier: emailOrCpf.trim(),
    p_days: 30
  });
  if (error || !data?.ok) {
    showToast('Erro no Webhook: ' + (error?.message || data?.error || 'Falha'));
    return;
  }
  showToast(`Webhook OK! Baixa automática +30d aplicada (novo vencimento: ${formatBrDate(data.newDueDate)}).`);
  await loadDashboard();
}

async function testWhatsAppWebhook() {
  const apiUrl = document.getElementById('waApiUrl')?.value.trim() || State.settings.whatsapp_api_url;
  const apiToken = document.getElementById('waApiToken')?.value.trim() || State.settings.whatsapp_api_token;
  if (!apiUrl) {
    showToast('Preencha a URL do Endpoint da API antes de testar.');
    return;
  }
  try {
    const resp = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(apiToken ? { Authorization: `Bearer ${apiToken}`, apikey: apiToken } : {})
      },
      body: JSON.stringify({
        test: true,
        provider: document.getElementById('waProvider')?.value || 'evolution',
        phone: '5555992076676',
        message: 'Teste de conexão ProCondomínios · Gerenciamento de Clientes'
      })
    });
    showToast(resp.ok ? `Webhook respondeu HTTP ${resp.status} (OK)!` : `Webhook retornou HTTP ${resp.status}.`);
  } catch (err) {
    showToast('Erro ao conectar na URL da API: ' + err.message);
  }
}

function renderLogin() {
  return `
    <div class="login-box">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:14px;">
        <div style="width:38px;height:38px;border-radius:10px;background:#2563eb;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;">PC</div>
        <div>
          <h2 style="font-size:18px;font-weight:800;">Gerenciamento de Clientes</h2>
          <p style="font-size:12.5px;color:#64748b;">Painel SaaS · Controle de Gestores e Assinaturas</p>
        </div>
      </div>
      <form onsubmit="handleLogin(event)">
        <div class="form-group">
          <label class="form-label">E-mail do Super Admin</label>
          <input id="saEmail" type="email" class="input" placeholder="admin@procondominios.com.br" required />
        </div>
        <div class="form-group">
          <label class="form-label">Senha</label>
          <input id="saPass" type="password" class="input" placeholder="••••••••" required />
        </div>
        <button class="btn btn-primary" style="width:100%;justify-content:center;padding:11px;" ${State.loading ? 'disabled' : ''}>
          ${State.loading ? 'Autenticando...' : 'Entrar no Painel SaaS'}
        </button>
      </form>
      <div style="margin-top:16px;text-align:center;">
        <a href="../index.html" style="font-size:12.5px;color:#2563eb;text-decoration:none;font-weight:600;">← Voltar para a plataforma principal</a>
      </div>
    </div>
  `;
}

function renderClientesTab() {
  const total = State.managers.length;
  const aguardando = State.managers.filter(m => getManagerCategory(m) === 'aguardando').length;
  const pausados = State.managers.filter(m => getManagerCategory(m) === 'pausados').length;
  const trial = State.managers.filter(m => !m.accessPaused && getManagerCategory(m) === 'trial').length;
  const debito = State.managers.filter(m => !m.accessPaused && getManagerCategory(m) === 'debito').length;
  const venceBreve = State.managers.filter(m => !m.accessPaused && getManagerCategory(m) === 'vence_breve').length;
  const emDia = State.managers.filter(m => !m.accessPaused && getManagerCategory(m) === 'em_dia').length;
  const mrr = State.managers.filter(m => !m.accessPaused && m.billingStatus !== 'Trial' && m.billingStatus !== 'Aguardando Pagamento').reduce((acc, m) => acc + Number(m.monthlyFee || 0), 0);
  const pausedImpacted = State.managers.filter(m => m.accessPaused).reduce((acc, m) => acc + Number(m.residentCount || 0) + Number(m.teamCount || 0), 0);

  const q = State.search.trim().toLowerCase();
  const filtered = State.managers.filter(m => {
    const cat = getManagerCategory(m);
    if (State.filter !== 'todos' && cat !== State.filter) return false;
    if (!q) return true;
    return [m.fullName, m.email, m.cpf, m.phone].some(v => String(v || '').toLowerCase().includes(q));
  });

  return `
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Total de Gestores</div>
        <div class="kpi-value">${total}</div>
        <div class="kpi-sub">${emDia} em dia · ${trial} Trial · ${aguardando} aguardando</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Em Débito / Atraso</div>
        <div class="kpi-value" style="color:var(--red);">${debito}</div>
        <div class="kpi-sub">Vencidos aguardando baixa ou pausa</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Acessos Pausados</div>
        <div class="kpi-value" style="color:var(--amber);">${pausados + aguardando}</div>
        <div class="kpi-sub">${pausedImpacted} moradores/equipe suspensos em cascata</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">MRR Ativo Confirmado</div>
        <div class="kpi-value" style="color:var(--green);">R$ ${mrr.toFixed(2).replace('.', ',')}</div>
        <div class="kpi-sub">Exclui contas em Trial e Pausadas</div>
      </div>
    </div>

    <div class="card">
      <div class="toolbar">
        <div class="filter-pills">
          <button class="pill ${State.filter === 'todos' ? 'active' : ''}" onclick="State.filter='todos';render()">Todos (${total})</button>
          <button class="pill ${State.filter === 'aguardando' ? 'active' : ''}" onclick="State.filter='aguardando';render()">⏳ Aguardando Pagto (${aguardando})</button>
          <button class="pill ${State.filter === 'trial' ? 'active' : ''}" onclick="State.filter='trial';render()">🧪 Trial (${trial})</button>
          <button class="pill ${State.filter === 'em_dia' ? 'active' : ''}" onclick="State.filter='em_dia';render()">Em dia (${emDia})</button>
          <button class="pill ${State.filter === 'vence_breve' ? 'active' : ''}" onclick="State.filter='vence_breve';render()">Vence em breve (${venceBreve})</button>
          <button class="pill ${State.filter === 'debito' ? 'active' : ''}" onclick="State.filter='debito';render()">Em débito (${debito})</button>
          <button class="pill ${State.filter === 'pausados' ? 'active' : ''}" onclick="State.filter='pausados';render()">Pausados (${pausados})</button>
        </div>
        <input class="input input-sm" placeholder="Buscar por nome, e-mail ou CPF..." value="${escapeHtml(State.search)}" oninput="State.search=this.value;render()" />
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Gestor / Contato</th>
              <th>Plano & Limites</th>
              <th>Vencimento</th>
              <th>Escopo em Cascata</th>
              <th>Status</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.length === 0 ? `<tr><td colspan="6" style="text-align:center;color:#64748b;padding:28px;">Nenhum gestor encontrado neste filtro.</td></tr>` : filtered.map(m => {
              const days = daysUntil(m.dueDate);
              const cat = getManagerCategory(m);
              const pCfg = getPlanConfig(m.planId);
              const eff = getManagerEffectiveLimits(m);
              const condoLimitHit = !eff.condosUnlimited && Number(m.condoCount || 0) >= eff.maxCondos;
              const unitLimitHit = !eff.unitsUnlimited && Number(m.residentCount || 0) >= eff.maxUnits;
              const statusBadge = cat === 'aguardando'
                ? `<span class="badge badge-amber">⏳ Aguardando Pagto</span>`
                : m.accessPaused
                  ? `<span class="badge badge-red">⏸️ Pausado (Cascata)</span>`
                  : cat === 'debito'
                    ? `<span class="badge badge-red">⚠️ Em débito</span>`
                    : cat === 'trial'
                      ? `<span class="badge" style="background:#dbeafe;color:#1e40af;">🧪 Trial (${Math.max(0, days)}d)</span>`
                      : cat === 'vence_breve'
                        ? `<span class="badge badge-amber">⏳ Vence em ${days}d</span>`
                        : `<span class="badge badge-green">✅ Em dia</span>`;
              const dueHint = days < 0
                ? `<span style="color:#dc2626;font-weight:700;">${Math.abs(days)}d em atraso</span>`
                : days === 0
                  ? `<span style="color:#d97706;font-weight:700;">Vence hoje</span>`
                  : `<span style="color:#64748b;">em ${days} dia(s)</span>`;

              return `
                <tr>
                  <td>
                    <div style="font-weight:700;">${escapeHtml(m.fullName)}</div>
                    <div style="font-size:12px;color:#64748b;">${escapeHtml(m.email)} · CPF ${escapeHtml(m.cpf || '-')}</div>
                    <div style="font-size:12px;color:#475569;">📱 ${escapeHtml(m.phone || 'Sem WhatsApp')}</div>
                  </td>
                  <td>
                    <div style="font-weight:700;">${escapeHtml(pCfg.name)} · R$ ${Number(m.monthlyFee || 0).toFixed(2).replace('.', ',')}</div>
                    <div style="font-size:11.5px;color:${condoLimitHit || unitLimitHit ? '#dc2626' : '#64748b'};font-weight:${condoLimitHit || unitLimitHit ? '700' : '500'};">
                      Cond.: ${m.condoCount || 0}/${eff.condosUnlimited ? '∞' : eff.maxCondos} · Unid.: ${m.residentCount || 0}/${eff.unitsUnlimited ? '∞' : eff.maxUnits}
                    </div>
                  </td>
                  <td>
                    <div style="font-weight:600;">${formatBrDate(m.dueDate)}</div>
                    <div style="font-size:11.5px;">${dueHint}</div>
                  </td>
                  <td>
                    <span class="badge badge-slate">${m.condoCount || 0} cond. · ${m.residentCount || 0} mor. · ${m.teamCount || 0} eq.</span>
                  </td>
                  <td>${statusBadge}</td>
                  <td>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                      ${m.accessPaused
                        ? `<button class="btn btn-success btn-sm" onclick="toggleCascadePause('${m.id}', false)">▶ Reativar</button>`
                        : `<button class="btn btn-danger btn-sm" onclick="toggleCascadePause('${m.id}', true)">⏸ Pausar</button>`}
                      <button class="btn btn-primary btn-sm" onclick="registerPayment30Days('${m.id}')">💳 Baixa +30d</button>
                      <button class="btn btn-amber btn-sm" onclick="sendWhatsAppBilling('${m.id}')">📲 Cobrar</button>
                      <button class="btn btn-outline btn-sm" onclick="openSupportImpersonate('${m.id}')">👁️ Suporte</button>
                      <button class="btn btn-outline btn-sm" onclick="resetManagerPassword('${m.id}')">🔑 Reset Senha</button>
                      <button class="btn btn-outline btn-sm" onclick="openEditModal('${m.id}')">✏️</button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderWhatsAppTab() {
  const s = State.settings;
  const notifyDays = Number(s.notify_days_before ?? 3);
  const cfgUrl = (window.CONDOGEST_CONFIG && window.CONDOGEST_CONFIG.SUPABASE_URL) || '';
  const queue = State.managers.filter(m => {
    const d = daysUntil(m.dueDate);
    return d <= notifyDays || m.billingStatus === 'Em débito';
  });

  return `
    <div class="grid-2">
      <div class="card">
        <h3 style="font-size:16px;font-weight:800;margin-bottom:6px;">🔌 API WhatsApp, Régua D-3/D+0/D+5 & Webhook Pagamento</h3>
        <p style="font-size:12.5px;color:#64748b;margin-bottom:14px;">
          Configure sua API do WhatsApp e o Webhook de confirmação Pix/Asaas/Stripe para baixa automática.
        </p>
        <form onsubmit="saveWhatsAppSettings(event)">
          <div class="form-group">
            <label class="form-label">Provedor / Gateway WhatsApp</label>
            <select id="waProvider" class="input">
              <option value="evolution" ${s.whatsapp_provider === 'evolution' ? 'selected' : ''}>Evolution API (WhatsApp Web)</option>
              <option value="zapi" ${s.whatsapp_provider === 'zapi' ? 'selected' : ''}>Z-API</option>
              <option value="meta" ${s.whatsapp_provider === 'meta' ? 'selected' : ''}>Meta WhatsApp Cloud API</option>
              <option value="webhook" ${s.whatsapp_provider === 'webhook' ? 'selected' : ''}>Webhook Genérico (n8n / Make / Zapier)</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">URL do Endpoint WhatsApp (POST JSON)</label>
            <input id="waApiUrl" class="input" placeholder="https://sua-api.com/message/sendText/instancia" value="${escapeHtml(s.whatsapp_api_url || '')}" />
          </div>
          <div class="grid-2" style="gap:10px;">
            <div class="form-group">
              <label class="form-label">Token / API Key (Bearer)</label>
              <input id="waApiToken" type="password" class="input" placeholder="Token secreto da API" value="${escapeHtml(s.whatsapp_api_token || '')}" />
            </div>
            <div class="form-group">
              <label class="form-label">Instância / Remetente</label>
              <input id="waInstance" class="input" placeholder="procondominios" value="${escapeHtml(s.whatsapp_instance || '')}" />
            </div>
          </div>
          <div class="grid-2" style="gap:10px;">
            <div class="form-group">
              <label class="form-label">Régua D-N (avisar dias antes)</label>
              <input id="waDaysBefore" type="number" min="1" max="15" class="input" value="${Number(s.notify_days_before ?? 3)}" />
            </div>
            <div class="form-group">
              <label class="form-label">Auto-pausar após X dias vencido (0 = manual)</label>
              <input id="waAutoPauseDays" type="number" min="0" max="60" class="input" value="${Number(s.auto_pause_overdue_days ?? 5)}" />
            </div>
          </div>
          <div class="grid-2" style="gap:10px;">
            <div class="form-group">
              <label class="form-label">Dias de Trial padrão (novos gestores)</label>
              <input id="waTrialDays" type="number" min="1" max="30" class="input" value="${Number(s.trial_days ?? 14)}" />
            </div>
            <div class="form-group">
              <label class="form-label">Link de Pagamento / Pix padrão ({link_pagamento})</label>
              <input id="waDefaultPayLink" class="input" placeholder="https://asaas.com/c/..." value="${escapeHtml(s.default_payment_link || '')}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Chave Secreta do Webhook de Pagamento (<code>webhook_confirm_payment</code>)</label>
            <input id="waWebhookSecret" class="input" value="${escapeHtml(s.webhook_secret || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Template · Vencimento Próximo (<code>{nome} {plano} {valor} {vencimento} {dias} {link_pagamento}</code>)</label>
            <textarea id="waTplSoon" rows="3">${escapeHtml(s.msg_template_due_soon || '')}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label">Template · Plano em Débito / Suspensão</label>
            <textarea id="waTplOverdue" rows="3">${escapeHtml(s.msg_template_overdue || '')}</textarea>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="submit" class="btn btn-primary">💾 Salvar Configurações</button>
            <button type="button" class="btn btn-outline" onclick="testWhatsAppWebhook()">🧪 Testar API WhatsApp</button>
            <button type="button" class="btn btn-success" onclick="simulatePaymentWebhook()">💳 Simular Webhook Pagamento</button>
          </div>
        </form>
        <div style="margin-top:14px;padding:10px 12px;border-radius:8px;background:#f8fafc;border:1px solid #e2e8f0;font-size:11.5px;color:#475569;">
          <strong>Endpoint Webhook Pix/Asaas/Stripe:</strong><br/>
          <code>POST ${escapeHtml(cfgUrl)}/rest/v1/rpc/webhook_confirm_payment</code><br/>
          Body JSON: <code>{"p_secret":"${escapeHtml(s.webhook_secret || '')}","p_identifier":"email_ou_cpf","p_days":30}</code>
        </div>
      </div>

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
          <div>
            <h3 style="font-size:16px;font-weight:800;">⚡ Fila da Régua (${queue.length})</h3>
            <p style="font-size:12px;color:#64748b;">Vencendo em até ${notifyDays}d, vencidos ou elegíveis para auto-pausa (${Number(s.auto_pause_overdue_days ?? 5)}d).</p>
          </div>
          <button class="btn btn-amber" onclick="runAutoBillingSweep()">🚀 Executar Régua Agora</button>
        </div>

        ${queue.length === 0 ? `<p style="font-size:13px;color:#64748b;">Nenhum gestor na régua de cobrança no momento.</p>` : queue.map(m => `
          <div style="border:1px solid #e2e8f0;border-radius:10px;padding:12px;margin-bottom:10px;background:#f8fafc;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <strong>${escapeHtml(m.fullName)}</strong>
              <span class="badge ${daysUntil(m.dueDate) < 0 ? 'badge-red' : 'badge-amber'}">${formatBrDate(m.dueDate)} (${daysUntil(m.dueDate)}d)</span>
            </div>
            <div style="font-size:12px;color:#475569;margin:6px 0;">${escapeHtml(buildWhatsAppMessage(m, 'auto'))}</div>
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span style="font-size:11.5px;color:#64748b;">Último aviso: ${m.lastNotifiedAt ? new Date(m.lastNotifiedAt).toLocaleString('pt-BR') : 'Nunca'}</span>
              <button class="btn btn-primary btn-sm" onclick="sendWhatsAppBilling('${m.id}')">📲 Enviar Aviso</button>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function renderHistoricoTab() {
  return `
    <div class="card">
      <h3 style="font-size:16px;font-weight:800;margin-bottom:12px;">📜 Histórico de Bloqueios, Pagamentos e Disparos</h3>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Data / Hora</th>
              <th>Gestor</th>
              <th>Ação</th>
              <th>Detalhes</th>
            </tr>
          </thead>
          <tbody>
            ${State.logs.length === 0 ? `<tr><td colspan="4" style="text-align:center;color:#64748b;padding:24px;">Nenhum evento registrado ainda.</td></tr>` : State.logs.map(l => `
              <tr>
                <td style="white-space:nowrap;font-size:12px;color:#475569;">${new Date(l.created_at).toLocaleString('pt-BR')}</td>
                <td><strong>${escapeHtml(l.manager_name || '-')}</strong></td>
                <td><span class="badge badge-slate">${escapeHtml(l.action_type)}</span></td>
                <td>${escapeHtml(l.details)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderEditModal() {
  const m = State.modal;
  if (!m) return '';
  const eff = getManagerEffectiveLimits(m);
  return `
    <div class="modal-backdrop" onclick="if(event.target===this){State.modal=null;render();}">
      <div class="modal">
        <h3 style="font-size:17px;font-weight:800;margin-bottom:14px;">Editar Assinatura · ${escapeHtml(m.fullName)}</h3>
        <form onsubmit="saveEditModal(event)">
          <div class="form-group">
            <label class="form-label">Plano</label>
            <select id="editPlan" class="input" onchange="onEditPlanChange(this.value)">
              <option value="essencial" ${m.planId === 'essencial' ? 'selected' : ''}>Essencial (até 2 cond. / 150 unid.)</option>
              <option value="profissional" ${m.planId === 'profissional' ? 'selected' : ''}>Profissional (até 8 cond. / 600 unid.)</option>
              <option value="administradora" ${m.planId === 'administradora' ? 'selected' : ''}>Administradora (Ilimitado)</option>
              <option value="personalizado" ${m.planId === 'personalizado' ? 'selected' : ''}>Personalizado</option>
            </select>
          </div>
          <div class="grid-2" style="gap:10px;">
            <div class="form-group">
              <label class="form-label">Máx. Condomínios (-1 = ilimitado)</label>
              <input id="editMaxCondos" type="number" min="-1" class="input" value="${eff.maxCondos}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Máx. Unidades/Moradores (-1 = ilimitado)</label>
              <input id="editMaxUnits" type="number" min="-1" class="input" value="${eff.maxUnits}" required />
            </div>
          </div>
          <div class="grid-2" style="gap:10px;">
            <div class="form-group">
              <label class="form-label">Valor Mensal (R$)</label>
              <input id="editFee" type="number" step="0.01" class="input" value="${Number(m.monthlyFee || 97)}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Data de Vencimento</label>
              <input id="editDue" type="date" class="input" value="${String(m.dueDate || '').slice(0, 10)}" required />
            </div>
          </div>
          <div class="grid-2" style="gap:10px;">
            <div class="form-group">
              <label class="form-label">Status Financeiro</label>
              <select id="editStatus" class="input">
                <option value="Em dia" ${m.billingStatus === 'Em dia' ? 'selected' : ''}>Em dia</option>
                <option value="Trial" ${m.billingStatus === 'Trial' ? 'selected' : ''}>Trial</option>
                <option value="Em débito" ${m.billingStatus === 'Em débito' ? 'selected' : ''}>Em débito</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">WhatsApp</label>
              <input id="editPhone" class="input" placeholder="5555999990000" value="${escapeHtml(m.phone || '')}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Link de Pagamento / Pix Individual (opcional)</label>
            <input id="editPayLink" class="input" placeholder="https://asaas.com/c/..." value="${escapeHtml(m.paymentLink || '')}" />
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
            <button type="button" class="btn btn-outline" onclick="State.modal=null;render()">Cancelar</button>
            <button type="submit" class="btn btn-primary">Salvar Alterações</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

function renderSupportModal() {
  const s = State.supportModal;
  if (!s) return '';
  const mgr = s.manager || {};
  return `
    <div class="modal-backdrop" onclick="if(event.target===this){State.supportModal=null;render();}">
      <div class="modal" style="max-width:760px;max-height:85vh;overflow-y:auto;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <div>
            <h3 style="font-size:17px;font-weight:800;">👁️ Modo Suporte (Somente Leitura) · ${escapeHtml(mgr.fullName)}</h3>
            <p style="font-size:12px;color:#64748b;">${escapeHtml(mgr.email)} · Plano ${escapeHtml(getPlanLabel(mgr.planId))} · Venc. ${formatBrDate(mgr.dueDate)}</p>
          </div>
          <button class="btn btn-outline btn-sm" onclick="State.supportModal=null;render()">Fechar</button>
        </div>
        <div class="grid-2" style="margin-bottom:14px;">
          <div class="kpi-card">
            <div class="kpi-label">Condomínios (${(s.condos || []).length})</div>
            <div style="font-size:12.5px;margin-top:6px;">
              ${(s.condos || []).map(c => `<div>• <strong>${escapeHtml(c.name)}</strong> (${c.units} unid. · ${c.conformity ?? 100}%)</div>`).join('') || 'Nenhum condomínio.'}
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Últimas Vistorias (${(s.inspections || []).length})</div>
            <div style="font-size:12.5px;margin-top:6px;">
              ${(s.inspections || []).slice(0, 6).map(i => `<div>• ${escapeHtml(i.condoName)} — ${escapeHtml(i.type)} (${escapeHtml(i.status)})</div>`).join('') || 'Nenhuma vistoria.'}
            </div>
          </div>
        </div>
        <div class="grid-2">
          <div class="kpi-card">
            <div class="kpi-label">Chamados Recentes (${(s.tickets || []).length})</div>
            <div style="font-size:12.5px;margin-top:6px;">
              ${(s.tickets || []).slice(0, 8).map(t => `<div>• [${escapeHtml(t.status)}] <strong>${escapeHtml(t.title)}</strong> (${escapeHtml(t.condoName)})</div>`).join('') || 'Nenhum chamado.'}
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Pendências Recentes (${(s.pendings || []).length})</div>
            <div style="font-size:12.5px;margin-top:6px;">
              ${(s.pendings || []).slice(0, 8).map(p => `<div>• [${escapeHtml(p.status)}] <strong>${escapeHtml(p.title)}</strong> (${escapeHtml(p.priority)})</div>`).join('') || 'Nenhuma pendência.'}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderPasswordResetModal() {
  const pr = State.passwordResetModal;
  if (!pr) return '';
  const m = pr.manager || {};
  const waPhone = cleanPhoneBR(m.phone);
  const waText = `Olá ${m.fullName || 'Gestor'}! Sua senha de acesso ao ProCondomínios foi redefinida.\n\n*E-mail:* ${m.email}\n*Senha temporária:* ${pr.tempPassword}\n\nAo entrar, o sistema solicitará que você defina uma nova senha pessoal.`;
  const waLink = waPhone ? `https://wa.me/${waPhone}?text=${encodeURIComponent(waText)}` : '';
  return `
    <div class="modal-backdrop" onclick="if(event.target===this){State.passwordResetModal=null;render();}">
      <div class="modal">
        <h3 style="font-size:17px;font-weight:800;margin-bottom:8px;">🔑 Senha Temporária Gerada</h3>
        <p style="font-size:13px;color:#475569;margin-bottom:14px;">
          Envie a senha temporária abaixo para <strong>${escapeHtml(m.fullName)}</strong> (${escapeHtml(m.email)}). No primeiro login após o reset, o sistema abrirá automaticamente a tela para cadastrar uma nova senha.
        </p>
        <div style="background:#f8fafc;border:1px dashed #94a3b8;border-radius:10px;padding:14px;text-align:center;margin-bottom:16px;">
          <div style="font-size:11.5px;color:#64748b;text-transform:uppercase;font-weight:700;">Senha Temporária</div>
          <div style="font-size:22px;font-weight:800;letter-spacing:1.5px;color:#0f172a;margin-top:4px;font-family:monospace;">${escapeHtml(pr.tempPassword)}</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;">
          <button type="button" class="btn btn-primary" onclick="copyTempPassword('${escapeHtml(pr.tempPassword)}')">📋 Copiar Senha</button>
          ${waLink ? `<a href="${escapeHtml(waLink)}" target="_blank" rel="noopener" class="btn btn-success">📲 Enviar por WhatsApp</a>` : ''}
          <button type="button" class="btn btn-outline" onclick="State.passwordResetModal=null;render()">Fechar</button>
        </div>
      </div>
    </div>
  `;
}

function renderCodigosTab() {
  return `
    <div class="grid-2">
      <div class="card">
        <h3 style="font-size:16px;font-weight:800;margin-bottom:6px;">🎟️ Gerar Código de Liberação (Trial)</h3>
        <p style="font-size:12.5px;color:#64748b;margin-bottom:14px;">
          Novos cadastros sem código entram pausados como <strong>Aguardando Pagamento</strong>. Gere um código abaixo para liberar o período de teste apenas para clientes autorizados.
        </p>
        <form onsubmit="createInviteCode(event)">
          <div class="form-group">
            <label class="form-label">Código de Convite / Liberação</label>
            <div style="display:flex;gap:8px;">
              <input id="icCode" class="input" placeholder="Ex: PRO-VIP14" style="text-transform:uppercase;font-weight:700;" required />
              <button type="button" class="btn btn-outline" onclick="generateInviteCodeString()">🎲 Gerar</button>
            </div>
          </div>
          <div class="grid-2" style="gap:10px;">
            <div class="form-group">
              <label class="form-label">Plano Liberado</label>
              <select id="icPlan" class="input">
                <option value="essencial">Essencial</option>
                <option value="profissional">Profissional</option>
                <option value="administradora">Administradora</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Dias de Trial</label>
              <input id="icDays" type="number" min="1" max="90" class="input" value="${Number(State.settings?.trial_days ?? 14)}" required />
            </div>
          </div>
          <div class="grid-2" style="gap:10px;">
            <div class="form-group">
              <label class="form-label">Máximo de Usos</label>
              <input id="icMaxUses" type="number" min="1" max="500" class="input" value="1" required />
            </div>
            <div class="form-group">
              <label class="form-label">Observação (opcional)</label>
              <input id="icNote" class="input" placeholder="Ex: Síndico João - WhatsApp" />
            </div>
          </div>
          <button type="submit" class="btn btn-primary">➕ Criar Código de Liberação</button>
        </form>
      </div>

      <div class="card">
        <h3 style="font-size:16px;font-weight:800;margin-bottom:12px;">📋 Códigos Criados (${State.inviteCodes.length})</h3>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Plano / Trial</th>
                <th>Usos</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              ${State.inviteCodes.length === 0 ? `<tr><td colspan="5" style="text-align:center;color:#64748b;padding:24px;">Nenhum código criado ainda.</td></tr>` : State.inviteCodes.map(ic => {
                const exhausted = Number(ic.uses_count || 0) >= Number(ic.max_uses || 1);
                const statusBadge = !ic.active
                  ? `<span class="badge badge-slate">Inativo</span>`
                  : exhausted
                    ? `<span class="badge badge-amber">Esgotado</span>`
                    : `<span class="badge badge-green">Ativo</span>`;
                return `
                  <tr>
                    <td>
                      <strong style="font-family:monospace;font-size:13.5px;">${escapeHtml(ic.code)}</strong>
                      ${ic.note ? `<div style="font-size:11.5px;color:#64748b;">${escapeHtml(ic.note)}</div>` : ''}
                    </td>
                    <td>${escapeHtml(getPlanLabel(ic.plan_id))} · ${ic.trial_days}d</td>
                    <td>${ic.uses_count || 0} / ${ic.max_uses || 1}</td>
                    <td>${statusBadge}</td>
                    <td>
                      <div style="display:flex;gap:6px;">
                        <button class="btn btn-outline btn-sm" onclick="copyTempPassword('${escapeHtml(ic.code)}')">📋</button>
                        ${ic.active
                          ? `<button class="btn btn-danger btn-sm" onclick="toggleInviteCode('${escapeHtml(ic.code)}', false)">Desativar</button>`
                          : `<button class="btn btn-success btn-sm" onclick="toggleInviteCode('${escapeHtml(ic.code)}', true)">Reativar</button>`}
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function getPlatformBaseUrl() {
  if (typeof window !== 'undefined' && window.location && /^https?:/.test(window.location.protocol)) {
    const cleanPath = String(window.location.pathname || '/').replace(/\/gerenciamentoclientes\/?.*$/i, '');
    return `${window.location.origin}${cleanPath}`.replace(/\/+$/, '');
  }
  return 'https://procondominios.com.br';
}

function buildAdminQrDataUrl(text, cellSize = 7) {
  const value = String(text || '').trim();
  if (!value) return '';
  if (typeof window !== 'undefined' && typeof window.qrcode === 'function') {
    try {
      const qr = window.qrcode(0, 'M');
      qr.addData(value);
      qr.make();
      return qr.createDataURL(cellSize, 4);
    } catch (e) {}
  }
  const px = cellSize * 40;
  return `https://api.qrserver.com/v1/create-qr-code/?size=${px}x${px}&data=${encodeURIComponent(value)}`;
}

function copyAdminQrUrl(url) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(() => showToast('Link copiado!'));
  } else {
    showToast(url);
  }
}

function downloadAdminQrCode(url, filename = 'qrcode-procondominios.gif') {
  const dataUrl = buildAdminQrDataUrl(url, 8);
  if (!dataUrl) return;
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  a.target = '_blank';
  document.body.appendChild(a);
  a.click();
  a.remove();
  showToast('Download do QR Code iniciado!');
}

function renderQrCodesTab() {
  const baseUrl = getPlatformBaseUrl();
  const options = [
    { id: 'home', label: '🌐 Página Inicial (Novo Cliente)', title: 'Conheça a Plataforma ProCondominios', sub: 'Aponte a câmera do celular para conhecer a plataforma ProCondominios.', url: `${baseUrl}/` },
    { id: 'signup', label: '📝 Criar Conta de Síndico', title: 'Crie sua Conta no ProCondominios', sub: 'Escaneie para cadastrar sua conta de Síndico / Gestor.', url: `${baseUrl}/?portal=admin&modo=signup` },
    { id: 'planos', label: '💎 Planos e Assinatura', title: 'Planos ProCondominios', sub: 'Escaneie para ver os planos e valores da plataforma.', url: `${baseUrl}/?secao=planos` },
    { id: 'calculadora', label: '🧮 Calculadora de Plano', title: 'Calculadora de Plano Ideal', sub: 'Escaneie para simular condomínios, unidades e descontos.', url: `${baseUrl}/?secao=calculadora` },
    { id: 'resident', label: '🏠 Portal do Condômino', title: 'Portal do Condômino', sub: 'Escaneie para acessar comunicados, documentos, reservas e chamados.', url: `${baseUrl}/?portal=resident` }
  ];
  const current = options.find(o => o.id === State.qrTab) || options[0];
  const qrSrc = buildAdminQrDataUrl(current.url, 7);

  return `
    <div class="card" style="max-width:720px;margin:0 auto;text-align:center;padding:28px 24px;">
      <span class="badge badge-slate" style="background:#dbeafe;color:#1e40af;margin-bottom:8px;">Central Exclusiva Admin · QR Codes da Plataforma</span>
      <h3 style="font-size:20px;font-weight:800;margin:4px 0 6px;">Direcionar Novo Cliente para a Plataforma</h3>
      <p style="font-size:13.5px;color:#475569;margin:0 0 18px;">
        Escolha o destino abaixo para mostrar o QR Code na tela, baixar a imagem ou imprimir o cartaz A4.
      </p>

      <div class="filter-pills" style="justify-content:center;margin-bottom:20px;">
        ${options.map(o => `
          <button class="pill ${current.id === o.id ? 'active' : ''}" onclick="State.qrTab='${o.id}';render()">${o.label}</button>
        `).join('')}
      </div>

      <div style="display:inline-block;padding:18px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:18px;margin-bottom:14px;">
        <img src="${qrSrc}" alt="${escapeHtml(current.title)}" style="width:230px;height:230px;display:block;background:#fff;border-radius:10px;padding:6px;" />
      </div>

      <div style="font-size:15px;font-weight:800;margin-bottom:4px;">${escapeHtml(current.title)}</div>
      <div style="font-size:12px;color:#64748b;word-break:break-all;margin-bottom:18px;">${escapeHtml(current.url)}</div>

      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
        <button class="btn btn-outline" onclick="copyAdminQrUrl('${escapeHtml(current.url)}')">📋 Copiar Link</button>
        <button class="btn btn-outline" onclick="downloadAdminQrCode('${escapeHtml(current.url)}', 'qrcode-procondominios-${current.id}.gif')">⬇️ Baixar QR Code</button>
        <button class="btn btn-primary" onclick="State.qrPosterModal={title:'${escapeHtml(current.title)}',sub:'${escapeHtml(current.sub)}',url:'${escapeHtml(current.url)}'};render()">🖨️ Imprimir Cartaz A4</button>
      </div>
    </div>
  `;
}

function renderQrPosterModal() {
  const m = State.qrPosterModal;
  if (!m) return '';
  const qrSrc = buildAdminQrDataUrl(m.url, 8);
  return `
    <div class="modal-backdrop" onclick="if(event.target===this){State.qrPosterModal=null;render();}">
      <div class="modal" style="max-width:560px;text-align:center;">
        <div style="border:2px solid #0f172a;border-radius:16px;padding:24px 18px;background:#fff;">
          <div style="font-size:12px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:#2563eb;margin-bottom:6px;">ProCondominios</div>
          <h2 style="font-size:22px;font-weight:800;color:#0f172a;margin:0 0 8px;">${escapeHtml(m.title)}</h2>
          <p style="font-size:13.5px;color:#475569;margin:0 0 18px;line-height:1.5;">${escapeHtml(m.sub)}</p>
          <div style="display:inline-block;padding:14px;background:#fff;border:1px solid #cbd5e1;border-radius:14px;margin-bottom:16px;">
            <img src="${qrSrc}" alt="QR Code" style="width:240px;height:240px;display:block;" />
          </div>
          <div style="font-size:13px;font-weight:700;color:#0f172a;margin-bottom:4px;">Aponte a câmera do celular para acessar</div>
          <div style="font-size:11.5px;color:#64748b;word-break:break-all;">${escapeHtml(m.url)}</div>
        </div>
        <div class="no-print" style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
          <button type="button" class="btn btn-outline" onclick="State.qrPosterModal=null;render()">Fechar</button>
          <button type="button" class="btn btn-primary" onclick="window.print()">🖨️ Imprimir / Salvar PDF</button>
        </div>
      </div>
    </div>
  `;
}

function render() {
  const root = document.getElementById('app');
  if (!root) return;

  if (!State.session) {
    root.innerHTML = renderLogin() + (State.toast ? `<div class="toast">${escapeHtml(State.toast)}</div>` : '');
    return;
  }

  root.innerHTML = `
    <header class="topbar">
      <div class="brand">
        <span>ProCondomínios</span>
        <span class="brand-badge">Gerenciamento de Clientes</span>
      </div>
      <div class="nav-tabs">
        <button class="nav-tab ${State.tab === 'clientes' ? 'active' : ''}" onclick="State.tab='clientes';render()">👥 Clientes & Assinaturas</button>
        <button class="nav-tab ${State.tab === 'codigos' ? 'active' : ''}" onclick="State.tab='codigos';render()">🎟️ Códigos de Liberação</button>
        <button class="nav-tab ${State.tab === 'whatsapp' ? 'active' : ''}" onclick="State.tab='whatsapp';render()">📲 Automação & Régua</button>
        <button class="nav-tab ${State.tab === 'qrcodes' ? 'active' : ''}" onclick="State.tab='qrcodes';render()">📱 QR Codes</button>
        <button class="nav-tab ${State.tab === 'historico' ? 'active' : ''}" onclick="State.tab='historico';render()">📜 Histórico</button>
        <button class="nav-tab" onclick="loadDashboard()">🔄 Atualizar</button>
        <a class="nav-tab" href="../index.html" style="text-decoration:none;">🏠 Plataforma</a>
        <button class="nav-tab" onclick="handleLogout()">Sair</button>
      </div>
    </header>
    <main class="container">
      ${State.loading ? `<div style="margin-bottom:12px;font-size:13px;font-weight:600;color:#2563eb;">⏳ Sincronizando com Supabase...</div>` : ''}
      ${State.tab === 'clientes' ? renderClientesTab() : State.tab === 'codigos' ? renderCodigosTab() : State.tab === 'whatsapp' ? renderWhatsAppTab() : State.tab === 'qrcodes' ? renderQrCodesTab() : renderHistoricoTab()}
    </main>
    ${renderEditModal()}
    ${renderSupportModal()}
    ${renderPasswordResetModal()}
    ${renderQrPosterModal()}
    ${State.toast ? `<div class="toast">${escapeHtml(State.toast)}</div>` : ''}
  `;
}

window.addEventListener('DOMContentLoaded', init);
