/**
 * ProCondomínios · Painel Super Admin (/gerenciamentoclientes)
 * Controle de adimplência de gestores, bloqueio em cascata e régua automática WhatsApp.
 */

const State = {
  sb: null,
  session: null,
  loading: false,
  tab: 'clientes', // 'clientes' | 'whatsapp' | 'historico'
  filter: 'todos', // 'todos' | 'em_dia' | 'vence_breve' | 'debito' | 'pausados'
  search: '',
  managers: [],
  settings: {
    whatsapp_provider: 'evolution',
    whatsapp_api_url: '',
    whatsapp_api_token: '',
    whatsapp_instance: '',
    notify_days_before: 3,
    auto_pause_overdue_days: 0,
    msg_template_due_soon: 'Olá {nome}! Seu plano *{plano}* no ProCondomínios (R$ {valor}) vence em {dias} dia(s) ({vencimento}). Mantenha sua assinatura em dia para evitar a suspensão automática do seu acesso e dos seus moradores.',
    msg_template_overdue: 'Olá {nome}! Constatamos pendência no plano *{plano}* (R$ {valor}, vencimento {vencimento}). Regularize para evitar ou reativar a suspensão em cascata da sua equipe e moradores.'
  },
  logs: [],
  modal: null,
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
  }, 4200);
}

