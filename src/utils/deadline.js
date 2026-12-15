export function getTicketDeadlineInfo(t) {
  let deadline = t?.deadline || '';
  let extendedText = t?.extendedText || '';
  const hist = Array.isArray(t?.history) ? t.history : [];
  hist.forEach(h => {
    const txt = String(h?.text || '');
    const mDl = txt.match(/Prazo definido:\s*([^.]+)/i);
    if (mDl) deadline = mDl[1].trim();
    const mExt = txt.match(/(Prazo prorrogado em\s+[^.]+)/i);
    if (mExt) extendedText = mExt[1].trim();
  });
  return { deadline, extendedText };
}
