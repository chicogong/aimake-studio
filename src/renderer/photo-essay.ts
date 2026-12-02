// These two functions are also embedded in the static Playground. Keep them self-contained.
export function isPhotoEssay(edition: string | undefined, template: string, aspect: string) {
  return edition === 'photo-essay' && template === 'xhs-warm-magazine' && ['3:4', '1:1', '9:16'].includes(aspect);
}

export function composePhotoEssayPage(
  page: HTMLElement,
  imageSrc: string | undefined,
  imageAlt: string | undefined,
  placement?: 'background' | 'inset',
  aspect?: string,
) {
  page.classList.add('photo-essay');
  if (aspect) page.dataset.essayAspect = aspect;
  const zone = page.querySelector('.content-zone');
  const insetCover = zone?.querySelector<HTMLImageElement>('.cover-photo');
  if (zone && insetCover) {
    const copy = zone.querySelector('.cover-copy');
    if (copy) copy.replaceWith(...Array.from(copy.childNodes));
    page.classList.remove('cover-with-photo');
  }
  if (zone && (insetCover || (imageSrc && !page.querySelector('img')))) {
    const figure = document.createElement('figure');
    const image = insetCover || document.createElement('img');
    if (imageSrc) image.src = imageSrc;
    image.alt = imageAlt || '';
    figure.append(image);
    zone.append(figure);
  }
  const figure = zone?.querySelector('figure');
  if (figure) {
    figure.classList.add('essay-figure');
    if (placement === 'inset') figure.classList.add('essay-inset');
    if (imageAlt) {
      const caption = document.createElement('figcaption');
      caption.textContent = imageAlt;
      figure.append(caption);
    }
  }
  const quote = page.querySelector('.quote-box');
  if (quote) {
    const blockquote = document.createElement('blockquote');
    blockquote.className = quote.className;
    blockquote.append(...Array.from(quote.childNodes));
    quote.replaceWith(blockquote);
  }

}

export const photoEssayCss = `
.photo-essay.aimake-slide {
  --paper: #f5f3e9;
  --ink: #172d2a;
  --muted: #455f59;
  --accent: #215f55;
  --rule: #a7b6ac;
  --type: "PingFang SC", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif;
  --display: "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif;
  padding: 62px 72px 52px;
  background: var(--paper);
  color: var(--ink);
  font-family: var(--type);
  isolation: isolate;
  border: 0;
  border-radius: 0;
  box-shadow: none;
}
.photo-essay.aimake-slide::before, .photo-essay .progress-track { display: none; }
.photo-essay .top-bar, .photo-essay .footer-bar {
  position: relative;
  display: flex;
  align-items: baseline;
  gap: 32px;
  margin: 0;
  padding: 0;
  border: 0;
  font-family: var(--type);
}
.photo-essay .top-bar { border-bottom: 2px solid var(--rule); padding-bottom: 20px; }
.photo-essay .eyebrow, .photo-essay .page-index {
  color: var(--ink);
  font-size: 28px;
  font-weight: 600;
  letter-spacing: .055em;
}
.photo-essay .page-index { font-family: var(--mono); font-size: 26px; }
.photo-essay .footer-bar {
  border-top: 1px solid var(--rule);
  padding-top: 18px;
  color: var(--muted);
  font-size: 26px;
  line-height: 1.3;
  overflow-wrap: anywhere;
}
.photo-essay .footer-bar a { color: inherit; text-underline-offset: .17em; }
.photo-essay .content-zone {
  gap: calc(30px * var(--content-scale));
  justify-content: center;
  margin: 32px 0;
}
.photo-essay h1.slide-title {
  font-family: var(--display);
  font-weight: 700;
  font-size: calc(90px * var(--content-scale)) !important;
  line-height: 1.18;
  letter-spacing: -.045em;
  text-wrap: balance;
  color: var(--ink);
}
.photo-essay .slide-subtitle {
  font-family: var(--type);
  font-size: calc(42px * var(--content-scale));
  line-height: 1.5;
  color: var(--muted);
}
.photo-essay.layout-cover h1.slide-title { font-size: calc(132px * var(--content-scale)) !important; }
.photo-essay.photo-background {
  --ink: #fffdf4;
  --muted: #e2e8e3;
  --rule: rgba(255,255,255,.55);
  background-color: #132c30;
}
.photo-essay.photo-background::after {
  background: linear-gradient(180deg,rgba(8,22,27,.65),transparent 20%,transparent 49%,rgba(5,19,24,.3) 59%,rgba(5,19,24,.95));
}
.photo-essay.photo-background .content-zone { margin-bottom: 50px; }
/* Keep the title and credit above the bottom controls on a vertical social cover. */
.photo-essay.photo-background[data-essay-aspect="9:16"] { padding: 96px 80px 196px; }
.photo-essay.photo-background[data-essay-aspect="9:16"] .content-zone { margin-bottom: 72px; }
.photo-essay .essay-figure {
  order: -1;
  display: flex;
  flex-direction: column;
  flex: none;
  width: 100%;
  margin: 0 0 12px;
  border-radius: 0;
}
.photo-essay .essay-figure img {
  display: block;
  width: 100%;
  height: calc(405px * var(--content-scale));
  object-fit: cover;
  object-position: 50% 35%;
}
.photo-essay .essay-inset img { object-fit: contain; object-position: center; }
.photo-essay .essay-figure figcaption {
  margin-top: 12px;
  color: var(--muted);
  font: 25px/1.45 var(--type);
}
.photo-essay ul.bullet-list { display: flex; flex-direction: column; gap: 15px; }
.photo-essay ul.bullet-list li {
  padding: 0;
  border: 0;
  border-radius: 0;
  background: none;
  box-shadow: none;
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
  font: calc(40px * var(--content-scale))/1.5 var(--type);
  color: var(--ink);
}
.photo-essay .bullet-dot { display: none; }
.photo-essay.layout-metrics {
  --paper: #112f32;
  --ink: #f0f4de;
  --muted: #c1d4c9;
  --accent: #c3e4aa;
  --rule: #6c9189;
}
.photo-essay .metrics-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0;
  margin: 12px 0;
}
.photo-essay .metric-card {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 22px;
  border: 0;
  border-top: 2px solid var(--rule);
  border-radius: 0;
  background: transparent;
  box-shadow: none;
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
  padding: calc(20px * var(--content-scale)) 0;
}
.photo-essay .metric-label {
  font: 500 calc(42px * var(--content-scale))/1.3 var(--type);
  color: var(--muted);
}
.photo-essay .metric-val {
  font: 500 calc(116px * var(--content-scale))/1.15 Georgia, var(--display);
  color: var(--accent);
  letter-spacing: -.055em;
  font-variant-numeric: lining-nums tabular-nums;
}
.photo-essay .quote-box {
  order: -1;
  border: 0;
  border-left: 8px solid var(--accent);
  border-radius: 0;
  box-shadow: none;
  background: none;
  padding: 0 0 0 36px;
  margin: 0 0 42px;
  font: 600 calc(92px * var(--content-scale))/1.27 var(--display) !important;
  letter-spacing: -.045em;
  color: var(--accent);
  text-wrap: balance;
}
.photo-essay.layout-quote h1.slide-title { font: 650 calc(53px * var(--content-scale))/1.3 var(--type) !important; }
`;
