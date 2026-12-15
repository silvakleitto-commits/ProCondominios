import { getAdminPageHeading, getResidentPageHeading } from '../headings.js';
import { exportCondoFullReport } from './condos.js';
import { filterByInspectorCondos, hasAdminPermission } from '../permissions.js';
import { renderAll } from '../render.js';
import { AppState } from '../state.js';
import { escapeAttr } from '../../utils/dom.js';
import { todayFormatted } from '../../utils/format.js';
import { showToast } from '../../utils/toast.js';

export function getRelatorioAvailableTypes() {
  const types = [
    { id: 'vistoria', label: '📋 Laudo de Vistoria', perm: 'relatorio' },
    { id: 'condominio', label: '🏢 Relatório do Condomínio', perm: 'condominios' },
    { id: 'moradores', label: '👥 Moradores por Condomínio', perm: 'condominos' },
    { id: 'pendencias', label: '⚠️ Pendências', perm: 'pendencias' },
    { id: 'chamados', label: '📣 Chamados', perm: 'chamados' }
  ];
  return types.filter(t => hasAdminPermission(t.perm));
}
export function setRelatorioType(type) {
  AppState.relatorioType = type;
  AppState.relatorioStatusFilter = 'Todos';
  renderAll();
}
export function openRelatorioDocumentModal(type) {
  AppState.relatorioType = type;

  if (type === 'condominio') {
    const visibleCondos = filterByInspectorCondos(AppState.db.condos || [], 'name');
    if (visibleCondos.length === 0) {
      showToast('Nenhum condomínio cadastrado para gerar relatório.');
      return;
    }
    const selEl = typeof document !== 'undefined' ? document.getElementById('relCondoSelect') : null;
    const chosenName = selEl ? selEl.value : AppState.relatorioCondoFilter;
    const targetCondo = visibleCondos.find(c => c.name === chosenName) || visibleCondos[0];
    exportCondoFullReport(targetCondo.id);
    return;
  }

  if (type === 'vistoria') {
    const visibleInspections = filterByInspectorCondos(AppState.db.inspections || []);
    if (visibleInspections.length === 0) {
      showToast('Nenhuma vistoria cadastrada para gerar laudo.');
      return;
    }
    const selEl = typeof document !== 'undefined' ? document.getElementById('relVistoriaSelect') : null;
    const chosenId = selEl ? selEl.value : AppState.activeInspectionId;
    if (chosenId) AppState.activeInspectionId = chosenId;
    const ins = visibleInspections.find(i => i.id === AppState.activeInspectionId) || visibleInspections[0];
    AppState.activeModal = {
      title: `Laudo de Vistoria — ${ins.condoName}`,
      maximized: true,
      isStructuredPrint: true,
      headerActions: `<button class="btn-solid-sm" onclick="exportInspectionReportPDF()">🖨️ Imprimir / Salvar PDF</button>`,
      html: buildStructuredInspectionPrintHtml(ins)
    };
    renderAll();
    return;
  }

  if (type === 'moradores') {
    const selEl = typeof document !== 'undefined' ? document.getElementById('relMoradoresCondoSelect') : null;
    if (selEl) AppState.relatorioCondoFilter = selEl.value;
    AppState.activeModal = {
      title: 'Relatório de Moradores',
      maximized: true,
      isStructuredPrint: true,
      headerActions: `<button class="btn-solid-sm" onclick="exportInspectionReportPDF()">🖨️ Imprimir / Salvar PDF</button>`,
      html: buildStructuredRelatorioPrintHtml('moradores')
    };
    renderAll();
    return;
  }

  if (type === 'pendencias') {
    const condoEl = typeof document !== 'undefined' ? document.getElementById('relPendCondoSelect') : null;
    const statusEl = typeof document !== 'undefined' ? document.getElementById('relPendStatusSelect') : null;
    if (condoEl) AppState.relatorioCondoFilter = condoEl.value;
    if (statusEl) AppState.relatorioStatusFilter = statusEl.value;
    AppState.activeModal = {
      title: 'Relatório de Pendências',
      maximized: true,
      isStructuredPrint: true,
      headerActions: `<button class="btn-solid-sm" onclick="exportInspectionReportPDF()">🖨️ Imprimir / Salvar PDF</button>`,
      html: buildStructuredRelatorioPrintHtml('pendencias')
    };
    renderAll();
    return;
  }

  if (type === 'chamados') {
    const condoEl = typeof document !== 'undefined' ? document.getElementById('relChamCondoSelect') : null;
    const statusEl = typeof document !== 'undefined' ? document.getElementById('relChamStatusSelect') : null;
    if (condoEl) AppState.relatorioCondoFilter = condoEl.value;
    if (statusEl) AppState.relatorioStatusFilter = statusEl.value;
    AppState.activeModal = {
      title: 'Relatório de Chamados',
      maximized: true,
      isStructuredPrint: true,
      headerActions: `<button class="btn-solid-sm" onclick="exportInspectionReportPDF()">🖨️ Imprimir / Salvar PDF</button>`,
      html: buildStructuredRelatorioPrintHtml('chamados')
    };
    renderAll();
  }
}
export function renderAdmRelatorio() {
  const visibleCondos = filterByInspectorCondos(AppState.db.condos || [], 'name');
  const visibleInspections = filterByInspectorCondos(AppState.db.inspections || []);
  const activeIns = visibleInspections.find(i => i.id === AppState.activeInspectionId) || visibleInspections[0];
  const condoNames = ['Todos', ...visibleCondos.map(c => c.name)];
  const selectedCondo = condoNames.includes(AppState.relatorioCondoFilter) ? AppState.relatorioCondoFilter : 'Todos';

  const pendStatuses = ['Todos', 'Em análise', 'Aprovada', 'Concluída', 'Resolvida'];
  const ticketStatuses = ['Todos', 'Aberto', 'Em atendimento', 'Concluído'];

  const cards = [];

  if (hasAdminPermission('relatorio')) {
    cards.push(`
      <div class="app-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
        <div>
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">
            <div class="shortcut-icon blue" style="flex-shrink:0;">📋</div>
            <div>
              <h4 style="font-size:15.5px;font-weight:800;color:#0f172a;margin:0;">Laudo Técnico de Vistoria</h4>
              <p style="font-size:12.5px;color:#64748b;margin:2px 0 0;">Checklist completo, conformidade, fotos e pendências.</p>
            </div>
          </div>
          ${visibleInspections.length === 0 ? `
            <div style="font-size:12.5px;color:#64748b;background:#f8fafc;padding:10px;border-radius:8px;border:1px dashed #cbd5e1;">
              Nenhuma vistoria registrada ainda.
            </div>
          ` : `
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" style="font-size:12px;">Selecionar vistoria</label>
              <select id="relVistoriaSelect" class="form-control" onchange="AppState.activeInspectionId=this.value;">
                ${visibleInspections.map(v => `
                  <option value="${escapeAttr(v.id)}" ${activeIns && v.id === activeIns.id ? 'selected' : ''}>
                    ${v.condoName} · ${v.date} (${v.status})
                  </option>
                `).join('')}
              </select>
            </div>
          `}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid #f1f5f9;padding-top:12px;">
          ${visibleInspections.length === 0
            ? `<button class="btn-outline-sm" onclick="openNewInspectionModal()">+ Agendar Vistoria</button>`
            : `<button class="btn-solid-sm" style="width:100%;" onclick="openRelatorioDocumentModal('vistoria')">📄 Gerar Laudo em PDF</button>`}
        </div>
      </div>
    `);
  }

  if (hasAdminPermission('condominios')) {
    const targetCondo = visibleCondos.find(c => c.name === selectedCondo) || visibleCondos[0];
    cards.push(`
      <div class="app-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
        <div>
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">
            <div class="shortcut-icon green" style="flex-shrink:0;">🏢</div>
            <div>
              <h4 style="font-size:15.5px;font-weight:800;color:#0f172a;margin:0;">Relatório do Condomínio</h4>
              <p style="font-size:12.5px;color:#64748b;margin:2px 0 0;">Resumo completo de unidades, moradores, vistorias e chamados.</p>
            </div>
          </div>
          ${visibleCondos.length === 0 ? `
            <div style="font-size:12.5px;color:#64748b;background:#f8fafc;padding:10px;border-radius:8px;border:1px dashed #cbd5e1;">
              Nenhum condomínio cadastrado.
            </div>
          ` : `
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" style="font-size:12px;">Selecionar condomínio</label>
              <select id="relCondoSelect" class="form-control" onchange="AppState.relatorioCondoFilter=this.value;">
                ${visibleCondos.map(c => `
                  <option value="${escapeAttr(c.name)}" ${targetCondo && c.id === targetCondo.id ? 'selected' : ''}>${c.name}</option>
                `).join('')}
              </select>
            </div>
          `}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid #f1f5f9;padding-top:12px;">
          <button class="btn-solid-sm" style="width:100%;" ${visibleCondos.length === 0 ? 'disabled' : ''} onclick="openRelatorioDocumentModal('condominio')">📄 Gerar Relatório em PDF</button>
        </div>
      </div>
    `);
  }

  if (hasAdminPermission('condominos')) {
    cards.push(`
      <div class="app-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
        <div>
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">
            <div class="shortcut-icon purple" style="flex-shrink:0;">👥</div>
            <div>
              <h4 style="font-size:15.5px;font-weight:800;color:#0f172a;margin:0;">Moradores por Condomínio</h4>
              <p style="font-size:12.5px;color:#64748b;margin:2px 0 0;">Listagem organizada com unidade, CPF e e-mail dos moradores.</p>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" style="font-size:12px;">Filtrar por condomínio</label>
            <select id="relMoradoresCondoSelect" class="form-control" onchange="AppState.relatorioCondoFilter=this.value;">
              ${condoNames.map(cn => `<option value="${escapeAttr(cn)}" ${cn === selectedCondo ? 'selected' : ''}>${cn === 'Todos' ? 'Todos os condomínios' : cn}</option>`).join('')}
            </select>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid #f1f5f9;padding-top:12px;">
          <button class="btn-solid-sm" style="flex:1;" onclick="openRelatorioDocumentModal('moradores')">📄 Gerar PDF</button>
          ${typeof window !== 'undefined' && window.XLSX ? `<button class="btn-outline-sm" onclick="exportResidentsBatchExcel()">📊 Excel</button>` : ''}
        </div>
      </div>
    `);
  }

  if (hasAdminPermission('pendencias')) {
    cards.push(`
      <div class="app-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
        <div>
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">
            <div class="shortcut-icon amber" style="flex-shrink:0;">⚠️</div>
            <div>
              <h4 style="font-size:15.5px;font-weight:800;color:#0f172a;margin:0;">Relatório de Pendências</h4>
              <p style="font-size:12.5px;color:#64748b;margin:2px 0 0;">Não-conformidades e manutenções por condomínio e status.</p>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <select id="relPendCondoSelect" class="form-control" onchange="AppState.relatorioCondoFilter=this.value;">
              ${condoNames.map(cn => `<option value="${escapeAttr(cn)}" ${cn === selectedCondo ? 'selected' : ''}>${cn === 'Todos' ? 'Todos os condomínios' : cn}</option>`).join('')}
            </select>
            <select id="relPendStatusSelect" class="form-control" onchange="AppState.relatorioStatusFilter=this.value;">
              ${pendStatuses.map(st => `<option value="${escapeAttr(st)}" ${st === AppState.relatorioStatusFilter ? 'selected' : ''}>Status: ${st}</option>`).join('')}
            </select>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid #f1f5f9;padding-top:12px;">
          <button class="btn-solid-sm" style="width:100%;" onclick="openRelatorioDocumentModal('pendencias')">📄 Gerar Pendências em PDF</button>
        </div>
      </div>
    `);
  }

  if (hasAdminPermission('chamados')) {
    cards.push(`
      <div class="app-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
        <div>
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">
            <div class="shortcut-icon blue" style="flex-shrink:0;">📣</div>
            <div>
              <h4 style="font-size:15.5px;font-weight:800;color:#0f172a;margin:0;">Relatório de Chamados</h4>
              <p style="font-size:12.5px;color:#64748b;margin:2px 0 0;">Solicitações de moradores filtradas por condomínio e andamento.</p>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <select id="relChamCondoSelect" class="form-control" onchange="AppState.relatorioCondoFilter=this.value;">
              ${condoNames.map(cn => `<option value="${escapeAttr(cn)}" ${cn === selectedCondo ? 'selected' : ''}>${cn === 'Todos' ? 'Todos os condomínios' : cn}</option>`).join('')}
            </select>
            <select id="relChamStatusSelect" class="form-control" onchange="AppState.relatorioStatusFilter=this.value;">
              ${ticketStatuses.map(st => `<option value="${escapeAttr(st)}" ${st === AppState.relatorioStatusFilter ? 'selected' : ''}>Status: ${st}</option>`).join('')}
            </select>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid #f1f5f9;padding-top:12px;">
          <button class="btn-solid-sm" style="width:100%;" onclick="openRelatorioDocumentModal('chamados')">📄 Gerar Chamados em PDF</button>
        </div>
      </div>
    `);
  }

  return `
    <div class="app-card" style="margin-bottom:18px;background:linear-gradient(135deg,#eff6ff 0%,#f8fafc 100%);border-color:#bfdbfe;">
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
        <div class="shortcut-icon blue">📑</div>
        <div>
          <h4 style="font-size:16px;font-weight:800;color:#0f172a;margin:0;">Central de Exportação de Relatórios</h4>
          <p style="font-size:13px;color:#475569;margin:3px 0 0;">Escolha abaixo o relatório desejado, ajuste os filtros e clique para gerar o documento organizado em PDF.</p>
        </div>
      </div>
    </div>

    <div class="cards-grid-list">
      ${cards.join('')}
    </div>
  `;
}
export function buildStructuredInspectionPrintHtml(ins) {
  if (!ins) return '<p>Nenhuma vistoria selecionada.</p>';
  const checklist = Array.isArray(ins.checklist) ? ins.checklist : [];
  const total = checklist.length;
  const checked = checklist.filter(c => c.checked).length;
  const rate = total > 0 ? Math.round((checked / total) * 100) : 100;
  const photos = Array.isArray(ins.photos) ? ins.photos : [];

  return `
    <div class="print-doc-header">
      <div>
        <div class="print-doc-brand">ProCondominios · Laudo de Vistoria Predial</div>
        <div class="print-doc-title">${ins.condoName || 'Condomínio'} — ${ins.type || 'Vistoria'}</div>
      </div>
      <div class="print-doc-meta">
        <div>Data: <strong>${ins.date || '-'}${ins.time ? ` às ${ins.time}` : ''}</strong></div>
        <div>Vistoriador: <strong>${ins.inspector || '-'}</strong></div>
        <div>Emitido em: ${todayFormatted()}</div>
      </div>
    </div>

    <div class="print-doc-kpis">
      <div class="print-doc-kpi">
        <div class="print-doc-kpi-label">Status</div>
        <div class="print-doc-kpi-val" style="font-size:13px;">${ins.status || '-'}</div>
      </div>
      <div class="print-doc-kpi">
        <div class="print-doc-kpi-label">Itens Verificados</div>
        <div class="print-doc-kpi-val">${checked} / ${total}</div>
      </div>
      <div class="print-doc-kpi">
        <div class="print-doc-kpi-label">Conformidade</div>
        <div class="print-doc-kpi-val">${rate}%</div>
      </div>
      <div class="print-doc-kpi">
        <div class="print-doc-kpi-label">Fotos Gerais</div>
        <div class="print-doc-kpi-val">${photos.length}</div>
      </div>
    </div>

    <div class="print-doc-section">
      <h3>Checklist da Vistoria</h3>
      ${checklist.length === 0 ? '<p>Nenhum item de checklist registrado.</p>' : `
        <table class="print-doc-table">
          <thead>
            <tr>
              <th style="width:32px;">#</th>
              <th>Item Inspecionado</th>
              <th style="width:120px;">Situação</th>
            </tr>
          </thead>
          <tbody>
            ${checklist.map((item, idx) => `
              <tr>
                <td>${idx + 1}</td>
                <td>
                  <strong>${item.label || '-'}</strong>
                  ${Array.isArray(item.photos) && item.photos.length > 0 ? `
                    <div class="print-doc-photos">
                      ${item.photos.map(ph => ph.imageData ? `
                        <div class="print-doc-photo-card">
                          <img src="${ph.imageData}" alt="${escapeAttr(ph.caption || 'Foto')}" />
                          <div class="print-doc-photo-cap">${ph.caption || 'Registro'}</div>
                        </div>
                      ` : '').join('')}
                    </div>
                  ` : ''}
                </td>
                <td><strong>${item.checked ? '✓ Conforme' : '⚠️ Pendente'}</strong></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `}
    </div>

    ${ins.observations ? `
      <div class="print-doc-section">
        <h3>Observações Técnicas</h3>
        <p style="white-space:pre-wrap;">${ins.observations}</p>
      </div>
    ` : ''}

    ${photos.length > 0 ? `
      <div class="print-doc-section">
        <h3>Registro Fotográfico Geral (${photos.length})</h3>
        <div class="print-doc-photos">
          ${photos.map(ph => ph.imageData ? `
            <div class="print-doc-photo-card">
              <img src="${ph.imageData}" alt="${escapeAttr(ph.caption || 'Foto')}" />
              <div class="print-doc-photo-cap">${ph.caption || 'Foto da vistoria'}</div>
            </div>
          ` : '').join('')}
        </div>
      </div>
    ` : ''}
  `;
}
export function buildStructuredRelatorioPrintHtml(type) {
  const visibleCondos = filterByInspectorCondos(AppState.db.condos || [], 'name');
  const selectedCondo = AppState.relatorioCondoFilter || 'Todos';
  const selectedStatus = AppState.relatorioStatusFilter || 'Todos';

  if (type === 'moradores') {
    const residentsAll = AppState.db.residents || [];
    const targetCondo = visibleCondos.find(c => c.name === selectedCondo);
    const filtered = residentsAll.filter(r => {
      if (selectedCondo === 'Todos') {
        return visibleCondos.some(c => r.condoId === c.id || String(r.condoName || '').trim().toLowerCase() === String(c.name || '').trim().toLowerCase());
      }
      return targetCondo && (r.condoId === targetCondo.id || String(r.condoName || '').trim().toLowerCase() === String(targetCondo.name || '').trim().toLowerCase());
    });
    return `
      <div class="print-doc-header">
        <div>
          <div class="print-doc-brand">ProCondominios · Relatório Oficial</div>
          <div class="print-doc-title">Relatório de Moradores — ${selectedCondo === 'Todos' ? 'Todos os Condomínios' : selectedCondo}</div>
        </div>
        <div class="print-doc-meta">
          <div>Emitido em: <strong>${todayFormatted()}</strong></div>
          <div>Total: <strong>${filtered.length} morador(es)</strong></div>
        </div>
      </div>
      <div class="print-doc-section">
        <table class="print-doc-table">
          <thead>
            <tr><th>Nome</th><th>Condomínio</th><th>Unidade</th><th>CPF</th><th>E-mail</th></tr>
          </thead>
          <tbody>
            ${filtered.map(r => `
              <tr>
                <td><strong>${r.fullName || '-'}</strong></td>
                <td>${r.condoName || '-'}</td>
                <td>${r.unit || '-'}</td>
                <td>${r.cpf || '-'}</td>
                <td>${r.email || '-'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  if (type === 'pendencias') {
    const pendings = filterByInspectorCondos(AppState.db.pendings || []).filter(p => {
      if (selectedCondo !== 'Todos' && String(p.condoName || '').trim().toLowerCase() !== selectedCondo.toLowerCase()) return false;
      if (selectedStatus !== 'Todos' && p.status !== selectedStatus) return false;
      return true;
    });
    return `
      <div class="print-doc-header">
        <div>
          <div class="print-doc-brand">ProCondominios · Relatório Oficial</div>
          <div class="print-doc-title">Relatório de Pendências — ${selectedCondo === 'Todos' ? 'Todos os Condomínios' : selectedCondo}</div>
        </div>
        <div class="print-doc-meta">
          <div>Emitido em: <strong>${todayFormatted()}</strong></div>
          <div>Status: <strong>${selectedStatus}</strong> · Total: <strong>${pendings.length}</strong></div>
        </div>
      </div>
      <div class="print-doc-section">
        <table class="print-doc-table">
          <thead>
            <tr><th>Condomínio</th><th>Título / Descrição</th><th>Prioridade</th><th>Status</th><th>Data</th></tr>
          </thead>
          <tbody>
            ${pendings.map(p => `
              <tr>
                <td>${p.condoName || '-'}</td>
                <td><strong>${p.title}</strong><div style="font-size:11px;color:#475569;">${p.subtitle || ''}</div></td>
                <td>${p.priority || p.severity || 'Média'}</td>
                <td>${p.status || '-'}</td>
                <td>${p.date || '-'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  // chamados
  const tickets = filterByInspectorCondos(AppState.db.tickets || []).filter(t => {
    if (selectedCondo !== 'Todos' && String(t.condoName || '').trim().toLowerCase() !== selectedCondo.toLowerCase()) return false;
    if (selectedStatus !== 'Todos' && t.status !== selectedStatus) return false;
    return true;
  });
  return `
    <div class="print-doc-header">
      <div>
        <div class="print-doc-brand">ProCondominios · Relatório Oficial</div>
        <div class="print-doc-title">Relatório de Chamados — ${selectedCondo === 'Todos' ? 'Todos os Condomínios' : selectedCondo}</div>
      </div>
      <div class="print-doc-meta">
        <div>Emitido em: <strong>${todayFormatted()}</strong></div>
        <div>Status: <strong>${selectedStatus}</strong> · Total: <strong>${tickets.length}</strong></div>
      </div>
    </div>
    <div class="print-doc-section">
      <table class="print-doc-table">
        <thead>
          <tr><th>Condomínio / Unidade</th><th>Chamado</th><th>Categoria</th><th>Status</th><th>Morador</th></tr>
        </thead>
        <tbody>
          ${tickets.map(t => `
            <tr>
              <td>${t.condoName || '-'} · Unid. ${t.unit || '-'}</td>
              <td><strong>${t.title}</strong><div style="font-size:11px;color:#475569;">${t.description || ''}</div></td>
              <td>${t.category || 'Geral'}</td>
              <td>${t.status || '-'}</td>
              <td>${t.residentName || '-'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}
export function buildPrintDocumentHtml() {
  if (AppState.activeModal && AppState.activeModal.html) {
    if (AppState.activeModal.isStructuredPrint) {
      return AppState.activeModal.html;
    }
    return `
      <div class="print-doc-header">
        <div>
          <div class="print-doc-brand">ProCondominios · Documento Oficial</div>
          <div class="print-doc-title">${AppState.activeModal.title || 'Relatório'}</div>
        </div>
        <div class="print-doc-meta">
          <div>Emitido em: <strong>${todayFormatted()}</strong></div>
        </div>
      </div>
      <div class="print-doc-body">
        ${AppState.activeModal.html}
      </div>
    `;
  }

  if (AppState.viewMode === 'admin' && AppState.adminScreen === 'adm-relatorio') {
    if (AppState.relatorioType && AppState.relatorioType !== 'vistoria') {
      return buildStructuredRelatorioPrintHtml(AppState.relatorioType);
    }
    const ins = (AppState.db.inspections || []).find(i => i.id === AppState.activeInspectionId) || (AppState.db.inspections || [])[0];
    return buildStructuredInspectionPrintHtml(ins);
  }

  if (AppState.viewMode === 'resident' && AppState.residentScreen === 'res-vistorias') {
    const ins = (AppState.db.inspections || []).find(i => i.id === AppState.activeInspectionId) || (AppState.db.inspections || [])[0];
    return buildStructuredInspectionPrintHtml(ins);
  }

  const mainEl = typeof document !== 'undefined' ? document.querySelector('.web-content-container') : null;
  const heading = AppState.viewMode === 'resident' ? getResidentPageHeading() : getAdminPageHeading();
  return `
    <div class="print-doc-header">
      <div>
        <div class="print-doc-brand">ProCondominios · Documento Oficial</div>
        <div class="print-doc-title">${heading}</div>
      </div>
      <div class="print-doc-meta">
        <div>Emitido em: <strong>${todayFormatted()}</strong></div>
      </div>
    </div>
    <div class="print-doc-body">
      ${mainEl ? mainEl.innerHTML : ''}
    </div>
  `;
}
export function exportInspectionReportPDF() {
  const printRoot = typeof document !== 'undefined' ? document.getElementById('printDocumentRoot') : null;
  if (printRoot) {
    printRoot.innerHTML = buildPrintDocumentHtml();
  }
  showToast('Preparando documento organizado para impressão / PDF...');
  setTimeout(() => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  }, 250);
}
