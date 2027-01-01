/*
 * Cost estimator: new sections x a guide price for one section. USD follows
 * published freelance listings; INR is Tejas's own guide for clients in India.
 * Nothing is sent. The scope is handed to /contact through sessionStorage, only
 * when the visitor presses the button, and that page removes it.
 */
const tool = document.querySelector('[data-estimator]');
const at = (id) => tool.querySelector(`#${id}`);
const form = tool.querySelector('form');
const inputs = { pages: at('est-pages'), fresh: at('est-new'), repeat: at('est-repeat') };
const examples = [...form.querySelectorAll('[data-example]')];
const PRICES = {
  USD: { low: 60, high: 300, locale: 'en-US', label: 'market guide' },
  INR: { low: 2500, high: 8000, locale: 'en-IN', label: 'guide for clients in India' },
};
const currencies = [...form.querySelectorAll('[name="currency"]')];
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
if (zone === 'Asia/Kolkata' || zone === 'Asia/Calcutta') currencies.find((radio) => radio.value === 'INR').checked = true;
const phoneText = { all: 'designed for every page', some: 'designed for some pages', none: 'not designed yet' };

const money = (n, code) => new Intl.NumberFormat(PRICES[code].locale, { style: 'currency', currency: code, maximumFractionDigits: 0 }).format(n);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const clamp = (input) => Math.min(Number(input.max), Math.max(0, Math.floor(Number(input.value) || 0)));

const limitText = (input) => {
  const max = Number(input.max);
  const value = Number(input.value);
  if (input.validity.badInput) return 'Use a whole number.';
  if (value > max) return `This tool counts up to ${max}. For a bigger design, send me the file instead.`;
  if (value < 0) return 'The lowest number is 0.';
  if (!Number.isInteger(value)) return 'Use a whole number.';
  return '';
};
const showLimit = (input, text) => {
  const box = at(`${input.id}-limit`);
  if (box.textContent !== text) box.textContent = text;
};

let scope = '';
let announce;
const update = () => {
  const pages = clamp(inputs.pages);
  const fresh = clamp(inputs.fresh);
  const repeat = clamp(inputs.repeat);
  const phone = form.querySelector('[name="phone"]:checked')?.value;
  const extras = [...form.querySelectorAll('[name="extra"]:checked')].map((box) => box.value);
  const code = currencies.find((radio) => radio.checked)?.value ?? 'USD';
  const { low, high, label } = PRICES[code];
  const range = fresh ? `${money(fresh * low, code)} to ${money(fresh * high, code)}` : '';
  const example = examples.find((button) => button.dataset.example === `${pages},${fresh},${repeat}`);

  for (const button of examples) button.setAttribute('aria-pressed', String(button === example));
  for (const input of Object.values(inputs)) {
    const [less, more] = input.parentElement.querySelectorAll('button');
    less.setAttribute('aria-disabled', String(clamp(input) === 0));
    more.setAttribute('aria-disabled', String(clamp(input) === Number(input.max)));
  }

  const notes = [];
  if (phone === 'some' || phone === 'none') notes.push('Missing phone layouts have to be designed during the build, which adds time.');
  if (pages && fresh + repeat > 25 * pages) notes.push('Shopify allows 25 sections on a page template, so some bands may need combining.');
  if (extras.length) notes.push(`Quoted separately, not in this range: ${extras.map((item) => item.toLowerCase()).join(', ')}.`);
  if (fresh === 1) notes.push('Setup and testing take time even for one section, so small jobs often sit towards the higher figure or above.');

  at('est-empty').hidden = Boolean(fresh);
  at('est-full').hidden = !fresh;
  at('est-bar').hidden = !fresh;
  at('est-example').hidden = !example;
  at('est-example').textContent = example ? `Example: ${example.querySelector('b').textContent.toLowerCase()}` : '';
  at('est-range').textContent = range;
  at('est-bar-range').textContent = range;
  at('est-sum').textContent = `${plural(fresh, 'new section')} × ${money(low, code)} to ${money(high, code)} each.`;
  at('est-basis').textContent = code === 'INR' ? 'Indian rupees, before any tax. My guide price for clients in India, not a final quote.' : 'US dollars. A guide to freelance prices, not a quote from me.';
  at('est-bar-sum').textContent = `${plural(fresh, 'new section')}, ${label}`;
  at('est-notes-box').hidden = !notes.length;
  at('est-notes').replaceChildren(...notes.map((text) => Object.assign(document.createElement('li'), { textContent: text })));

  scope = fresh ? [
    'Figma to Shopify scope',
    `New sections: ${fresh}`,
    `Repeated sections: ${repeat}`,
    `Page designs: ${pages || 'not counted'}`,
    `Phone layouts: ${phoneText[phone] ?? 'not said'}`,
    `Quote separately: ${extras.join('; ') || 'nothing extra'}`,
    `Guide price: ${range} (${code})`,
  ].join('\n') : '';
  at('est-scope').textContent = scope;

  clearTimeout(announce);
  announce = setTimeout(() => {
    at('est-live').textContent = fresh ? `Guide price ${range} for ${plural(fresh, 'new section')}.` : '';
  }, 700);
};

