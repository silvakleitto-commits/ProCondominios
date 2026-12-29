import { syncAdminRow, syncDeleteAdminRow } from '../cloud-sync.js';
import { formatPlanLimitError, getAdminPlanLimits } from './billing.js';
import { getRealResidents } from '../permissions.js';
import { renderCondoDashboard } from './dashboard.js';
import { closeModal, renderAll } from '../render.js';
import { AppState } from '../state.js';
import { todayFormatted } from '../../utils/format.js';
import { Icons } from '../../utils/icons.js';
import { showToast } from '../../utils/toast.js';

export function renderAdmCondominios() {
  if (AppState.selectedCondoId) {
    const selectedCondo = (AppState.db.condos || []).find(c => c.id === AppState.selectedCondoId);
    if (selectedCondo) return renderCondoDashboard(selectedCondo);
    AppState.selectedCondoId = null;
  }

  const activeCount = AppState.db.condos.filter(c => c.status === 'Ativo').length;
  const inactiveCount = AppState.db.condos.filter(c => c.status !== 'Ativo').length;
  const condos = AppState.db.condos.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(AppState.condosSearch.toLowerCase()) ||
                          c.city.toLowerCase().includes(AppState.condosSearch.toLowerCase());
    if (!matchesSearch) return false;
    if (AppState.condosTab === 'Inativos') return c.status !== 'Ativo';
    return c.status === 'Ativo';
  });

  return `
    <div class="section-header-row">
      <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;flex:1;">
        <input
          id="condosSearchInput"
          type="text"
          class="form-control"
          style="max-width:340px;"
          placeholder="🔍 Buscar condomínio ou cidade..."
          value="${AppState.condosSearch}"
          oninput="AppState.condosSearch = this.value; renderAll();"
        />
        <div class="filter-tabs" style="margin-bottom:0;">
          <button class="filter-pill ${AppState.condosTab === 'Ativos' ? 'active' : ''}" onclick="AppState.condosTab='Ativos'; renderAll();">
            Ativos (${activeCount})
          </button>
          <button class="filter-pill ${AppState.condosTab === 'Inativos' ? 'active' : ''}" onclick="AppState.condosTab='Inativos'; renderAll();">
            Inativos (${inactiveCount})
          </button>
        </div>
      </div>

      <button class="btn-solid-sm" onclick="openNewCondoModal()">+ Novo Condomínio</button>
    </div>

    ${condos.length === 0 ? `
      <div class="empty-state-box">
        <div class="empty-icon">🏢</div>
        <h4>Nenhum condomínio cadastrado</h4>
        <p>Cadastre os prédios e condomínios administrados para gerenciar unidades e vistorias.</p>
        <button class="btn-solid-sm" onclick="openNewCondoModal()">+ Cadastrar Primeiro Condomínio</button>
      </div>
    ` : `
      <div class="cards-grid-list">
        ${condos.map(c => `
          <div class="app-card clickable" onclick="openCondoDashboard('${c.id}')">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
              <div style="display:flex;align-items:center;gap:14px;">
                <div class="shortcut-icon blue" style="flex-shrink:0;">${Icons.building}</div>
                <div>
                  <h4 style="font-size:15px;font-weight:700;color:#0f172a;">${c.name}</h4>
                  <p style="font-size:12.5px;color:#64748b;">${c.city}</p>
                  <p style="font-size:12.5px;font-weight:600;color:#334155;margin-top:3px;">${c.units} ${Number(c.units) === 1 ? 'unidade' : 'unidades'} · Síndico: ${c.syndic}</p>
                </div>
              </div>
              <span class="status-badge ${c.status === 'Ativo' ? 'paid' : 'open'}">${c.status}</span>
            </div>
          </div>
        `).join('')}
      </div>
    `}
  `;
}
export function exportCondoFullReport(condoId) {
  const c = (AppState.db.condos || []).find(x => x.id === condoId);
  if (!c) return;
  const condoNameLower = String(c.name || '').trim().toLowerCase();
  const residents = getRealResidents().filter(r =>
    r.condoId === c.id || String(r.condoName || '').trim().toLowerCase() === condoNameLower
  );
  const inspections = (AppState.db.inspections || []).filter(i =>
    String(i.condoName || '').trim().toLowerCase() === condoNameLower
  );
  const pendings = (AppState.db.pendings || []).filter(p =>
    String(p.condoName || '').trim().toLowerCase() === condoNameLower
  );
  const tickets = (AppState.db.tickets || []).filter(t =>
    String(t.condoName || '').trim().toLowerCase() === condoNameLower
  );
  const spaces = (AppState.db.spaces || []).filter(sp => {
    const spCondo = String(sp.condoName || '').trim().toLowerCase();
    return !spCondo || spCondo === 'todos' || spCondo === condoNameLower;
  });

  AppState.activeModal = {
    title: `Relatório Completo — ${c.name}`,
    maximized: true,
    headerActions: `
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn-outline-sm" onclick="downloadCondoReportXLSX('${c.id}')">📊 Baixar Excel (.xlsx)</button>
        <button class="btn-solid-sm" onclick="exportInspectionReportPDF()">🖨️ Imprimir / Salvar PDF</button>
      </div>
    `,
    html: `
      <div style="font-size:13px;color:#334155;line-height:1.6;">
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;margin-bottom:14px;">
          <div style="font-size:16px;font-weight:800;color:#0f172a;margin-bottom:4px;">🏢 ${c.name} (${c.status})</div>
          <div>📍 ${c.address || '-'} · ${c.city || '-'}</div>
          <div>👤 Síndico: <strong>${c.syndic || '-'}</strong> · 🔑 Unidades: <strong>${c.units || 0}</strong> · 📊 Conformidade: <strong>${c.conformity ?? 100}%</strong></div>
          <div style="margin-top:6px;font-size:12px;color:#64748b;">Gerado em ${todayFormatted()}</div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-bottom:16px;">
          <div style="background:#eff6ff;padding:10px;border-radius:8px;text-align:center;"><div style="font-size:11px;color:#1d4ed8;font-weight:700;">MORADORES</div><div style="font-size:20px;font-weight:800;color:#0f172a;">${residents.length}</div></div>
          <div style="background:#f0fdf4;padding:10px;border-radius:8px;text-align:center;"><div style="font-size:11px;color:#15803d;font-weight:700;">ÁREAS COMUNS</div><div style="font-size:20px;font-weight:800;color:#0f172a;">${spaces.length}</div></div>
          <div style="background:#fefce8;padding:10px;border-radius:8px;text-align:center;"><div style="font-size:11px;color:#a16207;font-weight:700;">PENDÊNCIAS</div><div style="font-size:20px;font-weight:800;color:#0f172a;">${pendings.length}</div></div>
          <div style="background:#fdf2f8;padding:10px;border-radius:8px;text-align:center;"><div style="font-size:11px;color:#be185d;font-weight:700;">CHAMADOS</div><div style="font-size:20px;font-weight:800;color:#0f172a;">${tickets.length}</div></div>
          <div style="background:#f1f5f9;padding:10px;border-radius:8px;text-align:center;"><div style="font-size:11px;color:#334155;font-weight:700;">VISTORIAS</div><div style="font-size:20px;font-weight:800;color:#0f172a;">${inspections.length}</div></div>
        </div>

        <h4 style="font-size:14px;font-weight:800;margin:12px 0 6px;">👥 Moradores (${residents.length})</h4>
        ${residents.length === 0 ? '<p style="color:#64748b;">Nenhum morador cadastrado.</p>' : `
          <ul style="margin:0 0 12px 18px;padding:0;">
            ${residents.map(r => `<li><strong>${r.fullName}</strong> — Unidade ${r.unit || '-'} · CPF: ${r.cpf || '-'}</li>`).join('')}
          </ul>
        `}

        <h4 style="font-size:14px;font-weight:800;margin:12px 0 6px;">⚠️ Pendências (${pendings.length})</h4>
        ${pendings.length === 0 ? '<p style="color:#64748b;">Nenhuma pendência registrada.</p>' : `
          <ul style="margin:0 0 12px 18px;padding:0;">
            ${pendings.map(p => `<li><strong>${p.title}</strong> (${p.priority} · ${p.status}) — ${p.subtitle}</li>`).join('')}
          </ul>
        `}

        <h4 style="font-size:14px;font-weight:800;margin:12px 0 6px;">🔧 Chamados (${tickets.length})</h4>
        ${tickets.length === 0 ? '<p style="color:#64748b;">Nenhum chamado registrado.</p>' : `
          <ul style="margin:0 0 12px 18px;padding:0;">
            ${tickets.map(t => `<li><strong>${t.title}</strong> (${t.status}) — Unidade ${t.unit || '-'} · ${t.date}</li>`).join('')}
          </ul>
        `}

        <h4 style="font-size:14px;font-weight:800;margin:12px 0 6px;">📋 Vistorias (${inspections.length})</h4>
        ${inspections.length === 0 ? '<p style="color:#64748b;">Nenhuma vistoria registrada.</p>' : `
          <ul style="margin:0 0 12px 18px;padding:0;">
            ${inspections.map(i => `<li><strong>${i.type || 'Vistoria'}</strong> (${i.status}) — ${i.date} · ${i.inspector || '-'}</li>`).join('')}
          </ul>
        `}

        <h4 style="font-size:14px;font-weight:800;margin:12px 0 6px;">📅 Áreas Comuns (${spaces.length})</h4>
        ${spaces.length === 0 ? '<p style="color:#64748b;">Nenhuma área comum cadastrada.</p>' : `
          <ul style="margin:0 0 12px 18px;padding:0;">
            ${spaces.map(s => `<li><strong>${s.name}</strong> — ${s.subtitle || ''} · Taxa: ${s.fee || 'Gratuito'} · ${(s.reservations || []).length} reserva(s)</li>`).join('')}
          </ul>
        `}
      </div>
    `
  };
  renderAll();
}
export function downloadCondoReportXLSX(condoId) {
  if (!window.XLSX) {
    showToast('Biblioteca Excel não carregada. Use Imprimir / PDF.');
    return;
  }
  const c = (AppState.db.condos || []).find(x => x.id === condoId);
  if (!c) return;
  const condoNameLower = String(c.name || '').trim().toLowerCase();
  const residents = getRealResidents().filter(r =>
    r.condoId === c.id || String(r.condoName || '').trim().toLowerCase() === condoNameLower
  );
  const inspections = (AppState.db.inspections || []).filter(i =>
    String(i.condoName || '').trim().toLowerCase() === condoNameLower
  );
  const pendings = (AppState.db.pendings || []).filter(p =>
    String(p.condoName || '').trim().toLowerCase() === condoNameLower
  );
  const tickets = (AppState.db.tickets || []).filter(t =>
    String(t.condoName || '').trim().toLowerCase() === condoNameLower
  );
  const spaces = (AppState.db.spaces || []).filter(sp => {
    const spCondo = String(sp.condoName || '').trim().toLowerCase();
    return !spCondo || spCondo === 'todos' || spCondo === condoNameLower;
  });

  const wb = window.XLSX.utils.book_new();
  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet([{
    Condominio: c.name,
    Cidade: c.city || '',
    Endereco: c.address || '',
    Sindico: c.syndic || '',
    Status: c.status,
    Unidades: c.units || 0,
    Moradores: residents.length,
    AreasComuns: spaces.length,
    Pendencias: pendings.length,
    Chamados: tickets.length,
    Vistorias: inspections.length,
    Conformidade: `${c.conformity ?? 100}%`
  }]), 'Resumo');

  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(
    residents.map(r => ({ Nome: r.fullName, Unidade: r.unit, CPF: r.cpf, Email: r.email || '' }))
  ), 'Moradores');

  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(
    pendings.map(p => ({ Titulo: p.title, Descricao: p.subtitle, Prioridade: p.priority, Status: p.status, Origem: p.origin, Data: p.date }))
  ), 'Pendencias');

  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(
    tickets.map(t => ({ Titulo: t.title, Unidade: t.unit, Morador: t.author, Status: t.status, Prioridade: t.priority, Data: t.date }))
  ), 'Chamados');

  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(
    inspections.map(i => ({ Tipo: i.type, Data: i.date, Hora: i.time || '', Status: i.status, Vistoriador: i.inspector || '' }))
  ), 'Vistorias');

  const safeName = String(c.name || 'condominio').replace(/[^a-zA-Z0-9_-]+/g, '_');
  window.XLSX.writeFile(wb, `Relatorio_${safeName}.xlsx`);
  showToast('Relatório Excel baixado!');
}
export function openCondoDetailModal(condoId) {
  const c = AppState.db.condos.find(x => x.id === condoId);
  if (!c) return;
  const condoResCount = getRealResidents().filter(r => r.condoId === c.id || r.condoName === c.name).length;
  AppState.activeModal = {
    title: c.name,
    html: `
      <p style="font-size:13px;color:#475569;margin-bottom:12px;">📍 ${c.address}</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px;font-size:13px;">
        <div style="background:#f8fafc;padding:10px;border-radius:8px;">Unidades: <strong>${c.units}</strong></div>
        <div style="background:#f8fafc;padding:10px;border-radius:8px;">Síndico: <strong>${c.syndic}</strong></div>
        <div style="background:#f8fafc;padding:10px;border-radius:8px;">Moradores: <strong>${condoResCount}</strong></div>
        <div style="background:#f8fafc;padding:10px;border-radius:8px;">Status: <strong>${c.status}</strong></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">
        <button class="btn-solid-sm" onclick="closeModal(); openNewResidentModal('${c.id}');">👥 + Morador</button>
        <button class="btn-outline-sm" onclick="closeModal(); openNewInspectionModal('${c.name}');">📋 Agendar Vistoria</button>
      </div>
      <button class="btn-solid-sm" style="background:#dc2626;width:100%;" onclick="deleteCondo('${c.id}')">Excluir Condomínio</button>
    `
  };
  renderAll();
}
export function deleteCondo(condoId) {
  if (AppState.selectedCondoId === condoId) AppState.selectedCondoId = null;
  AppState.db.condos = AppState.db.condos.filter(c => c.id !== condoId);
  AppState.db.residents = (AppState.db.residents || []).filter(r => r.condoId !== condoId);
  window.CondoData.saveDB(AppState.db);
  syncDeleteAdminRow('condos', condoId);
  closeModal();
  showToast('Condomínio removido.');
}
export function openNewCondoModal() {
  AppState.activeModal = {
    title: 'Cadastrar Condomínio',
    html: `
      <div class="form-group">
        <label class="form-label">Nome do Condomínio</label>
        <input type="text" id="newCondoName" class="form-control" placeholder="Ex: Ed. Solar das Flores" />
      </div>
      <div class="form-group">
        <label class="form-label">Cidade / Endereço</label>
        <input type="text" id="newCondoCity" class="form-control" placeholder="Ex: São Paulo - SP" />
      </div>
      <div class="form-group">
        <label class="form-label">Quantidade de Unidades</label>
        <input type="number" id="newCondoUnits" class="form-control" placeholder="Ex: 120" />
      </div>
      <div class="form-group">
        <label class="form-label">Síndico / Responsável</label>
        <input type="text" id="newCondoSyndic" class="form-control" placeholder="Nome do síndico" />
      </div>
      <button class="btn-primary-blue" onclick="saveNewCondo()">Salvar Condomínio</button>
    `
  };
  renderAll();
}
export async function saveNewCondo() {
  const limits = getAdminPlanLimits();
  if (Number.isFinite(limits.maxCondos) && (AppState.db.condos || []).length >= limits.maxCondos) {
    showToast(`Limite do plano ${limits.name} atingido (${limits.maxCondos} condomínios). Faça upgrade para adicionar mais.`);
    return;
  }
  const name = document.getElementById('newCondoName').value.trim();
  const city = document.getElementById('newCondoCity').value.trim() || 'Não informado';
  const units = parseInt(document.getElementById('newCondoUnits').value, 10) || 0;
  const syndic = document.getElementById('newCondoSyndic').value.trim() || 'Administração';
  if (!name) {
    showToast('Informe o nome do condomínio.');
    return;
  }

  const newCondo = {
    id: 'condo-' + Date.now(),
    name,
    city,
    address: city,
    units,
    status: 'Ativo',
    syndic,
    conformity: 100
  };
  AppState.db.condos.unshift(newCondo);
  const cloudRes = await syncAdminRow('condos', {
    id: newCondo.id,
    name: newCondo.name,
    city: newCondo.city,
    address: newCondo.address,
    units: newCondo.units,
    syndic: newCondo.syndic,
    status: newCondo.status,
    conformity: newCondo.conformity
  });
  if (cloudRes && cloudRes.ok === false) {
    AppState.db.condos = AppState.db.condos.filter(c => c.id !== newCondo.id);
    window.CondoData.saveDB(AppState.db);
    showToast(formatPlanLimitError(cloudRes.error, 'Não foi possível salvar o condomínio.'));
    renderAll();
    return;
  }
  window.CondoData.saveDB(AppState.db);
  closeModal();
  showToast(`Condomínio "${name}" cadastrado!`);
}