function daysUntil(isoDate) {
  if (!isoDate) return 999;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(isoDate + 'T00:00:00');
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

function formatBrDate(isoDate) {
  if (!isoDate) return '-';
  const parts = String(isoDate).slice(0, 10).split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : isoDate;
}

function getPlanLabel(planId) {
  const plans = (window.CONDOGEST_CONFIG && window.CONDOGEST_CONFIG.PLANS) || [];
  const found = plans.find(p => p.id === planId);
  return found ? found.name : (planId || 'Essencial');
}

function getManagerCategory(m) {
  const days = daysUntil(m.dueDate);
  const notifyDays = Number(State.settings?.notify_days_before ?? 3);
  if (m.accessPaused) return 'pausados';
  if (m.billingStatus === 'Em débito' || days < 0) return 'debito';
  if (days <= notifyDays) return 'vence_breve';
  return 'em_dia';
}

function buildWhatsAppMessage(m, type = 'auto') {
  const days = daysUntil(m.dueDate);
  const isOverdue = type === 'overdue' || (type === 'auto' && days < 0);
  const tpl = isOverdue
    ? (State.settings.msg_template_overdue || '')
    : (State.settings.msg_template_due_soon || '');

  return tpl
    .replace(/\{nome\}/g, m.fullName || 'Gestor')
    .replace(/\{plano\}/g, getPlanLabel(m.planId))
    .replace(/\{valor\}/g, Number(m.monthlyFee || 0).toFixed(2).replace('.', ','))
    .replace(/\{vencimento\}/g, formatBrDate(m.dueDate))
    .replace(/\{dias\}/g, String(Math.max(0, days)));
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
  render();
}

async function toggleCascadePause(managerId, pause) {
  const m = State.managers.find(x => x.id === managerId);
  if (!m) return;
  const affected = Number(m.residentCount || 0) + Number(m.teamCount || 0);
  const actionLabel = pause
    ? `PAUSAR o acesso de ${m.fullName}?\n\nIsso suspenderá automaticamente ${m.teamCount} membro(s) da equipe e ${m.residentCount} morador(es) (${affected} acessos em cascata).`
    : `REATIVAR o acesso de ${m.fullName} e liberar ${affected} acesso(s) de equipe/moradores?`;

  if (!confirm(actionLabel)) return;

  const reason = pause
    ? (prompt('Motivo da suspensão (exibido ao gestor ao tentar logar):', 'Acesso suspenso por pendência financeira. Entre em contato com o suporte ProCondomínios.') || '')
    : '';

  State.loading = true;
  render();
  const { data, error } = await getSb().rpc('superadmin_toggle_manager_access', {
    p_manager_id: managerId,
    p_paused: pause,
    p_reason: reason
  });
  State.loading = false;

  if (error || !data?.ok) {
    showToast('Erro ao atualizar acesso: ' + (error?.message || data?.error || 'Falha'));
    return;
  }
  showToast(pause ? 'Acesso pausado em cascata (Gestor + Equipe + Moradores).' : 'Acesso reativado em cascata!');
  await loadDashboard();
}

async function registerPayment30Days(managerId) {
  const m = State.managers.find(x => x.id === managerId);
  if (!m) return;
  const baseDate = m.dueDate && daysUntil(m.dueDate) > 0 ? new Date(m.dueDate + 'T00:00:00') : new Date();
  baseDate.setDate(baseDate.getDate() + 30);
  const nextIso = baseDate.toISOString().slice(0, 10);

  if (!confirm(`Confirmar pagamento de R$ ${Number(m.monthlyFee || 0).toFixed(2)} para ${m.fullName}?\nNovo vencimento: ${formatBrDate(nextIso)} (e reativação automática).`)) {
    return;
  }

  State.loading = true;
  render();
  const { data, error } = await getSb().rpc('superadmin_update_manager_billing', {
    p_manager_id: managerId,
    p_plan_id: m.planId || 'essencial',
    p_monthly_fee: Number(m.monthlyFee || 97),
    p_due_date: nextIso,
    p_billing_status: 'Em dia',
    p_phone: m.phone || '',
    p_reactivate: true
  });
  State.loading = false;

  if (error || !data?.ok) {
    showToast('Erro ao dar baixa: ' + (error?.message || data?.error || 'Falha'));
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

  State.loading = true;
  render();
  const { data, error } = await getSb().rpc('superadmin_update_manager_billing', {
    p_manager_id: m.id,
    p_plan_id: planId,
    p_monthly_fee: fee,
    p_due_date: dueDate,
    p_billing_status: status,
    p_phone: phone,
    p_reactivate: status === 'Em dia'
  });
  State.loading = false;
  State.modal = null;

  if (error || !data?.ok) {
    showToast('Erro ao salvar: ' + (error?.message || data?.error || 'Falha'));
    return;
  }
  showToast('Dados financeiros do gestor atualizados.');
  await loadDashboard();
}

async function sendWhatsAppBilling(managerId, silent = false) {
  const m = State.managers.find(x => x.id === managerId);
  if (!m) return { ok: false, error: 'Gestor não encontrado' };
  const waPhone = cleanPhoneBR(m.phone);
  if (!waPhone) {
    if (!silent) showToast(`Gestor ${m.fullName} não possui WhatsApp/telefone cadastrado.`);
    return { ok: false, error: 'Sem telefone' };
  }

  const msg = buildWhatsAppMessage(m, 'auto');
  const apiUrl = String(State.settings.whatsapp_api_url || '').trim();
  const apiToken = String(State.settings.whatsapp_api_token || '').trim();

  if (apiUrl) {
    // Disparo automático via API configurada (Evolution API / Z-API / Meta / Webhook)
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
    // Fallback manual via wa.me (enquanto não há API configurada)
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
  showToast('Configurações de automação WhatsApp salvas!');
}

async function runAutoBillingSweep() {
  const notifyDays = Number(State.settings.notify_days_before ?? 3);
  const eligible = State.managers.filter(m => {
    const d = daysUntil(m.dueDate);
    return (d <= notifyDays || m.billingStatus === 'Em débito') && cleanPhoneBR(m.phone);
  });

  if (eligible.length === 0) {
    showToast('Nenhum gestor com vencimento próximo ou em débito possui telefone cadastrado.');
    return;
  }

  const hasApi = Boolean(String(State.settings.whatsapp_api_url || '').trim());
  if (!hasApi) {
    showToast(`API WhatsApp não configurada. ${eligible.length} gestor(es) na fila abaixo para envio manual via wa.me.`);
    return;
  }

  State.loading = true;
  render();
  let sent = 0;
  let failed = 0;
  for (const m of eligible) {
    const res = await sendWhatsAppBilling(m.id, true);
    if (res.ok) sent++;
    else failed++;
  }
  State.loading = false;
  showToast(`Varredura concluída: ${sent} enviado(s) via API, ${failed} falha(s).`);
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
  const pausados = State.managers.filter(m => m.accessPaused).length;
  const debito = State.managers.filter(m => !m.accessPaused && getManagerCategory(m) === 'debito').length;
  const venceBreve = State.managers.filter(m => !m.accessPaused && getManagerCategory(m) === 'vence_breve').length;
  const emDia = State.managers.filter(m => !m.accessPaused && getManagerCategory(m) === 'em_dia').length;
  const mrr = State.managers.filter(m => !m.accessPaused).reduce((acc, m) => acc + Number(m.monthlyFee || 0), 0);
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
        <div class="kpi-sub">${emDia} em dia · ${venceBreve} vencendo em breve</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Em Débito / Atraso</div>
        <div class="kpi-value" style="color:var(--red);">${debito}</div>
        <div class="kpi-sub">Vencidos aguardando baixa ou pausa</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Acessos Pausados</div>
        <div class="kpi-value" style="color:var(--amber);">${pausados}</div>
        <div class="kpi-sub">${pausedImpacted} moradores/equipe suspensos em cascata</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">MRR Ativo Estimado</div>
        <div class="kpi-value" style="color:var(--green);">R$ ${mrr.toFixed(2).replace('.', ',')}</div>
        <div class="kpi-sub">Receita mensal dos gestores ativos</div>
      </div>
    </div>

    <div class="card">
      <div class="toolbar">
        <div class="filter-pills">
          <button class="pill ${State.filter === 'todos' ? 'active' : ''}" onclick="State.filter='todos';render()">Todos (${total})</button>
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
              <th>Plano & Valor</th>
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
              const statusBadge = m.accessPaused
                ? `<span class="badge badge-red">⏸️ Pausado (Cascata)</span>`
                : cat === 'debito'
                  ? `<span class="badge badge-red">⚠️ Em débito</span>`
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
                    <div style="font-weight:700;">${escapeHtml(getPlanLabel(m.planId))}</div>
                    <div style="font-size:12px;color:#475569;">R$ ${Number(m.monthlyFee || 0).toFixed(2).replace('.', ',')} / mês</div>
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
                      <button class="btn btn-outline btn-sm" onclick="openEditModal('${m.id}')">✏️ Editar</button>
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
  const queue = State.managers.filter(m => {
    const d = daysUntil(m.dueDate);
    return d <= notifyDays || m.billingStatus === 'Em débito';
  });

  return `
    <div class="grid-2">
      <div class="card">
        <h3 style="font-size:16px;font-weight:800;margin-bottom:6px;">🔌 Integração API do WhatsApp</h3>
        <p style="font-size:12.5px;color:#64748b;margin-bottom:14px;">
          Deixe configurado para disparo automático quando o plano estiver perto do vencimento. Enquanto não houver API, o botão <strong>Cobrar</strong> usa <code>wa.me</code> automaticamente.
        </p>
        <form onsubmit="saveWhatsAppSettings(event)">
          <div class="form-group">
            <label class="form-label">Provedor / Gateway</label>
            <select id="waProvider" class="input">
              <option value="evolution" ${s.whatsapp_provider === 'evolution' ? 'selected' : ''}>Evolution API (WhatsApp Web)</option>
              <option value="zapi" ${s.whatsapp_provider === 'zapi' ? 'selected' : ''}>Z-API</option>
              <option value="meta" ${s.whatsapp_provider === 'meta' ? 'selected' : ''}>Meta WhatsApp Cloud API</option>
              <option value="webhook" ${s.whatsapp_provider === 'webhook' ? 'selected' : ''}>Webhook Genérico (n8n / Make / Zapier)</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">URL do Endpoint (POST JSON)</label>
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
              <label class="form-label">Avisar quantos dias antes?</label>
              <input id="waDaysBefore" type="number" min="1" max="15" class="input" value="${Number(s.notify_days_before ?? 3)}" />
            </div>
            <div class="form-group">
              <label class="form-label">Auto-pausar após X dias vencido (0 = manual)</label>
              <input id="waAutoPauseDays" type="number" min="0" max="60" class="input" value="${Number(s.auto_pause_overdue_days ?? 0)}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Template · Vencimento Próximo (<code>{nome} {plano} {valor} {vencimento} {dias}</code>)</label>
            <textarea id="waTplSoon" rows="3">${escapeHtml(s.msg_template_due_soon || '')}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label">Template · Plano em Débito / Suspensão</label>
            <textarea id="waTplOverdue" rows="3">${escapeHtml(s.msg_template_overdue || '')}</textarea>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="submit" class="btn btn-primary">💾 Salvar Configurações</button>
            <button type="button" class="btn btn-outline" onclick="testWhatsAppWebhook()">🧪 Testar Webhook API</button>
          </div>
        </form>
      </div>

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
          <div>
            <h3 style="font-size:16px;font-weight:800;">⚡ Fila de Vencimentos (${queue.length})</h3>
            <p style="font-size:12px;color:#64748b;">Gestores vencendo em até ${notifyDays} dia(s) ou já vencidos.</p>
          </div>
          <button class="btn btn-amber" onclick="runAutoBillingSweep()">🚀 Executar Varredura Agora</button>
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
  return `
    <div class="modal-backdrop" onclick="if(event.target===this){State.modal=null;render();}">
      <div class="modal">
        <h3 style="font-size:17px;font-weight:800;margin-bottom:14px;">Editar Assinatura · ${escapeHtml(m.fullName)}</h3>
        <form onsubmit="saveEditModal(event)">
          <div class="form-group">
            <label class="form-label">Plano</label>
            <select id="editPlan" class="input">
              <option value="essencial" ${m.planId === 'essencial' ? 'selected' : ''}>Essencial</option>
              <option value="profissional" ${m.planId === 'profissional' ? 'selected' : ''}>Profissional</option>
              <option value="administradora" ${m.planId === 'administradora' ? 'selected' : ''}>Administradora</option>
              <option value="personalizado" ${m.planId === 'personalizado' ? 'selected' : ''}>Personalizado</option>
            </select>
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
                <option value="Em débito" ${m.billingStatus === 'Em débito' ? 'selected' : ''}>Em débito</option>
                <option value="Trial" ${m.billingStatus === 'Trial' ? 'selected' : ''}>Trial</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">WhatsApp</label>
              <input id="editPhone" class="input" placeholder="5555999990000" value="${escapeHtml(m.phone || '')}" />
            </div>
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
        <button class="nav-tab ${State.tab === 'whatsapp' ? 'active' : ''}" onclick="State.tab='whatsapp';render()">📲 Automação WhatsApp</button>
        <button class="nav-tab ${State.tab === 'historico' ? 'active' : ''}" onclick="State.tab='historico';render()">📜 Histórico</button>
        <button class="nav-tab" onclick="loadDashboard()">🔄 Atualizar</button>
        <a class="nav-tab" href="../index.html" style="text-decoration:none;">🏠 Plataforma</a>
        <button class="nav-tab" onclick="handleLogout()">Sair</button>
      </div>
    </header>
    <main class="container">
      ${State.loading ? `<div style="margin-bottom:12px;font-size:13px;font-weight:600;color:#2563eb;">⏳ Sincronizando com Supabase...</div>` : ''}
      ${State.tab === 'clientes' ? renderClientesTab() : State.tab === 'whatsapp' ? renderWhatsAppTab() : renderHistoricoTab()}
    </main>
    ${renderEditModal()}
    ${State.toast ? `<div class="toast">${escapeHtml(State.toast)}</div>` : ''}
  `;
}

window.addEventListener('DOMContentLoaded', init);
