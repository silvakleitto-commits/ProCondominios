import { createPendingRecord, syncAdminRow, syncDeleteAdminRow } from '../cloud-sync.js';
import { filterByInspectorCondos, isInspectorUser } from '../permissions.js';
import { closeModal, renderAll } from '../render.js';
import { AppState } from '../state.js';
import { escapeAttr } from '../../utils/dom.js';
import { todayFormatted } from '../../utils/format.js';
import { Icons } from '../../utils/icons.js';
import { showToast } from '../../utils/toast.js';

export function isInspectionCompleted(ins) {
  return String(ins?.status || '').startsWith('Concluída');
}

export function computeInspectionVerificationCode(ins) {
  const payload = [
    ins.id || '',
    ins.condoName || '',
    ins.unit || '',
    ins.type || '',
    ins.date || '',
    ins.time || '',
    ins.inspector || '',
    (ins.checklist || []).map(c => `${c.name}:${c.checked ? 1 : 0}`).join(','),
    (ins.photos || []).length
  ].join('|');
  let h = 0x811c9dc5;
  for (let i = 0; i < payload.length; i++) {
    h ^= payload.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return 'PCV-' + (h >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

export function buildAuditTrailForInspection(ins) {
  const admin = AppState.db.currentUser?.admin || {};
  const now = new Date();
  const prev = ins.auditTrail || {};
  return {
    inspectorId: prev.inspectorId || admin.id || '',
    inspectorName: prev.inspectorName || admin.fullName || ins.inspector || 'Gestor',
    inspectorEmail: prev.inspectorEmail || admin.email || '',
    inspectorCpf: prev.inspectorCpf || admin.cpf || '',
    startedAt: prev.startedAt || now.toISOString(),
    completedAt: now.toISOString(),
    completedAtLocal: `${todayFormatted()} ${now.toTimeString().slice(0, 8)}`,
    verificationCode: computeInspectionVerificationCode(ins),
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : ''
  };
}

export function initAcceptanceCanvas() {
  if (typeof document === 'undefined') return;
  const canvas = document.getElementById('acceptanceSignatureCanvas');
  if (!canvas || canvas.dataset.bound === '1') return;
  canvas.dataset.bound = '1';
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  let drawing = false;
  canvas.dataset.signed = '0';

  const getPos = ev => {
    const rect = canvas.getBoundingClientRect();
    const pt = ev.touches && ev.touches[0] ? ev.touches[0] : ev;
    return {
      x: (pt.clientX - rect.left) * (canvas.width / rect.width),
      y: (pt.clientY - rect.top) * (canvas.height / rect.height)
    };
  };
  const start = ev => {
    drawing = true;
    canvas.dataset.signed = '1';
    const p = getPos(ev);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    if (ev.cancelable) ev.preventDefault();
  };
  const move = ev => {
    if (!drawing) return;
    const p = getPos(ev);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    if (ev.cancelable) ev.preventDefault();
  };
  const end = () => { drawing = false; };

  canvas.addEventListener('mousedown', start);
  canvas.addEventListener('mousemove', move);
  window.addEventListener('mouseup', end);
  canvas.addEventListener('touchstart', start, { passive: false });
  canvas.addEventListener('touchmove', move, { passive: false });
  canvas.addEventListener('touchend', end);
}

export function clearAcceptanceCanvas() {
  const canvas = document.getElementById('acceptanceSignatureCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  canvas.dataset.signed = '0';
}

export function openInspectionAcceptanceModal(insId) {
  const ins = (AppState.db.inspections || []).find(i => i.id === insId);
  if (!ins) return;
  const admin = AppState.db.currentUser?.admin || {};
  const acc = ins.digitalAcceptance || {};
  AppState.activeModal = {
    title: '✍️ Aceite Digital da Vistoria',
    html: `
      <div style="font-size:12.5px;color:#475569;margin-bottom:12px;">
        <strong>${escapeAttr(ins.condoName)}</strong>${ins.unit ? ` · Unidade: <strong>${escapeAttr(ins.unit)}</strong>` : ''} · ${escapeAttr(ins.type)}
      </div>
      <div class="form-group">
        <label class="form-label">Quem está assinando?</label>
        <select id="accRoleSelect" class="form-control" onchange="const n=document.getElementById('accNameInput');const d=document.getElementById('accDocInput');if(this.value==='inspector'){n.value='${escapeAttr(admin.fullName || ins.inspector || '')}';d.value='${escapeAttr(admin.cpf || admin.email || '')}';}else{n.value='';d.value='';}">
          <option value="resident">Morador / Inquilino (Presencial)</option>
          <option value="inspector">Vistoriador / Síndico</option>
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Nome Completo</label>
        <input type="text" id="accNameInput" class="form-control" placeholder="Nome completo do signatário" value="${escapeAttr(acc.resident?.name || '')}" />
      </div>
      <div class="form-group">
        <label class="form-label">CPF / Documento</label>
        <input type="text" id="accDocInput" class="form-control" placeholder="000.000.000-00" value="${escapeAttr(acc.resident?.document || '')}" />
      </div>
      <div class="form-group">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <label class="form-label" style="margin:0;">Assinatura na Tela (Opcional)</label>
          <button type="button" class="btn-outline-sm" style="padding:3px 8px;font-size:11px;" onclick="clearAcceptanceCanvas()">Limpar</button>
        </div>
        <canvas id="acceptanceSignatureCanvas" width="440" height="140" style="width:100%;height:140px;border:1.5px dashed #94a3b8;border-radius:10px;background:#f8fafc;touch-action:none;cursor:crosshair;"></canvas>
      </div>
      <div style="display:flex;gap:8px;justify-content:flex-end;">
        <button type="button" class="btn-outline-sm" onclick="closeModal()">Cancelar</button>
        <button type="button" class="btn-primary-blue" onclick="saveInspectionAcceptance('${ins.id}')">Registrar Aceite Digital</button>
      </div>
    `
  };
  renderAll();
  setTimeout(initAcceptanceCanvas, 20);
}

export function saveInspectionAcceptance(insId) {
  const ins = (AppState.db.inspections || []).find(i => i.id === insId);
  if (!ins) return;
  const role = document.getElementById('accRoleSelect')?.value || 'resident';
  const name = document.getElementById('accNameInput')?.value.trim() || '';
  const doc = document.getElementById('accDocInput')?.value.trim() || '';
  if (!name || !doc) {
    showToast('Informe o nome completo e o CPF/documento para registrar o aceite.');
    return;
  }
  const canvas = document.getElementById('acceptanceSignatureCanvas');
  const signatureData = canvas && canvas.dataset.signed === '1' ? canvas.toDataURL('image/png') : '';
  const now = new Date();
  const entry = {
    name,
    document: doc,
    unit: ins.unit || '',
    acceptedAt: now.toISOString(),
    acceptedAtLocal: `${todayFormatted()} ${now.toTimeString().slice(0, 8)}`,
    mode: 'Presencial (Painel)',
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
    signatureData
  };
  ins.digitalAcceptance = { ...(ins.digitalAcceptance || {}), [role]: entry };
  if (!ins.auditTrail || !ins.auditTrail.verificationCode) {
    ins.auditTrail = buildAuditTrailForInspection(ins);
  }
  window.CondoData.saveDB(AppState.db);
  syncInspectionCloud(ins);
  closeModal();
  showToast('Aceite digital registrado na vistoria!');
}
export function openCompletedInspectionModal(insId, isMaximized = false) {
  const ins = (AppState.db.inspections || []).find(i => i.id === insId);
  if (!ins) return;
  const checklist = ins.checklist || [];
  const totalItems = checklist.length;
  const checkedItems = checklist.filter(c => c.checked).length;
  const uncheckedItems = checklist.filter(c => !c.checked);
  const conformity = totalItems > 0 ? Math.round((checkedItems / totalItems) * 100) : 0;
  const allOk = totalItems > 0 && uncheckedItems.length === 0;
  const originLabel = `Vistoria ${ins.date} (${ins.id})`;
  const exactOriginPendings = (AppState.db.pendings || []).filter(p => p.origin === originLabel);
  const relatedPendings = exactOriginPendings.length > 0
    ? exactOriginPendings
    : (AppState.db.pendings || []).filter(p =>
        p.condoName === ins.condoName &&
        !String(p.origin || '').includes('(vis-') &&
        uncheckedItems.some(u => p.title === `Pendência: ${u.name}`)
      );
  const photos = ins.photos || [];

  AppState.activeModal = {
    title: `Vistoria Concluída · ${ins.condoName}`,
    maximized: isMaximized,
    headerActions: `
      <button class="btn-outline-sm" onclick="openCompletedInspectionModal('${ins.id}', ${!isMaximized})">
        ${isMaximized ? '🗗 Restaurar' : '⛶ Maximizar'}
      </button>
    `,
    html: `
      <div style="padding-right:2px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;padding:12px;border-radius:10px;background:${allOk ? '#ecfdf5' : '#fffbeb'};border:1px solid ${allOk ? '#a7f3d0' : '#fde68a'};margin-bottom:14px;">
          <div>
            <div style="font-size:14px;font-weight:800;color:${allOk ? '#065f46' : '#92400e'};">
              ${allOk ? '✓ Tudo OK — 100% Conforme' : `⚠️ Concluída com ${uncheckedItems.length} pendência(s)`}
            </div>
            <div style="font-size:12px;color:#475569;margin-top:2px;">
              ${ins.type} · ${ins.date} às ${ins.time || '09:00'} · Resp.: ${ins.inspector || 'Gestor'} · Conformidade: <strong>${conformity}%</strong>
            </div>
          </div>
          <span class="status-badge ${allOk ? 'paid' : 'open'}">${ins.status}</span>
        </div>

        ${ins.observations ? `
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px;margin-bottom:14px;">
            <div style="font-size:12px;font-weight:700;color:#475569;margin-bottom:4px;">Observações de Campo</div>
            <div style="font-size:13.5px;color:#1e293b;line-height:1.5;white-space:pre-wrap;">${ins.observations}</div>
          </div>
        ` : ''}

        <div style="font-size:13px;font-weight:800;color:#0f172a;margin-bottom:8px;">Checklist (${checkedItems}/${totalItems} OK)</div>
        <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:16px;">
          ${checklist.map(item => {
            const itemPhotos = [
              ...(Array.isArray(item.photos) ? item.photos : []),
              ...photos.filter(p => p.checklistItemId === item.id)
            ];
            return `
              <div style="padding:8px 12px;border-radius:8px;border:1px solid ${item.checked ? '#d1fae5' : '#fecaca'};background:${item.checked ? '#f0fdf4' : '#fef2f2'};">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <div>
                    <div style="font-size:13px;font-weight:600;color:#0f172a;">${item.name}</div>
                    ${item.note ? `<div style="font-size:11.5px;color:#64748b;">${item.note}</div>` : ''}
                  </div>
                  <span class="status-badge ${item.checked ? 'paid' : 'overdue'}">${item.checked ? '✓ OK' : '⚠️ Pendente'}</span>
                </div>
                ${itemPhotos.length > 0 ? `
                  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
                    ${itemPhotos.map(p => p.imageData ? `
                      <img src="${p.imageData}" alt="${escapeAttr(p.caption || item.name)}" onclick="openPhotoZoomModal('${p.imageData}', '${escapeAttr(p.caption || item.name)}')" style="width:56px;height:56px;object-fit:cover;border-radius:6px;border:1px solid #cbd5e1;cursor:pointer;" />
                    ` : '').join('')}
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>

        ${relatedPendings.length > 0 ? `
          <div style="font-size:13px;font-weight:800;color:#0f172a;margin-bottom:8px;">Pendências Vinculadas (${relatedPendings.length})</div>
          <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:16px;">
            ${relatedPendings.map(p => `
              <div style="padding:8px 12px;border-radius:8px;border:1px solid #e2e8f0;background:#fff;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <div style="flex:1;">
                  <div style="font-size:13px;font-weight:700;color:#0f172a;">${p.title}</div>
                  <div style="font-size:11.5px;color:#64748b;">${p.subtitle}</div>
                </div>
                <div style="display:flex;align-items:center;gap:8px;">
                  <span class="status-badge ${p.status === 'Resolvida' ? 'paid' : 'open'}">${p.status === 'Resolvida' ? '✓ Concluída' : p.status}</span>
                  ${p.status !== 'Resolvida' ? `
                    <button type="button" class="btn-solid-sm" style="background:#059669;padding:5px 10px;font-size:11.5px;" onclick="resolvePendingFromInspectionModal('${ins.id}', '${p.id}')">
                      ✓ Concluir
                    </button>
                  ` : ''}
                </div>
              </div>
            `).join('')}
          </div>
        ` : ''}

        <div style="font-size:13px;font-weight:800;color:#0f172a;margin-bottom:8px;">Registro Fotográfico (${photos.length})</div>
        ${photos.length === 0 ? `
          <p style="font-size:12.5px;color:#64748b;margin-bottom:14px;">Nenhuma foto registrada nesta vistoria.</p>
        ` : `
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px;margin-bottom:16px;">
            ${photos.map(p => `
              <div style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;background:#fff;">
                ${p.imageData ? `<img src="${p.imageData}" alt="${escapeAttr(p.caption)}" onclick="openPhotoZoomModal('${p.imageData}', '${escapeAttr(p.caption)}')" style="width:100%;height:110px;object-fit:cover;cursor:pointer;display:block;" />` : ''}
                <div style="padding:6px 8px;font-size:11.5px;">
                  <div style="font-weight:700;color:#0f172a;">${p.caption || 'Foto'}</div>
                  <div style="color:#64748b;">${p.area || ''} · ${p.tag || ''}</div>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>

      <div style="display:flex;gap:8px;justify-content:flex-end;align-items:center;margin-top:12px;padding-top:10px;border-top:1px solid #f1f5f9;flex-wrap:wrap;">
        <button class="btn-outline-sm" style="white-space:nowrap;" onclick="openInspectionAcceptanceModal('${ins.id}')">✍️ Aceite Digital</button>
        <button class="btn-outline-sm" style="white-space:nowrap;" onclick="closeModal(); AppState.activeInspectionId='${ins.id}'; AppState.adminScreen='adm-relatorio'; renderAll(); exportInspectionReportPDF();">📄 Imprimir / PDF</button>
        <button class="btn-primary-blue" style="width:auto;padding:8px 18px;white-space:nowrap;" onclick="closeModal()">Fechar</button>
      </div>
    `
  };
  renderAll();
}
export function deleteScheduledInspection(insId) {
  const ins = (AppState.db.inspections || []).find(i => i.id === insId);
  if (!ins) return;
  if (!confirm(`Deseja excluir a vistoria agendada em "${ins.condoName}" (${ins.date})?`)) {
    return;
  }
  AppState.db.inspections = (AppState.db.inspections || []).filter(i => i.id !== insId);
  if (AppState.activeInspectionId === insId) {
    AppState.activeInspectionId = null;
  }
  window.CondoData.saveDB(AppState.db);
  syncDeleteAdminRow('inspections', insId);
  showToast('Vistoria excluída da agenda.');
  renderAll();
}
export function renderAdmAgenda() {
  const allByRole = filterByInspectorCondos(AppState.db.inspections);
  const condoNamesSet = new Set();
  filterByInspectorCondos(AppState.db.condos, 'name').forEach(c => { if (c.name) condoNamesSet.add(c.name); });
  allByRole.forEach(i => { if (i.condoName) condoNamesSet.add(i.condoName); });
  const condoNames = Array.from(condoNamesSet);
  const selectedCondo = (AppState.admAgendaCondoFilter === 'Todos' || condoNames.includes(AppState.admAgendaCondoFilter))
    ? AppState.admAgendaCondoFilter
    : 'Todos';
  const inspections = selectedCondo === 'Todos'
    ? allByRole
    : allByRole.filter(i => String(i.condoName || '').trim().toLowerCase() === selectedCondo.trim().toLowerCase());

  return `
    <div class="section-header-row" style="flex-wrap:wrap;gap:10px;">
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
        <h3 style="margin:0;">Programação de Inspeções Prediais</h3>
        ${condoNames.length > 0 ? `
          <select class="form-control" style="max-width:250px;" onchange="AppState.admAgendaCondoFilter=this.value; renderAll();">
            <option value="Todos" ${selectedCondo === 'Todos' ? 'selected' : ''}>Todos os condomínios (${allByRole.length})</option>
            ${condoNames.map(cName => `<option value="${escapeAttr(cName)}" ${selectedCondo === cName ? 'selected' : ''}>${cName}</option>`).join('')}
          </select>
        ` : ''}
      </div>
      <button class="btn-solid-sm" onclick="openNewInspectionModal('${selectedCondo !== 'Todos' ? escapeAttr(selectedCondo) : ''}')">+ Agendar Nova Vistoria</button>
    </div>

    ${inspections.length === 0 ? `
      <div class="empty-state-box">
        <div class="empty-icon">📋</div>
        <h4>Nenhuma vistoria agendada</h4>
        <p>${selectedCondo === 'Todos' ? 'Agende uma vistoria para preencher o checklist, anexar fotos de campo e gerar laudos.' : `Nenhuma vistoria encontrada para ${selectedCondo}.`}</p>
        <button class="btn-solid-sm" onclick="openNewInspectionModal('${selectedCondo !== 'Todos' ? escapeAttr(selectedCondo) : ''}')">+ Agendar Vistoria</button>
      </div>
    ` : `
      <div class="cards-grid-list">
        ${inspections.map(ins => {
          const completed = isInspectionCompleted(ins);
          return `
            <div class="app-card clickable" onclick="openInspectionScreen('${ins.id}')">
              <div class="timeline-item">
                <div class="timeline-hour">${ins.time}</div>
                <div style="flex:1;min-width:190px;">
                  <h4 style="font-size:15px;font-weight:700;color:#0f172a;">${ins.condoName}</h4>
                  <p style="font-size:12.5px;color:#64748b;">${ins.type} · Data: ${ins.date}</p>
                  <p style="font-size:12px;color:#475569;margin-top:2px;">Responsável: ${ins.inspector} · ${completed ? 'Clique para visualizar resumo e fotos' : 'Clique para executar'}</p>
                </div>
                <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;margin-left:auto;max-width:100%;">
                  <span class="status-badge ${ins.status === 'Concluída' ? 'paid' : completed ? 'info' : 'open'}">${ins.status}</span>
                  ${!isInspectorUser() ? `
                    <button
                      type="button"
                      class="btn-outline-sm"
                      style="color:#dc2626;border-color:#fecaca;padding:6px 10px;"
                      onclick="event.stopPropagation(); deleteScheduledInspection('${ins.id}')"
                      title="Excluir vistoria"
                    >
                      🗑️
                    </button>
                  ` : ''}
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}
export function startImmediateInspection() {
  const condoName = document.getElementById('quickStartCondoSelect')?.value.trim() || '';
  if (!condoName) {
    showToast('Selecione ou informe o condomínio para iniciar a vistoria.');
    return;
  }
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const newIns = {
    id: 'vist-' + Date.now(),
    condoName,
    type: 'Vistoria periódica',
    date: todayFormatted(),
    time: `${hh}:${mm}`,
    status: 'Em andamento',
    inspector: AppState.db.currentUser.admin.fullName || 'Gestor',
    unit: '',
    referenceInspectionId: null,
    auditTrail: {
      inspectorId: AppState.db.currentUser.admin.id || '',
      inspectorName: AppState.db.currentUser.admin.fullName || 'Gestor',
      inspectorEmail: AppState.db.currentUser.admin.email || '',
      startedAt: now.toISOString()
    },
    digitalAcceptance: {},
    observations: '',
    photos: [],
    checklist: [
      { id: 'c1-' + Date.now(), name: 'Hall de entrada', category: 'Áreas comuns', checked: false, rating: 'Bom', note: '', photos: [] },
      { id: 'c2-' + Date.now(), name: 'Elevadores', category: 'Áreas comuns', checked: false, rating: 'Bom', note: '', photos: [] },
      { id: 'c3-' + Date.now(), name: 'Escada de emergência', category: 'Áreas comuns', checked: false, rating: 'Bom', note: '', photos: [] },
      { id: 'c4-' + Date.now(), name: 'Garagens', category: 'Áreas comuns', checked: false, rating: 'Bom', note: '', photos: [] },
      { id: 'c5-' + Date.now(), name: 'Salão de festas / Lazer', category: 'Áreas comuns', checked: false, rating: 'Bom', note: '', photos: [] },
      ...(AppState.db.globalChecklistItems || []).map((g, idx) => ({
        id: 'cg-' + Date.now() + '-' + idx,
        name: g.name,
        category: 'Geral',
        checked: false,
        rating: 'Bom',
        note: g.note || '',
        photos: []
      }))
    ]
  };
  AppState.db.inspections.unshift(newIns);
  AppState.activeInspectionId = newIns.id;
  AppState.vistoriaTab = 'Checklist';
  window.CondoData.saveDB(AppState.db);
  syncInspectionCloud(newIns);
  showToast(`Vistoria iniciada em ${condoName}!`);
  renderAll();
}
export function triggerChecklistItemPhoto(insId, chkId) {
  AppState.pendingChkPhotoTarget = { insId, chkId };
  const input = document.getElementById('chkItemPhotoInput');
  if (input) input.click();
}
export function handleChecklistItemPhotoFile(event) {
  const file = event.target.files && event.target.files[0];
  const target = AppState.pendingChkPhotoTarget;
  if (!file || !target) return;

  const ins = (AppState.db.inspections || []).find(i => i.id === target.insId);
  const item = ins ? (ins.checklist || []).find(c => c.id === target.chkId) : null;
  if (!ins || !item) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    const img = new Image();
    img.onload = function() {
      const maxDim = 900;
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
      const imageData = canvas.toDataURL('image/jpeg', 0.78);
      const photoObj = {
        id: 'ph-' + Date.now(),
        area: item.name,
        checklistItemId: item.id,
        caption: `${item.name} (${file.name.slice(0, 18)})`,
        date: todayFormatted(),
        tag: item.checked ? 'Conforme' : 'Registro de Campo',
        imageData
      };
      if (!Array.isArray(item.photos)) item.photos = [];
      item.photos.push(photoObj);
      if (!Array.isArray(ins.photos)) ins.photos = [];
      ins.photos.unshift(photoObj);
      AppState.pendingChkPhotoTarget = null;
      window.CondoData.saveDB(AppState.db);
      syncInspectionCloud(ins);
      showToast(`Foto anexada ao item "${item.name}"!`);
      renderAll();
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}
export function openInspectionScreen(insId) {
  const ins = (AppState.db.inspections || []).find(i => i.id === insId);
  if (ins && isInspectionCompleted(ins)) {
    openCompletedInspectionModal(insId);
    return;
  }
  AppState.activeInspectionId = insId;
  AppState.adminScreen = 'adm-vistoria';
  renderAll();
}
export function renderAdmVistoria() {
  const availableCondos = filterByInspectorCondos(AppState.db.condos, 'name');
  const visibleInspections = filterByInspectorCondos(AppState.db.inspections);
  const pendingInspections = visibleInspections.filter(i => !isInspectionCompleted(i));
  const ins = pendingInspections.find(i => i.id === AppState.activeInspectionId) || pendingInspections[0];

  if (!ins) {
    return `
      <div class="app-card" style="max-width:620px;margin:0 auto;">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
          <div class="shortcut-icon blue">${Icons.clipboard}</div>
          <div>
            <h3 style="font-size:17px;font-weight:800;color:#0f172a;margin:0;">Iniciar Vistoria</h3>
            <p style="font-size:13px;color:#64748b;margin:2px 0 0;">Escolha o condomínio abaixo para iniciar a vistoria imediatamente (não precisa agendar antes).</p>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Qual condomínio deseja vistoriar?</label>
          ${availableCondos.length > 0 ? `
            <select id="quickStartCondoSelect" class="form-control">
              ${availableCondos.map(c => `<option value="${escapeAttr(c.name)}">${c.name}</option>`).join('')}
            </select>
          ` : `
            <input type="text" id="quickStartCondoSelect" class="form-control" placeholder="Digite o nome do condomínio" />
          `}
        </div>

        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button type="button" class="btn-primary-blue" style="flex:1 1 210px;" onclick="startImmediateInspection()">
            ▶️ Iniciar Vistoria Agora
          </button>
          <button type="button" class="btn-outline-sm" style="flex:1 1 160px;justify-content:center;" onclick="navigateAdmin('adm-relatorio')">
            📑 Ver Concluídas / PDF
          </button>
        </div>
      </div>
    `;
  }

  const tabs = [
    { key: 'Checklist', label: `Checklist (${ins.checklist.length})` },
    { key: 'Fotos', label: `Fotos (${ins.photos.length})` },
    { key: 'Observações', label: 'Observações de Campo' }
  ];

  return `
    <div class="app-card" style="margin-bottom:14px;padding:12px 16px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;flex:1;">
          <label style="font-size:12.5px;font-weight:700;color:#475569;">Vistoria em andamento:</label>
          <select id="admVistoriaSelect" class="form-control" style="max-width:340px;" onchange="AppState.activeInspectionId=this.value; renderAll();">
            ${pendingInspections.map(v => `
              <option value="${escapeAttr(v.id)}" ${v.id === ins.id ? 'selected' : ''}>
                ${v.condoName} · ${v.type} (${v.date} ${v.time || ''})
              </option>
            `).join('')}
          </select>
        </div>

        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          ${availableCondos.length > 0 ? `
            <select id="quickStartCondoSelect" class="form-control" style="max-width:220px;">
              ${availableCondos.map(c => `<option value="${escapeAttr(c.name)}">${c.name}</option>`).join('')}
            </select>
            <button type="button" class="btn-solid-sm" onclick="startImmediateInspection()">▶️ Iniciar Nova</button>
          ` : `
            <button type="button" class="btn-outline-sm" onclick="openNewInspectionModal()">+ Nova Vistoria</button>
          `}
        </div>
      </div>
    </div>

    <div class="app-card" style="margin-bottom:20px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
        <div style="display:flex;gap:14px;align-items:center;">
          <div class="shortcut-icon blue">${Icons.building}</div>
          <div>
            <h4 style="font-size:17px;font-weight:800;color:#0f172a;">${ins.condoName}</h4>
            <p style="font-size:13px;color:#1d4ed8;font-weight:600;">${ins.type} · 📅 ${ins.date} às ${ins.time} · 👤 ${ins.inspector}</p>
          </div>
        </div>
        <div style="display:flex;gap:10px;align-items:center;">
          <span class="status-badge ${ins.status === 'Concluída' ? 'paid' : 'open'}">${ins.status}</span>
          <button class="btn-outline-sm" onclick="navigateAdmin('adm-relatorio')">Ver Relatório PDF</button>
        </div>
      </div>
    </div>

    <div class="section-header-row">
      <div class="filter-tabs" style="margin-bottom:0;">
        ${tabs.map(t => `
          <button class="filter-pill ${AppState.vistoriaTab === t.key ? 'active' : ''}" onclick="AppState.vistoriaTab='${t.key}'; renderAll();">
            ${t.label}
          </button>
        `).join('')}
      </div>

      ${AppState.vistoriaTab === 'Checklist' ? `
        <button class="btn-outline-sm" onclick="openAddChecklistItemModal('${ins.id}')">✏️ Editar / Adicionar Checklist</button>
      ` : AppState.vistoriaTab === 'Fotos' ? `
        <button class="btn-outline-sm" onclick="openAddVistoriaPhotoModal('${ins.id}')">📷 + Adicionar Foto</button>
      ` : ''}
    </div>

    ${AppState.vistoriaTab === 'Checklist' ? `
      <input type="file" id="chkItemPhotoInput" accept="image/*" style="display:none;" onchange="handleChecklistItemPhotoFile(event)" />
      <div>
        ${ins.checklist.map(item => {
          const itemPhotos = [
            ...(Array.isArray(item.photos) ? item.photos : []),
            ...(ins.photos || []).filter(p => p.checklistItemId === item.id && !(item.photos || []).some(ip => ip.id === p.id))
          ];
          return `
            <div class="checklist-row" onclick="toggleChecklistItem('${ins.id}', '${item.id}')" style="flex-direction:column;align-items:stretch;gap:8px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                <div class="checklist-left">
                  <div class="chk-box ${item.checked ? 'checked' : ''}">
                    ${item.checked ? Icons.check : ''}
                  </div>
                  <div>
                    <div style="font-size:14px;font-weight:600;color:#0f172a;">${item.name}</div>
                    ${item.note ? `<div style="font-size:12px;color:#64748b;">${item.note}</div>` : ''}
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
                  <button
                    type="button"
                    class="btn-outline-sm"
                    style="padding:5px 10px;font-size:12px;"
                    onclick="event.stopPropagation(); triggerChecklistItemPhoto('${ins.id}', '${item.id}')"
                    title="Anexar foto deste item"
                  >
                    📷 Anexar Foto
                  </button>
                  <span class="status-badge ${item.checked ? 'paid' : 'open'}">
                    ${item.checked ? '✓ Verificado' : 'Pendente'}
                  </span>
                </div>
              </div>
              ${itemPhotos.length > 0 ? `
                <div style="display:flex;gap:8px;flex-wrap:wrap;padding-left:34px;">
                  ${itemPhotos.map(p => p.imageData ? `
                    <img src="${p.imageData}" alt="${escapeAttr(p.caption || item.name)}" onclick="event.stopPropagation(); openPhotoZoomModal('${p.imageData}', '${escapeAttr(p.caption || item.name)}')" style="width:54px;height:54px;object-fit:cover;border-radius:8px;border:1px solid #cbd5e1;cursor:pointer;" />
                  ` : '').join('')}
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}
      </div>
    ` : ''}

    ${AppState.vistoriaTab === 'Fotos' ? (
      ins.photos.length === 0 ? `
        <div class="empty-state-box">
          <div class="empty-icon">📷</div>
          <h4>Nenhuma foto adicionada nesta vistoria</h4>
          <p>Registre fotos das áreas vistoriadas para compor o relatório final.</p>
          <button class="btn-solid-sm" onclick="openAddVistoriaPhotoModal('${ins.id}')">📷 Adicionar Foto</button>
        </div>
      ` : `
        <div class="cards-grid-list">
          ${ins.photos.map(ph => `
            <div class="app-card" style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
              <div style="display:flex;align-items:center;gap:12px;">
                ${ph.imageData ? `<img src="${ph.imageData}" alt="${ph.caption}" style="width:64px;height:64px;object-fit:cover;border-radius:10px;border:1px solid #e2e8f0;flex-shrink:0;" />` : ''}
                <div>
                  <span style="font-size:11.5px;font-weight:700;color:#1d4ed8;">${ph.area}</span>
                  <h4 style="font-size:14px;font-weight:700;color:#0f172a;margin:3px 0;">${ph.caption}</h4>
                  <p style="font-size:12px;color:#64748b;">${ph.date}</p>
                </div>
              </div>
              <span class="status-badge ${ph.tag === 'Pendência' ? 'overdue' : 'paid'}">${ph.tag}</span>
            </div>
          `).join('')}
        </div>
      `
    ) : ''}

    ${AppState.vistoriaTab === 'Observações' ? `
      <div class="form-card-container">
        <div class="form-group">
          <label class="form-label">Laudo e Observações de Campo</label>
          <textarea class="form-control" rows="5" placeholder="Digite aqui todas as observações técnicas da vistoria..." oninput="updateInspectionObs('${ins.id}', this.value)">${ins.observations}</textarea>
        </div>
        <button class="btn-outline-sm" onclick="openNewPendingModal('${ins.condoName}')">
          ⚠️ Registrar Não-Conformidade / Pendência desta Vistoria
        </button>
      </div>
    ` : ''}

    <div class="Dual-action-footer">
      <button class="btn-outline-sm" style="flex:1;height:44px;" onclick="saveInspectionDraft()">
        Salvar Rascunho
      </button>
      <button class="btn-primary-blue" style="flex:1;height:44px;" onclick="completeInspection('${ins.id}')">
        ✓ Concluir Vistoria
      </button>
    </div>
  `;
}
export function syncInspectionCloud(ins) {
  if (!ins) return;
  syncAdminRow('inspections', {
    id: ins.id,
    condo_name: ins.condoName,
    type: ins.type,
    date: ins.date,
    time: ins.time,
    status: ins.status,
    inspector: ins.inspector,
    observations: ins.observations,
    photos: ins.photos,
    checklist: ins.checklist,
    unit: ins.unit || '',
    reference_inspection_id: ins.referenceInspectionId || null,
    audit_trail: ins.auditTrail || {},
    digital_acceptance: ins.digitalAcceptance || {}
  });
}
export function toggleChecklistItem(insId, chkId) {
  const ins = AppState.db.inspections.find(i => i.id === insId);
  if (!ins) return;
  if (isInspectionCompleted(ins)) {
    showToast('Vistoria já concluída não pode ser alterada.');
    return;
  }
  const item = ins.checklist.find(c => c.id === chkId);
  if (item) {
    item.checked = !item.checked;
    window.CondoData.saveDB(AppState.db);
    syncInspectionCloud(ins);
    renderAll();
  }
}
export function updateInspectionObs(insId, val) {
  const ins = AppState.db.inspections.find(i => i.id === insId);
  if (!ins || isInspectionCompleted(ins)) return;
  ins.observations = val;
  window.CondoData.saveDB(AppState.db);
}
export function saveInspectionDraft() {
  const ins = AppState.db.inspections.find(i => i.id === AppState.activeInspectionId) || AppState.db.inspections[0];
  window.CondoData.saveDB(AppState.db);
  syncInspectionCloud(ins);
  showToast('Progresso da vistoria salvo!');
}
export function completeInspection(insId) {
  const ins = AppState.db.inspections.find(i => i.id === insId);
  if (!ins) return;
  if (isInspectionCompleted(ins)) {
    showToast('Esta vistoria já foi concluída.');
    AppState.adminScreen = isInspectorUser() ? 'adm-agenda' : 'adm-relatorio';
    renderAll();
    return;
  }
  const total = ins.checklist.length;
  const checked = ins.checklist.filter(c => c.checked).length;
  ins.status = (total > 0 && checked === total) ? 'Concluída' : 'Concluída (Com Pendências)';
  ins.auditTrail = buildAuditTrailForInspection(ins);

  const uncheckedItems = ins.checklist.filter(c => !c.checked);
  uncheckedItems.forEach(item => {
    const originLabel = `Vistoria ${ins.date} (${ins.id})`;
    const alreadyExists = AppState.db.pendings.some(p =>
      p.condoName === ins.condoName && p.title === `Pendência: ${item.name}` && p.origin === originLabel
    );
    if (!alreadyExists) {
      createPendingRecord({
        title: `Pendência: ${item.name}`,
        subtitle: item.note || `Item não verificado / não conforme na vistoria (${ins.type})`,
        condoName: ins.condoName,
        priority: 'Média',
        origin: originLabel
      });
    }
  });

  window.CondoData.saveDB(AppState.db);
  syncInspectionCloud(ins);
  showToast('Vistoria finalizada! Relatório e pendências atualizados.');
  AppState.adminScreen = isInspectorUser() ? 'adm-agenda' : 'adm-relatorio';
  renderAll();
}
export function openAddChecklistItemModal(insId) {
  const ins = AppState.db.inspections.find(i => i.id === insId);
  if (!ins) return;
  const items = ins.checklist || [];
  const canApplyAll = !isInspectorUser();

  AppState.activeModal = {
    title: 'Editar / Adicionar Checklist',
    html: `
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px;margin-bottom:16px;">
        <div style="font-size:13px;font-weight:800;color:#0f172a;margin-bottom:8px;">+ Adicionar Novo Item</div>
        <div class="form-group" style="margin-bottom:8px;">
          <input type="text" id="newChkName" class="form-control" placeholder="Nome da área / item (Ex: Casa de bombas, Extintores)" />
        </div>
        <div class="form-group" style="margin-bottom:10px;">
          <input type="text" id="newChkNote" class="form-control" placeholder="Observação (opcional)" />
        </div>
        ${canApplyAll ? `
          <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:600;color:#1e40af;margin-bottom:10px;cursor:pointer;">
            <input type="checkbox" id="newChkAllCondos" />
            Adicionar este item a todos os condomínios do gestor (vistorias atuais e futuras)
          </label>
        ` : ''}
        <button type="button" class="btn-solid-sm" onclick="saveNewChecklistItem('${insId}')">+ Adicionar Item</button>
      </div>

      <div style="font-size:13px;font-weight:800;color:#0f172a;margin-bottom:8px;">Itens do Checklist Atual (${items.length})</div>
      ${items.length === 0 ? `
        <p style="font-size:12.5px;color:#64748b;margin-bottom:14px;">Nenhum item neste checklist.</p>
      ` : `
        <div style="max-height:260px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;margin-bottom:14px;padding-right:4px;">
          ${items.map((item, idx) => `
            <div style="border:1px solid #e2e8f0;border-radius:10px;padding:10px;background:#ffffff;display:flex;gap:8px;align-items:flex-start;">
              <div style="flex:1;display:flex;flex-direction:column;gap:6px;">
                <input type="text" class="form-control chk-edit-name" data-chk-id="${escapeAttr(item.id)}" value="${escapeAttr(item.name)}" placeholder="Nome do item #${idx + 1}" />
                <input type="text" class="form-control chk-edit-note" data-chk-id="${escapeAttr(item.id)}" value="${escapeAttr(item.note || '')}" placeholder="Observação (opcional)" style="font-size:12px;" />
              </div>
              <button type="button" class="btn-outline-sm" style="color:#dc2626;border-color:#fecaca;padding:8px 10px;flex-shrink:0;" onclick="deleteChecklistItemInModal('${insId}', '${escapeAttr(item.id)}')" title="Excluir item">
                🗑️
              </button>
            </div>
          `).join('')}
        </div>
      `}

      <div style="display:flex;gap:10px;justify-content:flex-end;">
        <button type="button" class="btn-outline-sm" onclick="closeModal()">Fechar</button>
        ${items.length > 0 ? `<button type="button" class="btn-primary-blue" onclick="saveChecklistEdits('${insId}')">Salvar Alterações</button>` : ''}
      </div>
    `
  };
  renderAll();
}
export function saveNewChecklistItem(insId) {
  const ins = AppState.db.inspections.find(i => i.id === insId);
  const name = document.getElementById('newChkName')?.value.trim() || '';
  const note = document.getElementById('newChkNote')?.value.trim() || '';
  const applyAll = Boolean(document.getElementById('newChkAllCondos')?.checked);
  if (!ins || !name) {
    showToast('Informe o nome do item do checklist.');
    return;
  }

  const makeItem = (suffix = '') => ({
    id: 'chk-' + Date.now() + suffix,
    name,
    category: 'Geral',
    checked: false,
    rating: 'Bom',
    note
  });

  if (applyAll && !isInspectorUser()) {
    if (!Array.isArray(AppState.db.globalChecklistItems)) AppState.db.globalChecklistItems = [];
    if (!AppState.db.globalChecklistItems.some(g => String(g.name || '').trim().toLowerCase() === name.toLowerCase())) {
      AppState.db.globalChecklistItems.push({ name, note });
    }
    let updatedCount = 0;
    (AppState.db.inspections || []).forEach((targetIns, idx) => {
      if (!Array.isArray(targetIns.checklist)) targetIns.checklist = [];
      const exists = targetIns.checklist.some(c => String(c.name || '').trim().toLowerCase() === name.toLowerCase());
      if (!exists) {
        targetIns.checklist.push(makeItem('-' + idx));
        syncInspectionCloud(targetIns);
        updatedCount++;
      }
    });
    window.CondoData.saveDB(AppState.db);
    showToast(`Item adicionado a todos os condomínios (${updatedCount} vistoria(s) atualizada(s))!`);
  } else {
    ins.checklist.push(makeItem());
    window.CondoData.saveDB(AppState.db);
    syncInspectionCloud(ins);
    showToast('Item adicionado ao checklist!');
  }

  openAddChecklistItemModal(insId);
}
export function deleteChecklistItemInModal(insId, chkId) {
  const ins = AppState.db.inspections.find(i => i.id === insId);
  if (!ins) return;
  ins.checklist = (ins.checklist || []).filter(c => c.id !== chkId);
  window.CondoData.saveDB(AppState.db);
  syncInspectionCloud(ins);
  showToast('Item removido do checklist.');
  openAddChecklistItemModal(insId);
}
export function saveChecklistEdits(insId) {
  const ins = AppState.db.inspections.find(i => i.id === insId);
  if (!ins) return;
  const nameInputs = Array.from(document.querySelectorAll('.chk-edit-name'));
  const noteInputs = Array.from(document.querySelectorAll('.chk-edit-note'));
  const noteMap = {};
  noteInputs.forEach(inp => {
    noteMap[inp.getAttribute('data-chk-id')] = inp.value.trim();
  });

  nameInputs.forEach(inp => {
    const id = inp.getAttribute('data-chk-id');
    const val = inp.value.trim();
    const item = (ins.checklist || []).find(c => c.id === id);
    if (item && val) {
      item.name = val;
      item.note = noteMap[id] || '';
    }
  });

  window.CondoData.saveDB(AppState.db);
  syncInspectionCloud(ins);
  closeModal();
  showToast('Checklist atualizado com sucesso!');
}
export function handleVistoriaPhotoFile(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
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
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      const compressed = canvas.toDataURL('image/jpeg', 0.75);
      AppState.draftVistoriaPhotoData = compressed;

      const preview = document.getElementById('phPreviewImg');
      const placeholder = document.getElementById('phUploadPlaceholder');
      if (preview) {
        preview.src = compressed;
        preview.style.display = 'block';
      }
      if (placeholder) {
        placeholder.style.display = 'none';
      }
      showToast('Foto carregada!');
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}
export function openAddVistoriaPhotoModal(insId) {
  AppState.draftVistoriaPhotoData = null;
  AppState.activeModal = {
    title: 'Registrar Foto na Vistoria',
    html: `
      <div class="form-group">
        <label class="form-label">Selecionar Foto</label>
        <div class="photo-upload-dropzone" onclick="document.getElementById('phFileInput').click()">
          <div id="phUploadPlaceholder">
            <div style="color:#64748b;margin-bottom:6px;">${Icons.camera}</div>
            <div style="font-size:13.5px;font-weight:600;color:#334155;">Clique para escolher ou tirar uma foto</div>
            <div style="font-size:12px;color:#94a3b8;margin-top:2px;">JPG, PNG ou WebP</div>
          </div>
          <img id="phPreviewImg" src="" alt="Pré-visualização" style="display:none;max-width:100%;max-height:180px;border-radius:10px;margin:0 auto;object-fit:cover;" />
        </div>
        <input type="file" id="phFileInput" accept="image/*" style="display:none;" onchange="handleVistoriaPhotoFile(event)" />
      </div>
      <div class="form-group">
        <label class="form-label">Ambiente / Local</label>
        <input type="text" id="phAreaInput" class="form-control" placeholder="Ex: Garagem / Elevador / Fachada" />
      </div>
      <div class="form-group">
        <label class="form-label">Legenda da Foto</label>
        <input type="text" id="phCaptionInput" class="form-control" placeholder="Ex: Pintura concluída ou infiltração no teto" />
      </div>
      <div class="form-group">
        <label class="form-label">Classificação</label>
        <select id="phTagInput" class="form-control">
          <option value="Conforme">Conforme</option>
          <option value="Pendência">Pendência / Irregularidade</option>
        </select>
      </div>
      <button class="btn-primary-blue" onclick="saveVistoriaPhoto('${insId}')">Salvar Registro Fotográfico</button>
    `
  };
  renderAll();
}
export function saveVistoriaPhoto(insId) {
  const ins = AppState.db.inspections.find(i => i.id === insId);
  if (!ins) return;
  const area = document.getElementById('phAreaInput').value.trim() || 'Área Comum';
  const caption = document.getElementById('phCaptionInput').value.trim() || 'Registro fotográfico';
  const tag = document.getElementById('phTagInput').value;
  const imageData = AppState.draftVistoriaPhotoData || null;

  ins.photos.unshift({
    id: 'ph-' + Date.now(),
    area,
    caption,
    date: todayFormatted() + ' ' + new Date().toTimeString().slice(0, 5),
    tag,
    imageData
  });

  if (tag === 'Pendência') {
    createPendingRecord({
      title: `${area}: ${caption}`,
      subtitle: `Irregularidade registrada por foto na vistoria (${ins.type})`,
      condoName: ins.condoName,
      priority: 'Média',
      origin: `Vistoria ${ins.date} (${ins.id})`
    });
  }

  AppState.draftVistoriaPhotoData = null;
  window.CondoData.saveDB(AppState.db);
  syncInspectionCloud(ins);
  closeModal();
  showToast(tag === 'Pendência' ? 'Foto salva e pendência registrada!' : 'Foto registrada na vistoria!');
}
export function openNewInspectionModal(defaultCondo = '') {
  const availableCondos = filterByInspectorCondos(AppState.db.condos, 'name');
  const hasCondos = availableCondos.length > 0;
  const refCandidates = (AppState.db.inspections || []).filter(i =>
    !defaultCondo || (i.condoName || '').toLowerCase() === defaultCondo.toLowerCase()
  );
  AppState.activeModal = {
    title: 'Agendar Nova Vistoria',
    html: `
      <div class="form-group">
        <label class="form-label">Condomínio</label>
        ${hasCondos ? `
          <select id="newInsCondo" class="form-control">
            ${availableCondos.map(c => `<option value="${c.name}" ${c.name === defaultCondo ? 'selected' : ''}>${c.name}</option>`).join('')}
          </select>
        ` : `
          <input type="text" id="newInsCondo" class="form-control" placeholder="Digite o nome do condomínio" value="${defaultCondo}" />
        `}
      </div>
      <div class="form-group">
        <label class="form-label">Tipo de Vistoria</label>
        <input type="text" id="newInsType" list="insTypeSuggestions" class="form-control" placeholder="Ex: Vistoria de Entrada / Saída / Periódica" value="Vistoria periódica" />
        <datalist id="insTypeSuggestions">
          <option value="Vistoria de Entrada"></option>
          <option value="Vistoria de Saída"></option>
          <option value="Vistoria Periódica"></option>
        </datalist>
      </div>
      <div class="form-group">
        <label class="form-label">Unidade (opcional — deixe em branco para áreas comuns)</label>
        <input type="text" id="newInsUnit" class="form-control" placeholder="Ex: Apto 101 / Bloco A - 202" />
      </div>
      ${refCandidates.length > 0 ? `
        <div class="form-group">
          <label class="form-label">Vistoria de Referência — Entrada (opcional, para comparativo de fotos)</label>
          <select id="newInsRefId" class="form-control">
            <option value="">Sem vistoria de referência</option>
            ${refCandidates.map(r => `<option value="${r.id}">${escapeAttr(r.condoName)}${r.unit ? ` (${escapeAttr(r.unit)})` : ''} — ${escapeAttr(r.type)} · ${escapeAttr(r.date)}</option>`).join('')}
          </select>
        </div>
      ` : ''}
      <div class="form-group">
        <label class="form-label">Data</label>
        <input type="text" id="newInsDate" class="form-control" value="${todayFormatted()}" />
      </div>
      <div class="form-group">
        <label class="form-label">Horário</label>
        <input type="time" id="newInsTime" class="form-control" value="09:00" />
      </div>
      <button class="btn-primary-blue" onclick="saveNewInspection()">Confirmar Agendamento</button>
    `
  };
  renderAll();
}
export function saveNewInspection() {
  const condoName = document.getElementById('newInsCondo').value.trim() || 'Condomínio';
  const type = document.getElementById('newInsType').value.trim() || 'Vistoria periódica';
  const unit = document.getElementById('newInsUnit')?.value.trim() || '';
  const referenceInspectionId = document.getElementById('newInsRefId')?.value || null;
  const date = document.getElementById('newInsDate').value.trim() || todayFormatted();
  const time = document.getElementById('newInsTime').value || '09:00';
  const admin = AppState.db.currentUser.admin || {};

  const newIns = {
    id: 'vist-' + Date.now(),
    condoName,
    type,
    unit,
    referenceInspectionId,
    date,
    time,
    status: 'Pendente',
    inspector: admin.fullName || 'Gestor',
    auditTrail: {
      inspectorId: admin.id || '',
      inspectorName: admin.fullName || 'Gestor',
      inspectorEmail: admin.email || '',
      startedAt: new Date().toISOString()
    },
    digitalAcceptance: {},
    observations: '',
    photos: [],
    checklist: [
      { id: 'c1-' + Date.now(), name: 'Hall de entrada', category: 'Áreas comuns', checked: false, rating: 'Bom', note: '' },
      { id: 'c2-' + Date.now(), name: 'Elevadores', category: 'Áreas comuns', checked: false, rating: 'Bom', note: '' },
      { id: 'c3-' + Date.now(), name: 'Escada de emergência', category: 'Áreas comuns', checked: false, rating: 'Bom', note: '' },
      { id: 'c4-' + Date.now(), name: 'Garagens', category: 'Áreas comuns', checked: false, rating: 'Bom', note: '' },
      { id: 'c5-' + Date.now(), name: 'Salão de festas / Lazer', category: 'Áreas comuns', checked: false, rating: 'Bom', note: '' },
      ...(AppState.db.globalChecklistItems || []).map((g, idx) => ({
        id: 'cg-' + Date.now() + '-' + idx,
        name: g.name,
        category: 'Geral',
        checked: false,
        rating: 'Bom',
        note: g.note || ''
      }))
    ]
  };

  AppState.db.inspections.unshift(newIns);
  AppState.activeInspectionId = newIns.id;
  window.CondoData.saveDB(AppState.db);
  syncInspectionCloud(newIns);
  closeModal();
  showToast(`Vistoria em ${condoName} agendada!`);
}
