/**
 * indexnow.mjs
 *
 * Tells Bing and the other IndexNow engines that pages were added or changed.
 * Google does not take part in IndexNow, so it still relies on the sitemap,
 * internal links and "Request indexing" in Search Console.
 *
 * Run it after a deploy, once the new pages are live:
 *   npm run indexnow                  every page in the live sitemap
 *   npm run indexnow -- 2026-12-20    only pages modified on or after that date
 *
 * The key is public by design: engines fetch /<key>.txt to confirm ownership.
 */
const HOST = 'zectox.is-a.dev';
const KEY = '8f3c1d7be2a94c06b5d0e7a1f4692c3b';
const since = process.argv[2] ?? '';

const get = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} returned ${res.status}. Deploy first, then run this again.`);
  return res.text();
};

const served = (await get(`https://${HOST}/${KEY}.txt`)).trim();
if (served !== KEY) throw new Error('The live key file does not match KEY in this script.');

const sitemap = await get(`https://${HOST}/sitemap.xml`);
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)]
  .filter(([, , lastmod]) => lastmod >= since)
  .map(([, loc]) => loc);

if (!urlList.length) {
  console.log('No pages match that date.');
} else {
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: HOST,
      key: KEY,
      keyLocation: `https://${HOST}/${KEY}.txt`,
      urlList,
    }),
  });
  if (!res.ok) throw new Error(`IndexNow returned ${res.status}: ${await res.text()}`);
  console.log(`Submitted ${urlList.length} pages (${res.status}).`);
}
