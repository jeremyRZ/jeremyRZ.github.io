const style = document.createElement('style');
style.textContent = `
.navbar .nav-link > span {
  text-decoration-line: underline;
  text-decoration-color: transparent;
  text-underline-offset: .35em;
}
.navbar .nav-link:focus-visible > span,
.navbar .nav-link[aria-current="page"] > span { text-decoration-color: currentColor; }
@media (hover: hover) and (pointer: fine) {
  .navbar .nav-link:hover > span { text-decoration-color: currentColor; }
  :is(.home-publications-item, .pub-list-item):hover {
    outline: 1px solid #0071e350;
    outline-offset: 4px;
    border-radius: 6px;
  }
}
@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
  .navbar .nav-link > span { transition: text-decoration-color 150ms ease-out; }
  .canvas-ui-spotlight {
    background-image: radial-gradient(190px circle at var(--spot-x) var(--spot-y), #0071e319, transparent);
  }
}


.research-canvas{position:relative;max-width:760px;margin:1.5rem auto;text-align:center}
.research-canvas img,.research-canvas canvas{display:block;width:100%;height:clamp(220px,36vw,360px);object-fit:contain}
.research-canvas.has-canvas img{position:absolute;inset:0;opacity:.14;pointer-events:none}
.research-canvas figcaption{font-size:.82rem;margin-top:.35rem}
.paper-preview{position:fixed;z-index:2147483001;width:min(440px,calc(100vw - 24px));height:min(520px,65vh);background:#fff;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 12px 36px #10243c40;overflow:hidden}

.paper-preview{display:flex;flex-direction:column}

.paper-with-thumb{position:relative;padding-inline-start:calc(var(--paper-thumb-width) + 16px)!important;min-height:calc(var(--paper-thumb-width) * 1.42 + 10px);--paper-thumb-width:64px}
.paper-thumb{position:absolute;inset-inline-start:4px;top:4px;display:block;width:var(--paper-thumb-width);line-height:0}
.home-publications-item.paper-with-thumb .paper-thumb{inset-inline-start:12px;top:14px;width:56px}
.home-publications-item.paper-with-thumb{padding-inline-start:80px!important}
.paper-thumb img{display:block;width:100%;aspect-ratio:0.707;object-fit:contain;background:#fff;border:1px solid #cbd5e1;border-radius:3px}
@media(max-width:600px){.paper-with-thumb{--paper-thumb-width:45px}.home-publications-item.paper-with-thumb{padding-inline-start:60px!important}.home-publications-item.paper-with-thumb .paper-thumb{width:40px}}
.paper-preview-bar{display:flex;align-items:center;gap:.7rem;padding:.45rem .65rem}
.paper-preview-stage{position:relative;flex:1;min-height:0;overflow:auto;background:#f1f5f9}
.paper-preview-stage canvas,.paper-preview-stage img{display:block;width:100%;height:100%;object-fit:contain}
.paper-preview-stage .paper-fallback-lens{position:absolute;width:140px;height:140px;border:2px solid #0071e3;border-radius:50%;pointer-events:none;background-repeat:no-repeat;box-shadow:0 4px 20px #10243c40}
.paper-preview-stage .paper-lens{position:absolute;inset:0;pointer-events:none}
.paper-preview-stage.is-zoomed img{width:180%;height:auto;max-width:none}

.paper-reader{padding:0;width:min(1050px,96vw);height:94vh;max-width:none;max-height:none;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#162238}
.paper-reader::backdrop{background:#15243c99}
.paper-reader[open]{display:flex;flex-direction:column}
.paper-reader header{display:flex;align-items:center;gap:1rem;padding:.65rem 1rem}
.paper-reader header strong{flex:1}
.paper-reader iframe{flex:1;width:100%;min-height:0;border:0}
.paper-reader-title{cursor:pointer}
.paper-with-thumb a[hidden]{display:none!important}
.paper-preview[hidden]{display:none}.paper-preview iframe{width:100%;height:100%;border:0}
@media(max-width:600px){.paper-preview{height:65vh}}
`;
document.head.append(style);

const hoverMotion = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
document.querySelectorAll('.wg-about, .home-publications-item, .pub-list-item').forEach(card => {
  card.addEventListener('pointermove', event => {
    if (!hoverMotion.matches || event.pointerType !== 'mouse') return;
    const bounds = card.getBoundingClientRect();
    card.style.setProperty('--spot-x', (event.clientX - bounds.left) + 'px');
    card.style.setProperty('--spot-y', (event.clientY - bounds.top) + 'px');
    card.classList.add('canvas-ui-spotlight');
  });
  card.addEventListener('pointerleave', () => card.classList.remove('canvas-ui-spotlight'));
});

