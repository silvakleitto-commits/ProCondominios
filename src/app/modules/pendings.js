import { createPendingRecord, syncAdminRow, syncPendingRowCloud, syncTicketRowCloud } from '../cloud-sync.js';
import { getAvailableEmergencyContactsForCondo } from './emergency.js';
import { openCompletedInspectionModal } from './inspections.js';
import { filterByInspectorCondos, isInspectorUser } from '../permissions.js';
import { closeModal, renderAll } from '../render.js';
import { AppState } from '../state.js';
import { getTicketDeadlineInfo } from '../../utils/deadline.js';
import { escapeAttr } from '../../utils/dom.js';
import { formatWhatsAppPhone, todayFormatted } from '../../utils/format.js';
import { showToast } from '../../utils/toast.js';

export function resolvePendingFromInspectionModal(insId, pendId) {
  const p = (AppState.db.pendings || []).find(x => x.id === pendId);
  if (p) {
    p.status = 'Resolvida';
    if (p.linkedTicketId) {
      const t = (AppState.db.tickets || []).find(x => x.id === p.linkedTicketId);
      if (t) {
        t.status = 'Concluído';
        if (!Array.isArray(t.history)) t.history = [];
        t.history.push({ date: todayFormatted(), text: 'Pendência resolvida pela equipe de gestão.' });
        syncTicketRowCloud(t);
      }
    }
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
    window.CondoData.saveDB(AppState.db);
    showToast('Pendência marcada como concluída!');
  }
  openCompletedInspectionModal(insId);
}
function formatPendingOriginDisplay(origin) {
  return String(origin || 'Manual')
    .replace(/\s*\((?:vist|ins)-[^)]+\)/gi, '')
    .replace(/\s*#?CH-[\w-]+/gi, '')
    .trim() || 'Manual';
}

