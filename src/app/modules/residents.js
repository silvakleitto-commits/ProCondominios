import { syncCreateResident, syncDeleteResident } from '../cloud-sync.js';
import { getRealResidents } from '../permissions.js';
import { formatPlanLimitError, getAdminPlanLimits } from './billing.js';
import { openNewCondoModal } from './condos.js';
import { closeModal, renderAll } from '../render.js';
import { AppState } from '../state.js';
import { todayFormatted } from '../../utils/format.js';
import { Icons } from '../../utils/icons.js';
import { formatCPFFromDigits } from '../../utils/masks.js';
import { showToast } from '../../utils/toast.js';

export function getSelectedExportCondoIds() {
  const condos = AppState.db.condos || [];
  if (!Array.isArray(AppState.exportCondoIds)) {
    return condos.map(c => c.id);
  }
  return AppState.exportCondoIds.filter(id => condos.some(c => c.id === id));
}
export function toggleExportCondoId(condoId) {
  const current = new Set(getSelectedExportCondoIds());
  if (current.has(condoId)) current.delete(condoId);
  else current.add(condoId);
  AppState.exportCondoIds = Array.from(current);
  renderAll();
}
export function setAllExportCondos(selectAll) {
  AppState.exportCondoIds = selectAll ? (AppState.db.condos || []).map(c => c.id) : [];
  renderAll();
}
export function renderAdmCondominosExport() {
  const condos = AppState.db.condos || [];
  const residentsAll = getRealResidents();
  const selectedIds = getSelectedExportCondoIds();
  const selectedCondos = condos.filter(c => selectedIds.includes(c.id));

  const summaryRows = selectedCondos.map(c => {
    const cNameLower = String(c.name || '').trim().toLowerCase();
    const resList = residentsAll.filter(r =>
      r.condoId === c.id || String(r.condoName || '').trim().toLowerCase() === cNameLower
    );
    return { condo: c, count: resList.length, residents: resList };
  });
  const totalSelectedResidents = summaryRows.reduce((acc, row) => acc + row.count, 0);

  return `
    <div class="app-card" style="margin-top:8px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
        <div>
          <h4 style="font-size:16px;font-weight:800;color:#0f172a;margin:0;">📤 Exportar Relatório de Moradores em Lote</h4>
          <p style="font-size:13px;color:#64748b;margin-top:4px;">Selecione os condomínios desejados para visualizar a quantidade de moradores e exportar o relatório.</p>
        </div>
        <div style="display:flex;gap:8px;">
          <button class="btn-outline-sm" onclick="setAllExportCondos(true)">Selecionar Todos</button>
          <button class="btn-outline-sm" onclick="setAllExportCondos(false)">Limpar Seleção</button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;margin-bottom:16px;">
        ${condos.map(c => {
          const checked = selectedIds.includes(c.id);
          const cNameLower = String(c.name || '').trim().toLowerCase();
          const cnt = residentsAll.filter(r => r.condoId === c.id || String(r.condoName || '').trim().toLowerCase() === cNameLower).length;
          return `
            <label style="display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid ${checked ? '#2563eb' : '#e2e8f0'};background:${checked ? '#eff6ff' : '#ffffff'};border-radius:10px;cursor:pointer;">
              <input type="checkbox" ${checked ? 'checked' : ''} onchange="toggleExportCondoId('${c.id}')" />
              <div>
                <div style="font-size:13.5px;font-weight:700;color:#0f172a;">${c.name}</div>
                <div style="font-size:12px;color:#64748b;">${cnt} morador(es) · ${c.units || 0} unid.</div>
              </div>
            </label>
          `;
        }).join('')}
      </div>

      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;margin-bottom:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
          <strong style="font-size:14px;color:#0f172a;">Resumo da Exportação (${selectedCondos.length} condomínio(s))</strong>
          <span class="status-badge paid">Total: ${totalSelectedResidents} morador(es)</span>
        </div>
        ${summaryRows.length === 0 ? `<p style="font-size:13px;color:#64748b;">Selecione ao menos um condomínio acima.</p>` : `
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px;">
            ${summaryRows.map(row => `
              <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;padding:8px 10px;font-size:12.5px;">
                <div style="font-weight:700;color:#0f172a;">${row.condo.name}</div>
                <div style="color:#475569;">Moradores: <strong>${row.count}</strong> / ${row.condo.units || 0} unid.</div>
              </div>
            `).join('')}
          </div>
        `}
      </div>

      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        <button class="btn-solid-sm" onclick="exportResidentsBatchXLSX()" ${selectedCondos.length === 0 ? 'disabled' : ''}>📊 Exportar Excel (.xlsx)</button>
        <button class="btn-outline-sm" onclick="exportResidentsBatchPDF()" ${selectedCondos.length === 0 ? 'disabled' : ''}>🖨️ Imprimir / Salvar PDF</button>
      </div>
    </div>
  `;
}
export function exportResidentsBatchXLSX() {
  if (!window.XLSX) {
    showToast('Biblioteca Excel não carregada.');
    return;
  }
  const condos = AppState.db.condos || [];
  const residentsAll = getRealResidents();
  const selectedIds = getSelectedExportCondoIds();
  const selectedCondos = condos.filter(c => selectedIds.includes(c.id));
  if (selectedCondos.length === 0) {
    showToast('Selecione ao menos um condomínio.');
    return;
  }

  const summarySheetRows = [];
  const residentsSheetRows = [];
  let grandTotal = 0;

  selectedCondos.forEach(c => {
    const cNameLower = String(c.name || '').trim().toLowerCase();
    const resList = residentsAll.filter(r =>
      r.condoId === c.id || String(r.condoName || '').trim().toLowerCase() === cNameLower
    );
    grandTotal += resList.length;
    summarySheetRows.push({
      Condominio: c.name,
      Cidade: c.city || '',
      Unidades: Number(c.units || 0),
      MoradoresCadastrados: resList.length
    });
    resList.forEach(r => {
      residentsSheetRows.push({
        Condominio: c.name,
        Unidade: r.unit || '',
        NomeCompleto: r.fullName || '',
        CPF: r.cpf || '',
        Email: r.email || ''
      });
    });
  });

  summarySheetRows.push({
    Condominio: 'TOTAL GERAL',
    Cidade: '',
    Unidades: selectedCondos.reduce((a, c) => a + Number(c.units || 0), 0),
    MoradoresCadastrados: grandTotal
  });

  const wb = window.XLSX.utils.book_new();
  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(summarySheetRows), 'Resumo por Condominio');
  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(
    residentsSheetRows.length > 0 ? residentsSheetRows : [{ Condominio: '-', Unidade: '-', NomeCompleto: 'Sem moradores', CPF: '-', Email: '-' }]
  ), 'Moradores');
  window.XLSX.writeFile(wb, `Relatorio_Moradores_${todayFormatted().replace(/\//g, '-')}.xlsx`);
  showToast(`Exportação concluída (${grandTotal} moradores)!`);
}
export function exportResidentsBatchPDF() {
  const condos = AppState.db.condos || [];
  const residentsAll = getRealResidents();
  const selectedIds = getSelectedExportCondoIds();
  const selectedCondos = condos.filter(c => selectedIds.includes(c.id));
  if (selectedCondos.length === 0) {
    showToast('Selecione ao menos um condomínio.');
    return;
  }
  const total = selectedCondos.reduce((acc, c) => {
    const cNameLower = String(c.name || '').trim().toLowerCase();
    return acc + residentsAll.filter(r => r.condoId === c.id || String(r.condoName || '').trim().toLowerCase() === cNameLower).length;
  }, 0);

  AppState.activeModal = {
    title: 'Relatório de Moradores por Condomínio',
    maximized: true,
    headerActions: `<button class="btn-solid-sm" onclick="exportInspectionReportPDF()">🖨️ Imprimir / Salvar PDF</button>`,
    html: `
      <div style="font-size:13px;color:#334155;">
        <p style="margin-bottom:12px;">Total selecionado: <strong>${selectedCondos.length} condomínio(s)</strong> · <strong>${total} morador(es)</strong> · Gerado em ${todayFormatted()}</p>
        ${selectedCondos.map(c => {
          const cNameLower = String(c.name || '').trim().toLowerCase();
          const resList = residentsAll.filter(r => r.condoId === c.id || String(r.condoName || '').trim().toLowerCase() === cNameLower);
          return `
            <div style="border:1px solid #e2e8f0;border-radius:10px;padding:12px;margin-bottom:12px;">
              <div style="font-size:14.5px;font-weight:800;color:#0f172a;margin-bottom:6px;">🏢 ${c.name} — ${resList.length} morador(es) / ${c.units || 0} unidades</div>
              ${resList.length === 0 ? '<p style="color:#64748b;margin:0;">Nenhum morador cadastrado.</p>' : `
                <ul style="margin:0 0 0 18px;padding:0;">
                  ${resList.map(r => `<li><strong>${r.fullName}</strong> · Unidade ${r.unit || '-'} · CPF: ${r.cpf || '-'}</li>`).join('')}
                </ul>
              `}
            </div>
          `;
        }).join('')}
      </div>
    `
  };
  renderAll();
}
export function renderAdmCondominos() {
  const hasCondos = AppState.db.condos.length > 0;
  const residentsAll = getRealResidents();
  const activeTab = AppState.condominosTab === 'Importar'
    ? 'Importar'
    : (AppState.condominosTab === 'Exportar' ? 'Exportar' : 'Lista');

  const residents = residentsAll.filter(r => {
    const q = AppState.condominosSearch.toLowerCase();
    const matchesSearch = !q ||
      r.fullName.toLowerCase().includes(q) ||
      r.cpf.toLowerCase().includes(q) ||
      r.unit.toLowerCase().includes(q) ||
      r.condoName.toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (AppState.condominosCondoFilter !== 'Todos') {
      return r.condoId === AppState.condominosCondoFilter || r.condoName === AppState.condominosCondoFilter;
    }
    return true;
  });

  return `
    <div class="section-header-row">
      <div class="filter-tabs" style="margin-bottom:0;">
        <button class="filter-pill ${activeTab === 'Lista' ? 'active' : ''}" onclick="AppState.condominosTab='Lista'; renderAll();">
          👥 Lista de Moradores (${residentsAll.length})
        </button>
        <button class="filter-pill ${activeTab === 'Importar' ? 'active' : ''}" onclick="AppState.condominosTab='Importar'; renderAll();">
          📥 Importar em Lote
        </button>
        <button class="filter-pill ${activeTab === 'Exportar' ? 'active' : ''}" onclick="AppState.condominosTab='Exportar'; renderAll();">
          📤 Exportar em Lote
        </button>
      </div>

      ${hasCondos ? `
        <button class="btn-solid-sm" style="white-space:nowrap;flex-shrink:0;" onclick="openNewResidentModal()">+ Cadastrar Morador</button>
      ` : `
        <button class="btn-solid-sm" style="white-space:nowrap;flex-shrink:0;" onclick="openNewCondoModal()">+ Cadastrar Condomínio Primeiro</button>
      `}
    </div>

    ${!hasCondos ? `
      <div class="empty-state-box">
        <div class="empty-icon">🏢</div>
        <h4>Cadastre um condomínio primeiro</h4>
        <p>Para cadastrar, importar ou exportar seus moradores, primeiro cadastre ao menos um condomínio.</p>
        <button class="btn-solid-sm" onclick="openNewCondoModal()">+ Cadastrar Primeiro Condomínio</button>
      </div>
    ` : activeTab === 'Importar' ? renderAdmCondominosImport() : activeTab === 'Exportar' ? renderAdmCondominosExport() : `
      <div class="section-header-row" style="margin-top:8px;">
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;flex:1;">
          <input
            id="condominosSearchInput"
            type="text"
            class="form-control"
            style="max-width:300px;"
            placeholder="🔍 Buscar morador, CPF ou unidade..."
            value="${AppState.condominosSearch}"
            oninput="AppState.condominosSearch = this.value; renderAll();"
          />
          <select class="form-control" style="max-width:240px;" onchange="AppState.condominosCondoFilter = this.value; renderAll();">
            <option value="Todos" ${AppState.condominosCondoFilter === 'Todos' ? 'selected' : ''}>Todos os condomínios (${residentsAll.length})</option>
            ${AppState.db.condos.map(c => `
              <option value="${c.id}" ${AppState.condominosCondoFilter === c.id ? 'selected' : ''}>${c.name}</option>
            `).join('')}
          </select>
        </div>
      </div>

      ${residents.length === 0 ? `
        <div class="empty-state-box">
          <div class="empty-icon">👥</div>
          <h4>Nenhum morador cadastrado</h4>
          <p>Cadastre um morador manualmente ou use a aba <strong>Importar em Lote</strong> para subir sua planilha de uma vez.</p>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
            <button class="btn-solid-sm" onclick="openNewResidentModal()">+ Cadastrar Morador</button>
            <button class="btn-outline-sm" onclick="AppState.condominosTab='Importar'; renderAll();">📥 Importar Planilha / Lista</button>
          </div>
        </div>
      ` : `
        <div class="cards-grid-list">
          ${residents.map(r => `
            <div class="app-card clickable" onclick="openResidentDetailModal('${r.id}')">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
                <div style="display:flex;align-items:center;gap:14px;">
                  <div class="shortcut-icon green" style="flex-shrink:0;">${Icons.users}</div>
                  <div>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                      <h4 style="font-size:15px;font-weight:700;color:#0f172a;">${r.fullName}</h4>
                      ${r.isOwner ? `<span class="status-badge info">🏠 Proprietário</span>` : ''}
                    </div>
                    <p style="font-size:12.5px;color:#64748b;">CPF: ${r.cpf}${r.email ? ` · ${r.email}` : ''}</p>
                    <p style="font-size:12.5px;font-weight:600;color:#334155;margin-top:3px;">🏢 ${r.condoName} · 🔑 ${r.unit}</p>
                  </div>
                </div>
                <span class="status-badge paid">${r.status || 'Ativo'}</span>
              </div>
            </div>
          `).join('')}
        </div>
      `}
    `}
  `;
}
export function renderAdmCondominosImport() {
  const condos = AppState.db.condos || [];
  const selectedCondoId = AppState.importCondoId || condos[0]?.id || '';
  const rows = AppState.importPreviewRows || [];
  const validRows = rows.filter(r => r.valid);
  const invalidRows = rows.filter(r => !r.valid);

  return `
    <div class="app-card" style="margin-bottom:18px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
        <div>
          <h4 style="font-size:16px;font-weight:800;color:#0f172a;">Importar Moradores em Lote</h4>
          <p style="font-size:13px;color:#475569;margin-top:3px;">
            Envie uma planilha <strong>Excel (.xlsx / .xls)</strong>, <strong>CSV</strong> ou <strong>TXT</strong> com Nome e CPF (Unidade e Proprietário são opcionais — use Sim/Não).
          </p>
        </div>
        <button class="btn-outline-sm" onclick="downloadResidentsTemplateCSV()">📊 Baixar Modelo (.xlsx)</button>
      </div>

      <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:12px 14px;margin-bottom:16px;font-size:12.5px;color:#1e40af;">
        <strong>🔐 Senha padrão automática:</strong> A senha inicial de acesso de cada morador importado será automaticamente os <strong>6 primeiros dígitos do CPF</strong> (apenas números).
      </div>

      <div class="form-group">
        <label class="form-label">1. Selecione o Condomínio de Destino</label>
        <select id="importCondoSelect" class="form-control" style="max-width:420px;" onchange="AppState.importCondoId = this.value;">
          ${condos.map(c => `<option value="${c.id}" ${c.id === selectedCondoId ? 'selected' : ''}>${c.name}</option>`).join('')}
        </select>
      </div>

      <label style="display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;cursor:pointer;max-width:420px;margin-bottom:14px;">
        <input type="checkbox" id="importResIsOwner" ${AppState.importIsOwner ? 'checked' : ''} onchange="AppState.importIsOwner = this.checked; renderAll();" />
        <span style="font-size:13.5px;font-weight:700;color:#0f172a;">🏠 Proprietário</span>
      </label>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;margin-top:12px;">
        <div>
          <label class="form-label">2A. Enviar Arquivo (Excel, CSV ou TXT)</label>
          <div class="photo-upload-dropzone" onclick="document.getElementById('residentsImportFile').click()">
            <div style="font-size:26px;margin-bottom:6px;">📂</div>
            <div style="font-size:13.5px;font-weight:700;color:#334155;">Clique para selecionar o documento</div>
            <div style="font-size:12px;color:#64748b;margin-top:3px;">Colunas: Nome, CPF (e opcionalmente Unidade)</div>
          </div>
          <input type="file" id="residentsImportFile" accept=".xlsx,.xls,.csv,.txt" style="display:none;" onchange="handleResidentsImportFile(event)" />
        </div>

        <div>
          <label class="form-label">2B. Ou cole a lista diretamente aqui</label>
          <textarea
            id="importPasteTextarea"
            class="form-control"
            rows="4"
            placeholder="Exemplo (um morador por linha):&#10;Maria da Silva; 123.456.789-00; Apto 101&#10;João Souza, 98765432100"
            oninput="AppState.importPasteText = this.value;"
          >${AppState.importPasteText || ''}</textarea>
          <button class="btn-outline-sm" style="margin-top:8px;" onclick="parsePastedResidentsList()">
            🔍 Processar Lista Colada
          </button>
        </div>
      </div>
    </div>

    ${rows.length > 0 ? `
      <div class="app-card">
        <div class="section-header-row">
          <div>
            <h3>Pré-visualização (${rows.length} linha(s))</h3>
            <p style="font-size:12.5px;color:#64748b;margin-top:2px;">
              ✅ <strong style="color:#059669;">${validRows.length} pronto(s)</strong> · ⚠️ <strong style="color:#d97706;">${invalidRows.length} ignorado(s)</strong>
            </p>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button class="btn-outline-sm" onclick="clearResidentsImportPreview()" ${AppState.importInProgress ? 'disabled' : ''}>Limpar Lista</button>
            <button class="btn-solid-sm" onclick="executeResidentsBatchImport()" ${validRows.length === 0 || AppState.importInProgress ? 'disabled' : ''}>
              ${AppState.importInProgress ? (AppState.importProgressText || 'Importando...') : `✓ Confirmar Importação (${validRows.length})`}
            </button>
          </div>
        </div>

        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-size:13px;">
            <thead>
              <tr style="border-bottom:2px solid #e2e8f0;text-align:left;color:#475569;">
                <th style="padding:10px 8px;">Nome</th>
                <th style="padding:10px 8px;">CPF</th>
                <th style="padding:10px 8px;">Unidade</th>
                <th style="padding:10px 8px;">Vínculo</th>
                <th style="padding:10px 8px;">Senha Inicial</th>
                <th style="padding:10px 8px;">Status</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map(r => `
                <tr style="border-bottom:1px solid #f1f5f9;">
                  <td style="padding:10px 8px;font-weight:600;color:#0f172a;">${r.fullName || '—'}</td>
                  <td style="padding:10px 8px;font-family:monospace;">${r.cpf || r.rawCpf || '—'}</td>
                  <td style="padding:10px 8px;">${r.unit || 'A definir'}</td>
                  <td style="padding:10px 8px;">
                    <span class="status-badge ${r.isOwner ? 'open' : 'info'}">${r.isOwner ? '🏠 Proprietário' : '🔑 Inquilino'}</span>
                  </td>
                  <td style="padding:10px 8px;font-family:monospace;color:#64748b;">${r.valid ? r.password : '—'}</td>
                  <td style="padding:10px 8px;">
                    <span class="status-badge ${r.valid ? 'paid' : 'overdue'}">
                      ${r.valid ? '✓ Pronto' : r.error}
                    </span>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : ''}
  `;
}
export function normalizeHeaderKey(val) {
  return String(val || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}
export function parseResidentRowsMatrix(matrix) {
  const cleanMatrix = (matrix || []).filter(row =>
    Array.isArray(row) && row.some(cell => String(cell ?? '').trim() !== '')
  );
  if (cleanMatrix.length === 0) {
    AppState.importPreviewRows = [];
    showToast('Nenhuma linha válida encontrada no documento.');
    renderAll();
    return;
  }

  const firstRowNorm = cleanMatrix[0].map(normalizeHeaderKey);
  const hasHeader = firstRowNorm.some(h => h.includes('nome') || h.includes('cpf') || h.includes('morador'));

  let nameIdx = 0;
  let cpfIdx = 1;
  let unitIdx = 2;
  let ownerIdx = 3;
  let emailIdx = 4;
  let startRow = 0;

  if (hasHeader) {
    startRow = 1;
    const foundName = firstRowNorm.findIndex(h => h.includes('nome') || h.includes('morador'));
    const foundCpf = firstRowNorm.findIndex(h => h.includes('cpf'));
    const foundUnit = firstRowNorm.findIndex(h => h.includes('unidade') || h.includes('apto') || h.includes('apartamento') || h.includes('bloco'));
    const foundOwner = firstRowNorm.findIndex(h => h.includes('proprietario') || h.includes('dono') || h.includes('vinculo'));
    const foundEmail = firstRowNorm.findIndex(h => h.includes('email') || h.includes('e-mail'));
    if (foundName !== -1) nameIdx = foundName;
    if (foundCpf !== -1) cpfIdx = foundCpf;
    unitIdx = foundUnit;
    ownerIdx = foundOwner;
    emailIdx = foundEmail;
  }

  const parseOwnerFlag = val => {
    const norm = normalizeHeaderKey(val);
    if (!norm) return Boolean(AppState.importIsOwner);
    if (['sim', 's', 'yes', 'y', '1', 'true', 'verdadeiro', 'proprietario', 'dono', 'x'].includes(norm)) return true;
    if (['nao', 'n', 'no', '0', 'false', 'falso', 'inquilino', 'locatario'].includes(norm)) return false;
    return Boolean(AppState.importIsOwner);
  };

  const existingCpfs = new Set((AppState.db.residents || []).map(r => String(r.cpf || '').replace(/\D/g, '')));
  const batchCpfs = new Set();
  const parsedRows = [];

  for (let i = startRow; i < cleanMatrix.length; i++) {
    const row = cleanMatrix[i];
    const fullName = String(row[nameIdx] ?? '').trim();
    const rawCpf = String(row[cpfIdx] ?? '').trim();
    const cpfDigits = rawCpf.replace(/\D/g, '');
    const unit = unitIdx >= 0 ? String(row[unitIdx] ?? '').trim() : '';
    const ownerRaw = ownerIdx >= 0 ? String(row[ownerIdx] ?? '').trim() : '';
    const isOwner = ownerRaw && !ownerRaw.includes('@') ? parseOwnerFlag(ownerRaw) : Boolean(AppState.importIsOwner);
    const email = emailIdx >= 0 ? String(row[emailIdx] ?? '').trim() : '';

    if (!fullName && !rawCpf) continue;

    let error = '';
    if (!fullName) {
      error = 'Nome vazio';
    } else if (cpfDigits.length !== 11) {
      error = 'CPF inválido (11 dígitos)';
    } else if (existingCpfs.has(cpfDigits)) {
      error = 'CPF já cadastrado';
    } else if (batchCpfs.has(cpfDigits)) {
      error = 'Duplicado no arquivo';
    }

    if (!error) batchCpfs.add(cpfDigits);

    parsedRows.push({
      fullName,
      rawCpf,
      cpf: cpfDigits.length === 11 ? formatCPFFromDigits(cpfDigits) : rawCpf,
      cpfDigits,
      unit: unit || 'A definir',
      isOwner,
      email,
      password: cpfDigits.length >= 6 ? cpfDigits.slice(0, 6) : '',
      valid: !error,
      error
    });
  }

  AppState.importPreviewRows = parsedRows;
  showToast(`${parsedRows.length} linha(s) analisada(s)!`);
  renderAll();
}
export function splitDelimitedTextToMatrix(text) {
  return String(text || '')
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => {
      if (line.includes('\t')) return line.split('\t').map(s => s.trim());
      if (line.includes(';')) return line.split(';').map(s => s.trim());
      return line.split(',').map(s => s.trim());
    });
}
export function handleResidentsImportFile(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  const isText = /\.(csv|txt)$/i.test(file.name);
  const reader = new FileReader();

  reader.onload = function(e) {
    try {
      if (window.XLSX && !isText) {
        const wb = window.XLSX.read(e.target.result, { type: 'array' });
        const firstSheet = wb.Sheets[wb.SheetNames[0]];
        const matrix = window.XLSX.utils.sheet_to_json(firstSheet, { header: 1, raw: false, defval: '' });
        parseResidentRowsMatrix(matrix);
      } else if (window.XLSX && isText) {
        const wb = window.XLSX.read(e.target.result, { type: 'string' });
        const firstSheet = wb.Sheets[wb.SheetNames[0]];
        const matrix = window.XLSX.utils.sheet_to_json(firstSheet, { header: 1, raw: false, defval: '' });
        parseResidentRowsMatrix(matrix);
      } else {
        parseResidentRowsMatrix(splitDelimitedTextToMatrix(e.target.result));
      }
    } catch (err) {
      console.error('Erro ao ler arquivo de importação:', err);
      showToast('Não foi possível ler o arquivo. Verifique o formato (.xlsx ou .csv).');
    }
  };

  if (isText) {
    reader.readAsText(file, 'UTF-8');
  } else {
    reader.readAsArrayBuffer(file);
  }
}
export function parsePastedResidentsList() {
  const text = AppState.importPasteText || document.getElementById('importPasteTextarea')?.value || '';
  if (!text.trim()) {
    showToast('Cole a lista de moradores antes de processar.');
    return;
  }
  parseResidentRowsMatrix(splitDelimitedTextToMatrix(text));
}
export function clearResidentsImportPreview() {
  AppState.importPreviewRows = [];
  AppState.importPasteText = '';
  renderAll();
}
export function downloadResidentsTemplateCSV() {
  if (typeof window !== 'undefined' && window.XLSX) {
    const rows = [
      ['Nome', 'CPF', 'Unidade', 'Proprietario'],
      ['Maria da Silva', '123.456.789-00', 'Apto 101 - Bloco A', 'Sim'],
      ['João Souza', '987.654.321-00', 'Apto 102 - Bloco A', 'Não']
    ];
    const ws = window.XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [{ wch: 28 }, { wch: 18 }, { wch: 22 }, { wch: 14 }];
    const wb = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(wb, ws, 'Moradores');
    window.XLSX.writeFile(wb, 'modelo_condominos.xlsx');
    showToast('Modelo Excel (.xlsx) baixado!');
    return;
  }

  const csv = '\uFEFFNome;CPF;Unidade;Proprietario\nMaria da Silva;123.456.789-00;Apto 101 - Bloco A;Sim\nJoão Souza;987.654.321-00;Apto 102 - Bloco A;Não\n';
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'modelo_condominos.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('Modelo CSV baixado!');
}
export async function executeResidentsBatchImport() {
  const condoId = AppState.importCondoId || document.getElementById('importCondoSelect')?.value || AppState.db.condos[0]?.id;
  const condo = AppState.db.condos.find(c => c.id === condoId);
  const validRows = (AppState.importPreviewRows || []).filter(r => r.valid);

  if (!condo || validRows.length === 0) {
    showToast('Selecione um condomínio e tenha ao menos 1 morador válido.');
    return;
  }

  AppState.importInProgress = true;
  let importedCount = 0;
  let failedCount = 0;
  let limitErrMsg = '';
  const limits = getAdminPlanLimits();
  const cloudOn = window.CondoCloud && window.CondoCloud.isCloudEnabled() && AppState.db.currentUser.admin?.id;

  for (let i = 0; i < validRows.length; i++) {
    if (Number.isFinite(limits.maxUnits) && getRealResidents().length >= limits.maxUnits) {
      limitErrMsg = `Limite do plano ${limits.name} atingido (${limits.maxUnits} unidades/moradores).`;
      failedCount += (validRows.length - i);
      break;
    }
    const r = validRows[i];
    AppState.importProgressText = `Importando ${i + 1} de ${validRows.length}...`;
    renderAll();

    const newId = `res-${Date.now()}-${i}`;
    if (cloudOn) {
      const cloudRes = await syncCreateResident({
        id: newId,
        condoId: condo.id,
        condoName: condo.name,
        fullName: r.fullName,
        cpf: r.cpf,
        email: r.email || '',
        unit: r.unit || 'A definir',
        password: r.password
      });
      if (!cloudRes.ok) {
        if (String(cloudRes.error || '').includes('LIMITE_UNIDADES_ATINGIDO')) {
          limitErrMsg = formatPlanLimitError(cloudRes.error);
          failedCount += (validRows.length - i);
          break;
        }
        failedCount++;
        continue;
      }
    }

    const isOwner = Boolean(r.isOwner ?? AppState.importIsOwner);
    AppState.db.residents.unshift({
      id: newId,
      condoId: condo.id,
      condoName: condo.name,
      fullName: r.fullName,
      cpf: r.cpf,
      email: r.email || '',
      unit: r.unit || 'A definir',
      password: r.password,
      isOwner,
      status: 'Ativo'
    });
    importedCount++;
  }

  window.CondoData.saveDB(AppState.db);
  AppState.importInProgress = false;
  AppState.importProgressText = '';
  AppState.importPreviewRows = [];
  AppState.importPasteText = '';
  AppState.importIsOwner = false;
  AppState.condominosTab = 'Lista';

  showToast(
    limitErrMsg
      ? `${limitErrMsg} (${importedCount} importado(s) antes do limite.)`
      : failedCount > 0
        ? `${importedCount} importado(s) e ${failedCount} falharam.`
        : `${importedCount} morador(es) importado(s) com sucesso!`
  );
  renderAll();
}
export function openNewResidentModal(defaultCondoId = '') {
  const condos = AppState.db.condos || [];
  if (condos.length === 0) {
    showToast('Cadastre um condomínio primeiro antes de adicionar moradores.');
    openNewCondoModal();
    return;
  }

  AppState.activeModal = {
    title: 'Cadastrar Morador',
    html: `
      <div class="form-group">
        <label class="form-label">Condomínio</label>
        <select id="newResCondo" class="form-control">
          ${condos.map(c => `<option value="${c.id}" ${c.id === defaultCondoId ? 'selected' : ''}>${c.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Nome Completo do Morador</label>
        <input type="text" id="newResName" class="form-control" placeholder="Ex: Maria da Silva" />
      </div>
      <div class="form-group">
        <label class="form-label">CPF (será usado para login do morador)</label>
        <input type="text" id="newResCpf" class="form-control" placeholder="000.000.000-00" maxlength="14" oninput="formatCPFMask(this)" />
      </div>
      <div class="form-group">
        <label class="form-label">Unidade / Apartamento</label>
        <input type="text" id="newResUnit" class="form-control" placeholder="Ex: Apto. 101 - Torre A" />
      </div>
      <label style="display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;cursor:pointer;margin-bottom:14px;">
        <input type="checkbox" id="newResIsOwner" />
        <span style="font-size:13.5px;font-weight:700;color:#0f172a;">🏠 Proprietário</span>
      </label>
      <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:10px 12px;margin-bottom:14px;font-size:12px;color:#1e40af;">
        <strong>🔑 Senha Inicial Automática:</strong> Será definida automaticamente como os <strong>6 primeiros dígitos do CPF</strong>.
      </div>
      <button class="btn-primary-blue" onclick="saveNewResident()">Cadastrar Morador</button>
    `
  };
  renderAll();
}
export async function saveNewResident() {
  const limits = getAdminPlanLimits();
  if (Number.isFinite(limits.maxUnits) && getRealResidents().length >= limits.maxUnits) {
    showToast(`Limite do plano ${limits.name} atingido (${limits.maxUnits} unidades/moradores). Faça upgrade para cadastrar mais.`);
    return;
  }
  const condoId = document.getElementById('newResCondo')?.value || '';
  const condo = AppState.db.condos.find(c => c.id === condoId);
  const fullName = document.getElementById('newResName')?.value.trim() || '';
  const cpf = document.getElementById('newResCpf')?.value.trim() || '';
  const unit = document.getElementById('newResUnit')?.value.trim() || '';
  const email = '';
  const isOwner = Boolean(document.getElementById('newResIsOwner')?.checked);
  const cleanCpf = cpf.replace(/\D/g, '');

  if (!condo || !fullName || cleanCpf.length !== 11 || !unit) {
    showToast('Preencha condomínio, nome, CPF válido (11 dígitos) e unidade.');
    return;
  }

  const password = cleanCpf.slice(0, 6);
  if ((AppState.db.residents || []).some(r => r.cpf.replace(/\D/g, '') === cleanCpf)) {
    showToast('Já existe um morador cadastrado com este CPF.');
    return;
  }

  const newId = 'res-' + Date.now();
  if (window.CondoCloud && window.CondoCloud.isCloudEnabled() && AppState.db.currentUser.admin?.id) {
    const cloudRes = await syncCreateResident({
      id: newId,
      condoId: condo.id,
      condoName: condo.name,
      fullName,
      cpf,
      email,
      unit,
      password
    });
    if (!cloudRes.ok) {
      showToast(formatPlanLimitError(cloudRes.error, 'Erro ao salvar morador na nuvem:'));
      return;
    }
  }

  AppState.db.residents.unshift({
    id: newId,
    condoId: condo.id,
    condoName: condo.name,
    fullName,
    cpf,
    email,
    unit,
    password,
    isOwner,
    status: 'Ativo'
  });
  window.CondoData.saveDB(AppState.db);
  closeModal();
  showToast(`Morador "${fullName}" cadastrado!`);
}
export function openResidentDetailModal(resId) {
  const r = (AppState.db.residents || []).find(x => x.id === resId);
  if (!r) return;
  AppState.activeModal = {
    title: r.fullName,
    html: `
      <div style="display:grid;gap:8px;margin-bottom:16px;font-size:13px;">
        <div style="background:#f8fafc;padding:10px;border-radius:8px;">🏢 Condomínio: <strong>${r.condoName}</strong></div>
        <div style="background:#f8fafc;padding:10px;border-radius:8px;">🔑 Unidade: <strong>${r.unit}</strong></div>
        <div style="background:#f8fafc;padding:10px;border-radius:8px;">🪪 CPF (Login): <strong>${r.cpf}</strong></div>
        <div style="background:#f8fafc;padding:10px;border-radius:8px;">🏠 Perfil: <strong>${r.isOwner ? 'Proprietário' : 'Morador / Inquilino'}</strong></div>
        ${r.email ? `<div style="background:#f8fafc;padding:10px;border-radius:8px;">✉️ E-mail: <strong>${r.email}</strong></div>` : ''}
      </div>
      <button class="btn-solid-sm" style="background:#dc2626;width:100%;" onclick="deleteResident('${r.id}')">Excluir Morador</button>
    `
  };
  renderAll();
}
export function deleteResident(resId) {
  AppState.db.residents = (AppState.db.residents || []).filter(r => r.id !== resId);
  window.CondoData.saveDB(AppState.db);
  if (window.CondoCloud && window.CondoCloud.isCloudEnabled()) {
    syncDeleteResident(resId);
  }
  closeModal();
  showToast('Morador removido.');
}
