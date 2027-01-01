/*
 * Contact page. Writes an email from the form and opens it in the visitor's own
 * mail. Nothing typed is stored, logged or put in this page's address. The links
 * keep a plain href on purpose: analytics reads link addresses on click, so the
 * message must never be in one.
 */
const page = document.querySelector('[data-contact]');
const at = (id) => page.querySelector(`#${id}`);
const address = 'tejaskedare.22@gmail.com';

const needs = {
  figma: {
    subject: 'Figma to Shopify build', line: 'I need a Figma design built in Shopify.',
    link: 'Link to your Figma design', linkHint: 'In Figma, set sharing so that anyone with the link can view.',
    hint: 'Which pages are designed? Are there phone layouts? Is there a store already?',
  },
  section: {
    subject: 'Shopify page or section', line: 'I need a page or section added to my Shopify store.',
    link: 'Link to your store or design', linkHint: 'The page it belongs on is ideal.',
    hint: 'What should the page or section do, and where does it go?',
  },
  migration: {
    subject: 'Move to Shopify', line: 'I want to move my store to Shopify.',
    link: 'Address of your current store', linkHint: 'The live store, as your customers see it.',
    hint: 'Which platform are you on, and roughly how many products and customers do you have?',
  },
  agency: {
    subject: 'Shopify build for an agency', line: 'We are an agency and need a Shopify developer.',
    link: 'Link to the design or your website', linkHint: 'A Figma link is best if the design is ready.',
    hint: 'What does your client need, and how do you like to work with developers?',
  },
  other: {
    subject: 'Shopify project', line: '',
    link: 'Link to your design or store', linkHint: 'Anything that helps me see what you mean.',
    hint: 'A sentence or two is enough to start.',
  },
};

const form = at('contact-form');
const name = at('contact-name');
const link = at('contact-link');
const deadline = at('contact-deadline');
const message = at('contact-message');
const scopeBox = at('contact-scope');
const body = at('contact-body');
const status = at('contact-status');
let scope = '';

const type = () => form.querySelector('[name="need"]:checked')?.value ?? '';
const subject = () => {
  const who = name.value.trim();
  return `${needs[type() || 'other'].subject}${who ? ` from ${who}` : ''}`;
};
const write = () => {
  const details = [
    link.value.trim() && `Link: ${link.value.trim()}`,
    deadline.value.trim() && `Deadline: ${deadline.value.trim()}`,
  ].filter(Boolean).join('\n');
  const who = name.value.trim();
  return ['Hi Tejas,', needs[type() || 'other'].line, message.value.trim(), details, scope, who && `Thanks,\n${who}`]
    .filter(Boolean).join('\n\n');
};
const hasContent = () => Boolean(link.value.trim() || message.value.trim() || scope);

const render = () => {
  const need = needs[type() || 'other'];
  at('contact-link-label').textContent = need.link;
  at('contact-link-hint').textContent = need.linkHint;
  at('contact-message-hint').textContent = need.hint;
  const started = hasContent() || type() || name.value.trim() || deadline.value.trim();
  at('contact-subject').textContent = subject();
  body.classList.toggle('is-empty', !started);
  body.textContent = started ? write() : 'Your message appears here as you fill in the form.';
  at('contact-long').hidden = encodeURIComponent(write()).length < 1800;
  status.textContent = '';
};

