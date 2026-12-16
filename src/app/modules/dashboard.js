import { getAdminPlanLimits } from './billing.js';
import { filterByInspectorCondos, hasAdminPermission, isInspectorUser } from '../permissions.js';
import { renderAll } from '../render.js';
import { AppState } from '../state.js';
import { escapeAttr } from '../../utils/dom.js';
import { Icons } from '../../utils/icons.js';

export function renderAdmDashboard() {
  const isInsp = isInspectorUser();
  const condoFilter = AppState.admDashboardCondoFilter || 'Todos';
  const condoFilterLower = condoFilter.trim().toLowerCase();
  const byCondo = (arr, field = 'condoName') => {
    const list = Array.isArray(arr) ? arr : [];
    if (condoFilter === 'Todos') return list;
    return list.filter(x => String(x?.[field] || '').trim().toLowerCase() === condoFilterLower);
  };

  const filteredCondos = byCondo(AppState.db.condos, 'name');
  const filteredResidents = byCondo(AppState.db.residents).filter(r => !String(r.unit || '').startsWith('__VISTORIADOR__:'));
  const totalCondos = filteredCondos.length;
  const totalResidents = filteredResidents.length;
  const totalUnits = filteredCondos.reduce((acc, c) => acc + Number(c.units || 0), 0);
  const occupiedSet = new Set(
    filteredResidents
      .map(r => `${String(r.condoName || '').trim().toLowerCase()}|${String(r.unit || '').trim().toLowerCase()}`)
      .filter(k => !k.endsWith('|') && !k.endsWith('|a definir'))
  );
  const rawOccupied = occupiedSet.size > 0 ? occupiedSet.size : totalResidents;
  const occupiedUnits = totalUnits > 0 ? Math.min(totalUnits, rawOccupied) : rawOccupied;
  const vacantUnits = Math.max(0, totalUnits - occupiedUnits);

  const visibleInspections = byCondo(filterByInspectorCondos(AppState.db.inspections));
  const visibleTickets = byCondo(filterByInspectorCondos(AppState.db.tickets));
  const visiblePendings = byCondo(filterByInspectorCondos(AppState.db.pendings));

  const totalInspections = visibleInspections.length;
  const doneInspections = visibleInspections.filter(i => String(i.status || '').startsWith('Concluída')).length;
  const pendInspections = totalInspections - doneInspections;

  const openTicketsList = visibleTickets.filter(t => t.status !== 'Concluído');
  const openPendingsList = visiblePendings.filter(p => p.status !== 'Resolvida');
  const upcomingInspections = visibleInspections.filter(i => !String(i.status || '').startsWith('Concluída'));

  const activeTickets = openTicketsList.length;
  const activePendings = openPendingsList.length;
  const allowedCondos = AppState.db.currentUser?.admin?.allowedCondos || [];

  // 8º card: Uso do Plano (sempre sobre o total da carteira do gestor)
  const limits = getAdminPlanLimits();
  const allCondosCount = (AppState.db.condos || []).length;
  const allUnitsCount = (AppState.db.residents || []).filter(r => !String(r.unit || '').startsWith('__VISTORIADOR__:')).length;
  const isCondosUnlimited = !Number.isFinite(limits.maxCondos) || limits.maxCondos < 0 || limits.maxCondos >= 999999;
  const isUnitsUnlimited = !Number.isFinite(limits.maxUnits) || limits.maxUnits < 0 || limits.maxUnits >= 999999;
  const condosPct = isCondosUnlimited || limits.maxCondos <= 0 ? 18 : Math.min(100, Math.round((allCondosCount / limits.maxCondos) * 100));
  const unitsPct = isUnitsUnlimited || limits.maxUnits <= 0 ? 18 : Math.min(100, Math.round((allUnitsCount / limits.maxUnits) * 100));
  const condosBarColor = isCondosUnlimited ? '#0284c7' : condosPct >= 90 ? '#dc2626' : condosPct >= 75 ? '#d97706' : '#2563eb';
  const unitsBarColor = isUnitsUnlimited ? '#059669' : unitsPct >= 90 ? '#dc2626' : unitsPct >= 75 ? '#d97706' : '#059669';

  const feedTab = AppState.admDashboardFeedTab === 'pendencias' ? 'pendencias' : 'chamados';

  return `
    ${isInsp ? `
      <div class="app-card" style="margin-bottom:16px;background:#eff6ff;border-color:#bfdbfe;">
        <div style="font-size:13.5px;font-weight:700;color:#1e40af;">
          📋 Acesso de Vistoriador · Condomínios liberados: ${allowedCondos.includes('Todos') ? 'Todos' : (allowedCondos.join(', ') || 'Nenhum')}
        </div>
      </div>
    ` : ''}

    <div class="kpi-grid-4x2">
      ${!isInsp ? `
        <div class="kpi-card kpi-card-modern" onclick="navigateAdmin('adm-condominios')">
          <div class="kpi-top-row">
            <span class="kpi-label-txt">Condomínios</span>
            <span class="kpi-icon-badge tone-blue">${Icons.building}</span>
          </div>
          <div class="kpi-number">${totalCondos}</div>
          <div class="kpi-sub pos">Gerenciar carteira →</div>
        </div>

        <div class="kpi-card kpi-card-modern" onclick="navigateAdmin('adm-condominos')">
          <div class="kpi-top-row">
            <span class="kpi-label-txt">Moradores</span>
            <span class="kpi-icon-badge tone-purple">${Icons.users}</span>
          </div>
          <div class="kpi-number">${totalResidents}</div>
          <div class="kpi-sub pos">Cadastrar moradores →</div>
        </div>

        <div class="kpi-card kpi-card-modern" onclick="navigateAdmin('adm-condominios')">
          <div class="kpi-top-row">
            <span class="kpi-label-txt">Unidades (${totalUnits})</span>
            <span class="kpi-icon-badge tone-amber">${Icons.key}</span>
          </div>
          <div class="kpi-number">${occupiedUnits}</div>
          <div class="kpi-sub kpi-split-sub">
            <span style="color:#059669;font-weight:600;">✓ ${occupiedUnits} ocupadas</span>
            <span style="color:#d97706;font-weight:600;">• ${vacantUnits} vazias</span>
          </div>
        </div>
      ` : ''}

      ${hasAdminPermission('agenda') ? `
        <div class="kpi-card kpi-card-modern" onclick="navigateAdmin('adm-agenda')">
          <div class="kpi-top-row">
            <span class="kpi-label-txt">Vistorias</span>
            <span class="kpi-icon-badge tone-emerald">${Icons.clipboard}</span>
          </div>
          <div class="kpi-number">${totalInspections}</div>
          <div class="kpi-sub kpi-split-sub">
            <span style="color:#059669;font-weight:600;">✓ ${doneInspections} concluídas</span>
            <span style="color:#d97706;font-weight:600;">• ${pendInspections} pendentes</span>
          </div>
        </div>
      ` : ''}

      ${hasAdminPermission('chamados') ? `
        <div class="kpi-card kpi-card-modern" onclick="navigateAdmin('adm-chamados')">
          <div class="kpi-top-row">
            <span class="kpi-label-txt">Chamados Ativos</span>
            <span class="kpi-icon-badge tone-cyan">${Icons.megaphone}</span>
          </div>
          <div class="kpi-number">${activeTickets}</div>
          <div class="kpi-sub">Total registrado: ${visibleTickets.length}</div>
        </div>
      ` : ''}

      ${hasAdminPermission('pendencias') ? `
        <div class="kpi-card kpi-card-modern" onclick="navigateAdmin('adm-pendencias')">
          <div class="kpi-top-row">
            <span class="kpi-label-txt">Pendências</span>
            <span class="kpi-icon-badge tone-orange">${Icons.wrench}</span>
          </div>
          <div class="kpi-number">${activePendings}</div>
          <div class="kpi-sub">Aguardando solução</div>
        </div>
      ` : ''}

      ${hasAdminPermission('relatorio') ? `
        <div class="kpi-card kpi-card-modern" onclick="navigateAdmin('adm-relatorio')">
          <div class="kpi-top-row">
            <span class="kpi-label-txt">Relatórios PDF</span>
            <span class="kpi-icon-badge tone-indigo">${Icons.doc}</span>
          </div>
          <div class="kpi-number">${doneInspections}</div>
          <div class="kpi-sub pos">Consultar laudos →</div>
        </div>
      ` : ''}

      ${!isInsp ? `
        <div class="kpi-card kpi-card-modern kpi-plan-card" onclick="navigateAdmin('adm-condominios')">
          <div class="kpi-top-row">
            <span class="kpi-label-txt">Uso do Plano</span>
            <span class="kpi-icon-badge tone-sky">${Icons.layers}</span>
          </div>
          <div class="kpi-plan-name">${escapeAttr(limits.name)}</div>
          <div class="kpi-plan-bars">
            <div class="kpi-plan-row">
              <div class="kpi-plan-row-head">
                <span>Condomínios</span>
                <strong>${allCondosCount} / ${isCondosUnlimited ? 'Ilimitado' : limits.maxCondos}</strong>
              </div>
              <div class="kpi-plan-track"><div class="kpi-plan-fill" style="width:${condosPct}%;background:${condosBarColor};"></div></div>
            </div>
            <div class="kpi-plan-row">
              <div class="kpi-plan-row-head">
                <span>Unidades</span>
                <strong>${allUnitsCount} / ${isUnitsUnlimited ? 'Ilimitado' : limits.maxUnits}</strong>
              </div>
              <div class="kpi-plan-track"><div class="kpi-plan-fill" style="width:${unitsPct}%;background:${unitsBarColor};"></div></div>
            </div>
          </div>
        </div>
      ` : ''}
    </div>

    <div class="section-header-row">
      <h3>${isInsp ? 'Ações Rápidas do Vistoriador' : 'Cadastros Rápidos da Administradora'}</h3>
    </div>

    <div class="quick-actions-grid">
      ${!isInsp ? `
        <button class="quick-action-btn" onclick="openNewCondoModal()">
          <span class="qa-ico tone-blue">${Icons.building}</span>
          <span>+ Cadastrar Condomínio</span>
        </button>
        <button class="quick-action-btn" onclick="openNewResidentModal()">
          <span class="qa-ico tone-purple">${Icons.users}</span>
          <span>+ Cadastrar Morador</span>
        </button>
        <button class="quick-action-btn" onclick="navigateAdmin('adm-equipe')">
          <span class="qa-ico tone-indigo">${Icons.users}</span>
          <span>Gerenciar Equipe</span>
        </button>
      ` : ''}
      ${hasAdminPermission('agenda') ? `
        <button class="quick-action-btn" onclick="openNewInspectionModal()">
          <span class="qa-ico tone-emerald">${Icons.clipboard}</span>
          <span>+ Agendar Vistoria</span>
        </button>
      ` : ''}
      ${hasAdminPermission('pendencias') ? `
        <button class="quick-action-btn" onclick="openNewPendingModal()">
          <span class="qa-ico tone-orange">${Icons.wrench}</span>
          <span>+ Registrar Pendência</span>
        </button>
      ` : ''}
      ${!isInsp ? `
        <button class="quick-action-btn" onclick="openNewNoticeModal()">
          <span class="qa-ico tone-cyan">${Icons.megaphone}</span>
          <span>+ Publicar Comunicado</span>
        </button>
        <button class="quick-action-btn" onclick="openNewSpaceModal()">
          <span class="qa-ico tone-teal">${Icons.pool}</span>
          <span>+ Cadastrar Área Comum</span>
        </button>
        <button class="quick-action-btn" onclick="openNewDocumentModal()">
          <span class="qa-ico tone-amber">${Icons.doc}</span>
          <span>+ Publicar Documento</span>
        </button>
      ` : ''}
    </div>

    <div class="dash-bottom-grid">
      <div class="app-card dash-feed-card">
        <div class="dash-feed-header">
          <div class="dash-feed-tabs">
            <button type="button" class="dash-feed-tab ${feedTab === 'chamados' ? 'active' : ''}" onclick="AppState.admDashboardFeedTab='chamados';renderAll();">
              Chamados Recentes (${openTicketsList.length})
            </button>
            <button type="button" class="dash-feed-tab ${feedTab === 'pendencias' ? 'active' : ''}" onclick="AppState.admDashboardFeedTab='pendencias';renderAll();">
              Pendências (${openPendingsList.length})
            </button>
          </div>
          <button type="button" class="btn-outline-sm" style="font-size:12px;padding:5px 10px;" onclick="navigateAdmin('${feedTab === 'chamados' ? 'adm-chamados' : 'adm-pendencias'}')">
            Ver todos →
          </button>
        </div>

        ${feedTab === 'chamados' ? (
          openTicketsList.length === 0 ? `
            <div class="dash-empty-box">
              <p>Nenhum chamado ativo encontrado${condoFilter !== 'Todos' ? ` em ${escapeAttr(condoFilter)}` : ''}.</p>
              ${hasAdminPermission('chamados') ? `<button type="button" class="btn-solid-sm" onclick="openAdminNewTicketModal()">+ Registrar Chamado</button>` : ''}
            </div>
          ` : `
            <div class="dash-feed-list">
              ${openTicketsList.slice(0, 5).map(t => `
                <div class="dash-feed-item" onclick="openTicketModal('admin', '${t.id}')">
                  <div class="dash-feed-main">
                    <strong>${escapeAttr(t.title || 'Chamado')}</strong>
                    <span>${escapeAttr(t.condoName || 'Condomínio')}${t.unit ? ` · ${escapeAttr(t.unit)}` : ''} · ${escapeAttr(t.date || '')}</span>
                  </div>
                  <span class="status-badge ${t.status === 'Em andamento' ? 'open' : 'info'}">${escapeAttr(t.status || 'Aberto')}</span>
                </div>
              `).join('')}
            </div>
          `
        ) : (
          openPendingsList.length === 0 ? `
            <div class="dash-empty-box">
              <p>Nenhuma pendência em aberto${condoFilter !== 'Todos' ? ` em ${escapeAttr(condoFilter)}` : ''}.</p>
              ${hasAdminPermission('pendencias') ? `<button type="button" class="btn-solid-sm" onclick="openNewPendingModal()">+ Registrar Pendência</button>` : ''}
            </div>
          ` : `
            <div class="dash-feed-list">
              ${openPendingsList.slice(0, 5).map(p => `
                <div class="dash-feed-item" onclick="openPendingDetailModal('${p.id}')">
                  <div class="dash-feed-main">
                    <strong>${escapeAttr(p.title || 'Pendência')}</strong>
                    <span>${escapeAttr(p.condoName || 'Condomínio')} · ${escapeAttr(p.date || '')}</span>
                  </div>
                  <span class="status-badge ${p.priority === 'Urgente' || p.priority === 'Alta' ? 'overdue' : 'open'}">${escapeAttr(p.priority || 'Média')}</span>
                </div>
              `).join('')}
            </div>
          `
        )}
      </div>

      <div class="app-card dash-feed-card">
        <div class="dash-feed-header">
          <h4 style="margin:0;font-size:15px;font-weight:800;color:#0f172a;">Próximas Vistorias (${upcomingInspections.length})</h4>
          ${hasAdminPermission('agenda') ? `
            <button type="button" class="btn-outline-sm" style="font-size:12px;padding:5px 10px;" onclick="openNewInspectionModal()">+ Agendar Vistoria</button>
          ` : ''}
        </div>

        ${upcomingInspections.length === 0 ? `
          <div class="dash-empty-box">
            <p>Nenhuma vistoria agendada no momento${condoFilter !== 'Todos' ? ` em ${escapeAttr(condoFilter)}` : ''}.</p>
            ${hasAdminPermission('agenda') ? `<button type="button" class="btn-solid-sm" onclick="openNewInspectionModal()">+ Agendar Vistoria</button>` : ''}
          </div>
        ` : `
          <div class="dash-feed-list">
            ${upcomingInspections.slice(0, 5).map(ins => `
              <div class="dash-feed-item" onclick="openInspectionScreen('${ins.id}')">
                <div class="dash-feed-main">
                  <strong>${escapeAttr(ins.type || 'Vistoria')}${ins.unit ? ` · ${escapeAttr(ins.unit)}` : ''}</strong>
                  <span>${escapeAttr(ins.condoName || 'Condomínio')} · ${escapeAttr(ins.date || '-')}${ins.time ? ` às ${escapeAttr(ins.time)}` : ''}</span>
                </div>
                <span class="status-badge ${ins.status === 'Em andamento' ? 'open' : 'info'}">${escapeAttr(ins.status || 'Pendente')}</span>
              </div>
            `).join('')}
          </div>
        `}
      </div>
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
              <strong style="font-size:13.5px;color:#0f172a;">${t.title}</strong>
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
