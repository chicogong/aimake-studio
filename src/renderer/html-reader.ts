// The standalone HTML reader uses the same fixed artboards as PNG and print.
export const readerViewport = '<meta name="viewport" content="width=device-width, initial-scale=1">';
export const readerCss = `
@media screen {
  html, body { width: 100%; height: auto !important; background: #e4e7e0 !important; }
  body { margin: 0; padding: 12px 0 !important; min-height: 100vh; justify-content: flex-start !important; overflow: visible !important; }
  #aimake-deck-root { gap: 24px !important; zoom: var(--reader-scale, 1) !important; }
}
@media print {
  body { margin: 0; padding: 0; }
  #aimake-deck-root { gap: 0; zoom: 1 !important; }
  .aimake-slide { break-inside: avoid; break-after: page; box-shadow: none; print-color-adjust: exact; }
  .aimake-slide:last-child { break-after: auto; }
}`;

export const readerScript = `
function fitReader() {
  const slide = document.querySelector('.aimake-slide');
  if (!slide || !slide.offsetWidth) return;
  const scale = Math.min(1, (document.documentElement.clientWidth - 24) / slide.offsetWidth);
  document.documentElement.style.setProperty('--reader-scale', String(scale));
}
window.addEventListener('DOMContentLoaded', fitReader);
window.addEventListener('resize', fitReader);`;
