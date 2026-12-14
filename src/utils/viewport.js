export function syncMobileBottomNavViewport() {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const docEl = document.documentElement;
  if (!docEl || !docEl.style) return;
  const vv = window.visualViewport;
  let bottomOffset = 0;
  if (vv) {
    const layoutH = docEl.clientHeight || window.innerHeight || vv.height;
    const visibleBottom = vv.height + (vv.offsetTop || 0);
    bottomOffset = Math.max(0, Math.round(layoutH - visibleBottom));
  }
  docEl.style.setProperty('--vv-bottom-offset', `${bottomOffset}px`);
}
