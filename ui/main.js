/* Loaded on every page. Page features load only where their markup exists. */
const root = document.documentElement;

// Theme
for (const button of document.querySelectorAll('[data-theme-toggle]')) {
  const show = () => button.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
  show();
  button.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('nightMode', String(root.dataset.theme === 'dark')); } catch { /* private mode */ }
    show();
    document.dispatchEvent(new CustomEvent('themechange'));
  });
}

// Phone menu
const menu = document.querySelector('[data-menu]');
document.querySelector('[data-menu-open]')?.addEventListener('click', () => menu.showModal());
menu?.addEventListener('click', (event) => {
  if (event.target === menu || event.target.closest('[data-menu-close], a')) menu.close();
});

// Services dropdown: close on Escape, outside click or when focus leaves
const group = document.querySelector('.nav-group');
if (group) {
  document.addEventListener('click', (event) => { if (!group.contains(event.target)) group.open = false; });
  group.addEventListener('focusout', (event) => { if (event.relatedTarget && !group.contains(event.relatedTarget)) group.open = false; });
  group.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !group.open) return;
    group.open = false;
    group.querySelector('summary').focus();
  });
}

// Phone action bar: appears after the first screen, hides near the footer
const bar = document.querySelector('[data-action-bar]');
const footer = document.querySelector('.site-footer');
if (bar && footer && !document.body.hasAttribute('data-no-action-bar')) {
  let footerVisible = false;
  const update = () => bar.classList.toggle('is-visible', scrollY > innerHeight * 0.7 && !footerVisible);
  new IntersectionObserver(([entry]) => { footerVisible = entry.isIntersecting; update(); }).observe(footer);
  addEventListener('scroll', update, { passive: true });
}

// Copy buttons: <button data-copy="text"> or data-copy-from="#id"
document.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-copy], [data-copy-from]');
  if (!button) return;
  const source = button.dataset.copyFrom && document.querySelector(button.dataset.copyFrom);
  const label = button.querySelector('[data-copy-label]') ?? button;
  const original = button.dataset.label ?? (button.dataset.label = label.textContent);
  try {
    await navigator.clipboard.writeText(source ? source.value ?? source.textContent : button.dataset.copy);
    label.textContent = 'Copied';
  } catch { label.textContent = 'Press Ctrl or Cmd + C'; }
  setTimeout(() => { label.textContent = original; }, 2000);
});

// Tell Tag Manager when someone tries to get in touch: the kind of link and the page, nothing typed
document.addEventListener('click', (event) => {
  const href = event.target.closest('a[href]')?.getAttribute('href') ?? '';
  const method = href.startsWith('mailto:') || href.includes('mail.google.com') ? 'email' : href.includes('cal.com/') ? 'booking_page' : href.startsWith('/contact') ? 'contact_page' : '';
  if (method) (window.dataLayer ??= []).push({ event: 'enquiry_click', enquiry_method: method, enquiry_page: location.pathname });
});

// Page features
const features = {
  '[data-build]': () => import('./home.js'),
  '[data-work]': () => import('./work.js'),
  '[data-estimator]': () => import('./estimator.js'),
  '[data-contact]': () => import('./contact.js'),
  '[data-article], [data-guides]': () => import('./article.js'),
};
for (const [selector, load] of Object.entries(features)) if (document.querySelector(selector)) load();
