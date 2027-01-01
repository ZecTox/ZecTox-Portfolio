/**
 * sync-shell.mjs
 *
 * The head, header and footer live once, in partials/. This copies them into
 * every page between the shell comments. Edit partials/, then run
 * `npm run sync:shell`. Never edit between the comments by hand.
 */
import fs from 'node:fs';
import path from 'node:path';

const read = (name) => fs.readFileSync(`partials/${name}.html`, 'utf8').trim();
const parts = { head: read('head'), top: read('top'), end: read('end') };
const pages = [
  ...fs.readdirSync('.').filter((f) => f.endsWith('.html')),
  ...fs.readdirSync('blog').filter((f) => f.endsWith('.html')).map((f) => path.join('blog', f)),
];
const services = ['figma-to-shopify', 'shopify-theme-developer', 'bigcommerce-to-shopify-migration', 'white-label-shopify-developer'];
const work = ['work', 'aarshaveda-figma-to-shopify', 'spicezen-bigcommerce-to-shopify', 'the-varsity-shopify-pages', 'nourya-shopify-storefront', 'eating-for-life-figma-to-shopify'];

const section = (file) => {
  const slug = path.basename(file, '.html');
  if (file.startsWith('blog')) return 'blog';
  if (services.includes(slug)) return 'services';
  if (work.includes(slug)) return 'work';
  return slug === 'figma-to-shopify-estimator' ? 'estimator' : slug;
};

let changed = 0;
for (const file of pages) {
  const before = fs.readFileSync(file, 'utf8');
  let html = before;
  for (const [name, part] of Object.entries(parts)) {
    const block = new RegExp(`<!-- shell:${name} -->[\\s\\S]*?<!-- /shell:${name} -->`);
    if (!block.test(html)) throw new Error(`${file} has no shell:${name} block`);
    const filled = part.replaceAll(` data-nav="${section(file)}"`, ` data-nav="${section(file)}" aria-current="true"`);
    html = html.replace(block, () => `<!-- shell:${name} -->\n${filled}\n<!-- /shell:${name} -->`);
  }
  if (html !== before) {
    fs.writeFileSync(file, html);
    changed += 1;
  }
}
console.log(`Shell synced: ${changed} of ${pages.length} pages changed.`);