form.addEventListener('submit', (event) => event.preventDefault());
form.addEventListener('input', (event) => {
  if (event.target.type === 'number') showLimit(event.target, limitText(event.target));
  update();
});

for (const input of Object.values(inputs)) {
  // First click or Tab selects the number, so typing replaces it. A second click places the cursor.
  let arriving = false;
  input.addEventListener('focus', () => { arriving = true; input.select(); });
  input.addEventListener('click', () => { if (arriving) input.select(); arriving = false; });
  input.addEventListener('keydown', () => { arriving = false; });
  input.addEventListener('change', () => { input.value = clamp(input); update(); });
  input.addEventListener('blur', () => { if (input.value === '') { input.value = 0; showLimit(input, ''); update(); } });
}

form.addEventListener('click', (event) => {
  const step = event.target.closest('[data-step]');
  const example = event.target.closest('[data-example]');
  if (step) {
    const input = step.parentElement.querySelector('input');
    const next = clamp(input) + Number(step.dataset.step);
    input.value = next;
    showLimit(input, next < 0 ? '' : limitText(input));
    input.value = clamp(input);
    update();
  } else if (example) {
    const [pages, fresh, repeat] = example.dataset.example.split(',');
    Object.assign(inputs.pages, { value: pages });
    Object.assign(inputs.fresh, { value: fresh });
    Object.assign(inputs.repeat, { value: repeat });
    for (const input of Object.values(inputs)) showLimit(input, '');
    update();
  }
});

at('est-send').addEventListener('click', () => {
  try { sessionStorage.setItem('scope', scope); } catch { /* the contact page still works without it */ }
});

update();
addEventListener('pageshow', update);

// Counting guide: numbers scroll the picture, and the picture moves the numbers
const guide = document.querySelector('[data-guide]');
if (guide) {
  const view = guide.querySelector('#est-page');
  const caption = guide.querySelector('#est-caption');
  const bands = [...guide.querySelectorAll('.est-band')];
  const links = [...guide.querySelectorAll('[data-band]')];
  let active = -1;
  const mark = (index) => {
    if (index === active) return;
    active = index;
    bands.forEach((band, i) => band.classList.toggle('is-active', i === index));
    links.forEach((link, i) => { if (i === index) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current'); });
    const { name, note } = bands[index].dataset;
    caption.replaceChildren(Object.assign(document.createElement('strong'), { textContent: `${index + 1}. ${name}` }), ` ${note}`);
  };
  let chosen = -1;
  links.forEach((link, index) => link.addEventListener('click', (event) => {
    event.preventDefault();
    chosen = index;
    caption.setAttribute('aria-live', 'polite');
    view.scrollTop = bands[index].offsetTop - 12;
    mark(index);
    setTimeout(() => { chosen = -1; }, 200);
  }));
  view.addEventListener('scroll', () => {
    if (chosen >= 0) return;
    caption.removeAttribute('aria-live');
    const line = view.scrollTop + view.clientHeight * 0.3;
    mark(Math.max(0, bands.findLastIndex((band) => band.offsetTop <= line)));
  }, { passive: true });
  mark(0);
}
