import { createPendingRecord, syncAdminRow, syncTicketRowCloud } from '../cloud-sync.js';
import { filterByInspectorCondos, hasAdminPermission } from '../permissions.js';
import { closeModal, renderAll } from '../render.js';
import { AppState } from '../state.js';
import { getTicketDeadlineInfo } from '../../utils/deadline.js';
import { escapeAttr } from '../../utils/dom.js';
import { todayFormatted } from '../../utils/format.js';
import { Icons } from '../../utils/icons.js';
import { showToast } from '../../utils/toast.js';

export function renderAdminNewTicketAlertCard() {
  if (!hasAdminPermission('chamados')) return '';
  const visibleTickets = filterByInspectorCondos(AppState.db.tickets || []);
  const openNewTickets = visibleTickets.filter(t => String(t.status || '').trim().toLowerCase() === 'aberto');
  if (openNewTickets.length === 0) return '';

  const alertClickAction = openNewTickets.length === 1
    ? `AppState.admTicketsTab='Abertos'; navigateAdmin('adm-chamados'); openTicketModal('admin', '${openNewTickets[0].id}');`
    : `AppState.admTicketsTab='Abertos'; navigateAdmin('adm-chamados');`;

  return `
    <div class="pulse-alert-card" onclick="${alertClickAction}">
      <div style="display:flex;align-items:center;gap:12px;">
        <span class="pulse-dot-red"></span>
        <div>
          <div style="font-size:14.5px;font-weight:800;color:#991b1b;">
            🚨 ${openNewTickets.length === 1 ? 'Novo chamado aberto por morador!' : `${openNewTickets.length} novos chamados abertos por moradores!`}
          </div>
          <div style="font-size:12.5px;color:#b91c1c;margin-top:2px;">
            ${openNewTickets.length === 1
              ? `${openNewTickets[0].condoName} (${openNewTickets[0].unit || 'Unidade'}) · ${openNewTickets[0].title}`
              : `Condomínios: ${Array.from(new Set(openNewTickets.map(t => t.condoName))).join(', ')} · Clique para atender`}
          </div>
        </div>
      </div>
      <span style="font-size:12.5px;font-weight:800;color:#dc2626;white-space:nowrap;">Abrir Chamado →</span>
    </div>
  `;
}
export function renderAdmChamados() {
  const allByRole = filterByInspectorCondos(AppState.db.tickets);
  const condoNamesSet = new Set();
  filterByInspectorCondos(AppState.db.condos, 'name').forEach(c => { if (c.name) condoNamesSet.add(c.name); });
  allByRole.forEach(t => { if (t.condoName) condoNamesSet.add(t.condoName); });
  const condoNames = Array.from(condoNamesSet);
  const selectedCondo = (AppState.admTicketsCondoFilter === 'Todos' || condoNames.includes(AppState.admTicketsCondoFilter))
    ? AppState.admTicketsCondoFilter
    : 'Todos';
  const visibleTickets = selectedCondo === 'Todos'
    ? allByRole
    : allByRole.filter(t => String(t.condoName || '').trim().toLowerCase() === selectedCondo.trim().toLowerCase());

  const openCount = visibleTickets.filter(t => t.status === 'Aberto').length;
  const inProgressCount = visibleTickets.filter(t => t.status === 'Em andamento').length;
  const doneCount = visibleTickets.filter(t => t.status === 'Concluído').length;

  const filtered = visibleTickets.filter(t => {
    const matchesSearch = t.title.toLowerCase().includes(AppState.admTicketsSearch.toLowerCase()) ||
                          t.id.toLowerCase().includes(AppState.admTicketsSearch.toLowerCase()) ||
                          t.condoName.toLowerCase().includes(AppState.admTicketsSearch.toLowerCase());
    if (!matchesSearch) return false;
    if (AppState.admTicketsTab === 'Em andamento') return t.status === 'Em andamento';
    if (AppState.admTicketsTab === 'Concluídos') return t.status === 'Concluído';
    return t.status === 'Aberto';
  });

  return `
    <div class="section-header-row">
      <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;flex:1;">
        <input
          id="admTicketsSearchInput"
          type="text"
          class="form-control"
          style="max-width:260px;"
          placeholder="🔍 Buscar chamados..."
          value="${AppState.admTicketsSearch}"
          oninput="AppState.admTicketsSearch = this.value; renderAll();"
        />
        ${condoNames.length > 0 ? `
          <select class="form-control" style="max-width:220px;" onchange="AppState.admTicketsCondoFilter=this.value; renderAll();">
            <option value="Todos" ${selectedCondo === 'Todos' ? 'selected' : ''}>Todos os condomínios (${allByRole.length})</option>
            ${condoNames.map(cName => `<option value="${escapeAttr(cName)}" ${selectedCondo === cName ? 'selected' : ''}>${cName}</option>`).join('')}
          </select>
        ` : ''}
        <div class="filter-tabs" style="margin-bottom:0;">
          <button class="filter-pill ${AppState.admTicketsTab === 'Abertos' ? 'active' : ''}" onclick="AppState.admTicketsTab='Abertos'; renderAll();">
            Em aberto (${openCount})
          </button>
          <button class="filter-pill ${AppState.admTicketsTab === 'Em andamento' ? 'active' : ''}" onclick="AppState.admTicketsTab='Em andamento'; renderAll();">
            Em andamento (${inProgressCount})
          </button>
          <button class="filter-pill ${AppState.admTicketsTab === 'Concluídos' ? 'active' : ''}" onclick="AppState.admTicketsTab='Concluídos'; renderAll();">
            Concluídos (${doneCount})
          </button>
        </div>
      </div>

      <button class="btn-solid-sm" onclick="openAdminNewTicketModal()">+ Novo Chamado</button>
    </div>

    ${filtered.length === 0 ? `
      <div class="empty-state-box">
        <div class="empty-icon">🛠️</div>
        <h4>${AppState.admTicketsTab === 'Em andamento' ? 'Nenhum chamado em andamento' : AppState.admTicketsTab === 'Concluídos' ? 'Nenhum chamado concluído' : 'Nenhum chamado em aberto'}</h4>
        <p>Solicitações enviadas pelos moradores ou ordens de serviço internas aparecerão aqui.</p>
        <button class="btn-solid-sm" onclick="openAdminNewTicketModal()">+ Abrir Chamado</button>
      </div>
    ` : `
      <div class="cards-grid-list">
        ${filtered.map(t => {
          let statusClass = 'info';
          if (t.status === 'Concluído') statusClass = 'paid';
          else if (t.status === 'Em andamento') statusClass = 'open';
          const prioClass = (t.priority === 'Urgente' || t.priority === 'Alta') ? 'overdue' : t.priority === 'Baixa' ? 'info' : 'open';
          const dlInfo = getTicketDeadlineInfo(t);
          const photoCount = Array.isArray(t.photos) ? t.photos.length : 0;

          return `
            <div class="app-card clickable" onclick="openTicketModal('admin', '${t.id}')">
              <div style="display:flex;justify-content:flex-end;align-items:center;margin-bottom:6px;gap:8px;flex-wrap:wrap;">
                <div style="display:flex;gap:6px;align-items:center;">
                  <span class="status-badge ${prioClass}">Prioridade: ${t.priority || 'Média'}</span>
                  <span class="status-badge ${statusClass}">${t.status === 'Concluído' ? '✓ Concluído' : t.status}</span>
                </div>
              </div>
              <h4 style="font-size:15px;font-weight:700;color:#0f172a;">${t.title}</h4>
              <p style="font-size:13px;color:#475569;margin-top:4px;">${t.description}</p>
              ${dlInfo.deadline || dlInfo.extendedText ? `
                <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;font-size:11.5px;">
                  ${dlInfo.deadline ? `<span style="background:#eff6ff;color:#1d4ed8;padding:3px 8px;border-radius:6px;font-weight:700;">⏱️ Prazo: ${dlInfo.deadline}</span>` : ''}
                  ${dlInfo.extendedText ? `<span style="background:#fffbeb;color:#b45309;padding:3px 8px;border-radius:6px;font-weight:700;">⏳ ${dlInfo.extendedText}</span>` : ''}
                </div>
              ` : ''}
              <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;padding-top:10px;border-top:1px solid #f1f5f9;font-size:12px;color:#64748b;gap:8px;flex-wrap:wrap;">
                <span>🏢 ${t.condoName} (${t.unit})</span>
                <div style="display:flex;align-items:center;gap:8px;">
                  ${photoCount > 0 ? `<span style="color:#1d4ed8;font-weight:700;">📷 ${photoCount} mídia(s)</span>` : ''}
                  <span>📅 ${t.date}</span>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}
export function openTicketPhotoZoomModal(side, ticketId, idx) {
  const t = AppState.db.tickets.find(x => x.id === ticketId);
  const p = t && Array.isArray(t.photos) ? t.photos[idx] : null;
  if (!p || !p.imageData) return;

  AppState.activeModal = {
    title: p.caption || 'Mídia anexada',
    html: `
      <div style="text-align:center;margin-bottom:14px;">
        <img src="${p.imageData}" alt="${p.caption || 'Foto do chamado'}" style="max-width:100%;max-height:65vh;border-radius:12px;border:1px solid #e2e8f0;object-fit:contain;" />
      </div>
      <button class="btn-primary-blue" onclick="openTicketModal('${side}', '${ticketId}')">← Voltar ao chamado</button>
    `
  };
  renderAll();
}
export function openTicketModal(side, ticketId) {
  const t = AppState.db.tickets.find(x => x.id === ticketId);
  if (!t) return;

  const isAdmin = side === 'admin' || AppState.viewMode === 'admin';
  const photos = Array.isArray(t.photos) ? t.photos : [];
  const dlInfo = getTicketDeadlineInfo(t);
  const prio = t.priority || 'Média';
  const prioClass = (prio === 'Urgente' || prio === 'Alta') ? 'overdue' : prio === 'Baixa' ? 'info' : 'open';

  AppState.activeModal = {
    title: t.title,
    html: `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
          ${isAdmin ? `<span class="status-badge ${prioClass}">Prioridade: ${prio}</span>` : `<span class="status-badge info">Chamado</span>`}
        </div>
        <span class="status-badge ${t.status === 'Concluído' ? 'paid' : t.status === 'Em andamento' ? 'open' : 'info'}">${t.status}</span>
      </div>
      <p style="font-size:13.5px;color:#334155;line-height:1.5;margin-bottom:12px;">${t.description}</p>
      <div style="font-size:12px;color:#64748b;margin-bottom:14px;">
        <div>🏢 <strong>Condomínio:</strong> ${t.condoName} (${t.unit})</div>
        <div>👤 <strong>Solicitante:</strong> ${t.author} · ${t.date}</div>
        ${dlInfo.deadline ? `<div style="margin-top:4px;color:#1d4ed8;font-weight:700;">⏱️ Prazo de conclusão: ${dlInfo.deadline}</div>` : ''}
        ${dlInfo.extendedText ? `<div style="margin-top:4px;color:#b45309;font-weight:700;">⏳ ${dlInfo.extendedText}</div>` : ''}
      </div>

      ${photos.length > 0 ? `
        <h5 style="font-size:12.5px;font-weight:700;color:#0f172a;margin-bottom:8px;">Mídias Anexadas (${photos.length})</h5>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px;margin-bottom:14px;">
          ${photos.map((p, idx) => p.imageData ? `
            <div onclick="openTicketPhotoZoomModal('${side}', '${t.id}', ${idx})" style="cursor:pointer;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;background:#f8fafc;" title="Clique para ampliar">
              <img src="${p.imageData}" alt="${p.caption || 'Mídia'}" style="width:100%;height:96px;object-fit:cover;display:block;" />
              <div style="padding:5px 8px;font-size:11px;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">🔍 ${p.caption || 'Ampliar'}</div>
            </div>
          ` : `
            <div style="border:1px solid #e2e8f0;border-radius:10px;padding:10px;font-size:12px;color:#475569;background:#f8fafc;">
              📷 ${p.caption || 'Foto anexada'}
            </div>
          `).join('')}
        </div>
      ` : ''}

      <h5 style="font-size:12.5px;font-weight:700;color:#0f172a;margin-bottom:6px;">Histórico de Atendimento</h5>
      <div style="background:#f8fafc;border-radius:8px;padding:10px;margin-bottom:14px;max-height:130px;overflow-y:auto;">
        ${(t.history || []).map(h => `
          <div style="font-size:12px;margin-bottom:6px;padding-bottom:6px;border-bottom:1px solid #e2e8f0;">
            <strong style="color:#1d4ed8;">${h.date}:</strong> ${h.text}
          </div>
        `).join('')}
      </div>

      ${isAdmin ? (t.status === 'Concluído' ? `
        <div style="border-top:1px solid #e2e8f0;padding-top:12px;margin-bottom:4px;">
          <div style="background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;padding:10px 12px;border-radius:10px;font-size:12.5px;font-weight:700;">
            ✓ Chamado concluído — edição de status, prioridade e prazo encerrada.
          </div>
        </div>
      ` : `
        <div style="border-top:1px solid #e2e8f0;padding-top:12px;margin-bottom:12px;">
          <label class="form-label">Classificar Prioridade e Definir Prazo (oculta prioridade ao morador)</label>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
            <select id="ticketPrioSelect" class="form-control">
              ${['Baixa', 'Média', 'Alta', 'Urgente'].map(p => `<option value="${p}" ${p === prio ? 'selected' : ''}>Prioridade: ${p}</option>`).join('')}
            </select>
            <input type="text" id="ticketDeadlineInput" class="form-control" value="${escapeAttr(dlInfo.deadline || '24h para a conclusão')}" placeholder="Ex: 24h para a conclusão" />
          </div>
          <button class="btn-primary-blue" style="margin-bottom:12px;" onclick="classifyAndSetTicketDeadline('${t.id}')">
            ✓ Salvar Classificação / Prazo (Em andamento)
          </button>

          <label class="form-label">Atualizar Status do Chamado</label>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <button class="btn-outline-sm" onclick="updateTicketStatus('${t.id}', 'Em andamento')">🔧 Em andamento</button>
            <button class="btn-solid-sm" style="background:#059669;" onclick="updateTicketStatus('${t.id}', 'Concluído')">✓ Concluir Chamado</button>
          </div>
        </div>
      `) : ''}
    `
  };
  renderAll();
}
export function classifyAndSetTicketDeadline(ticketId) {
  const t = AppState.db.tickets.find(x => x.id === ticketId);
  if (!t) return;
  if (t.status === 'Concluído') {
    showToast('Chamados concluídos não podem ser alterados.');
    return;
  }
  const newPrio = document.getElementById('ticketPrioSelect')?.value || 'Média';
  const deadline = document.getElementById('ticketDeadlineInput')?.value.trim() || '24h para a conclusão';

  t.priority = newPrio;
  t.deadline = deadline;
  if (t.status === 'Aberto') {
    t.status = 'Em andamento';
  }
  if (!Array.isArray(t.history)) t.history = [];
  t.history.push({
    date: todayFormatted(),
    text: `Chamado classificado pela gestão e colocado em andamento. Prazo definido: ${deadline}.`
  });

  if (t.linkedPendingId) {
    const p = AppState.db.pendings.find(x => x.id === t.linkedPendingId);
    if (p) {
      p.priority = (newPrio === 'Urgente' || newPrio === 'Alta') ? 'Urgente' : newPrio;
      syncAdminRow('pendings', {
        id: p.id,
        title: p.title,
        subtitle: p.subtitle,
        condo_name: p.condoName,
        date: p.date,
        priority: p.priority,
        status: p.status,
        origin: p.origin,
        linked_ticket_id: p.linkedTicketId
      });
    }
  }

  window.CondoData.saveDB(AppState.db);
  syncTicketRowCloud(t);
  showToast(`Chamado classificado (${newPrio}) e em andamento!`);
  openTicketModal('admin', t.id);
}
export function updateTicketStatus(ticketId, newStatus) {
  const t = AppState.db.tickets.find(x => x.id === ticketId);
  if (!t) return;
  if (t.status === 'Concluído') {
    showToast('Chamados concluídos não podem ser alterados.');
    return;
  }
  t.status = newStatus;
  if (!Array.isArray(t.history)) t.history = [];
  t.history.push({
    date: todayFormatted(),
    text: `Status alterado pelo Gestor para "${newStatus}".`
  });

  syncTicketRowCloud(t);

  if (t.linkedPendingId) {
    const p = AppState.db.pendings.find(x => x.id === t.linkedPendingId);
    if (p) {
      p.status = newStatus === 'Concluído' ? 'Resolvida' : 'Em análise';
      syncAdminRow('pendings', {
        id: p.id,
        title: p.title,
        subtitle: p.subtitle,
        condo_name: p.condoName,
        date: p.date,
        priority: p.priority,
        status: p.status,
        origin: p.origin,
        linked_ticket_id: p.linkedTicketId
      });
    }
  }

  window.CondoData.saveDB(AppState.db);
  closeModal();
  showToast(`Chamado atualizado para "${newStatus}"!`);
}
export function snapshotAdminTicketDraft() {
  AppState.admDraftTicket = {
    condo: document.getElementById('admTicketCondo')?.value || AppState.admDraftTicket?.condo || '',
    statusType: AppState.admDraftTicket?.statusType || 'Pendente',
    deadline: document.getElementById('admTicketDeadline')?.value ?? AppState.admDraftTicket?.deadline ?? '24h para a conclusão',
    desc: document.getElementById('admTicketDesc')?.value ?? AppState.admDraftTicket?.desc ?? '',
    prio: document.getElementById('admTicketPrio')?.value || AppState.admDraftTicket?.prio || 'Média'
  };
}
export function setAdminTicketStatusType(statusType) {
  snapshotAdminTicketDraft();
  AppState.admDraftTicket.statusType = statusType;
  openAdminNewTicketModal(true);
}
export function handleAdminTicketPhotoSelect(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;

  snapshotAdminTicketDraft();
  if (!Array.isArray(AppState.admDraftPhotos)) AppState.admDraftPhotos = [];
  const name = file.name.slice(0, 22);
  const reader = new FileReader();
  reader.onload = function(ev) {
    const img = new Image();
    img.onload = function() {
      const maxDim = 800;
      let w = img.width;
      let h = img.height;
      if (w > maxDim || h > maxDim) {
        if (w > h) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      AppState.admDraftPhotos.push({ caption: name, imageData: canvas.toDataURL('image/jpeg', 0.75) });
      showToast('Foto anexada!');
      openAdminNewTicketModal(true);
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}
export function removeAdminDraftPhoto(idx) {
  snapshotAdminTicketDraft();
  if (Array.isArray(AppState.admDraftPhotos)) {
    AppState.admDraftPhotos.splice(idx, 1);
  }
  openAdminNewTicketModal(true);
}
export function openAdminNewTicketModal(keepDraft = false) {
  if (!keepDraft) {
    AppState.admDraftTicket = { statusType: 'Pendente', deadline: '24h para a conclusão' };
    AppState.admDraftPhotos = [];
  }
  const availableCondos = filterByInspectorCondos(AppState.db.condos, 'name');
  const hasCondos = availableCondos.length > 0;
  const draft = AppState.admDraftTicket || {};
  const photos = Array.isArray(AppState.admDraftPhotos) ? AppState.admDraftPhotos : [];
  const selCondo = draft.condo || availableCondos[0]?.name || '';
  const statusType = draft.statusType === 'Conforme' ? 'Conforme' : 'Pendente';
  const deadlineVal = draft.deadline !== undefined ? draft.deadline : '24h para a conclusão';
  const selPrio = draft.prio || 'Média';

  AppState.activeModal = {
    title: 'Abrir Chamado / Registrar Ocorrência',
    html: `
      <div class="form-group">
        <label class="form-label">Condomínio</label>
        ${hasCondos ? `
          <select id="admTicketCondo" class="form-control" onchange="snapshotAdminTicketDraft()">
            ${availableCondos.map(c => `<option value="${escapeAttr(c.name)}" ${c.name === selCondo ? 'selected' : ''}>${c.name}</option>`).join('')}
          </select>
        ` : `
          <input type="text" id="admTicketCondo" class="form-control" placeholder="Nome do condomínio" value="${escapeAttr(selCondo)}" oninput="snapshotAdminTicketDraft()" />
        `}
      </div>

      <div class="form-group">
        <label class="form-label">Fotografias (opcional)</label>
        <div class="photo-upload-dropzone" onclick="document.getElementById('admTicketPhotoInput').click()">
          <div style="color:#64748b;margin-bottom:6px;">${Icons.camera}</div>
          <div style="font-size:13.5px;font-weight:600;color:#334155;">Clique para anexar fotos</div>
          <div style="font-size:12px;color:#94a3b8;margin-top:2px;">Selecione imagens do seu computador ou celular</div>
        </div>
        <input type="file" id="admTicketPhotoInput" accept="image/*" style="display:none;" onchange="handleAdminTicketPhotoSelect(event)" />

        ${photos.length > 0 ? `
          <div class="photo-preview-strip">
            ${photos.map((p, idx) => `
              <div class="photo-thumb-item" onclick="removeAdminDraftPhoto(${idx})" title="Clique para remover">
                📷 ${p.caption} ✕
              </div>
            `).join('')}
          </div>
        ` : ''}
      </div>

      <div class="form-group">
        <label class="form-label">Status</label>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <button
            type="button"
            onclick="setAdminTicketStatusType('Conforme')"
            style="padding:11px 12px;border-radius:10px;font-size:13.5px;font-weight:700;cursor:pointer;border:2px solid ${statusType === 'Conforme' ? '#059669' : '#cbd5e1'};background:${statusType === 'Conforme' ? '#ecfdf5' : '#ffffff'};color:${statusType === 'Conforme' ? '#059669' : '#475569'};"
          >
            ✓ Conforme (OK)
          </button>
          <button
            type="button"
            onclick="setAdminTicketStatusType('Pendente')"
            style="padding:11px 12px;border-radius:10px;font-size:13.5px;font-weight:700;cursor:pointer;border:2px solid ${statusType === 'Pendente' ? '#d97706' : '#cbd5e1'};background:${statusType === 'Pendente' ? '#fffbeb' : '#ffffff'};color:${statusType === 'Pendente' ? '#b45309' : '#475569'};"
          >
            ⚠️ Pendente
          </button>
        </div>
      </div>

      ${statusType === 'Pendente' ? `
        <div class="form-group">
          <label class="form-label">Prazo para Conclusão</label>
          <input type="text" id="admTicketDeadline" class="form-control" value="${escapeAttr(deadlineVal)}" placeholder="Ex: 24h para a conclusão / 48h / 3 dias" oninput="snapshotAdminTicketDraft()" />
        </div>
      ` : ''}

      <div class="form-group">
        <label class="form-label">Descrição Detalhada</label>
        <textarea id="admTicketDesc" class="form-control" placeholder="Descreva os detalhes e a localização exata..." oninput="snapshotAdminTicketDraft()">${draft.desc || ''}</textarea>
      </div>

      ${statusType === 'Pendente' ? `
        <div class="form-group">
          <label class="form-label">Prioridade (visível apenas para Gestor / Vistoriador)</label>
          <select id="admTicketPrio" class="form-control" onchange="snapshotAdminTicketDraft()">
            <option value="Urgente" ${selPrio === 'Urgente' ? 'selected' : ''}>Urgente</option>
            <option value="Alta" ${selPrio === 'Alta' ? 'selected' : ''}>Alta</option>
            <option value="Média" ${selPrio === 'Média' ? 'selected' : ''}>Média</option>
            <option value="Baixa" ${selPrio === 'Baixa' ? 'selected' : ''}>Baixa</option>
          </select>
        </div>
      ` : ''}

      <button class="btn-primary-blue" onclick="saveAdminNewTicket()">Registrar</button>
    `
  };
  renderAll();
}
export function saveAdminNewTicket() {
  const condoName = document.getElementById('admTicketCondo')?.value.trim() || 'Condomínio';
  const statusType = AppState.admDraftTicket?.statusType === 'Conforme' ? 'Conforme' : 'Pendente';
  const deadline = statusType === 'Pendente' ? (document.getElementById('admTicketDeadline')?.value.trim() || '24h para a conclusão') : '';
  const description = document.getElementById('admTicketDesc')?.value.trim() || '';
  const priority = statusType === 'Pendente' ? (document.getElementById('admTicketPrio')?.value || 'Média') : 'Baixa';

  if (!description) {
    showToast('Informe a descrição detalhada.');
    return;
  }

  const today = todayFormatted();
  const id = `#CH-${1000 + AppState.db.tickets.length + 1}`;
  const autoTitle = statusType === 'Conforme'
    ? `Conforme — ${description.slice(0, 50)}`
    : description.slice(0, 60);

  let linkedPendingId = null;
  if (statusType === 'Pendente') {
    const pendingPriority = (priority === 'Urgente' || priority === 'Alta') ? 'Urgente' : priority;
    const newPending = createPendingRecord({
      title: autoTitle,
      subtitle: description.slice(0, 70),
      condoName,
      priority: pendingPriority,
      origin: `Chamado ${id}`
    });
    linkedPendingId = newPending.id;
    newPending.linkedTicketId = id;
  }

  const history = [
    {
      date: today,
      text: statusType === 'Conforme'
        ? 'Registro marcado como Conforme (OK) pela equipe de gestão.'
        : `Chamado registrado como Pendente pela equipe de gestão. Prazo definido: ${deadline}.`
    }
  ];

  const newTicket = {
    id,
    title: autoTitle,
    category: 'Geral',
    description,
    date: today,
    shortDate: today.slice(0, 5),
    status: statusType === 'Conforme' ? 'Concluído' : 'Em andamento',
    priority,
    deadline,
    condoName,
    unit: 'Administração',
    author: AppState.db.currentUser.admin.fullName || 'Gestor',
    visibleToResident: true,
    linkedPendingId,
    photos: [...(AppState.admDraftPhotos || [])],
    history
  };

  AppState.db.tickets.unshift(newTicket);
  AppState.admDraftTicket = {};
  AppState.admDraftPhotos = [];
  window.CondoData.saveDB(AppState.db);
  syncTicketRowCloud(newTicket);
  closeModal();
  showToast(statusType === 'Conforme' ? 'Registro salvo como Conforme!' : 'Chamado e pendência registrados!');
}