export function renderAdmPendencias() {
  const allByRole = filterByInspectorCondos(AppState.db.pendings);
  const condoNamesSet = new Set();
  filterByInspectorCondos(AppState.db.condos, 'name').forEach(c => { if (c.name) condoNamesSet.add(c.name); });
  allByRole.forEach(p => { if (p.condoName) condoNamesSet.add(p.condoName); });
  const condoNames = Array.from(condoNamesSet);

  const selectedCondo = (AppState.admPendingsCondoFilter === 'Todos' || condoNames.includes(AppState.admPendingsCondoFilter))
    ? AppState.admPendingsCondoFilter
    : 'Todos';

  const all = selectedCondo === 'Todos'
    ? allByRole
    : allByRole.filter(p => (p.condoName || '').trim().toLowerCase() === selectedCondo.trim().toLowerCase());

  const openCount = all.filter(p => p.status !== 'Resolvida').length;
  const urgentCount = all.filter(p => p.priority === 'Urgente' && p.status !== 'Resolvida').length;
  const mediumCount = all.filter(p => p.priority === 'Média' && p.status !== 'Resolvida').length;
  const lowCount = all.filter(p => p.priority === 'Baixa' && p.status !== 'Resolvida').length;
  const resolvedCount = all.filter(p => p.status === 'Resolvida').length;

  const filtered = all.filter(p => {
    if (AppState.admPendingsTab === 'Urgentes') return p.priority === 'Urgente' && p.status !== 'Resolvida';
    if (AppState.admPendingsTab === 'Média') return p.priority === 'Média' && p.status !== 'Resolvida';
    if (AppState.admPendingsTab === 'Baixa') return p.priority === 'Baixa' && p.status !== 'Resolvida';
    if (AppState.admPendingsTab === 'Resolvidas') return p.status === 'Resolvida';
    return p.status !== 'Resolvida';
  });

  return `
    ${condoNames.length > 0 ? `
      <div style="margin-bottom:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:10px;">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <label style="font-size:13px;font-weight:700;color:#475569;">Filtrar por Condomínio:</label>
            <select id="admPendingsCondoSelect" class="form-control" style="max-width:280px;" onchange="AppState.admPendingsCondoFilter=this.value; renderAll();">
              <option value="Todos" ${selectedCondo === 'Todos' ? 'selected' : ''}>Todos os condomínios (${allByRole.length})</option>
              ${condoNames.map(cName => {
                const cnt = allByRole.filter(p => p.condoName === cName && p.status !== 'Resolvida').length;
                return `<option value="${escapeAttr(cName)}" ${selectedCondo === cName ? 'selected' : ''}>${cName} (${cnt} em aberto)</option>`;
              }).join('')}
            </select>
          </div>
          <button class="btn-solid-sm" onclick="openNewPendingModal()">+ Nova Pendência</button>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px;">
          <div class="app-card clickable" onclick="AppState.admPendingsCondoFilter='Todos'; renderAll();" style="padding:12px;border-color:${selectedCondo === 'Todos' ? '#2563eb' : '#e2e8f0'};background:${selectedCondo === 'Todos' ? '#eff6ff' : '#ffffff'};">
            <div style="font-size:12px;font-weight:700;color:#1d4ed8;">🏢 Todos</div>
            <div style="font-size:18px;font-weight:800;color:#0f172a;margin-top:2px;">${allByRole.filter(p => p.status !== 'Resolvida').length} em aberto</div>
          </div>
          ${condoNames.map(cName => {
            const openCnt = allByRole.filter(p => p.condoName === cName && p.status !== 'Resolvida').length;
            const totalCnt = allByRole.filter(p => p.condoName === cName).length;
            const isSel = selectedCondo === cName;
            return `
              <div class="app-card clickable" onclick="AppState.admPendingsCondoFilter='${escapeAttr(cName)}'; renderAll();" style="padding:12px;border-color:${isSel ? '#2563eb' : '#e2e8f0'};background:${isSel ? '#eff6ff' : '#ffffff'};">
                <div style="font-size:12.5px;font-weight:700;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">🏢 ${cName}</div>
                <div style="font-size:12px;color:${openCnt > 0 ? '#d97706' : '#059669'};font-weight:700;margin-top:4px;">${openCnt} em aberto · ${totalCnt} total</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    ` : ''}

    <div class="section-header-row">
      <div class="filter-tabs" style="margin-bottom:0;">
        <button class="filter-pill ${AppState.admPendingsTab === 'Em análise' ? 'active' : ''}" onclick="AppState.admPendingsTab='Em análise'; renderAll();">
          Em aberto (${openCount})
        </button>
        <button class="filter-pill ${AppState.admPendingsTab === 'Urgentes' ? 'active' : ''}" onclick="AppState.admPendingsTab='Urgentes'; renderAll();">
          ❗ Urgentes (${urgentCount})
        </button>
        <button class="filter-pill ${AppState.admPendingsTab === 'Média' ? 'active' : ''}" onclick="AppState.admPendingsTab='Média'; renderAll();">
          Média (${mediumCount})
        </button>
        <button class="filter-pill ${AppState.admPendingsTab === 'Baixa' ? 'active' : ''}" onclick="AppState.admPendingsTab='Baixa'; renderAll();">
          Baixa (${lowCount})
        </button>
        <button class="filter-pill ${AppState.admPendingsTab === 'Resolvidas' ? 'active' : ''}" onclick="AppState.admPendingsTab='Resolvidas'; renderAll();">
          Concluídas (${resolvedCount})
        </button>
      </div>
      ${condoNames.length === 0 ? `<button class="btn-solid-sm" onclick="openNewPendingModal()">+ Nova Pendência</button>` : ''}
    </div>

    ${filtered.length === 0 ? `
      <div class="empty-state-box">
        <div class="empty-icon">⚠️</div>
        <h4>Nenhuma pendência encontrada</h4>
        <p>${selectedCondo === 'Todos' ? 'Problemas identificados nas vistorias ou chamados abertos por moradores aparecem aqui.' : `Nenhuma pendência encontrada em ${selectedCondo}.`}</p>
        <button class="btn-solid-sm" onclick="openNewPendingModal()">+ Registrar Pendência</button>
      </div>
    ` : `
      <div class="cards-grid-list">
        ${filtered.map(p => {
          let badgeClass = 'open';
          if (p.priority === 'Urgente') badgeClass = 'overdue';
          if (p.priority === 'Baixa') badgeClass = 'info';
          if (p.status === 'Resolvida') badgeClass = 'paid';
          const linkedTicket = p.linkedTicketId ? (AppState.db.tickets || []).find(t => t.id === p.linkedTicketId) : null;
          const dlInfo = linkedTicket ? getTicketDeadlineInfo(linkedTicket) : { deadline: p.deadline || '', extendedText: p.extendedText || '' };

          return `
            <div class="app-card clickable" onclick="openPendingDetailModal('${p.id}')">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
                <div>
                  <h4 style="font-size:15px;font-weight:700;color:#0f172a;">${p.title}</h4>
                  <p style="font-size:13px;color:#475569;margin-top:4px;">${p.subtitle}</p>
                  ${dlInfo.deadline || dlInfo.extendedText ? `
                    <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;font-size:11.5px;">
                      ${dlInfo.deadline ? `<span style="background:#eff6ff;color:#1d4ed8;padding:3px 8px;border-radius:6px;font-weight:700;">⏱️ Prazo: ${dlInfo.deadline}</span>` : ''}
                      ${dlInfo.extendedText ? `<span style="background:#fffbeb;color:#b45309;padding:3px 8px;border-radius:6px;font-weight:700;">⏳ ${dlInfo.extendedText}</span>` : ''}
                    </div>
                  ` : ''}
                  <p style="font-size:12px;color:#64748b;margin-top:8px;">🏢 ${p.condoName} · Origem: ${formatPendingOriginDisplay(p.origin)}</p>
                </div>
                <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px;">
                  <span class="status-badge ${badgeClass}">
                    ${p.status === 'Resolvida' ? '✓ Resolvida' : p.priority}
                  </span>
                  <span style="font-size:11.5px;color:#94a3b8;">${p.date}</span>
                  <span style="font-size:11.5px;font-weight:700;color:#2563eb;">✏️ Editar</span>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}
export function openNewPendingModal(defaultCondo = '') {
  const hasCondos = AppState.db.condos.length > 0;
  AppState.activeModal = {
    title: 'Registrar Nova Pendência',
    html: `
      <div class="form-group">
        <label class="form-label">Problema / Item</label>
        <input type="text" id="pendTitleInput" class="form-control" placeholder="Ex: Vazamento casa de máquinas" />
      </div>
      <div class="form-group">
        <label class="form-label">Descrição / Providência</label>
        <input type="text" id="pendSubInput" class="form-control" placeholder="Ex: Acionar empresa de manutenção" />
      </div>
      <div class="form-group">
        <label class="form-label">Condomínio</label>
        ${hasCondos ? `
          <select id="pendCondoInput" class="form-control">
            ${AppState.db.condos.map(c => `<option value="${c.name}" ${c.name === defaultCondo ? 'selected' : ''}>${c.name}</option>`).join('')}
          </select>
        ` : `
          <input type="text" id="pendCondoInput" class="form-control" value="${defaultCondo}" placeholder="Nome do condomínio" />
        `}
      </div>
      <div class="form-group">
        <label class="form-label">Prioridade</label>
        <select id="pendPrioInput" class="form-control">
          <option value="Urgente">Urgente</option>
          <option value="Média" selected>Média</option>
          <option value="Baixa">Baixa</option>
        </select>
      </div>
      <button class="btn-primary-blue" onclick="saveManualPending()">Salvar Pendência</button>
    `
  };
  renderAll();
}
export function saveManualPending() {
  const title = document.getElementById('pendTitleInput').value.trim();
  const subtitle = document.getElementById('pendSubInput').value.trim() || 'Aguardando manutenção';
  const condoName = document.getElementById('pendCondoInput').value.trim() || 'Condomínio';
  const priority = document.getElementById('pendPrioInput').value;
  if (!title) {
    showToast('Informe o título da pendência.');
    return;
  }

  createPendingRecord({
    title,
    subtitle,
    condoName,
    priority,
    origin: 'Cadastro manual / Vistoria'
  });
  window.CondoData.saveDB(AppState.db);
  closeModal();
  showToast('Pendência registrada!');
}
export function getPendingPhotos(p, linkedTicket) {
  const photos = [];
  if (Array.isArray(p?.photos)) photos.push(...p.photos);
  if (Array.isArray(linkedTicket?.photos)) photos.push(...linkedTicket.photos);
  const originMatch = String(p?.origin || '').match(/\((ins-[^)]+)\)/i);
  if (originMatch) {
    const ins = (AppState.db.inspections || []).find(i => i.id === originMatch[1]);
    if (ins) {
      (ins.checklist || []).forEach(chk => {
        if (Array.isArray(chk.photos) && String(p?.title || '').toLowerCase().includes(String(chk.label || '').toLowerCase())) {
          photos.push(...chk.photos);
        }
      });
      if (photos.length === 0 && Array.isArray(ins.photos)) {
        photos.push(...ins.photos);
      }
    }
  }
  return photos;
}
export async function copyImageDataToClipboard(imageData) {
  if (!imageData || typeof navigator === 'undefined' || !navigator.clipboard || typeof ClipboardItem === 'undefined') {
    return false;
  }
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = imageData;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const pngBlob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!pngBlob) return false;
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
    return true;
  } catch (e) {
    return false;
  }
}
export async function copyPendingPhoto(pendId, idx) {
  const p = (AppState.db.pendings || []).find(x => x.id === pendId);
  if (!p) return;
  const linkedTicket = p.linkedTicketId ? (AppState.db.tickets || []).find(t => t.id === p.linkedTicketId) : null;
  const photos = getPendingPhotos(p, linkedTicket);
  const ph = photos[idx];
  if (!ph || !ph.imageData) return;
  const ok = await copyImageDataToClipboard(ph.imageData);
  showToast(ok ? 'Imagem copiada! Cole (Ctrl+V) no WhatsApp.' : 'Não foi possível copiar automaticamente. Use o botão Baixar.');
}
export async function ensurePendingPhotoUrls(photos, linkedTicket) {
  const urls = [];
  let updatedTicket = false;
  if (window.CondoCloud && window.CondoCloud.isCloudEnabled && window.CondoCloud.isCloudEnabled() && typeof window.CondoCloud.uploadPhotoCloud === 'function') {
    for (const ph of photos) {
      if (!ph) continue;
      if (ph.imageUrl && /^https?:\/\//i.test(ph.imageUrl)) {
        urls.push(ph.imageUrl);
        continue;
      }
      if (ph.imageData && /^https?:\/\//i.test(ph.imageData)) {
        urls.push(ph.imageData);
        continue;
      }
      if (ph.imageData) {
        const uploadedUrl = await window.CondoCloud.uploadPhotoCloud(ph.imageData, 'pendencias');
        if (uploadedUrl) {
          ph.imageUrl = uploadedUrl;
          urls.push(uploadedUrl);
          updatedTicket = true;
        }
      }
    }
    if (updatedTicket) {
      window.CondoData.saveDB(AppState.db);
      if (linkedTicket) syncTicketRowCloud(linkedTicket);
    }
  } else {
    photos.forEach(ph => {
      if (ph?.imageUrl && /^https?:\/\//i.test(ph.imageUrl)) urls.push(ph.imageUrl);
      else if (ph?.imageData && /^https?:\/\//i.test(ph.imageData)) urls.push(ph.imageData);
    });
  }
  return urls;
}
export async function dispatchPendingWhatsApp(pendId) {
  const p = (AppState.db.pendings || []).find(x => x.id === pendId);
  if (!p) return;
  const contactId = document.getElementById('pendEmergencyContactSelect')?.value || '';
  const contact = (AppState.db.emergencyContacts || []).find(c => c.id === contactId);
  if (!contact) {
    showToast('Selecione um contato de emergência primeiro.');
    return;
  }
  const waPhone = formatWhatsAppPhone(contact.phone);
  if (!waPhone) {
    showToast('Telefone/WhatsApp do contato inválido.');
    return;
  }

  const linkedTicket = p.linkedTicketId ? (AppState.db.tickets || []).find(t => t.id === p.linkedTicketId) : null;
  const dlInfo = linkedTicket ? getTicketDeadlineInfo(linkedTicket) : { deadline: p.deadline || '', extendedText: p.extendedText || '' };
  const photos = getPendingPhotos(p, linkedTicket);
  const unitText = linkedTicket?.unit || p.unit || 'Área Comum / Geral';
  const deadlineParts = [];
  if (dlInfo.deadline) deadlineParts.push(dlInfo.deadline);
  if (dlInfo.extendedText) deadlineParts.push(dlInfo.extendedText);
  const deadlineText = deadlineParts.length > 0 ? deadlineParts.join(' · ') : 'A definir';

  const needsUpload = photos.some(ph => ph && ph.imageData && !/^https?:\/\//i.test(ph.imageData) && !ph.imageUrl) &&
    window.CondoCloud && window.CondoCloud.isCloudEnabled && window.CondoCloud.isCloudEnabled() && typeof window.CondoCloud.uploadPhotoCloud === 'function';

  let waWin = null;
  if (needsUpload && typeof window !== 'undefined' && typeof window.open === 'function') {
    waWin = window.open('about:blank', '_blank');
  }

  const photoUrls = await ensurePendingPhotoUrls(photos, linkedTicket);

  const lines = [
    `*DIRECIONAMENTO DE PENDÊNCIA*`,
    `*Edifício:* ${p.condoName || 'Condomínio'}`,
    `*Unidade:* ${unitText}`,
    `*Pendência:* ${p.title || '-'}`,
    `*Resumo:* ${p.subtitle || '-'}`,
    `*Prioridade:* ${p.priority || 'Média'}`,
    `*Prazo:* ${deadlineText}`
  ];
  if (photoUrls.length > 0) {
    lines.push(`*Foto(s):*`);
    photoUrls.slice(0, 5).forEach(u => lines.push(u));
  }

  const msg = lines.join('\n');
  const url = `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`;

  if (waWin) {
    waWin.location.href = url;
  } else if (typeof window !== 'undefined' && typeof window.open === 'function') {
    window.open(url, '_blank', 'noopener');
  }

  const photosWithData = photos.filter(ph => ph && ph.imageData);
  if (photoUrls.length > 0) {
    showToast(`Direcionando pendência com ${photoUrls.length} foto(s) para ${contact.name}!`);
  } else if (photosWithData.length > 0) {
    copyImageDataToClipboard(photosWithData[0].imageData).then(copied => {
      showToast(copied
        ? `WhatsApp aberto! Foto copiada — cole na conversa para enviar a imagem.`
        : `WhatsApp aberto para ${contact.name}! Baixe a foto abaixo para anexar.`
      );
    });
  } else {
    showToast(`Direcionando pendência para ${contact.name} no WhatsApp!`);
  }
  return url;
}
export function openPendingDetailModal(pendId) {
  const p = AppState.db.pendings.find(x => x.id === pendId);
  if (!p) return;
  const availableCondos = filterByInspectorCondos(AppState.db.condos, 'name');
  const condoOptions = Array.from(new Set([
    ...availableCondos.map(c => c.name).filter(Boolean),
    p.condoName
  ].filter(Boolean)));
  const linkedTicket = p.linkedTicketId ? (AppState.db.tickets || []).find(t => t.id === p.linkedTicketId) : null;
  const dlInfo = linkedTicket ? getTicketDeadlineInfo(linkedTicket) : { deadline: p.deadline || '', extendedText: p.extendedText || '' };
  const photos = getPendingPhotos(p, linkedTicket);
  const emergencyContacts = getAvailableEmergencyContactsForCondo(p.condoName);

  AppState.activeModal = {
    title: `Editar Pendência: ${p.title}`,
    html: `
      <div style="font-size:12px;color:#64748b;margin-bottom:12px;">
        Origem: <strong>${formatPendingOriginDisplay(p.origin)}</strong> · Registrada em <strong>${p.date || todayFormatted().slice(0, 5)}</strong>
        ${linkedTicket?.unit ? ` · Unidade: <strong>${linkedTicket.unit}</strong>` : ''}
      </div>

      ${dlInfo.deadline || dlInfo.extendedText ? `
        <div style="margin-bottom:12px;display:flex;flex-wrap:wrap;gap:6px;font-size:12px;">
          ${dlInfo.deadline ? `<span style="background:#eff6ff;color:#1d4ed8;padding:4px 10px;border-radius:6px;font-weight:700;">⏱️ Prazo: ${dlInfo.deadline}</span>` : ''}
          ${dlInfo.extendedText ? `<span style="background:#fffbeb;color:#b45309;padding:4px 10px;border-radius:6px;font-weight:700;">⏳ ${dlInfo.extendedText}</span>` : ''}
        </div>
      ` : ''}

      <div class="form-group">
        <label class="form-label">Problema / Item</label>
        <input type="text" id="pendEditTitle" class="form-control" value="${escapeAttr(p.title || '')}" />
      </div>

      <div class="form-group">
        <label class="form-label">Descrição / Providência</label>
        <textarea id="pendEditSubtitle" class="form-control" rows="3">${p.subtitle || ''}</textarea>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:14px;">
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Condomínio</label>
          ${condoOptions.length > 0 ? `
            <select id="pendEditCondo" class="form-control">
              ${condoOptions.map(cName => `<option value="${escapeAttr(cName)}" ${cName === p.condoName ? 'selected' : ''}>${cName}</option>`).join('')}
            </select>
          ` : `
            <input type="text" id="pendEditCondo" class="form-control" value="${escapeAttr(p.condoName || '')}" />
          `}
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Prioridade</label>
          <select id="pendEditPriority" class="form-control">
            ${['Urgente', 'Média', 'Baixa'].map(pr => `<option value="${pr}" ${p.priority === pr ? 'selected' : ''}>${pr}</option>`).join('')}
          </select>
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Status</label>
          <select id="pendEditStatus" class="form-control">
            ${['Em análise', 'Resolvida'].map(st => `<option value="${st}" ${p.status === st ? 'selected' : ''}>${st === 'Em análise' ? 'Em aberto' : 'Resolvida'}</option>`).join('')}
          </select>
        </div>
      </div>

      ${photos.length > 0 ? `
        <div style="margin-bottom:14px;">
          <label class="form-label">📷 Registro Fotográfico (${photos.length}) — clique em Copiar e cole (Ctrl+V) no WhatsApp</label>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px;">
            ${photos.map((ph, idx) => ph.imageData ? `
              <div style="border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;background:#f8fafc;">
                <img src="${ph.imageData}" alt="${escapeAttr(ph.caption || 'Foto')}" style="width:100%;height:74px;object-fit:cover;display:block;" />
                <div style="display:flex;gap:4px;padding:4px;">
                  <button type="button" class="btn-outline-sm" style="flex:1;padding:2px 4px;font-size:10.5px;" onclick="copyPendingPhoto('${p.id}', ${idx})">📋 Copiar</button>
                  <a href="${ph.imageData}" download="${escapeAttr(ph.caption || `pendencia_${idx + 1}.jpg`)}" class="btn-outline-sm" style="padding:2px 6px;font-size:10.5px;text-decoration:none;">⬇️</a>
                </div>
              </div>
            ` : `
              <div style="border:1px solid #e2e8f0;border-radius:8px;padding:8px;font-size:11px;color:#475569;background:#f8fafc;">📷 ${ph.caption || 'Foto'}</div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <div style="border-top:1px solid #e2e8f0;padding-top:12px;margin-bottom:14px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:12px;">
        <label class="form-label" style="color:#166534;">📲 Direcionar Pendência (WhatsApp)</label>
        ${emergencyContacts.length === 0 ? `
          <p style="font-size:12px;color:#475569;margin:0;">
            Nenhum contato de emergência cadastrado. ${!isInspectorUser() ? `<button type="button" class="btn-outline-sm" style="margin-left:6px;padding:3px 8px;font-size:11px;" onclick="closeModal(); navigateAdmin('adm-emergencia');">+ Cadastrar Contato</button>` : 'Solicite ao Gestor o cadastro na aba Contato de Emergência.'}
          </p>
        ` : `
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <select id="pendEmergencyContactSelect" class="form-control" style="flex:1;min-width:200px;">
              ${emergencyContacts.map(c => `<option value="${c.id}">${c.name} (${c.category || 'Geral'}) — ${c.phone}</option>`).join('')}
            </select>
            <button type="button" class="btn-solid-sm" style="background:#16a34a;" onclick="dispatchPendingWhatsApp('${p.id}')">📲 Direcionar Pendência</button>
          </div>
        `}
      </div>

      ${p.status !== 'Resolvida' ? `
        <div style="border-top:1px solid #e2e8f0;padding-top:12px;margin-bottom:14px;">
          <label class="form-label">Prorrogar Prazo ${linkedTicket ? '(exibido ao morador no chamado)' : '(opcional)'}</label>
          <div style="display:flex;gap:8px;align-items:center;">
            <input type="number" id="pendingExtendAmount" class="form-control" value="24" min="1" style="max-width:90px;" />
            <select id="pendingExtendUnit" class="form-control" style="max-width:120px;">
              <option value="horas">horas</option>
              <option value="dias">dias</option>
            </select>
            <button class="btn-outline-sm" onclick="extendPendingDeadline('${p.id}')">⏳ Prorrogar Prazo</button>
          </div>
        </div>
      ` : ''}

      <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end;">
        <button class="btn-outline-sm" onclick="closeModal()">Fechar</button>
        <button class="btn-primary-blue" style="width:auto;" onclick="savePendingEdit('${p.id}')">💾 Salvar Alterações</button>
        ${p.status !== 'Resolvida' ? `<button class="btn-solid-sm" style="background:#059669;" onclick="resolvePendingItem('${p.id}')">✓ Marcar Resolvida</button>` : ''}
      </div>
    `
  };
  renderAll();
}
export function savePendingEdit(pendId) {
  const p = AppState.db.pendings.find(x => x.id === pendId);
  if (!p) return;
  const title = document.getElementById('pendEditTitle')?.value.trim() || '';
  if (!title) {
    showToast('Informe o título da pendência.');
    return;
  }
  const subtitle = document.getElementById('pendEditSubtitle')?.value.trim() || 'Aguardando manutenção';
  const condoName = document.getElementById('pendEditCondo')?.value.trim() || p.condoName || 'Condomínio';
  const priority = document.getElementById('pendEditPriority')?.value || p.priority || 'Média';
  const status = document.getElementById('pendEditStatus')?.value || p.status || 'Em análise';

  p.title = title;
  p.subtitle = subtitle;
  p.condoName = condoName;
  p.priority = priority;
  p.status = status;

  if (p.linkedTicketId) {
    const t = AppState.db.tickets.find(x => x.id === p.linkedTicketId);
    if (t) {
      if (!Array.isArray(t.history)) t.history = [];
      if (status === 'Resolvida' && t.status !== 'Concluído') {
        t.status = 'Concluído';
        t.history.push({ date: todayFormatted(), text: 'Pendência resolvida pela equipe de gestão.' });
      } else if (status !== 'Resolvida' && t.status === 'Concluído') {
        t.status = 'Em andamento';
        t.history.push({ date: todayFormatted(), text: 'Pendência reaberta pela equipe de gestão.' });
      }
      syncTicketRowCloud(t);
    }
  }

  window.CondoData.saveDB(AppState.db);
  syncPendingRowCloud(p);
  closeModal();
  showToast('Pendência atualizada com sucesso!');
}
export function extendPendingDeadline(pendId) {
  const p = AppState.db.pendings.find(x => x.id === pendId);
  if (!p) return;
  const amount = Math.max(1, Number(document.getElementById('pendingExtendAmount')?.value || 24));
  const unit = document.getElementById('pendingExtendUnit')?.value || 'horas';
  const extMsg = `Prazo prorrogado em ${amount} ${unit}`;

  p.extendedText = extMsg;
  if (p.linkedTicketId) {
    const t = AppState.db.tickets.find(x => x.id === p.linkedTicketId);
    if (t) {
      t.extendedText = extMsg;
      if (t.status === 'Aberto') t.status = 'Em andamento';
      if (!Array.isArray(t.history)) t.history = [];
      t.history.push({
        date: todayFormatted(),
        text: `${extMsg}.`
      });
      syncTicketRowCloud(t);
    }
  }

  window.CondoData.saveDB(AppState.db);
  syncPendingRowCloud(p);
  showToast(extMsg);
  openPendingDetailModal(p.id);
}
export function resolvePendingItem(pendId) {
  const p = AppState.db.pendings.find(x => x.id === pendId);
  if (p) {
    p.status = 'Resolvida';
    if (p.linkedTicketId) {
      const t = AppState.db.tickets.find(x => x.id === p.linkedTicketId);
      if (t) {
        t.status = 'Concluído';
        if (!Array.isArray(t.history)) t.history = [];
        t.history.push({ date: todayFormatted(), text: 'Pendência resolvida pela equipe de gestão.' });
        syncTicketRowCloud(t);
      }
    }
    window.CondoData.saveDB(AppState.db);
    syncPendingRowCloud(p);
  }
  closeModal();
  showToast('Pendência marcada como resolvida!');
}