const titles = document.querySelectorAll('.home-publications-item .pub-title, .pub-list-item .title-block');
if (titles.length) {
  const preview = document.createElement('div');
  preview.className = 'paper-preview'; preview.hidden = true;
  preview.setAttribute('role', 'region'); preview.setAttribute('aria-label', 'PDF preview');
  const bar = document.createElement('div');
  bar.className = 'paper-preview-bar';
  const open = document.createElement('a');
  open.textContent = 'Open full PDF';
  open.addEventListener('click', event => {
    if (!active) return;
    event.preventDefault();
    read(active, open);
  });
  const zoom = document.createElement('button');
  zoom.type = 'button';
  zoom.textContent = 'Zoom';
  zoom.setAttribute('aria-pressed', 'false');
  const stage = document.createElement('div');
  stage.className = 'paper-preview-stage';
  const image = document.createElement('img');
  image.alt = 'First page of the paper';
  const fallback = document.createElement('div');
  fallback.className = 'paper-fallback-lens';
  fallback.hidden = true;
  stage.append(image);
  stage.addEventListener('pointermove', event => {
    if (lens || !hoverMotion.matches || !image.naturalWidth || stage.classList.contains('is-zoomed')) return;
    const bounds = stage.getBoundingClientRect();
    const scale = Math.min(bounds.width / image.naturalWidth, bounds.height / image.naturalHeight);
    const width = scale * image.naturalWidth;
    const height = scale * image.naturalHeight;
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    const imageX = x - (bounds.width - width) / 2;
    const imageY = y - (bounds.height - height) / 2;
    fallback.hidden = imageX < 0 || imageX > width || imageY < 0 || imageY > height;
    if (fallback.hidden) return;
    fallback.style.left = (x - 70) + 'px';
    fallback.style.top = (y - 70) + 'px';
    fallback.style.backgroundImage = 'url("' + image.src + '")';
    fallback.style.backgroundSize = (width * 2) + 'px ' + (height * 2) + 'px';
    fallback.style.backgroundPosition = (70 - imageX * 2) + 'px ' + (70 - imageY * 2) + 'px';
  });
  stage.addEventListener('pointerleave', () => { fallback.hidden = true; });
  stage.append(fallback);
  bar.append(open, zoom);
  preview.id = 'paper-preview';
  preview.append(bar, stage);
  document.body.append(preview);
  let timer;
  let active;
  let activeTrigger;
  let previewBlockedUntil = 0;
  const reader = document.createElement('dialog');
  reader.className = 'paper-reader';
  reader.id = 'paper-reader-dialog';
  reader.setAttribute('aria-labelledby', 'paper-reader-heading');
  const toolbar = document.createElement('header');
  const readerTitle = document.createElement('strong');
  readerTitle.id = 'paper-reader-heading';
  const directLink = document.createElement('a');
  directLink.textContent = 'Open PDF';
  directLink.target = '_blank';
  directLink.rel = 'noopener';
  const dismiss = document.createElement('button');
  dismiss.type = 'button';
  dismiss.className = 'btn btn-outline-primary btn-sm';
  dismiss.textContent = 'Close';
  dismiss.autofocus = true;
  const pages = document.createElement('iframe');
  pages.title = 'Paper PDF reader';
  toolbar.append(readerTitle, directLink, dismiss);
  reader.append(toolbar, pages);
  document.body.append(reader);
  dismiss.addEventListener('click', () => reader.close());
  reader.addEventListener('close', () => {
    pages.removeAttribute('src');
    previewBlockedUntil = performance.now() + 250;
    close();
  });

  function read(title, pdf) {
    close();
    readerTitle.textContent = title.textContent.trim().replace(/\s+/g, ' ');
    directLink.href = pdf.href;
    pages.src = pdf.href + '#page=1&view=FitH';
    reader.showModal();
    close();
  }

  let lens;
  let pending;
  const source = document.createElement('canvas');
  const output = document.createElement('canvas');
  output.className = 'paper-lens';
  output.setAttribute('aria-hidden','true');
  async function mountLens() {
    if (!hoverMotion.matches || lens || pending) return;
    pending = true;
    try {
      const {createMagnify, supportsHtmlInCanvas} = await import('./canvas-Magnify.js');
      if (preview.hidden || !supportsHtmlInCanvas()) return;
      const content = document.createElement('div');
      content.style.height = '100%';
      content.append(image);
      source.append(content);
      fallback.hidden = true;
      stage.append(source, output);
      lens = createMagnify({source, content, output}, {size: 75, zoom: 2});
      if (!lens) stage.replaceChildren(image, fallback);
    } catch {
      stage.replaceChildren(image, fallback);
    } finally { pending = false; }
  }
  function removeLens() {
    lens?.destroy();
    lens = null;
    fallback.hidden = true;
    stage.replaceChildren(image, fallback);
  }
  zoom.addEventListener('click', () => {
    removeLens();
    const expanded = stage.classList.toggle('is-zoomed');
    zoom.setAttribute('aria-pressed', String(expanded));
  });
  function close() {
    clearTimeout(timer);
    preview.hidden = true;
    removeLens();
    stage.classList.remove('is-zoomed');
    zoom.setAttribute('aria-pressed', 'false');
    if (activeTrigger) activeTrigger.setAttribute('aria-expanded','false');
    active = null;
    activeTrigger = null;
  }
  function show(title, pdf, thumbnail, trigger) {
    clearTimeout(timer);
    if (reader.open || performance.now() < previewBlockedUntil || (activeTrigger === trigger && !preview.hidden)) return;
    close();
    active = title;
    activeTrigger = trigger;
    trigger.setAttribute('aria-expanded', 'true');
    open.href = pdf.href;
    image.src = thumbnail;
    preview.hidden = false;

    // Position beside the actual thumbnail, not the unrelated title.
    const rect = trigger.getBoundingClientRect();
    const width = preview.offsetWidth;
    const height = preview.offsetHeight;
    const margin = 12;
    const gap = 10;
    const availableRight = innerWidth - rect.right - margin;
    const availableLeft = rect.left - margin;
    const headerBottom = document.querySelector('.page-header .navbar')?.getBoundingClientRect().bottom || 0;
    const minTop = Math.max(margin, Math.min(100, headerBottom) + 6);
    const maxTop = Math.max(minTop, innerHeight - height - margin);
    let left;
    let top;
    if (availableRight >= width + gap) {
      left = rect.right + gap;
      top = rect.top;
    } else if (availableLeft >= width + gap) {
      left = rect.left - width - gap;
      top = rect.top;
    } else {
      // On tighter screens prefer the nearby vertical side with more room.
      left = rect.left + (rect.width - width) / 2;
      const below = innerHeight - rect.bottom - margin;
      const above = rect.top - minTop;
      top = below >= height + gap || below >= above ? rect.bottom + gap : rect.top - height - gap;
    }
    preview.style.left = Math.max(margin, Math.min(left, innerWidth - width - margin)) + 'px';
    preview.style.top = Math.max(minTop, Math.min(top, maxTop)) + 'px';
    mountLens();
  }

  function later() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!preview.matches(':hover') && !preview.contains(document.activeElement)) close();
    }, 220);
  }

  preview.addEventListener('focusin', () => clearTimeout(timer));
  preview.addEventListener('focusout', later);
  preview.addEventListener('pointerenter', () => clearTimeout(timer));
  preview.addEventListener('pointerleave', later);
  document.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });
  window.addEventListener('resize', close);
  window.addEventListener('scroll', close, {passive:true});
  titles.forEach(title => {
    const card = title.closest('.home-publications-item, .pub-list-item');
    const pdf = [...card.querySelectorAll('a[href]')].find(link =>
      link.origin === location.origin && /^\/publication\/.*\.pdf$/i.test(link.pathname));
    if (!pdf || typeof reader.showModal !== 'function') return;
    for (const link of card.querySelectorAll('a[href]')) {
      if (link === pdf || /^(www\.)?doi\.org$/.test(link.hostname)) link.hidden = true;
    }
    title.classList.add('paper-reader-title');
    title.setAttribute('role', 'button');
    title.setAttribute('aria-haspopup', 'dialog');
    title.addEventListener('click', () => read(title, pdf));
    title.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      read(title, pdf);
    });
    const thumbnail = pdf.pathname.replace(/\.pdf$/i, '.preview.jpg');
    const thumbLink = document.createElement('a');
    thumbLink.className = 'paper-thumb';
    thumbLink.href = pdf.href;
    thumbLink.target = '_blank';
    thumbLink.rel = 'noopener';
    thumbLink.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      read(title, pdf);
    });
    const thumb = document.createElement('img');
    thumb.alt = 'First page of ' + title.textContent.trim().replace(/\s+/g, ' ');
    thumb.loading = 'lazy';
    thumb.src = thumbnail;
    thumbLink.append(thumb);
    card.classList.add('paper-with-thumb');
    card.prepend(thumbLink);
    title.tabIndex = 0;
    title.setAttribute('aria-controls', reader.id);
    thumbLink.setAttribute('aria-haspopup', 'dialog');
    thumbLink.setAttribute('aria-controls', preview.id);
    thumbLink.setAttribute('aria-expanded', 'false');
    // The title and thumbnail both open the reader on activation.
    // Only the thumbnail offers a nearby first-page hover preview.
    thumbLink.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' || event.pointerType === 'pen') show(title, pdf, thumbnail, thumbLink);
    });
    thumbLink.addEventListener('pointerleave', later);
    thumbLink.addEventListener('blur', later);
  });
}
const widgets = document.querySelectorAll('[data-canvas-effect]');
if (widgets.length) {
  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      mount(target).catch(() => {});
    }
  }, {rootMargin: '120px'});
  widgets.forEach(widget => observer.observe(widget));
}

async function mount(figure) {
  const effect = figure.dataset.canvasEffect;
  const module = await import('./canvas-' + effect + '.js');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  figure.prepend(canvas);
  const instance = module['create' + effect]({canvas}, {
    src: figure.dataset.source, count: 10000, orbit: true, zoom: false,
    autoRotate: false, lineColor: '#0071e3',
  });
  if (!instance) {
    canvas.remove();
    return;
  }
  figure.classList.add('has-canvas');
}
