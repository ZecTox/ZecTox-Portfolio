/* Articles: contents, offer position, copy buttons. Guides list: search and topics. */
const article = document.querySelector('[data-article]');
const guides = document.querySelector('[data-guides]');
if (article) setUpArticle(article);
if (guides) setUpGuides(guides);

function setUpArticle(root) {
  const wide = matchMedia('(min-width: 1000px)');
  const toc = root.querySelector('.toc');
  const side = root.querySelector('.article-side');
  const prose = root.querySelector('.prose');
  const offer = root.querySelector('.article-offer');
  const sections = prose ? [...prose.querySelectorAll(':scope > h2')] : [];

  // Desktop: contents open and offer beside the text. Phone: contents closed, offer after the second section.
  const arrange = () => {
    if (toc) {
      toc.open = wide.matches;
      toc.dataset.ready = '';
    }
    if (!offer || !prose) return;
    const before = sections[2] ?? prose.querySelector(':scope > .article-end');
    if (wide.matches || !before) side.append(offer);
    else before.before(offer);
  };
  arrange();
  wide.addEventListener('change', arrange);
  toc?.addEventListener('click', (event) => {
    if (event.target.closest('a') && !wide.matches) toc.open = false;
  });

  // Mark the section being read
  const links = new Map([...(toc?.querySelectorAll('a[href^="#"]') ?? [])].map((a) => [a.hash.slice(1), a]));
  const marked = sections.filter((h) => links.has(h.id));
  let current;
  let waiting = false;
  const mark = () => {
    waiting = false;
    const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    const passed = marked.filter((h) => h.getBoundingClientRect().top < 160);
    const link = links.get((atEnd ? marked : passed).at(-1)?.id);
    if (link === current) return;
    current?.removeAttribute('aria-current');
    link?.setAttribute('aria-current', 'true');
    current = link;
    if (link && wide.matches) {
      const box = side.getBoundingClientRect();
      const item = link.getBoundingClientRect();
      if (item.top < box.top || item.bottom > box.bottom) side.scrollTop += item.top - box.top - box.height / 2;
    }
  };
  if (marked.length) {
    addEventListener('scroll', () => {
      if (waiting) return;
      waiting = true;
      requestAnimationFrame(mark);
    }, { passive: true });
    mark();
  }

  // Copy buttons; main.js does the copying
  root.querySelectorAll('.code').forEach((box, i) => {
    const code = box.querySelector('code');
    const pre = box.querySelector('pre');
    if (!code || !pre) return;
    code.id ||= `code-${i + 1}`;
    pre.tabIndex = 0;
    pre.setAttribute('role', 'region');
    pre.setAttribute('aria-label', `${box.dataset.lang ?? 'Code'} example ${[...document.querySelectorAll('.code')].indexOf(box) + 1}`);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'code-copy';
    button.dataset.copyFrom = `#${code.id}`;
    button.innerHTML = '<svg class="icon" aria-hidden="true"><use href="/icons.svg#copy"></use></svg><span data-copy-label aria-live="polite">Copy code</span>';
    box.prepend(button);
  });
}

function setUpGuides(root) {
  const form = root.querySelector('[data-guides-search]');
  const input = form.elements.q;
  const status = root.querySelector('[data-guides-status]');
  const empty = root.querySelector('[data-guides-empty]');
  const emptyTitle = root.querySelector('[data-guides-empty-title]');
  const topics = [...root.querySelectorAll('[data-topic]')];
  const names = new Map(topics.map((a) => [a.dataset.topic, a.textContent.trim()]));
  const plain = (text) => text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const groups = [...root.querySelectorAll('[data-group]')].map((element) => ({
    element,
    topic: element.dataset.group,
    rows: [...element.querySelectorAll('li')].map((row) => ({
      row,
      text: ` ${plain(`${row.textContent} ${row.dataset.words ?? ''} ${names.get(element.dataset.group) ?? ''}`)}`,
    })),
  }));
  const state = { q: '', topic: '' };

  const url = (q, topic) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (topic) params.set('topic', topic);
    return location.pathname + (params.size ? `?${params}` : '');
  };

  const show = () => {
    // Every word must start a word somewhere in the row; a plural also finds its singular
    const words = plain(state.q).split(' ').filter(Boolean);
    const found = (text, word) => text.includes(` ${word}`) || (word.length > 3 && word.endsWith('s') && text.includes(` ${word.slice(0, -1)}`));
    let count = 0;
    for (const { element, topic, rows } of groups) {
      let shown = 0;
      for (const { row, text } of rows) {
        row.hidden = Boolean(state.topic && state.topic !== topic) || !words.every((word) => found(text, word));
        if (!row.hidden) shown += 1;
      }
      element.hidden = shown === 0;
      count += shown;
    }
    for (const link of topics) {
      const active = link.dataset.topic === state.topic;
      if (active) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
      link.href = url(state.q, link.dataset.topic);
    }
    const about = (state.q ? ` for “${state.q}”` : '') + (state.topic ? ` in ${names.get(state.topic)}` : '');
    status.textContent = `${count} ${count === 1 ? 'guide' : 'guides'}${about}`;
    empty.hidden = count > 0;
    emptyTitle.textContent = `No guides found${about}`;
  };

  const read = () => {
    const params = new URLSearchParams(location.search);
    state.q = (params.get('q') ?? '').trim();
    state.topic = names.has(params.get('topic') ?? '') ? params.get('topic') ?? '' : '';
    input.value = state.q;
    show();
  };

  let timer;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      state.q = input.value.trim();
      history.replaceState(null, '', url(state.q, state.topic));
      show();
    }, 150);
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearTimeout(timer);
    state.q = input.value.trim();
    history.replaceState(null, '', url(state.q, state.topic));
    show();
    input.blur(); // closes the phone keyboard so the results are visible
  });
  root.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    const link = event.target.closest('[data-topic], [data-guides-reset]');
    if (!link) return;
    event.preventDefault();
    if ('guidesReset' in link.dataset) {
      Object.assign(state, { q: '', topic: '' });
      input.value = '';
      input.focus();
    } else state.topic = link.dataset.topic;
    history.pushState(null, '', url(state.q, state.topic));
    show();
  });
  addEventListener('popstate', read);
  read();
}
