/**
 * inject-related-reading.mjs
 *
 * Fills the block between <!-- related:start --> and <!-- related:end --> in
 * every guide: three guides to read next and one case study.
 *
 * The topic comes from the link in .article-topic. Two of the three guides share
 * that topic and one comes from a neighbouring topic. Within each group the guide
 * with the fewest links so far is picked, so no guide is left without links.
 * Guides without the markers, and noindex guides as targets, are skipped.
 * It also copies each guide's h1 to its row in blog/index.html, and warns when a
 * guide is missing there or sits under another topic.
 *
 *   npm run sync:blog-related                 all guides
 *   npm run sync:blog-related -- slug slug    write only these
 */
import { existsSync } from 'node:fs';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const BLOCK = /<!-- related:start -->[\s\S]*?<!-- related:end -->/;
const only = process.argv.slice(2).map((name) => path.basename(name, '.html'));

// Best next reads that the topic alone would not find. They count towards the three.
const curated = {
  'figma-to-shopify-cost': ['figma-to-shopify-guide', 'how-to-hire-shopify-developer-guide', 'shopify-theme-vs-custom-development'],
  'figma-to-shopify-guide': ['figma-to-shopify-cost', 'shopify-horizon-vs-dawn-2027'],
  'how-to-hire-shopify-developer-guide': ['figma-to-shopify-cost'],
  'shopify-customer-accounts-migration-guide': ['shopify-deadlines-2027-checklist'],
  'shopify-deadlines-2027-checklist': ['shopify-scripttag-deprecation-migration-guide-2026', 'shopify-customer-accounts-migration-guide'],
  'shopify-scripttag-deprecation-migration-guide-2026': ['shopify-deadlines-2027-checklist'],
  'shopify-enquiry-pages-group-orders-gifting': ['shopify-b2b-wholesale-guide-2025'],
  'bigcommerce-to-shopify-migration-guide': ['shopify-technical-seo-checklist-2026'],
};

const neighbours = {
  hiring: ['figma'],
  figma: ['hiring', 'speed-seo'],
  migration: ['speed-seo', 'operations', 'hiring'],
  'speed-seo': ['figma', 'checkout'],
  checkout: ['operations', 'speed-seo'],
  ai: ['speed-seo', 'operations', 'figma'],
  operations: ['checkout', 'migration', 'ai'],
};

const cases = {
  aarshaveda: { href: '/aarshaveda-figma-to-shopify', title: 'Aarshaveda: four page designs, one custom theme', text: 'A Figma design built as a Shopify theme, with pages the team can edit.' },
  eatingforlife: { href: '/eating-for-life-figma-to-shopify', title: 'Eating for Life Cookbook: pages matched to Figma', text: 'Custom pages built on the Savor theme from a finished design.' },
  spicezen: { href: '/spicezen-bigcommerce-to-shopify', title: 'SpiceZen: from BigCommerce to Shopify', text: 'More than 300 products and 10,000 customer records moved, with order history.' },
  varsity: { href: '/the-varsity-shopify-pages', title: 'The Varsity: two new pages and a clearer menu', text: 'Tailgate Packs and food truck catering for an Atlanta restaurant.' },
  nourya: { href: '/nourya-shopify-storefront', title: 'Nourya: a homepage built for a small range', text: 'Tabbed products, quick add and gift hampers ordered over WhatsApp.' },
};
const caseByTopic = { hiring: 'eatingforlife', figma: 'aarshaveda', migration: 'spicezen', 'speed-seo': 'nourya', checkout: 'nourya', ai: 'aarshaveda', operations: 'varsity' };
const caseBySlug = {
  'figma-to-shopify-cost': 'aarshaveda',
  'shopify-menu-sparkle-animation': 'varsity',
  'shopify-enquiry-pages-group-orders-gifting': 'nourya',
  'shopify-custom-shipping-rates-guide': 'spicezen',
  'shopify-technical-seo-checklist-2026': 'spicezen',
  'shopify-metaobjects-complete-guide-2026': 'aarshaveda',
};

