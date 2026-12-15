export function renderModal(modalObj) {
  const sheetStyle = modalObj.maximized
    ? 'max-width:96vw;width:96vw;height:90vh;max-height:90vh;display:flex;flex-direction:column;'
    : '';
  return `
    <div class="modal-backdrop" ${modalObj.noClose ? '' : 'onclick="if(event.target===this) closeModal()"'}>
      <div class="modal-sheet" style="${sheetStyle}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:16px;">
          <h3 style="font-size:17px;font-weight:800;color:#0f172a;margin:0;">${modalObj.title}</h3>
          <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
            ${modalObj.headerActions || ''}
            ${modalObj.noClose ? '' : '<button class="back-icon-btn" onclick="closeModal()">✕</button>'}
          </div>
        </div>
        ${modalObj.html}
      </div>
    </div>
  `;
}
