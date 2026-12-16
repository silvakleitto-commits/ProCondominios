import { syncCreateResident, syncDeleteResident } from '../cloud-sync.js';
import { isInspectorUser } from '../permissions.js';
import { closeModal, renderAll } from '../render.js';
import { AppState } from '../state.js';
import { escapeAttr } from '../../utils/dom.js';
import { todayFormatted } from '../../utils/format.js';
import { formatCPFFromDigits } from '../../utils/masks.js';
import { showToast } from '../../utils/toast.js';

export function renderAdmEquipe() {
  const team = AppState.db.teamMembers || [];
  const permLabels = {
    dashboard: 'Painel',
    agenda: 'Agenda',
    vistoria: 'Vistorias',
    pendencias: 'Pendências',
    chamados: 'Chamados',
    relatorio: 'Relatórios PDF'
  };

  return `
    <div class="section-header-row">
      <div>
        <h3 style="margin:0;">Equipe: Administradores e Vistoriadores (${team.length})</h3>
        <p style="font-size:12.5px;color:#64748b;margin:4px 0 0;">Cadastre <strong>Administradores</strong> (mesmos poderes do gestor) ou <strong>Vistoriadores</strong> (acesso restrito por condomínio e ferramenta).</p>
      </div>
      <button class="btn-solid-sm" onclick="openNewTeamMemberModal()">+ Novo Membro</button>
    </div>

    <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:12px 14px;margin-bottom:16px;font-size:12.5px;color:#1e40af;">
      <strong>🔑 Acesso da Equipe:</strong> O login é feito com <strong>CPF + senha</strong> na aba <em>Vistoriador / Admin</em>. A senha inicial padrão é sempre os <strong>6 primeiros dígitos do CPF</strong>. Administradores têm acesso total (condomínios, moradores, vistorias, etc.).
    </div>

    ${team.length === 0 ? `
      <div class="empty-state-box">
        <div class="empty-icon">🛡️</div>
        <h4>Nenhum membro cadastrado na equipe</h4>
        <p>Adicione Administradores com acesso completo ou Vistoriadores com permissões personalizadas.</p>
        <button class="btn-solid-sm" onclick="openNewTeamMemberModal()">+ Cadastrar Primeiro Membro</button>
      </div>
    ` : `
      <div class="cards-grid-list">
        ${team.map(m => {
          const isActive = m.active !== false;
          const isAdminRole = m.teamRole === 'admin';
          const perms = m.permissions || {};
          const activePerms = Object.keys(permLabels).filter(k => perms[k] !== false);
          const condos = Array.isArray(m.condos) && m.condos.length > 0 ? m.condos : ['Nenhum'];
          return `
            <div class="app-card">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:10px;">
                <div>
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    <h4 style="font-size:15px;font-weight:800;color:#0f172a;margin:0;">${m.name}</h4>
                    <span class="status-badge ${isAdminRole ? 'open' : 'info'}">${isAdminRole ? '🛡️ Administrador' : '📋 Vistoriador'}</span>
                  </div>
                  <p style="font-size:12.5px;color:#64748b;margin:3px 0 0;">CPF: ${formatCPFFromDigits(m.cpf)} · Senha inicial: ${String(m.cpf || '').replace(/\D/g, '').slice(0, 6)}</p>
                </div>
                <span class="status-badge ${isActive ? 'paid' : 'overdue'}">${isActive ? 'Ativo' : 'Inativo'}</span>
              </div>

              ${isAdminRole ? `
                <div style="font-size:12.5px;color:#1e40af;background:#eff6ff;padding:8px 10px;border-radius:8px;margin-bottom:12px;font-weight:600;">
                  Acesso total à carteira: criar condomínios, cadastrar moradores, gerenciar equipe, vistorias, chamados e relatórios.
                </div>
              ` : `
                <div style="font-size:12.5px;color:#334155;margin-bottom:8px;">
                  <strong>Condomínios liberados:</strong> ${condos.includes('Todos') ? 'Todos os condomínios' : condos.join(', ')}
                </div>

                <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
                  ${activePerms.map(k => `<span class="status-badge info">${permLabels[k]}</span>`).join('')}
                </div>
              `}

              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="btn-outline-sm" onclick="openNewTeamMemberModal('${m.id}')">✏️ Editar Permissões</button>
                <button class="btn-outline-sm" onclick="toggleTeamMemberActive('${m.id}')">${isActive ? '⏸️ Desativar' : '▶️ Ativar'}</button>
                <button class="btn-outline-sm" onclick="resetTeamMemberPassword('${m.id}')">🔑 Resetar Senha</button>
                <button class="btn-outline-sm" style="color:#dc2626;border-color:#fecaca;" onclick="deleteTeamMember('${m.id}')">🗑️ Remover</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}
export function openNewTeamMemberModal(editId = '') {
  const condos = AppState.db.condos || [];
  const existing = editId ? (AppState.db.teamMembers || []).find(m => m.id === editId) : null;
  const selRole = existing?.teamRole === 'admin' ? 'admin' : 'inspector';
  const selCondos = existing?.condos || (condos.length > 0 ? [] : ['Todos']);
  const perms = existing?.permissions || {
    dashboard: true,
    agenda: true,
    vistoria: true,
    pendencias: true,
    chamados: true,
    relatorio: true
  };

  AppState.activeModal = {
    title: existing ? `Editar Membro: ${existing.name}` : 'Cadastrar Membro da Equipe',
    html: `
      <div class="form-group">
        <label class="form-label">Perfil de Acesso</label>
        <select id="tmRoleSelect" class="form-control" onchange="const box=document.getElementById('tmInspectorScopeBox');if(box)box.style.display=this.value==='admin'?'none':'block';">
          <option value="admin" ${selRole === 'admin' ? 'selected' : ''}>🛡️ Administrador (mesmos poderes do gestor)</option>
          <option value="inspector" ${selRole === 'inspector' ? 'selected' : ''}>📋 Vistoriador (acesso restrito)</option>
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Nome Completo</label>
        <input type="text" id="tmNameInput" class="form-control" placeholder="Ex: João Pereira" value="${escapeAttr(existing?.name || '')}" />
      </div>
      <div class="form-group">
        <label class="form-label">CPF (usado para login)</label>
        <input type="text" id="tmCpfInput" class="form-control" placeholder="000.000.000-00" maxlength="14" oninput="formatCPFMask(this)" value="${escapeAttr(existing ? formatCPFFromDigits(existing.cpf) : '')}" />
        <small style="font-size:11.5px;color:#64748b;">🔑 A senha inicial será automaticamente os 6 primeiros dígitos do CPF.</small>
      </div>

      <div id="tmInspectorScopeBox" style="display:${selRole === 'admin' ? 'none' : 'block'};">
        <div class="form-group">
          <label class="form-label">Condomínios Liberados</label>
          <div style="border:1px solid #e2e8f0;border-radius:10px;padding:10px;max-height:150px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;background:#f8fafc;">
            <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;cursor:pointer;">
              <input type="checkbox" class="tm-condo-cb" value="Todos" ${selCondos.includes('Todos') ? 'checked' : ''} />
              Todos os condomínios da carteira
            </label>
            ${condos.map(c => `
              <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;">
                <input type="checkbox" class="tm-condo-cb" value="${escapeAttr(c.name)}" ${selCondos.includes(c.name) ? 'checked' : ''} />
                ${c.name}
              </label>
            `).join('')}
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Ferramentas Permitidas</label>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;border:1px solid #e2e8f0;border-radius:10px;padding:10px;background:#f8fafc;">
            <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;">
              <input type="checkbox" id="tmPermAgenda" ${perms.agenda !== false ? 'checked' : ''} /> Agenda de Vistorias
            </label>
            <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;">
              <input type="checkbox" id="tmPermVistoria" ${perms.vistoria !== false ? 'checked' : ''} /> Executar Vistorias
            </label>
            <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;">
              <input type="checkbox" id="tmPermPendencias" ${perms.pendencias !== false ? 'checked' : ''} /> Pendências
            </label>
            <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;">
              <input type="checkbox" id="tmPermChamados" ${perms.chamados !== false ? 'checked' : ''} /> Chamados
            </label>
            <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;">
              <input type="checkbox" id="tmPermRelatorio" ${perms.relatorio !== false ? 'checked' : ''} /> Relatórios PDF
            </label>
          </div>
        </div>
      </div>

      <button class="btn-primary-blue" onclick="saveTeamMember('${escapeAttr(editId)}')">
        ${existing ? 'Salvar Alterações' : 'Cadastrar Membro'}
      </button>
    `
  };
  renderAll();
}
export async function syncTeamMemberCloud(member, isUpdate = false) {
  if (!window.CondoCloud || !window.CondoCloud.isCloudEnabled() || !AppState.db.currentUser.admin?.id) return;
  if (isInspectorUser()) return;
  const cleanCpf = String(member.cpf || '').replace(/\D/g, '');
  const formattedCpf = formatCPFFromDigits(cleanCpf);
  const firstCondo = (AppState.db.condos || [])[0];
  if (!firstCondo) {
    showToast('Cadastre ao menos 1 condomínio antes de sincronizar membros na nuvem.');
    return;
  }
  if (isUpdate) {
    await syncDeleteResident(member.id);
  }
  await syncCreateResident({
    id: member.id,
    condoId: firstCondo.id,
    condoName: member.teamRole === 'admin' ? 'Todos' : ((member.condos || []).join(', ') || firstCondo.name),
    fullName: member.name,
    cpf: formattedCpf,
    email: '',
    unit: '__VISTORIADOR__:' + JSON.stringify({
      role: member.teamRole === 'admin' ? 'admin' : 'inspector',
      active: member.active !== false,
      condos: member.teamRole === 'admin' ? ['Todos'] : (member.condos || []),
      permissions: member.permissions || {},
      password: member.password
    }),
    password: member.password
  });
}
export async function saveTeamMember(editId = '') {
  const teamRole = document.getElementById('tmRoleSelect')?.value === 'admin' ? 'admin' : 'inspector';
  const name = document.getElementById('tmNameInput')?.value.trim() || '';
  const rawCpf = document.getElementById('tmCpfInput')?.value.trim() || '';
  const cleanCpf = rawCpf.replace(/\D/g, '');
  if (!name || cleanCpf.length !== 11) {
    showToast('Informe o nome completo e um CPF válido (11 dígitos).');
    return;
  }

  const condos = teamRole === 'admin'
    ? ['Todos']
    : Array.from(document.querySelectorAll('.tm-condo-cb:checked')).map(cb => cb.value);
  if (teamRole !== 'admin' && condos.length === 0) {
    showToast('Selecione ao menos um condomínio para o vistoriador.');
    return;
  }

  const permissions = teamRole === 'admin'
    ? { dashboard: true, agenda: true, vistoria: true, pendencias: true, chamados: true, relatorio: true }
    : {
        dashboard: true,
        agenda: Boolean(document.getElementById('tmPermAgenda')?.checked),
        vistoria: Boolean(document.getElementById('tmPermVistoria')?.checked),
        pendencias: Boolean(document.getElementById('tmPermPendencias')?.checked),
        chamados: Boolean(document.getElementById('tmPermChamados')?.checked),
        relatorio: Boolean(document.getElementById('tmPermRelatorio')?.checked)
      };

  if (!Array.isArray(AppState.db.teamMembers)) AppState.db.teamMembers = [];
  const duplicate = AppState.db.teamMembers.find(m =>
    m.id !== editId && String(m.cpf || '').replace(/\D/g, '') === cleanCpf
  );
  if (duplicate) {
    showToast('Já existe um membro cadastrado com este CPF.');
    return;
  }

  const initialPassword = cleanCpf.slice(0, 6);
  let targetMember = null;
  if (editId) {
    const existing = AppState.db.teamMembers.find(m => m.id === editId);
    if (existing) {
      existing.name = name;
      existing.cpf = cleanCpf;
      existing.teamRole = teamRole;
      existing.role = teamRole === 'admin' ? 'Administrador' : 'Vistoriador';
      existing.condos = condos;
      existing.permissions = permissions;
      if (!existing.password) existing.password = initialPassword;
      targetMember = existing;
    }
    showToast(`Permissões de "${name}" atualizadas!`);
  } else {
    targetMember = {
      id: 'tm-' + Date.now(),
      name,
      cpf: cleanCpf,
      password: initialPassword,
      teamRole,
      role: teamRole === 'admin' ? 'Administrador' : 'Vistoriador',
      active: true,
      condos,
      permissions,
      createdAt: todayFormatted()
    };
    AppState.db.teamMembers.push(targetMember);
    showToast(`${teamRole === 'admin' ? 'Administrador' : 'Vistoriador'} "${name}" cadastrado! Senha inicial: ${initialPassword}`);
  }

  window.CondoData.saveDB(AppState.db);
  closeModal();
  if (targetMember) {
    await syncTeamMemberCloud(targetMember, Boolean(editId));
  }
}
export async function toggleTeamMemberActive(memberId) {
  const m = (AppState.db.teamMembers || []).find(x => x.id === memberId);
  if (!m) return;
  m.active = m.active === false;
  window.CondoData.saveDB(AppState.db);
  showToast(m.active ? `Acesso de "${m.name}" ativado.` : `Acesso de "${m.name}" desativado.`);
  renderAll();
  await syncTeamMemberCloud(m, true);
}
export async function resetTeamMemberPassword(memberId) {
  const m = (AppState.db.teamMembers || []).find(x => x.id === memberId);
  if (!m) return;
  const newPass = String(m.cpf || '').replace(/\D/g, '').slice(0, 6);
  m.password = newPass;
  window.CondoData.saveDB(AppState.db);
  showToast(`Senha de "${m.name}" redefinida para ${newPass} (6 primeiros dígitos do CPF).`);
  renderAll();
  await syncTeamMemberCloud(m, true);
}
export async function deleteTeamMember(memberId) {
  AppState.db.teamMembers = (AppState.db.teamMembers || []).filter(x => x.id !== memberId);
  window.CondoData.saveDB(AppState.db);
  showToast('Membro removido da equipe.');
  renderAll();
  if (window.CondoCloud && window.CondoCloud.isCloudEnabled() && !isInspectorUser()) {
    await syncDeleteResident(memberId);
  }
}
