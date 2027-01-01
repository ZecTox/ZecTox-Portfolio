/* Homepage: the wireframe comparison and the client quotes. */

// Drag from wireframe to finished store. The range input serves keyboards and
// screen readers; pointer events cover the whole picture, because iOS only
// lets you drag a range by its thumb.
const build = document.querySelector('[data-build]');
const range = build.querySelector('.build-range');
const setSplit = (value) => {
  const split = Math.min(100, Math.max(0, value));
  build.classList.add('is-touched');
  build.style.setProperty('--split', `${split}%`);
  range.value = String(split);
  range.setAttribute('aria-valuetext', `${100 - Math.round(split)}% finished store`);
};
const fromPointer = (event) => {
  const box = build.getBoundingClientRect();
  setSplit(((event.clientX - box.left) / box.width) * 100);
};
build.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  build.setPointerCapture(event.pointerId);
  fromPointer(event);
});
build.addEventListener('pointermove', (event) => {
  if (build.hasPointerCapture(event.pointerId)) fromPointer(event);
});
range.addEventListener('input', () => setSplit(Number(range.value)));

// Client quotes: tabs, set up here because without script they are a plain list
const words = document.querySelector('[data-words]');
if (words) {
  const names = words.querySelector('.home-words-names');
  const tabs = [...names.children];
  names.setAttribute('role', 'tablist');
  words.querySelector('ul').setAttribute('role', 'presentation');
  const show = (chosen) => {
    for (const tab of tabs) {
      const on = tab === chosen;
      tab.classList.toggle('is-on', on);
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      document.getElementById(`word-${tab.dataset.word}`).classList.toggle('is-on', on);
    }
  };
  for (const [index, tab] of tabs.entries()) {
    const panel = document.getElementById(`word-${tab.dataset.word}`);
    tab.id = `name-${tab.dataset.word}`;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    tab.addEventListener('click', () => show(tab));
    tab.addEventListener('keydown', (event) => {
      const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: -1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      const target = tabs.at(next % tabs.length);
      show(target);
      target.focus();
    });
  }
  show(tabs[0]);
}
