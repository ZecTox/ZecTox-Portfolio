// The /work filter and the full-page viewer on case studies

// Filter: kept in the address, so a filtered list can be shared and the back button works
const filters = [...document.querySelectorAll('.work-filter')];
if (filters.length) {
  const items = [...document.querySelectorAll('[data-types]')];
  const count = document.querySelector('[data-count]');
  const current = () => {
    const type = new URLSearchParams(location.search).get('type') ?? '';
    return filters.some((button) => button.dataset.type === type) ? type : '';
  };
  const apply = () => {
    const type = current();
    let shown = 0;
    for (const item of items) {
      item.hidden = Boolean(type) && !item.dataset.types.split(' ').includes(type);
      if (!item.hidden) shown += 1;
    }
    for (const group of document.querySelectorAll('[data-group]')) group.hidden = !group.querySelector('[data-types]:not([hidden])');
    for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.type === type));
    const name = filters.find((button) => button.dataset.type === type).firstChild.textContent.trim();
    count.textContent = type ? `Showing ${shown} of ${items.length} projects: ${name}` : `Showing all ${items.length} projects`;
  };
  for (const button of filters) {
    button.addEventListener('click', () => {
      if (button.dataset.type === current()) return;
      const url = new URL(location.href);
      if (button.dataset.type) url.searchParams.set('type', button.dataset.type);
      else url.searchParams.delete('type');
      history.pushState(null, '', url);
      apply();
      button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  }
  addEventListener('popstate', apply);
  apply();
}

// Viewer: one page and one screen size at a time
const viewer = document.querySelector('[data-viewer]');
if (viewer) {
  const list = viewer.querySelector('[data-tabs]');
  const tabs = [...list.children];
  const panels = [...viewer.querySelectorAll('.work-panel')];
  const sizes = viewer.querySelector('[data-switch]');
  let device = matchMedia('(max-width: 680px)').matches ? 'phone' : 'desktop';
  let active = Math.max(0, panels.findIndex((panel) => `#${panel.id}` === location.hash));

  const render = () => {
    panels.forEach((panel, index) => {
      panel.hidden = index !== active;
      for (const screen of panel.querySelectorAll('.work-screen')) screen.hidden = !('only' in screen.dataset) && screen.dataset.device !== device;
    });
    tabs.forEach((tab, index) => {
      tab.setAttribute('aria-selected', String(index === active));
      tab.tabIndex = index === active ? 0 : -1;
    });
    if (!sizes) return;
    sizes.hidden = panels[active].querySelectorAll('.work-screen').length < 2;
    for (const button of sizes.children) button.setAttribute('aria-pressed', String(button.dataset.show === device));
  };
  const choose = (index, focus) => {
    active = (index + tabs.length) % tabs.length;
    render();
    if (focus) tabs[active].focus({ preventScroll: true });
    tabs[active].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  if (tabs.length > 1) {
    list.setAttribute('role', 'tablist');
    list.setAttribute('aria-label', 'Pages');
    tabs.forEach((tab, index) => {
      tab.id = `tab-${panels[index].id}`;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panels[index].id);
      panels[index].setAttribute('role', 'tabpanel');
      panels[index].setAttribute('aria-labelledby', tab.id);
      tab.addEventListener('click', (event) => { event.preventDefault(); choose(index); });
      tab.addEventListener('keydown', (event) => {
        const to = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1, ' ': index }[event.key];
        if (to === undefined) return;
        event.preventDefault();
        choose(to, true);
      });
    });
  }
  sizes?.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    device = button.dataset.show;
    render();
  });
  render();
  viewer.classList.add('is-ready');

  // Enlarged view. Opening adds a history entry, so the back button closes it.
  const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="/icons.svg#${name}"></use></svg>`;
  const dialog = document.createElement('dialog');
  dialog.className = 'work-dialog';
  dialog.setAttribute('aria-labelledby', 'work-dialog-title');
  dialog.innerHTML = `<div class="work-dialog-bar"><h2 id="work-dialog-title"></h2><button type="button" data-zoom></button><button type="button" data-close aria-label="Close">${icon('close')}</button></div><div class="work-dialog-scroll" tabindex="0" role="region" aria-labelledby="work-dialog-title"></div>`;
  document.body.append(dialog);
  const title = dialog.querySelector('h2');
  const zoom = dialog.querySelector('[data-zoom]');
  const area = dialog.querySelector('.work-dialog-scroll');
  let picture;
  let fit;
  let large;
  let isLarge;
  let opener;

  const resize = () => {
    const place = area.scrollTop / (area.scrollHeight || 1);
    picture.style.width = `${isLarge ? large : fit}px`;
    zoom.innerHTML = isLarge ? `${icon('minus')} Fit` : `${icon('plus')} Zoom`;
    zoom.setAttribute('aria-label', isLarge ? 'Fit the page to the screen' : 'Zoom in');
    area.scrollTop = place * area.scrollHeight;
  };
  const measure = () => {
    const phone = opener.closest('.work-screen').dataset.device === 'phone';
    fit = Math.min(area.clientWidth, phone ? 480 : 1400);
    large = phone ? 780 : 1400;
    zoom.hidden = large < fit * 1.2;
    if (zoom.hidden) isLarge = false;
    resize();
  };
  if (history.state?.workViewer) history.replaceState(null, '');
  viewer.addEventListener('click', (event) => {
    const link = event.target.closest('[data-enlarge]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    opener = link;
    const source = link.closest('.work-screen').querySelector('img');
    title.textContent = link.dataset.title;
    picture = new Image(source.getAttribute('width'), source.getAttribute('height'));
    picture.alt = source.alt;
    picture.src = source.getAttribute('src');
    area.replaceChildren(picture);
    dialog.showModal();
    isLarge = false;
    measure();
    area.scrollTop = 0;
    area.focus();
    history.pushState({ workViewer: true }, '');
  });
  zoom.addEventListener('click', () => { isLarge = !isLarge; resize(); });
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (history.state?.workViewer) history.back();
    opener.focus({ preventScroll: true });
  });
  addEventListener('popstate', () => { if (dialog.open) dialog.close(); });
  addEventListener('resize', () => { if (dialog.open) measure(); });
}