const guides = new Map();
for (const file of (await readdir('blog')).sort()) {
  if (!file.endsWith('.html') || file === 'index.html') continue;
  const html = await readFile(path.join('blog', file), 'utf8');
  const [, topic, topicName] = html.match(/class="article-topic"><a href="\/blog\?topic=([a-z-]+)">([^<]+)</) ?? [];
  const title = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  if (!topic || !title || !BLOCK.test(html)) continue;
  if (!(topic in neighbours)) throw new Error(`blog/${file} has an unknown topic: ${topic}`);
  guides.set(path.basename(file, '.html'), {
    file, html, topic, topicName, title,
    minutes: html.match(/(\d+) min read/)?.[1],
    listed: !/<meta\s+name="robots"[^>]*noindex/i.test(html),
  });
}

const inbound = new Map([...guides.keys()].map((slug) => [slug, 0]));
const picksFor = (slug) => {
  const { topic } = guides.get(slug);
  const picks = [];
  const add = (slugs, limit) => {
    const free = slugs
      .filter((s) => s !== slug && !picks.includes(s) && guides.get(s)?.listed)
      .sort((a, b) => inbound.get(a) - inbound.get(b) || a.localeCompare(b));
    picks.push(...free.slice(0, Math.max(0, limit - picks.length)));
  };
  const inTopics = (topics) => [...guides.keys()].filter((s) => topics.includes(guides.get(s).topic));
  add(curated[slug] ?? [], 3);
  add(inTopics([topic]), 2);
  add(inTopics(neighbours[topic]), 3);
  add([...guides.keys()], 3);
  for (const pick of picks) inbound.set(pick, inbound.get(pick) + 1);
  return picks;
};

const caseFor = async (slug) => {
  const wanted = [caseBySlug[slug], caseByTopic[guides.get(slug).topic], 'aarshaveda'];
  const key = wanted.find((k) => k && existsSync(`${cases[k].href.slice(1)}.html`));
  if (!key) return '';
  const { href, title, text } = cases[key];
  const src = `/work/${key}-cover.webp`;
  let image = '';
  if (existsSync(`public${src}`)) {
    const { width, height } = await sharp(`public${src}`).metadata();
    image = `<span class="frame"><img class="shot" src="${src}" alt="" width="${width}" height="${height}" loading="lazy" decoding="async"></span>`;
  } else console.warn(`No cover image yet: public${src}`);
  return `
    <div>
      <h2>See a real project</h2>
      <a class="related-case" href="${href}">${image}<strong>${title}</strong><span>${text}</span></a>
    </div>`;
};

let changed = 0;
for (const [slug, guide] of guides) {
  const picks = picksFor(slug); // always worked out for every guide, so the result does not depend on `only`
  if (only.length && !only.includes(slug)) continue;
  const rows = picks.map((pick) => {
    const { title, topicName, minutes } = guides.get(pick);
    return `        <li><a href="/blog/${pick}"><span><strong>${title}</strong><span>${topicName}${minutes ? `, ${minutes} min read` : ''}</span></span><svg class="icon" aria-hidden="true"><use href="/icons.svg#arrow"></use></svg></a></li>`;
  });
  const block = `<!-- related:start -->
  <section class="wrap related" aria-label="Related guides and work">
    <div>
      <h2>Read next</h2>
      <ul class="related-list">
${rows.join('\n')}
      </ul>
    </div>${await caseFor(slug)}
  </section>
  <!-- related:end -->`;
  const html = guide.html.replace(BLOCK, () => block);
  if (html === guide.html) continue;
  await writeFile(path.join('blog', guide.file), html);
  changed += 1;
}

let list = await readFile('blog/index.html', 'utf8');
const before = list;
const topicInList = new Map(list.split('data-group="').slice(1).flatMap((part) => [...part.split('</section>')[0].matchAll(/href="\/blog\/([^"]+)"/g)].map((m) => [m[1], part.slice(0, part.indexOf('"'))])));
for (const [slug, { title, topic }] of guides) {
  if (!topicInList.has(slug)) console.warn(`Not in blog/index.html: ${slug}`);
  else if (topicInList.get(slug) !== topic) console.warn(`blog/index.html lists ${slug} under ${topicInList.get(slug)}, the guide says ${topic}`);
  list = list.replace(new RegExp(`(<a href="/blog/${slug}">)[^<]*(</a>)`, 'g'), (_, open, close) => open + title + close);
}
if (list !== before) await writeFile('blog/index.html', list);

const alone = [...inbound].filter(([slug, count]) => !count && guides.get(slug).listed).map(([slug]) => slug);
console.log(`Related reading: ${changed} of ${guides.size} converted guides changed.`);
if (alone.length) console.log(`No links from other guides yet: ${alone.join(', ')}`);
