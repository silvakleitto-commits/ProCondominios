import { syncAdminRow, syncDeleteAdminRow } from '../cloud-sync.js';
import { closeModal, renderAll } from '../render.js';
import { AppState } from '../state.js';
import { escapeAttr } from '../../utils/dom.js';
import { showToast } from '../../utils/toast.js';

export const SPACE_SHIFTS = [
  { id: 'Manhã', label: '🌅 Manhã (08h às 12h)', short: '🌅 Manhã' },
  { id: 'Tarde', label: '☀️ Tarde (13h às 18h)', short: '☀️ Tarde' },
  { id: 'Noite', label: '🌙 Noite (19h às 23h)', short: '🌙 Noite' },
  { id: 'Dia inteiro', label: '📅 Dia inteiro', short: '📅 Dia inteiro' }
];
export function getShiftLabel(shiftId, short = false) {
  const found = SPACE_SHIFTS.find(s => s.id === shiftId);
  if (!found) return shiftId || '📅 Dia inteiro';
  return short ? found.short : found.label;
}
export function hasShiftConflict(reservations, brDate, shiftId) {
  const dayRes = (reservations || []).filter(r => r.date === brDate);
  if (dayRes.length === 0) return false;
  if (dayRes.some(r => r.blocked)) return true;
  if (shiftId === 'Dia inteiro') return true;
  if (dayRes.some(r => !r.shift || r.shift === 'Dia inteiro')) return true;
  return dayRes.some(r => r.shift === shiftId);
}
export function getSpaceDayStatus(space, brDate) {
  const dayRes = (space?.reservations || []).filter(r => r.date === brDate);
  if (dayRes.length === 0) return { state: 'free', dayRes, freeShifts: ['Manhã', 'Tarde', 'Noite', 'Dia inteiro'] };
  if (dayRes.some(r => r.blocked)) return { state: 'maintenance', dayRes, freeShifts: [] };
  if (dayRes.some(r => !r.shift || r.shift === 'Dia inteiro')) return { state: 'full', dayRes, freeShifts: [] };
  const bookedSet = new Set(dayRes.map(r => r.shift));
  const freePeriodShifts = ['Manhã', 'Tarde', 'Noite'].filter(s => !bookedSet.has(s));
  if (freePeriodShifts.length === 0) return { state: 'full', dayRes, freeShifts: [] };
  return { state: 'partial', dayRes, freeShifts: freePeriodShifts };
}
export function renderAdmAreasComuns() {
  const condos = AppState.db.condos || [];
  const allSpaces = AppState.db.spaces || [];
  const selectedCondo = AppState.admSpacesCondoFilter || 'Todos';

  const spaces = allSpaces.filter(sp => {
    if (selectedCondo === 'Todos') return true;
    const spCondo = String(sp.condoName || '').trim().toLowerCase();
    return spCondo === selectedCondo.trim().toLowerCase() || spCondo === 'todos' || !spCondo;
  });

  const selectedSpace = spaces.find(sp => sp.id === AppState.admSelectedSpaceId) || null;
  if (AppState.admSelectedSpaceId && !selectedSpace) {
    AppState.admSelectedSpaceId = null;
  }

  let calendarHtml = '';
  if (selectedSpace) {
    const year = AppState.admCalendarYear;
    const month = AppState.admCalendarMonth;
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
      const st = getSpaceDayStatus(selectedSpace, br);
      const isBlocked = st.state === 'maintenance';
      const isFull = st.state === 'full';
      const isPartial = st.state === 'partial';
      const bg = isBlocked ? '#f1f5f9' : isFull ? '#fef2f2' : isPartial ? '#fffbeb' : '#ffffff';
      const border = isToday ? '#2563eb' : (isBlocked ? '#cbd5e1' : isFull ? '#fecaca' : isPartial ? '#fde68a' : '#e2e8f0');
      const badge = isBlocked
        ? `<span style="font-size:10px;color:#475569;font-weight:700;">🔒 Manutenção</span>`
        : isFull
          ? `<span style="font-size:10px;color:#dc2626;font-weight:700;">Ocupado</span>`
          : isPartial
            ? `<span style="font-size:10px;color:#d97706;font-weight:700;">${st.dayRes.length}/3 turnos</span>`
            : `<span style="font-size:10px;color:#059669;font-weight:600;">Livre</span>`;

      cells.push(`
        <button type="button" onclick="handleAdminSpaceDayClick('${selectedSpace.id}', '${iso}')" style="background:${bg};border:${isToday ? '2px' : '1px'} solid ${border};border-radius:10px;padding:8px 4px;min-height:58px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;cursor:pointer;">
          <span style="font-size:14px;font-weight:700;color:${isToday ? '#1d4ed8' : '#0f172a'};">${d}${isToday ? ' · Hoje' : ''}</span>
          ${badge}
        </button>
      `);
    }

    const reservations = selectedSpace.reservations || [];
    calendarHtml = `
      <div style="margin-top:20px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
          <div>
            <h3 style="font-size:16px;font-weight:800;color:#0f172a;margin:0;">📅 Calendário — ${selectedSpace.name}</h3>
            <span style="font-size:12.5px;color:#64748b;">🏢 ${selectedSpace.condoName || 'Todos'} · ${selectedSpace.subtitle || ''} · Taxa: ${selectedSpace.fee || 'Gratuito'}</span>
          </div>
          <button class="btn-outline-sm" onclick="AppState.admSelectedSpaceId=null; renderAll();">Fechar Calendário</button>
        </div>

        <div class="app-card" style="margin-bottom:16px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
            <button class="btn-outline-sm" onclick="changeAdmSpaceMonth(-1)">‹ Anterior</button>
            <div style="text-align:center;">
              <h4 style="font-size:16px;font-weight:800;color:#0f172a;margin:0;">${monthNames[month]} ${year}</h4>
              <span style="font-size:11.5px;color:#64748b;">Mesmo calendário disponibilizado para o morador · Clique em um dia para reservar ou bloquear turnos</span>
            </div>
            <button class="btn-outline-sm" onclick="changeAdmSpaceMonth(1)">Próximo ›</button>
          </div>

          <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-bottom:6px;text-align:center;">
            ${weekDays.map(w => `<div style="font-size:11.5px;font-weight:700;color:#64748b;padding:4px 0;">${w}</div>`).join('')}
          </div>

          <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;">
            ${cells.join('')}
          </div>

          <div style="display:flex;gap:16px;flex-wrap:wrap;margin-top:14px;padding-top:12px;border-top:1px solid #f1f5f9;font-size:12px;color:#475569;">
            <span>🟢 <strong>Livre:</strong> todos os turnos livres</span>
            <span>🟡 <strong>Parcial:</strong> turnos ainda disponíveis</span>
            <span>🔴 <strong>Ocupado:</strong> todos os turnos ocupados</span>
            <span>🔒 <strong>Manutenção:</strong> bloqueado pela gestão</span>
          </div>
        </div>

        <div class="app-card">
          <h4 style="font-size:14.5px;font-weight:700;color:#0f172a;margin-bottom:10px;">Reservas e Bloqueios (${reservations.length})</h4>
          ${reservations.length === 0 ? `<p style="font-size:13px;color:#64748b;">Nenhuma reserva ou bloqueio registrado nesta área comum.</p>` : reservations.map(r => `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px;border:1px solid #e2e8f0;border-radius:8px;margin-bottom:8px;background:${r.blocked ? '#f1f5f9' : '#f8fafc'};">
              <div>
                <strong style="font-size:13.5px;color:#0f172a;">${r.blocked ? '🔒' : '📅'} ${r.date} · ${getShiftLabel(r.shift || 'Dia inteiro', true)}</strong>
                <div style="font-size:12px;color:#64748b;">${r.blocked ? `Manutenção: ${r.resident || 'Bloqueado'}` : `Unidade ${r.unit || '-'} · ${r.resident || 'Morador'}`}</div>
              </div>
              <button class="btn-outline-sm" style="color:#dc2626;border-color:#fecaca;" onclick="cancelAdminSpaceReservation('${selectedSpace.id}', '${escapeAttr(r.date)}', '${escapeAttr(r.shift || '')}')">${r.blocked ? 'Desbloquear' : 'Cancelar Reserva'}</button>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  return `
    <div class="section-header-row" style="flex-wrap:wrap;gap:10px;">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
        <label style="font-size:13px;font-weight:700;color:#475569;">Condomínio:</label>
        <select class="form-control" style="max-width:280px;" onchange="AppState.admSpacesCondoFilter=this.value; AppState.admSelectedSpaceId=null; renderAll();">
          <option value="Todos" ${selectedCondo === 'Todos' ? 'selected' : ''}>Todos os condomínios (${allSpaces.length})</option>
          ${condos.map(c => `<option value="${escapeAttr(c.name)}" ${selectedCondo === c.name ? 'selected' : ''}>${c.name}</option>`).join('')}
        </select>
      </div>
      <button class="btn-solid-sm" onclick="openNewSpaceModal('${selectedCondo !== 'Todos' ? escapeAttr(selectedCondo) : ''}')">+ Nova Área Comum</button>
    </div>

    ${spaces.length === 0 ? `
      <div class="empty-state-box">
        <div class="empty-icon">📅</div>
        <h4>Nenhuma área comum cadastrada</h4>
        <p>Cadastre salão de festas, churrasqueira ou outros espaços para liberar o calendário de reservas aos moradores.</p>
        <button class="btn-solid-sm" onclick="openNewSpaceModal('${selectedCondo !== 'Todos' ? escapeAttr(selectedCondo) : ''}')">+ Cadastrar Área Comum</button>
      </div>
    ` : `
      <div class="cards-grid-list">
        ${spaces.map(sp => {
          const isSel = selectedSpace && selectedSpace.id === sp.id;
          return `
            <div class="app-card clickable" onclick="AppState.admSelectedSpaceId='${sp.id}'; renderAll();" style="border-color:${isSel ? '#2563eb' : '#e2e8f0'};background:${isSel ? '#eff6ff' : '#ffffff'};">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
                <div>
                  <h4 style="font-size:15px;font-weight:700;color:#0f172a;">📅 ${sp.name}</h4>
                  <p style="font-size:12.5px;color:#475569;margin-top:3px;">${/^\d+$/.test(String(sp.subtitle || '').trim()) ? `${String(sp.subtitle).trim()} pessoas` : (sp.subtitle || 'Área comum')}</p>
                  <p style="font-size:12px;color:#64748b;margin-top:6px;">🏢 ${sp.condoName || 'Todos'} · Taxa: <strong>${sp.fee || 'Gratuito'}</strong></p>
                </div>
                <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px;">
                  <span class="status-badge info">${(sp.reservations || []).length} reserva(s)</span>
                  <div style="display:flex;gap:6px;">
                    <button class="btn-outline-sm" style="padding:3px 8px;font-size:11px;" onclick="event.stopPropagation(); openEditSpaceModal('${sp.id}');">✏️ Editar</button>
                    <button class="btn-outline-sm" style="padding:4px 9px;font-size:12px;color:#b91c1c;border-color:#fca5a5;background:#fef2f2;" onclick="event.stopPropagation(); deleteSpace('${sp.id}');" title="Excluir área comum">🗑️</button>
                  </div>
                  <span style="font-size:11.5px;font-weight:700;color:#2563eb;">Abrir Calendário →</span>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}

    ${calendarHtml}
  `;
}
export function openEditSpaceModal(spaceId) {
  const sp = (AppState.db.spaces || []).find(x => x.id === spaceId);
  if (!sp) return;
  const condos = AppState.db.condos || [];
  AppState.activeModal = {
    title: `Editar Área Comum — ${sp.name}`,
    html: `
      <div class="form-group">
        <label class="form-label">Condomínio</label>
        <select id="editSpCondo" class="form-control">
          <option value="Todos" ${!sp.condoName || sp.condoName === 'Todos' ? 'selected' : ''}>Todos os condomínios</option>
          ${condos.map(c => `<option value="${escapeAttr(c.name)}" ${c.name === sp.condoName ? 'selected' : ''}>${c.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Nome do Espaço</label>
        <input type="text" id="editSpName" class="form-control" value="${escapeAttr(sp.name || '')}" />
      </div>
      <div class="form-group">
        <label class="form-label">Capacidade / Horário</label>
        <input type="text" id="editSpSub" class="form-control" value="${escapeAttr(sp.subtitle || '')}" />
      </div>
      <div class="form-group">
        <label class="form-label">Taxa de Reserva</label>
        <input type="text" id="editSpFee" class="form-control" value="${escapeAttr(sp.fee || 'Gratuito')}" />
      </div>
      <div class="form-group">
        <label class="form-label">Regras de Uso</label>
        <textarea id="editSpRules" class="form-control" rows="2">${sp.rules || ''}</textarea>
      </div>
      <div style="display:flex;gap:10px;justify-content:flex-end;">
        <button class="btn-outline-sm" onclick="closeModal()">Cancelar</button>
        <button class="btn-primary-blue" style="width:auto;" onclick="saveEditedSpace('${sp.id}')">💾 Salvar Alterações</button>
      </div>
    `
  };
  renderAll();
}
export function saveEditedSpace(spaceId) {
  const sp = (AppState.db.spaces || []).find(x => x.id === spaceId);
  if (!sp) return;
  const name = document.getElementById('editSpName')?.value.trim() || '';
  if (!name) {
    showToast('Informe o nome do espaço.');
    return;
  }
  sp.condoName = document.getElementById('editSpCondo')?.value || 'Todos';
  sp.name = name;
  sp.subtitle = document.getElementById('editSpSub')?.value.trim() || 'Área comum do condomínio';
  sp.fee = document.getElementById('editSpFee')?.value.trim() || 'Gratuito';
  sp.rules = document.getElementById('editSpRules')?.value.trim() || sp.rules || '';

  window.CondoData.saveDB(AppState.db);
  syncAdminRow('spaces', {
    id: sp.id,
    condo_name: sp.condoName,
    name: sp.name,
    subtitle: sp.subtitle,
    fee: sp.fee,
    rules: sp.rules,
    reservations: sp.reservations || []
  });
  closeModal();
  showToast(`Área comum "${sp.name}" atualizada!`);
}
export function deleteSpace(spaceId) {
  AppState.db.spaces = (AppState.db.spaces || []).filter(sp => sp.id !== spaceId);
  if (AppState.admSelectedSpaceId === spaceId) AppState.admSelectedSpaceId = null;
  window.CondoData.saveDB(AppState.db);
  syncDeleteAdminRow('spaces', spaceId);
  showToast('Área comum removida.');
  renderAll();
}
export function changeAdmSpaceMonth(delta) {
  let m = AppState.admCalendarMonth + delta;
  let y = AppState.admCalendarYear;
  if (m < 0) { m = 11; y -= 1; }
  if (m > 11) { m = 0; y += 1; }
  AppState.admCalendarMonth = m;
  AppState.admCalendarYear = y;
  renderAll();
}
export function handleAdminSpaceDayClick(spaceId, isoDate) {
  const sp = (AppState.db.spaces || []).find(x => x.id === spaceId);
  if (!sp) return;
  const [y, m, d] = isoDate.split('-');
  const brDate = `${d}/${m}/${y}`;
  const st = getSpaceDayStatus(sp, brDate);
  const existingList = st.dayRes || [];
  const availableShifts = SPACE_SHIFTS.filter(sh => !hasShiftConflict(sp.reservations, brDate, sh.id));

  AppState.activeModal = {
    title: `${sp.name} (${brDate})`,
    html: `
      ${existingList.length > 0 ? `
        <div style="margin-bottom:14px;">
          <label class="form-label">Agendamentos / Bloqueios neste dia (${existingList.length})</label>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${existingList.map(r => {
              const isBlocked = Boolean(r.blocked);
              const rShift = r.shift || 'Dia inteiro';
              return `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px;border:1px solid #e2e8f0;border-radius:10px;background:${isBlocked ? '#f1f5f9' : '#fef2f2'};">
                  <div>
                    <div style="font-size:13px;font-weight:700;color:#0f172a;">${isBlocked ? '🔒' : '📅'} ${getShiftLabel(rShift, true)}</div>
                    <div style="font-size:12px;color:#475569;">${isBlocked ? `Manutenção: ${r.resident || 'Bloqueado'}` : `${r.resident || 'Morador'} (Unid. ${r.unit || '-'})`}</div>
                  </div>
                  <button class="btn-outline-sm" style="color:#dc2626;border-color:#fecaca;" onclick="cancelAdminSpaceReservation('${sp.id}', '${escapeAttr(brDate)}', '${escapeAttr(r.shift || '')}'); handleAdminSpaceDayClick('${sp.id}', '${isoDate}');">${isBlocked ? 'Desbloquear' : 'Cancelar'}</button>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}

      ${availableShifts.length > 0 ? `
        <div style="border-top:${existingList.length > 0 ? '1px solid #e2e8f0;padding-top:12px;' : ''}">
          <div class="form-group">
            <label class="form-label">Turno</label>
            <select id="admResShift" class="form-control">
              ${availableShifts.map(sh => `<option value="${escapeAttr(sh.id)}">${sh.label}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Morador / Responsável (ou Motivo da Manutenção)</label>
            <input type="text" id="admResName" class="form-control" placeholder="Ex: João Silva ou Manutenção elétrica" value="Administração" />
          </div>
          <div class="form-group">
            <label class="form-label">Unidade (para reserva)</label>
            <input type="text" id="admResUnit" class="form-control" placeholder="Ex: 101" value="Gestão" />
          </div>
          <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;">
            <button class="btn-outline-sm" onclick="closeModal()">Fechar</button>
            <button class="btn-outline-sm" style="border-color:#475569;color:#334155;" onclick="confirmAdminSpaceReservation('${sp.id}', '${escapeAttr(brDate)}', true)">🔒 Bloquear p/ Manutenção</button>
            <button class="btn-solid-sm" onclick="confirmAdminSpaceReservation('${sp.id}', '${escapeAttr(brDate)}', false)">Confirmar Reserva</button>
          </div>
        </div>
      ` : `
        <div style="display:flex;justify-content:flex-end;">
          <button class="btn-outline-sm" onclick="closeModal()">Fechar</button>
        </div>
      `}
    `
  };
  renderAll();
}
export function confirmAdminSpaceReservation(spaceId, brDate, isBlocked = false) {
  const sp = (AppState.db.spaces || []).find(x => x.id === spaceId);
  if (!sp) return;
  const shift = isBlocked ? 'Dia inteiro' : (document.getElementById('admResShift')?.value || 'Dia inteiro');
  const rawName = document.getElementById('admResName')?.value.trim() || '';
  const resident = isBlocked ? (rawName && rawName !== 'Administração' ? rawName : 'Manutenção programada') : (rawName || 'Administração');
  const unit = isBlocked ? 'MANUTENÇÃO' : (document.getElementById('admResUnit')?.value.trim() || 'Gestão');
  if (!Array.isArray(sp.reservations)) sp.reservations = [];
  if (hasShiftConflict(sp.reservations, brDate, shift)) {
    showToast('Este turno/data já está ocupado.');
    return;
  }
  sp.reservations.push({ date: brDate, shift, unit, resident, blocked: Boolean(isBlocked) });
  window.CondoData.saveDB(AppState.db);
  syncAdminRow('spaces', {
    id: sp.id,
    condo_name: sp.condoName || 'Todos',
    name: sp.name,
    subtitle: sp.subtitle,
    fee: sp.fee,
    rules: sp.rules,
    reservations: sp.reservations
  });
  closeModal();
  showToast(isBlocked ? `Data ${brDate} bloqueada para manutenção!` : `Reserva (${shift}) confirmada para ${brDate}!`);
}
export function cancelAdminSpaceReservation(spaceId, brDate, shift = '') {
  const sp = (AppState.db.spaces || []).find(x => x.id === spaceId);
  if (!sp) return;
  sp.reservations = (sp.reservations || []).filter(r => {
    if (r.date !== brDate) return true;
    if (!shift) return false;
    return (r.shift || '') !== shift;
  });
  window.CondoData.saveDB(AppState.db);
  syncAdminRow('spaces', {
    id: sp.id,
    condo_name: sp.condoName || 'Todos',
    name: sp.name,
    subtitle: sp.subtitle,
    fee: sp.fee,
    rules: sp.rules,
    reservations: sp.reservations
  });
  showToast(`Reserva de ${brDate}${shift ? ` (${shift})` : ''} cancelada.`);
  renderAll();
}
export function openNewSpaceModal(defaultCondo = '') {
  const condos = AppState.db.condos || [];
  AppState.activeModal = {
    title: 'Cadastrar Área Comum',
    html: `
      <div class="form-group">
        <label class="form-label">Condomínio</label>
        <select id="newSpCondo" class="form-control">
          <option value="Todos" ${!defaultCondo || defaultCondo === 'Todos' ? 'selected' : ''}>Todos os condomínios</option>
          ${condos.map(c => `<option value="${escapeAttr(c.name)}" ${c.name === defaultCondo ? 'selected' : ''}>${c.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Nome do Espaço</label>
        <input type="text" id="newSpName" class="form-control" placeholder="Ex: Salão de Festas / Churrasqueira" />
      </div>
      <div class="form-group">
        <label class="form-label">Capacidade / Horário</label>
        <input type="text" id="newSpSub" class="form-control" placeholder="Ex: Capacidade 50 pessoas" />
      </div>
      <div class="form-group">
        <label class="form-label">Taxa de Reserva</label>
        <input type="text" id="newSpFee" class="form-control" placeholder="Ex: R$ 100,00 ou Gratuito" value="Gratuito" />
      </div>
      <button class="btn-primary-blue" onclick="saveNewSpace()">Cadastrar Espaço</button>
    `
  };
  renderAll();
}
export function saveNewSpace() {
  const condoName = document.getElementById('newSpCondo')?.value || 'Todos';
  const name = document.getElementById('newSpName').value.trim();
  const subtitle = document.getElementById('newSpSub').value.trim() || 'Área comum do condomínio';
  const fee = document.getElementById('newSpFee').value.trim() || 'Gratuito';
  if (!name) {
    showToast('Informe o nome do espaço.');
    return;
  }

  const newSp = {
    id: 'sp-' + Date.now(),
    condoName,
    name,
    subtitle,
    fee,
    rules: 'Respeitar as normas de horário e limpeza do condomínio.',
    reservations: []
  };
  AppState.db.spaces.push(newSp);
  window.CondoData.saveDB(AppState.db);
  syncAdminRow('spaces', {
    id: newSp.id,
    condo_name: newSp.condoName,
    name: newSp.name,
    subtitle: newSp.subtitle,
    fee: newSp.fee,
    rules: newSp.rules,
    reservations: newSp.reservations
  });
  closeModal();
  showToast(`Espaço "${name}" cadastrado!`);
}
export function openSpaceReserveModal(spaceId, preselectedDate = '', preselectedShift = '') {
  const sp = AppState.db.spaces.find(x => x.id === spaceId);
  if (!sp) return;
  const user = AppState.db.currentUser.resident || {};
  const brDate = preselectedDate && preselectedDate.includes('-') ? preselectedDate.split('-').reverse().join('/') : preselectedDate;
  const shiftOptionsHtml = SPACE_SHIFTS.map(s => {
    const occupied = brDate ? hasShiftConflict(sp.reservations, brDate, s.id) : false;
    const selected = preselectedShift === s.id ? 'selected' : '';
    return `<option value="${s.id}" ${occupied ? 'disabled' : ''} ${selected}>${s.label}${occupied ? ' (Indisponível)' : ''}</option>`;
  }).join('');
  AppState.activeModal = {
    title: `Reservar ${sp.name}`,
    html: `
      <p style="font-size:13px;color:#475569;margin-bottom:10px;">${sp.subtitle} — Taxa: <strong>${sp.fee}</strong></p>
      <div class="form-group">
        <label class="form-label">Escolha a Data da Reserva</label>
        <input type="date" id="reserveDateInput" class="form-control" value="${escapeAttr(preselectedDate)}" onchange="openSpaceReserveModal('${sp.id}', this.value)" required />
      </div>
      <div class="form-group">
        <label class="form-label">Turno</label>
        <select id="reserveShiftSelect" class="form-control" required>
          ${shiftOptionsHtml}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Unidade</label>
        <input type="text" id="reserveUnitInput" class="form-control" value="${escapeAttr(user.unit || 'Unidade não informada')}" readonly style="background:#f1f5f9;color:#475569;cursor:not-allowed;" />
      </div>
      <div style="margin-bottom:14px;font-size:12px;color:#64748b;">
        <strong>Reservas agendadas (${(sp.reservations || []).length}):</strong>
        ${(sp.reservations || []).map(r => `<div>• ${r.date} · ${getShiftLabel(r.shift || 'Dia inteiro', true)} — ${r.unit} (${r.resident})</div>`).join('') || '<div>Nenhuma data reservada ainda.</div>'}
      </div>
      <button class="btn-primary-blue" onclick="confirmSpaceReservation('${sp.id}')">
        Confirmar Reserva
      </button>
    `
  };
  renderAll();
}
export async function confirmSpaceReservation(spaceId) {
  const sp = AppState.db.spaces.find(x => x.id === spaceId);
  const dateInput = document.getElementById('reserveDateInput');
  const shiftSelect = document.getElementById('reserveShiftSelect');
  const rawDate = dateInput && dateInput.value ? dateInput.value : '';
  const shift = shiftSelect && shiftSelect.value ? shiftSelect.value : 'Dia inteiro';
  if (!rawDate) {
    showToast('Selecione uma data para a reserva.');
    return;
  }
  const formatted = rawDate.includes('-') ? rawDate.split('-').reverse().join('/') : rawDate;
  const user = AppState.db.currentUser.resident || {};
  const unitVal = user.unit || 'Unidade não informada';

  if (sp) {
    if (hasShiftConflict(sp.reservations, formatted, shift)) {
      showToast('Este turno/data já está reservado para esta área comum.');
      return;
    }
    const newReservation = {
      date: formatted,
      shift,
      unit: unitVal,
      resident: user.fullName || 'Condômino'
    };
    sp.reservations.push(newReservation);
    window.CondoData.saveDB(AppState.db);

    if (window.CondoCloud && window.CondoCloud.isCloudEnabled()) {
      const resAuth = AppState.db.session.residentAuth;
      const sb = window.CondoCloud.getSupabaseClient();
      if (resAuth && sb) {
        try {
          await sb.rpc('resident_reserve_space', {
            p_cpf: resAuth.cpf,
            p_password: resAuth.password,
            p_space_id: sp.id,
            p_reservation: newReservation
          });
        } catch (err) {
          console.error('Erro RPC resident_reserve_space:', err);
        }
      } else {
        syncAdminRow('spaces', {
          id: sp.id,
          name: sp.name,
          subtitle: sp.subtitle,
          fee: sp.fee,
          rules: sp.rules,
          reservations: sp.reservations
        });
      }
    }
  }
  closeModal();
  showToast(`Reserva de ${sp.name} confirmada para ${formatted}!`);
}
