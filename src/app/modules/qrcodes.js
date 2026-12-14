import { renderAll } from '../render.js';
import { AppState } from '../state.js';
import { escapeAttr } from '../../utils/dom.js';
import { showToast } from '../../utils/toast.js';

export function getBaseAppUrl() {
  if (typeof window !== 'undefined' && window.location && /^https?:/.test(window.location.protocol)) {
    return `${window.location.origin}${window.location.pathname || '/'}`.replace(/\/+$/, '');
  }
  return 'https://procondominios.com.br';
}
export function buildQrDataUrl(text, cellSize = 6) {
  const value = String(text || '').trim();
  if (!value) return '';
  if (typeof window !== 'undefined' && typeof window.qrcode === 'function') {
    try {
      const qr = window.qrcode(0, 'M');
      qr.addData(value);
      qr.make();
      return qr.createDataURL(cellSize, 4);
    } catch (e) {}
  }
  const px = cellSize * 40;
  return `https://api.qrserver.com/v1/create-qr-code/?size=${px}x${px}&data=${encodeURIComponent(value)}`;
}
export function copyQrUrl(url) {
  if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(() => showToast('Link copiado!'));
  } else {
    showToast(url);
  }
}
export function downloadQrCode(url, filename = 'qrcode-procondominios.gif') {
  const dataUrl = buildQrDataUrl(url, 8);
  if (!dataUrl || typeof document === 'undefined') return;
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  a.target = '_blank';
  document.body.appendChild(a);
  a.click();
  a.remove();
  showToast('Download do QR Code iniciado!');
}
export function printQrPosterModal(title, subtitle, url) {
  const qrSrc = buildQrDataUrl(url, 8);
  const posterHtml = `
    <div style="text-align:center;padding:24px 18px;border:2px solid #0f172a;border-radius:18px;background:#ffffff;max-width:540px;margin:0 auto;">
      <div style="font-size:12px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:#2563eb;margin-bottom:6px;">ProCondominios</div>
      <h2 style="font-size:24px;font-weight:800;color:#0f172a;margin:0 0 8px;">${title}</h2>
      <p style="font-size:14px;color:#475569;margin:0 0 20px;line-height:1.5;">${subtitle}</p>
      <div style="display:inline-block;padding:16px;background:#ffffff;border:1px solid #cbd5e1;border-radius:16px;margin-bottom:18px;">
        <img src="${qrSrc}" alt="QR Code" style="width:240px;height:240px;display:block;" />
      </div>
      <div style="font-size:13px;font-weight:700;color:#0f172a;margin-bottom:4px;">Aponte a câmera do celular para acessar</div>
      <div style="font-size:11.5px;color:#64748b;word-break:break-all;">${url}</div>
    </div>
  `;
  AppState.activeModal = {
    title: `Cartaz QR Code — ${title}`,
    maximized: true,
    isStructuredPrint: true,
    headerActions: `<button class="btn-solid-sm" onclick="exportInspectionReportPDF()">🖨️ Imprimir Cartaz A4 / PDF</button>`,
    html: posterHtml
  };
  renderAll();
}
export function openPlatformQrModal(dest = 'home') {
  const baseUrl = getBaseAppUrl();
  const urls = {
    home: `${baseUrl}/`,
    planos: `${baseUrl}/?secao=planos`,
    calculadora: `${baseUrl}/?secao=calculadora`,
    signup: `${baseUrl}/?portal=admin&modo=signup`,
    resident: `${baseUrl}/?portal=resident`
  };
  const titles = {
    home: 'Acesse a Plataforma ProCondominios',
    planos: 'Conheça os Planos ProCondominios',
    calculadora: 'Simule seu Plano Ideal',
    signup: 'Crie sua Conta de Síndico',
    resident: 'Portal do Condômino'
  };
  const url = urls[dest] || urls.home;
  const title = titles[dest] || titles.home;
  const qrSrc = buildQrDataUrl(url, 7);

  AppState.activeModal = {
    title: '📲 QR Code da Plataforma',
    html: `
      <div style="text-align:center;">
        <p style="font-size:13.5px;color:#475569;margin:0 0 14px;">
          Mostre este QR Code para o novo cliente escanear com a câmera do celular e acessar direto a plataforma:
        </p>
        <div style="display:inline-block;padding:14px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:16px;margin-bottom:12px;">
          <img src="${qrSrc}" alt="QR Code ProCondominios" style="width:220px;height:220px;display:block;background:#fff;border-radius:8px;" />
        </div>
        <div style="font-size:14px;font-weight:800;color:#0f172a;margin-bottom:4px;">${title}</div>
        <div style="font-size:12px;color:#64748b;word-break:break-all;margin-bottom:16px;">${url}</div>
        <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
          <button class="btn-outline-sm" onclick="copyQrUrl('${escapeAttr(url)}')">📋 Copiar Link</button>
          <button class="btn-outline-sm" onclick="downloadQrCode('${escapeAttr(url)}', 'qrcode-procondominios.gif')">⬇️ Baixar QR Code</button>
          <button class="btn-solid-sm" onclick="printQrPosterModal('${escapeAttr(title)}', 'Aponte a câmera do seu celular para acessar a plataforma ProCondominios.', '${escapeAttr(url)}')">🖨️ Imprimir Cartaz A4</button>
        </div>
      </div>
    `
  };
  renderAll();
}
export function renderAdmQRCodes() {
  const baseUrl = getBaseAppUrl();
  const dest = AppState.qrSelectedCondo || 'home';
  const options = [
    { id: 'home', label: '🌐 Página Inicial (Novo Cliente)', title: 'Conheça a Plataforma ProCondominios', sub: 'Aponte a câmera do celular para conhecer a plataforma ProCondominios.', url: `${baseUrl}/` },
    { id: 'signup', label: '📝 Criar Conta de Síndico', title: 'Crie sua Conta no ProCondominios', sub: 'Escaneie para cadastrar sua conta de Síndico / Gestor.', url: `${baseUrl}/?portal=admin&modo=signup` },
    { id: 'planos', label: '💎 Planos e Assinatura', title: 'Planos ProCondominios', sub: 'Escaneie para ver os planos e valores da plataforma.', url: `${baseUrl}/?secao=planos` },
    { id: 'calculadora', label: '🧮 Calculadora de Plano', title: 'Calculadora de Plano Ideal', sub: 'Escaneie para simular condomínios, unidades e descontos.', url: `${baseUrl}/?secao=calculadora` },
    { id: 'resident', label: '🏠 Portal do Condômino', title: 'Portal do Condômino', sub: 'Escaneie para acessar comunicados, documentos, reservas e chamados.', url: `${baseUrl}/?portal=resident` }
  ];
  const current = options.find(o => o.id === dest) || options[0];
  const qrSrc = buildQrDataUrl(current.url, 7);

  return `
    <div class="app-card" style="max-width:680px;margin:0 auto;text-align:center;padding:28px 24px;">
      <span class="badge-blue" style="margin-bottom:8px;display:inline-block;">QR Code de Acesso à Plataforma</span>
      <h3 style="font-size:20px;font-weight:800;color:#0f172a;margin:4px 0 6px;">Direcionar Novo Cliente para a Plataforma</h3>
      <p style="font-size:13.5px;color:#475569;margin:0 0 18px;">
        Escolha o destino abaixo e mostre o QR Code na tela, baixe a imagem ou imprima o cartaz A4.
      </p>

      <div class="filter-tabs" style="justify-content:center;flex-wrap:wrap;gap:8px;margin-bottom:20px;">
        ${options.map(o => `
          <button class="filter-pill ${current.id === o.id ? 'active' : ''}" onclick="AppState.qrSelectedCondo='${o.id}'; renderAll();">${o.label}</button>
        `).join('')}
      </div>

      <div style="display:inline-block;padding:18px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:18px;margin-bottom:14px;">
        <img src="${qrSrc}" alt="${escapeAttr(current.title)}" style="width:230px;height:230px;display:block;background:#fff;border-radius:10px;padding:6px;" />
      </div>

      <div style="font-size:15px;font-weight:800;color:#0f172a;margin-bottom:4px;">${current.title}</div>
      <div style="font-size:12px;color:#64748b;word-break:break-all;margin-bottom:18px;">${current.url}</div>

      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
        <button class="btn-outline-sm" onclick="copyQrUrl('${escapeAttr(current.url)}')">📋 Copiar Link</button>
        <button class="btn-outline-sm" onclick="downloadQrCode('${escapeAttr(current.url)}', 'qrcode-procondominios-${current.id}.gif')">⬇️ Baixar QR Code</button>
        <button class="btn-solid-sm" onclick="printQrPosterModal('${escapeAttr(current.title)}', '${escapeAttr(current.sub)}', '${escapeAttr(current.url)}')">🖨️ Imprimir Cartaz A4</button>
      </div>
    </div>
  `;
}
