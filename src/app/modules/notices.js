import { syncAdminRow } from '../cloud-sync.js';
import { closeModal, renderAll } from '../render.js';
import { AppState } from '../state.js';
import { todayFormatted } from '../../utils/format.js';
import { showToast } from '../../utils/toast.js';

export function openNewNoticeModal() {
  AppState.activeModal = {
    title: 'Publicar Comunicado',
    html: `
      <div class="form-group">
        <label class="form-label">Título do Aviso</label>
        <input type="text" id="newNotTitle" class="form-control" placeholder="Ex: Manutenção programada dos elevadores" />
      </div>
      <div class="form-group">
        <label class="form-label">Categoria</label>
        <input type="text" id="newNotCat" class="form-control" placeholder="Ex: Manutenção / Assembleia / Aviso" value="Comunicado" />
      </div>
      <div class="form-group">
        <label class="form-label">Mensagem</label>
        <textarea id="newNotContent" class="form-control" placeholder="Escreva os detalhes do comunicado..."></textarea>
      </div>
      <button class="btn-primary-blue" onclick="saveNewNotice()">Publicar Comunicado</button>
    `
  };
  renderAll();
}
export function saveNewNotice() {
  const title = document.getElementById('newNotTitle').value.trim();
  const category = document.getElementById('newNotCat').value.trim() || 'Aviso';
  const content = document.getElementById('newNotContent').value.trim();
  if (!title) {
    showToast('Informe o título do comunicado.');
    return;
  }

  const newNotice = {
    id: 'not-' + Date.now(),
    title,
    dateLabel: todayFormatted(),
    category,
    content: content || title
  };
  AppState.db.notices.unshift(newNotice);
  window.CondoData.saveDB(AppState.db);
  syncAdminRow('notices', {
    id: newNotice.id,
    title: newNotice.title,
    date_label: newNotice.dateLabel,
    category: newNotice.category,
    content: newNotice.content
  });
  closeModal();
  showToast('Comunicado publicado!');
}
export function openNoticeModal(noticeId) {
  const n = AppState.db.notices.find(x => x.id === noticeId);
  if (!n) return;
  AppState.activeModal = {
    title: n.title,
    html: `
      <div style="font-size:12px;color:#2563eb;font-weight:700;margin-bottom:10px;">${n.category} · ${n.dateLabel}</div>
      <p style="font-size:14px;color:#334155;line-height:1.6;margin-bottom:18px;">${n.content}</p>
      <button class="btn-primary-blue" onclick="closeModal()">Entendi</button>
    `
  };
  renderAll();
}