// Problems are explained beside the field they belong to
const setError = (field, text) => {
  const box = at(`${field.id}-error`);
  box.textContent = text;
  box.hidden = !text;
  if (text) field.setAttribute('aria-invalid', 'true');
  else field.removeAttribute('aria-invalid');
};
const looksLikeLink = (value) => /^(https?:\/\/)?[^\s/.]+(\.[^\s/.]+)+([/?#:]\S*)?$/i.test(value);
const valid = () => {
  const pasted = link.value.trim();
  setError(link, pasted && !looksLikeLink(pasted) ? 'This does not look like a web address. Paste the full link, or leave it empty and use the message.' : '');
  setError(message, hasContent() ? '' : 'Add a link above or a short message here, so I know what to look at.');
  const wrong = page.querySelector('[aria-invalid="true"]');
  wrong?.focus();
  return !wrong;
};

form.addEventListener('submit', (event) => event.preventDefault());
form.addEventListener('input', (event) => {
  if (event.target.hasAttribute('aria-invalid')) setError(event.target, '');
  if (hasContent()) setError(message, '');
  render();
});

const sender = (id, open) => at(id).addEventListener('click', (event) => {
  event.preventDefault();
  if (!valid()) { event.stopPropagation(); return; }
  open();
});
sender('contact-gmail', () => {
  const query = `to=${encodeURIComponent(address)}&su=${encodeURIComponent(subject())}&body=${encodeURIComponent(write())}`;
  window.open(`https://mail.google.com/mail/?view=cm&fs=1&${query}`, '_blank', 'noopener,noreferrer');
  status.textContent = 'Gmail should open in a new tab with your message. Check it and press send there. If it did not open, use Copy Message.';
});
sender('contact-mail', () => {
  location.href = `mailto:${address}?subject=${encodeURIComponent(subject())}&body=${encodeURIComponent(write().replaceAll('\n', '\r\n'))}`;
  status.textContent = 'Your email app should open with the message. Check it and press send there. If nothing opened, use Copy Message.';
});
// main.js does the copying
sender('contact-copy', () => {
  status.textContent = `Now paste it into an email to ${address} and send it.`;
});

// On a phone the email app is the better first choice
if (matchMedia('(pointer: coarse)').matches) {
  at('contact-gmail').before(at('contact-mail'));
  at('contact-mail').classList.remove('button-quiet');
  at('contact-gmail').classList.add('button-quiet');
}

// Hand-over: ?type= picks the need, the estimator leaves its scope once
const asked = new URLSearchParams(location.search).get('type');
if (asked && Object.hasOwn(needs, asked)) form.querySelector(`[value="${asked}"]`).checked = true;
try {
  scope = (sessionStorage.getItem('scope') ?? '').trim().slice(0, 3000);
  sessionStorage.removeItem('scope');
} catch { /* storage blocked */ }
if (scope) {
  at('contact-scope-text').textContent = scope;
  scopeBox.hidden = false;
}
at('contact-scope-remove').addEventListener('click', () => {
  scope = '';
  scopeBox.hidden = true;
  render();
  message.focus();
});
render();
addEventListener('pageshow', render);

// Booking: cal.com loads when its section is near, or straight away for #call
const calendar = at('contact-calendar');
const note = at('contact-calendar-note');
const theme = () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
let loaded = false;

const loadCalendar = () => {
  if (loaded) return;
  loaded = true;
  note.textContent = 'Loading the calendar';
  const failed = () => {
    if (calendar.classList.contains('is-ready')) return;
    note.textContent = 'The calendar did not load here. Use the link above to open it in a new tab.';
  };
  const timer = setTimeout(failed, 15000);

  // Queue that cal.com's script picks up once it arrives
  const queue = (target, args) => target.q.push(args);
  window.Cal ??= Object.assign(function () { queue(window.Cal, arguments); }, { ns: {}, q: [], loaded: true }); // eslint-disable-line prefer-rest-params
  const script = document.createElement('script');
  script.src = 'https://app.cal.com/embed/embed.js';
  script.addEventListener('error', failed);
  document.head.append(script);

  // cal.com fixes its theme when it loads, so a theme change draws the calendar again
  const draw = () => {
    calendar.classList.remove('is-ready');
    at('contact-frame').replaceChildren();
    window.Cal('inline', { elementOrSelector: '#contact-frame', calLink: 'zectox/30min', config: { layout: 'month_view', theme: theme() } });
    window.Cal('ui', { theme: theme(), hideEventTypeDetails: true, layout: 'month_view' });
  };
  window.Cal('init', { origin: 'https://cal.com' });
  draw();
  window.Cal('on', { action: 'linkReady', callback: () => { clearTimeout(timer); calendar.classList.add('is-ready'); } });
  window.Cal('on', { action: 'linkFailed', callback: failed });
  document.addEventListener('themechange', draw);
};
const checkHash = () => { if (location.hash === '#call') loadCalendar(); };
checkHash();
addEventListener('hashchange', checkHash);
new IntersectionObserver((entries, observer) => {
  if (!entries.some((entry) => entry.isIntersecting)) return;
  observer.disconnect();
  loadCalendar();
}, { rootMargin: '300px' }).observe(calendar);
