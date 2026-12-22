import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const blogDir = path.join(process.cwd(), 'blog');
const files = (await readdir(blogDir))
  .filter((file) => file.endsWith('.html') && file !== 'index.html')
  .sort();

const contentBySlug = new Map();

function slugFromFile(file) {
  return file.replace(/\.html$/, '');
}

function titleCaseFromHtml(html, fallback) {
  const match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  return match ? match[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() : fallback;
}

for (const file of files) {
  const html = await readFile(path.join(blogDir, file), 'utf8');
  const slug = slugFromFile(file);
  contentBySlug.set(slug, {
    file,
    title: titleCaseFromHtml(html, slug),
  });
}

const topicGroups = [
  [
    'figma-to-shopify-guide',
    'figma-to-shopify-cost',
    'shopify-menu-sparkle-animation',
    'shopify-horizon-vs-dawn-2027',
    'custom-shopify-theme-benefits',
    'shopify-theme-vs-custom-development',
    'how-to-hire-shopify-developer-guide',
  ],
  [
    'shopify-speed-optimization-guide',
    'why-is-my-shopify-store-slow',
    'shopify-technical-seo-checklist-2026',
    'page-builders-seo-guide',
    'shopify-cro-playbook',
    'common-shopify-issues-and-fixes',
    'shopify-speed-score-dropped-2026',
    'shopify-seo-guide-2025',
  ],
  [
    'custom-shopify-theme-benefits',
    'shopify-theme-vs-custom-development',
    'shopify-horizon-vs-dawn-2027',
    'how-to-hire-shopify-developer-guide',
    'shopify-ultimate-ecommerce-development-guide-2026',
    'shopify-technical-audit-guide',
  ],
  [
    'shopify-headless-hydrogen-guide-2026',
    'shopify-checkout-extensibility-guide',
    'shopify-functions-vs-scripts-migration-guide',
    'shopify-functions-metaobjects-update-2026',
    'shopify-metaobjects-complete-guide-2026',
    'shopify-combined-listings-guide-2026',
    'shopify-custom-shipping-rates-guide',
    'shopify-checkout-extensibility-ui-components-2026',
    'shopify-immersive-commerce-3d-ar-guide',
  ],
  [
    'shopify-b2b-wholesale-guide-2025',
    'shopify-markets-vs-multistore-architecture-2026',
    'shopify-markets-pro-global-guide',
    'shopify-agentic-storefronts-guide-2026',
    'shopify-agents-md-ucp-guide',
    'shopify-unified-commerce-pos-guide-2026',
    'shopify-sidekick-ai-guide-2026',
    'shopify-ai-tools-guide-2025',
  ],
  [
    'bigcommerce-to-shopify-migration-guide',
    'woocommerce-to-shopify-migration-guide',
    'shopify-plus-migration-guide',
    'shopify-vs-bigcommerce-vs-wix-2026',
    'shopify-vs-magento-ops-reality-2026',
    'shopify-vs-woocommerce-tco-2026',
  ],
  [
    'shopify-app-conflicts-guide',
    'shopify-apps-to-delete-guide',
    'shopify-admin-down-login-issues',
    'shopify-store-launch-checklist-2026',
    'shopify-pre-checked-checkbox-removal-due-date-2026',
    'shopify-subscription-apps-comparison-2026',
  ],
];

// Posts whose best next reads cut across the topic groups above.
const curated = {
  'shopify-deadlines-2027-checklist': [
    'shopify-customer-accounts-migration-guide',
    'shopify-scripttag-deprecation-migration-guide-2026',
    'shopify-app-conflicts-guide',
  ],
  'shopify-agents-md-ucp-guide': [
    'shopify-agentic-storefronts-guide-2026',
    'shopify-technical-seo-checklist-2026',
    'shopify-sidekick-ai-guide-2026',
  ],
  'shopify-customer-accounts-migration-guide': [
    'shopify-deadlines-2027-checklist',
    'shopify-horizon-vs-dawn-2027',
    'shopify-checkout-extensibility-ui-components-2026',
  ],
  'shopify-horizon-vs-dawn-2027': [
    'shopify-theme-vs-custom-development',
    'shopify-customer-accounts-migration-guide',
    'shopify-speed-optimization-guide',
  ],
  'shopify-enquiry-pages-group-orders-gifting': [
    'shopify-b2b-wholesale-guide-2025',
    'shopify-cro-playbook',
    'custom-shopify-theme-benefits',
  ],
  'shopify-agentic-storefronts-guide-2026': [
    'shopify-agents-md-ucp-guide',
    'shopify-sidekick-ai-guide-2026',
    'shopify-technical-seo-checklist-2026',
  ],
  'shopify-scripttag-deprecation-migration-guide-2026': [
    'shopify-deadlines-2027-checklist',
    'shopify-app-conflicts-guide',
    'shopify-technical-audit-guide',
  ],
};

const LINKS_PER_POST = 4;

// How many related-reading blocks already point at each post. Picking the least
// linked post first spreads links evenly: with a fixed fallback list, one post
// collected 24 links while others had one, and Google never crawled those.
const inbound = new Map([...contentBySlug.keys()].map((slug) => [slug, 0]));

function relatedSlugsFor(slug) {
  const picks = (curated[slug] || []).filter((item) => contentBySlug.has(item));
  const leastLinked = (items) =>
    [...new Set(items)]
      .filter((item) => item !== slug && contentBySlug.has(item) && !picks.includes(item))
      .sort((a, b) => inbound.get(a) - inbound.get(b) || a.localeCompare(b));

  const sameTopic = topicGroups.filter((items) => items.includes(slug)).flat();
  picks.push(...leastLinked(sameTopic).slice(0, Math.max(0, LINKS_PER_POST - picks.length)));
  picks.push(
    ...leastLinked([...contentBySlug.keys()]).slice(0, Math.max(0, LINKS_PER_POST - picks.length))
  );

  for (const pick of picks) inbound.set(pick, inbound.get(pick) + 1);
  return picks;
}

let updatedCount = 0;

for (const file of files) {
  const filePath = path.join(blogDir, file);
  const original = await readFile(filePath, 'utf8');
  const slug = slugFromFile(file);
  const related = relatedSlugsFor(slug);

  if (related.length === 0) continue;

  const links = related
    .map((relatedSlug) => {
      const article = contentBySlug.get(relatedSlug);
      return `                            <a href="/blog/${relatedSlug}" class="related-reading-link">\n                                <span class="related-reading-label">Read next</span>\n                                <strong>${article.title}</strong>\n                            </a>`;
    })
    .join('\n');

  const block = `                    <section class="related-reading" aria-labelledby="related-reading-title">\n                        <div class="related-reading-header">\n                            <p class="related-reading-kicker">Continue reading</p>\n                            <h2 id="related-reading-title">Related Shopify Guides</h2>\n                            <p>Explore a few closely related articles so the research journey doesn't stop at one page.</p>\n                        </div>\n                        <div class="related-reading-grid">\n${links}\n                        </div>\n                    </section>`;

  let html = original;
  if (/<section class="related-reading"[\s\S]*?<\/section>/i.test(html)) {
    html = html.replace(/<section class="related-reading"[\s\S]*?<\/section>/i, block);
  } else {
    html = html.replace(/\s*<\/article>/i, `\n${block}\n                </article>`);
  }

  if (html !== original) {
    await writeFile(filePath, html);
    updatedCount += 1;
  }
}

console.log(`Injected related reading blocks into ${updatedCount} blog articles.`);
