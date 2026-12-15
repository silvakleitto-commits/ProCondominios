import { closeModal, renderAll } from '../render.js';
import { AppState } from '../state.js';
import { escapeAttr } from '../../utils/dom.js';
import { formatWhatsAppPhone } from '../../utils/format.js';
import { showToast } from '../../utils/toast.js';

export function renderAdmEmergencia() {
  const condos = AppState.db.condos || [];
  const allContacts = AppState.db.emergencyContacts || [];
  const selectedCondo = AppState.admEmergenciaCondoFilter || 'Todos';
  const contacts = allContacts.filter(c => {
    if (selectedCondo === 'Todos') return true;
    const cCondo = String(c.condoName || '').trim().toLowerCase();
    return !cCondo || cCondo === 'todos' || cCondo === selectedCondo.trim().toLowerCase();
  });

  return `
    <div class="section-header-row" style="flex-wrap:wrap;gap:10px;">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
        <label style="font-size:13px;font-weight:700;color:#475569;">Condomínio:</label>
        <select class="form-control" style="max-width:260px;" onchange="AppState.admEmergenciaCondoFilter=this.value; renderAll();">
          <option value="Todos" ${selectedCondo === 'Todos' ? 'selected' : ''}>Todos os condomínios (${allContacts.length})</option>
          ${condos.map(c => `<option value="${escapeAttr(c.name)}" ${selectedCondo === c.name ? 'selected' : ''}>${c.name}</option>`).join('')}
        </select>
      </div>
      <button class="btn-solid-sm" onclick="openNewEmergencyContactModal()">+ Novo Contato de Emergência</button>
    </div>

    ${contacts.length === 0 ? `
      <div class="empty-state-box">
        <div class="empty-icon">📞</div>
        <h4>Nenhum contato de emergência cadastrado</h4>
        <p>Cadastre eletricistas, encanadores, técnicos de elevador ou portarias 24h para direcionar pendências via WhatsApp.</p>
        <button class="btn-solid-sm" onclick="openNewEmergencyContactModal()">+ Cadastrar Primeiro Contato</button>
      </div>
    ` : `
      <div class="cards-grid-list">
        ${contacts.map(c => {
          const waPhone = formatWhatsAppPhone(c.phone);
          return `
            <div class="app-card">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
                <div>
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    <h4 style="font-size:15px;font-weight:700;color:#0f172a;">📞 ${c.name}</h4>
                    <span class="status-badge info">${c.category || 'Geral'}</span>
                  </div>
                  <p style="font-size:13px;color:#15803d;font-weight:700;margin-top:6px;">WhatsApp: ${c.phone}</p>
                  <p style="font-size:12px;color:#64748b;margin-top:4px;">🏢 ${c.condoName || 'Todos os condomínios'}${c.notes ? ` · ${c.notes}` : ''}</p>
                </div>
                <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px;">
                  ${waPhone ? `<a href="https://wa.me/${waPhone}" target="_blank" rel="noopener" class="btn-solid-sm" style="background:#16a34a;text-decoration:none;">📲 Abrir WhatsApp</a>` : ''}
                  <div style="display:flex;gap:6px;">
                    <button class="btn-outline-sm" style="padding:4px 8px;font-size:11.5px;" onclick="openNewEmergencyContactModal('${c.id}')">✏️ Editar</button>
                    <button class="btn-outline-sm" style="padding:4px 8px;font-size:11.5px;color:#dc2626;border-color:#fecaca;" onclick="deleteEmergencyContact('${c.id}')">🗑️</button>
                  </div>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}
export function openNewEmergencyContactModal(editId = '') {
  const condos = AppState.db.condos || [];
  const existing = editId ? (AppState.db.emergencyContacts || []).find(c => c.id === editId) : null;
  const defaultCondo = existing ? existing.condoName : (AppState.admEmergenciaCondoFilter !== 'Todos' ? AppState.admEmergenciaCondoFilter : 'Todos');
  const categories = ['Elétrica', 'Hidráulica', 'Elevador', 'Serralheria / Portão', 'Incêndio / Bombeiros', 'Limpeza', 'Geral'];

  AppState.activeModal = {
    title: existing ? `Editar Contato — ${existing.name}` : 'Novo Contato de Emergência',
    html: `
      <div class="form-group">
        <label class="form-label">Nome / Empresa</label>
        <input type="text" id="emgNameInput" class="form-control" value="${escapeAttr(existing?.name || '')}" placeholder="Ex: João Eletricista 24h" />
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div class="form-group">
          <label class="form-label">Especialidade / Categoria</label>
          <select id="emgCatInput" class="form-control">
            ${categories.map(cat => `<option value="${cat}" ${existing?.category === cat ? 'selected' : ''}>${cat}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">WhatsApp / Telefone (com DDD)</label>
          <input type="text" id="emgPhoneInput" class="form-control" value="${escapeAttr(existing?.phone || '')}" placeholder="Ex: (55) 99999-9999" />
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Condomínio Atendido</label>
        <select id="emgCondoInput" class="form-control">
          <option value="Todos" ${!defaultCondo || defaultCondo === 'Todos' ? 'selected' : ''}>Todos os condomínios</option>
          ${condos.map(c => `<option value="${escapeAttr(c.name)}" ${c.name === defaultCondo ? 'selected' : ''}>${c.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Observações (opcional)</label>
        <input type="text" id="emgNotesInput" class="form-control" value="${escapeAttr(existing?.notes || '')}" placeholder="Ex: Plantão 24h, atendimento urgente" />
      </div>
      <div style="display:flex;gap:10px;justify-content:flex-end;">
        <button class="btn-outline-sm" onclick="closeModal()">Cancelar</button>
        <button class="btn-primary-blue" style="width:auto;" onclick="saveEmergencyContact('${existing ? existing.id : ''}')">💾 Salvar Contato</button>
      </div>
    `
  };
  renderAll();
}
export function saveEmergencyContact(editId = '') {
  const name = document.getElementById('emgNameInput')?.value.trim() || '';
  const phone = document.getElementById('emgPhoneInput')?.value.trim() || '';
  const category = document.getElementById('emgCatInput')?.value || 'Geral';
  const condoName = document.getElementById('emgCondoInput')?.value || 'Todos';
  const notes = document.getElementById('emgNotesInput')?.value.trim() || '';

  if (!name || !phone) {
    showToast('Informe o nome e o telefone/WhatsApp do contato.');
    return;
  }
  if (!Array.isArray(AppState.db.emergencyContacts)) AppState.db.emergencyContacts = [];

  if (editId) {
    const idx = AppState.db.emergencyContacts.findIndex(c => c.id === editId);
    if (idx >= 0) {
      AppState.db.emergencyContacts[idx] = { ...AppState.db.emergencyContacts[idx], name, phone, category, condoName, notes };
    }
  } else {
    AppState.db.emergencyContacts.unshift({
      id: 'emg-' + Date.now(),
      name,
      phone,
      category,
      condoName,
      notes
    });
  }

  window.CondoData.saveDB(AppState.db);
  closeModal();
  showToast(editId ? 'Contato de emergência atualizado!' : 'Contato de emergência cadastrado!');
}
export function deleteEmergencyContact(contactId) {
  AppState.db.emergencyContacts = (AppState.db.emergencyContacts || []).filter(c => c.id !== contactId);
  window.CondoData.saveDB(AppState.db);
  showToast('Contato removido.');
  renderAll();
}
export function getAvailableEmergencyContactsForCondo(condoName) {
  const all = AppState.db.emergencyContacts || [];
  const target = String(condoName || '').trim().toLowerCase();
  const filtered = all.filter(c => {
    const cCondo = String(c.condoName || '').trim().toLowerCase();
    return !cCondo || cCondo === 'todos' || cCondo === target;
  });
  return filtered.length > 0 ? filtered : all;
}
