import { filterByInspectorCondos, hasAdminPermission, isInspectorUser } from '../permissions.js';
import { renderAll } from '../render.js';
import { AppState } from '../state.js';
import { escapeAttr } from '../../utils/dom.js';
import { Icons } from '../../utils/icons.js';

export function renderAdmDashboard() {
  const isInsp = isInspectorUser();
  const totalCondos = AppState.db.condos.length;
  const totalResidents = (AppState.db.residents || []).length;
  const totalUnits = AppState.db.condos.reduce((acc, c) => acc + Number(c.units || 0), 0);
  const occupiedSet = new Set(
    (AppState.db.residents || [])
      .map(r => `${String(r.condoName || '').trim().toLowerCase()}|${String(r.unit || '').trim().toLowerCase()}`)
      .filter(k => !k.endsWith('|') && !k.endsWith('|a definir'))
  );
  const rawOccupied = occupiedSet.size > 0 ? occupiedSet.size : totalResidents;
  const occupiedUnits = totalUnits > 0 ? Math.min(totalUnits, rawOccupied) : rawOccupied;
  const vacantUnits = Math.max(0, totalUnits - occupiedUnits);

  const visibleInspections = filterByInspectorCondos(AppState.db.inspections);
  const visibleTickets = filterByInspectorCondos(AppState.db.tickets);
  const visiblePendings = filterByInspectorCondos(AppState.db.pendings);

  const totalInspections = visibleInspections.length;
  const doneInspections = visibleInspections.filter(i => i.status === 'Concluída').length;
  const pendInspections = totalInspections - doneInspections;

  const activeTickets = visibleTickets.filter(t => t.status !== 'Concluído').length;
  const activePendings = visiblePendings.filter(p => p.status !== 'Resolvida').length;
  const allowedCondos = AppState.db.currentUser?.admin?.allowedCondos || [];

  return `
    ${isInsp ? `
      <div class="app-card" style="margin-bottom:16px;background:#eff6ff;border-color:#bfdbfe;">
        <div style="font-size:13.5px;font-weight:700;color:#1e40af;">
          📋 Acesso de Vistoriador · Condomínios liberados: ${allowedCondos.includes('Todos') ? 'Todos' : (allowedCondos.join(', ') || 'Nenhum')}
        </div>
      </div>
    ` : ''}

    <div class="kpi-grid-2x3">
      ${!isInsp ? `
        <div class="kpi-card" onclick="navigateAdmin('adm-condominios')">
          <div class="kpi-top">🏢 Condomínios</div>
          <div class="kpi-number">${totalCondos}</div>
          <div class="kpi-sub pos">Gerenciar carteira →</div>
        </div>

        <div class="kpi-card" onclick="navigateAdmin('adm-condominos')">
          <div class="kpi-top">👥 Moradores</div>
          <div class="kpi-number">${totalResidents}</div>
          <div class="kpi-sub pos">Cadastrar moradores →</div>
        </div>

        <div class="kpi-card" onclick="navigateAdmin('adm-condominios')">
          <div class="kpi-top">🔑 Unidades (${totalUnits})</div>
          <div class="kpi-number">${occupiedUnits}</div>
          <div class="kpi-sub">
            <span style="color:#059669;">✓ ${occupiedUnits} ocupadas</span> ·
            <span style="color:#d97706;">🏷️ ${vacantUnits} vazias p/ locação</span>
          </div>
        </div>
      ` : ''}

      ${hasAdminPermission('agenda') ? `
        <div class="kpi-card" onclick="navigateAdmin('adm-agenda')">
          <div class="kpi-top">📋 Vistorias</div>
          <div class="kpi-number">${totalInspections}</div>
          <div class="kpi-sub">
            <span style="color:#059669;">✓ ${doneInspections} concluídas</span>
            <span style="color:#d97706;">⏳ ${pendInspections} pendentes</span>
          </div>
        </div>
      ` : ''}

      ${hasAdminPermission('chamados') ? `
        <div class="kpi-card" onclick="navigateAdmin('adm-chamados')">
          <div class="kpi-top">🔧 Chamados Ativos</div>
          <div class="kpi-number">${activeTickets}</div>
          <div class="kpi-sub">Total registrado: ${visibleTickets.length}</div>
        </div>
      ` : ''}

      ${hasAdminPermission('pendencias') ? `
        <div class="kpi-card" onclick="navigateAdmin('adm-pendencias')">
          <div class="kpi-top">⚠️ Pendências</div>
          <div class="kpi-number">${activePendings}</div>
          <div class="kpi-sub">Aguardando solução</div>
        </div>
      ` : ''}

      ${hasAdminPermission('relatorio') ? `
        <div class="kpi-card" onclick="navigateAdmin('adm-relatorio')">
          <div class="kpi-top">📑 Relatórios PDF</div>
          <div class="kpi-number">${doneInspections}</div>
          <div class="kpi-sub pos">Consultar laudos →</div>
        </div>
      ` : ''}
    </div>

    <div class="section-header-row">
      <h3>${isInsp ? 'Ações Rápidas do Vistoriador' : 'Cadastros Rápidos da Administradora'}</h3>
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px;">
      ${!isInsp ? `
        <button class="btn-outline-sm" style="padding:14px;" onclick="openNewCondoModal()">🏢 + Cadastrar Condomínio</button>
        <button class="btn-outline-sm" style="padding:14px;" onclick="openNewResidentModal()">👥 + Cadastrar Morador</button>
        <button class="btn-outline-sm" style="padding:14px;" onclick="navigateAdmin('adm-equipe')">🛡️ Gerenciar Equipe</button>
      ` : ''}
      ${hasAdminPermission('agenda') ? `<button class="btn-outline-sm" style="padding:14px;" onclick="openNewInspectionModal()">📋 + Agendar Vistoria</button>` : ''}
      ${hasAdminPermission('pendencias') ? `<button class="btn-outline-sm" style="padding:14px;" onclick="openNewPendingModal()">⚠️ + Registrar Pendência</button>` : ''}
      ${!isInsp ? `
        <button class="btn-outline-sm" style="padding:14px;" onclick="openNewNoticeModal()">📢 + Publicar Comunicado</button>
        <button class="btn-outline-sm" style="padding:14px;" onclick="openNewSpaceModal()">🏛️ + Cadastrar Área Comum</button>
        <button class="btn-outline-sm" style="padding:14px;" onclick="openNewDocumentModal()">📁 + Publicar Documento</button>
      ` : ''}
    </div>
  `;
}
export function openCondoDashboard(condoId) {
  AppState.selectedCondoId = condoId;
  AppState.activeModal = null;
  renderAll();
}
export function renderCondoDashboard(c) {
  const condoNameLower = String(c.name || '').trim().toLowerCase();
  const condoResidents = (AppState.db.residents || []).filter(r =>
    r.condoId === c.id || String(r.condoName || '').trim().toLowerCase() === condoNameLower
  );
  const totalUnits = Number(c.units || 0);
  const occupiedSet = new Set(
    condoResidents
      .map(r => String(r.unit || '').trim().toLowerCase())
      .filter(u => u && u !== 'a definir')
  );
  const rawOccupied = occupiedSet.size > 0 ? occupiedSet.size : condoResidents.length;
  const occupiedUnits = totalUnits > 0 ? Math.min(totalUnits, rawOccupied) : rawOccupied;
  const vacantUnits = Math.max(0, totalUnits - occupiedUnits);

  const condoInspections = (AppState.db.inspections || []).filter(i =>
    String(i.condoName || '').trim().toLowerCase() === condoNameLower
  );
  const doneInspections = condoInspections.filter(i => i.status === 'Concluída').length;
  const pendInspections = condoInspections.length - doneInspections;

  const condoTickets = (AppState.db.tickets || []).filter(t =>
    String(t.condoName || '').trim().toLowerCase() === condoNameLower
  );
  const openTicketsList = condoTickets.filter(t => t.status !== 'Concluído');
  const newTicketsCount = condoTickets.filter(t => String(t.status || '').trim().toLowerCase() === 'aberto').length;
  const doneTicketsCount = condoTickets.filter(t => t.status === 'Concluído').length;

  const condoPendings = (AppState.db.pendings || []).filter(p =>
    String(p.condoName || '').trim().toLowerCase() === condoNameLower
  );
  const openPendingsList = condoPendings.filter(p => p.status !== 'Resolvida');
  const urgentPendingsCount = openPendingsList.filter(p => p.priority === 'Urgente').length;
  const resolvedPendingsCount = condoPendings.filter(p => p.status === 'Resolvida').length;

  const condoSpaces = (AppState.db.spaces || []).filter(sp => {
    const spCondo = String(sp.condoName || '').trim().toLowerCase();
    return !spCondo || spCondo === 'todos' || spCondo === condoNameLower;
  });
  const condoReservationsCount = condoSpaces.reduce((acc, sp) => acc + (sp.reservations || []).length, 0);

  const conformity = Number(c.conformity !== undefined ? c.conformity : 100);

  return `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:16px;">
      <button class="btn-outline-sm" onclick="AppState.selectedCondoId=null; renderAll();">
        ← Voltar para Condomínios
      </button>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn-solid-sm" onclick="openNewResidentModal('${c.id}')">👥 + Morador</button>
        <button class="btn-outline-sm" onclick="openNewSpaceModal('${escapeAttr(c.name)}')">📅 + Área Comum</button>
        <button class="btn-outline-sm" onclick="openNewInspectionModal('${escapeAttr(c.name)}')">📋 Agendar Vistoria</button>
        <button class="btn-outline-sm" onclick="openNewPendingModal('${escapeAttr(c.name)}')">⚠️ + Pendência</button>
        <button class="btn-outline-sm" onclick="exportCondoFullReport('${c.id}')">📄 Exportar Relatório Completo</button>
        <button class="btn-outline-sm" onclick="openCondoDetailModal('${c.id}')">⚙️ Gerenciar / Excluir</button>
      </div>
    </div>

    <div class="app-card" style="margin-bottom:18px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
        <div style="display:flex;align-items:center;gap:14px;">
          <div class="shortcut-icon blue" style="flex-shrink:0;">${Icons.building}</div>
          <div>
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <h3 style="font-size:18px;font-weight:800;color:#0f172a;">${c.name}</h3>
              <span class="status-badge ${c.status === 'Ativo' ? 'paid' : 'open'}">${c.status}</span>
            </div>
            <p style="font-size:13px;color:#475569;margin-top:4px;">
              📍 ${c.address || c.city || 'Endereço não informado'}${c.city && c.address ? ` · ${c.city}` : ''}
            </p>
            <p style="font-size:12.5px;color:#64748b;margin-top:2px;">
              👤 Síndico: <strong>${c.syndic || 'Não informado'}</strong>
            </p>
          </div>
        </div>
      </div>
    </div>

    <div class="kpi-grid-2x3">
      <div class="kpi-card" onclick="AppState.condominosCondoFilter='${escapeAttr(c.id)}'; navigateAdmin('adm-condominos');">
        <div class="kpi-top">🔑 Unidades (${totalUnits})</div>
        <div class="kpi-number">${occupiedUnits} <span style="font-size:14px;font-weight:600;color:#64748b;">ocupadas</span></div>
        <div class="kpi-sub ${vacantUnits > 0 ? 'warn' : 'pos'}">${vacantUnits} para locação</div>
      </div>

      <div class="kpi-card" onclick="AppState.condominosCondoFilter='${escapeAttr(c.id)}'; navigateAdmin('adm-condominos');">
        <div class="kpi-top">👥 Moradores</div>
        <div class="kpi-number">${condoResidents.length}</div>
        <div class="kpi-sub pos">Gerenciar moradores →</div>
      </div>

      <div class="kpi-card" onclick="navigateAdmin('adm-areas-comuns'); AppState.admSpacesCondoFilter='${escapeAttr(c.name)}'; renderAll();">
        <div class="kpi-top">📅 Área Comum</div>
        <div class="kpi-number">${condoSpaces.length}</div>
        <div class="kpi-sub pos">${condoReservationsCount} reserva(s) · Criar / Gerenciar →</div>
      </div>

      <div class="kpi-card" onclick="AppState.admAgendaCondoFilter='${escapeAttr(c.name)}'; navigateAdmin('adm-agenda');">
        <div class="kpi-top">📋 Vistorias</div>
        <div class="kpi-number">${condoInspections.length}</div>
        <div class="kpi-sub pos">${doneInspections} concluídas · ${pendInspections} agendadas</div>
      </div>

      <div class="kpi-card" onclick="AppState.admTicketsCondoFilter='${escapeAttr(c.name)}'; navigateAdmin('adm-chamados');">
        <div class="kpi-top">🔧 Chamados</div>
        <div class="kpi-number">${openTicketsList.length}</div>
        <div class="kpi-sub ${newTicketsCount > 0 ? 'warn' : 'pos'}">${newTicketsCount} novos · ${doneTicketsCount} concluídos</div>
      </div>

      <div class="kpi-card" onclick="AppState.admPendingsCondoFilter='${escapeAttr(c.name)}'; navigateAdmin('adm-pendencias');">
        <div class="kpi-top">⚠️ Pendências</div>
        <div class="kpi-number">${openPendingsList.length}</div>
        <div class="kpi-sub ${urgentPendingsCount > 0 ? 'warn' : 'pos'}">${urgentPendingsCount} urgentes · ${resolvedPendingsCount} concluídas</div>
      </div>

      <div class="kpi-card" onclick="openCondoDetailModal('${c.id}')">
        <div class="kpi-top">📊 Conformidade</div>
        <div class="kpi-number">${conformity}%</div>
        <div class="kpi-sub ${conformity >= 80 ? 'pos' : 'warn'}">Status: ${c.status}</div>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;margin-top:18px;">
      <div class="app-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <h4 style="font-size:15px;font-weight:700;color:#0f172a;">⚠️ Pendências em Aberto (${openPendingsList.length})</h4>
          <button class="btn-outline-sm" onclick="AppState.admPendingsCondoFilter='${escapeAttr(c.name)}'; navigateAdmin('adm-pendencias');">Ver todas →</button>
        </div>
        ${openPendingsList.length === 0 ? `
          <p style="font-size:13px;color:#64748b;">Nenhuma pendência em aberto neste condomínio.</p>
        ` : openPendingsList.slice(0, 5).map(p => `
          <div class="clickable" onclick="openPendingDetailModal('${p.id}')" style="padding:10px;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:8px;background:#f8fafc;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <strong style="font-size:13.5px;color:#0f172a;">${p.title}</strong>
              <span class="status-badge ${p.priority === 'Urgente' ? 'overdue' : p.priority === 'Baixa' ? 'info' : 'open'}">${p.priority}</span>
            </div>
            <div style="font-size:12px;color:#64748b;margin-top:4px;">${p.subtitle}</div>
          </div>
        `).join('')}
      </div>

      <div class="app-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <h4 style="font-size:15px;font-weight:700;color:#0f172a;">🔧 Chamados Recentes (${condoTickets.length})</h4>
          <button class="btn-outline-sm" onclick="AppState.admTicketsCondoFilter='${escapeAttr(c.name)}'; navigateAdmin('adm-chamados');">Ver todos →</button>
        </div>
        ${condoTickets.length === 0 ? `
          <p style="font-size:13px;color:#64748b;">Nenhum chamado registrado neste condomínio.</p>
        ` : condoTickets.slice(0, 5).map(t => `
          <div class="clickable" onclick="openTicketModal('admin', '${t.id}')" style="padding:10px;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:8px;background:#f8fafc;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <strong style="font-size:13.5px;color:#0f172a;">${t.id} · ${t.title}</strong>
              <span class="status-badge ${t.status === 'Concluído' ? 'paid' : t.status === 'Em andamento' ? 'open' : 'info'}">${t.status}</span>
            </div>
            <div style="font-size:12px;color:#64748b;margin-top:4px;">Unidade ${t.unit || '-'} · ${t.author || 'Morador'} · ${t.date}</div>
          </div>
        `).join('')}
      </div>
    </div>

    <div class="app-card" style="margin-top:16px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <h4 style="font-size:15px;font-weight:700;color:#0f172a;">📋 Vistorias do Condomínio (${condoInspections.length})</h4>
        <button class="btn-outline-sm" onclick="AppState.admAgendaCondoFilter='${escapeAttr(c.name)}'; navigateAdmin('adm-agenda');">Abrir Agenda →</button>
      </div>
      ${condoInspections.length === 0 ? `
        <p style="font-size:13px;color:#64748b;">Nenhuma vistoria agendada ou realizada para este condomínio.</p>
      ` : `
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px;">
          ${condoInspections.slice(0, 6).map(ins => `
            <div class="clickable" onclick="AppState.activeInspectionId='${ins.id}'; navigateAdmin('adm-vistoria');" style="padding:10px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <strong style="font-size:13px;color:#0f172a;">${ins.type || 'Vistoria'}</strong>
                <span class="status-badge ${ins.status === 'Concluída' ? 'paid' : 'open'}">${ins.status}</span>
              </div>
              <div style="font-size:12px;color:#64748b;margin-top:4px;">📅 ${ins.date}${ins.time ? ` às ${ins.time}` : ''} · ${ins.inspector || 'Vistoriador'}</div>
            </div>
          `).join('')}
        </div>
      `}
    </div>
  `;
}
