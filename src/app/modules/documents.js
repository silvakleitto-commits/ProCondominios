import { syncAdminRow, syncDeleteAdminRow } from '../cloud-sync.js';
import { closeModal, renderAll } from '../render.js';
import { AppState } from '../state.js';
import { escapeAttr } from '../../utils/dom.js';
import { todayFormatted } from '../../utils/format.js';
import { showToast } from '../../utils/toast.js';

export function parseDocTargetCondos(doc) {
  if (!doc) return ['Todos'];
  if (Array.isArray(doc.targetCondos) && doc.targetCondos.length > 0) {
    return doc.targetCondos.map(s => String(s || '').trim()).filter(Boolean);
  }
  const rawSize = String(doc.size || 'PDF');
  if (rawSize.includes('|')) {
    const [, encoded] = rawSize.split('|');
    const list = String(encoded || '').split(',').map(s => s.trim()).filter(Boolean);
    if (list.length > 0) return list;
  }
  return ['Todos'];
}
export function encodeDocSizeWithCondos(baseSize, targetCondos) {
  const cleanBase = String(baseSize || 'PDF').split('|')[0] || 'PDF';
  const list = Array.isArray(targetCondos) ? targetCondos.map(s => String(s || '').trim()).filter(Boolean) : [];
  if (list.length === 0 || list.includes('Todos')) return cleanBase;
  return `${cleanBase}|${list.join(',')}`;
}
export function isDocVisibleForCondo(doc, condoName) {
  const targets = parseDocTargetCondos(doc);
  if (targets.includes('Todos')) return true;
  const normalizedCondo = String(condoName || '').trim().toLowerCase();
  if (!normalizedCondo) return false;
  return targets.some(t => t.toLowerCase() === normalizedCondo);
}
export function renderAdmDocumentos() {
  const tabs = ['Todos', 'Regulamentos', 'Atas'];
  const condos = AppState.db.condos || [];
  const condoFilter = AppState.admDocsCondoFilter || 'Todos';
  const docs = (AppState.db.documents || []).filter(d => {
    if (AppState.admDocsTab !== 'Todos' && d.category !== AppState.admDocsTab) return false;
    if (condoFilter !== 'Todos' && !isDocVisibleForCondo(d, condoFilter)) return false;
    return true;
  });

  return `
    <div class="section-header-row" style="margin-bottom:14px;flex-wrap:wrap;gap:10px;">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
        <div class="filter-tabs" style="margin-bottom:0;">
          ${tabs.map(t => `
            <button class="filter-pill ${AppState.admDocsTab === t ? 'active' : ''}" onclick="AppState.admDocsTab='${t}'; renderAll();">${t}</button>
          `).join('')}
        </div>
        <select class="form-control" style="max-width:240px;" onchange="AppState.admDocsCondoFilter=this.value; renderAll();">
          <option value="Todos" ${condoFilter === 'Todos' ? 'selected' : ''}>Todos os condomínios</option>
          ${condos.map(c => `<option value="${escapeAttr(c.name)}" ${condoFilter === c.name ? 'selected' : ''}>${c.name}</option>`).join('')}
        </select>
      </div>
      <button class="btn-solid-sm" onclick="openNewDocumentModal()">+ Publicar Documento</button>
    </div>

    ${docs.length === 0 ? `
      <div class="empty-state-box">
        <div class="empty-icon">📁</div>
        <h4>Nenhum documento publicado</h4>
        <p>Publique regulamentos, atas de assembleia e comunicados oficiais para os moradores visualizarem no portal.</p>
        <button class="btn-solid-sm" onclick="openNewDocumentModal()">+ Publicar Primeiro Documento</button>
      </div>
    ` : `
      <div class="cards-grid-list">
        ${docs.map(doc => {
          const targets = parseDocTargetCondos(doc);
          const isAll = targets.includes('Todos');
          const scopeLabel = isAll ? '🌐 Todos os condomínios' : `🏢 ${targets.join(', ')}`;
          return `
            <div class="app-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
              <div>
                <div class="card-row-top">
                  <span class="badge-blue">${doc.category || 'Regulamentos'}</span>
                  <span style="font-size:11.5px;color:#64748b;">${doc.updatedAt || ''}</span>
                </div>
                <div style="font-size:15px;font-weight:800;color:#0f172a;margin-top:4px;">${doc.title}</div>
                <div style="font-size:12px;font-weight:700;color:${isAll ? '#059669' : '#1d4ed8'};margin-top:4px;">${scopeLabel}</div>
                <p style="font-size:12.5px;color:#475569;margin-top:6px;line-height:1.45;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;">${doc.summary || ''}</p>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid #f1f5f9;padding-top:10px;">
                <button class="btn-outline-sm" onclick="openDocumentModal('${escapeAttr(doc.id)}')">👁️ Visualizar</button>
                <button class="btn-outline-sm" onclick="openNewDocumentModal('${escapeAttr(doc.id)}')">✏️ Editar</button>
                <button class="btn-outline-sm" style="color:#dc2626;border-color:#fecaca;" onclick="deleteDocument('${escapeAttr(doc.id)}')">🗑️ Excluir</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}
export function deleteDocument(docId) {
  const doc = (AppState.db.documents || []).find(d => d.id === docId);
  if (!doc) return;
  if (typeof confirm === 'function' && !confirm(`Deseja realmente excluir o documento "${doc.title}"?`)) return;
  AppState.db.documents = (AppState.db.documents || []).filter(d => d.id !== docId);
  window.CondoData.saveDB(AppState.db);
  syncDeleteAdminRow('documents', docId);
  showToast('Documento excluído.');
  renderAll();
}
export function toggleDocAllCondos(checked) {
  const box = document.getElementById('newDocCondosBox');
  if (box) box.style.display = checked ? 'none' : 'flex';
}
export function openNewDocumentModal(editId = '') {
  const existing = editId ? (AppState.db.documents || []).find(d => d.id === editId) : null;
  const condos = AppState.db.condos || [];
  const targets = existing ? parseDocTargetCondos(existing) : ['Todos'];
  const isAll = targets.includes('Todos');

  AppState.activeModal = {
    title: existing ? 'Editar Documento' : 'Publicar Documento',
    html: `
      <div class="form-group">
        <label class="form-label">Título do Documento</label>
        <input type="text" id="newDocTitle" class="form-control" value="${escapeAttr(existing?.title || '')}" placeholder="Ex: Regimento Interno / Ata de Assembleia" />
      </div>
      <div class="form-group">
        <label class="form-label">Categoria</label>
        <select id="newDocCat" class="form-control">
          <option value="Regulamentos" ${(!existing || existing.category === 'Regulamentos') ? 'selected' : ''}>Regulamentos</option>
          <option value="Atas" ${existing?.category === 'Atas' ? 'selected' : ''}>Atas</option>
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Visibilidade para Condomínios</label>
        <label style="display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:700;color:#0f172a;cursor:pointer;margin-bottom:8px;">
          <input type="checkbox" id="newDocAllCondos" ${isAll ? 'checked' : ''} onchange="toggleDocAllCondos(this.checked)" />
          <span>Todos os condomínios</span>
        </label>
        <div id="newDocCondosBox" style="display:${isAll ? 'none' : 'flex'};flex-direction:column;gap:6px;max-height:160px;overflow-y:auto;padding:10px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;">
          ${condos.length === 0 ? '<span style="font-size:12.5px;color:#64748b;">Nenhum condomínio cadastrado.</span>' : condos.map(c => `
            <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:#334155;cursor:pointer;">
              <input type="checkbox" class="newDocCondoCb" value="${escapeAttr(c.name)}" ${!isAll && targets.includes(c.name) ? 'checked' : ''} />
              <span>${c.name}</span>
            </label>
          `).join('')}
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Resumo / Conteúdo</label>
        <textarea id="newDocSummary" class="form-control" style="min-height:110px;" placeholder="Descreva o conteúdo do documento...">${existing?.summary || ''}</textarea>
      </div>
      <button class="btn-primary-blue" onclick="saveNewDocument('${escapeAttr(existing?.id || '')}')">${existing ? 'Salvar Alterações' : 'Salvar Documento'}</button>
    `
  };
  renderAll();
}
export function saveNewDocument(editId = '') {
  const title = document.getElementById('newDocTitle').value.trim();
  const category = document.getElementById('newDocCat').value;
  const summary = document.getElementById('newDocSummary').value.trim() || 'Documento oficial do condomínio.';
  if (!title) {
    showToast('Informe o título do documento.');
    return;
  }

  const isAll = !!document.getElementById('newDocAllCondos')?.checked;
  let targetCondos = ['Todos'];
  if (!isAll) {
    const selected = Array.from(document.querySelectorAll('.newDocCondoCb:checked')).map(el => el.value.trim()).filter(Boolean);
    if (selected.length === 0) {
      showToast('Selecione pelo menos um condomínio ou marque "Todos os condomínios".');
      return;
    }
    targetCondos = selected;
  }

  const encodedSize = encodeDocSizeWithCondos('PDF', targetCondos);
  const existing = editId ? (AppState.db.documents || []).find(d => d.id === editId) : null;

  if (existing) {
    existing.title = title;
    existing.category = category;
    existing.size = 'PDF';
    existing.targetCondos = targetCondos;
    existing.updatedAt = todayFormatted();
    existing.summary = summary;
    window.CondoData.saveDB(AppState.db);
    syncAdminRow('documents', {
      id: existing.id,
      title: existing.title,
      category: existing.category,
      size: encodedSize,
      updated_at: existing.updatedAt,
      summary: existing.summary
    });
    closeModal();
    showToast('Documento atualizado!');
    return;
  }

  const newDoc = {
    id: 'doc-' + Date.now(),
    title,
    category,
    size: 'PDF',
    targetCondos,
    updatedAt: todayFormatted(),
    summary
  };
  AppState.db.documents.unshift(newDoc);
  window.CondoData.saveDB(AppState.db);
  syncAdminRow('documents', {
    id: newDoc.id,
    title: newDoc.title,
    category: newDoc.category,
    size: encodedSize,
    updated_at: newDoc.updatedAt,
    summary: newDoc.summary
  });
  closeModal();
  showToast('Documento publicado!');
}
export function openDocumentModal(docId, isMaximized = false) {
  const doc = AppState.db.documents.find(d => d.id === docId);
  if (!doc) return;
  const contentStyle = isMaximized
    ? 'background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:18px;font-size:15px;color:#1e293b;line-height:1.7;margin-bottom:16px;white-space:pre-wrap;overflow-y:auto;flex:1;'
    : 'background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;font-size:13.5px;color:#334155;line-height:1.6;margin-bottom:16px;white-space:pre-wrap;max-height:50vh;overflow-y:auto;';
  AppState.activeModal = {
    title: doc.title,
    maximized: isMaximized,
    headerActions: `
      <button class="btn-outline-sm" onclick="openDocumentModal('${doc.id}', ${!isMaximized})" title="${isMaximized ? 'Restaurar tamanho' : 'Maximizar leitura'}">
        ${isMaximized ? '🗗 Restaurar' : '⛶ Maximizar'}
      </button>
    `,
    html: `
      <div style="font-size:12px;color:#64748b;margin-bottom:10px;">${doc.category} · ${doc.updatedAt}</div>
      <div style="${contentStyle}">
        ${doc.summary || ''}
      </div>
      <button class="btn-primary-blue" onclick="closeModal()">Fechar</button>
    `
  };
  renderAll();
}
