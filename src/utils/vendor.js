/**
 * Carregamento sob demanda de bibliotecas de terceiros (CDN) usadas apenas pelo sistema logado.
 * Evita que visitantes da Landing Page baixem XLSX e QRCode.
 */
const loaded = new Map();

export function loadScript(url) {
  if (loaded.has(url)) return loaded.get(url);
  const p = new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.src = url;
    el.async = true;
    el.onload = () => resolve();
    el.onerror = () => {
      loaded.delete(url);
      reject(new Error('Falha ao carregar ' + url));
    };
    document.head.appendChild(el);
  });
  loaded.set(url, p);
  return p;
}

export const VENDOR_URLS = {
  xlsx: 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',
  qrcode: 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js'
};
