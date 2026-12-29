import { syncAdminRow } from '../cloud-sync.js';
import { getResidentAvailableSpaces } from '../headings.js';
import { isDocVisibleForCondo } from './documents.js';
import { initAcceptanceCanvas } from './inspections.js';
import { getSpaceDayStatus, openSpaceReserveModal } from './spaces.js';
import { closeModal, renderAll } from '../render.js';
import { AppState } from '../state.js';
import { getTicketDeadlineInfo } from '../../utils/deadline.js';
import { escapeAttr } from '../../utils/dom.js';
import { parseInspectionDate, todayFormatted } from '../../utils/format.js';
import { Icons } from '../../utils/icons.js';
import { showToast } from '../../utils/toast.js';

/* ==========================================================================
   VISÃO DO INQUILINO / CONDÔMINO
   ========================================================================== */
export function renderResidentViewport() {
  switch (AppState.residentScreen) {
    case 'res-home': return renderResHome();
    case 'res-novo-chamado': return renderResNovoChamado();
    case 'res-meus-chamados': return renderResMeusChamados();
    case 'res-documentos': return renderResDocumentos();
    case 'res-reservas': return getResidentAvailableSpaces().length > 0 ? renderResReservas() : renderResHome();
    case 'res-vistorias': return renderResVistorias();
    default: return renderResHome();
  }
}
export function renderResHome() {
  const hasSpaces = getResidentAvailableSpaces().length > 0;
  return `
    <div class="section-header-row">
      <h3>Serviços do Condomínio</h3>
    </div>

    <div class="shortcut-grid" style="grid-template-columns:repeat(auto-fit, minmax(190px, 1fr));">
      <div class="shortcut-card" onclick="navigateResident('res-novo-chamado')">
        <div class="shortcut-icon blue">${Icons.wrench}</div>
        <span>Abrir Novo Chamado</span>
      </div>
      <div class="shortcut-card" onclick="navigateResident('res-meus-chamados')">
        <div class="shortcut-icon amber">${Icons.clipboard}</div>
        <span>Meus Chamados</span>
      </div>
      <div class="shortcut-card" onclick="navigateResident('res-documentos')">
        <div class="shortcut-icon blue">${Icons.doc}</div>
        <span>Documentos</span>
      </div>
      <div class="shortcut-card" onclick="navigateResident('res-vistorias')">
        <div class="shortcut-icon purple">${Icons.clipboard}</div>
        <span>Relatórios de Vistorias</span>
      </div>
      ${hasSpaces ? `
        <div class="shortcut-card" onclick="navigateResident('res-reservas')">
          <div class="shortcut-icon green">${Icons.calendar}</div>
          <span>Reserva de Área Comum</span>
        </div>
      ` : ''}
    </div>

    <div class="section-header-row">
      <h3>Comunicados recentes</h3>
    </div>

    ${AppState.db.notices.length === 0 ? `
      <div class="empty-state-box">
        <div class="empty-icon">📢</div>
        <h4>Nenhum comunicado publicado</h4>
        <p>Os avisos publicados pela administração aparecerão aqui.</p>
      </div>
    ` : `
      <div class="cards-grid-list">
        ${AppState.db.notices.map(n => `
          <div class="app-card clickable" onclick="openNoticeModal('${n.id}')">
            <div class="notice-item">
              <div class="notice-left">
                <div class="notice-icon-box" style="background:#dbeafe;color:#1d4ed8">📢</div>
                <div class="notice-info">
                  <h4>${n.title}</h4>
                  <p>${n.category} · ${n.dateLabel}</p>
                </div>
              </div>
              ${Icons.chevronRight}
            </div>
          </div>
        `).join('')}
      </div>
    `}
  `;
}
export function updateTicketDraftField(field, val) {
  if (!AppState.draftTicket) AppState.draftTicket = {};
  AppState.draftTicket[field] = val;
}
export function renderResNovoChamado() {
  const user = AppState.db.currentUser.resident || {};
  const draft = AppState.draftTicket || {};
  const condoName = user.condoName || AppState.db.condos.find(c => c.id === user.condoId)?.name || AppState.db.condos[0]?.name || 'Condomínio não informado';
  const unitValue = user.unit || 'Unidade não informada';
  const titleValue = draft.title || '';
  const descValue = draft.desc || '';

  return `
    <div class="form-card-container">
      <form onsubmit="submitNewResidentTicket(event)">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div class="form-group">
            <label class="form-label">Condomínio</label>
            <input type="text" id="newTicketCondo" class="form-control" value="${escapeAttr(condoName)}" readonly style="background:#f1f5f9;color:#475569;cursor:not-allowed;" />
          </div>

          <div class="form-group">
            <label class="form-label">Unidade / Local</label>
            <input type="text" id="newTicketUnit" class="form-control" value="${escapeAttr(unitValue)}" readonly style="background:#f1f5f9;color:#475569;cursor:not-allowed;" />
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Fotografias (opcional)</label>
          <div class="photo-upload-dropzone" onclick="document.getElementById('realPhotoInput').click()">
            <div style="color:#64748b;margin-bottom:6px;">${Icons.camera}</div>
            <div style="font-size:13.5px;font-weight:600;color:#334155;">Clique para anexar fotos</div>
            <div style="font-size:12px;color:#94a3b8;margin-top:2px;">Selecione imagens do seu computador ou celular</div>
          </div>
          <input type="file" id="realPhotoInput" accept="image/*" style="display:none;" onchange="handleFilePhotoSelect(event)" />

          ${AppState.draftPhotos.length > 0 ? `
            <div class="photo-preview-strip">
              ${AppState.draftPhotos.map((p, idx) => `
                <div class="photo-thumb-item" onclick="removeDraftPhoto(${idx})" title="Clique para remover">
                  📷 ${p.caption} ✕
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>

        <div class="form-group">
          <label class="form-label">Título do Problema</label>
          <input type="text" id="newTicketTitle" class="form-control" placeholder="Ex: Vazamento na garagem" value="${escapeAttr(titleValue)}" oninput="updateTicketDraftField('title', this.value)" required />
        </div>

        <div class="form-group">
          <label class="form-label">Descrição Detalhada</label>
          <textarea id="newTicketDesc" class="form-control" placeholder="Descreva o problema e a localização exata..." oninput="updateTicketDraftField('desc', this.value)" required>${descValue}</textarea>
        </div>

        <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:12px 14px;margin-bottom:18px;font-size:12.5px;color:#1e40af;">
          <strong>🔄 Integração Automática:</strong> Ao registrar este chamado, uma Pendência é criada automaticamente para o Gestor acompanhar até a conclusão.
        </div>

        <button type="submit" class="btn-primary-blue">
          Enviar chamado para a Administradora
        </button>
      </form>
    </div>
  `;
}
export function snapshotTicketDraft() {
  AppState.draftTicket = {
    title: document.getElementById('newTicketTitle')?.value || AppState.draftTicket?.title || '',
    desc: document.getElementById('newTicketDesc')?.value || AppState.draftTicket?.desc || ''
  };
}
export function handleFilePhotoSelect(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;

  snapshotTicketDraft();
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
      AppState.draftPhotos.push({ caption: name, imageData: canvas.toDataURL('image/jpeg', 0.75) });
      showToast('Foto anexada!');
      renderAll();
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}
export function removeDraftPhoto(idx) {
  snapshotTicketDraft();
  AppState.draftPhotos.splice(idx, 1);
  renderAll();
}
export async function submitNewResidentTicket(e) {
  e.preventDefault();
  const title = document.getElementById('newTicketTitle')?.value.trim() || '';
  const description = document.getElementById('newTicketDesc')?.value.trim() || '';
  if (!title) {
    showToast('Informe o título do problema.');
    return;
  }

  const user = AppState.db.currentUser.resident || {};
  const condoName = user.condoName || AppState.db.condos.find(c => c.id === user.condoId)?.name || AppState.db.condos[0]?.name || 'Condomínio';
  const unit = user.unit || 'Unidade não informada';

  const uniqSuffix = `${Date.now().toString(36).toUpperCase().slice(-4)}${Math.floor(10 + Math.random() * 90)}`;
  const newTicketId = `#CH-${uniqSuffix}`;
  const newPendingId = `pend-${Date.now()}-${Math.floor(10 + Math.random() * 90)}`;
  const today = todayFormatted();

  const newTicket = {
    id: newTicketId,
    title,
    category: 'Geral',
    description,
    date: today,
    shortDate: today.slice(0, 5),
    status: 'Aberto',
    priority: 'Média',
    condoName,
    unit,
    author: user.fullName || 'Condômino',
    residentCpf: user.cpf || '',
    visibleToResident: true,
    linkedPendingId: newPendingId,
    photos: [...AppState.draftPhotos],
    history: [
      { date: today, text: 'Chamado aberto pelo condômino e convertido em Pendência para a gestão.' }
    ]
  };

  const newPending = {
    id: newPendingId,
    title,
    subtitle: description.slice(0, 70),
    condoName,
    date: today.slice(0, 5),
    priority: newTicket.priority === 'Alta' ? 'Urgente' : 'Média',
    status: 'Em análise',
    origin: `Chamado ${newTicketId}`,
    linkedTicketId: newTicketId
  };

  if (window.CondoCloud && window.CondoCloud.isCloudEnabled()) {
    const resAuth = AppState.db.session.residentAuth;
    const sb = window.CondoCloud.getSupabaseClient();
    if (resAuth && sb) {
      try {
        const { error } = await sb.rpc('resident_create_ticket', {
          p_cpf: resAuth.cpf,
          p_password: resAuth.password,
          p_ticket_id: newTicket.id,
          p_pending_id: newPending.id,
          p_title: newTicket.title,
          p_category: newTicket.category,
          p_description: newTicket.description,
          p_priority: newTicket.priority,
          p_condo_name: newTicket.condoName,
          p_unit: newTicket.unit,
          p_author: newTicket.author,
          p_date: newTicket.date,
          p_short_date: newTicket.shortDate,
          p_photos: newTicket.photos
        });
        if (error) {
          console.error('Erro RPC resident_create_ticket:', error);
          showToast(`Erro ao enviar chamado: ${error.message || 'Tente novamente.'}`);
          return;
        }
      } catch (err) {
        console.error('Erro ao enviar chamado para nuvem:', err);
        showToast('Erro de conexão ao enviar chamado. Tente novamente.');
        return;
      }
    } else {
      const tRes = await syncAdminRow('tickets', {
        id: newTicket.id,
        title: newTicket.title,
        category: newTicket.category,
        description: newTicket.description,
        date: newTicket.date,
        short_date: newTicket.shortDate,
        status: newTicket.status,
        priority: newTicket.priority,
        condo_name: newTicket.condoName,
        unit: newTicket.unit,
        author: newTicket.author,
        resident_cpf: newTicket.residentCpf,
        visible_to_resident: newTicket.visibleToResident,
        linked_pending_id: newTicket.linkedPendingId,
        photos: newTicket.photos,
        history: newTicket.history
      });
      if (!tRes?.ok) {
        showToast(`Erro ao enviar chamado: ${tRes?.error || 'Falha ao salvar.'}`);
        return;
      }
      const pRes = await syncAdminRow('pendings', {
        id: newPending.id,
        title: newPending.title,
        subtitle: newPending.subtitle,
        condo_name: newPending.condoName,
        date: newPending.date,
        priority: newPending.priority,
        status: newPending.status,
        origin: newPending.origin,
        linked_ticket_id: newPending.linkedTicketId
      });
      if (!pRes?.ok) {
        showToast(`Chamado salvo, mas falha ao vincular pendência: ${pRes?.error || 'Tente novamente.'}`);
      }
    }
  }

  AppState.db.tickets.unshift(newTicket);
  AppState.db.pendings.unshift(newPending);
  window.CondoData.saveDB(AppState.db);

  AppState.draftPhotos = [];
  AppState.draftTicket = null;
  AppState.residentScreen = 'res-meus-chamados';
  showToast('Chamado enviado com sucesso!');
  renderAll();
}
export function renderResMeusChamados() {
  const user = AppState.db.currentUser.resident || {};
  const userCpfDigits = String(user.cpf || '').replace(/\D/g, '');
  const myTickets = (AppState.db.tickets || []).filter(t => {
    if (!userCpfDigits) return true;
    const tCpfDigits = String(t.residentCpf || '').replace(/\D/g, '');
    if (tCpfDigits) return tCpfDigits === userCpfDigits;
    return t.author === user.fullName;
  });
  const openCount = myTickets.filter(t => t.status === 'Aberto').length;
  const inProgressCount = myTickets.filter(t => t.status === 'Em andamento').length;
  const doneCount = myTickets.filter(t => t.status === 'Concluído').length;

  const filtered = myTickets.filter(t => {
    if (AppState.myTicketsTab === 'Em andamento') return t.status === 'Em andamento';
    if (AppState.myTicketsTab === 'Concluídos') return t.status === 'Concluído';
    return t.status === 'Aberto';
  });

  return `
    <div class="section-header-row">
      <div class="filter-tabs" style="margin-bottom:0;">
        <button class="filter-pill ${AppState.myTicketsTab === 'Em aberto' ? 'active' : ''}" onclick="AppState.myTicketsTab='Em aberto'; renderAll();">
          Em aberto (${openCount})
        </button>
        <button class="filter-pill ${AppState.myTicketsTab === 'Em andamento' ? 'active' : ''}" onclick="AppState.myTicketsTab='Em andamento'; renderAll();">
          Em andamento (${inProgressCount})
        </button>
        <button class="filter-pill ${AppState.myTicketsTab === 'Concluídos' ? 'active' : ''}" onclick="AppState.myTicketsTab='Concluídos'; renderAll();">
          Concluídos (${doneCount})
        </button>
      </div>
      <button class="btn-solid-sm" onclick="navigateResident('res-novo-chamado')">+ Novo Chamado</button>
    </div>

    ${filtered.length === 0 ? `
      <div class="empty-state-box">
        <div class="empty-icon">🔧</div>
        <h4>${AppState.myTicketsTab === 'Em andamento' ? 'Nenhum chamado em andamento' : AppState.myTicketsTab === 'Concluídos' ? 'Nenhum chamado concluído' : 'Nenhum chamado em aberto'}</h4>
        <p>Abra um chamado para reportar problemas ou solicitar manutenção no condomínio.</p>
        <button class="btn-solid-sm" onclick="navigateResident('res-novo-chamado')">+ Abrir Chamado</button>
      </div>
    ` : `
      <div class="cards-grid-list">
        ${filtered.map(t => {
          let badgeClass = 'info';
          let badgeIcon = '⏳';
          if (t.status === 'Em andamento') { badgeClass = 'open'; badgeIcon = '🔔'; }
          if (t.status === 'Concluído') { badgeClass = 'paid'; badgeIcon = '✓'; }
          const dlInfo = t.status === 'Concluído' ? { deadline: '', extendedText: '' } : getTicketDeadlineInfo(t);

          return `
            <div class="app-card clickable" onclick="openTicketModal('resident', '${t.id}')">
              <div style="display:flex;justify-content:flex-end;align-items:center;margin-bottom:6px;">
                <span class="status-badge ${badgeClass}">${badgeIcon} ${t.status}</span>
              </div>
              <h4 style="font-size:15px;font-weight:700;color:#0f172a;">${t.title}</h4>
              <p style="font-size:13px;color:#475569;margin-top:4px;">${t.description.slice(0, 80)}${t.description.length > 80 ? '...' : ''}</p>
              ${dlInfo.deadline || dlInfo.extendedText ? `
                <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;font-size:11.5px;">
                  ${dlInfo.deadline ? `<span style="background:#eff6ff;color:#1d4ed8;padding:3px 8px;border-radius:6px;font-weight:700;">⏱️ Prazo: ${dlInfo.deadline}</span>` : ''}
                  ${dlInfo.extendedText ? `<span style="background:#fffbeb;color:#b45309;padding:3px 8px;border-radius:6px;font-weight:700;">⏳ ${dlInfo.extendedText}</span>` : ''}
                </div>
              ` : ''}
              <div style="margin-top:12px;padding-top:10px;border-top:1px solid #f1f5f9;display:flex;justify-content:space-between;font-size:12px;color:#64748b;">
                <span>${t.condoName || 'Condomínio'}</span>
                <span>Aberto em ${t.date}</span>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}
export function renderResDocumentos() {
  const tabs = ['Regulamentos', 'Atas', 'Todos'];
  const residentCondo = AppState.db.currentUser?.resident?.condoName || '';
  const filtered = (AppState.db.documents || []).filter(d => {
    if (!isDocVisibleForCondo(d, residentCondo)) return false;
    if (AppState.docsTab === 'Todos') return true;
    return d.category === AppState.docsTab;
  });

  return `
    <div class="section-header-row">
      <div class="filter-tabs" style="margin-bottom:0;">
        ${tabs.map(t => `
          <button class="filter-pill ${AppState.docsTab === t ? 'active' : ''}" onclick="AppState.docsTab='${t}'; renderAll();">${t}</button>
        `).join('')}
      </div>
    </div>

    ${filtered.length === 0 ? `
      <div class="empty-state-box">
        <div class="empty-icon">📁</div>
        <h4>Nenhum documento disponível</h4>
        <p>Os regulamentos internos, atas de assembleia e documentos publicados pela administração aparecerão aqui para leitura.</p>
      </div>
    ` : `
      <div class="cards-grid-list">
        ${filtered.map(doc => `
          <div class="app-card clickable" onclick="openDocumentModal('${doc.id}')">
            <div class="notice-item">
              <div class="notice-left">
                <div class="notice-icon-box" style="background:#dbeafe;color:#1d4ed8">
                  ${Icons.doc}
                </div>
                <div class="notice-info">
                  <h4>${doc.title}</h4>
                  <p>${doc.category} · ${doc.size} · ${doc.updatedAt}</p>
                </div>
              </div>
              ${Icons.chevronRight}
            </div>
          </div>
        `).join('')}
      </div>
    `}
  `;
}
export function changeReservationMonth(delta) {
  let y = AppState.calendarYear;
  let m = AppState.calendarMonth + delta;
  if (m < 0) { m = 11; y -= 1; }
  if (m > 11) { m = 0; y += 1; }
  AppState.calendarYear = y;
  AppState.calendarMonth = m;
  renderAll();
}
export function handleCalendarDayClick(isoDate) {
  const spaces = getResidentAvailableSpaces();
  if (spaces.length === 0) return;

  const filterId = AppState.calendarSpaceFilter;
  if (filterId && filterId !== 'ALL') {
    const sp = spaces.find(s => s.id === filterId);
    if (sp) {
      openSpaceReserveModal(sp.id, isoDate);
      return;
    }
  }
  if (spaces.length === 1) {
    openSpaceReserveModal(spaces[0].id, isoDate);
    return;
  }

  const brDate = isoDate.split('-').reverse().join('/');
  AppState.activeModal = {
    title: `Disponibilidade em ${brDate}`,
    html: `
      <p style="font-size:13px;color:#475569;margin-bottom:12px;">Escolha qual área comum deseja reservar para o dia <strong>${brDate}</strong>:</p>
      <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:14px;">
        ${spaces.map(sp => {
          const st = getSpaceDayStatus(sp, brDate);
          const isBlocked = st.state === 'maintenance';
          const isFull = st.state === 'full';
          const isPartial = st.state === 'partial';
          const statusText = isBlocked
            ? `🔒 Manutenção (${st.dayRes[0]?.resident || 'Bloqueado'})`
            : isFull
              ? `Todos os turnos ocupados`
              : isPartial
                ? `${st.freeShifts.length} turno(s) livre(s): ${st.freeShifts.join(', ')}`
                : 'Todos os turnos disponíveis';
          return `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border:1px solid #e2e8f0;border-radius:10px;background:${isBlocked ? '#f1f5f9' : isFull ? '#fef2f2' : isPartial ? '#fffbeb' : '#f8fafc'};">
              <div>
                <div style="font-size:14px;font-weight:700;color:#0f172a;">${sp.name}</div>
                <div style="font-size:12px;color:#64748b;">${sp.fee} · ${statusText}</div>
              </div>
              ${(isBlocked || isFull)
                ? `<span class="status-badge ${isBlocked ? 'info' : 'danger'}">${isBlocked ? '🔒 Manutenção' : 'Lotado'}</span>`
                : `<button class="btn-solid-sm" onclick="openSpaceReserveModal('${sp.id}', '${isoDate}')">Reservar</button>`
              }
            </div>
          `;
        }).join('')}
      </div>
      <button class="btn-outline-sm" onclick="closeModal()">Fechar</button>
    `
  };
  renderAll();
}
export function renderResReservas() {
  const spaces = getResidentAvailableSpaces();
  if (spaces.length === 0) {
    return `
      <div class="empty-state-box">
        <div class="empty-icon">📅</div>
        <h4>Nenhuma área comum disponível</h4>
        <p>Seu condomínio ainda não possui áreas comuns cadastradas para reserva.</p>
      </div>
    `;
  }

  const activeFilter = spaces.some(s => s.id === AppState.calendarSpaceFilter) ? AppState.calendarSpaceFilter : 'ALL';
  const filteredSpaces = activeFilter === 'ALL' ? spaces : spaces.filter(s => s.id === activeFilter);

  const year = AppState.calendarYear;
  const month = AppState.calendarMonth;
  const monthNames = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  let todayBrIso = '';
  try {
    todayBrIso = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
  } catch (e) {
    todayBrIso = new Date().toISOString().slice(0, 10);
  }

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push('<div></div>');
  for (let d = 1; d <= daysInMonth; d++) {
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    const iso = `${year}-${mm}-${dd}`;
    const br = `${dd}/${mm}/${year}`;
    const isToday = iso === todayBrIso;

    const statuses = filteredSpaces.map(sp => getSpaceDayStatus(sp, br));
    const allMaintenance = statuses.length > 0 && statuses.every(st => st.state === 'maintenance');
    const allFull = statuses.length > 0 && statuses.every(st => st.state === 'full' || st.state === 'maintenance');
    const anyPartialOrBooked = statuses.some(st => st.state === 'partial' || st.state === 'full' || st.state === 'maintenance');

    let bg = '#ffffff';
    let border = isToday ? '#2563eb' : '#e2e8f0';
    let badge = `<span style="font-size:10px;color:#059669;font-weight:600;">Livre</span>`;
    if (allMaintenance) {
      bg = '#f1f5f9';
      border = isToday ? '#2563eb' : '#cbd5e1';
      badge = `<span style="font-size:10px;color:#475569;font-weight:700;">🔒 Manutenção</span>`;
    } else if (allFull) {
      bg = '#fef2f2';
      border = isToday ? '#2563eb' : '#fecaca';
      badge = `<span style="font-size:10px;color:#dc2626;font-weight:700;">Ocupado</span>`;
    } else if (anyPartialOrBooked) {
      const freeCount = statuses.filter(st => st.state === 'free' || st.state === 'partial').length;
      bg = '#fffbeb';
      border = isToday ? '#2563eb' : '#fde68a';
      badge = `<span style="font-size:10px;color:#d97706;font-weight:700;">${filteredSpaces.length === 1 ? `${statuses[0].freeShifts.length} turno(s)` : `${freeCount} livre(s)`}</span>`;
    }

    cells.push(`
      <button type="button" onclick="handleCalendarDayClick('${iso}')" style="background:${bg};border:${isToday ? '2px' : '1px'} solid ${border};border-radius:10px;padding:8px 4px;min-height:58px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;cursor:pointer;">
        <span style="font-size:14px;font-weight:700;color:${isToday ? '#1d4ed8' : '#0f172a'};">${d}${isToday ? ' · Hoje' : ''}</span>
        ${badge}
      </button>
    `);
  }

  return `
    <div class="section-header-row" style="flex-wrap:wrap;gap:10px;">
      <div class="filter-tabs" style="margin-bottom:0;flex-wrap:wrap;">
        <button class="filter-pill ${activeFilter === 'ALL' ? 'active' : ''}" onclick="AppState.calendarSpaceFilter='ALL'; renderAll();">
          Todas as Áreas (${spaces.length})
        </button>
        ${spaces.map(sp => `
          <button class="filter-pill ${activeFilter === sp.id ? 'active' : ''}" onclick="AppState.calendarSpaceFilter='${sp.id}'; renderAll();">
            ${sp.name}
          </button>
        `).join('')}
      </div>
    </div>

    <div class="app-card" style="margin-bottom:20px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <button class="btn-outline-sm" onclick="changeReservationMonth(-1)">‹ Anterior</button>
        <div style="text-align:center;">
          <h4 style="font-size:16px;font-weight:800;color:#0f172a;margin:0;">${monthNames[month]} ${year}</h4>
          <span style="font-size:11.5px;color:#64748b;">Clique em uma data livre para reservar</span>
        </div>
        <button class="btn-outline-sm" onclick="changeReservationMonth(1)">Próximo ›</button>
      </div>

      <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-bottom:6px;text-align:center;">
        ${weekDays.map(w => `<div style="font-size:11.5px;font-weight:700;color:#64748b;padding:4px 0;">${w}</div>`).join('')}
      </div>

      <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;">
        ${cells.join('')}
      </div>

      <div style="display:flex;gap:16px;flex-wrap:wrap;margin-top:14px;padding-top:12px;border-top:1px solid #f1f5f9;font-size:12px;color:#475569;">
        <span>🟢 <strong>Livre:</strong> disponível para reserva</span>
        <span>🟡 <strong>Parcial:</strong> alguma área ainda livre</span>
        <span>🔴 <strong>Ocupado:</strong> sem disponibilidade</span>
      </div>
    </div>

    <div class="section-header-row">
      <h3>Áreas Comuns Disponíveis</h3>
    </div>

    <div class="cards-grid-list">
      ${spaces.map(sp => `
        <div class="app-card" style="display:flex;gap:16px;align-items:center;">
          <div style="width:64px;height:64px;border-radius:12px;background:linear-gradient(135deg,#2563eb,#1d4ed8);display:flex;align-items:center;justify-content:center;font-size:26px;flex-shrink:0;color:#fff;">
            🏛️
          </div>
          <div style="flex:1;">
            <h4 style="font-size:15px;font-weight:700;color:#0f172a;">${sp.name}</h4>
            <p style="font-size:12.5px;color:#64748b;margin:3px 0 6px;">${/^\d+$/.test(String(sp.subtitle || '').trim()) ? `${String(sp.subtitle).trim()} pessoas` : sp.subtitle} · ${sp.fee}</p>
            <p style="font-size:12px;color:#059669;margin-bottom:10px;">${(sp.reservations || []).length} reserva(s) agendada(s)</p>
            <button class="btn-solid-sm" onclick="openSpaceReserveModal('${sp.id}')">
              Agendar Reserva
            </button>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}
export function validateResReportRange(startIso, endIso) {
  if (!startIso || !endIso) return 'Selecione a data inicial e a data final.';
  const start = parseInspectionDate(startIso);
  const end = parseInspectionDate(endIso);
  if (!start || !end) return 'Datas inválidas.';
  if (end < start) return 'A data final deve ser igual ou posterior à data inicial.';
  const maxEnd = new Date(start.getFullYear() + 1, start.getMonth(), start.getDate());
  if (end > maxEnd) {
    return 'O período máximo permitido para o relatório de vistorias é de 12 meses.';
  }
  return '';
}
export function setResReportPreset(months) {
  const end = new Date();
  const start = new Date(end.getFullYear(), end.getMonth() - months, end.getDate());
  const toIso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  AppState.resReportStart = toIso(start);
  AppState.resReportEnd = toIso(end);
  AppState.resReportError = '';
  renderAll();
}
export function applyResReportRange() {
  const startIso = document.getElementById('resReportStartInput')?.value || AppState.resReportStart;
  const endIso = document.getElementById('resReportEndInput')?.value || AppState.resReportEnd;
  AppState.resReportStart = startIso;
  AppState.resReportEnd = endIso;
  AppState.resReportError = validateResReportRange(startIso, endIso);
  if (AppState.resReportError) {
    showToast(AppState.resReportError);
  } else {
    showToast('Relatório atualizado para o período selecionado!');
  }
  renderAll();
}
export function renderResVistorias() {
  const user = AppState.db.currentUser.resident || {};
  const userCondo = (user.condoName || '').trim().toLowerCase();
  const startIso = AppState.resReportStart || '';
  const endIso = AppState.resReportEnd || '';
  const rangeError = AppState.resReportError || validateResReportRange(startIso, endIso);

  const startDt = parseInspectionDate(startIso);
  const endDt = parseInspectionDate(endIso);

  const condoInspections = (AppState.db.inspections || []).filter(ins => {
    const sameCondo = !userCondo || (ins.condoName || '').trim().toLowerCase() === userCondo;
    if (!sameCondo) return false;
    const insUnit = (ins.unit || '').trim().toLowerCase();
    const resUnit = (user.unit || '').trim().toLowerCase();
    return !insUnit || !resUnit || insUnit === resUnit;
  });

  const filtered = rangeError ? [] : condoInspections.filter(ins => {
    const dt = parseInspectionDate(ins.date);
    if (!dt || !startDt || !endDt) return false;
    return dt >= startDt && dt <= endDt;
  });

  const doneCount = filtered.filter(i => i.status === 'Concluída').length;
  let sumConf = 0;
  filtered.forEach(ins => {
    const total = (ins.checklist || []).length;
    const checked = (ins.checklist || []).filter(c => c.checked).length;
    sumConf += total > 0 ? Math.round((checked / total) * 100) : 0;
  });
  const avgConformity = filtered.length > 0 ? Math.round(sumConf / filtered.length) : 0;

  return `
    <div class="app-card" style="margin-bottom:20px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;margin-bottom:14px;">
        <div>
          <h3 style="font-size:16px;font-weight:800;color:#0f172a;margin:0 0 4px;">Gerar Relatório de Vistorias</h3>
          <p style="font-size:12.5px;color:#64748b;margin:0;">Escolha o intervalo de datas desejado (máximo de 12 meses) para consultar ou exportar em PDF.</p>
        </div>
        ${!rangeError && filtered.length > 0 ? `
          <button class="btn-solid-sm" onclick="exportInspectionReportPDF()">📄 Exportar / Imprimir PDF</button>
        ` : ''}
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
        <button class="filter-pill" onclick="setResReportPreset(1)">Último 1 mês</button>
        <button class="filter-pill" onclick="setResReportPreset(3)">Últimos 3 meses</button>
        <button class="filter-pill" onclick="setResReportPreset(6)">Últimos 6 meses</button>
        <button class="filter-pill" onclick="setResReportPreset(12)">Últimos 12 meses</button>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;align-items:end;">
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Data Inicial</label>
          <input type="date" id="resReportStartInput" class="form-control" value="${escapeAttr(startIso)}" />
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Data Final (máx. 12 meses)</label>
          <input type="date" id="resReportEndInput" class="form-control" value="${escapeAttr(endIso)}" />
        </div>
        <div>
          <button class="btn-primary-blue" style="width:100%;" onclick="applyResReportRange()">Gerar Relatório</button>
        </div>
      </div>

      ${rangeError ? `
        <div style="margin-top:12px;padding:10px 14px;border-radius:10px;background:#fef2f2;border:1px solid #fecaca;color:#b91c1c;font-size:13px;font-weight:600;">
          ⚠️ ${rangeError}
        </div>
      ` : ''}
    </div>

    ${!rangeError ? `
      <div class="kpi-grid-2x3" style="margin-bottom:20px;">
        <div class="kpi-card">
          <div class="kpi-top">📋 Vistorias no Período</div>
          <div class="kpi-number">${filtered.length}</div>
          <div class="kpi-sub">${user.condoName || 'Seu condomínio'}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top">✓ Concluídas</div>
          <div class="kpi-number" style="color:#059669;">${doneCount}</div>
          <div class="kpi-sub">De ${filtered.length} registrada(s)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top">📊 Conformidade Média</div>
          <div class="kpi-number" style="color:#2563eb;">${avgConformity}%</div>
          <div class="kpi-sub">Itens verificados</div>
        </div>
      </div>

      ${filtered.length === 0 ? `
        <div class="empty-state-box">
          <div class="empty-icon">📑</div>
          <h4>Nenhuma vistoria encontrada neste período</h4>
          <p>Não há registros de vistorias entre ${startIso.split('-').reverse().join('/')} e ${endIso.split('-').reverse().join('/')}.</p>
        </div>
      ` : `
        <div class="cards-grid-list">
          ${filtered.map(ins => {
            const total = (ins.checklist || []).length;
            const checked = (ins.checklist || []).filter(c => c.checked).length;
            const conf = total > 0 ? Math.round((checked / total) * 100) : 0;
            const confColor = conf >= 80 ? '#059669' : conf >= 50 ? '#d97706' : '#dc2626';
            return `
              <div class="app-card">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
                  <div>
                    <h4 style="font-size:15px;font-weight:800;color:#0f172a;margin:0;">${ins.type}${ins.unit ? ` · ${escapeAttr(ins.unit)}` : ''}</h4>
                    <p style="font-size:12.5px;color:#64748b;margin:3px 0 0;">${ins.condoName} · ${ins.date} às ${ins.time || '09:00'} · Resp.: ${ins.inspector || 'Gestor'}</p>
                    ${ins.auditTrail?.verificationCode ? `<p style="font-size:11px;color:#475569;margin:2px 0 0;">Código verificador: <strong>${escapeAttr(ins.auditTrail.verificationCode)}</strong></p>` : ''}
                  </div>
                  <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                    <span class="status-badge ${ins.status === 'Concluída' ? 'paid' : 'open'}">${ins.status}</span>
                    <span style="font-size:13px;font-weight:800;color:${confColor};">${conf}% conforme</span>
                    ${ins.digitalAcceptance?.resident ? `<span class="status-badge paid">✍️ Aceito</span>` : ''}
                  </div>
                </div>

                ${ins.observations ? `
                  <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px;font-size:13px;color:#334155;margin-bottom:10px;">
                    <strong>Observações:</strong> ${ins.observations}
                  </div>
                ` : ''}

                <div style="font-size:12.5px;color:#475569;margin-bottom:${(ins.photos || []).length > 0 ? '10px' : '0'};">
                  ✓ ${checked} de ${total} itens verificados no checklist · 📷 ${(ins.photos || []).length} foto(s)
                </div>

                ${(ins.photos || []).length > 0 ? `
                  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
                    ${ins.photos.map(p => p.imageData ? `
                      <img src="${p.imageData}" alt="${escapeAttr(p.caption || 'Foto')}" onclick="openPhotoZoomModal('${p.imageData}', '${escapeAttr(p.caption || ins.type)}')" style="width:72px;height:72px;object-fit:cover;border-radius:8px;border:1px solid #cbd5e1;cursor:pointer;" />
                    ` : '').join('')}
                  </div>
                ` : ''}

                <div style="display:flex;gap:8px;flex-wrap:wrap;padding-top:10px;border-top:1px solid #f1f5f9;">
                  <button class="btn-outline-sm" onclick="AppState.activeInspectionId='${ins.id}'; exportInspectionReportPDF();">📄 Laudo PDF</button>
                  <button class="btn-solid-sm" style="background:${ins.digitalAcceptance?.resident ? '#059669' : '#2563eb'};" onclick="openResidentInspectionAcceptanceModal('${ins.id}')">
                    ${ins.digitalAcceptance?.resident ? '✓ Ver / Atualizar Aceite' : '✍️ Registrar Aceite Digital'}
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    ` : ''}
  `;
}

export function openResidentInspectionAcceptanceModal(insId) {
  const ins = (AppState.db.inspections || []).find(i => i.id === insId);
  if (!ins) return;
  const user = AppState.db.currentUser.resident || {};
  const existing = ins.digitalAcceptance?.resident || null;
  AppState.activeModal = {
    title: '✍️ Aceite Digital do Laudo de Vistoria',
    html: `
      <div style="font-size:12.5px;color:#475569;margin-bottom:12px;">
        <strong>${escapeAttr(ins.condoName)}</strong>${ins.unit ? ` · Unidade: <strong>${escapeAttr(ins.unit)}</strong>` : ''} · ${escapeAttr(ins.type)} (${escapeAttr(ins.date)})
      </div>
      ${existing ? `
        <div style="background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;border-radius:8px;padding:10px 12px;font-size:12.5px;margin-bottom:12px;">
          ✓ Aceite registrado por <strong>${escapeAttr(existing.name)}</strong> (${escapeAttr(existing.document)}) em ${escapeAttr(existing.acceptedAtLocal || existing.acceptedAt)}.
        </div>
      ` : ''}
      <div class="form-group">
        <label class="form-label">Nome Completo</label>
        <input type="text" id="resAccNameInput" class="form-control" value="${escapeAttr(existing?.name || user.fullName || '')}" />
      </div>
      <div class="form-group">
        <label class="form-label">CPF / Documento</label>
        <input type="text" id="resAccDocInput" class="form-control" value="${escapeAttr(existing?.document || user.cpf || '')}" />
      </div>
      <div class="form-group">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <label class="form-label" style="margin:0;">Assinatura na Tela (Opcional)</label>
          <button type="button" class="btn-outline-sm" style="padding:3px 8px;font-size:11px;" onclick="clearAcceptanceCanvas()">Limpar</button>
        </div>
        <canvas id="acceptanceSignatureCanvas" width="440" height="140" style="width:100%;height:140px;border:1.5px dashed #94a3b8;border-radius:10px;background:#f8fafc;touch-action:none;cursor:crosshair;"></canvas>
      </div>
      <div style="display:flex;gap:8px;justify-content:flex-end;">
        <button type="button" class="btn-outline-sm" onclick="closeModal()">Fechar</button>
        <button type="button" class="btn-primary-blue" onclick="submitResidentInspectionAcceptance('${ins.id}')">Confirmar Aceite Digital</button>
      </div>
    `
  };
  renderAll();
  setTimeout(initAcceptanceCanvas, 20);
}

export async function submitResidentInspectionAcceptance(insId) {
  const ins = (AppState.db.inspections || []).find(i => i.id === insId);
  if (!ins) return;
  const fullName = document.getElementById('resAccNameInput')?.value.trim() || '';
  const documentStr = document.getElementById('resAccDocInput')?.value.trim() || '';
  if (!fullName || !documentStr) {
    showToast('Informe seu nome completo e CPF/documento.');
    return;
  }
  const canvas = document.getElementById('acceptanceSignatureCanvas');
  const signatureData = canvas && canvas.dataset.signed === '1' ? canvas.toDataURL('image/png') : '';
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const resAuth = AppState.db.session?.residentAuth;

  if (window.CondoCloud && window.CondoCloud.isCloudEnabled() && resAuth?.cpf && resAuth?.password) {
    const cloudRes = await window.CondoCloud.acceptInspectionResidentCloud({
      cpf: resAuth.cpf,
      password: resAuth.password,
      inspectionId: ins.id,
      fullName,
      document: documentStr,
      signatureData,
      userAgent: ua
    });
    if (!cloudRes.ok) {
      showToast('Erro ao registrar aceite na nuvem: ' + (cloudRes.error || 'Tente novamente.'));
      return;
    }
    ins.digitalAcceptance = cloudRes.digitalAcceptance || ins.digitalAcceptance || {};
  } else {
    const now = new Date();
    ins.digitalAcceptance = {
      ...(ins.digitalAcceptance || {}),
      resident: {
        name: fullName,
        document: documentStr,
        unit: AppState.db.currentUser.resident?.unit || ins.unit || '',
        acceptedAt: now.toISOString(),
        acceptedAtLocal: `${todayFormatted()} ${now.toTimeString().slice(0, 8)}`,
        mode: 'Portal do Condômino (remoto)',
        userAgent: ua,
        signatureData
      }
    };
  }

  window.CondoData.saveDB(AppState.db);
  closeModal();
  showToast('Aceite digital registrado com sucesso!');
}
